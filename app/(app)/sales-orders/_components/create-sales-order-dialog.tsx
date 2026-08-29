"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSalesOrder } from "@/actions/sales-actions";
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
interface QRow {
  id: string;
  number: string;
}

export function CreateSalesOrderDialog({
  customers,
  quotations,
  branches,
  products,
}: {
  customers: Opt[];
  quotations: QRow[];
  branches: Opt[];
  products: Opt[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customerId: "none",
    quotationId: "none",
    branchId: "none",
    deliveryDate: "",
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
      const res = await createSalesOrder({
        customerId: form.customerId,
        quotationId: form.quotationId === "none" ? undefined : form.quotationId,
        branchId: form.branchId === "none" ? undefined : form.branchId,
        deliveryDate: form.deliveryDate || undefined,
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
        toast.success(`Sales order ${res.data?.number} created`);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to create order");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">New sales order</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New sales order</DialogTitle>
          <DialogDescription>Create an order, optionally converting a quotation.</DialogDescription>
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
            <Label>From quotation</Label>
            <Select value={form.quotationId} onValueChange={(v) => setForm({ ...form, quotationId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Optional" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {quotations.map((q) => (
                  <SelectItem key={q.id} value={q.id}>#{q.number}</SelectItem>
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
            <Label>Delivery date</Label>
            <Input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} />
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
            {submitting ? "Creating..." : "Create order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}