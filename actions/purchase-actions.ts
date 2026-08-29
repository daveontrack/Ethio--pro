"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { nextNumber } from "@/lib/numbers";
import { applyInventoryMovement } from "@/lib/inventory";
import { z } from "zod";

const supplierSchema = z.object({
  name: z.string().trim().min(1).max(200),
  category: z.string().optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  taxId: z.string().optional().or(z.literal("")),
  paymentTerms: z.string().optional().or(z.literal("")),
});

export async function createSupplier(input: z.infer<typeof supplierSchema>) {
  const res = await requirePermissionAction("suppliers.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = supplierSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const exists = await prisma.supplier.findFirst({
    where: { organizationId: res.ctx.organizationId, name: { equals: data.name, mode: "insensitive" } },
  });
  if (exists) return { success: false as const, error: "Supplier already exists" };

  const supplier = await prisma.supplier.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: data.name,
      category: data.category || null,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address || null,
      city: data.city || null,
      taxId: data.taxId || null,
      paymentTerms: data.paymentTerms || null,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "SUPPLIER_CREATE",
    entity: "Supplier",
    entityId: supplier.id,
    after: { name: supplier.name },
  });
  return { success: true as const };
}

const prItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().positive(),
  expectedCost: z.coerce.number().min(0).optional().nullable(),
});

const prSchema = z.object({
  departmentId: z.string().optional().or(z.literal("")),
  branchId: z.string().optional().or(z.literal("")),
  expectedDate: z.string().optional().or(z.literal("")),
  note: z.string().optional().or(z.literal("")),
  items: z.array(prItemSchema).min(1),
});

export async function createPurchaseRequest(input: z.infer<typeof prSchema>) {
  const res = await requirePermissionAction("purchases.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = prSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  const number = await nextNumber(res.ctx.organizationId, "PR");
  const pr = await prisma.purchaseRequest.create({
    data: {
      organizationId: res.ctx.organizationId,
      number,
      requestedById: employee?.id ?? null,
      departmentId: data.departmentId || null,
      branchId: data.branchId || null,
      expectedDate: data.expectedDate ? new Date(data.expectedDate) : null,
      note: data.note || null,
      items: {
        create: data.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          expectedCost: i.expectedCost ?? null,
        })),
      },
    },
    include: { items: true },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PURCHASE_REQUEST_CREATE",
    entity: "PurchaseRequest",
    entityId: pr.id,
    after: { number: pr.number },
  });

  return { success: true as const, data: { number: pr.number } };
}

export async function submitPurchaseRequest(id: string) {
  const res = await requirePermissionAction("purchases.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const pr = await prisma.purchaseRequest.findFirst({ where: { id, organizationId: res.ctx.organizationId } });
  if (!pr) return { success: false as const, error: "Purchase request not found" };
  if (pr.status !== "DRAFT" && pr.status !== "REJECTED") {
    return { success: false as const, error: "Cannot submit in this status" };
  }

  await prisma.purchaseRequest.update({ where: { id }, data: { status: "PENDING_APPROVAL" } });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PURCHASE_REQUEST_SUBMIT",
    entity: "PurchaseRequest",
    entityId: id,
    after: { status: "PENDING_APPROVAL" },
  });
  return { success: true as const };
}

export async function approvePurchaseRequest(id: string) {
  const res = await requirePermissionAction("purchases.approve");
  if (!res.success) return { success: false as const, error: res.error };

  const pr = await prisma.purchaseRequest.findFirst({ where: { id, organizationId: res.ctx.organizationId } });
  if (!pr) return { success: false as const, error: "Purchase request not found" };
  if (pr.status !== "PENDING_APPROVAL") return { success: false as const, error: "Purchase request is not pending approval" };

  await prisma.purchaseRequest.update({ where: { id }, data: { status: "APPROVED" } });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PURCHASE_REQUEST_APPROVE",
    entity: "PurchaseRequest",
    entityId: id,
    after: { status: "APPROVED" },
  });
  return { success: true as const };
}

export async function rejectPurchaseRequest(id: string) {
  const res = await requirePermissionAction("purchases.approve");
  if (!res.success) return { success: false as const, error: res.error };

  const pr = await prisma.purchaseRequest.findFirst({ where: { id, organizationId: res.ctx.organizationId } });
  if (!pr) return { success: false as const, error: "Purchase request not found" };

  await prisma.purchaseRequest.update({ where: { id }, data: { status: "REJECTED" } });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PURCHASE_REQUEST_REJECT",
    entity: "PurchaseRequest",
    entityId: id,
    after: { status: "REJECTED" },
  });
  return { success: true as const };
}

const poItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().positive(),
  unitCost: z.coerce.number().min(0),
});

const poSchema = z.object({
  supplierId: z.string().min(1),
  purchaseRequestId: z.string().optional().or(z.literal("")),
  branchId: z.string().optional().or(z.literal("")),
  expectedDate: z.string().optional().or(z.literal("")),
  note: z.string().optional().or(z.literal("")),
  items: z.array(poItemSchema).min(1),
});

