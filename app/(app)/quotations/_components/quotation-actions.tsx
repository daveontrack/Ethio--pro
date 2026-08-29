"use client";

import { useRouter } from "next/navigation";
import { sendQuotation } from "@/actions/sales-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Send } from "lucide-react";
import { toast } from "sonner";

export function QuotationActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();

  const send = async () => {
    const res = await sendQuotation(id);
    if (res.success) {
      toast.success("Quotation sent");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to send");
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
          <DropdownMenuItem onClick={send}>
            <Send className="mr-2 size-4" /> Send to customer
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}