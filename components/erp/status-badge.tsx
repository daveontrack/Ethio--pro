import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const toneByStatus: Record<string, string> = {
  // positive
  PAID: "success",
  APPROVED: "success",
  ACTIVE: "success",
  CONFIRMED: "success",
  PRESENT: "success",
  WON: "success",
  COMPLETED: "success",
  DONE: "success",
  FULFILLED: "success",
  RECEIVED: "success",
  REIMBURSED: "success",
  ACCEPTED: "success",
  CONVERTED: "info",
  // warning
  PENDING: "warning",
  PENDING_APPROVAL: "warning",
  PARTIALLY_PAID: "warning",
  PARTIALLY_RECEIVED: "warning",
  DRAFT: "muted",
  SENT: "info",
  SUBMITTED: "warning",
  ON_BOARDING: "warning",
  ON_LEAVE: "warning",
  LATE: "warning",
  CONTACTED: "info",
  QUALIFIED: "info",
  PROPOSAL: "info",
  NEGOTIATION: "warning",
  IN_PROGRESS: "info",
  REVIEW: "info",
  ON_HOLD: "warning",
  OVERDUE: "danger",
  EXPIRED: "muted",
  PLANNING: "muted",
  INCOMING: "info",
  OPEN: "info",
  // danger / negative
  REJECTED: "danger",
  CANCELLED: "muted",
  VOID: "muted",
  FAILED: "danger",
  REFUNDED: "muted",
  TERMINATED: "danger",
  RESIGNED: "muted",
  ABSENT: "danger",
  LOST: "danger",
  SUSPENDED: "danger",
  INACTIVE: "muted",
  RETURNED: "warning",
  PARTIALLY_RETURNED: "warning",
};

type Tone = "default" | "success" | "warning" | "danger" | "info" | "muted";

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = (toneByStatus[status] ?? "default") as Tone;
  const tones: Record<Tone, string> = {
    default: "bg-primary/10 text-primary",
    success: "bg-emerald-500/10 text-emerald-600",
    warning: "bg-amber-500/10 text-amber-600",
    danger: "bg-rose-500/10 text-rose-600",
    info: "bg-sky-500/10 text-sky-600",
    muted: "bg-muted text-muted-foreground",
  };
  return (
    <Badge variant="outline" className={cn("font-medium capitalize", tones[tone], className)}>
      {status.replace(/_/g, " ").toLowerCase()}
    </Badge>
  );
}