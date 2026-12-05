-- NETRA-AI Enterprise Operating System
-- Migration 0004: Row Level Security (RLS), Helper Authorization Functions & Private Storage Buckets

-- Helper function: checks whether the authenticated user holds a specific module+action permission
CREATE OR REPLACE FUNCTION public.has_permission(p_module TEXT, p_action TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    LEFT JOIN public.role_permissions rp ON rp.role_id = r.id
    LEFT JOIN public.permissions p ON p.id = rp.permission_id
    WHERE ur.profile_id = auth.uid()
      AND (
        r.is_super_admin = TRUE
        OR (p.module = p_module AND p.action = p_action)
      )
  );
$$;

-- Helper function: checks Super Admin status
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.profile_id = auth.uid()
      AND r.is_super_admin = TRUE
  );
$$;

-- Enable RLS across all sensitive tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_lifecycle_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reimbursements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tool_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.okrs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dashboard_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuration_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;

-- Profiles & Employees
CREATE POLICY profiles_read ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.has_permission('employees', 'view'));
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.has_permission('employees', 'edit'));

CREATE POLICY employee_records_read ON public.employee_records
  FOR SELECT USING (profile_id = auth.uid() OR public.has_permission('employees', 'view'));
CREATE POLICY employee_records_write ON public.employee_records
  FOR ALL USING (public.has_permission('employees', 'manage'));

-- RBAC & Audit (strict admin / super-admin control)
CREATE POLICY roles_read ON public.roles
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY roles_manage ON public.roles
  FOR ALL USING (public.is_super_admin() OR public.has_permission('roles', 'configure'));

CREATE POLICY audit_logs_read ON public.audit_logs
  FOR SELECT USING (public.has_permission('audit', 'view') OR public.is_super_admin());
CREATE POLICY audit_logs_insert ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Projects & Tasks (member or module permission)
CREATE POLICY projects_read ON public.projects
  FOR SELECT USING (
    public.has_permission('projects', 'view')
    OR EXISTS (SELECT 1 FROM public.project_members pm WHERE pm.project_id = projects.id AND pm.profile_id = auth.uid())
  );
CREATE POLICY projects_write ON public.projects
  FOR ALL USING (public.has_permission('projects', 'edit') OR manager_id = auth.uid());

CREATE POLICY tasks_read ON public.tasks
  FOR SELECT USING (
    public.has_permission('tasks', 'view')
    OR created_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.task_assignees ta WHERE ta.task_id = tasks.id AND ta.profile_id = auth.uid())
  );
CREATE POLICY tasks_write ON public.tasks
  FOR ALL USING (
    public.has_permission('tasks', 'edit')
    OR created_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.task_assignees ta WHERE ta.task_id = tasks.id AND ta.profile_id = auth.uid())
  );

-- Submissions & Daily Reports
CREATE POLICY submissions_read ON public.work_submissions
  FOR SELECT USING (employee_id = auth.uid() OR public.has_permission('submissions', 'view'));
CREATE POLICY submissions_insert ON public.work_submissions
  FOR INSERT WITH CHECK (employee_id = auth.uid());
CREATE POLICY submissions_review ON public.work_submissions
  FOR UPDATE USING (employee_id = auth.uid() OR public.has_permission('submissions', 'approve'));

-- Finance (Own expenses/reimbursements OR finance permission)
CREATE POLICY expenses_read ON public.expenses
  FOR SELECT USING (submitted_by = auth.uid() OR public.has_permission('finance', 'view'));
CREATE POLICY expenses_insert ON public.expenses
  FOR INSERT WITH CHECK (submitted_by = auth.uid());
CREATE POLICY expenses_approve ON public.expenses
  FOR UPDATE USING (public.has_permission('finance', 'approve'));

CREATE POLICY reimbursements_read ON public.reimbursements
  FOR SELECT USING (employee_id = auth.uid() OR public.has_permission('finance', 'view'));
CREATE POLICY reimbursements_write ON public.reimbursements
  FOR ALL USING (employee_id = auth.uid() OR public.has_permission('finance', 'approve'));

CREATE POLICY budgets_read ON public.budgets
  FOR SELECT USING (public.has_permission('finance', 'view'));
CREATE POLICY budgets_manage ON public.budgets
  FOR ALL USING (public.has_permission('finance', 'manage'));

CREATE POLICY invoices_read ON public.invoices
  FOR SELECT USING (public.has_permission('finance', 'view'));
CREATE POLICY invoices_manage ON public.invoices
  FOR ALL USING (public.has_permission('finance', 'manage'));

CREATE POLICY payments_manage ON public.payments
  FOR ALL USING (public.has_permission('finance', 'approve'));

-- AI Copilot (Strict user isolation)
CREATE POLICY ai_conversations_own ON public.ai_conversations
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY ai_messages_own ON public.ai_messages
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = ai_messages.conversation_id AND c.user_id = auth.uid())
  );

-- Connect Channels & Messages (Channel membership required)
CREATE POLICY conversations_member_read ON public.conversations
  FOR SELECT USING (
    channel_type = 'company'
    OR EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = conversations.id AND cm.profile_id = auth.uid())
  );
CREATE POLICY messages_member_rw ON public.messages
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = messages.conversation_id AND cm.profile_id = auth.uid())
  );

-- Notifications
CREATE POLICY notifications_own ON public.notifications
  FOR ALL USING (recipient_id = auth.uid());

-- Admin Studio Configuration
CREATE POLICY studio_read ON public.portal_settings
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY studio_write ON public.portal_settings
  FOR ALL USING (public.is_super_admin() OR public.has_permission('studio', 'configure'));

-- Storage Buckets (Private by default)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('employee-documents', 'employee-documents', FALSE, 26214400, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'text/plain']),
  ('project-files', 'project-files', FALSE, 52428800, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'text/markdown', 'application/zip']),
  ('research-reports', 'research-reports', FALSE, 52428800, ARRAY['application/pdf', 'text/markdown', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('expense-receipts', 'expense-receipts', FALSE, 15728640, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
  ('invoices', 'invoices', FALSE, 15728640, ARRAY['application/pdf']),
  ('meeting-attachments', 'meeting-attachments', FALSE, 26214400, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'text/plain']),
  ('work-submissions', 'work-submissions', FALSE, 52428800, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'text/markdown', 'application/zip']),
  ('knowledge-documents', 'knowledge-documents', FALSE, 52428800, ARRAY['application/pdf', 'text/markdown', 'text/plain']),
  ('profile-photographs', 'profile-photographs', FALSE, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
