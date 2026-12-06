"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ApprovalRequest,
  Asset,
  AuditLog,
  Badge,
  Budget,
  Challenge,
  ConfigVersion,
  ConnectChannel,
  ConnectMessage,
  Course,
  CustomFieldDef,
  DailyReport,
  Department,
  Designation,
  EmployeeRecognition,
  Expense,
  FundEntry,
  GitHubRepository,
  GitHubSyncLog,
  Invoice,
  KnowledgeDocument,
  Meeting,
  NotificationItem,
  OKR,
  PaymentRecord,
  PortalConfig,
  Project,
  PublicUser,
  Reimbursement,
  ResearchProject,
  Role,
  SocialPost,
  Subscription,
  Task,
  Team,
  WorkSubmission,
} from "@/lib/types";

export interface WorkspaceSnapshot {
  user: PublicUser;
  departments: Department[];
  designations: Designation[];
  teams: Team[];
  roles: Role[];
  employees: PublicUser[];
  projects: Project[];
  tasks: Task[];
  submissions: WorkSubmission[];
  dailyReports: DailyReport[];
  finance: {
    funds: FundEntry[];
    budgets: Budget[];
    expenses: Expense[];
    reimbursements: Reimbursement[];
    invoices: Invoice[];
    payments: PaymentRecord[];
    canApproveFinance: boolean;
  };
  approvals: ApprovalRequest[];
  researchProjects: ResearchProject[];
  challenges: Challenge[];
  badges: Badge[];
  employeeBadges: { employeeId: string; badgeId: string; awardedAt: string }[];
  recognitions: EmployeeRecognition[];
  socialPosts: SocialPost[];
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
  auditLogs: AuditLog[];
  customFields: CustomFieldDef[];
  portalConfig: PortalConfig;
  configVersions: ConfigVersion[];
}

export function useWorkspace() {
  const [data, setData] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace", { cache: "no-store" });
      if (res.status === 401 && typeof window !== "undefined") {
        window.location.href = "/login";
        return;
      }
      if (!res.ok) {
        setError("Failed to load workspace data.");
        return;
      }
      const json = (await res.json()) as WorkspaceSnapshot;
      setData(json);
      setError(null);
    } catch {
      setError("Network error loading workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/workspace", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401 && typeof window !== "undefined") {
          window.location.href = "/login";
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((json: WorkspaceSnapshot | null) => {
        if (!active) return;
        if (json) {
          setData(json);
          setError(null);
        } else {
          setError("Failed to load workspace data.");
        }
      })
      .catch(() => {
        if (active) setError("Network error loading workspace.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { data, loading, error, reload };
}
