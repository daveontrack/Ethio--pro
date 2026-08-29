import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatDate } from "@/lib/helpers";
import { Banknote, Clock, Package } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateInvoiceDialog } from "./_components/create-invoice-dialog";
import { InvoiceRowActions } from "./_components/invoice-row-actions";

export default async function InvoicesPage() {
  const ctx = await requirePermission("invoices.view");
  const canManage = ctx.permissions.includes("invoices.manage");

  const [invoices, customers, branches, products, openInvs] = await Promise.all([
    prisma.invoice.findMany({
      where: { organizationId: ctx.organizationId },
      include: { customer: true, items: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.invoice.findMany({
      where: { organizationId: ctx.organizationId, status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } },
      select: { total: true, amountPaid: true, dueDate: true },
    }),
  ]);

  const outstanding = openInvs.reduce((s, i) => s + (Number(i.total) - Number(i.amountPaid)), 0);
  const overdueCount = openInvs.filter((i) => Number(i.total) - Number(i.amountPaid) > 0 && i.dueDate < new Date()).length;

  return (
    <Shell>
      <PageHeader title="Invoices" description="Bills sent to customers for payment.">
        {canManage && (
          <CreateInvoiceDialog customers={customers} branches={branches} products={products} />
        )}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Total invoices" value={invoices.length} icon={<Package className="size-4" />} />
        <KpiCard
          label="Outstanding"
          value={formatMoney(outstanding, "ETB")}
          icon={<Banknote className="size-4" />}
          color="warning"
        />
        <KpiCard
          label="Overdue"
          value={overdueCount}
          icon={<Clock className="size-4" />}
          color="danger"
        />
      </div>

      {invoices.length === 0 ? (
        <EmptyState
          title="No invoices yet"
          description="Create an invoice to bill a customer."
          action={canManage ? (
            <CreateInvoiceDialog customers={customers} branches={branches} products={products} />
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
                  <TableHead>Issue date</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-24" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs font-medium">#{inv.number}</TableCell>
                    <TableCell className="text-sm">{inv.customer.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(inv.invoiceDate)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(inv.dueDate)}</TableCell>
                    <TableCell className="text-sm font-semibold tabular-nums">
                      {formatMoney(Number(inv.total), "ETB")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={inv.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <InvoiceRowActions id={inv.id} status={inv.status} />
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