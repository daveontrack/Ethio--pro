import { redirect } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getSession, requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { OrgProfileForm } from "./_components/org-profile-form";
import { BranchesPanel } from "./_components/branches-panel";
import { DepartmentsPanel } from "./_components/departments-panel";
import { UsersRolesPanel } from "./_components/users-roles-panel";

export default async function SettingsPage() {
  const ctx = await requirePermission("settings.view");
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");

  const orgId = ctx.organizationId;

  const [org, branches, departments, roles, members] = await Promise.all([
    prisma.organization.findUnique({ where: { id: orgId } }),
    prisma.branch.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    prisma.department.findMany({
      where: { organizationId: orgId },
      include: { branch: true },
      orderBy: { name: "asc" },
    }),
    prisma.role.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" }, include: { permissions: true } }),
    prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: { user: { select: { id: true, name: true, email: true, image: true } }, role: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const canManage = ctx.role === "SUPER_ADMIN" || ctx.role === "ADMIN" || ctx.role === "MANAGER";

  return (
    <Shell>
      <PageHeader title="Workspace settings" description="Manage your organization, branches, departments and access." />
      <Tabs defaultValue="general">
        <TabsList className="flex-wrap">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="branches">Branches</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
          <TabsTrigger value="users">Users & Roles</TabsTrigger>
        </TabsList>
        <TabsContent value="general" className="mt-4">
          <OrgProfileForm org={org} canManage={canManage} />
        </TabsContent>
        <TabsContent value="branches" className="mt-4">
          <BranchesPanel branches={branches} canManage={canManage} orgId={orgId} />
        </TabsContent>
        <TabsContent value="departments" className="mt-4">
          <DepartmentsPanel departments={departments} canManage={canManage} branches={branches} />
        </TabsContent>
        <TabsContent value="users" className="mt-4">
          <UsersRolesPanel roles={roles} members={members} role={ctx.role} currentUserId={session.user.id} />
        </TabsContent>
      </Tabs>
    </Shell>
  );
}