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
import { CreateSalesOrderDialog } from "./_components/create-sales-order-dialog";
import { SalesOrderActions } from "./_components/sales-order-actions";

export default async function SalesOrdersPage() {
  const ctx = await requirePermission("sales.view");
  const canManage = ctx.permissions.includes("sales.manage");

  const [orders, customers, quotations, branches, products] = await Promise.all([
    prisma.salesOrder.findMany({
      where: { organizationId: ctx.organizationId },
      include: { customer: true, items: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.quotation.findMany({
      where: { organizationId: ctx.organizationId, status: "SENT" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <Shell>
      <PageHeader title="Sales Orders" description="Confirmed customer orders and fulfillment.">
        {canManage && (
          <CreateSalesOrderDialog customers={customers} quotations={quotations} branches={branches} products={products} />
        )}
      </PageHeader>

      {orders.length === 0 ? (
        <EmptyState
          title="No sales orders yet"
          description="Turn quotations into confirmed orders."
          action={canManage ? (
            <CreateSalesOrderDialog customers={customers} quotations={quotations} branches={branches} products={products} />
          ) : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Order date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-24" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-medium">#{o.number}</TableCell>
                    <TableCell className="text-sm">{o.customer.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(o.orderDate)}</TableCell>
                    <TableCell className="text-sm font-semibold tabular-nums">
                      {formatMoney(Number(o.total), "ETB")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={o.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <SalesOrderActions id={o.id} status={o.status} />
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