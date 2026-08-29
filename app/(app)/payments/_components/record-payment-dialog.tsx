"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { recordPayment } from "@/actions/payment-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMoney } from "@/lib/helpers";
import { toast } from "sonner";

interface InvoiceRow {
  id: string;
  number: string;
  total: number;
  amountPaid: number;
  customer: { name: string };
}

export function RecordPaymentDialog({ invoices }: { invoices: InvoiceRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    invoiceId: "none",
    amount: "",
    method: "BANK_TRANSFER",
    reference: "",
    note: "",
  });

  const selected = invoices.find((i) => i.id === form.invoiceId);
  const remaining = selected ? Number(selected.total) - Number(selected.amountPaid) : 0;

  const handleSubmit = async () => {
    if (form.invoiceId === "none") {
      toast.error("Select an invoice");
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    setSubmitting(true);
    try {
      const res = await recordPayment({
        invoiceId: form.invoiceId,
        amount: Number(form.amount),
        method: form.method,
        reference: form.reference,
        note: form.note,
      });
      if (res.success) {
        toast.success(`Payment ${res.data?.number} recorded`);
        setOpen(false);
        setForm({ invoiceId: "none", amount: "", method: "BANK_TRANSFER", reference: "", note: "" });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to record payment");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Record payment</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record a payment</DialogTitle>
          <DialogDescription>Apply a customer payment to an invoice.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label>Invoice *</Label>
            <Select
              value={form.invoiceId}
              onValueChange={(v) => {
                setForm({ ...form, invoiceId: v });
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select open invoice" />
              </SelectTrigger>
              <SelectContent>
                {invoices.map((inv) => (
                  <SelectItem key={inv.id} value={inv.id}>
                    #{inv.number} · {inv.customer.name} · {formatMoney(Number(inv.total) - Number(inv.amountPaid), "ETB")} due
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Amount (ETB) *</Label>
            <Input
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
            {selected && (
              <p className="text-xs text-muted-foreground">
                Outstanding: {formatMoney(remaining, "ETB")}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Method</Label>
            <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["BANK_TRANSFER", "CASH", "MOBILE_MONEY", "TELEBIRR", "CBEBIRR", "CHAPA", "STRIPE", "OTHER"].map((m) => (
                  <SelectItem key={m} value={m}>{m.replace(/_/g, " ").toLowerCase()}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Reference</Label>
            <Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Recording..." : "Record payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}