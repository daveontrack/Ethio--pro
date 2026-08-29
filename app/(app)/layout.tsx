import { redirect } from "next/navigation";
import { AppShell } from "@/components/erp/app-shell";
import { getSession } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { cookies } from "next/headers";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) {
    redirect("/sign-in");
  }

  const userId = session.user.id;

  const memberships = await prisma.organizationMember.findMany({
    where: { userId, status: "ACTIVE" },
    include: { organization: true, role: true },
    orderBy: { createdAt: "asc" },
  });

  if (memberships.length === 0) {
    redirect("/organizations");
  }

  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get("activeOrgId")?.value;
  const activeMembership =
    memberships.find((m) => m.organizationId === activeOrgId) ?? memberships[0];

  const notifications = await prisma.notification.findMany({
    where: { organizationId: activeMembership.organizationId, userId },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  const unreadCount = await prisma.notification.count({
    where: { organizationId: activeMembership.organizationId, userId, readAt: null },
  });

  return (
    <AppShell
      topbarProps={{
        orgs: memberships.map((m) => ({
          id: m.organizationId,
          name: m.organization.name,
          roleName: m.role.name,
        })),
        activeOrgId: activeMembership.organizationId,
        activeOrgName: activeMembership.organization.name,
        activeRole: activeMembership.role.name,
        user: {
          name: session.user.name,
          email: session.user.email,
          image: session.user.image ?? null,
        },
        notifications: notifications.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body ?? undefined,
          link: n.link ?? undefined,
          createdAt: n.createdAt,
        })),
        unreadCount,
      }}
    >
      {children}
    </AppShell>
  );
}