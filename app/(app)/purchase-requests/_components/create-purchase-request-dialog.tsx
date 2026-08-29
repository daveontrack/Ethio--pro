"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPurchaseRequest } from "@/actions/purchase-actions";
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

export function CreatePurchaseRequestDialog({
  departments,
  branches,
  products,
}: {
  departments: Opt[];
  branches: Opt[];
  products: Opt[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    departmentId: "none",
    branchId: "none",
    expectedDate: "",
    note: "",
    items: [{ productId: "", quantity: "1" }],
  });

  const handleSubmit = async () => {
    if (form.items.some((i) => !i.productId)) {
      toast.error("Every line needs a product");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createPurchaseRequest({
        departmentId: form.departmentId === "none" ? undefined : form.departmentId,
        branchId: form.branchId === "none" ? undefined : form.branchId,
        expectedDate: form.expectedDate || undefined,
        note: form.note || undefined,
        items: form.items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity) })),
      });
      if (res.success) {
        toast.success(`Purchase request ${res.data?.number} created`);
        setOpen(false);
        setForm({ departmentId: "none", branchId: "none", expectedDate: "", note: "", items: [{ productId: "", quantity: "1" }] });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to create purchase request");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">New request</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New purchase request</DialogTitle>
          <DialogDescription>Request goods your organization needs.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Department</Label>
            <Select value={form.departmentId} onValueChange={(v) => setForm({ ...form, departmentId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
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
            <Label>Needed by</Label>
            <Input type="date" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Items</Label>
          {form.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_120px_32px] gap-2">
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
            onClick={() => setForm({ ...form, items: [...form.items, { productId: "", quantity: "1" }] })}
          >
            <Plus className="mr-2 size-4" /> Add item
          </Button>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Creating..." : "Create request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}