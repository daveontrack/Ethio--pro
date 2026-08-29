import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { nextNumber } from "@/lib/numbers";
import { createJournalEntry } from "@/lib/accounting";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { ACCOUNT_CODES } from "@/constants";

async function applyStripePayment(input: {
  organizationId: string;
  invoiceId: string;
  paymentIntentId: string;
  amountReceived: number;
  customerId?: string | null;
}) {
  const invoice = await prisma.invoice.findFirst({
    where: { id: input.invoiceId, organizationId: input.organizationId },
    include: { customer: true },
  });
  if (!invoice) {
    return { ok: false as const, reason: "invoice_not_found" };
  }

  const existing = await prisma.payment.findUnique({
    where: { stripePaymentIntentId: input.paymentIntentId },
  });
  if (existing) {
    return { ok: true as const, reason: "already_processed" };
  }

  const amount = Math.round(input.amountReceived * 100) / 100;
  const newlyPaid = Number(invoice.amountPaid) + amount;

  const number = await nextNumber(input.organizationId, "PAY");

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        organizationId: input.organizationId,
        number,
        customerId: invoice.customerId,
        invoiceId: invoice.id,
        amount,
        method: "STRIPE",
        status: "PAID",
        stripeCustomerId: input.customerId ?? null,
        stripePaymentIntentId: input.paymentIntentId,
        paidAt: new Date(),
      },
    });

    await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        amountPaid: newlyPaid,
        status: newlyPaid >= Number(invoice.total) ? "PAID" : "PARTIALLY_PAID",
        paidAt: newlyPaid >= Number(invoice.total) ? new Date() : invoice.paidAt,
      },
    });

    try {
      await createJournalEntry({
        organizationId: input.organizationId,
        date: new Date(),
        description: `Payment ${number} — ${invoice.customer.name} (Stripe)`,
        reference: payment.id,
        source: "PAYMENT",
        lines: [
          { accountCode: ACCOUNT_CODES.BANK, debit: amount, note: "Card payment received" },
          { accountCode: ACCOUNT_CODES.ACCOUNTS_RECEIVABLE, credit: amount },
        ],
      });
    } catch {
      // best-effort GL posting
    }
  });

  return { ok: true as const, reason: "processed" };
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const headersList = await headers();
  const sig = headersList.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  type StripeEvent = {
    type: string;
    data: { object: Record<string, unknown> };
  };

  let event: StripeEvent;
  try {
    event = stripe.webhooks.constructEvent(body, sig, env.STRIPE_WEBHOOK_SECRET) as unknown as StripeEvent;
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as {
        payment_intent?: string | null;
        metadata?: Record<string, string> | null;
        client_reference_id?: string | null;
        amount_total?: number | null;
        customer?: string | null;
      };
      const paymentIntentId = session.payment_intent ?? null;
      const invoiceId =
        (session.metadata?.invoiceId as string | undefined) ??
        (session.client_reference_id as string | undefined);

      if (paymentIntentId && invoiceId && session.metadata?.organizationId) {
        await applyStripePayment({
          organizationId: session.metadata.organizationId,
          invoiceId,
          paymentIntentId,
          amountReceived: (session.amount_total ?? 0) / 100,
          customerId: session.customer ?? null,
        });
      }
    }

    if (event.type === "payment_intent.succeeded") {
      const intent = event.data.object as {
        id: string;
        amount_received: number;
        metadata?: Record<string, string>;
        customer?: string | null;
      };
      const invoiceId = intent.metadata?.invoiceId;
      const organizationId = intent.metadata?.organizationId;
      if (invoiceId && organizationId) {
        await applyStripePayment({
          organizationId,
          invoiceId,
          paymentIntentId: intent.id,
          amountReceived: (intent.amount_received ?? 0) / 100,
          customerId: intent.customer ?? null,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook processing failed:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}