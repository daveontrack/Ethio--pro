"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

const employeeSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  employmentType: z.string().default("FULL_TIME"),
  departmentId: z.string().optional(),
  positionId: z.string().optional(),
  branchId: z.string().optional(),
  salaryStructureId: z.string().optional(),
  hireDate: z.string().optional().or(z.literal("")),
  nationalIdNo: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
});

const attendanceSchema = z.object({
  employeeId: z.string().min(1),
  date: z.string().min(1),
  status: z.string().default("PRESENT"),
  checkIn: z.string().optional().or(z.literal("")),
  checkOut: z.string().optional().or(z.literal("")),
  hoursWorked: z.coerce.number().optional(),
  note: z.string().optional().or(z.literal("")),
});

const leaveSchema = z.object({
  leaveTypeId: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  reason: z.string().optional().or(z.literal("")),
});

function daysBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
}

async function ensureEmployeeNumber(orgId: string, key = "EMP"): Promise<string> {
  const counter = await prisma.sequenceCounter.upsert({
    where: { organizationId_key: { organizationId: orgId, key } },
    create: { organizationId: orgId, key, val: 1 },
    update: { val: { increment: 1 } },
  });
  return `${key}-${counter.val.toString().padStart(4, "0")}`;
}

export async function createEmployee(input: z.infer<typeof employeeSchema>) {
  const res = await requirePermissionAction("employees.manage");
  if (!res.success) return { success: false as const, error: res.error };
  const parsed = employeeSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const empNo = await ensureEmployeeNumber(res.ctx.organizationId);

  const data = {
    organizationId: res.ctx.organizationId,
    employeeId: empNo,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    email: parsed.data.email || null,
    phone: parsed.data.phone || null,
    employmentType: parsed.data.employmentType as "FULL_TIME",
    departmentId: parsed.data.departmentId || null,
    positionId: parsed.data.positionId || null,
    branchId: parsed.data.branchId || null,
    salaryStructureId: parsed.data.salaryStructureId || null,
    hireDate: parsed.data.hireDate ? new Date(parsed.data.hireDate) : null,
    nationalIdNo: parsed.data.nationalIdNo || null,
    city: parsed.data.city || null,
    status: "ACTIVE" as const,
  };

  const employee = await prisma.employee.create({ data });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "EMPLOYEE_CREATE",
    entity: "Employee",
    entityId: employee.id,
    after: { employeeId: employee.employeeId, name: `${employee.firstName} ${employee.lastName}` },
  });

  return { success: true as const, data: { id: employee.id } };
}

export async function updateEmployeeStatus(id: string, status: string) {
  const res = await requirePermissionAction("employees.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const allowed = ["ACTIVE", "ON_LEAVE", "ON_BOARDING", "TERMINATED", "RESIGNED"];
  if (!allowed.includes(status)) return { success: false as const, error: "Invalid status" };

  await prisma.employee.update({
    where: { id },
    data: { status: status as "ACTIVE" },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "EMPLOYEE_STATUS_UPDATE",
    entity: "Employee",
    entityId: id,
    after: { status },
  });

  return { success: true as const };
}

export async function markAttendance(input: z.infer<typeof attendanceSchema>) {
  const res = await requirePermissionAction("attendance.manage");
  if (!res.success) return { success: false as const, error: res.error };
  const parsed = attendanceSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const date = new Date(parsed.data.date);
  const existing = await prisma.attendance.findUnique({
    where: {
      organizationId_employeeId_date: {
        organizationId: res.ctx.organizationId,
        employeeId: parsed.data.employeeId,
        date,
      },
    },
  });

  const data = {
    organizationId: res.ctx.organizationId,
    employeeId: parsed.data.employeeId,
    date,
    status: parsed.data.status as "PRESENT",
    checkIn: parsed.data.checkIn ? new Date(`${parsed.data.date}T${parsed.data.checkIn}`) : null,
    checkOut: parsed.data.checkOut ? new Date(`${parsed.data.date}T${parsed.data.checkOut}`) : null,
    hoursWorked: parsed.data.hoursWorked ? parsed.data.hoursWorked : null,
    note: parsed.data.note || null,
  };

  if (existing) {
    await prisma.attendance.update({
      where: { id: existing.id },
      data: { status: data.status, checkIn: data.checkIn, checkOut: data.checkOut, hoursWorked: data.hoursWorked, note: data.note },
    });
  } else {
    await prisma.attendance.create({ data });
  }

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "ATTENDANCE_RECORD",
    entity: "Attendance",
    entityId: existing?.id ?? "new",
    after: { employeeId: parsed.data.employeeId, date: parsed.data.date, status: parsed.data.status },
  });

  return { success: true as const };
}

export async function submitLeaveRequest(input: z.infer<typeof leaveSchema>) {
  const res = await requirePermissionAction("leave.manage");
  if (!res.success) return { success: false as const, error: res.error };
  const parsed = leaveSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const start = new Date(parsed.data.startDate);
  const end = new Date(parsed.data.endDate);
  if (!(end >= start)) return { success: false as const, error: "End date must be after start date" };
  const days = daysBetween(start, end);

  const employee = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });
  if (!employee) return { success: false as const, error: "You are not an employee of this organization" };

  const leaveType = await prisma.leaveType.findFirst({
    where: { id: parsed.data.leaveTypeId, organizationId: res.ctx.organizationId },
  });
  if (!leaveType) return { success: false as const, error: "Leave type not found" };

  const used = await prisma.leaveRequest.aggregate({
    where: {
      organizationId: res.ctx.organizationId,
      employeeId: employee.id,
      leaveTypeId: leaveType.id,
      status: { in: ["APPROVED", "PENDING"] },
      startDate: { gte: new Date(new Date().getFullYear(), 0, 1) },
    },
    _sum: { daysRequested: true },
  });

  const yearlyAllowance = leaveType.daysPerYear ?? 0;
  const remaining = yearlyAllowance - (used._sum.daysRequested ?? 0);
  if (days > remaining) {
    return { success: false as const, error: `Only ${remaining} day(s) remaining on ${leaveType.name}` };
  }

  const request = await prisma.leaveRequest.create({
    data: {
      organizationId: res.ctx.organizationId,
      employeeId: employee.id,
      leaveTypeId: leaveType.id,
      startDate: start,
      endDate: end,
      daysRequested: days,
      reason: parsed.data.reason || null,
    },
  });

  return { success: true as const, data: { id: request.id, days } };
}

export async function reviewLeaveRequest(id: string, approve: boolean, comment?: string) {
  const res = await requirePermissionAction("leave.approve");
  if (!res.success) return { success: false as const, error: res.error };

  const approver = await prisma.employee.findFirst({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id },
    select: { id: true },
  });

  const request = await prisma.leaveRequest.findFirst({
    where: { id, organizationId: res.ctx.organizationId },
  });
  if (!request || request.status !== "PENDING") return { success: false as const, error: "Request not found or already decided" };

  const updated = await prisma.leaveRequest.update({
    where: { id },
    data: {
      status: approve ? "APPROVED" : "REJECTED",
      approverId: approver?.id ?? null,
      decisionDate: new Date(),
      decisionComment: comment || null,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: approve ? "LEAVE_APPROVED" : "LEAVE_REJECTED",
    entity: "LeaveRequest",
    entityId: id,
    after: { status: updated.status },
  });

  return { success: true as const };
}