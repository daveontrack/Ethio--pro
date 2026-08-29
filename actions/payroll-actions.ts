"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { nextNumber } from "@/lib/numbers";
import { createJournalEntry } from "@/lib/accounting";
import { ACCOUNT_CODES } from "@/constants";
import { z } from "zod";

const structureSchema = z.object({
  name: z.string().min(1),
  basicSalary: z.coerce.number().positive(),
  allowances: z.string().optional().or(z.literal("")),
  deductions: z.string().optional().or(z.literal("")),
});

type LineItem = { name: string; amount: number };

function parseLines(raw: string | undefined): LineItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
      .map((x) => ({
        name: String(x.name ?? "Item"),
        amount: Math.max(0, Number(x.amount) || 0),
      }));
  } catch {
    return [];
  }
}

function computeTax(annualGross: number, brackets: unknown): number {
  const table: Array<{ from: number; to: number | null; rate: number }> = Array.isArray(brackets) ? brackets : [];
  if (table.length === 0) return 0;
  let tax = 0;
  let applied = 0;
  for (const b of table) {
    const band = Math.min(annualGross, b.to ?? Infinity) - b.from;
    if (band > 0) {
      tax += band * (b.rate / 100);
      applied += band;
    }
  }
  if (applied < annualGross) tax += (annualGross - applied) * 0.35;
  return tax;
}

export async function createSalaryStructure(input: z.infer<typeof structureSchema>) {
  const res = await requirePermissionAction("payroll.manage");
  if (!res.success) return { success: false as const, error: res.error };
  const parsed = structureSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const structure = await prisma.salaryStructure.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: parsed.data.name,
      basicSalary: parsed.data.basicSalary,
      allowances: JSON.parse(parsed.data.allowances || "[]"),
      deductions: JSON.parse(parsed.data.deductions || "[]"),
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "SALARY_STRUCTURE_CREATE",
    entity: "SalaryStructure",
    entityId: structure.id,
    after: { name: structure.name, basicSalary: Number(structure.basicSalary) },
  });

  return { success: true as const, data: { id: structure.id } };
}

