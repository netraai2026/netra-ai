export type AccountStatus = "invited" | "active" | "suspended" | "offboarded";
export type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "approve"
  | "export"
  | "manage"
  | "configure";

export type PortalModule =
  | "dashboard"
  | "my_netra"
  | "employees"
  | "departments"
  | "roles"
  | "projects"
  | "tasks"
  | "submissions"
  | "progress"
  | "github"
  | "finance"
  | "research"
  | "ai"
  | "quests"
  | "connect"
  | "meetings"
  | "calendar"
  | "academy"
  | "knowledge"
  | "spotlight"
  | "approvals"
  | "assets"
  | "okrs"
  | "analytics"
  | "intelligence"
  | "audit"
  | "security"
  | "studio";

export interface PermissionEntry {
  module: PortalModule;
  action: PermissionAction;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string;
  headProfileId: string | null;
  budgetLimit: number;
  status: "active" | "archived";
  createdAt: string;
}

export interface Designation {
  id: string;
  title: string;
  category: "Executive" | "Technology" | "Research" | "Business" | "General" | "Custom";
  level: number;
  description: string;
  isCustom: boolean;
}

export interface Team {
  id: string;
  name: string;
  departmentId: string;
  leadProfileId: string | null;
  description: string;
  status: "active" | "archived";
}

export interface Role {
  id: string;
  slug: string;
  name: string;
  description: string;
  isSystem: boolean;
  isSuperAdmin: boolean;
  permissions: PermissionEntry[];
}

export interface EmployeeProfile {
  id: string;
  employeeCode: string;
  email: string;
  fullName: string;
  headline?: string;
  avatarUrl?: string;
  departmentId: string | null;
  teamId: string | null;
  designationId: string | null;
  reportingManagerId: string | null;
  joiningDate: string;
  skills: string[];
  tags: string[];
  bio: string;
  workLocation: string;
  employmentType: "full_time" | "part_time" | "contractor" | "intern";
  accountStatus: AccountStatus;
  isAdminAccount: boolean;
  mfaEnabled: boolean;
  mfaSecret?: string;
  passwordHash: string;
  roleIds: string[];
  lastLoginAt?: string;
  lastSeenAt?: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  employeeCode: string;
  email: string;
  fullName: string;
  headline?: string;
  avatarUrl?: string;
  departmentId: string | null;
  departmentName?: string;
  teamId: string | null;
  designationId: string | null;
  designationTitle?: string;
  reportingManagerId: string | null;
  joiningDate: string;
  skills: string[];
  tags: string[];
  bio: string;
  workLocation: string;
  employmentType: "full_time" | "part_time" | "contractor" | "intern";
  accountStatus: AccountStatus;
  isAdminAccount: boolean;
  mfaEnabled: boolean;
  roleIds: string[];
  roleNames: string[];
  isSuperAdmin: boolean;
  permissions: PermissionEntry[];
  lastLoginAt?: string;
  lastSeenAt?: string;
}

export interface Invitation {
  id: string;
  email: string;
  fullName: string;
  departmentId: string | null;
  designationId: string | null;
  roleId: string | null;
  tokenHash: string;
  invitedBy: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresAt: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: string;
  module: string;
  resourceType?: string;
  resourceId?: string;
  severity: "info" | "warning" | "critical";
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  status: "pending" | "in_progress" | "completed" | "delayed";
}

export interface ProjectAttachment {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  description: string;
  departmentId: string | null;
  managerId: string | null;
  memberIds: string[];
  status: "planning" | "active" | "on_hold" | "completed" | "archived";
  priority: "low" | "medium" | "high" | "critical";
  progressPct: number;
  allocatedBudget: number;
  startDate: string;
  targetDate: string;
  blockers: string;
  milestones: ProjectMilestone[];
  attachments: ProjectAttachment[];
  createdAt: string;
}

export type TaskStatus =
  | "backlog"
  | "todo"
  | "in_progress"
  | "under_review"
  | "blocked"
  | "completed";

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  taskKey: string;
  projectId: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: "low" | "medium" | "high" | "critical";
  dueDate: string;
  assigneeIds: string[];
  reviewerId: string | null;
  dependsOnTaskIds: string[];
  subtasks: TaskSubtask[];
  comments: TaskComment[];
  attachments: ProjectAttachment[];
  statusHistory: { status: TaskStatus; changedBy: string; changedAt: string }[];
  estimatedHours: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type SubmissionType =
  | "daily_report"
  | "research_finding"
  | "development_progress"
  | "documentation"
  | "presentation"
  | "testing_result"
  | "meeting_summary"
  | "project_update";

