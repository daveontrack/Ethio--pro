import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { auth } from "./auth";
import { ROLE_PERMISSIONS, type PermissionKey } from "./permissions";
import type { OrgRole } from "@/constants";

type AuthUser = {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    image?: string | null;
  };
  session: {
    id: string;
    token: string;
    expiresAt: Date;
    userId: string;
  };
};

export type OrgContext = {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: OrgRole;
  permissions: PermissionKey[];
  employeeId: string | null;
  userId: string;
};

export async function getSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/sign-in");
  }
  return session;
}

export async function isAuthenticated() {
  const session = await getSession();
  return !!session?.user;
}

/**
 * Resolves the active organization for the authenticated user.
 * Uses the `activeOrgId` cookie when present (or the first membership).
 * Returns null when the user belongs to no organization.
 */
export async function getOrgContext(): Promise<OrgContext | null> {
  const session = await getSession();
  if (!session?.user) return null;

  const userId = session.user.id;
  const memberships = await prisma.organizationMember.findMany({
    where: { userId, status: "ACTIVE" },
    include: {
      organization: true,
      role: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (memberships.length === 0) return null;

  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get("activeOrgId")?.value;
  const membership =
    memberships.find((m) => m.organizationId === activeOrgId && m.status === "ACTIVE") ??
    memberships[0];

  const role = membership.role.name as OrgRole;

  // Discover the user's employee record in this org (for employee-scoped features).
  const employee = await prisma.employee
    .findFirst({
      where: { userId, organizationId: membership.organizationId },
      select: { id: true },
    })
    .catch(() => null);

  return {
    organizationId: membership.organizationId,
    organizationName: membership.organization.name,
    organizationSlug: membership.organization.slug,
    role,
    permissions: (ROLE_PERMISSIONS[role] ?? []) as PermissionKey[],
    employeeId: employee?.id ?? null,
    userId,
  };
}

/** Requires a user to be authenticated AND belong to an organization. */
export async function requireOrg(): Promise<OrgContext> {
  const session = await requireAuth();
  const ctx = await getOrgContext();
  if (!ctx) {
    redirect("/organizations");
  }
  return { ...ctx, userId: session.user.id };
}

/** Requires the current user to hold a specific permission in the active org. */
export async function requirePermission(permission: PermissionKey): Promise<OrgContext> {
  const ctx = await requireOrg();
  if (!ctx.permissions.includes(permission)) {
    redirect("/forbidden");
  }
  return ctx;
}

// --- Server Action helpers (return results instead of redirecting) ---

export async function getSessionForAction(): Promise<{
  success: boolean;
  session: AuthUser | null;
  error?: string;
}> {
  const session = await getSession();
  if (!session?.user) {
    return { success: false, session: null, error: "Unauthorized" };
  }
  return { success: true, session: session as AuthUser };
}

export async function requireAuthAction(): Promise<
  { success: true; session: AuthUser } | { success: false; error: string }
> {
  const result = await getSessionForAction();
  if (!result.success) {
    return { success: false, error: result.error ?? "Unauthorized" };
  }
  return { success: true, session: result.session! };
}

/** Requires an authenticated user + org context within a server action. */
export async function requireOrgAction(): Promise<
  { success: true; ctx: OrgContext; session: AuthUser } | { success: false; error: string }
> {
  const authRes = await requireAuthAction();
  if (!authRes.success) return authRes;

  const ctx = await getOrgContext();
  if (!ctx) {
    return { success: false, error: "No active organization" };
  }
  return { success: true, ctx, session: authRes.session };
}

/** Requires a permission within a server action. */
export async function requirePermissionAction(permission: PermissionKey): Promise<
  { success: true; ctx: OrgContext; session: AuthUser } | { success: false; error: string }
> {
  const res = await requireOrgAction();
  if (!res.success) return res;
  if (!res.ctx.permissions.includes(permission)) {
    return { success: false, error: "Forbidden" };
  }
  return res;
}