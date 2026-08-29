import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/helpers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function AuditLogsPage() {
  const ctx = await requirePermission("audit.view");

  const logs = await prisma.auditLog.findMany({
    where: { organizationId: ctx.organizationId },
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <Shell>
      <PageHeader title="Audit logs" description="A trail of every sensitive action taken in this workspace." />

      {logs.length === 0 ? (
        <EmptyState title="No audit events yet" description="Actions like payments, approvals and deletions will be recorded here." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDateTime(l.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {l.user ? (l.user.name || l.user.email) : "System"}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 font-mono text-xs">
                        {l.action.replace(/_/g, " ").toLowerCase()}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{l.entity}</TableCell>
                    <TableCell className="max-w-[320px] truncate text-sm text-muted-foreground">
                      {l.afterValue ? JSON.stringify(l.afterValue) : "—"}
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