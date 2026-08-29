"use client";

import { useRouter } from "next/navigation";
import { updateProjectStatus } from "@/actions/project-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

const STATUSES = ["PLANNING", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"];

export function ProjectActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();

  const change = async (next: string) => {
    const res = await updateProjectStatus(id, next);
    if (res.success) {
      toast.success(`Status → ${next.replace(/_/g, " ").toLowerCase()}`);
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to update status");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {STATUSES.filter((s) => s !== status).map((s) => (
          <DropdownMenuItem key={s} onClick={() => change(s)}>
            {s.replace(/_/g, " ")}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}