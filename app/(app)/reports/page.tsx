import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/helpers";
import { getProfitAndLoss } from "@/lib/accounting";
import { TrendingUp, ShoppingCart, Receipt, Users } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function ReportsPage() {
  const ctx = await requirePermission("reports.view");

  const lowStockProducts = await prisma.product.findMany({
    where: { organizationId: ctx.organizationId, reorderLevel: { not: null } },
    include: { balances: true },
  });
  const lowStock = lowStockProducts.filter(
    (p) =>
      p.balances.reduce((s, i) => s + Number(i.quantity), 0) <
      Number(p.reorderLevel)
  ).length;

  const [
    pnl,
    revenue,
    customers,
    suppliers,
    overdueCount,
    topProducts,
    recentInvoices,
  ] = await Promise.all([
    getProfitAndLoss(ctx.organizationId),
    prisma.invoice.aggregate({
      where: { organizationId: ctx.organizationId, status: { in: ["SENT", "PARTIALLY_PAID"] } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.customer.count({ where: { organizationId: ctx.organizationId } }),
    prisma.supplier.count({ where: { organizationId: ctx.organizationId } }),
    prisma.invoice.count({
      where: { organizationId: ctx.organizationId, status: "OVERDUE" },
    }),
    prisma.salesOrderItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true },
      where: { salesOrder: { organizationId: ctx.organizationId } },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.invoice.findMany({
      where: { organizationId: ctx.organizationId, status: { not: "VOID" } },
      include: { customer: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const products = topProducts.length
    ? await prisma.product.findMany({
        where: { id: { in: topProducts.map((t) => t.productId).filter(Boolean) as string[] } },
        select: { id: true, name: true },
      })
    : [];

  return (
    <Shell>
      <PageHeader title="Reports" description="Business performance at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Net income"
          value={formatMoney(pnl.netIncome, "ETB")}
          hint="Revenue vs expenses"
          icon={<TrendingUp className="size-4" />}
          color={pnl.netIncome >= 0 ? "success" : "danger"}
        />
        <KpiCard
          label="Outstanding invoices"
          value={formatMoney(Number(revenue._sum.total ?? 0), "ETB")}
          hint={`${revenue._count} unpaid`}
          icon={<Receipt className="size-4" />}
          color="warning"
        />
        <KpiCard label="Customers" value={customers} hint={`${suppliers} suppliers`} icon={<Users className="size-4" />} />
        <KpiCard
          label="Overdue / low stock"
          value={`${overdueCount} / ${lowStock}`}
          hint="Needs attention"
          icon={<ShoppingCart className="size-4" />}
          color="danger"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent invoices</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentInvoices.length === 0 ? (
              <p className="px-6 py-8 text-sm text-muted-foreground">No invoices yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Number</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentInvoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs">#{inv.number}</TableCell>
                      <TableCell className="text-sm">{inv.customer.name}</TableCell>
                      <TableCell className="text-sm tabular-nums">{formatMoney(Number(inv.total), "ETB")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top selling products</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {products.length === 0 ? (
              <p className="px-6 py-8 text-sm text-muted-foreground">No sales data yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Units sold</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((t) => {
                    const product = products.find((p) => p.id === t.productId);
                    return (
                      <TableRow key={t.productId}>
                        <TableCell className="text-sm">{product?.name ?? "—"}</TableCell>
                        <TableCell className="text-sm tabular-nums">{Number(t._sum.quantity ?? 0)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}