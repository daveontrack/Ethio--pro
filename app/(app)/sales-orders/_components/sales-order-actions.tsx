"use client";

import { useRouter } from "next/navigation";
import { confirmSalesOrder } from "@/actions/sales-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

export function SalesOrderActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();

  const confirm = async () => {
    const res = await confirmSalesOrder(id);
    if (res.success) {
      toast.success("Sales order confirmed · stock deducted");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to confirm");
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
        {status === "DRAFT" && (
          <DropdownMenuItem onClick={confirm}>
            <Check className="mr-2 size-4" /> Confirm & deduct stock
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}