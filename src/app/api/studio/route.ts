import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requirePermission } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

const updateConfigSchema = z.object({
  action: z.enum(["save_draft", "publish", "rollback", "add_custom_field", "clear_demo_data"]),
  summary: z.string().optional(),
  portalConfig: z.any().optional(),
  rollbackVersionId: z.string().optional(),
  customField: z
    .object({
      entityType: z.enum(["employee", "task", "project", "research_report", "expense"]),
      fieldKey: z.string().min(2).regex(/^[a-z0-9_]+$/),
      label: z.string().min(2),
      fieldType: z.enum(["text", "number", "date", "dropdown", "checkbox", "attachment"]),
      options: z.array(z.string()).optional(),
      isRequired: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const auth = await requirePermission("studio", "view");
  if (!auth.ok) return auth.response;

  const db = readDb();
  return NextResponse.json({
    portalConfig: db.portalConfig,
    configVersions: db.configVersions,
    customFields: db.customFields,
    auditLogs: db.auditLogs.slice(0, 100),
    systemHealth: {
      totalEmployees: db.employees.length,
      totalProjects: db.projects.length,
      totalTasks: db.tasks.length,
      totalAuditRecords: db.auditLogs.length,
      bootstrapConsumed: db.meta.bootstrapConsumed,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("studio", "configure");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = updateConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Studio configuration payload." }, { status: 400 });
  }

  const res = await mutateDb((db) => {
    const now = new Date().toISOString();

    if (parsed.data.action === "add_custom_field" && parsed.data.customField) {
      const cf = parsed.data.customField;
      const field = {
        id: `cf-${crypto.randomUUID().slice(0, 8)}`,
        entityType: cf.entityType,
        fieldKey: cf.fieldKey,
        label: cf.label,
        fieldType: cf.fieldType,
        options: cf.options ?? [],
        isRequired: Boolean(cf.isRequired),
      };
      db.customFields.push(field);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "STUDIO_CUSTOM_FIELD_ADDED",
        module: "studio",
        resourceId: field.id,
        severity: "info",
        metadata: { entityType: field.entityType, fieldKey: field.fieldKey },
      });
      return { ok: true as const, customFields: db.customFields };
    }

    if (parsed.data.action === "save_draft" && parsed.data.portalConfig) {
      db.portalConfig = {
        ...db.portalConfig,
        ...parsed.data.portalConfig,
      };
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "STUDIO_DRAFT_SAVED",
        module: "studio",
        severity: "info",
        metadata: { summary: parsed.data.summary || "Draft layout/config updated" },
      });
      return { ok: true as const, portalConfig: db.portalConfig, configVersions: db.configVersions };
    }

    if (parsed.data.action === "publish") {
      if (parsed.data.portalConfig) {
        db.portalConfig = {
          ...db.portalConfig,
          ...parsed.data.portalConfig,
        };
      }
      db.portalConfig.dashboardPublishedBlocks = JSON.parse(
        JSON.stringify(db.portalConfig.dashboardDraftBlocks)
      );
      const nextVersion = (db.configVersions[0]?.versionNumber ?? 0) + 1;
      const snapshot = JSON.parse(JSON.stringify(db.portalConfig));
      db.configVersions.unshift({
        id: `cfgv-${crypto.randomUUID().slice(0, 8)}`,
        versionNumber: nextVersion,
        summary: parsed.data.summary?.trim() || `Published v${nextVersion}`,
        authorEmail: auth.user.email,
        configSnapshot: snapshot,
        createdAt: now,
      });
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "STUDIO_CONFIG_PUBLISHED",
        module: "studio",
        severity: "critical",
        metadata: { versionNumber: nextVersion, summary: parsed.data.summary || "" },
      });
      return { ok: true as const, portalConfig: db.portalConfig, configVersions: db.configVersions };
    }

    if (parsed.data.action === "rollback" && parsed.data.rollbackVersionId) {
      const target = db.configVersions.find((v) => v.id === parsed.data.rollbackVersionId);
      if (!target) return { ok: false as const, error: "Version not found." };
      db.portalConfig = JSON.parse(JSON.stringify(target.configSnapshot));
      const nextVersion = (db.configVersions[0]?.versionNumber ?? 0) + 1;
      db.configVersions.unshift({
        id: `cfgv-${crypto.randomUUID().slice(0, 8)}`,
        versionNumber: nextVersion,
        summary: `Rollback to v${target.versionNumber} (${target.summary})`,
        authorEmail: auth.user.email,
        configSnapshot: JSON.parse(JSON.stringify(db.portalConfig)),
        createdAt: now,
      });
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "STUDIO_CONFIG_ROLLED_BACK",
        module: "studio",
        severity: "critical",
        metadata: { targetVersion: target.versionNumber },
      });
      return { ok: true as const, portalConfig: db.portalConfig, configVersions: db.configVersions };
    }

    if (parsed.data.action === "clear_demo_data") {
      const demoEmployeeIds = new Set(["emp-alex", "emp-priya", "emp-marcus", "emp-elena"]);
      db.employees = db.employees.filter((e) => !demoEmployeeIds.has(e.id));
      db.projects = db.projects.filter((p) => !["proj-atlas", "proj-sentinel"].includes(p.id));
      db.tasks = db.tasks.filter((t) => !["task-101", "task-102", "task-103"].includes(t.id));
      db.submissions = db.submissions.filter((s) => s.id !== "subm-1");
      db.dailyReports = db.dailyReports.filter((d) => d.id !== "dr-1");
      db.funds = db.funds.filter((f) => f.id !== "fund-1");
      db.budgets = db.budgets.filter((b) => !["bud-sec", "bud-res", "bud-eng"].includes(b.id));
      db.expenses = db.expenses.filter((e) => !["exp-1", "exp-2"].includes(e.id));
      db.reimbursements = db.reimbursements.filter((r) => r.id !== "reimb-1");
      db.invoices = db.invoices.filter((i) => i.id !== "inv-1");
      db.payments = db.payments.filter((p) => p.id !== "pay-1");
      db.approvals = db.approvals.filter((a) => a.id !== "apr-1");
      db.researchProjects = db.researchProjects.filter((rp) => rp.id !== "rproj-1");
      db.employeeBadges = db.employeeBadges.filter((eb) => !demoEmployeeIds.has(eb.employeeId));
      db.recognitions = db.recognitions.filter((r) => r.id !== "rec-1");
      db.messages = db.messages.filter((m) => !["msg-1", "msg-2"].includes(m.id));
      db.channels = db.channels
        .filter((c) => !["chn-sec", "chn-res", "chn-atlas"].includes(c.id))
        .map((c) => ({
          ...c,
          memberIds: db.employees.map((e) => e.id),
        }));
      db.meetings = db.meetings.filter((m) => m.id !== "mtg-1");
      db.assets = db.assets.filter((a) => !["ast-1", "ast-2"].includes(a.id));
      db.subscriptions = db.subscriptions.filter((s) => !["sub-1", "sub-2"].includes(s.id));
      db.okrs = db.okrs.filter((o) => o.id !== "okr-1");
      db.notifications = db.notifications.filter((n) => n.id !== "not-1");

      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "DEMO_DATA_CLEARED",
        module: "studio",
        severity: "critical",
        metadata: { remainingEmployees: db.employees.length },
      });
      return { ok: true as const, cleared: true };
    }

    return { ok: false as const, error: "Unsupported studio action." };
  });

  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 404 });
  return NextResponse.json(res);
}
