"use client";

import { useRouter } from "next/navigation";
import { updateEmployeeStatus } from "@/actions/hr-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

const STATUSES = ["ACTIVE", "ON_LEAVE", "ON_BOARDING", "TERMINATED", "RESIGNED"];

export function EmployeeActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();

  const change = async (next: string) => {
    const res = await updateEmployeeStatus(id, next);
    if (res.success) {
      toast.success(`Status set to ${next.replace(/_/g, " ").toLowerCase()}`);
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
      <DropdownMenuContent align="end" className="w-44">
        {STATUSES.filter((s) => s !== status).map((s) => (
          <DropdownMenuItem key={s} onClick={() => change(s)}>
            {s.replace(/_/g, " ")}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}