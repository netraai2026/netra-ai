import {
  Designation,
  NetraDatabase,
  PermissionAction,
  PermissionEntry,
  PortalConfig,
  PortalModule,
  Role,
} from "@/lib/types";

export const ALL_MODULES: PortalModule[] = [
  "dashboard",
  "my_netra",
  "employees",
  "departments",
  "roles",
  "projects",
  "tasks",
  "submissions",
  "progress",
  "github",
  "finance",
  "research",
  "ai",
  "quests",
  "connect",
  "meetings",
  "calendar",
  "academy",
  "knowledge",
  "spotlight",
  "approvals",
  "assets",
  "okrs",
  "analytics",
  "intelligence",
  "audit",
  "security",
  "studio",
];

export const ALL_ACTIONS: PermissionAction[] = [
  "view",
  "create",
  "edit",
  "delete",
  "approve",
  "export",
  "manage",
  "configure",
];

function permsFor(
  modules: PortalModule[],
  actions: PermissionAction[]
): PermissionEntry[] {
  const out: PermissionEntry[] = [];
  for (const m of modules) {
    for (const a of actions) {
      out.push({ module: m, action: a });
    }
  }
  return out;
}

export const INITIAL_DESIGNATIONS: Designation[] = [
  // Executive
  { id: "des-founder", title: "Founder", category: "Executive", level: 10, description: "Company founder", isCustom: false },
  { id: "des-cofounder", title: "Co-Founder", category: "Executive", level: 10, description: "Company co-founder", isCustom: false },
  { id: "des-ceo", title: "CEO", category: "Executive", level: 10, description: "Chief Executive Officer", isCustom: false },
  { id: "des-cto", title: "CTO", category: "Executive", level: 9, description: "Chief Technology Officer", isCustom: false },
  { id: "des-coo", title: "COO", category: "Executive", level: 9, description: "Chief Operating Officer", isCustom: false },
  { id: "des-cfo", title: "CFO", category: "Executive", level: 9, description: "Chief Financial Officer", isCustom: false },
  { id: "des-cmo", title: "CMO", category: "Executive", level: 9, description: "Chief Marketing Officer", isCustom: false },
  { id: "des-cpo", title: "CPO", category: "Executive", level: 9, description: "Chief Product Officer", isCustom: false },
  { id: "des-ciso", title: "CISO", category: "Executive", level: 9, description: "Chief Information Security Officer", isCustom: false },
  { id: "des-chro", title: "CHRO", category: "Executive", level: 9, description: "Chief Human Resources Officer", isCustom: false },
  // Technology
  { id: "des-vp-eng", title: "VP Engineering", category: "Technology", level: 8, description: "Engineering leadership", isCustom: false },
  { id: "des-eng-dir", title: "Engineering Director", category: "Technology", level: 7, description: "Engineering division director", isCustom: false },
  { id: "des-tech-lead", title: "Technical Lead", category: "Technology", level: 6, description: "Architecture & team technical lead", isCustom: false },
  { id: "des-swe", title: "Software Engineer", category: "Technology", level: 4, description: "Core software engineering", isCustom: false },
  { id: "des-fe", title: "Frontend Developer", category: "Technology", level: 4, description: "UI and web client engineering", isCustom: false },
  { id: "des-be", title: "Backend Developer", category: "Technology", level: 4, description: "Distributed services and APIs", isCustom: false },
  { id: "des-fs", title: "Full Stack Developer", category: "Technology", level: 4, description: "End-to-end application engineering", isCustom: false },
  { id: "des-aiml", title: "AI/ML Engineer", category: "Technology", level: 5, description: "Applied intelligence & model engineering", isCustom: false },
  { id: "des-cyber-tech", title: "Cybersecurity Engineer", category: "Technology", level: 5, description: "Defensive architecture & security engineering", isCustom: false },
  { id: "des-netsec", title: "Network Security Engineer", category: "Technology", level: 5, description: "Network posture and perimeter defense", isCustom: false },
  { id: "des-devops", title: "DevOps Engineer", category: "Technology", level: 5, description: "Cloud reliability and CI/CD pipelines", isCustom: false },
  { id: "des-qa", title: "QA Engineer", category: "Technology", level: 4, description: "Quality assurance & automated verification", isCustom: false },
  { id: "des-uiux", title: "UI/UX Designer", category: "Technology", level: 4, description: "Design systems and product experience", isCustom: false },
  // Research
  { id: "des-head-res", title: "Head of Research", category: "Research", level: 8, description: "Leads NETRA-AI research division", isCustom: false },
  { id: "des-res-dir", title: "Research Director", category: "Research", level: 7, description: "Directs research programmes", isCustom: false },
  { id: "des-res-lead", title: "Research Lead", category: "Research", level: 6, description: "Leads research initiatives", isCustom: false },
  { id: "des-res-analyst", title: "Research Analyst", category: "Research", level: 4, description: "Research & intelligence analysis", isCustom: false },
  { id: "des-cyber-res", title: "Cybersecurity Researcher", category: "Research", level: 5, description: "Authorised defensive cybersecurity research", isCustom: false },
  { id: "des-ai-res", title: "AI Researcher", category: "Research", level: 5, description: "Foundational AI security research", isCustom: false },
  { id: "des-mkt-res", title: "Market Research Analyst", category: "Research", level: 4, description: "Competitive & enterprise market research", isCustom: false },
  // Business
  { id: "des-bdm", title: "Business Development Manager", category: "Business", level: 5, description: "Enterprise growth & accounts", isCustom: false },
  { id: "des-mkt-lead", title: "Marketing Lead", category: "Business", level: 5, description: "Brand and demand strategy", isCustom: false },
  { id: "des-fin-mgr", title: "Finance Manager", category: "Business", level: 6, description: "Corporate finance & treasury", isCustom: false },
  { id: "des-ops-mgr", title: "Operations Manager", category: "Business", level: 6, description: "Internal operations & execution", isCustom: false },
  { id: "des-proj-mgr", title: "Project Manager", category: "Business", level: 5, description: "Cross-functional project delivery", isCustom: false },
  { id: "des-prod-mgr", title: "Product Manager", category: "Business", level: 5, description: "Product strategy & roadmap", isCustom: false },
  { id: "des-hr-mgr", title: "HR Manager", category: "Business", level: 5, description: "People & talent operations", isCustom: false },
  { id: "des-part-mgr", title: "Partnerships Manager", category: "Business", level: 5, description: "Strategic ecosystem alliances", isCustom: false },
  // General
  { id: "des-team-lead", title: "Team Lead", category: "General", level: 5, description: "Squad coordination lead", isCustom: false },
  { id: "des-proj-coord", title: "Project Coordinator", category: "General", level: 3, description: "Project tracking & scheduling", isCustom: false },
  { id: "des-assoc", title: "Associate", category: "General", level: 2, description: "General associate", isCustom: false },
  { id: "des-intern", title: "Intern", category: "General", level: 1, description: "General intern", isCustom: false },
  { id: "des-res-intern", title: "Research Intern", category: "General", level: 1, description: "Research track intern", isCustom: false },
  { id: "des-dev-intern", title: "Development Intern", category: "General", level: 1, description: "Engineering track intern", isCustom: false },
  { id: "des-biz-intern", title: "Business Intern", category: "General", level: 1, description: "Business operations intern", isCustom: false },
  { id: "des-employee", title: "Employee", category: "General", level: 2, description: "Standard employee", isCustom: false },
];

