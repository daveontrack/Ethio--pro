import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatDate } from "@/lib/helpers";
import { CreditCard, Banknote, TrendingUp } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RecordPaymentDialog } from "./_components/record-payment-dialog";

export default async function PaymentsPage() {
  const ctx = await requirePermission("payments.view");
  const canManage = ctx.permissions.includes("payments.manage");

  const [payments, openInvoices, total] = await Promise.all([
    prisma.payment.findMany({
      where: { organizationId: ctx.organizationId },
      include: { customer: true, invoice: true, supplier: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.invoice.findMany({
      where: { organizationId: ctx.organizationId, status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } },
      include: { customer: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.payment.aggregate({
      where: { organizationId: ctx.organizationId, status: "PAID" },
      _sum: { amount: true },
    }),
  ]);

  const openInvoiceRows = openInvoices.map((inv) => ({
    id: inv.id,
    number: inv.number,
    total: Number(inv.total),
    amountPaid: Number(inv.amountPaid),
    customer: { name: inv.customer.name },
  }));

  return (
    <Shell>
      <PageHeader title="Payments" description="Money received from customers and paid to suppliers.">
        {canManage && <RecordPaymentDialog invoices={openInvoiceRows} />}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          label="Total received"
          value={formatMoney(Number(total._sum.amount ?? 0), "ETB")}
          icon={<Banknote className="size-4" />}
          color="success"
        />
        <KpiCard label="Payments recorded" value={payments.length} icon={<CreditCard className="size-4" />} />
        <KpiCard
          label="Open invoices"
          value={openInvoices.length}
          icon={<TrendingUp className="size-4" />}
          color="warning"
        />
      </div>

      {payments.length === 0 ? (
        <EmptyState title="No payments yet" description="Record customer payments against invoices." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Payer</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs font-medium">#{p.number}</TableCell>
                    <TableCell className="text-sm">{p.customer?.name ?? p.supplier?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm">{p.invoice ? `#${p.invoice.number}` : "—"}</TableCell>
                    <TableCell className="text-sm">{p.method.replace(/_/g, " ")}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.paidAt ? formatDate(p.paidAt) : formatDate(p.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm font-semibold tabular-nums">
                      {formatMoney(Number(p.amount), "ETB")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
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