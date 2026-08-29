"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBranch } from "@/actions/org-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface BranchRow {
  id: string;
  name: string;
  code?: string | null;
  city?: string | null;
  phone?: string | null;
  isMain: boolean;
}

export function BranchesPanel({
  branches,
  canManage,
  orgId,
}: {
  branches: BranchRow[];
  canManage: boolean;
  orgId: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", code: "", city: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async () => {
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const res = await createBranch(form);
      if (res.success) {
        toast.success("Branch added");
        setForm({ name: "", code: "", city: "", phone: "" });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to add branch");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Branches</CardTitle>
        <CardDescription>Physical locations of your organization.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {canManage && (
          <div className="grid gap-3 md:grid-cols-5">
            <div className="space-y-1">
              <Label htmlFor="br-name" className="text-xs">Name</Label>
              <Input id="br-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="br-code" className="text-xs">Code</Label>
              <Input id="br-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="br-city" className="text-xs">City</Label>
              <Input id="br-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="br-phone" className="text-xs">Phone</Label>
              <Input id="br-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="flex items-end">
              <Button onClick={handleAdd} disabled={submitting} className="w-full">
                {submitting ? "Adding..." : "Add"}
              </Button>
            </div>
          </div>
        )}
        {branches.length === 0 ? (
          <p className="text-sm text-muted-foreground">No branches yet.</p>
        ) : (
          <ul className="divide-y">
            {branches.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium">
                    {b.name} {b.isMain && <Badge variant="secondary" className="ml-1">Main</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[b.code, b.city, b.phone].filter(Boolean).join(" · ") || "—"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}