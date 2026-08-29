"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendInvoice } from "@/actions/sales-actions";
import { getInvoicePaymentLink } from "@/actions/payment-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Copy, ExternalLink, MoreHorizontal, Send } from "lucide-react";
import { toast } from "sonner";

export function InvoiceRowActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [link, setLink] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      const res = await sendInvoice(id);
      if (res.success) {
        toast.success("Invoice sent to customer");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to send");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-8">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {status === "DRAFT" && (
            <DropdownMenuItem onClick={send}>
              <Send className="mr-2 size-4" /> Send invoice
            </DropdownMenuItem>
          )}
          {status !== "DRAFT" && (
            <DropdownMenuItem
              onClick={async () => {
                const res = await getInvoicePaymentLink(id);
                if (res.success) {
                  setLink(res.data?.url ?? null);
                } else {
                  toast.error(res.error ?? "Failed to create payment link");
                }
              }}
              disabled={sending}
            >
              <ExternalLink className="mr-2 size-4" /> Get payment link
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={!!link} onOpenChange={(open) => !open && setLink(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Payment link</DialogTitle>
            <DialogDescription>
              Share this link with your customer to pay online via Stripe.
            </DialogDescription>
          </DialogHeader>
          {link && (
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md border bg-muted px-3 py-2 text-xs">
                {link}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(link);
                  toast.success("Link copied");
                }}
              >
                <Copy className="size-4" />
              </Button>
            </div>
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setLink(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}