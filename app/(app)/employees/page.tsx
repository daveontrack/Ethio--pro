import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateEmployeeDialog } from "./_components/create-employee-dialog";
import { EmployeeActions } from "./_components/employee-actions";

export default async function EmployeesPage() {
  const ctx = await requirePermission("employees.view");
  const canManage = ctx.permissions.includes("employees.manage");

  const [employees, departments, positions, branches, salaryStructures] = await Promise.all([
    prisma.employee.findMany({
      where: { organizationId: ctx.organizationId },
      include: { department: true, position: true, branch: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.department.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.position.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { title: "asc" } }),
    prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.salaryStructure.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
  ]);

  const positionOptions = positions.map((p) => ({ id: p.id, name: p.title }));

  return (
    <Shell>
      <PageHeader title="Employees" description="People working across your organization.">
        {canManage && (
          <CreateEmployeeDialog
            departments={departments}
            positions={positionOptions}
            branches={branches}
            salaryStructures={salaryStructures}
          />
        )}
      </PageHeader>

      {employees.length === 0 ? (
        <EmptyState
          title="No employees yet"
          description="Add your team to track attendance, leave and payroll."
          action={
            canManage ? (
              <CreateEmployeeDialog
                departments={departments}
                positions={positionOptions}
                branches={branches}
                salaryStructures={salaryStructures}
              />
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Employee No.</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-16" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8">
                          <AvatarFallback className="text-xs">
                            {e.firstName[0]}
                            {e.lastName[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">
                            {e.firstName} {e.lastName}
                          </p>
                          <p className="text-xs text-muted-foreground">{e.email ?? e.phone ?? "—"}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{e.employeeId}</TableCell>
                    <TableCell className="text-sm">{e.department?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm">{e.position?.title ?? "—"}</TableCell>
                    <TableCell className="text-sm">{e.branch?.name ?? "—"}</TableCell>
                    <TableCell className="text-xs uppercase text-muted-foreground">
                      {e.employmentType.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={e.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <EmployeeActions id={e.id} status={e.status} />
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