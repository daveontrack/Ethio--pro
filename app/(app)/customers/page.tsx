import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateCustomerDialog } from "./_components/create-customer-dialog";

export default async function CustomersPage() {
  const ctx = await requirePermission("customers.view");
  const canManage = ctx.permissions.includes("customers.manage");

  const customers = await prisma.customer.findMany({
    where: { organizationId: ctx.organizationId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Shell>
      <PageHeader title="Customers" description="Companies and individuals you sell to.">
        {canManage && <CreateCustomerDialog />}
      </PageHeader>

      {customers.length === 0 ? (
        <EmptyState
          title="No customers yet"
          description="Add your first customer to start quoting and invoicing."
          action={canManage ? <CreateCustomerDialog /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Credit limit</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>
                      <div className="text-sm">{c.email ?? "—"}</div>
                      {c.phone && <div className="text-xs text-muted-foreground">{c.phone}</div>}
                    </TableCell>
                    <TableCell className="text-sm">{c.city ?? "—"}</TableCell>
                    <TableCell className="text-sm">
                      {c.creditLimit ? `${Number(c.creditLimit).toLocaleString()} ETB` : "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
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