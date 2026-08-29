"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createOrganization, switchOrganization } from "@/actions/org-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function CreateOrganizationForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const res = await createOrganization({ name: name.trim() });
      if (res.success) {
        await switchOrganization(res.data.id);
        toast.success("Organization created");
        router.push("/dashboard");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to create organization");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} variant="outline">
        Create organization
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xs space-y-3 text-left">
      <div className="space-y-1.5">
        <Label htmlFor="org-name">Organization name</Label>
        <Input
          id="org-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Addis Tech Solutions PLC"
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={submitting || !name.trim()}>
          {submitting ? "Creating..." : "Create"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}