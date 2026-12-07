import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requirePermission, requireUser, userHasPermission } from "@/lib/server/auth";
import { extractKeyFacts, extractTextFromBase64File, inferDayNumber } from "@/lib/server/doc-intelligence";
import { commitFileToConnectedGitHub } from "@/lib/server/github-sync";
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
  dayNumber: z.number().int().min(1).max(999).optional(),
  githubReference: z.string().optional(),
  attachmentNames: z.array(z.string()).optional(),
  uploadedFile: z
    .object({
      fileName: z.string().min(1),
      base64Content: z.string().min(1),
      mimeType: z.string().optional(),
      fileSize: z.number().optional(),
    })
    .optional(),
});

const dailyReportSchema = z.object({
  kind: z.literal("daily_report"),
  dayNumber: z.number().int().min(1).max(999).optional(),
  accomplishments: z.string().min(3),
  plannedNext: z.string().optional(),
  blockers: z.string().optional(),
  confidence: z.number().min(1).max(5).optional(),
  uploadedFile: z
    .object({
      fileName: z.string().min(1),
      base64Content: z.string().min(1),
      mimeType: z.string().optional(),
      fileSize: z.number().optional(),
    })
    .optional(),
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
    const today = new Date().toISOString().slice(0, 10);
    let githubSync: Awaited<ReturnType<typeof commitFileToConnectedGitHub>> | null = null;
    if (parsed.data.uploadedFile) {
      githubSync = await commitFileToConnectedGitHub({
        fileName: parsed.data.uploadedFile.fileName,
        base64Content: parsed.data.uploadedFile.base64Content,
        folder: "daily-reports",
        commitMessage: `chore(daily-report): ${today} by ${auth.user.fullName} (${parsed.data.uploadedFile.fileName})`,
        authorName: auth.user.fullName,
      });
    } else {
      const md = [
        `# Daily Progress Report — ${today}`,
        ``,
        `**Member:** ${auth.user.fullName} (${auth.user.email})`,
        `**Confidence:** ${parsed.data.confidence ?? 4}/5`,
        ``,
        `## Accomplishments`,
        parsed.data.accomplishments.trim(),
        ``,
        `## Planned Next`,
        parsed.data.plannedNext?.trim() || "—",
        ``,
        `## Blockers`,
        parsed.data.blockers?.trim() || "None",
      ].join("\n");
      const safeUser = (auth.user.employeeCode || auth.user.fullName).replace(/[^a-zA-Z0-9._-]/g, "-");
      githubSync = await commitFileToConnectedGitHub({
        fileName: `${safeUser}-daily-report.md`,
        base64Content: Buffer.from(md, "utf8").toString("base64"),
        folder: "daily-reports",
        commitMessage: `chore(daily-report): ${today} by ${auth.user.fullName}`,
        authorName: auth.user.fullName,
      });
    }

    const extractedDocText = parsed.data.uploadedFile
      ? extractTextFromBase64File(
          parsed.data.uploadedFile.fileName,
          parsed.data.uploadedFile.base64Content
        )
      : "";
    const combinedText = [
      parsed.data.accomplishments.trim(),
      parsed.data.plannedNext?.trim() || "",
      extractedDocText,
    ]
      .filter(Boolean)
      .join("\n\n");
    const keyFacts = extractKeyFacts(combinedText, parsed.data.accomplishments.trim());

    const report = await mutateDb((db) => {
      const now = new Date().toISOString();
      const dayNumber =
        parsed.data.dayNumber ??
        inferDayNumber(parsed.data.accomplishments, db.dailyReports.length);
      const dr = {
        id: `dr-${crypto.randomUUID().slice(0, 8)}`,
        employeeId: auth.user.id,
        reportDate: now.slice(0, 10),
        dayNumber,
        accomplishments: parsed.data.accomplishments.trim(),
        plannedNext: parsed.data.plannedNext?.trim() || "",
        blockers: parsed.data.blockers?.trim() || "None",
        confidence: parsed.data.confidence ?? 4,
        attachmentName: parsed.data.uploadedFile?.fileName,
        extractedText: extractedDocText || undefined,
        keyFacts,
        githubReference: githubSync?.fileUrl,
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
        metadata: { date: dr.reportDate, githubCommitted: Boolean(githubSync?.committed) },
      });
      return dr;
    });
    return NextResponse.json({ dailyReport: report, githubSync }, { status: 201 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid work submission payload." }, { status: 400 });
  }

  let githubSync: Awaited<ReturnType<typeof commitFileToConnectedGitHub>> | null = null;
  if (parsed.data.uploadedFile) {
    githubSync = await commitFileToConnectedGitHub({
      fileName: parsed.data.uploadedFile.fileName,
      base64Content: parsed.data.uploadedFile.base64Content,
      folder: "submissions",
      commitMessage: `feat(submissions): ${parsed.data.title.trim()} (${parsed.data.uploadedFile.fileName})`,
      authorName: auth.user.fullName,
    });
  } else {
    const md = [
      `# ${parsed.data.title.trim()}`,
      ``,
      `**Type:** ${parsed.data.submissionType}`,
      `**Author:** ${auth.user.fullName} (${auth.user.email})`,
      `**Date:** ${new Date().toISOString().slice(0, 10)}`,
      ``,
      `## Description`,
      parsed.data.description.trim(),
    ].join("\n");
    const slug = parsed.data.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "submission";
    githubSync = await commitFileToConnectedGitHub({
      fileName: `${slug}.md`,
      base64Content: Buffer.from(md, "utf8").toString("base64"),
      folder: "submissions",
      commitMessage: `feat(submissions): ${parsed.data.title.trim()}`,
      authorName: auth.user.fullName,
    });
  }

  const extractedDocText = parsed.data.uploadedFile
    ? extractTextFromBase64File(
        parsed.data.uploadedFile.fileName,
        parsed.data.uploadedFile.base64Content
      )
    : "";
  const combinedSubText = [parsed.data.title.trim(), parsed.data.description.trim(), extractedDocText]
    .filter(Boolean)
    .join("\n\n");
  const subKeyFacts = extractKeyFacts(combinedSubText, parsed.data.title.trim());

  const submission = await mutateDb((db) => {
    const now = new Date().toISOString();
    const dayNumber =
      parsed.data.dayNumber ??
      inferDayNumber(`${parsed.data.title} ${parsed.data.description}`, db.submissions.length);
    const extraAttachment = parsed.data.uploadedFile
      ? [
          {
            id: `att-${crypto.randomUUID().slice(0, 6)}`,
            fileName: parsed.data.uploadedFile.fileName,
            fileSize: parsed.data.uploadedFile.fileSize ?? 0,
            mimeType: parsed.data.uploadedFile.mimeType || "application/octet-stream",
            uploadedBy: auth.user.id,
            uploadedAt: now,
          },
        ]
      : [];
    const sub = {
      id: `subm-${crypto.randomUUID().slice(0, 8)}`,
      title: parsed.data.title.trim(),
      description: parsed.data.description.trim(),
      submissionType: parsed.data.submissionType,
      employeeId: auth.user.id,
      projectId: parsed.data.projectId ?? null,
      departmentId: parsed.data.departmentId ?? auth.user.departmentId,
      submissionDate: now.slice(0, 10),
      dayNumber,
      extractedText: extractedDocText || undefined,
      keyFacts: subKeyFacts,
      attachments: [
        ...extraAttachment,
        ...(parsed.data.attachmentNames || []).map((name) => ({
          id: `att-${crypto.randomUUID().slice(0, 6)}`,
          fileName: name,
          fileSize: 0,
          mimeType: "application/octet-stream",
          uploadedBy: auth.user.id,
          uploadedAt: now,
        })),
      ],
      githubReference: githubSync?.fileUrl || parsed.data.githubReference?.trim() || undefined,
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
      metadata: {
        type: sub.submissionType,
        title: sub.title,
        githubCommitted: Boolean(githubSync?.committed),
      },
    });
    return sub;
  });

  return NextResponse.json({ submission, githubSync }, { status: 201 });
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

export async function DELETE(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Submission id is required." }, { status: 400 });
  }

  const canApproveAll =
    auth.user.isSuperAdmin || userHasPermission(auth.user, "submissions", "approve");

  const res = await mutateDb((db) => {
    const idx = db.submissions.findIndex((s) => s.id === id);
    if (idx === -1) {
      return { ok: false as const, status: 404, error: "Submission not found." };
    }
    const target = db.submissions[idx];
    if (target.employeeId !== auth.user.id && !canApproveAll) {
      return { ok: false as const, status: 403, error: "Forbidden: cannot delete another member's submission." };
    }
    db.submissions.splice(idx, 1);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "WORK_SUBMISSION_DELETED",
      module: "submissions",
      resourceId: target.id,
      severity: "warning",
      metadata: { title: target.title },
    });
    return { ok: true as const, id: target.id };
  });

  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
  return NextResponse.json({ ok: true, id: res.id });
}
