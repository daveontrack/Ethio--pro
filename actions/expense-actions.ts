"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { nextNumber } from "@/lib/numbers";
import { ensureGLAccountByCode } from "@/lib/accounting";
import { createJournalEntry } from "@/lib/accounting";
import { ACCOUNT_CODES } from "@/constants";
import type { ExpenseCategory } from "@/lib/generated/prisma/enums";
import { z } from "zod";

const expenseSchema = z.object({
  amount: z.coerce.number().positive(),
  category: z.string().min(1),
  expenseDate: z.string().optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  departmentId: z.string().optional().or(z.literal("")),
});

export async function createExpense(input: z.infer<typeof expenseSchema>) {
  const res = await requirePermissionAction("expenses.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  const expense = await prisma.expense.create({
    data: {
      organizationId: res.ctx.organizationId,
      employeeId: employee?.id ?? null,
      departmentId: data.departmentId || null,
      category: data.category as ExpenseCategory,
      amount: data.amount,
      expenseDate: data.expenseDate ? new Date(data.expenseDate) : new Date(),
      description: data.description || null,
      status: "SUBMITTED",
      submittedById: employee?.id ?? null,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "EXPENSE_CREATE",
    entity: "Expense",
    entityId: expense.id,
    after: { amount: Number(expense.amount), category: expense.category },
  });
  return { success: true as const };
}

export async function approveExpense(id: string) {
  const res = await requirePermissionAction("expenses.approve");
  if (!res.success) return { success: false as const, error: res.error };

  const expense = await prisma.expense.findFirst({ where: { id, organizationId: res.ctx.organizationId } });
  if (!expense) return { success: false as const, error: "Expense not found" };
  if (expense.status === "APPROVED") return { success: false as const, error: "Already approved" };

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  const accountCode =
    expense.category === "TRANSPORT" || expense.category === "TRAVEL"
      ? ACCOUNT_CODES.TRANSPORT
      : expense.category === "UTILITIES"
      ? ACCOUNT_CODES.UTILITIES
      : expense.category === "RENT"
      ? ACCOUNT_CODES.RENT_EXPENSE
      : expense.category === "MARKETING" || expense.category === "TRAINING"
      ? ACCOUNT_CODES.MARKETING
      : ACCOUNT_CODES.OTHER_EXPENSE;

  const updated = await prisma.$transaction(async (tx) => {
    const exp = await tx.expense.update({
      where: { id },
      data: { status: "APPROVED", approvedById: employee?.id ?? null },
    });

    // Reimbursement split: record on expense account, cross against bank.
    try {
      const expenseAccount = await ensureGLAccountByCode(res.ctx.organizationId, accountCode);
      const bankAccount = await ensureGLAccountByCode(res.ctx.organizationId, ACCOUNT_CODES.BANK);
      void expenseAccount;
      void bankAccount;
      await createJournalEntry({
        organizationId: res.ctx.organizationId,
        date: new Date(),
        description: `Expense: ${exp.description ?? "approved expense"}`,
        reference: exp.id,
        source: "EXPENSE",
        createdById: employee?.id ?? null,
        lines: [
          { accountCode, debit: Number(exp.amount) },
          { accountCode: ACCOUNT_CODES.BANK, credit: Number(exp.amount), note: "Paid from bank" },
        ],
      });
    } catch {
      // GL account may be unnamed; do not fail the whole approval.
    }

    return exp;
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "EXPENSE_APPROVE",
    entity: "Expense",
    entityId: id,
    before: { status: expense.status },
    after: { status: updated.status },
  });
  return { success: true as const };
}

const expenseCategorySchema = z.object({
  amount: z.coerce.number().positive(),
  description: z.string().optional().or(z.literal("")),
});

export async function recordReimbursement(input: z.infer<typeof expenseCategorySchema>) {
  // Placeholder for future reimbursement flow - reserved.
  const res = await requirePermissionAction("expenses.manage");
  if (!res.success) return { success: false as const, error: res.error };
  return { success: false as const, error: "Reimbursement flow not yet available" };
}

export async function createManualJournal(input: {
  date: string;
  description: string;
  lines: Array<{ accountCode: string; debit: number; credit: number }>;
}) {
  const res = await requirePermissionAction("accounting.manage");
  if (!res.success) return { success: false as const, error: res.error };

  if (!input.description.trim()) return { success: false as const, error: "Description is required" };
  if (input.lines.length < 2) return { success: false as const, error: "A journal needs at least two lines" };

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  // Verify GL accounts
  for (const line of input.lines) {
    try {
      await ensureGLAccountByCode(res.ctx.organizationId, line.accountCode);
    } catch {
      return { success: false as const, error: `Account code ${line.accountCode} not found` };
    }
  }

  const number = await nextNumber(res.ctx.organizationId, "JE");

  const entry = await prisma.$transaction(async () => {
    return createJournalEntry({
      organizationId: res.ctx.organizationId,
      date: new Date(input.date || Date.now()),
      description: input.description,
      reference: "MANUAL",
      source: "ADJUSTMENT",
      createdById: employee?.id ?? null,
      lines: input.lines.map((l) => ({ accountCode: l.accountCode, debit: l.debit || 0, credit: l.credit || 0 })),
    });
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "JOURNAL_ENTRY_CREATE",
    entity: "JournalEntry",
    entityId: entry.id,
    after: { number, description: input.description },
  });

  return { success: true as const, data: { number } };
}