import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { getInventoryValuation } from "@/lib/inventory";
import { Boxes, AlertTriangle, Wallet } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { InventoryActions } from "./_components/inventory-actions";

export default async function InventoryPage() {
  const ctx = await requirePermission("inventory.view");
  const canManage =
    ctx.permissions.includes("inventory.adjust") || ctx.permissions.includes("inventory.transfer");

  const [balances, products, warehouses, valuation] = await Promise.all([
    prisma.inventoryBalance.findMany({
      where: { organizationId: ctx.organizationId },
      include: {
        product: { select: { id: true, name: true, sku: true, unit: true, reorderLevel: true, isActive: true } },
        warehouse: { select: { id: true, name: true } },
      },
      orderBy: { product: { name: "asc" } },
    }),
    prisma.product.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.warehouse.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    getInventoryValuation(ctx.organizationId),
  ]);

  const totalUnits = balances.reduce((s, b) => s + Number(b.quantity), 0);
  const lowStock = balances.filter((b) => Number(b.quantity) <= Number(b.product.reorderLevel ?? 0)).length;

  return (
    <Shell>
      <PageHeader
        title="Inventory"
        description="Stock levels across all warehouses."
      >
        {canManage && <InventoryActions products={products} warehouses={warehouses} />}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Stock value" value={`${valuation.toLocaleString()} ETB`} icon={<Wallet className="size-4" />} />
        <KpiCard label="Units on hand" value={totalUnits.toLocaleString()} icon={<Boxes className="size-4" />} color="info" />
        <KpiCard
          label="Low stock lines"
          value={lowStock}
          hint="At or below reorder level"
          icon={<AlertTriangle className="size-4" />}
          color="warning"
        />
      </div>

      {balances.length === 0 ? (
        <EmptyState title="No stock balances" description="Receive goods or adjust stock to start tracking inventory." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead className="text-right">On hand</TableHead>
                  <TableHead className="text-right">Avg cost</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {balances.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.product.name}</TableCell>
                    <TableCell className="font-mono text-xs">{b.product.sku ?? "—"}</TableCell>
                    <TableCell className="text-sm">{b.warehouse.name}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(b.quantity)} {b.product.unit}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{Number(b.avgCost).toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {(Number(b.quantity) * Number(b.avgCost)).toLocaleString()} ETB
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </Shell>
  );
}