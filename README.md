# NETRA-AI — Enterprise Operating System

**NETRA-AI** is a full-stack enterprise operating platform combining cybersecurity telemetry, operations, project & task execution, finance governance, research, internal communication, learning, GitHub engineering, an RBAC-scoped AI copilot, and the **Super Admin Studio** control plane.

---

## Visual Identity & Architecture
- **Official Palette**: Deep Black (`#090909`), Graphite (`#171717`), Titanium Silver (`#BFC2C7`), White (`#FFFFFF`), Muted Grey (`#929292`), Crimson (`#D7193F`).
- **Typography**: `Space Grotesk` (display/headings), `Inter` (UI/body), `JetBrains Mono` (logs, metrics, code), `Sora` (editorial).
- **Preserved Brand & Security Labs**:
  - Original orbital `NETRA-AI` logo (`public/netra-logo.png`, `src/components/brand/netra-logo.tsx`)
  - Security Intelligence Topology (`@xyflow/react`) & 2:00 Remotion Product Walkthrough (`/intelligence`)

---

## Core Modules & Route Map

### Authentication
- `/login` — Employee login (email/password, TOTP MFA challenge, password recovery link)
- `/admin/login` — Separate administrative login & **single-use Super Admin bootstrap provisioning**
- `/invite/[token]` — Employee invitation activation
- `/reset-password` — Password recovery workflow

### Employee Workspace
- `/my-netra` — Personalized employee home (tasks, deadlines, projects, quick daily log, AI briefing, quests, badges)
- `/dashboard` — Company Command Centre (real database metrics, budget vs actual expenditure chart, telemetry radar)
- `/intelligence` — Preserved Network Security Topology, Audit Findings & 2:00 Remotion Product Walkthrough
- `/projects` & `/tasks` — Projects, milestones, Kanban (drag-and-drop), List & Calendar views, subtasks, comments
- `/submissions` & `/progress` — Traceable work submissions, reviewer workflow, daily progress check-ins
- `/finance` — Funds, budgets, expenses, **Research Trip Cost Calculator**, multi-stage reimbursements, invoices (PDF print), verified payment ledger
- `/research` — Defensive research projects, findings, sources, interviews, reports
- `/github` — GitHub App connection status, repo sync, HMAC-SHA256 webhook receiver (`/api/github/webhook`)
- `/ai` — NETRA Intelligence Copilot (permission-scoped RAG, untrusted document isolation, confirmation gates)
- `/connect`, `/meetings`, `/calendar` — Channels/DMs, reactions, meeting notes & attendance, unified calendar
- `/academy` & `/knowledge` — Courses, quizzes, certificates, SOPs & searchable knowledge documents
- `/quests`, `/spotlight`, `/assets`, `/okrs`, `/directory`, `/notifications`, `/profile`, `/settings`

### Administration & Super Admin Studio
- `/admin`, `/admin/employees`, `/admin/departments`, `/admin/roles`, `/admin/approvals`, `/admin/finance`, `/admin/analytics`, `/admin/security`, `/admin/audit`, `/admin/integrations`
- `/admin/studio` — 28-category Super Admin control plane, visual theme customiser, drag-and-drop dashboard page builder (draft/publish/rollback), 8×28 Role Permission Matrix, and Custom Fields builder.

---

## Local Setup & Installation

```bash
cd netra-ai
npm install
cp .env.example .env.local
```

### 1. Provisioning the First Super Admin
There is **no hardcoded shared administrator password**.
1. Set `NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET` in `.env.local` (e.g. a random 32-character secret).
2. Start the app (`npm run dev`) and visit `http://localhost:3001/admin/login`.
3. Provision the first Super Admin account. Once created, the bootstrap secret is **permanently invalidated**.

### 2. Running Locally
```bash
npm run dev       # Starts Next.js on http://localhost:3001
npm run typecheck # TypeScript check
npm run lint      # ESLint check
npm test          # Vitest unit & security test suite
npm run build     # Production Next.js build
```

---

## Supabase Setup & Database Migrations

1. Create a Supabase project and configure `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
2. Apply the version-controlled SQL migrations in `supabase/migrations/` in order:
   1. `0001_identity_and_access.sql` — Departments, designations, teams, profiles, employee records, RBAC roles/permissions, audit logs
   2. `0002_work_github_finance.sql` — Projects, tasks, submissions, GitHub tables, funds, budgets, expenses, reimbursements, invoices, payments
   3. `0003_ai_collab_admin.sql` — AI RAG/conversations, Quests, Spotlight, Connect, Meetings, Academy, Research, Approvals, Assets, OKRs, Admin Studio
   4. `0004_rls_and_storage.sql` — Row Level Security (`has_permission()`, `is_super_admin()`), policies on all sensitive tables, and 9 private Storage buckets.

When Supabase env vars are omitted, `netra-ai` operates using its transactional server-side relational store (`.netra-data/store.json`) with full password hashing (`scrypt`), signed HTTP-only sessions, TOTP MFA, and server-side RBAC enforcement.

---

## External Integrations Configuration

- **GitHub App**: Set `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, and `GITHUB_WEBHOOK_SECRET`. Configure GitHub webhooks to point to `/api/github/webhook` (HMAC-SHA256 verified and deduplicated via `x-github-delivery`).
- **AI Provider**: Set `OPENAI_API_KEY`, `GEMINI_API_KEY`, or `ANTHROPIC_API_KEY`. Without a key, NETRA Intelligence operates in transparent RBAC-scoped retrieval mode and clearly states provider configuration status.
- **Email Provider**: Set `RESEND_API_KEY` and `NETRA_EMAIL_FROM` for invitation and recovery emails.
- **Voice Studio (Preserved)**: Set `ELEVENLABS_API_KEY` for `/api/elevenlabs`.

---

## Deployment Checklist
1. Set strong `NETRA_SESSION_SECRET` and production Supabase/GitHub/AI environment variables.
2. Run `npm run typecheck && npm run lint && npm test && npm run build`.
3. Provision the initial Super Admin via `NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET` and remove/rotate the bootstrap env variable afterward.
4. Enable MFA on all Super Admin and Finance Controller accounts via `/settings`.
