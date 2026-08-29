import { requirePermission } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { PageHeader, Shell } from "@/components/erp/page-header";
import { EmptyState } from "@/components/erp/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, AlertTriangle, CalendarClock, CheckCircle2, FileText } from "lucide-react";
import { formatDate } from "@/lib/helpers";
import Link from "next/link";
import { MarkAllReadButton } from "./_components/mark-all-read-button";

const TYPE_ICONS = {
  INVOICE_CREATED: FileText,
  PAYMENT_RECEIVED: CheckCircle2,
  INVOICE_OVERDUE: AlertTriangle,
  LOW_STOCK: AlertTriangle,
  PURCHASE_APPROVAL: Bell,
  EXPENSE_APPROVAL: Bell,
  LEAVE_APPROVAL: CalendarClock,
  PAYROLL_COMPLETED: CheckCircle2,
  PAYROLL_APPROVAL: Bell,
  TASK_ASSIGNED: FileText,
  QUOTATION_ACCEPTED: CheckCircle2,
  APPROVAL_NEEDED: Bell,
  SYSTEM: Bell,
} as const;

function typeIcon(type: string) {
  return TYPE_ICONS[type as keyof typeof TYPE_ICONS] ?? Bell;
}

export default async function NotificationsPage() {
  const ctx = await requirePermission("notifications.view");

  const notifications = await prisma.notification.findMany({
    where: { organizationId: ctx.organizationId, userId: ctx.userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <Shell>
      <PageHeader title="Notifications" description="Updates and reminders for your workspace.">
        {notifications.some((n) => !n.readAt) && <MarkAllReadButton />}
      </PageHeader>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Updates about invoices, approvals and reminders will appear here."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {notifications.map((n) => {
                const Icon = typeIcon(n.type);
                const unread = !n.readAt;
                const inner = (
                  <div className="flex items-start gap-3 px-4 py-3">
                    <span
                      className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${
                        unread ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm ${unread ? "font-semibold" : "font-medium text-muted-foreground"}`}>
                          {n.title}
                        </p>
                        <span className="shrink-0 text-xs text-muted-foreground">{formatDate(n.createdAt)}</span>
                      </div>
                      {n.body && <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>}
                    </div>
                    {unread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                  </div>
                );
                return n.link ? (
                  <li key={n.id}>
                    <Link href={n.link} className="block hover:bg-muted/50">
                      {inner}
                    </Link>
                  </li>
                ) : (
                  <li key={n.id}>{inner}</li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </Shell>
  );
}