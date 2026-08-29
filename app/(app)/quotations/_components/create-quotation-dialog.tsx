"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createQuotation } from "@/actions/sales-actions";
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
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Opt {
  id: string;
  name: string;
}

interface Line {
  productId: string;
  quantity: string;
  unitPrice: string;
}

export function LineItemsEditor({
  products,
  items,
  onChange,
}: {
  products: Opt[];
  items: Line[];
  onChange: (items: Line[]) => void;
}) {
  const update = (idx: number, patch: Partial<Line>) => {
    onChange(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="grid grid-cols-[1fr_90px_120px_32px] gap-2">
          <Select
            value={item.productId}
            onValueChange={(v) => update(idx, { productId: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Product" />
            </SelectTrigger>
            <SelectContent>
              {products.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            value={item.quantity}
            onChange={(e) => update(idx, { quantity: e.target.value })}
          />
          <Input
            type="number"
            value={item.unitPrice}
            placeholder="Unit price"
            onChange={(e) => update(idx, { unitPrice: e.target.value })}
          />
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            disabled={items.length === 1}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onChange([...items, { productId: "", quantity: "1", unitPrice: "" }])}
      >
        <Plus className="mr-2 size-4" /> Add line
      </Button>
    </div>
  );
}

export function CreateQuotationDialog({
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
    validUntil: "",
    note: "",
    items: [{ productId: "", quantity: "1", unitPrice: "" }] as Line[],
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
      const res = await createQuotation({
        customerId: form.customerId,
        branchId: form.branchId === "none" ? undefined : form.branchId,
        validUntil: form.validUntil || undefined,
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
        toast.success(`Quotation ${res.data?.number} created`);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to create quotation");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">New quotation</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New quotation</DialogTitle>
          <DialogDescription>Quote products and services to a customer.</DialogDescription>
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
            <Label>Valid until</Label>
            <Input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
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
            {submitting ? "Creating..." : "Create quotation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}