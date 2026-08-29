"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { nextNumber } from "@/lib/numbers";
import { applyInventoryMovement } from "@/lib/inventory";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/resend";
import { z } from "zod";

const itemSchema = z.object({
  productId: z.string().optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  quantity: z.coerce.number().positive(),
  unitPrice: z.coerce.number().min(0),
  discount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(15),
});

const quotationSchema = z.object({
  customerId: z.string().min(1),
  branchId: z.string().optional().or(z.literal("")),
  validUntil: z.string().optional().or(z.literal("")),
  note: z.string().optional().or(z.literal("")),
  items: z.array(itemSchema).min(1),
});

export async function createQuotation(input: z.infer<typeof quotationSchema>) {
  const res = await requirePermissionAction("quotations.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = quotationSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  const employeeId = employee?.id ?? null;

  const items = data.items.map((i) => {
    const lineTotal = i.quantity * i.unitPrice - i.discount;
    const lineTax = lineTotal * (i.taxRate / 100);
    return { ...i, lineTotal, lineTax };
  });
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const tax = items.reduce((s, i) => s + i.lineTax, 0);

  const number = await nextNumber(res.ctx.organizationId, "QT");
  const quotation = await prisma.quotation.create({
    data: {
      organizationId: res.ctx.organizationId,
      number,
      customerId: data.customerId,
      branchId: data.branchId || null,
      validUntil: data.validUntil ? new Date(data.validUntil) : null,
      note: data.note || null,
      subtotal,
      tax,
      total: subtotal + tax,
      createdById: employeeId,
      items: {
        create: items.map((i) => ({
          productId: i.productId || null,
          description: i.description ?? i.productId ?? "Item",
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discount: i.discount,
          taxRate: i.taxRate,
        })),
      },
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "QUOTATION_CREATE",
    entity: "Quotation",
    entityId: quotation.id,
    after: { number, total: Number(quotation.total) },
  });
  return { success: true as const, data: { number } };
}

export async function sendQuotation(id: string) {
  const res = await requirePermissionAction("quotations.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const q = await prisma.quotation.findFirst({ where: { id, organizationId: res.ctx.organizationId } });
  if (!q) return { success: false as const, error: "Quotation not found" };
  if (q.status !== "DRAFT") return { success: false as const, error: "Already sent" };

  await prisma.quotation.update({ where: { id }, data: { status: "SENT" } });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "QUOTATION_SEND",
    entity: "Quotation",
    entityId: id,
    after: { status: "SENT" },
  });
  return { success: true as const };
}

const soSchema = z.object({
  customerId: z.string().min(1),
  quotationId: z.string().optional().or(z.literal("")),
  branchId: z.string().optional().or(z.literal("")),
  deliveryDate: z.string().optional().or(z.literal("")),
  note: z.string().optional().or(z.literal("")),
  items: z.array(itemSchema).min(1),
});

export async function createSalesOrder(input: z.infer<typeof soSchema>) {
  const res = await requirePermissionAction("sales.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = soSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  const employeeId = employee?.id ?? null;

  const items = data.items.map((i) => {
    const lineTotal = i.quantity * i.unitPrice - i.discount;
    const lineTax = lineTotal * (i.taxRate / 100);
    return { ...i, lineTotal, lineTax };
  });
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const tax = items.reduce((s, i) => s + i.lineTax, 0);

  const number = await nextNumber(res.ctx.organizationId, "SO");
  const so = await prisma.salesOrder.create({
    data: {
      organizationId: res.ctx.organizationId,
      number,
      customerId: data.customerId,
      quotationId: data.quotationId || null,
      branchId: data.branchId || null,
      deliveryDate: data.deliveryDate ? new Date(data.deliveryDate) : null,
      note: data.note || null,
      subtotal,
      tax,
      total: subtotal + tax,
      createdById: employeeId,
      items: {
        create: items.map((i) => ({
          productId: i.productId || null,
          description: i.description ?? i.productId ?? "Item",
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discount: i.discount,
          taxRate: i.taxRate,
        })),
      },
    },
  });

  if (data.quotationId) {
    await prisma.quotation.update({ where: { id: data.quotationId }, data: { status: "CONVERTED" } });
  }

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "SALES_ORDER_CREATE",
    entity: "SalesOrder",
    entityId: so.id,
    after: { number, total: Number(so.total) },
  });
  return { success: true as const, data: { number } };
}

