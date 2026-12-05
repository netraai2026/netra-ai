import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requirePermission, requireUser } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

const createApprovalSchema = z.object({
  module: z.string().min(2),
  entityType: z.string().min(2),
  title: z.string().min(3),
  description: z.string().optional(),
  requiredRoleSlug: z.string().optional(),
});

const decideApprovalSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["approved", "rejected", "revision_required"]),
  comment: z.string().optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const db = readDb();
  return NextResponse.json({ approvals: db.approvals });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = createApprovalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval request." }, { status: 400 });
  }

  const request = await mutateDb((db) => {
    const now = new Date().toISOString();
    const reqObj = {
      id: `apr-${crypto.randomUUID().slice(0, 8)}`,
      module: parsed.data.module,
      entityType: parsed.data.entityType,
      entityId: `ent-${crypto.randomUUID().slice(0, 8)}`,
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || "",
      requesterId: auth.user.id,
      currentStep: 1,
      totalSteps: 1,
      requiredRoleSlug: parsed.data.requiredRoleSlug || "admin",
      status: "pending" as const,
      history: [{ step: 1, actorId: auth.user.id, action: "submitted", at: now }],
      createdAt: now,
      updatedAt: now,
    };
    db.approvals.unshift(reqObj);
    return reqObj;
  });

  return NextResponse.json({ approval: request }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("approvals", "approve");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = decideApprovalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval decision." }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const item = db.approvals.find((a) => a.id === parsed.data.id);
    if (!item) return null;
    const now = new Date().toISOString();
    item.status = parsed.data.action;
    item.updatedAt = now;
    item.history.push({
      step: item.currentStep,
      actorId: auth.user.id,
      action: parsed.data.action,
      comment: parsed.data.comment?.trim(),
      at: now,
    });
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      recipientId: item.requesterId,
      category: "approval",
      title: `Request ${parsed.data.action.replace("_", " ")}`,
      body: item.title,
      actionUrl: "/admin/approvals",
      dedupeKey: `apr-dec-${item.id}-${parsed.data.action}-${now}`,
      isRead: false,
      createdAt: now,
    });
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: `APPROVAL_${parsed.data.action.toUpperCase()}`,
      module: "approvals",
      resourceId: item.id,
      severity: "info",
      metadata: { title: item.title },
    });
    return item;
  });

  if (!updated) return NextResponse.json({ error: "Approval request not found." }, { status: 404 });
  return NextResponse.json({ approval: updated });
}
