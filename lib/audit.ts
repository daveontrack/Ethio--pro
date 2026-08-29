import { prisma } from "./db";
import type { Prisma } from "./generated/prisma/client";

type JsonValue = unknown;

/**
 * Records an audit log entry. Best-effort so it never blocks the primary op.
 */
export async function logAudit(input: {
  organizationId: string;
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  before?: JsonValue;
  after?: JsonValue;
  ipAddress?: string;
  userAgent?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        beforeValue: (input.before as Prisma.InputJsonValue | undefined) ?? undefined,
        afterValue: (input.after as Prisma.InputJsonValue | undefined) ?? undefined,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
  } catch {
    // best-effort
  }
}

export async function getIpAndUserAgent(): Promise<{ ip?: string; userAgent?: string }> {
  try {
    const { headers } = await import("next/headers");
    const h = await headers();
    return {
      ip: h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? undefined,
      userAgent: h.get("user-agent") ?? undefined,
    };
  } catch {
    return {};
  }
}