export const INITIAL_ROLES: Role[] = [
  {
    id: "role-super-admin",
    slug: "super_admin",
    name: "Super Administrator",
    description: "Unrestricted portal configuration, RBAC, and emergency governance access.",
    isSystem: true,
    isSuperAdmin: true,
    permissions: permsFor(ALL_MODULES, ALL_ACTIONS),
  },
  {
    id: "role-admin",
    slug: "admin",
    name: "Operations Administrator",
    description: "Manages employees, departments, approvals, and operational modules.",
    isSystem: true,
    isSuperAdmin: false,
    permissions: [
      ...permsFor(
        ["dashboard", "my_netra", "employees", "departments", "projects", "tasks", "submissions", "progress", "research", "approvals", "assets", "okrs", "analytics", "academy", "knowledge", "quests", "spotlight", "meetings", "calendar", "connect", "intelligence"],
        ["view", "create", "edit", "approve", "export", "manage"]
      ),
      { module: "audit", action: "view" },
      { module: "security", action: "view" },
    ],
  },
  {
    id: "role-finance",
    slug: "finance_controller",
    name: "Finance Controller",
    description: "Authorised to approve budgets, expenses, reimbursements, invoices, and verified payments.",
    isSystem: true,
    isSuperAdmin: false,
    permissions: [
      ...permsFor(["finance", "approvals", "analytics"], ["view", "create", "edit", "approve", "export", "manage"]),
      ...permsFor(["dashboard", "my_netra", "projects", "tasks", "connect", "meetings", "calendar", "ai", "knowledge"], ["view", "create"]),
    ],
  },
  {
    id: "role-manager",
    slug: "department_manager",
    name: "Department / Project Manager",
    description: "Leads projects, reviews submissions, approves team requests, and tracks OKRs.",
    isSystem: true,
    isSuperAdmin: false,
    permissions: [
      ...permsFor(["dashboard", "my_netra", "projects", "tasks", "submissions", "progress", "research", "meetings", "calendar", "okrs", "approvals"], ["view", "create", "edit", "approve", "export"]),
      ...permsFor(["employees", "departments", "github", "ai", "connect", "academy", "knowledge", "quests", "spotlight", "assets", "analytics", "intelligence"], ["view", "create"]),
      { module: "finance", action: "view" },
      { module: "finance", action: "create" },
    ],
  },
  {
    id: "role-employee",
    slug: "employee",
    name: "Employee",
    description: "Standard workspace access: My NETRA, assigned tasks/projects, daily reports, expenses, research, learning, and AI.",
    isSystem: true,
    isSuperAdmin: false,
    permissions: [
      ...permsFor(["my_netra", "tasks", "submissions", "progress", "connect", "meetings", "calendar", "academy", "knowledge", "quests", "spotlight", "ai", "research"], ["view", "create", "edit"]),
      ...permsFor(["dashboard", "projects", "employees", "departments", "github", "okrs", "intelligence"], ["view"]),
      { module: "finance", action: "view" },
      { module: "finance", action: "create" },
    ],
  },
];

