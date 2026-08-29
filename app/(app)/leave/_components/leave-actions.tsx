"use client";

import { useRouter } from "next/navigation";
import { reviewLeaveRequest } from "@/actions/hr-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, MoreHorizontal, X } from "lucide-react";
import { toast } from "sonner";

export function LeaveActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();

  const decide = async (approve: boolean) => {
    const res = await reviewLeaveRequest(id, approve);
    if (res.success) {
      toast.success(approve ? "Leave approved" : "Leave rejected");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to update request");
    }
  };

  if (status !== "PENDING") return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Review</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => decide(true)} className="text-emerald-600">
          <Check className="mr-2 size-4" /> Approve
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => decide(false)} className="text-destructive">
          <X className="mr-2 size-4" /> Reject
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}