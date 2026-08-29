"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().or(z.literal("")),
  status: z.string().default("PLANNING"),
  startDate: z.string().optional().or(z.literal("")),
  endDate: z.string().optional().or(z.literal("")),
  budget: z.coerce.number().optional(),
  managerId: z.string().optional(),
  branchId: z.string().optional(),
  memberIds: z.array(z.string()).default([]),
});

const taskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().or(z.literal("")),
  projectId: z.string().optional(),
  assigneeId: z.string().optional(),
  priority: z.string().default("MEDIUM"),
  dueDate: z.string().optional().or(z.literal("")),
});

async function currentEmployee(orgId: string, userId: string) {
  return prisma.employee.findFirst({
    where: { organizationId: orgId, userId },
    select: { id: true },
  });
}

export async function createProject(input: z.infer<typeof projectSchema>) {
  const res = await requirePermissionAction("projects.manage");
  if (!res.success) return { success: false as const, error: res.error };
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        organizationId: res.ctx.organizationId,
        name: parsed.data.name,
        description: parsed.data.description || null,
        status: parsed.data.status as "PLANNING",
        startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
        budget: parsed.data.budget,
        managerId: parsed.data.managerId || null,
        branchId: parsed.data.branchId || null,
        members: {
          create: parsed.data.memberIds.filter(Boolean).map((id) => ({ employeeId: id })),
        },
      },
    });
    return created;
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PROJECT_CREATE",
    entity: "Project",
    entityId: project.id,
    after: { name: project.name },
  });

  return { success: true as const, data: { id: project.id } };
}

export async function updateProjectStatus(id: string, status: string) {
  const res = await requirePermissionAction("projects.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const allowed = ["PLANNING", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"];
  if (!allowed.includes(status)) return { success: false as const, error: "Invalid status" };

  await prisma.project.update({
    where: { id },
    data: { status: status as "PLANNING" },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "PROJECT_STATUS_UPDATE",
    entity: "Project",
    entityId: id,
    after: { status },
  });

  return { success: true as const };
}

export async function createTask(input: z.infer<typeof taskSchema>) {
  const res = await requirePermissionAction("projects.manage");
  if (!res.success) return { success: false as const, error: res.error };
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const me = await currentEmployee(res.ctx.organizationId, res.session.user.id);

  const task = await prisma.task.create({
    data: {
      organizationId: res.ctx.organizationId,
      projectId: parsed.data.projectId || null,
      title: parsed.data.title,
      description: parsed.data.description || null,
      assigneeId: parsed.data.assigneeId || null,
      priority: (parsed.data.priority as "MEDIUM") ?? "MEDIUM",
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
      createdById: me?.id ?? null,
    },
  });

  return { success: true as const, data: { id: task.id } };
}

export async function updateTaskStatus(id: string, status: string) {
  const res = await requirePermissionAction("projects.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const allowed = ["TODO", "IN_PROGRESS", "REVIEW", "DONE", "CANCELLED"];
  if (!allowed.includes(status)) return { success: false as const, error: "Invalid status" };

  const task = await prisma.task.findFirst({
    where: { id, organizationId: res.ctx.organizationId },
  });
  if (!task) return { success: false as const, error: "Task not found" };

  await prisma.task.update({
    where: { id },
    data: {
      status: status as "TODO",
      progress: status === "DONE" ? 100 : task.progress,
    },
  });

  return { success: true as const };
}