import { prisma } from "./db";
import { nextNumber } from "./numbers";
import type { AccountType } from "./generated/prisma/enums";
import { ACCOUNT_CODES } from "@/constants";

type DebitCredit = { accountCode: string; debit?: number; credit?: number; note?: string };

/**
 * Ensures a chart-of-accounts row exists for an organization.
 * Returns the GL account. Idempotent.
 */
export async function ensureGLAccount(input: {
  organizationId: string;
  code: string;
  name: string;
  type: AccountType;
}) {
  const existing = await prisma.gLAccount.findUnique({
    where: { organizationId_code: { organizationId: input.organizationId, code: input.code } },
  });
  if (existing) return existing;
  return prisma.gLAccount.create({
    data: {
      organizationId: input.organizationId,
      code: input.code,
      name: input.name,
      type: input.type,
      isSystem: true,
    },
  });
}

/** Ensures the default chart of accounts exists for an organization. */
export async function ensureDefaultChartOfAccounts(organizationId: string) {
  const defaults: Array<{ code: string; name: string; type: AccountType }> = [
    { code: ACCOUNT_CODES.CASH, name: "Cash on Hand", type: "ASSET" },
    { code: ACCOUNT_CODES.BANK, name: "Bank Account", type: "ASSET" },
    { code: ACCOUNT_CODES.ACCOUNTS_RECEIVABLE, name: "Accounts Receivable", type: "ASSET" },
    { code: ACCOUNT_CODES.INVENTORY, name: "Inventory", type: "ASSET" },
    { code: ACCOUNT_CODES.FIXED_ASSETS, name: "Fixed Assets", type: "ASSET" },
    {
      code: ACCOUNT_CODES.ACCUMULATED_DEPRECIATION,
      name: "Accumulated Depreciation",
      type: "ASSET",
    },
    { code: ACCOUNT_CODES.ACCOUNTS_PAYABLE, name: "Accounts Payable", type: "LIABILITY" },
    { code: ACCOUNT_CODES.TAX_PAYABLE, name: "Tax Payable (VAT)", type: "LIABILITY" },
    { code: ACCOUNT_CODES.SALARIES_PAYABLE, name: "Salaries Payable", type: "LIABILITY" },
    { code: ACCOUNT_CODES.EQUITY, name: "Owner's Equity", type: "EQUITY" },
    { code: ACCOUNT_CODES.RETAINED_EARNINGS, name: "Retained Earnings", type: "EQUITY" },
    { code: ACCOUNT_CODES.SALES_REVENUE, name: "Sales Revenue", type: "REVENUE" },
    { code: ACCOUNT_CODES.SERVICE_REVENUE, name: "Service Revenue", type: "REVENUE" },
    { code: ACCOUNT_CODES.COST_OF_GOODS, name: "Cost of Goods Sold", type: "EXPENSE" },
    { code: ACCOUNT_CODES.SALARY_EXPENSE, name: "Salary Expense", type: "EXPENSE" },
    { code: ACCOUNT_CODES.RENT_EXPENSE, name: "Rent Expense", type: "EXPENSE" },
    { code: ACCOUNT_CODES.UTILITIES, name: "Utilities Expense", type: "EXPENSE" },
    { code: ACCOUNT_CODES.TRANSPORT, name: "Transport Expense", type: "EXPENSE" },
    { code: ACCOUNT_CODES.MARKETING, name: "Marketing Expense", type: "EXPENSE" },
    { code: ACCOUNT_CODES.OTHER_EXPENSE, name: "Other Expenses", type: "EXPENSE" },
  ];

  for (const acc of defaults) {
    await ensureGLAccount({ organizationId, ...acc });
  }
}

/**
 * Creates a journal entry with the given debit/credit lines inside a transaction.
 * Validates that debits == credits before writing anything.
 */
