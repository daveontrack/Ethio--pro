import { prisma } from "./db";

const SEQUENCE_KEYS = [
  "PR", // Purchase Request
  "PO", // Purchase Order
  "GRN", // Goods Receipt
  "QT", // Quotation
  "SO", // Sales Order
  "INV", // Invoice
  "SR", // Sales Return
  "JE", // Journal Entry
  "PAY", // Payment
  "PAYSLIP", // Payslip
] as const;

export type SequenceKey = (typeof SEQUENCE_KEYS)[number];

/**
 * Returns the next sequential document number for an organization,
 * e.g. "INV-0001". Uses an atomic upsert on SequenceCounter.
 */
export async function nextNumber(
  organizationId: string,
  key: SequenceKey,
  padding = 4
): Promise<string> {
  const counter = await prisma.sequenceCounter.upsert({
    where: {
      organizationId_key: { organizationId, key },
    },
    create: { organizationId, key, val: 1 },
    update: { val: { increment: 1 } },
  });

  return `${key}-${counter.val.toString().padStart(padding, "0")}`;
}

export function formatCurrencyAmount(value: number | string): number {
  return Math.round(Number(value) * 100) / 100;
}