export const DEFAULT_PORTAL_CONFIG: PortalConfig = {
  companyName: "NETRA-AI",
  tagline: "Unified Enterprise Security & Operations OS",
  themeAccent: "#D7193F",
  typographyScale: "balanced",
  glassmorphismIntensity: "standard",
  enabledModules: {
    my_netra: true,
    dashboard: true,
    projects: true,
    tasks: true,
    submissions: true,
    progress: true,
    github: true,
    finance: true,
    research: true,
    ai: true,
    quests: true,
    connect: true,
    meetings: true,
    calendar: true,
    academy: true,
    knowledge: true,
    spotlight: true,
    directory: true,
    intelligence: true,
    assets: true,
    okrs: true,
  },
  navigationOrder: [
    { key: "my_netra", label: "My NETRA", route: "/my-netra", group: "HOME", visible: true },
    { key: "dashboard", label: "Command Centre", route: "/dashboard", group: "HOME", visible: true },
    { key: "projects", label: "Projects", route: "/projects", group: "WORK", visible: true },
    { key: "tasks", label: "Tasks", route: "/tasks", group: "WORK", visible: true },
    { key: "progress", label: "Daily Progress", route: "/progress", group: "WORK", visible: true },
    { key: "submissions", label: "Submissions", route: "/submissions", group: "WORK", visible: true },
    { key: "finance", label: "Finance", route: "/finance", group: "PEOPLE & FINANCE", visible: true },
    { key: "directory", label: "Team Directory", route: "/directory", group: "PEOPLE & FINANCE", visible: true },
    { key: "connect", label: "Chat", route: "/connect", group: "COLLABORATION", visible: true },
    { key: "meetings", label: "Meetings", route: "/meetings", group: "COLLABORATION", visible: true },
    { key: "calendar", label: "Calendar", route: "/calendar", group: "COLLABORATION", visible: true },
    { key: "ai", label: "NETRA AI", route: "/ai", group: "COLLABORATION", visible: true },
  ],
  dashboardDraftBlocks: [
    { id: "blk-kpis", type: "metric_card", title: "Enterprise KPI Pulse", subtitle: "Live headcount, tasks, projects & spend", span: "3", visible: true, config: { source: "command_centre" } },
    { id: "blk-radar", type: "widget", title: "Operational Security Radar", subtitle: "Real incident & approval telemetry", span: "1", visible: true, config: { source: "security_radar" } },
    { id: "blk-finance", type: "chart", title: "Budget vs Actual Expenditure", subtitle: "Approved allocations vs verified spend", span: "2", visible: true, config: { source: "finance_chart" } },
    { id: "blk-approvals", type: "table", title: "Pending Approvals Queue", subtitle: "Expense, budget & access requests", span: "2", visible: true, config: { source: "approvals" } },
    { id: "blk-activity", type: "panel", title: "Company Activity Stream", subtitle: "Audit & submission events", span: "1", visible: true, config: { source: "audit_feed" } },
  ],
  dashboardPublishedBlocks: [
    { id: "blk-kpis", type: "metric_card", title: "Enterprise KPI Pulse", subtitle: "Live headcount, tasks, projects & spend", span: "3", visible: true, config: { source: "command_centre" } },
    { id: "blk-radar", type: "widget", title: "Operational Security Radar", subtitle: "Real incident & approval telemetry", span: "1", visible: true, config: { source: "security_radar" } },
    { id: "blk-finance", type: "chart", title: "Budget vs Actual Expenditure", subtitle: "Approved allocations vs verified spend", span: "2", visible: true, config: { source: "finance_chart" } },
    { id: "blk-approvals", type: "table", title: "Pending Approvals Queue", subtitle: "Expense, budget & access requests", span: "2", visible: true, config: { source: "approvals" } },
    { id: "blk-activity", type: "panel", title: "Company Activity Stream", subtitle: "Audit & submission events", span: "1", visible: true, config: { source: "audit_feed" } },
  ],
  aiSettings: {
    provider: "auto",
    model: "gpt-4o-mini",
    dailyTokenLimitPerUser: 100000,
    requireConfirmationForActions: true,
  },
  securitySettings: {
    requireMfaForAdmins: true,
    sessionTtlHours: 12,
    passwordMinLength: 10,
  },
};


