"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { runPayroll } from "@/actions/payroll-actions";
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

export function RunPayrollDialog({ canApprove }: { canApprove: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const now = new Date();
  const [form, setForm] = useState({
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await runPayroll({ month: form.month, year: form.year });
      if (res.success) {
        toast.success(`Payroll run created with ${res.data?.payslips} payslip(s)`);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to run payroll");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">{canApprove ? "Run payroll" : "Run payroll"}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Run payroll</DialogTitle>
          <DialogDescription>
            Generates a draft payroll run and payslips for all employees with a salary structure.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Month</Label>
            <Input
              type="number"
              min={1}
              max={12}
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Year</Label>
            <Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Running..." : "Run payroll"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}