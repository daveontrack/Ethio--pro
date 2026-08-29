import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/helpers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreatePurchaseRequestDialog } from "./_components/create-purchase-request-dialog";
import { PurchaseRequestActions } from "./_components/purchase-request-actions";

export default async function PurchaseRequestsPage() {
  const ctx = await requirePermission("purchases.view");
  const canManage = ctx.permissions.includes("purchases.manage");
  const canApprove = ctx.permissions.includes("purchases.approve");

  const [requests, departments, branches, products, employees] = await Promise.all([
    prisma.purchaseRequest.findMany({
      where: { organizationId: ctx.organizationId },
      include: { department: true, items: { include: { product: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.department.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.employee.findMany({
      where: { organizationId: ctx.organizationId },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  const requesterName = (id: string | null) => {
    if (!id) return "—";
    const emp = employees.find((e) => e.id === id);
    return emp ? `${emp.firstName} ${emp.lastName}` : "—";
  };

  return (
    <Shell>
      <PageHeader title="Purchase Requests" description="Internal requests to buy goods and services.">
        {canManage && (
          <CreatePurchaseRequestDialog departments={departments} branches={branches} products={products} />
        )}
      </PageHeader>

      {requests.length === 0 ? (
        <EmptyState
          title="No purchase requests"
          description="Create a request when a department needs to buy something."
          action={canManage ? (
            <CreatePurchaseRequestDialog departments={departments} branches={branches} products={products} />
          ) : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Requested by</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  {(canApprove || canManage) && <TableHead className="w-32" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-medium">#{r.number}</TableCell>
                    <TableCell className="text-sm">{r.department?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm">{requesterName(r.requestedById)}</TableCell>
                    <TableCell className="text-sm tabular-nums">{r.items.reduce((s, i) => s + Number(i.quantity), 0)} units</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(r.requestedDate)}</TableCell>
                    <TableCell>
                      <StatusBadge status={r.status} />
                    </TableCell>
                    {(canApprove || canManage) && (
                      <TableCell>
                        <PurchaseRequestActions id={r.id} status={r.status} canApprove={canApprove} canManage={canManage} />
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