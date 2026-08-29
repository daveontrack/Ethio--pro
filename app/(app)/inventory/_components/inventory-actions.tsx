"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adjustInventory, createStockTransfer } from "@/actions/inventory-actions";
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
import { ArrowRightLeft, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

interface ProductRow {
  id: string;
  name: string;
  unit: string;
}
interface WarehouseRow {
  id: string;
  name: string;
}

export function InventoryActions({
  products,
  warehouses,
}: {
  products: ProductRow[];
  warehouses: WarehouseRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"adjust" | "transfer">("adjust");
  const [submitting, setSubmitting] = useState(false);

  const [adjust, setAdjust] = useState({
    productId: "",
    warehouseId: "",
    quantity: "",
    reason: "",
    unitCost: "",
  });

  const [transfer, setTransfer] = useState({
    fromWarehouseId: "",
    toWarehouseId: "",
    productId: "",
    quantity: "",
  });

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Array<{ productId: string; quantity: string }>>([{ productId: "", quantity: "" }]);

  const runAdjust = async () => {
    if (!adjust.productId || !adjust.warehouseId || !adjust.reason) {
      toast.error("Product, warehouse and reason are required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await adjustInventory({
        productId: adjust.productId,
        warehouseId: adjust.warehouseId,
        quantity: Number(adjust.quantity),
        reason: adjust.reason,
        unitCost: adjust.unitCost ? Number(adjust.unitCost) : undefined,
      });
      if (res.success) {
        toast.success("Inventory adjusted");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Adjustment failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const runTransfer = async () => {
    if (items.some((i) => !i.productId || !i.quantity)) {
      toast.error("All transfers need a product and quantity");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createStockTransfer({
        fromWarehouseId: transfer.fromWarehouseId,
        toWarehouseId: transfer.toWarehouseId,
        note: "Stock transfer",
        items: items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity) })),
      });
      if (res.success) {
        toast.success("Stock transferred");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Transfer failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <SlidersHorizontal className="mr-2 size-4" />
          Adjust / Transfer
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Inventory operations</DialogTitle>
          <DialogDescription>Adjust stock levels or transfer stock between warehouses.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Button
            variant={tab === "adjust" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setTab("adjust")}
          >
            Adjust
          </Button>
          <Button
            variant={tab === "transfer" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setTab("transfer")}
          >
            <ArrowRightLeft className="mr-2 size-3.5" />
            Transfer
          </Button>
        </div>

        {tab === "adjust" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Product *</Label>
              <Select value={adjust.productId} onValueChange={(v) => setAdjust({ ...adjust, productId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Warehouse *</Label>
              <Select value={adjust.warehouseId} onValueChange={(v) => setAdjust({ ...adjust, warehouseId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select warehouse" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Quantity (signed)</Label>
              <Input type="number" value={adjust.quantity} onChange={(e) => setAdjust({ ...adjust, quantity: e.target.value })} placeholder="+10 or -5" />
            </div>
            <div className="space-y-1.5">
              <Label>Unit cost</Label>
              <Input type="number" value={adjust.unitCost} onChange={(e) => setAdjust({ ...adjust, unitCost: e.target.value })} />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Reason *</Label>
              <Input value={adjust.reason} onChange={(e) => setAdjust({ ...adjust, reason: e.target.value })} placeholder="Cycle count, damaged goods, opening stock..." />
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>From *</Label>
                <Select value={transfer.fromWarehouseId} onValueChange={(v) => setTransfer({ ...transfer, fromWarehouseId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Source" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses.map((w) => (
                      <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>To *</Label>
                <Select value={transfer.toWarehouseId} onValueChange={(v) => setTransfer({ ...transfer, toWarehouseId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Destination" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses.map((w) => (
                      <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {items.map((item, idx) => (
              <div key={idx} className="grid gap-3 md:grid-cols-4">
                <div className="space-y-1.5 md:col-span-3">
                  <Label className="text-xs">Product {idx + 1}</Label>
                  <Select
                    value={item.productId}
                    onValueChange={(v) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], productId: v };
                      setItems(next);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Qty</Label>
                  <Input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], quantity: e.target.value };
                      setItems(next);
                    }}
                  />
                </div>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setItems([...items, { productId: "", quantity: "" }])}
            >
              + Add product
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={tab === "adjust" ? runAdjust : runTransfer} disabled={submitting}>
            {submitting ? "Working..." : tab === "adjust" ? "Adjust stock" : "Transfer stock"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}