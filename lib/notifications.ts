import { prisma } from "./db";
import type { NotificationType } from "./generated/prisma/enums";

export async function notifyUser(input: {
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link,
      },
    });
  } catch {
    // Notifications are best-effort; never block the primary operation.
  }
}

/** Notifies multiple users in one batch. */
export async function notifyUsers(
  inputs: Array<{
    organizationId: string;
    userId: string;
    type: NotificationType;
    title: string;
    body?: string;
    link?: string;
  }>
) {
  if (inputs.length === 0) return;
  try {
    await prisma.notification.createMany({
      data: inputs,
    });
  } catch {
    // best-effort
  }
}

/** Notifies all ACTIVE organization members who hold an employee record. */
export async function notifyAllEmployees(input: {
  organizationId: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
}) {
  const employees = await prisma.employee.findMany({
    where: { organizationId: input.organizationId, userId: { not: null }, status: { not: "TERMINATED" } },
    select: { userId: true },
  });

  await notifyUsers(
    employees.flatMap((e) =>
      e.userId
        ? [
            {
              organizationId: input.organizationId,
              userId: e.userId!,
              type: input.type,
              title: input.title,
              body: input.body,
              link: input.link,
            },
          ]
        : []
    )
  );
}