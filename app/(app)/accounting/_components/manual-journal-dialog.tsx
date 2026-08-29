"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createManualJournal } from "@/actions/expense-actions";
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

interface AccountRow {
  id: string;
  code: string;
  name: string;
}

interface Line {
  accountCode: string;
  debit: string;
  credit: string;
}

export function ManualJournalDialog({ accounts }: { accounts: AccountRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    description: "",
    lines: [{ accountCode: "", debit: "", credit: "" }] as Line[],
  });

  const updateLine = (idx: number, patch: Partial<Line>) => {
    setForm({
      ...form,
      lines: form.lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    });
  };

  const addLine = () => setForm({ ...form, lines: [...form.lines, { accountCode: "", debit: "", credit: "" }] });
  const removeLine = (idx: number) =>
    setForm({ ...form, lines: form.lines.filter((_, i) => i !== idx) });

  const handleSubmit = async () => {
    const lines = form.lines
      .filter((l) => l.accountCode && (Number(l.debit) || Number(l.credit)))
      .map((l) => ({
        accountCode: l.accountCode,
        debit: Number(l.debit) || 0,
        credit: Number(l.credit) || 0,
      }));

    if (!form.description.trim()) {
      toast.error("Description is required");
      return;
    }
    if (lines.length < 2) {
      toast.error("Add at least two journal lines");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createManualJournal({ date: form.date, description: form.description, lines });
      if (res.success) {
        toast.success(`Journal ${res.data?.number} posted`);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to post journal");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">New journal entry</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New journal entry</DialogTitle>
          <DialogDescription>Post a balanced double-entry journal.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">Lines</Label>
            <div className="grid grid-cols-[1fr_90px_90px_32px] gap-2 px-0 text-xs font-medium text-muted-foreground">
              <span>Account</span>
              <span className="text-right">Debit</span>
              <span className="text-right">Credit</span>
              <span />
            </div>
            {form.lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_90px_90px_32px] gap-2">
                <Select value={line.accountCode} onValueChange={(v) => updateLine(idx, { accountCode: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.code}>
                        {a.code} · {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  value={line.debit}
                  onChange={(e) => {
                    updateLine(idx, { debit: e.target.value });
                    if (Number(e.target.value) > 0) updateLine(idx, { credit: "" });
                  }}
                />
                <Input
                  type="number"
                  value={line.credit}
                  onChange={(e) => {
                    updateLine(idx, { credit: e.target.value });
                    if (Number(e.target.value) > 0) updateLine(idx, { debit: "" });
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground"
                  onClick={() => removeLine(idx)}
                  disabled={form.lines.length === 1}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addLine}>
              <Plus className="mr-2 size-4" /> Add line
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Posting..." : "Post journal entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}