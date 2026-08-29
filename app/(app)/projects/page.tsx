import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { KpiCard } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, formatDate } from "@/lib/helpers";
import { FolderKanban, CheckSquare, LayoutList } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateProjectDialog } from "./_components/create-project-dialog";
import { CreateTaskDialog } from "./_components/create-task-dialog";
import { ProjectActions } from "./_components/project-actions";
import { TaskActions } from "./_components/task-actions";

export default async function ProjectsPage() {
  const ctx = await requirePermission("projects.view");
  const canManage = ctx.permissions.includes("projects.manage");

  const [projects, employees, branches, tasks, openTasks] = await Promise.all([
    prisma.project.findMany({
      where: { organizationId: ctx.organizationId },
      include: { _count: { select: { tasks: true, members: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.employee.findMany({
      where: { organizationId: ctx.organizationId, status: { in: ["ACTIVE", "ON_LEAVE", "ON_BOARDING"] } },
      orderBy: { firstName: "asc" },
    }),
    prisma.branch.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { name: "asc" } }),
    prisma.task.findMany({
      where: { organizationId: ctx.organizationId },
      include: { project: true, assignee: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.task.count({
      where: { organizationId: ctx.organizationId, status: { in: ["TODO", "IN_PROGRESS", "REVIEW"] } },
    }),
  ]);

  const completedTasks = tasks.filter((t) => t.status === "DONE").length;

  const managerName = (id: string | null) => {
    if (!id) return "—";
    const emp = employees.find((e) => e.id === id);
    return emp ? `${emp.firstName} ${emp.lastName}` : "—";
  };

  return (
    <Shell>
      <PageHeader title="Projects" description="Plan work, assign tasks and track progress.">
        <div className="flex gap-2">
          <CreateTaskDialog projects={projects} employees={employees} />
          <CreateProjectDialog employees={employees} branches={branches} />
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard label="Projects" value={projects.length} icon={<FolderKanban className="size-4" />} />
        <KpiCard label="Open tasks" value={openTasks} icon={<LayoutList className="size-4" />} color="warning" />
        <KpiCard label="Completed tasks" value={completedTasks} icon={<CheckSquare className="size-4" />} color="success" />
      </div>

      {projects.length === 0 && tasks.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create a project and start breaking work into tasks."
          action={
            canManage ? <CreateProjectDialog employees={employees} branches={branches} /> : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Timeline</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Tasks</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-16" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <p className="text-sm font-medium">{p.name}</p>
                      {p.description && (
                        <p className="max-w-[260px] truncate text-xs text-muted-foreground">{p.description}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{managerName(p.managerId)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.startDate ? formatDate(p.startDate) : "—"}
                      {p.endDate ? ` → ${formatDate(p.endDate)}` : ""}
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {p.budget ? formatMoney(Number(p.budget), "ETB") : "—"}
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {p._count.tasks} · {p._count.members} members
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <ProjectActions id={p.id} status={p.status} />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tasks.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Task</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="w-16" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <p className="text-sm font-medium">{t.title}</p>
                      {t.description && (
                        <p className="max-w-[260px] truncate text-xs text-muted-foreground">{t.description}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{t.project?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm">
                      {t.assignee ? `${t.assignee.firstName} ${t.assignee.lastName}` : "Unassigned"}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span
                        className={
                          t.priority === "HIGH"
                            ? "text-red-500"
                            : t.priority === "MEDIUM"
                            ? "text-amber-500"
                            : "text-slate-400"
                        }
                      >
                        {t.priority.toLowerCase()}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {t.dueDate ? formatDate(t.dueDate) : "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <TaskActions id={t.id} status={t.status} />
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