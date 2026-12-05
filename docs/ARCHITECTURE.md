# NETRA-AI Architecture & Security Documentation

## 1. Separation of Organisational Designation vs Technical Permissions
- Organisational titles (`CEO`, `CTO`, `Finance Manager`, `Intern`, etc.) live in `designations` and `employee_records.designation_id`.
- Technical authorisation lives exclusively in `roles`, `permissions`, `role_permissions`, and `user_roles`.
- Every API route enforces `requireUser()` and `requirePermission(module, action)` on the server (`src/lib/server/auth.ts`), mirrored by PostgreSQL RLS `public.has_permission(module, action)` (`supabase/migrations/0004_rls_and_storage.sql`).
- Removing the final active Super Admin role or offboarding/suspending the final active Super Admin is blocked at the API/service layer (`src/app/api/roles/route.ts`, `src/app/api/employees/route.ts`).

## 2. Financial Integrity Rules
- Estimates (including Research Trip Cost Calculator outputs) are stored with `isEstimate: true` and displayed with explicit `ESTIMATE` badges until Finance approval.
- Invoices and reimbursements cannot transition to `paid` without a verified `PaymentRecord` containing `paymentMethod`, `transactionReference`, and `verifiedBy`.

## 3. AI Safety & Untrusted Content Isolation
- NETRA Intelligence (`src/app/api/ai/route.ts`) filters all retrieved context (`projects`, `tasks`, `finance`, `knowledgeDocs`) through `userHasPermission()` before constructing prompts.
- Uploaded files are wrapped in explicit `<UNTRUSTED_UPLOADED_DOCUMENT>` boundaries with system-level instructions prohibiting document-driven security overrides.
- Mutating tool proposals (e.g. drafting tasks) require explicit human confirmation (`confirmActionId`) before persisting.

## 4. Super Admin Studio Versioning
- Draft edits in `/admin/studio` mutate `portalConfig` drafts without interrupting active layouts until `Publish` creates an immutable snapshot in `configVersions`.
- Rollback restores any historical `ConfigVersion` snapshot and appends a critical audit log entry.
