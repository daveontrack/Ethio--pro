"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";

export async function markNotificationRead(notificationId: string) {
  const res = await requirePermissionAction("notifications.view");
  if (!res.success) return { success: false as const, error: res.error };

  await prisma.notification.updateMany({
    where: { id: notificationId, organizationId: res.ctx.organizationId, userId: res.session.user.id },
    data: { readAt: new Date() },
  });

  return { success: true as const };
}

export async function markAllNotificationsRead() {
  const res = await requirePermissionAction("notifications.view");
  if (!res.success) return { success: false as const, error: res.error };

  await prisma.notification.updateMany({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id, readAt: null },
    data: { readAt: new Date() },
  });

  return { success: true as const };
}

export async function getUnreadNotificationCount() {
  const res = await requirePermissionAction("notifications.view");
  if (!res.success) return 0;

  const count = await prisma.notification.count({
    where: { organizationId: res.ctx.organizationId, userId: res.session.user.id, readAt: null },
  });

  return count;
}