export async function runPayroll(input: { periodId?: string; month?: string; year?: string }) {
  const res = await requirePermissionAction("payroll.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  const createdById = employee?.id ?? null;

  const me = new Date().getMonth();
  const year = input.year ? Number(input.year) : new Date().getFullYear();
  const month = input.month ? Number(input.month) - 1 : me;

  let period = input.periodId
    ? await prisma.payrollPeriod.findFirst({
        where: { id: input.periodId, organizationId: res.ctx.organizationId },
      })
    : await prisma.payrollPeriod.findFirst({
        where: {
          organizationId: res.ctx.organizationId,
          startDate: { gte: new Date(year, month, 1) },
          endDate: { lte: new Date(year, month + 1, 0) },
        },
      });

  if (!period || input.periodId) {
    if (!input.periodId) {
      period = await prisma.payrollPeriod.create({
        data: {
          organizationId: res.ctx.organizationId,
          name: `${new Date(year, month).toLocaleString("en-US", { month: "long" })} ${year}`,
          startDate: new Date(year, month, 1),
          endDate: new Date(year, month + 1, 0),
        },
      });
    }
  }
  if (!period) return { success: false as const, error: "Payroll period not found" };

  const existingRun = await prisma.payrollRun.findFirst({
    where: { organizationId: res.ctx.organizationId, periodId: period.id },
  });
  if (existingRun) {
    return { success: false as const, error: "A payroll run already exists for this period" };
  }

  const employees = await prisma.employee.findMany({
    where: {
      organizationId: res.ctx.organizationId,
      status: { in: ["ACTIVE", "ON_LEAVE"] },
      salaryStructure: { isNot: null },
    },
    include: { salaryStructure: true },
  });

  if (employees.length === 0) {
    return { success: false as const, error: "No employees have a salary structure assigned" };
  }

  const payslipRows: Array<{
    organizationId: string;
    payrollRunId: string;
    employeeId: string;
    basicSalary: number;
    allowances: LineItem[];
    deductions: LineItem[];
    gross: number;
    tax: number;
    net: number;
    status: string;
  }> = [];
  let totalGross = 0;
  let totalDeductions = 0;
  let totalTax = 0;

  for (const emp of employees) {
    const struct = emp.salaryStructure!;
    const allowances = parseLines(rawFromJson(struct.allowances));
    const deductions = parseLines(rawFromJson(struct.deductions));

    const basic = Number(struct.basicSalary);
    const allowanceSum = allowances.reduce((s, a) => s + a.amount, 0);
    const deductionSum = deductions.reduce((s, d) => s + d.amount, 0);
    const gross = basic + allowanceSum;
    const tax = computeTax(gross * 12, struct.taxBracketJson);
    const net = gross - deductionSum - tax;

    totalGross += gross;
    totalDeductions += deductionSum;
    totalTax += tax;

    payslipRows.push({
      organizationId: res.ctx.organizationId,
      payrollRunId: "",
      employeeId: emp.id,
      basicSalary: basic,
      allowances: allowances,
      deductions: deductions,
      gross,
      tax,
      net,
      status: "DRAFT",
    });
  }

  const run = await prisma.$transaction(async (tx) => {
    const payrollRun = await tx.payrollRun.create({
      data: {
        organizationId: res.ctx.organizationId,
        periodId: period.id,
        status: "DRAFT",
        totalGross,
        totalDeductions,
        totalTax,
        totalNet: totalGross - totalDeductions - totalTax,
        createdById,
      },
    });

    const slips = payslipRows.map((p) => ({ ...p, payrollRunId: payrollRun.id }));
    const created = await Promise.all(
      slips.map((s) =>
        tx.payslip.create({
          data: {
            organizationId: s.organizationId,
            payrollRunId: s.payrollRunId,
            employeeId: s.employeeId,
            basicSalary: Number(s.basicSalary.toFixed(2)),
            allowances: s.allowances,
            deductions: s.deductions,
            gross: Number(s.gross.toFixed(2)),
            tax: Number(s.tax.toFixed(2)),
            net: Number(s.net.toFixed(2)),
            status: "DRAFT",
          },
        })
      )
    );

    return { run: payrollRun, count: created.length };
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PAYROLL_RUN_CREATE",
    entity: "PayrollRun",
    entityId: run.run.id,
    after: { period: period.name, payslips: run.count, totalNet: Number(run.run.totalNet) },
  });

  return { success: true as const, data: { id: run.run.id, payslips: run.count } };
}

export async function approvePayroll(runId: string) {
  const res = await requirePermissionAction("payroll.approve");
  if (!res.success) return { success: false as const, error: res.error };

  const run = await prisma.payrollRun.findFirst({
    where: { id: runId, organizationId: res.ctx.organizationId },
    include: { payslips: true, period: true },
  });
  if (!run) return { success: false as const, error: "Payroll run not found" };
  if (run.status !== "DRAFT") return { success: false as const, error: "Payroll is not in draft state" };

  const approver = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  const runNumber = await nextNumber(res.ctx.organizationId, "PAYSLIP");

  const updated = await prisma.$transaction(async (tx) => {
    await tx.payrollRun.update({
      where: { id: run.id },
      data: {
        status: "APPROVED",
        approvedById: approver?.id ?? null,
        approvedAt: new Date(),
      },
    });

    let seq = Number(runNumber.split("-")[1] ?? 1);
    for (const slip of run.payslips) {
      await tx.payslip.update({
        where: { id: slip.id },
        data: {
          status: "APPROVED",
          payslipNo: `PAYSLIP-${String(seq).padStart(4, "0")}`,
        },
      });
      seq += 1;
    }

    try {
      await createJournalEntry({
        organizationId: res.ctx.organizationId,
        date: new Date(),
        description: `Payroll ${run.period.name} — ${run.payslips.length} employees`,
        reference: run.id,
        source: "PAYROLL",
        createdById: approver?.id ?? null,
        lines: [
          { accountCode: ACCOUNT_CODES.SALARY_EXPENSE, debit: Number(run.totalNet), note: "Net salaries" },
          { accountCode: ACCOUNT_CODES.TAX_PAYABLE, credit: Number(run.totalTax), note: "Payroll tax payable" },
          { accountCode: ACCOUNT_CODES.SALARIES_PAYABLE, credit: Number(run.totalNet) },
        ],
      });
    } catch {
      // GL posting best-effort
    }
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PAYROLL_RUN_APPROVE",
    entity: "PayrollRun",
    entityId: run.id,
  });

  void updated;
  return { success: true as const };
}

export async function markPayrollPaid(runId: string) {
  const res = await requirePermissionAction("payroll.manage");
  if (!res.success) return { success: false as const, error: res.error };

  await prisma.$transaction(async (tx) => {
    await tx.payrollRun.update({
      where: { id: runId },
      data: { status: "PAID" },
    });
    await tx.payslip.updateMany({
      where: { payrollRunId: runId },
      data: { status: "PAID", issuedAt: new Date() },
    });
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PAYROLL_RUN_PAID",
    entity: "PayrollRun",
    entityId: runId,
  });

  return { success: true as const };
}

function rawFromJson(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value ?? "[]");
}