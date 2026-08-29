"use server";

import { cookies } from "next/headers";
import { requireAuthAction, requireOrgAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { nextNumber } from "@/lib/numbers";
import { ROLE_PERMISSIONS, ALL_PERMISSION_KEYS, type PermissionKey } from "@/lib/permissions";
import { ensureDefaultChartOfAccounts } from "@/lib/accounting";
import { z } from "zod";
import type { OrgRole } from "@/constants";
import type { Prisma } from "@/lib/generated/prisma/client";

export async function switchOrganization(orgId: string) {
  const res = await requireOrgAction();
  if (!res.success) return { success: false, error: res.error };
  const cookieStore = await cookies();
  cookieStore.set("activeOrgId", orgId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { success: true };
}

export async function markAllNotificationsRead() {
  const res = await requireOrgAction();
  if (!res.success) return { success: false };
  await prisma.notification.updateMany({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  return { success: true };
}

const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  city: z.string().optional(),
  taxId: z.string().optional(),
});

export async function createOrganization(
  input: z.infer<typeof createOrgSchema>
): Promise<{ success: true; data: { id: string; slug: string } } | { success: false; error: string }> {
  const authRes = await requireAuthAction();
  if (!authRes.success) return { success: false as const, error: authRes.error };

  const parsed = createOrgSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid organization details" };

  const { name, email, phone, city, taxId } = parsed.data;

  // If the user already has an org, create a second one for a multi-org setup.
  const existing = await prisma.organizationMember.findFirst({
    where: { userId: authRes.session.user.id },
  });

  const slugBase = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  let slug = slugBase;
  let counter = 1;
  while (await prisma.organization.findUnique({ where: { slug } })) {
    slug = `${slugBase}-${counter++}`;
  }

  return prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: { name, slug, email: email || null, phone: phone || null, city: city || null, taxId: taxId || null },
    });

    // Create default roles with their permission sets.
    const roles = Object.keys(ROLE_PERMISSIONS) as OrgRole[];
    for (const roleName of roles) {
      const role = await tx.role.create({
        data: {
          organizationId: org.id,
          name: roleName,
          description: `Default ${roleName} role`,
          isSystem: true,
          permissions: {
            create: (ROLE_PERMISSIONS[roleName] as PermissionKey[]).map((key) => ({
              permission: { connect: { key } },
            })),
          },
        },
      });

      if (roleName === "SUPER_ADMIN") {
        await tx.organizationMember.create({
          data: {
            organizationId: org.id,
            userId: authRes.session.user.id,
            roleId: role.id,
            status: "ACTIVE",
          },
        });
      }
    }

    // Default branch.
    await tx.branch.create({
      data: { organizationId: org.id, name: "Head Office", code: "HO", isMain: true },
    });

    // Default warehouse.
    await tx.warehouse.create({
      data: { organizationId: org.id, name: "Main Warehouse", code: "WH-1", isDefault: true },
    });

    return org;
  }).then(async (org) => {
    try {
      await ensureDefaultChartOfAccounts(org.id);
    } catch {
      // best-effort
    }
    return { success: true as const, data: { id: org.id, slug: org.slug } };
  });
}

export async function getUserOrganizations() {
  const authRes = await requireAuthAction();
  if (!authRes.success) return { success: false, error: authRes.error, memberships: [] };
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: authRes.session.user.id },
    include: { organization: true, role: true },
    orderBy: { createdAt: "asc" },
  });
  return {
    success: true,
    memberships: memberships.map((m) => ({
      id: m.organizationId,
      name: m.organization.name,
      slug: m.organization.slug,
      roleName: m.role.name,
      status: m.status,
    })),
  };
}

export async function updateOrganizationSettings(input: {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  taxId?: string;
  address?: string;
  currency?: string;
  allowNegativeStock?: boolean;
}) {
  const res = await requireOrgAction();
  if (!res.success) return { success: false, error: res.error };

  const data: Prisma.OrganizationUpdateInput = {};
  if (input.name && input.name.trim().length >= 2) data.name = input.name.trim();
  if (input.email !== undefined) data.email = input.email || null;
  if (input.phone !== undefined) data.phone = input.phone || null;
  if (input.city !== undefined) data.city = input.city || null;
  if (input.taxId !== undefined) data.taxId = input.taxId || null;
  if (input.address !== undefined) data.address = input.address || null;
  if (input.currency !== undefined) data.currency = input.currency || "ETB";
  if (input.allowNegativeStock !== undefined) data.allowNegativeStock = input.allowNegativeStock;

  await prisma.organization.update({
    where: { id: res.ctx.organizationId },
    data,
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "ORGANIZATION_UPDATE",
    entity: "Organization",
    entityId: res.ctx.organizationId,
    after: data as unknown as Record<string, unknown>,
  });
  return { success: true };
}

export async function createBranch(input: { name: string; code?: string; city?: string; phone?: string }) {
  const res = await requireOrgAction();
  if (!res.success) return { success: false, error: res.error };

  const existing = await prisma.branch.findFirst({
    where: { organizationId: res.ctx.organizationId, name: input.name.trim() },
  });
  if (existing) return { success: false, error: "Branch with that name already exists" };

  await prisma.branch.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: input.name.trim(),
      code: input.code || null,
      city: input.city || null,
      phone: input.phone || null,
    },
  });
  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "BRANCH_CREATE",
    entity: "Branch",
    after: input,
  });
  return { success: true };
}

export async function createDepartment(input: { name: string; branchId?: string }) {
  const res = await requireOrgAction();
  if (!res.success) return { success: false, error: res.error };
  const existing = await prisma.department.findFirst({
    where: { organizationId: res.ctx.organizationId, name: input.name.trim() },
  });
  if (existing) return { success: false, error: "Department with that name already exists" };
  await prisma.department.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: input.name.trim(),
      branchId: input.branchId || null,
    },
  });
  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "DEPARTMENT_CREATE",
    entity: "Department",
    after: input,
  });
  return { success: true };
}

export async function updateRolePermissions(roleId: string, permissionKeys: string[]) {
  const res = await requireOrgAction();
  if (!res.success) return { success: false, error: res.error };
  const role = await prisma.role.findFirst({ where: { id: roleId, organizationId: res.ctx.organizationId } });
  if (!role) return { success: false, error: "Role not found" };

  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId } });
    for (const key of permissionKeys) {
      if (!ALL_PERMISSION_KEYS.includes(key as PermissionKey)) continue;
      await tx.rolePermission.create({
        data: {
          roleId,
          permissionId: key,
        },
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