export async function confirmSalesOrder(id: string) {
  const res = await requirePermissionAction("sales.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const so = await prisma.salesOrder.findFirst({
    where: { id, organizationId: res.ctx.organizationId },
    include: { items: true },
  });
  if (!so) return { success: false as const, error: "Sales order not found" };
  if (so.status !== "DRAFT") return { success: false as const, error: "Already confirmed" };

  // Deduct stock on confirmation (fulfillment model).
  const warehouse = await prisma.warehouse.findFirst({
    where: { organizationId: res.ctx.organizationId, isDefault: true },
  });
  const warehouseId = warehouse?.id ?? (await prisma.warehouse.findFirst({
    where: { organizationId: res.ctx.organizationId },
  }))?.id;

  if (!warehouseId) {
    return { success: false as const, error: "No warehouse configured. Create a warehouse first." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const item of so.items) {
        if (!item.productId) continue;
        await applyInventoryMovement({
          organizationId: res.ctx.organizationId,
          productId: item.productId,
          warehouseId,
          type: "SALE",
          quantity: -Number(item.quantity),
          reference: so.number,
          note: `SO ${so.number}`,
        });
        await tx.salesOrderItem.update({
          where: { id: item.id },
          data: { deliveredQuantity: Number(item.deliveredQuantity) + Number(item.quantity) },
        });
      }
      await tx.salesOrder.update({ where: { id }, data: { status: "CONFIRMED" } });
    });
  } catch (e) {
    return { success: false as const, error: e instanceof Error ? e.message : "Could not confirm order (insufficient stock?)" };
  }

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "SALES_ORDER_CONFIRM",
    entity: "SalesOrder",
    entityId: id,
    after: { status: "CONFIRMED" },
  });
  return { success: true as const };
}

const invoiceSchema = z.object({
  customerId: z.string().min(1),
  salesOrderId: z.string().optional().or(z.literal("")),
  branchId: z.string().optional().or(z.literal("")),
  invoiceDate: z.string().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
  note: z.string().optional().or(z.literal("")),
  items: z.array(itemSchema).min(1),
});

export async function createInvoice(input: z.infer<typeof invoiceSchema>) {
  const res = await requirePermissionAction("invoices.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = invoiceSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  const employeeId = employee?.id ?? null;

  const items = data.items.map((i) => {
    const lineTotal = i.quantity * i.unitPrice - i.discount;
    const lineTax = lineTotal * (i.taxRate / 100);
    return { ...i, lineTotal, lineTax };
  });
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const tax = items.reduce((s, i) => s + i.lineTax, 0);

  const number = await nextNumber(res.ctx.organizationId, "INV");
  const invoice = await prisma.invoice.create({
    data: {
      organizationId: res.ctx.organizationId,
      number,
      customerId: data.customerId,
      salesOrderId: data.salesOrderId || null,
      branchId: data.branchId || null,
      invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : new Date(),
      dueDate: data.dueDate ? new Date(data.dueDate) : new Date(Date.now() + 30 * 86400000),
      note: data.note || null,
      subtotal,
      tax,
      total: subtotal + tax,
      createdById: employeeId,
      items: {
        create: items.map((i) => ({
          productId: i.productId || null,
          description: i.description ?? i.productId ?? "Item",
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discount: i.discount,
          taxRate: i.taxRate,
        })),
      },
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "INVOICE_CREATE",
    entity: "Invoice",
    entityId: invoice.id,
    after: { number, total: Number(invoice.total) },
  });
  return { success: true as const, data: { id: invoice.id, number } };
}

export async function sendInvoice(id: string) {
  const res = await requirePermissionAction("invoices.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const invoice = await prisma.invoice.findFirst({
    where: { id, organizationId: res.ctx.organizationId },
    include: { customer: true, organization: true },
  });
  if (!invoice) return { success: false as const, error: "Invoice not found" };
  if (invoice.status !== "DRAFT") return { success: false as const, error: "Invoice has already been sent" };

  const remaining = Number(invoice.total) - Number(invoice.amountPaid);
  const appUrl = env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "etb",
          unit_amount: Math.max(0, Math.round(remaining * 100)),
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

  await prisma.invoice.update({
    where: { id },
    data: { status: "SENT" },
  });

  if (invoice.customer.email) {
    try {
      await sendEmail({
        to: invoice.customer.email,
        subject: `Invoice ${invoice.number} from ${invoice.organization.name}`,
        text: `Dear ${invoice.customer.name},\n\nYour invoice ${invoice.number} is ready for payment.\n\nAmount: ${invoice.total} ETB\nPay online: ${session.url}\n\nThank you.`,
      });
    } catch {
      // Email is best-effort; the payment link is returned below.
    }
  }

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "INVOICE_SEND",
    entity: "Invoice",
    entityId: id,
    after: { status: "SENT", paymentUrl: session.url },
  });

  return { success: true as const, data: { url: session.url } };
}