"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { approvePurchaseOrder, receivePurchaseOrder } from "@/actions/purchase-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, MoreHorizontal, PackageCheck } from "lucide-react";
import { toast } from "sonner";

interface POItem {
  id: string;
  product: { name: string };
  quantity: number;
  receivedQuantity: number;
}
interface WarehouseRow {
  id: string;
  name: string;
}

export function PurchaseOrderActions({
  id,
  status,
  canApprove,
  canManage,
  items,
  warehouses,
}: {
  id: string;
  status: string;
  canApprove: boolean;
  canManage: boolean;
  items: POItem[];
  warehouses: WarehouseRow[];
}) {
  const router = useRouter();
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [warehouseId, setWarehouseId] = useState("");
  const [quantities, setQuantities] = useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.id, String(Math.max(Number(i.quantity) - Number(i.receivedQuantity), 0))]))
  );

  const approve = async () => {
    const res = await approvePurchaseOrder(id);
    if (res.success) {
      toast.success("Purchase order approved");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to approve");
    }
  };

  const receive = async () => {
    if (!warehouseId) {
      toast.error("Select a warehouse");
      return;
    }
    setSubmitting(true);
    try {
      const res = await receivePurchaseOrder(
        id,
        warehouseId,
        Object.fromEntries(items.map((i) => [i.id, Number(quantities[i.id]) || 0])),
        "GRN from purchase order"
      );
      if (res.success) {
        toast.success(`Goods receipt ${res.data?.number} created`);
        setReceiveOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Receipt failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const canReceive = status === "APPROVED" || status === "PARTIALLY_RECEIVED";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-8">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {status !== "APPROVED" && status !== "CANCELLED" && canApprove && (
            <DropdownMenuItem onClick={approve}>
              <Check className="mr-2 size-4" /> Approve
            </DropdownMenuItem>
          )}
          {canReceive && canManage && (
            <DropdownMenuItem onClick={() => setReceiveOpen(true)}>
              <PackageCheck className="mr-2 size-4" /> Receive goods
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={receiveOpen} onOpenChange={setReceiveOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Receive goods</DialogTitle>
            <DialogDescription>Record received quantities into a warehouse.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Warehouse *</Label>
              <Select value={warehouseId} onValueChange={setWarehouseId}>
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
            {items.map((i) => (
              <div key={i.id} className="grid grid-cols-[1fr_160px_90px] items-center gap-3">
                <div>
                  <p className="text-sm font-medium">{i.product.name}</p>
                  <p className="text-xs text-muted-foreground">Ordered {Number(i.quantity)} · Received {Number(i.receivedQuantity)}</p>
                </div>
                <Input
                  type="number"
                  defaultValue={quantities[i.id]}
                  onChange={(e) => setQuantities({ ...quantities, [i.id]: e.target.value })}
                />
                <span className="text-xs text-muted-foreground">remaining</span>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReceiveOpen(false)}>
              Cancel
            </Button>
            <Button onClick={receive} disabled={submitting}>
              {submitting ? "Receiving..." : "Create goods receipt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}