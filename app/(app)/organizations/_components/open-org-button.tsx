"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { switchOrganization } from "@/actions/org-actions";
import { Button } from "@/components/ui/button";

export function OpenOrgButton({ orgId }: { orgId: string }) {
  const router = useRouter();
  return (
    <Button
      size="sm"
      onClick={async () => {
        await switchOrganization(orgId);
        router.push("/dashboard");
        router.refresh();
      }}
    >
      Open <ArrowRight className="ml-1 size-3.5" />
    </Button>
  );
}