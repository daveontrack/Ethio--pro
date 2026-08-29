import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateSupplierDialog } from "./_components/create-supplier-dialog";

export default async function SuppliersPage() {
  const ctx = await requirePermission("suppliers.view");
  const canManage = ctx.permissions.includes("suppliers.manage");

  const suppliers = await prisma.supplier.findMany({
    where: { organizationId: ctx.organizationId },
    orderBy: { name: "asc" },
  });

  return (
    <Shell>
      <PageHeader title="Suppliers" description="Vendors you buy goods and services from.">
        {canManage && <CreateSupplierDialog />}
      </PageHeader>

      {suppliers.length === 0 ? (
        <EmptyState
          title="No suppliers yet"
          description="Add vendors to create purchase orders."
          action={canManage ? <CreateSupplierDialog /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Terms</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>
                      <div className="text-sm">{s.email ?? "—"}</div>
                      {s.phone && <div className="text-xs text-muted-foreground">{s.phone}</div>}
                    </TableCell>
                    <TableCell className="text-sm">{s.category ?? "—"}</TableCell>
                    <TableCell className="text-sm">{s.city ?? "—"}</TableCell>
                    <TableCell className="text-sm">{s.paymentTerms ?? "—"}</TableCell>
                    <TableCell>
                      <StatusBadge status={s.status} />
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