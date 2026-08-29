import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/helpers";
import { Ban, Wallet, Users } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateSalaryStructureDialog } from "./_components/create-salary-structure-dialog";
import { RunPayrollDialog } from "./_components/run-payroll-dialog";
import { PayrollActions } from "./_components/payroll-actions";

export default async function PayrollPage() {
  const ctx = await requirePermission("payroll.view");
  const canManage = ctx.permissions.includes("payroll.manage");
  const canApprove = ctx.permissions.includes("payroll.approve");

  const [runs, structures, assignedEmployees, unpaidNet] = await Promise.all([
    prisma.payrollRun.findMany({
      where: { organizationId: ctx.organizationId },
      include: { period: true, _count: { select: { payslips: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.salaryStructure.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.employee.count({
      where: { organizationId: ctx.organizationId, status: { in: ["ACTIVE", "ON_LEAVE"] }, salaryStructureId: { not: null } },
    }),
    prisma.payrollRun.aggregate({
      where: { organizationId: ctx.organizationId, status: { in: ["DRAFT", "PENDING_APPROVAL", "APPROVED"] } },
      _sum: { totalNet: true },
    }),
  ]);

  const latestRuns = runs.slice(0, 6);
  const draftCount = runs.filter((r) => r.status === "DRAFT").length;

  return (
    <Shell>
      <PageHeader title="Payroll" description="Salary structures, payroll runs and payslips.">
        {canManage && (
          <div className="flex gap-2">
            <RunPayrollDialog canApprove={canApprove} />
            <CreateSalaryStructureDialog />
          </div>
        )}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Employees on payroll" value={assignedEmployees} icon={<Users className="size-4" />} />
        <KpiCard label="Salary structures" value={structures.length} icon={<Wallet className="size-4" />} />
        <KpiCard label="Pending net pay (ETB)" value={formatMoney(Number(unpaidNet._sum.totalNet ?? 0), "ETB")} icon={<Ban className="size-4" />} color="warning" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Payroll runs</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {runs.length === 0 ? (
              <EmptyState
                title="No payroll runs yet"
                description="Run payroll for a period to generate payslips."
                action={canManage ? <RunPayrollDialog canApprove={canApprove} /> : undefined}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Payslips</TableHead>
                    <TableHead>Gross</TableHead>
                    <TableHead>Tax</TableHead>
                    <TableHead>Net</TableHead>
                    <TableHead>Status</TableHead>
                    {(canApprove || canManage) && <TableHead className="w-16" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {latestRuns.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-sm font-medium">{r.period.name}</TableCell>
                      <TableCell className="text-sm tabular-nums">{r._count.payslips}</TableCell>
                      <TableCell className="text-sm tabular-nums">{formatMoney(Number(r.totalGross), "ETB")}</TableCell>
                      <TableCell className="text-sm tabular-nums">{formatMoney(Number(r.totalTax), "ETB")}</TableCell>
                      <TableCell className="text-sm font-semibold tabular-nums">
                        {formatMoney(Number(r.totalNet), "ETB")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      {(canApprove || canManage) && (
                        <TableCell>
                          <PayrollActions id={r.id} status={r.status} canApprove={canApprove} canManage={canManage} />
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Salary structures</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Basic</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {structures.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-sm font-medium">{s.name}</TableCell>
                    <TableCell className="text-sm tabular-nums">{formatMoney(Number(s.basicSalary), "ETB")}</TableCell>
                  </TableRow>
                ))}
                {structures.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={2} className="text-sm text-muted-foreground">
                      No structures yet. {draftCount > 0 ? "" : "Create one to run payroll."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}