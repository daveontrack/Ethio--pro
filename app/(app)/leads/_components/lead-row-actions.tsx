"use client";

import { useRouter } from "next/navigation";
import { updateLeadStatus, convertLeadToCustomer } from "@/actions/crm-actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, MoreHorizontal, UserPlus } from "lucide-react";
import { toast } from "sonner";

export function LeadRowActions({
  leadId,
  status,
  converted,
}: {
  leadId: string;
  status: string;
  converted: boolean;
}) {
  const router = useRouter();
  const statuses = ["NEW", "CONTACTED", "QUALIFIED", "LOST"];

  const changeStatus = async (next: string) => {
    const res = await updateLeadStatus(leadId, next);
    if (res.success) {
      toast.success(`Marked as ${next.toLowerCase()}`);
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to update");
    }
  };

  const convert = async () => {
    const res = await convertLeadToCustomer(leadId);
    if (res.success) {
      toast.success("Lead converted to customer");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to convert");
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
        {statuses
          .filter((s) => s !== status)
          .map((s) => (
            <DropdownMenuItem key={s} onClick={() => changeStatus(s)}>
              <Check className="mr-2 size-4" />
              Mark {s.toLowerCase()}
            </DropdownMenuItem>
          ))}
        {!converted && status === "QUALIFIED" && (
          <DropdownMenuItem onClick={convert}>
            <UserPlus className="mr-2 size-4" />
            Convert to customer
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}