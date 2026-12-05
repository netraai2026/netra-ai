import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requirePermission, requireUser } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

const createProjectSchema = z.object({
  code: z.string().min(2).max(16),
  name: z.string().min(2),
  description: z.string().optional(),
  departmentId: z.string().nullable().optional(),
  managerId: z.string().nullable().optional(),
  memberIds: z.array(z.string()).optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  allocatedBudget: z.number().nonnegative().optional(),
  startDate: z.string().optional(),
  targetDate: z.string().optional(),
});

const patchProjectSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["planning", "active", "on_hold", "completed", "archived"]).optional(),
  progressPct: z.number().min(0).max(100).optional(),
  blockers: z.string().optional(),
  memberIds: z.array(z.string()).optional(),
  addMilestone: z
    .object({
      title: z.string().min(2),
      dueDate: z.string(),
    })
    .optional(),
  toggleMilestoneId: z.string().optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const db = readDb();
  return NextResponse.json({ projects: db.projects });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("projects", "create");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid project payload." }, { status: 400 });
  }

  const project = await mutateDb((db) => {
    const now = new Date().toISOString();
    const proj = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      code: parsed.data.code.toUpperCase(),
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || "",
      departmentId: parsed.data.departmentId ?? null,
      managerId: parsed.data.managerId ?? auth.user.id,
      memberIds: parsed.data.memberIds?.length
        ? parsed.data.memberIds
        : [auth.user.id],
      status: "active" as const,
      priority: parsed.data.priority ?? "medium",
      progressPct: 0,
      allocatedBudget: parsed.data.allocatedBudget ?? 0,
      startDate: parsed.data.startDate || now.slice(0, 10),
      targetDate: parsed.data.targetDate || now.slice(0, 10),
      blockers: "",
      milestones: [],
      attachments: [],
      createdAt: now,
    };
    db.projects.unshift(proj);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "PROJECT_CREATED",
      module: "projects",
      resourceId: proj.id,
      severity: "info",
      metadata: { code: proj.code, name: proj.name },
    });
    return proj;
  });

  return NextResponse.json({ project }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("projects", "edit");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = patchProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid project update payload." }, { status: 400 });
  }

  const project = await mutateDb((db) => {
    const proj = db.projects.find((p) => p.id === parsed.data.id);
    if (!proj) return null;
    if (parsed.data.status) proj.status = parsed.data.status;
    if (parsed.data.progressPct !== undefined) proj.progressPct = parsed.data.progressPct;
    if (parsed.data.blockers !== undefined) proj.blockers = parsed.data.blockers;
    if (parsed.data.memberIds) proj.memberIds = parsed.data.memberIds;
    if (parsed.data.addMilestone) {
      proj.milestones.push({
        id: `ms-${crypto.randomUUID().slice(0, 6)}`,
        title: parsed.data.addMilestone.title,
        dueDate: parsed.data.addMilestone.dueDate,
        status: "pending",
      });
    }
    if (parsed.data.toggleMilestoneId) {
      const ms = proj.milestones.find((m) => m.id === parsed.data.toggleMilestoneId);
      if (ms) {
        ms.status = ms.status === "completed" ? "in_progress" : "completed";
      }
    }
    return proj;
  });

  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ project });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("projects", "delete");
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Project id required." }, { status: 400 });

  const removed = await mutateDb((db) => {
    const exists = db.projects.some((p) => p.id === id);
    if (!exists) return false;
    db.projects = db.projects.filter((p) => p.id !== id);
    db.tasks = db.tasks.filter((t) => t.projectId !== id);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "PROJECT_DELETED",
      module: "projects",
      resourceId: id,
      severity: "warning",
      metadata: {},
    });
    return true;
  });

  if (!removed) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
