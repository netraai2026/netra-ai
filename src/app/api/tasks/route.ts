import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requirePermission, requireUser } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

const createTaskSchema = z.object({
  projectId: z.string().nullable().optional(),
  title: z.string().min(2),
  description: z.string().optional(),
  status: z
    .enum(["backlog", "todo", "in_progress", "under_review", "blocked", "completed"])
    .optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  dueDate: z.string().optional(),
  assigneeIds: z.array(z.string()).optional(),
  reviewerId: z.string().nullable().optional(),
  dependsOnTaskIds: z.array(z.string()).optional(),
  estimatedHours: z.number().nonnegative().optional(),
});

const patchTaskSchema = z.object({
  id: z.string().min(1),
  status: z
    .enum(["backlog", "todo", "in_progress", "under_review", "blocked", "completed"])
    .optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  assigneeIds: z.array(z.string()).optional(),
  addComment: z.string().min(1).optional(),
  addSubtask: z.string().min(1).optional(),
  toggleSubtaskId: z.string().optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const db = readDb();
  return NextResponse.json({ tasks: db.tasks });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("tasks", "create");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task payload." }, { status: 400 });
  }

  const task = await mutateDb((db) => {
    const now = new Date().toISOString();
    const num = 101 + db.tasks.length;
    const status = parsed.data.status ?? "todo";
    const t = {
      id: `task-${crypto.randomUUID().slice(0, 8)}`,
      taskKey: `NTR-${num}`,
      projectId: parsed.data.projectId ?? null,
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || "",
      status,
      priority: parsed.data.priority ?? "medium",
      dueDate: parsed.data.dueDate || new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10),
      assigneeIds: parsed.data.assigneeIds?.length ? parsed.data.assigneeIds : [auth.user.id],
      reviewerId: parsed.data.reviewerId ?? null,
      dependsOnTaskIds: parsed.data.dependsOnTaskIds ?? [],
      subtasks: [],
      comments: [],
      attachments: [],
      statusHistory: [{ status, changedBy: auth.user.id, changedAt: now }],
      estimatedHours: parsed.data.estimatedHours ?? 4,
      createdBy: auth.user.id,
      createdAt: now,
      updatedAt: now,
    };
    db.tasks.unshift(t);

    for (const assigneeId of t.assigneeIds) {
      if (assigneeId !== auth.user.id) {
        db.notifications.unshift({
          id: `not-${crypto.randomUUID().slice(0, 8)}`,
          recipientId: assigneeId,
          category: "task",
          title: `New task assigned: ${t.taskKey}`,
          body: t.title,
          actionUrl: "/tasks",
          dedupeKey: `task-assign-${t.id}-${assigneeId}`,
          isRead: false,
          createdAt: now,
        });
      }
    }

    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "TASK_CREATED",
      module: "tasks",
      resourceId: t.id,
      severity: "info",
      metadata: { taskKey: t.taskKey },
    });
    return t;
  });

  return NextResponse.json({ task }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("tasks", "edit");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = patchTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task update." }, { status: 400 });
  }

  const task = await mutateDb((db) => {
    const t = db.tasks.find((x) => x.id === parsed.data.id);
    if (!t) return null;
    const now = new Date().toISOString();

    if (parsed.data.status && parsed.data.status !== t.status) {
      t.status = parsed.data.status;
      t.statusHistory.push({
        status: parsed.data.status,
        changedBy: auth.user.id,
        changedAt: now,
      });
    }
    if (parsed.data.priority) t.priority = parsed.data.priority;
    if (parsed.data.assigneeIds) t.assigneeIds = parsed.data.assigneeIds;
    if (parsed.data.addComment) {
      t.comments.push({
        id: `cmt-${crypto.randomUUID().slice(0, 6)}`,
        authorId: auth.user.id,
        authorName: auth.user.fullName,
        body: parsed.data.addComment.trim(),
        createdAt: now,
      });
    }
    if (parsed.data.addSubtask) {
      t.subtasks.push({
        id: `sub-${crypto.randomUUID().slice(0, 6)}`,
        title: parsed.data.addSubtask.trim(),
        completed: false,
      });
    }
    if (parsed.data.toggleSubtaskId) {
      const sub = t.subtasks.find((s) => s.id === parsed.data.toggleSubtaskId);
      if (sub) sub.completed = !sub.completed;
    }
    t.updatedAt = now;
    return t;
  });

  if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  return NextResponse.json({ task });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("tasks", "delete");
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Task id required." }, { status: 400 });

  const removed = await mutateDb((db) => {
    const exists = db.tasks.some((t) => t.id === id);
    if (!exists) return false;
    db.tasks = db.tasks.filter((t) => t.id !== id);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "TASK_DELETED",
      module: "tasks",
      resourceId: id,
      severity: "info",
      metadata: {},
    });
    return true;
  });

  if (!removed) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
