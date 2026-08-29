import { redirect } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { getSession } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { CreateOrganizationForm } from "./_components/create-organization-form";
import { OpenOrgButton } from "./_components/open-org-button";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function OrganizationsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/sign-in");

  const memberships = await prisma.organizationMember.findMany({
    where: { userId: session.user.id },
    include: { organization: true, role: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Shell>
      <PageHeader
        title="Organizations"
        description="Create organizations and switch between them. Each organization is fully isolated."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {memberships.map((m) => (
          <Card key={m.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="size-5 text-primary" />
                {m.organization.name}
              </CardTitle>
              <CardDescription>{m.organization.city ?? "Addis Ababa"}, Ethiopia</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <Badge variant="secondary">{m.role.name.replace(/_/g, " ")}</Badge>
              <OpenOrgButton orgId={m.organizationId} />
            </CardContent>
          </Card>
        ))}
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Plus className="size-8 text-muted-foreground" />
            <CreateOrganizationForm />
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}