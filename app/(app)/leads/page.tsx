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
import { CreateLeadDialog } from "./_components/create-lead-dialog";
import { LeadRowActions } from "./_components/lead-row-actions";

export default async function LeadsPage() {
  const ctx = await requirePermission("leads.view");
  const canManage = ctx.permissions.includes("leads.manage");

  const leads = await prisma.lead.findMany({
    where: { organizationId: ctx.organizationId },
    include: { opportunities: { select: { id: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Shell>
      <PageHeader title="Leads" description="Track potential buyers through your pipeline.">
        {canManage && <CreateLeadDialog />}
      </PageHeader>

      {leads.length === 0 ? (
        <EmptyState
          title="No leads yet"
          description="Capture new business opportunities and nurture them into customers."
          action={canManage ? <CreateLeadDialog /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-24" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>
                      <div className="font-medium">{l.name}</div>
                      {l.company && <div className="text-xs text-muted-foreground">{l.company}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{l.email ?? "—"}</div>
                      {l.phone && <div className="text-xs text-muted-foreground">{l.phone}</div>}
                    </TableCell>
                    <TableCell className="text-sm">{l.source ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(l.createdAt)}</TableCell>
                    <TableCell>
                      <StatusBadge status={l.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <LeadRowActions leadId={l.id} status={l.status} converted={!!l.customerId} />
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