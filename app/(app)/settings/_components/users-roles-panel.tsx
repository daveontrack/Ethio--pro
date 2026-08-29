"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addUserToOrganization, updateMemberRole, removeMember } from "@/actions/user-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ORG_ROLE_LABELS } from "@/constants";

interface RoleRow {
  id: string;
  name: string;
}
interface MemberRow {
  id: string;
  roleId: string;
  status: string;
  role: { name: string };
  user: { id: string; name: string; email: string; image?: string | null };
}
interface RoleName {
  name: string;
}

export function UsersRolesPanel({
  roles,
  members,
  role,
  currentUserId,
}: {
  roles: Array<RoleRow & RoleName>;
  members: MemberRow[];
  role: string;
  currentUserId: string;
}) {
  const router = useRouter();
  const canManage = role === "SUPER_ADMIN" || role === "ADMIN" || role === "MANAGER";
  const [form, setForm] = useState({ name: "", email: "", roleId: "none" });
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async () => {
    if (!form.email.trim() || form.roleId === "none") {
      toast.error("Email and role are required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await addUserToOrganization(form);
      if (res.success) {
        toast.success("User added to organization");
        setForm({ name: "", email: "", roleId: "none" });
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to add user");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (memberId: string, roleId: string) => {
    const res = await updateMemberRole(memberId, roleId);
    if (res.success) {
      toast.success("Role updated");
      router.refresh();
    } else {
      toast.error(res.error ?? "Failed to update role");
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add member</CardTitle>
          <CardDescription>Grant an existing EthioERP user access to this organization.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="user@company.com" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Role</Label>
              <Select value={form.roleId} onValueChange={(v) => setForm({ ...form, roleId: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—</SelectItem>
                  {roles.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {(ORG_ROLE_LABELS as Record<string, string>)[r.name] ?? r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
            </div>
            <div className="flex items-end">
              <Button onClick={handleAdd} disabled={submitting || !canManage} className="w-full">
                {submitting ? "Adding..." : "Add member"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Members</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3">
                <Avatar className="size-9">
                  <AvatarImage src={m.user.image ?? undefined} alt={m.user.name} />
                  <AvatarFallback>{m.user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{m.user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.user.email}</p>
                </div>
                {canManage ? (
                  <Select value={m.roleId} onValueChange={(v) => handleRoleChange(m.id, v)}>
                    <SelectTrigger className="w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {(ORG_ROLE_LABELS as Record<string, string>)[r.name] ?? r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    {(ORG_ROLE_LABELS as Record<string, string>)[m.role.name] ?? m.role.name}
                  </span>
                )}
                {canManage && m.user.id !== currentUserId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={async () => {
                      const res = await removeMember(m.id);
                      if (res.success) {
                        toast.success("Member removed");
                        router.refresh();
                      } else {
                        toast.error(res.error ?? "Failed to remove");
                      }
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}