export type SubmissionReviewStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "revision_required"
  | "rejected";

export interface WorkSubmission {
  id: string;
  title: string;
  description: string;
  submissionType: SubmissionType;
  employeeId: string;
  projectId: string | null;
  departmentId: string | null;
  submissionDate: string;
  dayNumber?: number;
  extractedText?: string;
  keyFacts?: string[];
  attachments: ProjectAttachment[];
  githubReference?: string;
  reviewStatus: SubmissionReviewStatus;
  reviewerId?: string | null;
  reviewerComments?: string;
  reviewedAt?: string;
  history: { status: SubmissionReviewStatus; actorId: string; comment?: string; at: string }[];
  createdAt: string;
}

export interface DailyReport {
  id: string;
  employeeId: string;
  reportDate: string;
  dayNumber?: number;
  accomplishments: string;
  plannedNext: string;
  blockers: string;
  confidence: number;
  attachmentName?: string;
  extractedText?: string;
  keyFacts?: string[];
  githubReference?: string;
  createdAt: string;
}

export type ExpenseCategory =
  | "Travel"
  | "Research"
  | "Hardware"
  | "Software"
  | "Cloud services"
  | "Internet"
  | "Marketing"
  | "Events"
  | "Accommodation"
  | "Other";

export interface FundEntry {
  id: string;
  sourceName: string;
  sourceType: "seed_capital" | "revenue" | "grant" | "credit_facility" | "investor" | "other";
  title: string;
  amount: number;
  currency: string;
  receivedDate: string;
  referenceNumber: string;
  recordedBy: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  title: string;
  fiscalYear: string;
  scopeType: "company" | "department" | "project";
  departmentId: string | null;
  projectId: string | null;
  estimatedAmount: number;
  approvedAmount: number;
  status: "draft" | "pending_approval" | "approved" | "locked";
  approvedBy?: string | null;
  createdAt: string;
}

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  expenseDate: string;
  description: string;
  departmentId: string | null;
  projectId: string | null;
  submittedBy: string;
  paymentMethod: string;
  receiptName?: string;
  isEstimate: boolean;
  approvalStatus: "pending" | "approved" | "rejected" | "paid";
  approvedBy?: string | null;
  createdAt: string;
}

export interface Reimbursement {
  id: string;
  expenseId?: string | null;
  title: string;
  employeeId: string;
  departmentId: string | null;
  amount: number;
  stage: "submitted" | "manager_review" | "finance_review" | "approved" | "rejected" | "paid";
  managerReviewedBy?: string | null;
  financeReviewedBy?: string | null;
  rejectionReason?: string;
  paymentId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: "draft" | "sent" | "partially_paid" | "paid" | "overdue" | "void";
  notes: string;
  createdBy: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  direction: "inbound" | "outbound";
  referenceType: "invoice" | "reimbursement" | "expense" | "subscription" | "other";
  referenceId: string;
  amount: number;
  paymentMethod: string;
  transactionReference: string;
  verifiedBy: string;
  paidAt: string;
}

