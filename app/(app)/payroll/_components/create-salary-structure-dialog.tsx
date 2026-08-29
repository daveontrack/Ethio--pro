"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSalaryStructure } from "@/actions/payroll-actions";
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
import { toast } from "sonner";

const SAMPLE_ALLOWANCES = `[{ "name": "Transport", "amount": 2000 }, { "name": "Housing", "amount": 1500 }]`;

export function CreateSalaryStructureDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    basicSalary: "",
    allowances: "",
    deductions: "",
  });

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.basicSalary) {
      toast.error("Name and basic salary are required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createSalaryStructure({
        name: form.name,
        basicSalary: Number(form.basicSalary),
        allowances: form.allowances || undefined,
        deductions: form.deductions || undefined,
      });
      if (res.success) {
        toast.success("Salary structure created");
        setOpen(false);
        setForm({ name: "", basicSalary: "", allowances: "", deductions: "" });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to create structure");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">New structure</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New salary structure</DialogTitle>
          <DialogDescription>Define base pay with allowances and deductions.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="space-y-1.5">
            <Label>Name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Standard payroll" />
          </div>
          <div className="space-y-1.5">
            <Label>Basic salary (ETB) *</Label>
            <Input type="number" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Allowances (JSON array)</Label>
            <textarea
              className="min-h-[88px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1"
              value={form.allowances}
              onChange={(e) => setForm({ ...form, allowances: e.target.value })}
              placeholder={SAMPLE_ALLOWANCES}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Deductions (JSON array)</Label>
            <textarea
              className="min-h-[88px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1"
              value={form.deductions}
              onChange={(e) => setForm({ ...form, deductions: e.target.value })}
              placeholder='[{ "name": "Pension", "amount": 0 }]'
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Creating..." : "Create structure"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}