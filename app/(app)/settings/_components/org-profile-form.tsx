"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrganizationSettings } from "@/actions/org-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export function OrgProfileForm({
  org,
  canManage,
}: {
  org: {
    name: string;
    email?: string | null;
    phone?: string | null;
    city?: string | null;
    taxId?: string | null;
    address?: string | null;
    currency?: string | null;
    allowNegativeStock?: boolean;
  } | null;
  canManage: boolean;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: org?.name ?? "",
    email: org?.email ?? "",
    phone: org?.phone ?? "",
    city: org?.city ?? "",
    taxId: org?.taxId ?? "",
    address: org?.address ?? "",
    currency: org?.currency ?? "ETB",
    allowNegativeStock: org?.allowNegativeStock ?? false,
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await updateOrganizationSettings(form);
      if (res.success) {
        toast.success("Settings saved");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to save");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization profile</CardTitle>
        <CardDescription>Company information shared across invoices and documents.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="org-name">Organization name</Label>
            <Input id="org-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={!canManage} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="org-email">Email</Label>
            <Input id="org-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!canManage} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="org-phone">Phone</Label>
            <Input id="org-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} disabled={!canManage} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="org-city">City</Label>
            <Input id="org-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} disabled={!canManage} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="org-tax">Tax ID (TIN)</Label>
            <Input id="org-tax" value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} disabled={!canManage} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="org-currency">Currency</Label>
            <Input id="org-currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} disabled={!canManage} />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="org-address">Address</Label>
            <Input id="org-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} disabled={!canManage} />
          </div>
        </div>
        {canManage && (
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Saving..." : "Save changes"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}