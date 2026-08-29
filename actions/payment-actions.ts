"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { nextNumber } from "@/lib/numbers";
import { createJournalEntry } from "@/lib/accounting";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { ACCOUNT_CODES } from "@/constants";
import type { PaymentMethod } from "@/lib/generated/prisma/enums";
import { z } from "zod";

const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().positive(),
  method: z.string().default("BANK_TRANSFER"),
  reference: z.string().optional().or(z.literal("")),
  note: z.string().optional().or(z.literal("")),
  paidAt: z.string().optional().or(z.literal("")),
});

export async function createInvoiceCheckout(invoiceId: string) {
  const res = await requirePermissionAction("invoices.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, organizationId: res.ctx.organizationId },
    include: { customer: true },
  });
  if (!invoice) return { success: false as const, error: "Invoice not found" };

  const remaining = Number(invoice.total) - Number(invoice.amountPaid);
  if (remaining <= 0) return { success: false as const, error: "Invoice is already fully paid" };

  const appUrl = env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "etb",
          unit_amount: Math.round(remaining * 100),
          product_data: { name: `Invoice ${invoice.number} — ${invoice.customer.name}` },
        },
      },
    ],
    invoice_creation: { enabled: true },
    client_reference_id: invoice.id,
    metadata: { organizationId: res.ctx.organizationId, invoiceId: invoice.id },
    success_url: `${appUrl}/payment/success?invoice=${invoice.id}`,
    cancel_url: `${appUrl}/payment/failure`,
  });

  return { success: true as const, data: { url: session.url } };
}

export async function getInvoicePaymentLink(invoiceId: string) {
  return createInvoiceCheckout(invoiceId);
}

export async function recordPayment(input: z.infer<typeof paymentSchema>) {
  const res = await requirePermissionAction("payments.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const invoice = await prisma.invoice.findFirst({
    where: { id: parsed.data.invoiceId, organizationId: res.ctx.organizationId },
    include: { customer: true },
  });
  if (!invoice) return { success: false as const, error: "Invoice not found" };

  const remaining = Number(invoice.total) - Number(invoice.amountPaid);
  if (parsed.data.amount > remaining) {
    return { success: false as const, error: `Amount exceeds outstanding balance of ${remaining.toFixed(2)} ETB` };
  }

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  const employeeId = employee?.id ?? null;

  const number = await nextNumber(res.ctx.organizationId, "PAY");

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        organizationId: res.ctx.organizationId,
        number,
        customerId: invoice.customerId,
        invoiceId: invoice.id,
        amount: parsed.data.amount,
        method: parsed.data.method as PaymentMethod,
        reference: parsed.data.reference || null,
        status: "PAID",
        paidById: employeeId,
        paidAt: parsed.data.paidAt ? new Date(parsed.data.paidAt) : new Date(),
        note: parsed.data.note || null,
      },
    });

    const newPaid = Number(invoice.amountPaid) + parsed.data.amount;
    const newStatus =
      newPaid >= Number(invoice.total) ? "PAID" : invoice.status === "PAID" ? "PAID" : "PARTIALLY_PAID";

    await tx.invoice.update({
      where: { id: invoice.id },
      data: { amountPaid: newPaid, status: newStatus, paidAt: newStatus === "PAID" ? new Date() : invoice.paidAt },
    });

    try {
      await createJournalEntry({
        organizationId: res.ctx.organizationId,
        date: new Date(),
        description: `Payment ${number} — ${invoice.customer.name}`,
        reference: payment.id,
        source: "PAYMENT",
        createdById: employeeId,
        lines: [
          { accountCode: ACCOUNT_CODES.BANK, debit: parsed.data.amount, note: "Received from customer" },
          { accountCode: ACCOUNT_CODES.ACCOUNTS_RECEIVABLE, credit: parsed.data.amount },
        ],
      });
    } catch {
      // GL posting is best-effort; payment still stands.
    }

    return payment;
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PAYMENT_RECORD",
    entity: "Payment",
    entityId: result.id,
    after: { number, amount: parsed.data.amount, invoiceId: invoice.number },
  });

  return { success: true as const, data: { number } };
}