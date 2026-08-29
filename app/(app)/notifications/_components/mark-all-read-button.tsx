"use client";

import { useRouter } from "next/navigation";
import { markAllNotificationsRead } from "@/actions/notification-actions";
import { Button } from "@/components/ui/button";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";

export function MarkAllReadButton() {
  const router = useRouter();

  const markAll = async () => {
    const res = await markAllNotificationsRead();
    if (res.success) {
      toast.success("All notifications marked as read");
      router.refresh();
    }
  };

  return (
    <Button size="sm" variant="outline" onClick={markAll}>
      <CheckCheck className="mr-2 size-4" /> Mark all read
    </Button>
  );
}