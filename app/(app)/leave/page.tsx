import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/helpers";
import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RequestLeaveDialog } from "./_components/request-leave-dialog";
import { LeaveActions } from "./_components/leave-actions";

export default async function LeavePage() {
  const ctx = await requirePermission("leave.view");
  const canApprove = ctx.permissions.includes("leave.approve");

  const me = await prisma.employee.findFirst({
    where: { organizationId: ctx.organizationId, userId: ctx.userId },
    select: { id: true },
  });

  const [leaveTypes, requests, pendingCount, approvedCount] = await Promise.all([
    prisma.leaveType.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.leaveRequest.findMany({
      where: { organizationId: ctx.organizationId },
      include: { employee: true, leaveType: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.leaveRequest.count({
      where: { organizationId: ctx.organizationId, status: "PENDING" },
    }),
    prisma.leaveRequest.count({
      where: { organizationId: ctx.organizationId, status: "APPROVED" },
    }),
  ]);

  return (
    <Shell>
      <PageHeader title="Leave" description="Leave types, requests and approvals.">
        <RequestLeaveDialog leaveTypes={leaveTypes} />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Pending requests" value={pendingCount} icon={<Clock className="size-4" />} color="warning" />
        <KpiCard label="Approved" value={approvedCount} icon={<CheckCircle2 className="size-4" />} color="success" />
        <KpiCard label="Total requests" value={requests.length} icon={<CalendarDays className="size-4" />} />
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No leave requests"
          description="Team members can request leave from here."
          action={me ? <RequestLeaveDialog leaveTypes={leaveTypes} /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>End</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  {canApprove && <TableHead className="w-16" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm font-medium">
                      {r.employee.firstName} {r.employee.lastName}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span
                        className="inline-flex items-center gap-1.5"
                        style={{ color: r.leaveType.color }}
                      >
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: r.leaveType.color }}
                        />
                        {r.leaveType.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(r.startDate)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(r.endDate)}</TableCell>
                    <TableCell className="text-sm tabular-nums">{r.daysRequested}</TableCell>
                    <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
                      {r.reason ?? "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={r.status} />
                    </TableCell>
                    {canApprove && (
                      <TableCell>
                        <LeaveActions id={r.id} status={r.status} />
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