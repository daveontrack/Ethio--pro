"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { applyInventoryMovement } from "@/lib/inventory";
import { z } from "zod";

const productSchema = z.object({
  name: z.string().trim().min(1).max(200),
  sku: z.string().optional().or(z.literal("")),
  brand: z.string().optional().or(z.literal("")),
  unit: z.string().default("pc"),
  categoryId: z.string().optional().or(z.literal("")),
  costPrice: z.coerce.number().min(0).optional(),
  sellingPrice: z.coerce.number().min(0).optional(),
  taxRate: z.coerce.number().min(0).max(100).default(15),
  reorderLevel: z.coerce.number().min(0).optional(),
  description: z.string().optional().or(z.literal("")),
});

export async function createProduct(input: z.infer<typeof productSchema>) {
  const res = await requirePermissionAction("products.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const exists = await prisma.product.findFirst({
    where: {
      organizationId: res.ctx.organizationId,
      name: { equals: data.name, mode: "insensitive" },
    },
  });
  if (exists) return { success: false as const, error: "A product with this name already exists" };

  const product = await prisma.product.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: data.name,
      sku: data.sku || null,
      brand: data.brand || null,
      unit: data.unit || "pc",
      categoryId: data.categoryId || null,
      costPrice: data.costPrice ?? null,
      sellingPrice: data.sellingPrice ?? null,
      taxRate: data.taxRate,
      reorderLevel: data.reorderLevel ?? null,
      description: data.description || null,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PRODUCT_CREATE",
    entity: "Product",
    entityId: product.id,
    after: { name: product.name, sku: product.sku },
  });
  return { success: true as const, data: { id: product.id } };
}

const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export async function createProductCategory(input: z.infer<typeof categorySchema>) {
  const res = await requirePermissionAction("products.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const exists = await prisma.productCategory.findFirst({
    where: { organizationId: res.ctx.organizationId, name: input.name },
  });
  if (exists) return { success: false as const, error: "Category already exists" };

  const category = await prisma.productCategory.create({
    data: { organizationId: res.ctx.organizationId, name: input.name },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PRODUCT_CATEGORY_CREATE",
    entity: "ProductCategory",
    entityId: category.id,
    after: { name: category.name },
  });
  return { success: true as const };
}

const warehouseSchema = z.object({
  name: z.string().trim().min(1).max(200),
  code: z.string().optional().or(z.literal("")),
  branchId: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  allowNegativeStock: z.boolean().optional().default(false),
});

export async function createWarehouse(input: z.infer<typeof warehouseSchema>) {
  const res = await requirePermissionAction("warehouses.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = warehouseSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const exists = await prisma.warehouse.findFirst({
    where: { organizationId: res.ctx.organizationId, name: { equals: data.name, mode: "insensitive" } },
  });
  if (exists) return { success: false as const, error: "Warehouse already exists" };

  const count = await prisma.warehouse.count({ where: { organizationId: res.ctx.organizationId } });

  const warehouse = await prisma.warehouse.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: data.name,
      code: data.code || null,
      branchId: data.branchId || null,
      address: data.address || null,
      allowNegativeStock: data.allowNegativeStock ?? false,
      isDefault: count === 0,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "WAREHOUSE_CREATE",
    entity: "Warehouse",
    entityId: warehouse.id,
    after: { name: warehouse.name },
  });
  return { success: true as const };
}

const adjustmentSchema = z.object({
  productId: z.string().min(1),
  warehouseId: z.string().min(1),
  quantity: z.coerce.number().refine((n) => n !== 0, { message: "Adjustment must not be zero" }),
  reason: z.string().trim().min(1).max(300),
  unitCost: z.coerce.number().min(0).optional(),
});

export async function adjustInventory(input: z.infer<typeof adjustmentSchema>) {
  const res = await requirePermissionAction("inventory.adjust");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = adjustmentSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  try {
    await prisma.$transaction(async (tx) => {
      await applyInventoryMovement({
        organizationId: res.ctx.organizationId,
        productId: data.productId,
        warehouseId: data.warehouseId,
        type: "ADJUSTMENT",
        quantity: data.quantity,
        unitCost: data.unitCost,
        reference: "manual-adjust",
        note: data.reason,
        createdById: employee?.id ?? null,
      });
    });
  } catch (e) {
    return { success: false as const, error: e instanceof Error ? e.message : "Adjustment failed" };
  }

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "INVENTORY_ADJUST",
    entity: "InventoryBalance",
    after: { productId: data.productId, warehouseId: data.warehouseId, quantity: data.quantity, reason: data.reason },
  });
  return { success: true as const };
}

const transferItem = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().positive(),
});

const transferSchema = z.object({
  fromWarehouseId: z.string().min(1),
  toWarehouseId: z.string().min(1),
  note: z.string().optional().or(z.literal("")),
  items: z.array(transferItem).min(1),
});

export async function createStockTransfer(input: z.infer<typeof transferSchema>) {
  const res = await requirePermissionAction("inventory.transfer");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = transferSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  if (input.fromWarehouseId === input.toWarehouseId) {
    return { success: false as const, error: "Source and destination warehouses must differ" };
  }

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  const employeeId = employee?.id ?? null;

  try {
    const transfer = await prisma.$transaction(async (tx) => {
      const created = await tx.stockTransfer.create({
        data: {
          organizationId: res.ctx.organizationId,
          fromWarehouseId: parsed.data.fromWarehouseId,
          toWarehouseId: parsed.data.toWarehouseId,
          note: parsed.data.note || null,
          createdById: employeeId,
          items: {
            create: parsed.data.items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
            })),
          },
        },
      });

      for (const item of parsed.data.items) {
        await applyInventoryMovement({
          organizationId: res.ctx.organizationId,
          productId: item.productId,
          warehouseId: parsed.data.fromWarehouseId,
          type: "TRANSFER_OUT",
          quantity: -item.quantity,
          reference: `ST-${created.id}`,
          note: parsed.data.note || undefined,
          createdById: employeeId,
          destinationWarehouseId: parsed.data.toWarehouseId,
        });
        await applyInventoryMovement({
          organizationId: res.ctx.organizationId,
          productId: item.productId,
          warehouseId: parsed.data.toWarehouseId,
          type: "TRANSFER_IN",
          quantity: item.quantity,
          reference: `ST-${created.id}`,
          note: parsed.data.note || undefined,
          createdById: employeeId,
        });
      }

      await tx.stockTransfer.update({
        where: { id: created.id },
        data: { status: "COMPLETED", completedAt: new Date() },
      });
      return created;
    });

    await logAudit({
      organizationId: res.ctx.organizationId,
      userId: res.session.user.id,
      action: "STOCK_TRANSFER_CREATE",
      entity: "StockTransfer",
      entityId: transfer.id,
      after: { from: parsed.data.fromWarehouseId, to: parsed.data.toWarehouseId, items: parsed.data.items.length },
    });
    return { success: true as const, data: { id: transfer.id } };
  } catch (e) {
    return { success: false as const, error: e instanceof Error ? e.message : "Transfer failed" };
  }
}