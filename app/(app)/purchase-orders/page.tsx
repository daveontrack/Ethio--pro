import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatDate } from "@/lib/helpers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreatePurchaseOrderDialog } from "./_components/create-purchase-order-dialog";
import { PurchaseOrderActions } from "./_components/purchase-order-actions";

export default async function PurchaseOrdersPage() {
  const ctx = await requirePermission("purchases.view");
  const canManage = ctx.permissions.includes("purchases.manage");
  const canApprove = ctx.permissions.includes("purchases.approve");

  const [orders, suppliers, branches, products, warehouses, purchaseRequests] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: { organizationId: ctx.organizationId },
      include: { supplier: true, items: { include: { product: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.supplier.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.warehouse.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.purchaseRequest.findMany({
      where: { organizationId: ctx.organizationId, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <Shell>
      <PageHeader title="Purchase Orders" description="Orders placed with your suppliers.">
        {canManage && (
          <CreatePurchaseOrderDialog
            suppliers={suppliers}
            branches={branches}
            products={products}
            purchaseRequests={purchaseRequests}
          />
        )}
      </PageHeader>

      {orders.length === 0 ? (
        <EmptyState
          title="No purchase orders"
          description="Create an order to buy from a supplier."
          action={canManage ? (
            <CreatePurchaseOrderDialog
              suppliers={suppliers}
              branches={branches}
              products={products}
              purchaseRequests={purchaseRequests}
            />
          ) : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  {(canApprove || canManage) && <TableHead className="w-36" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-medium">#{o.number}</TableCell>
                    <TableCell className="text-sm">{o.supplier.name}</TableCell>
                    <TableCell className="text-sm tabular-nums">{o.items.length} lines</TableCell>
                    <TableCell className="text-sm font-medium tabular-nums">{formatMoney(Number(o.total), "ETB")}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(o.orderDate)}</TableCell>
                    <TableCell>
                      <StatusBadge status={o.status} />
                    </TableCell>
                    {(canApprove || canManage) && (
                      <TableCell>
                        <PurchaseOrderActions
                          id={o.id}
                          status={o.status}
                          canApprove={canApprove}
                          canManage={canManage}
                          items={o.items.map((i) => ({
                            id: i.id,
                            product: { name: i.product.name },
                            quantity: Number(i.quantity),
                            receivedQuantity: Number(i.receivedQuantity),
                          }))}
                          warehouses={warehouses}
                        />
                      </TableCell>
                    )}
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