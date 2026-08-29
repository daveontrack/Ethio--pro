"use server";

import { requireOrgAction, requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { z } from "zod";

export async function addUserToOrganization(input: { email: string; name: string; roleId: string }) {
  const res = await requirePermissionAction("users.manage");
  if (!res.success) return { success: false, error: res.error };

  const parsed = z
    .object({
      email: z.string().email(),
      name: z.string().trim().min(2).max(120),
      roleId: z.string().min(1),
    })
    .safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid input" };

  const role = await prisma.role.findFirst({
    where: { id: parsed.data.roleId, organizationId: res.ctx.organizationId },
  });
  if (!role) return { success: false, error: "Role not found" };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });

  if (!user) {
    return { success: false, error: "No account with this email exists. Ask them to sign up first." };
  }

  const existingMember = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId: res.ctx.organizationId, userId: user.id } },
  });
  if (existingMember) return { success: false, error: "User is already a member" };

  await prisma.organizationMember.create({
    data: {
      organizationId: res.ctx.organizationId,
      userId: user.id,
      roleId: role.id,
      status: "ACTIVE",
    },
  });

  // Ensure an employee record exists for HR consistency.
  const employee = await prisma.employee.findUnique({ where: { userId: user.id } });
  if (!employee) {
    const [first, ...rest] = user.name.trim().split(/\s+/);
    const lastName = rest.join(" ") || "Employee";
    const latest = await prisma.employee.count({ where: { organizationId: res.ctx.organizationId } });
    await prisma.employee.create({
      data: {
        organizationId: res.ctx.organizationId,
        employeeId: `EMP-${String(latest + 1).padStart(4, "0")}`,
        userId: user.id,
        firstName: first,
        lastName,
        email: user.email,
      },
    });
  }

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "MEMBER_ADD",
    entity: "OrganizationMember",
    after: { email: user.email, role: role.name },
  });
  return { success: true };
}

export async function updateMemberRole(memberId: string, roleId: string) {
  const res = await requirePermissionAction("users.manage");
  if (!res.success) return { success: false, error: res.error };

  const member = await prisma.organizationMember.findFirst({
    where: { id: memberId, organizationId: res.ctx.organizationId },
  });
  if (!member) return { success: false, error: "Member not found" };

  // Prevent the last SUPER_ADMIN from being demoted (safety).
  if (member.roleId !== roleId) {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (role?.name === "SUPER_ADMIN") {
      // allow promotion to super-admin
    } else {
      const superAdminRole = await prisma.role.findFirst({
        where: { organizationId: res.ctx.organizationId, name: "SUPER_ADMIN" },
      });
      if (superAdminRole && member.roleId === superAdminRole.id) {
        const superAdmins = await prisma.organizationMember.count({
          where: { organizationId: res.ctx.organizationId, roleId: superAdminRole.id },
        });
        if (superAdmins === 1) {
          return { success: false, error: "Cannot demote the last super admin" };
        }
      }
    }
  }

  await prisma.organizationMember.update({ where: { id: memberId }, data: { roleId } });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "MEMBER_ROLE_UPDATE",
    entity: "OrganizationMember",
    entityId: memberId,
    before: { roleId: member.roleId },
    after: { roleId },
  });
  return { success: true };
}

export async function removeMember(memberId: string) {
  const res = await requirePermissionAction("users.manage");
  if (!res.success) return { success: false, error: res.error };

  const member = await prisma.organizationMember.findFirst({
    where: { id: memberId, organizationId: res.ctx.organizationId },
  });
  if (!member) return { success: false, error: "Member not found" };
  if (member.userId === res.session.user.id) {
    return { success: false, error: "You cannot remove yourself" };
  }

  const superAdminRole = await prisma.role.findFirst({
    where: { organizationId: res.ctx.organizationId, name: "SUPER_ADMIN" },
  });
  if (superAdminRole && member.roleId === superAdminRole.id) {
    const superAdmins = await prisma.organizationMember.count({
      where: { organizationId: res.ctx.organizationId, roleId: superAdminRole.id },
    });
    if (superAdmins === 1) return { success: false, error: "Cannot remove the last super admin" };
  }

  await prisma.organizationMember.delete({ where: { id: memberId } });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "MEMBER_REMOVE",
    entity: "OrganizationMember",
    entityId: memberId,
  });
  return { success: true };
}

export async function updateRolePermissionKeys(roleId: string, permissionKeys: string[]) {
  const res = await requirePermissionAction("users.manage");
  if (!res.success) return { success: false, error: res.error };

  const role = await prisma.role.findFirst({
    where: { id: roleId, organizationId: res.ctx.organizationId },
  });
  if (!role) return { success: false, error: "Role not found" };

  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId } });
    const valid = permissionKeys.filter((k) => typeof k === "string" && k.trim().length > 0);
    if (valid.length > 0) {
      await tx.rolePermission.createMany({
        data: valid.map((key) => ({ roleId, permissionId: key })),
      });
    }
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "ROLE_PERMISSIONS_UPDATE",
    entity: "Role",
    entityId: roleId,
    after: { permissionKeys },
  });
  return { success: true };
}