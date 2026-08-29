import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/helpers";
import { CalendarCheck, UserCheck, Users } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MarkAttendanceDialog } from "./_components/mark-attendance-dialog";

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default async function AttendancePage() {
  const ctx = await requirePermission("attendance.view");
  const canManage = ctx.permissions.includes("attendance.manage");

  const [employees, attendance, today] = await Promise.all([
    prisma.employee.findMany({
      where: { organizationId: ctx.organizationId, status: { in: ["ACTIVE", "ON_LEAVE", "ON_BOARDING"] } },
      include: { department: true },
      orderBy: { firstName: "asc" },
    }),
    prisma.attendance.findMany({
      where: { organizationId: ctx.organizationId },
      include: { employee: true },
      orderBy: { date: "desc" },
      take: 100,
    }),
    new Date(),
  ]);

  const todayKey = toLocalDateKey(today);
  const todayRecords = attendance.filter((a) => toLocalDateKey(a.date) === todayKey);
  const presentToday = todayRecords.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const lateToday = todayRecords.filter((a) => a.status === "LATE").length;

  const dateFilter = todayKey.slice(0, 7);

  return (
    <Shell>
      <PageHeader title="Attendance" description="Daily check-ins and attendance records.">
        {canManage && <MarkAttendanceDialog employees={employees} />}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Active employees" value={employees.length} icon={<Users className="size-4" />} />
        <KpiCard label="Present today" value={presentToday} icon={<UserCheck className="size-4" />} color="success" />
        <KpiCard label="Late today" value={lateToday} icon={<CalendarCheck className="size-4" />} color="warning" />
      </div>

      {attendance.length === 0 ? (
        <EmptyState
          title="No attendance records"
          description="Mark daily attendance for your team."
          action={canManage ? <MarkAttendanceDialog employees={employees} /> : undefined}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Check in</TableHead>
                  <TableHead>Check out</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendance
                  .filter((a) => toLocalDateKey(a.date).startsWith(dateFilter))
                  .map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-sm font-medium">
                        {a.employee.firstName} {a.employee.lastName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(a.date)}</TableCell>
                      <TableCell className="text-sm">
                        {a.checkIn ? a.checkIn.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {a.checkOut ? a.checkOut.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">{a.hoursWorked ? `${a.hoursWorked}h` : "—"}</TableCell>
                      <TableCell>
                        <StatusBadge status={a.status} />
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