export async function createJournalEntry(input: {
  organizationId: string;
  date: Date;
  description?: string;
  reference?: string;
  source?: "OPENING" | "INVOICE" | "PAYMENT" | "EXPENSE" | "PAYROLL" | "PURCHASE" | "ADJUSTMENT" | "OTHER";
  createdById?: string | null;
  lines: DebitCredit[];
}) {
  const totalDebit = Math.round(input.lines.reduce((s, l) => s + (l.debit ?? 0), 0) * 100) / 100;
  const totalCredit = Math.round(input.lines.reduce((s, l) => s + (l.credit ?? 0), 0) * 100) / 100;

  if (Math.abs(totalDebit - totalCredit) > 0.005) {
    throw new Error(
      `Journal entry is unbalanced: debits ${totalDebit} vs credits ${totalCredit}`
    );
  }

  const number = await nextNumber(input.organizationId, "JE");

  return prisma.journalEntry.create({
    data: {
      organizationId: input.organizationId,
      number,
      date: input.date,
      description: input.description,
      reference: input.reference,
      source: input.source ?? "OTHER",
      createdById: input.createdById ?? null,
      lines: {
        create: await Promise.all(
          input.lines.map(async (l) => {
            const account = await ensureGLAccountByCode(input.organizationId, l.accountCode);
            return {
              accountId: account.id,
              debit: l.debit ?? 0,
              credit: l.credit ?? 0,
              note: l.note,
            };
          })
        ),
      },
    },
    include: { lines: true },
  });
}

export async function ensureGLAccountByCode(organizationId: string, code: string) {
  const existing = await prisma.gLAccount.findUnique({
    where: { organizationId_code: { organizationId, code } },
  });
  if (existing) return existing;
  // Fall back: if the account doesn't exist, throw to fail loudly.
  throw new Error(`GL account with code ${code} does not exist for organization`);
}

/**
 * Sums the current balance of a set of account codes (debits are positive for
 * asset/expense, credits are positive for liability/equity/revenue).
 * Returns a map of code -> signed balance.
 */
export async function getAccountBalances(
  organizationId: string,
  codes: string[]
): Promise<Record<string, number>> {
  const accounts = await prisma.gLAccount.findMany({
    where: { organizationId, code: { in: codes } },
    include: { journalLines: true },
  });

  const result: Record<string, number> = {};
  for (const acc of accounts) {
    let bal = 0;
    for (const line of acc.journalLines) {
      if (acc.type === "ASSET" || acc.type === "EXPENSE") {
        bal += Number(line.debit) - Number(line.credit);
      } else {
        bal += Number(line.credit) - Number(line.debit);
      }
    }
    result[acc.code] = Math.round(bal * 100) / 100;
  }
  return result;
}

/** Trial balance line output. */
export async function getTrialBalance(organizationId: string) {
  const accounts = await prisma.gLAccount.findMany({
    where: { organizationId, isActive: true },
    include: { journalLines: true },
    orderBy: { code: "asc" },
  });

  return accounts.map((acc) => {
    let debit = 0;
    let credit = 0;
    for (const line of acc.journalLines) {
      debit += Number(line.debit);
      credit += Number(line.credit);
    }
    return {
      code: acc.code,
      name: acc.name,
      type: acc.type,
      debit: Math.round(debit * 100) / 100,
      credit: Math.round(credit * 100) / 100,
    };
  });
}

/** P&L summary: total revenue vs total expense (from journal entries). */
export async function getProfitAndLoss(organizationId: string) {
  const accounts = await prisma.gLAccount.findMany({
    where: { organizationId, isActive: true },
    include: { journalLines: true },
  });

  const types: Record<AccountType, number> = {
    ASSET: 0,
    LIABILITY: 0,
    EQUITY: 0,
    REVENUE: 0,
    EXPENSE: 0,
  };

  for (const acc of accounts) {
    for (const line of acc.journalLines) {
      const t = acc.type;
      if (t === "REVENUE") types[t] += Number(line.credit) - Number(line.debit);
      else if (t === "EXPENSE") types[t] += Number(line.debit) - Number(line.credit);
      else if (t === "ASSET") types[t] += Number(line.debit) - Number(line.credit);
      else if (t === "LIABILITY") types[t] += Number(line.credit) - Number(line.debit);
      else types[t] += Number(line.credit) - Number(line.debit); // equity
    }
  }

  return {
    revenue: Math.round(types.REVENUE * 100) / 100,
    expenses: Math.round(types.EXPENSE * 100) / 100,
    netIncome: Math.round((types.REVENUE - types.EXPENSE) * 100) / 100,
  };
}