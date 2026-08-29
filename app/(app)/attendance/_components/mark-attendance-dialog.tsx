"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markAttendance } from "@/actions/hr-actions";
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
import { toast } from "sonner";

interface EmployeeRow {
  id: string;
  firstName: string;
  lastName: string;
}

export function MarkAttendanceDialog({ employees }: { employees: EmployeeRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    employeeId: "none",
    date: new Date().toISOString().slice(0, 10),
    status: "PRESENT",
    checkIn: "",
    checkOut: "",
    hoursWorked: "",
    note: "",
  });

  const handleSubmit = async () => {
    if (form.employeeId === "none") {
      toast.error("Select an employee");
      return;
    }
    setSubmitting(true);
    try {
      const res = await markAttendance({
        employeeId: form.employeeId,
        date: form.date,
        status: form.status,
        checkIn: form.checkIn || undefined,
        checkOut: form.checkOut || undefined,
        hoursWorked: form.hoursWorked ? Number(form.hoursWorked) : undefined,
        note: form.note || undefined,
      });
      if (res.success) {
        toast.success("Attendance recorded");
        setOpen(false);
        setForm({
          employeeId: "none",
          date: new Date().toISOString().slice(0, 10),
          status: "PRESENT",
          checkIn: "",
          checkOut: "",
          hoursWorked: "",
          note: "",
        });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to record attendance");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Mark attendance</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Mark attendance</DialogTitle>
          <DialogDescription>Record or update attendance for an employee.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label>Employee *</Label>
            <Select value={form.employeeId} onValueChange={(v) => setForm({ ...form, employeeId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.firstName} {e.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Date *</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["PRESENT", "ABSENT", "LATE", "HALF_DAY", "LEAVE"].map((s) => (
                  <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Check in</Label>
            <Input type="time" value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Check out</Label>
            <Input type="time" value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Hours worked</Label>
            <Input type="number" step="0.5" value={form.hoursWorked} onChange={(e) => setForm({ ...form, hoursWorked: e.target.value })} />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Note</Label>
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Saving..." : "Record attendance"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}