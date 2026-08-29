"use client";

import { useRouter } from "next/navigation";
import {
  submitPurchaseRequest,
  approvePurchaseRequest,
  rejectPurchaseRequest,
} from "@/actions/purchase-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, MoreHorizontal, Send, X } from "lucide-react";
import { toast } from "sonner";

export function PurchaseRequestActions({
  id,
  status,
  canApprove,
  canManage,
}: {
  id: string;
  status: string;
  canApprove: boolean;
  canManage: boolean;
}) {
  const router = useRouter();

  const run = async (fn: () => Promise<{ success: boolean; error?: string }>, msg: string) => {
    const res = await fn();
    if (res.success) {
      toast.success(msg);
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed");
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
        {(status === "DRAFT" || status === "REJECTED") && canManage && (
          <DropdownMenuItem onClick={() => run(() => submitPurchaseRequest(id), "Submitted for approval")}>
            <Send className="mr-2 size-4" /> Submit
          </DropdownMenuItem>
        )}
        {status === "PENDING_APPROVAL" && canApprove && (
          <>
            <DropdownMenuItem onClick={() => run(() => approvePurchaseRequest(id), "Approved")}>
              <Check className="mr-2 size-4" /> Approve
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => run(() => rejectPurchaseRequest(id), "Rejected")}>
              <X className="mr-2 size-4" /> Reject
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}