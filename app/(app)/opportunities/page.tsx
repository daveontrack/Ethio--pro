import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatMoney, formatDate } from "@/lib/helpers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateOpportunityDialog } from "./_components/create-opportunity-dialog";

export default async function OpportunitiesPage() {
  const ctx = await requirePermission("opportunities.view");
  const canManage = ctx.permissions.includes("opportunities.manage");

  const [opportunities, customers] = await Promise.all([
    prisma.opportunity.findMany({
      where: { organizationId: ctx.organizationId },
      include: { customer: true },
      orderBy: { createdAt: "desc" },
    }),
    canManage
      ? prisma.customer.findMany({
          where: { organizationId: ctx.organizationId },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : [],
  ]);

  const pipelineValue = opportunities
    .filter((o) => o.stage !== "WON" && o.stage !== "LOST")
    .reduce((sum, o) => sum + Number(o.amount) * (o.probability / 100), 0);

  return (
    <Shell>
      <PageHeader
        title="Opportunities"
        description={`Pipeline value (weighted): ${formatMoney(pipelineValue, "ETB")}`}
      >
        {canManage && <CreateOpportunityDialog customers={customers} />}
      </PageHeader>

      {opportunities.length === 0 ? (
        <EmptyState
          title="No opportunities yet"
          description="Track deals and their probability of closing."
          action={canManage ? <CreateOpportunityDialog customers={customers} /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Opportunity</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Probability</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Close date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {opportunities.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.name}</TableCell>
                    <TableCell className="text-sm">{o.customer?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm font-semibold tabular-nums">
                      {formatMoney(Number(o.amount), "ETB")}
                    </TableCell>
                    <TableCell className="w-40">
                      <div className="flex items-center gap-2">
                        <Progress value={o.probability} className="h-2 w-20" />
                        <span className="text-xs text-muted-foreground">{o.probability}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={o.stage} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {o.expectedCloseDate ? formatDate(o.expectedCloseDate) : "—"}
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