"use client";

import { useRouter } from "next/navigation";
import { approvePayroll, markPayrollPaid } from "@/actions/payroll-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CheckCheck, MoreHorizontal, Wallet } from "lucide-react";
import { toast } from "sonner";

export function PayrollActions({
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

  const approve = async () => {
    const res = await approvePayroll(id);
    if (res.success) {
      toast.success("Payroll approved · journal posted");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to approve payroll");
    }
  };

  const markPaid = async () => {
    const res = await markPayrollPaid(id);
    if (res.success) {
      toast.success("Payroll marked as paid");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to update payroll");
    }
  };

  const canDo = canApprove || canManage;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Payroll run</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {status === "DRAFT" && canApprove && (
          <DropdownMenuItem onClick={approve}>
            <CheckCheck className="mr-2 size-4" /> Approve & post
          </DropdownMenuItem>
        )}
        {status === "APPROVED" && canManage && (
          <DropdownMenuItem onClick={markPaid}>
            <Wallet className="mr-2 size-4" /> Mark as paid
          </DropdownMenuItem>
        )}
        {canDo && status === "DRAFT" && !canApprove && (
          <span className="px-2 py-1.5 text-xs text-muted-foreground">Awaiting approval</span>
        )}
        {!canDo && null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}