export async function createPurchaseOrder(input: z.infer<typeof poSchema>) {
  const res = await requirePermissionAction("purchases.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = poSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  const items = data.items.map((i) => {
    const subtotal = i.quantity * i.unitCost;
    return { ...i, subtotal };
  });
  const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
  const tax = subtotal * 0.15;

  const number = await nextNumber(res.ctx.organizationId, "PO");
  const po = await prisma.purchaseOrder.create({
    data: {
      organizationId: res.ctx.organizationId,
      number,
      supplierId: data.supplierId,
      purchaseRequestId: data.purchaseRequestId || null,
      branchId: data.branchId || null,
      expectedDate: data.expectedDate ? new Date(data.expectedDate) : null,
      subtotal,
      tax,
      total: subtotal + tax,
      createdById: employee?.id ?? null,
      note: data.note || null,
      items: {
        create: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitCost: i.unitCost,
        })),
      },
    },
  });

  if (data.purchaseRequestId) {
    await prisma.purchaseRequest.update({
      where: { id: data.purchaseRequestId },
      data: { status: "CONVERTED" },
    });
  }

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PURCHASE_ORDER_CREATE",
    entity: "PurchaseOrder",
    entityId: po.id,
    after: { number: po.number, total: Number(po.total) },
  });

  return { success: true as const, data: { number: po.number } };
}

export async function approvePurchaseOrder(id: string) {
  const res = await requirePermissionAction("purchases.approve");
  if (!res.success) return { success: false as const, error: res.error };

  const po = await prisma.purchaseOrder.findFirst({ where: { id, organizationId: res.ctx.organizationId } });
  if (!po) return { success: false as const, error: "Purchase order not found" };
  if (po.status === "CANCELLED") return { success: false as const, error: "Cannot approve a cancelled order" };

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  await prisma.purchaseOrder.update({
    where: { id },
    data: { status: "APPROVED", approvedById: employee?.id ?? null, approvedAt: new Date() },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PURCHASE_ORDER_APPROVE",
    entity: "PurchaseOrder",
    entityId: id,
    after: { status: "APPROVED" },
  });
  return { success: true as const };
}

export async function receivePurchaseOrder(purchaseOrderId: string, warehouseId: string, quantities: Record<string, number>, note?: string) {
  const res = await requirePermissionAction("purchases.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const po = await prisma.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, organizationId: res.ctx.organizationId },
    include: { items: true, supplier: true },
  });
  if (!po) return { success: false as const, error: "Purchase order not found" };
  if (po.status !== "APPROVED" && po.status !== "PARTIALLY_RECEIVED") {
    return { success: false as const, error: "Purchase order is not ready for receipt" };
  }

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  const employeeId = employee?.id ?? null;

  const itemsToReceive = po.items
    .map((item) => {
      const qty = Number(quantities[item.id] ?? 0);
      if (qty <= 0) return null;
      const remaining = Number(item.quantity) - Number(item.receivedQuantity);
      return { item, qty: Math.min(qty, remaining) };
    })
    .filter((x): x is { item: (typeof po.items)[number]; qty: number } => x !== null && x.qty > 0);

  if (itemsToReceive.length === 0) {
    return { success: false as const, error: "No quantities to receive" };
  }

  try {
    const grn = await prisma.$transaction(async (tx) => {
      const sequence = await nextNumber(res.ctx.organizationId, "GRN");
      const goodsReceipt = await tx.goodsReceipt.create({
        data: {
          organizationId: res.ctx.organizationId,
          number: await nextNumber(res.ctx.organizationId, "GRN"),
          purchaseOrderId,
          supplierId: po.supplierId,
          warehouseId,
          receivedById: employeeId,
          note: note ?? null,
          items: {
            create: itemsToReceive.map(({ item, qty }) => ({
              productId: item.productId,
              purchaseOrderItemId: item.id,
              quantity: qty,
              unitCost: Number(item.unitCost),
            })),
          },
        },
      });

      for (const { item, qty } of itemsToReceive) {
        await applyInventoryMovement({
          organizationId: res.ctx.organizationId,
          productId: item.productId,
          warehouseId,
          type: "GOODS_RECEIVED",
          quantity: qty,
          unitCost: Number(item.unitCost),
          reference: goodsReceipt.number,
          note: `GRN ${goodsReceipt.number} · PO ${po.number}`,
          createdById: employeeId,
        });

        await tx.purchaseOrderItem.update({
          where: { id: item.id },
          data: { receivedQuantity: Number(item.receivedQuantity) + qty },
        });
      }

      const allReceived = po.items.every((i) => Number(i.receivedQuantity) + (Number(quantities[i.id] ?? 0) > 0 ? Math.min(Number(quantities[i.id]), Number(i.quantity) - Number(i.receivedQuantity)) : 0) >= Number(i.quantity));
      await tx.purchaseOrder.update({
        where: { id: purchaseOrderId },
        data: { status: allReceived ? "RECEIVED" : "PARTIALLY_RECEIVED" },
      });

      return goodsReceipt;
    });

    await logAudit({
      organizationId: res.ctx.organizationId,
      userId: res.session.user.id,
      action: "GOODS_RECEIPT_CREATE",
      entity: "GoodsReceipt",
      entityId: grn.id,
      after: { number: grn.number, items: itemsToReceive.length },
    });
    return { success: true as const, data: { number: grn.number } };
  } catch (e) {
    return { success: false as const, error: e instanceof Error ? e.message : "Receipt failed" };
  }
}