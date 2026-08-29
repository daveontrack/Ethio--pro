"use server";

import { requirePermissionAction } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import type { LeadStatus, OpportunityStage } from "@/lib/generated/prisma/enums";
import { z } from "zod";

const customerSchema = z.object({
  name: z.string().trim().min(1).max(200),
  type: z.enum(["BUSINESS", "INDIVIDUAL"]).default("BUSINESS"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  taxId: z.string().optional().or(z.literal("")),
  website: z.string().optional().or(z.literal("")),
  creditLimit: z.coerce.number().min(0).optional(),
  branchId: z.string().optional().or(z.literal("")),
});

export async function createCustomer(input: z.infer<typeof customerSchema>) {
  const res = await requirePermissionAction("customers.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const customer = await prisma.customer.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: data.name,
      type: data.type,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address || null,
      city: data.city || null,
      taxId: data.taxId || null,
      website: data.website || null,
      creditLimit: data.creditLimit ?? null,
      branchId: data.branchId || null,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "CUSTOMER_CREATE",
    entity: "Customer",
    entityId: customer.id,
    after: { name: customer.name },
  });
  return { success: true as const, data: { id: customer.id } };
}

const leadSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  company: z.string().optional().or(z.literal("")),
  source: z.string().optional().or(z.literal("")),
  branchId: z.string().optional().or(z.literal("")),
  note: z.string().optional().or(z.literal("")),
});

export async function createLead(input: z.infer<typeof leadSchema>) {
  const res = await requirePermissionAction("leads.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const lead = await prisma.lead.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      company: data.company || null,
      source: data.source || null,
      branchId: data.branchId || null,
      note: data.note || null,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "LEAD_CREATE",
    entity: "Lead",
    entityId: lead.id,
    after: { name: lead.name },
  });
  return { success: true as const, data: { id: lead.id } };
}

export async function updateLeadStatus(leadId: string, status: string) {
  const res = await requirePermissionAction("leads.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const allowed = ["NEW", "CONTACTED", "QUALIFIED", "LOST"];
  if (!allowed.includes(status)) return { success: false as const, error: "Invalid status" };

  const lead = await prisma.lead.findFirst({
    where: { id: leadId, organizationId: res.ctx.organizationId },
  });
  if (!lead) return { success: false as const, error: "Lead not found" };

  await prisma.lead.update({ where: { id: leadId }, data: { status: status as LeadStatus } });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "LEAD_STATUS_UPDATE",
    entity: "Lead",
    entityId: leadId,
    before: { status: lead.status },
    after: { status },
  });
  return { success: true as const };
}

const opportunitySchema = z.object({
  name: z.string().trim().min(1).max(200),
  customerId: z.string().optional().or(z.literal("")),
  leadId: z.string().optional().or(z.literal("")),
  amount: z.coerce.number().min(0).default(0),
  stage: z.string().default("NEW"),
  probability: z.coerce.number().min(0).max(100).default(0),
  expectedCloseDate: z.string().optional().or(z.literal("")),
  assignedToId: z.string().optional().or(z.literal("")),
});

export async function createOpportunity(input: z.infer<typeof opportunitySchema>) {
  const res = await requirePermissionAction("opportunities.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const parsed = opportunitySchema.safeParse(input);
  if (!parsed.success) return { success: false as const, error: "Invalid input" };

  const data = parsed.data;
  const opp = await prisma.opportunity.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: data.name,
      customerId: data.customerId || null,
      leadId: data.leadId || null,
      amount: data.amount,
      stage: data.stage as OpportunityStage,
      probability: data.probability,
      expectedCloseDate: data.expectedCloseDate ? new Date(data.expectedCloseDate) : null,
      assignedToId: data.assignedToId || null,
    },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "OPPORTUNITY_CREATE",
    entity: "Opportunity",
    entityId: opp.id,
    after: { name: opp.name },
  });
  return { success: true as const, data: { id: opp.id } };
}

export async function updateOpportunityStage(opportunityId: string, stage: string) {
  const res = await requirePermissionAction("opportunities.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const allowed = ["NEW", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];
  if (!allowed.includes(stage)) return { success: false as const, error: "Invalid stage" };

  const opp = await prisma.opportunity.findFirst({
    where: { id: opportunityId, organizationId: res.ctx.organizationId },
  });
  if (!opp) return { success: false as const, error: "Opportunity not found" };

  const probability: Record<string, number> = {
    NEW: 10,
    QUALIFIED: 25,
    PROPOSAL: 50,
    NEGOTIATION: 75,
    WON: 100,
    LOST: 0,
  };

  await prisma.opportunity.update({
    where: { id: opportunityId },
    data: { stage: stage as OpportunityStage, probability: probability[stage] ?? opp.probability },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "OPPORTUNITY_STAGE_UPDATE",
    entity: "Opportunity",
    entityId: opportunityId,
    before: { stage: opp.stage },
    after: { stage },
  });
  return { success: true as const };
}

export async function convertLeadToCustomer(leadId: string) {
  const res = await requirePermissionAction("leads.manage");
  if (!res.success) return { success: false as const, error: res.error };

  const lead = await prisma.lead.findFirst({
    where: { id: leadId, organizationId: res.ctx.organizationId },
  });
  if (!lead) return { success: false as const, error: "Lead not found" };

  const customer = await prisma.customer.create({
    data: {
      organizationId: res.ctx.organizationId,
      name: lead.company || lead.name,
      email: lead.email,
      phone: lead.phone,
      branchId: lead.branchId,
    },
  });

  await prisma.lead.update({
    where: { id: leadId },
    data: { status: "QUALIFIED", customerId: customer.id },
  });

  await logAudit({
    organizationId: res.ctx.organizationId,
    userId: res.session.user.id,
    action: "LEAD_CONVERT",
    entity: "Lead",
    entityId: leadId,
    after: { customerId: customer.id },
  });
  return { success: true as const, data: { customerId: customer.id } };
}