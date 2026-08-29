"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createInvoice } from "@/actions/sales-actions";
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
import { LineItemsEditor } from "./line-items-editor";
import { toast } from "sonner";

interface Opt {
  id: string;
  name: string;
}

export function CreateInvoiceDialog({
  customers,
  branches,
  products,
}: {
  customers: Opt[];
  branches: Opt[];
  products: Opt[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customerId: "none",
    branchId: "none",
    invoiceDate: "",
    dueDate: "",
    note: "",
    items: [{ productId: "", quantity: "1", unitPrice: "" }],
  });

  const handleSubmit = async () => {
    if (form.customerId === "none") {
      toast.error("Customer is required");
      return;
    }
    if (form.items.some((i) => !i.productId)) {
      toast.error("Every line needs a product");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createInvoice({
        customerId: form.customerId,
        branchId: form.branchId === "none" ? undefined : form.branchId,
        invoiceDate: form.invoiceDate || undefined,
        dueDate: form.dueDate || undefined,
        note: form.note || undefined,
        items: form.items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice) || 0,
          discount: 0,
          taxRate: 15,
        })),
      });
      if (res.success) {
        toast.success(`Invoice ${res.data?.number} created`);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to create invoice");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">New invoice</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>Bill a customer for products or services.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Customer *</Label>
            <Select value={form.customerId} onValueChange={(v) => setForm({ ...form, customerId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select customer" />
              </SelectTrigger>
              <SelectContent>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Branch</Label>
            <Select value={form.branchId} onValueChange={(v) => setForm({ ...form, branchId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Invoice date</Label>
            <Input type="date" value={form.invoiceDate} onChange={(e) => setForm({ ...form, invoiceDate: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Due date</Label>
            <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Items (qty, unit price)</Label>
          <LineItemsEditor
            products={products}
            items={form.items}
            onChange={(items) => setForm({ ...form, items })}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Creating..." : "Create invoice"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}