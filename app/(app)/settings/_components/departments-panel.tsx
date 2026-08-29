"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createDepartment } from "@/actions/org-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

interface DepartmentRow {
  id: string;
  name: string;
  code?: string | null;
  branch?: { id: string; name: string } | null;
}

interface BranchOpt {
  id: string;
  name: string;
}

export function DepartmentsPanel({
  departments,
  canManage,
  branches,
}: {
  departments: DepartmentRow[];
  canManage: boolean;
  branches: BranchOpt[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", branchId: "none" });
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async () => {
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const res = await createDepartment({
        name: form.name.trim(),
        branchId: form.branchId === "none" ? undefined : form.branchId,
      });
      if (res.success) {
        toast.success("Department added");
        setForm({ name: "", branchId: "none" });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to add department");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Departments</CardTitle>
        <CardDescription>Used by HR, expenses and purchase requests.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {canManage && (
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="dep-name" className="text-xs">Name</Label>
              <Input id="dep-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label className="text-xs">Branch</Label>
              <Select value={form.branchId} onValueChange={(v) => setForm({ ...form, branchId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No branch</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={handleAdd} disabled={submitting} className="w-full">
                {submitting ? "Adding..." : "Add"}
              </Button>
            </div>
          </div>
        )}
        {departments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No departments yet.</p>
        ) : (
          <ul className="divide-y">
            {departments.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2.5">
                <p className="text-sm font-medium">{d.name}</p>
                <span className="text-xs text-muted-foreground">{d.branch?.name ?? "—"}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}