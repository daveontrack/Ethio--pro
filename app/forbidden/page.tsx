import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <ShieldAlert className="size-7" />
      </span>
      <h1 className="text-2xl font-bold tracking-tight">Access denied</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        You don&apos;t have permission to view this page in the current
        organization. Contact your administrator if you believe this is a
        mistake.
      </p>
      <div className="mt-2 flex gap-2">
        <Button asChild>
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}