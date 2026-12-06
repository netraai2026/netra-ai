import { NextResponse } from "next/server";
import { requireUser, toPublicUser, userHasPermission } from "@/lib/server/auth";
import { readDb } from "@/lib/server/store";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const db = readDb();
  const u = auth.user;

  const canViewFinance = userHasPermission(u, "finance", "view");
  const canApproveFinance = userHasPermission(u, "finance", "approve");
  const canViewAudit = userHasPermission(u, "audit", "view");
  const canViewAllSubmissions = userHasPermission(u, "submissions", "approve") || userHasPermission(u, "employees", "manage");

  const publicEmployees = db.employees.map((e) => toPublicUser(db, e));

  const visibleExpenses = canApproveFinance
    ? db.expenses
    : db.expenses.filter((e) => e.submittedBy === u.id || canViewFinance);

  const visibleReimbursements = canApproveFinance
    ? db.reimbursements
    : db.reimbursements.filter((r) => r.employeeId === u.id);

  const visibleSubmissions = canViewAllSubmissions
    ? db.submissions
    : db.submissions.filter((s) => s.employeeId === u.id);

  const visibleChannels = db.channels.filter(
    (c) => c.channelType === "company" || c.memberIds.includes(u.id)
  );
  const visibleChannelIds = new Set(visibleChannels.map((c) => c.id));

  return NextResponse.json({
    user: u,
    departments: db.departments,
    designations: db.designations,
    teams: db.teams,
    roles: db.roles,
    employees: publicEmployees,
    projects: db.projects,
    tasks: db.tasks,
    submissions: visibleSubmissions,
    dailyReports: db.dailyReports.filter((d) => canViewAllSubmissions || d.employeeId === u.id),
    finance: {
      funds: canApproveFinance || canViewFinance ? db.funds : [],
      budgets: canViewFinance || userHasPermission(u, "dashboard", "view") ? db.budgets : [],
      expenses: visibleExpenses,
      reimbursements: visibleReimbursements,
      invoices: canApproveFinance ? db.invoices : [],
      payments: canApproveFinance ? db.payments : [],
      canApproveFinance,
    },
    approvals: db.approvals.filter(
      (a) =>
        a.requesterId === u.id ||
        userHasPermission(u, "approvals", "approve") ||
        u.isSuperAdmin
    ),
    researchProjects: db.researchProjects,
    challenges: db.challenges,
    badges: db.badges,
    employeeBadges: db.employeeBadges,
    recognitions: db.recognitions,
    socialPosts: db.socialPosts || [],
    channels: visibleChannels,
    messages: db.messages.filter((m) => visibleChannelIds.has(m.channelId)),
    meetings: db.meetings,
    courses: db.courses,
    knowledgeDocs: db.knowledgeDocs,
    assets: db.assets,
    subscriptions: db.subscriptions,
    okrs: db.okrs,
    notifications: db.notifications.filter((n) => n.recipientId === u.id),
    githubRepos: db.githubRepos,
    githubSyncLogs: db.githubSyncLogs,
    auditLogs: canViewAudit ? db.auditLogs.slice(0, 120) : [],
    customFields: db.customFields,
    portalConfig: db.portalConfig,
    configVersions: u.isSuperAdmin || userHasPermission(u, "studio", "view") ? db.configVersions : [],
  });
}