export function createInitialSeedDatabase(): NetraDatabase {
  const now = new Date().toISOString();

  return {
    meta: {
      bootstrapConsumed: false,
      schemaVersion: 2,
      seededAt: now,
    },
    departments: [
      { id: "dept-eng", code: "ENG", name: "Engineering", description: "Software and product engineering", headProfileId: null, budgetLimit: 0, status: "active", createdAt: now },
      { id: "dept-sec", code: "SEC", name: "Cybersecurity", description: "Security operations and architecture", headProfileId: null, budgetLimit: 0, status: "active", createdAt: now },
      { id: "dept-res", code: "RES", name: "Research", description: "Applied AI and security research", headProfileId: null, budgetLimit: 0, status: "active", createdAt: now },
      { id: "dept-fin", code: "FIN", name: "Finance and Operations", description: "Finance, HR, and company operations", headProfileId: null, budgetLimit: 0, status: "active", createdAt: now },
    ],
    designations: INITIAL_DESIGNATIONS,
    teams: [],
    roles: INITIAL_ROLES,
    employees: [],
    invitations: [],
    auditLogs: [],
    projects: [],
    tasks: [],
    submissions: [],
    dailyReports: [],
    funds: [],
    budgets: [],
    expenses: [],
    reimbursements: [],
    invoices: [],
    payments: [],
    approvals: [],
    researchProjects: [],
    challenges: [],
    badges: [],
    employeeBadges: [],
    recognitions: [],
    channels: [
      { id: "chn-hq", channelType: "company", name: "general", memberIds: [], createdAt: now },
    ],
    messages: [],
    meetings: [],
    courses: [],
    knowledgeDocs: [],
    assets: [],
    subscriptions: [],
    okrs: [],
    notifications: [],
    githubRepos: [],
    githubSyncLogs: [],
    githubWebhookEvents: [],
    aiConversations: [],
    customFields: [],
    portalConfig: DEFAULT_PORTAL_CONFIG,
    configVersions: [
      {
        id: "cfgv-1",
        versionNumber: 1,
        summary: "Clean initial configuration",
        authorEmail: "system@netra-ai.io",
        configSnapshot: DEFAULT_PORTAL_CONFIG,
        createdAt: now,
      },
    ],
  };
}
