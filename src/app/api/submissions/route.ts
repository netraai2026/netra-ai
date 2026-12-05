import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requirePermission, requireUser, userHasPermission } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

const submissionSchema = z.object({
  kind: z.literal("submission").optional(),
  title: z.string().min(2),
  description: z.string().min(4),
  submissionType: z.enum([
    "daily_report",
    "research_finding",
    "development_progress",
    "documentation",
    "presentation",
    "testing_result",
    "meeting_summary",
    "project_update",
  ]),
  projectId: z.string().nullable().optional(),
  departmentId: z.string().nullable().optional(),
  githubReference: z.string().optional(),
  attachmentNames: z.array(z.string()).optional(),
});

const dailyReportSchema = z.object({
  kind: z.literal("daily_report"),
  accomplishments: z.string().min(3),
  plannedNext: z.string().optional(),
  blockers: z.string().optional(),
  confidence: z.number().min(1).max(5).optional(),
});

const reviewSchema = z.object({
  id: z.string().min(1),
  reviewStatus: z.enum(["under_review", "approved", "revision_required", "rejected"]),
  reviewerComments: z.string().optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const db = readDb();
  const canSeeAll = userHasPermission(auth.user, "submissions", "approve");
  return NextResponse.json({
    submissions: canSeeAll
      ? db.submissions
      : db.submissions.filter((s) => s.employeeId === auth.user.id),
    dailyReports: canSeeAll
      ? db.dailyReports
      : db.dailyReports.filter((d) => d.employeeId === auth.user.id),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("submissions", "create");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  if ((body as { kind?: string }).kind === "daily_report") {
    const parsed = dailyReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid daily report payload." }, { status: 400 });
    }
    const report = await mutateDb((db) => {
      const now = new Date().toISOString();
      const dr = {
        id: `dr-${crypto.randomUUID().slice(0, 8)}`,
        employeeId: auth.user.id,
        reportDate: now.slice(0, 10),
        accomplishments: parsed.data.accomplishments.trim(),
        plannedNext: parsed.data.plannedNext?.trim() || "",
        blockers: parsed.data.blockers?.trim() || "None",
        confidence: parsed.data.confidence ?? 4,
        createdAt: now,
      };
      db.dailyReports.unshift(dr);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "DAILY_REPORT_SUBMITTED",
        module: "progress",
        resourceId: dr.id,
        severity: "info",
        metadata: { date: dr.reportDate },
      });
      return dr;
    });
    return NextResponse.json({ dailyReport: report }, { status: 201 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid work submission payload." }, { status: 400 });
  }

  const submission = await mutateDb((db) => {
    const now = new Date().toISOString();
    const sub = {
      id: `subm-${crypto.randomUUID().slice(0, 8)}`,
      title: parsed.data.title.trim(),
      description: parsed.data.description.trim(),
      submissionType: parsed.data.submissionType,
      employeeId: auth.user.id,
      projectId: parsed.data.projectId ?? null,
      departmentId: parsed.data.departmentId ?? auth.user.departmentId,
      submissionDate: now.slice(0, 10),
      attachments: (parsed.data.attachmentNames || []).map((name) => ({
        id: `att-${crypto.randomUUID().slice(0, 6)}`,
        fileName: name,
        fileSize: 0,
        mimeType: "application/octet-stream",
        uploadedBy: auth.user.id,
        uploadedAt: now,
      })),
      githubReference: parsed.data.githubReference?.trim() || undefined,
      reviewStatus: "submitted" as const,
      history: [{ status: "submitted" as const, actorId: auth.user.id, at: now }],
      createdAt: now,
    };
    db.submissions.unshift(sub);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "WORK_SUBMISSION_CREATED",
      module: "submissions",
      resourceId: sub.id,
      severity: "info",
      metadata: { type: sub.submissionType, title: sub.title },
    });
    return sub;
  });

  return NextResponse.json({ submission }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("submissions", "approve");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission review payload." }, { status: 400 });
  }

  const submission = await mutateDb((db) => {
    const sub = db.submissions.find((s) => s.id === parsed.data.id);
    if (!sub) return null;
    const now = new Date().toISOString();
    sub.reviewStatus = parsed.data.reviewStatus;
    sub.reviewerId = auth.user.id;
    sub.reviewerComments = parsed.data.reviewerComments?.trim();
    sub.reviewedAt = now;
    sub.history.push({
      status: parsed.data.reviewStatus,
      actorId: auth.user.id,
      comment: sub.reviewerComments,
      at: now,
    });
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      recipientId: sub.employeeId,
      category: "submission",
      title: `Submission ${parsed.data.reviewStatus.replace("_", " ")}`,
      body: `${sub.title}${sub.reviewerComments ? ` — ${sub.reviewerComments}` : ""}`,
      actionUrl: "/submissions",
      dedupeKey: `sub-rev-${sub.id}-${parsed.data.reviewStatus}-${now}`,
      isRead: false,
      createdAt: now,
    });
    return sub;
  });

  if (!submission) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  return NextResponse.json({ submission });
}
