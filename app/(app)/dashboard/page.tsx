import Link from "next/link";
import {
  Banknote,
  Receipt,
  Users,
  ArrowUpRight,
  AlertTriangle,
} from "lucide-react";
import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell, KpiCard } from "@/components/erp/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/erp/status-badge";
import { Button } from "@/components/ui/button";
import { formatMoney, formatDate } from "@/lib/helpers";

export default async function DashboardPage() {
  const ctx = await requirePermission("dashboard.view");
  const orgId = ctx.organizationId;

  const [openInvoices, lowStock, paidThisMonth, customers, employeesCount, recentInvoices] =
    await Promise.all([
      prisma.invoice.findMany({ where: { organizationId: orgId, status: "SENT" }, select: { total: true, amountPaid: true } }),
      prisma.inventoryBalance.findMany({
        where: { organizationId: orgId },
        include: {
          product: { select: { name: true, reorderLevel: true } },
          warehouse: { select: { name: true } },
        },
      }),
      prisma.payment.aggregate({
        where: { organizationId: orgId, status: "PAID", paidAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } },
        _sum: { amount: true },
      }),
      prisma.customer.count({ where: { organizationId: orgId } }),
      prisma.employee.count({ where: { organizationId: orgId, status: "ACTIVE" } }),
      prisma.invoice.findMany({
        where: { organizationId: orgId },
        include: { customer: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

  const outstanding = openInvoices
    .reduce((sum, i) => sum + (Number(i.total) - Number(i.amountPaid)), 0);

  const lowStockItems = lowStock
    .filter((b) => Number(b.quantity) <= Number(b.product.reorderLevel ?? 0))
    .slice(0, 5);

  return (
    <Shell>
      <PageHeader
        title={`Welcome back`}
        description={`${ctx.organizationName} · ${ctx.organizationSlug}`}
      >
        <Button asChild size="sm" variant="outline">
          <Link href="/invoices/new">New invoice</Link>
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Outstanding receivables"
          value={formatMoney(outstanding, "ETB")}
          hint={`${openInvoices.length} open invoice(s)`}
          icon={<Banknote className="size-4" />}
        />
        <KpiCard
          label="Collected this month"
          value={formatMoney(Number(paidThisMonth._sum.amount ?? 0), "ETB")}
          hint="Successful payments"
          icon={<Receipt className="size-4" />}
          color="success"
        />
        <KpiCard
          label="Customers"
          value={customers}
          icon={<Users className="size-4" />}
          color="info"
        />
        <KpiCard
          label="Active employees"
          value={employeesCount}
          icon={<Users className="size-4" />}
          color="warning"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent invoices</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/invoices">
                View all <ArrowUpRight className="ml-1 size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentInvoices.length === 0 ? (
              <p className="text-sm text-muted-foreground">No invoices yet — create one to get started.</p>
            ) : (
              <ul className="divide-y">
                {recentInvoices.map((inv) => (
                  <li key={inv.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{inv.customer.name}</p>
                      <p className="text-xs text-muted-foreground">
                        #{inv.number} · {formatDate(inv.invoiceDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={inv.status} />
                      <span className="text-sm font-semibold tabular-nums">
                        {formatMoney(Number(inv.total), "ETB")}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="size-4 text-amber-500" />
              Low stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">All products are within reorder levels.</p>
            ) : (
              <ul className="space-y-3">
                {lowStockItems.map((b) => (
                  <li key={b.id} className="flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{b.product.name}</p>
                      <p className="text-xs text-muted-foreground">{b.warehouse.name}</p>
                    </div>
                    <span className="text-xs font-medium tabular-nums text-amber-600">
                      {Number(b.quantity)} / {Number(b.product.reorderLevel ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}