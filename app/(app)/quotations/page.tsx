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
import { CreateQuotationDialog } from "./_components/create-quotation-dialog";
import { QuotationActions } from "./_components/quotation-actions";

export default async function QuotationsPage() {
  const ctx = await requirePermission("quotations.view");
  const canManage = ctx.permissions.includes("quotations.manage");

  const [quotations, customers, branches, products] = await Promise.all([
    prisma.quotation.findMany({
      where: { organizationId: ctx.organizationId },
      include: { customer: true, items: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
  ]);

  return (
    <Shell>
      <PageHeader title="Quotations" description="Price quotes sent to customers.">
        {canManage && (
          <CreateQuotationDialog customers={customers} branches={branches} products={products} />
        )}
      </PageHeader>

      {quotations.length === 0 ? (
        <EmptyState
          title="No quotations yet"
          description="Send your customers a quote before creating an order."
          action={canManage ? (
            <CreateQuotationDialog customers={customers} branches={branches} products={products} />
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
                  <TableHead>Date</TableHead>
                  <TableHead>Valid until</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-24" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {quotations.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-mono text-xs font-medium">#{q.number}</TableCell>
                    <TableCell className="text-sm">{q.customer.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(q.quotationDate)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{q.validUntil ? formatDate(q.validUntil) : "—"}</TableCell>
                    <TableCell className="text-sm font-semibold tabular-nums">
                      {formatMoney(Number(q.total), "ETB")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={q.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <QuotationActions id={q.id} status={q.status} />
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