export interface ApprovalRequest {
  id: string;
  module: string;
  entityType: string;
  entityId: string;
  title: string;
  description: string;
  requesterId: string;
  currentStep: number;
  totalSteps: number;
  requiredRoleSlug: string;
  status: "pending" | "in_review" | "approved" | "revision_required" | "rejected";
  history: { step: number; actorId: string; action: string; comment?: string; at: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface ResearchProject {
  id: string;
  code: string;
  title: string;
  researchType: "cybersecurity" | "ai_ml" | "market" | "competitor" | "technical";
  objective: string;
  leadId: string | null;
  departmentId: string | null;
  status: "proposed" | "active" | "peer_review" | "completed" | "archived";
  progressPct: number;
  findings: { id: string; title: string; summary: string; impact: string; authorId: string; createdAt: string; fileName?: string; fileUrl?: string; commitSha?: string }[];
  sources: { id: string; title: string; url: string; citation: string }[];
  interviews: { id: string; subjectLabel: string; type: "interview" | "survey" | "field_study"; conductedAt: string; notes: string }[];
  reports: { id: string; title: string; bodyMarkdown: string; status: "draft" | "submitted" | "approved" | "published"; updatedAt: string }[];
  createdAt: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category:
    | "technical_learning"
    | "cybersecurity_research"
    | "coding"
    | "documentation"
    | "problem_solving"
    | "teamwork"
    | "creative_thinking"
    | "product_innovation"
    | "knowledge_sharing";
  cadence: "daily" | "weekly" | "monthly";
  points: number;
  isActive: boolean;
  submissions: {
    id: string;
    employeeId: string;
    submissionText: string;
    status: "pending" | "verified" | "rejected";
    submittedAt: string;
  }[];
}

export interface Badge {
  id: string;
  slug: string;
  name: string;
  description: string;
  tier: "silver" | "titanium" | "obsidian" | "crimson";
}

export interface EmployeeRecognition {
  id: string;
  category:
    | "employee_of_the_week"
    | "best_research"
    | "best_technical"
    | "best_teamwork"
    | "innovation_highlight"
    | "project_milestone";
  nomineeId: string;
  title: string;
  narrative: string;
  nominatedBy: string;
  approvalStatus: "pending" | "approved" | "rejected";
  approvedBy?: string | null;
  publishedAt?: string | null;
  createdAt: string;
}

export interface ConnectChannel {
  id: string;
  channelType: "dm" | "group" | "department" | "project" | "company";
  name: string;
  departmentId?: string | null;
  projectId?: string | null;
  memberIds: string[];
  createdAt: string;
}

export interface ConnectMessage {
  id: string;
  channelId: string;
  senderId: string;
  parentMessageId?: string | null;
  body: string;
  attachmentName?: string | null;
  attachmentDataUrl?: string | null;
  reactions: Record<string, string[]>;
  isPinned: boolean;
  readBy?: string[];
  createdAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  agenda: string;
  meetingLink: string;
  departmentId: string | null;
  projectId: string | null;
  organizerId: string;
  participantIds: string[];
  attendanceIds: string[];
  startsAt: string;
  endsAt: string;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  notesMarkdown: string;
  followUpTaskIds: string[];
}

export interface Course {
  id: string;
  code: string;
  title: string;
  description: string;
  track: string;
  departmentTrack?: string;
  youtubeUrl?: string;
  resourceLinks?: { label: string; url: string }[];
  difficulty: "foundational" | "intermediate" | "advanced";
  estimatedMinutes: number;
  lessons: { id: string; title: string; content: string; durationMinutes: number }[];
  quiz: { question: string; options: string[]; answerIndex: number }[];
  enrolments: {
    employeeId: string;
    completedLessonIds: string[];
    quizScore?: number;
    completedAt?: string;
    certificateCode?: string;
  }[];
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  category: string;
  tags: string[];
  contentMarkdown: string;
  version: number;
  departmentId: string | null;
  authorId: string;
  isPublished: boolean;
  updatedAt: string;
}

export interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: "laptop" | "computer" | "networking" | "research_equipment" | "software_licence" | "cloud_subscription" | "other";
  assignedTo: string | null;
  departmentId: string | null;
  purchaseDate: string;
  cost: number;
  warrantyExpires: string;
  status: "active" | "in_maintenance" | "retired" | "available";
}

export interface Subscription {
  id: string;
  provider: string;
  subscriptionType: string;
  renewalDate: string;
  monthlyCost: number;
  departmentId: string | null;
  status: "active" | "paused" | "cancelled" | "renewal_due";
}

export interface OKR {
  id: string;
  scope: "company" | "department" | "project" | "individual";
  title: string;
  quarter: string;
  ownerId: string;
  departmentId: string | null;
  progressPct: number;
  status: "on_track" | "at_risk" | "behind" | "completed";
  keyResults: { id: string; title: string; currentValue: number; targetValue: number; unit: string }[];
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  category: string;
  title: string;
  body: string;
  actionUrl: string;
  dedupeKey: string;
  isRead: boolean;
  createdAt: string;
}

export interface GitHubRepository {
  id: string;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
  projectId: string | null;
  lastCommitSha: string;
  lastSyncedAt: string;
  syncStatus: "synced" | "pending" | "error";
  branches: { name: string; sha: string; protected: boolean }[];
  pullRequests: {
    number: number;
    title: string;
    state: "open" | "closed" | "merged";
    headBranch: string;
    baseBranch: string;
    author: string;
    url: string;
  }[];
  issues: { number: number; title: string; state: "open" | "closed"; labels: string[] }[];
}

export interface GitHubSyncLog {
  id: string;
  repository: string;
  eventType: string;
  status: "success" | "failed" | "ignored";
  details: string;
  createdAt: string;
}

export interface AIConversation {
  id: string;
  userId: string;
  title: string;
  messages: {
    id: string;
    role: "user" | "assistant";
    content: string;
    citations?: string[];
    pendingAction?: {
      id: string;
      toolName: string;
      summary: string;
      payload: Record<string, unknown>;
      status: "pending" | "confirmed" | "cancelled";
    };
    createdAt: string;
  }[];
  updatedAt: string;
}

export interface CustomFieldDef {
  id: string;
  entityType: "employee" | "task" | "project" | "research_report" | "expense";
  fieldKey: string;
  label: string;
  fieldType: "text" | "number" | "date" | "dropdown" | "checkbox" | "attachment";
  options: string[];
  isRequired: boolean;
}

export interface PortalBlock {
  id: string;
  type: "section" | "metric_card" | "table" | "chart" | "text_block" | "widget" | "panel";
  title: string;
  subtitle?: string;
  span: "1" | "2" | "3";
  visible: boolean;
  config: Record<string, string>;
}

export interface PortalConfig {
  companyName: string;
  tagline: string;
  themeAccent: string;
  typographyScale: "compact" | "balanced" | "editorial";
  glassmorphismIntensity: "subtle" | "standard" | "high";
  enabledModules: Record<string, boolean>;
  navigationOrder: { key: string; label: string; route: string; group: string; visible: boolean }[];
  dashboardDraftBlocks: PortalBlock[];
  dashboardPublishedBlocks: PortalBlock[];
  aiSettings: {
    provider: "openai" | "gemini" | "anthropic" | "auto";
    model: string;
    dailyTokenLimitPerUser: number;
    requireConfirmationForActions: boolean;
  };
  securitySettings: {
    requireMfaForAdmins: boolean;
    sessionTtlHours: number;
    passwordMinLength: number;
  };
}

export interface ConfigVersion {
  id: string;
  versionNumber: number;
  summary: string;
  authorEmail: string;
  configSnapshot: PortalConfig;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorId: string;
  postType: "update" | "meeting_video" | "interview_video" | "milestone" | "article";
  title?: string;
  body: string;
  videoUrl?: string;
  imageUrl?: string;
  tags: string[];
  likes: string[];
  celebrates: string[];
  comments: { id: string; authorId: string; body: string; createdAt: string }[];
  createdAt: string;
}

export interface CorporateReportSection {
  id: string;
  heading: string;
  content: string;
}

export interface CorporateReportSourceRef {
  label: string;
  type: "submission" | "daily_report" | "github" | "research";
  detail: string;
  url?: string;
}

export interface CorporateReport {
  id: string;
  title: string;
  prompt: string;
  reportingPeriod: string;
  dayFrom?: number | null;
  dayTo?: number | null;
  detailLevel: "executive" | "technical";
  status: "draft" | "approved";
  version: number;
  parentReportId?: string;
  generatedBy: string;
  generatedByName: string;
  sections: CorporateReportSection[];
  sourceSubmissionIds: string[];
  sourceDailyReportIds: string[];
  sourceRefs: CorporateReportSourceRef[];
  githubSummary?: {
    repoFullName: string | null;
    commitsCount: number;
    prsCount: number;
    note: string;
  };
  followUps: {
    id: string;
    question: string;
    answer: string;
    sources: string[];
    createdAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface NetraDatabase {
  meta: {
    bootstrapConsumed: boolean;
    schemaVersion: number;
    seededAt: string;
  };
  departments: Department[];
  designations: Designation[];
  teams: Team[];
  roles: Role[];
  employees: EmployeeProfile[];
  invitations: Invitation[];
  auditLogs: AuditLog[];
  projects: Project[];
  tasks: Task[];
  submissions: WorkSubmission[];
  dailyReports: DailyReport[];
  funds: FundEntry[];
  budgets: Budget[];
  expenses: Expense[];
  reimbursements: Reimbursement[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  approvals: ApprovalRequest[];
  researchProjects: ResearchProject[];
  challenges: Challenge[];
  badges: Badge[];
  employeeBadges: { employeeId: string; badgeId: string; awardedAt: string }[];
  recognitions: EmployeeRecognition[];
  socialPosts?: SocialPost[];
  corporateReports?: CorporateReport[];
  channels: ConnectChannel[];
  messages: ConnectMessage[];
  meetings: Meeting[];
  courses: Course[];
  knowledgeDocs: KnowledgeDocument[];
  assets: Asset[];
  subscriptions: Subscription[];
  okrs: OKR[];
  notifications: NotificationItem[];
  githubRepos: GitHubRepository[];
  githubSyncLogs: GitHubSyncLog[];
  githubWebhookEvents: string[];
  aiConversations: AIConversation[];
  customFields: CustomFieldDef[];
  portalConfig: PortalConfig;
  configVersions: ConfigVersion[];
}
