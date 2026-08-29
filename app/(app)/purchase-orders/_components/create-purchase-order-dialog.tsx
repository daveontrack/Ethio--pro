"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPurchaseOrder } from "@/actions/purchase-actions";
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
interface PRRow {
  id: string;
  number: string;
}

export function CreatePurchaseOrderDialog({
  suppliers,
  branches,
  products,
  purchaseRequests,
}: {
  suppliers: Opt[];
  branches: Opt[];
  products: Opt[];
  purchaseRequests: PRRow[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    supplierId: "none",
    purchaseRequestId: "none",
    branchId: "none",
    expectedDate: "",
    note: "",
    items: [{ productId: "", quantity: "1", unitCost: "" }],
  });

  const handleSubmit = async () => {
    if (form.supplierId === "none") {
      toast.error("Supplier is required");
      return;
    }
    if (form.items.some((i) => !i.productId)) {
      toast.error("Every line needs a product");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createPurchaseOrder({
        supplierId: form.supplierId,
        purchaseRequestId: form.purchaseRequestId === "none" ? undefined : form.purchaseRequestId,
        branchId: form.branchId === "none" ? undefined : form.branchId,
        expectedDate: form.expectedDate || undefined,
        note: form.note || undefined,
        items: form.items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          unitCost: Number(i.unitCost) || 0,
        })),
      });
      if (res.success) {
        toast.success(`Purchase order ${res.data?.number} created`);
        setOpen(false);
        setForm({
          supplierId: "none",
          purchaseRequestId: "none",
          branchId: "none",
          expectedDate: "",
          note: "",
          items: [{ productId: "", quantity: "1", unitCost: "" }],
        });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to create purchase order");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">New purchase order</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New purchase order</DialogTitle>
          <DialogDescription>Place an order with a supplier.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Supplier *</Label>
            <Select value={form.supplierId} onValueChange={(v) => setForm({ ...form, supplierId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select supplier" />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>From request</Label>
            <Select value={form.purchaseRequestId} onValueChange={(v) => setForm({ ...form, purchaseRequestId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Optional" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {purchaseRequests.map((pr) => (
                  <SelectItem key={pr.id} value={pr.id}>#{pr.number}</SelectItem>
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
            <Label>Expected delivery</Label>
            <Input type="date" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Items</Label>
          {form.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_90px_110px_32px] gap-2">
              <Select
                value={item.productId}
                onValueChange={(v) => {
                  const next = [...form.items];
                  next[idx] = { ...next[idx], productId: v };
                  setForm({ ...form, items: next });
                }}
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
                onChange={(e) => {
                  const next = [...form.items];
                  next[idx] = { ...next[idx], quantity: e.target.value };
                  setForm({ ...form, items: next });
                }}
              />
              <Input
                type="number"
                value={item.unitCost}
                placeholder="Unit cost"
                onChange={(e) => {
                  const next = [...form.items];
                  next[idx] = { ...next[idx], unitCost: e.target.value };
                  setForm({ ...form, items: next });
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
                onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}
                disabled={form.items.length === 1}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setForm({ ...form, items: [...form.items, { productId: "", quantity: "1", unitCost: "" }] })}
          >
            <Plus className="mr-2 size-4" /> Add item
          </Button>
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