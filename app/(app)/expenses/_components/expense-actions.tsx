"use client";

import { useRouter } from "next/navigation";
import { approveExpense } from "@/actions/expense-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

export function ExpenseActions({ id, status, canApprove }: { id: string; status: string; canApprove: boolean }) {
  const router = useRouter();

  const approve = async () => {
    const res = await approveExpense(id);
    if (res.success) {
      toast.success("Expense approved · journal posted");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to approve");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {status === "SUBMITTED" && canApprove && (
          <DropdownMenuItem onClick={approve}>
            <Check className="mr-2 size-4" /> Approve & post
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}