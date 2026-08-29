import { prisma } from "./db";
import type { InventoryTransactionType } from "./generated/prisma/enums";

/**
 * Applies a stock change to the product's balance in a warehouse.
 * Creates an InventoryTransaction row and updates InventoryBalance.
 * Fails (rolls back) if the resulting balance would be negative and
 * negative stock is not allowed for the org or warehouse.
 *
 * Must be called inside a Prisma $transaction.
 */
export async function applyInventoryMovement(tx: {
  organizationId: string;
  productId: string;
  warehouseId: string;
  type: InventoryTransactionType;
  quantity: number; // signed total movement (negative = out)
  unitCost?: number;
  reference?: string;
  note?: string;
  createdById?: string | null;
  destinationWarehouseId?: string;
}) {
  const { organizationId, productId, warehouseId } = tx;

  const [org, warehouse, product] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId }, select: { allowNegativeStock: true } }),
    prisma.warehouse.findUnique({ where: { id: warehouseId }, select: { allowNegativeStock: true } }),
    prisma.product.findUnique({ where: { id: productId } }),
  ]);

  const allowNegative = org?.allowNegativeStock || warehouse?.allowNegativeStock || false;

  const balance = await prisma.inventoryBalance.upsert({
    where: { organizationId_productId_warehouseId: { organizationId, productId, warehouseId } },
    create: {
      organizationId,
      productId,
      warehouseId,
      quantity: 0,
      avgCost: 0,
    },
    update: {},
  });

  const newQty = Number(balance.quantity) + tx.quantity;

  if (newQty < 0 && !allowNegative) {
    throw new Error(
      `Insufficient stock for ${product?.name ?? productId}. Available: ${balance.quantity}, requesting change of ${tx.quantity}.`
    );
  }

  await prisma.inventoryTransaction.create({
    data: {
      organizationId,
      productId,
      warehouseId,
      type: tx.type,
      quantity: tx.quantity,
      unitCost: tx.unitCost,
      reference: tx.reference,
      note: tx.note,
      createdById: tx.createdById ?? null,
      destinationWarehouseId: tx.destinationWarehouseId,
    },
  });

  await prisma.inventoryBalance.update({
    where: {
      organizationId_productId_warehouseId: { organizationId, productId, warehouseId },
    },
    data: {
      quantity: newQty,
      avgCost: Number(balance.avgCost),
    },
  });
}

/** Returns the on-hand quantity for a product in a warehouse (or across warehouses). */
export async function getStockOnHand(organizationId: string, productId: string, warehouseId?: string) {
  const balances = await prisma.inventoryBalance.findMany({
    where: { organizationId, productId, ...(warehouseId ? { warehouseId } : {}) },
  });
  return balances.reduce((s, b) => s + Number(b.quantity), 0);
}

/** List products at or below their reorder level. */
export async function getLowStockProducts(organizationId: string) {
  const products = await prisma.product.findMany({
    where: { organizationId, isActive: true },
    include: {
      balances: { include: { warehouse: true } },
    },
  });

  return products
    .filter((p) => {
      const onHand = p.balances.reduce((s, b) => s + Number(b.quantity), 0);
      return p.reorderLevel != null && onHand <= Number(p.reorderLevel);
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      onHand: p.balances.reduce((s, b) => s + Number(b.quantity), 0),
      reorderLevel: Number(p.reorderLevel ?? 0),
    }));
}

/** Inventory valuation = sum(qty * avgCost) across all balances. */
export async function getInventoryValuation(organizationId: string) {
  const balances = await prisma.inventoryBalance.findMany({
    where: { organizationId, quantity: { gt: 0 } },
    include: { product: { select: { name: true } } },
  });
  return balances.reduce((s, b) => s + Number(b.quantity) * Number(b.avgCost), 0);
}