"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

interface Opt {
  id: string;
  name: string;
}

export interface Line {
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
          <Select value={item.productId} onValueChange={(v) => update(idx, { productId: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Product" />
            </SelectTrigger>
            <SelectContent>
              {products.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input type="number" value={item.quantity} onChange={(e) => update(idx, { quantity: e.target.value })} />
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