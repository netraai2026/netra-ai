import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  appendAuditLog,
  requirePermission,
  requireUser,
  userHasPermission,
} from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/store";

const createExpenseSchema = z.object({
  kind: z.literal("expense"),
  title: z.string().min(2),
  category: z.enum([
    "Travel",
    "Research",
    "Hardware",
    "Software",
    "Cloud services",
    "Internet",
    "Marketing",
    "Events",
    "Accommodation",
    "Other",
  ]),
  amount: z.number().positive(),
  expenseDate: z.string().optional(),
  description: z.string().optional(),
  departmentId: z.string().nullable().optional(),
  projectId: z.string().nullable().optional(),
  paymentMethod: z.string().optional(),
  receiptName: z.string().optional(),
  isEstimate: z.boolean().optional(),
  requestReimbursement: z.boolean().optional(),
});

const createFundSchema = z.object({
  kind: z.literal("fund"),
  sourceName: z.string().min(2),
  sourceType: z.enum(["seed_capital", "revenue", "grant", "credit_facility", "investor", "other"]),
  title: z.string().min(2),
  amount: z.number().positive(),
  referenceNumber: z.string().min(2),
});

const createBudgetSchema = z.object({
  kind: z.literal("budget"),
  title: z.string().min(2),
  fiscalYear: z.string().min(2),
  scopeType: z.enum(["company", "department", "project"]),
  departmentId: z.string().nullable().optional(),
  projectId: z.string().nullable().optional(),
  estimatedAmount: z.number().positive(),
});

const createInvoiceSchema = z.object({
  kind: z.literal("invoice"),
  clientName: z.string().min(2),
  clientEmail: z.string().email().optional().or(z.literal("")),
  clientAddress: z.string().optional(),
  dueDate: z.string(),
  taxRate: z.number().min(0).max(50),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        description: z.string().min(1),
        quantity: z.number().positive(),
        unitPrice: z.number().nonnegative(),
      })
    )
    .min(1),
});

const financeActionSchema = z.object({
  kind: z.enum([
    "approve_expense",
    "reject_expense",
    "approve_budget",
    "advance_reimbursement",
    "record_payment",
  ]),
  id: z.string().min(1),
  decision: z.enum(["approve", "reject"]).optional(),
  reason: z.string().optional(),
  paymentMethod: z.string().optional(),
  transactionReference: z.string().optional(),
  referenceType: z.enum(["invoice", "reimbursement", "expense"]).optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const db = readDb();
  const canViewAll = userHasPermission(auth.user, "finance", "view");
  const canApprove = userHasPermission(auth.user, "finance", "approve");

  const expenses = canApprove
    ? db.expenses
    : db.expenses.filter((e) => e.submittedBy === auth.user.id || canViewAll);

  const reimbursements = canApprove
    ? db.reimbursements
    : db.reimbursements.filter((r) => r.employeeId === auth.user.id);

  // Calculate strict distinction between estimated, approved, actual, and paid
  const totalIncomingFunds = db.funds.reduce((sum, f) => sum + f.amount, 0);
  const totalEstimatedBudgets = db.budgets.reduce((sum, b) => sum + b.estimatedAmount, 0);
  const totalApprovedBudgets = db.budgets
    .filter((b) => b.status === "approved" || b.status === "locked")
    .reduce((sum, b) => sum + b.approvedAmount, 0);
  const approvedExpenses = db.expenses
    .filter((e) => e.approvalStatus === "approved" || e.approvalStatus === "paid")
    .reduce((sum, e) => sum + e.amount, 0);
  const actualPaidOutflows = db.payments
    .filter((p) => p.direction === "outbound")
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingClaimsTotal = db.reimbursements
    .filter((r) => r.stage !== "rejected" && r.stage !== "paid")
    .reduce((sum, r) => sum + r.amount, 0);
  const outstandingInvoicesTotal = db.invoices
    .filter((i) => i.paymentStatus !== "paid" && i.paymentStatus !== "void")
    .reduce((sum, i) => sum + i.totalAmount, 0);

  return NextResponse.json({
    summary: {
      totalIncomingFunds,
      totalEstimatedBudgets,
      totalApprovedBudgets,
      approvedExpenses,
      actualPaidOutflows,
      pendingClaimsTotal,
      outstandingInvoicesTotal,
    },
    funds: canApprove || canViewAll ? db.funds : [],
    budgets: db.budgets,
    expenses,
    reimbursements,
    invoices: canApprove ? db.invoices : [],
    payments: canApprove ? db.payments : [],
    canApprove,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const kind = (body as { kind?: string }).kind;

  if (kind === "expense") {
    const auth = await requirePermission("finance", "create");
    if (!auth.ok) return auth.response;
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid expense payload." }, { status: 400 });
    }

    const res = await mutateDb((db) => {
      const now = new Date().toISOString();
      const expense = {
        id: `exp-${crypto.randomUUID().slice(0, 8)}`,
        title: parsed.data.title.trim(),
        category: parsed.data.category,
        amount: Number(parsed.data.amount.toFixed(2)),
        currency: "INR",
        expenseDate: parsed.data.expenseDate || now.slice(0, 10),
        description: parsed.data.description?.trim() || "",
        departmentId: parsed.data.departmentId ?? auth.user.departmentId,
        projectId: parsed.data.projectId ?? null,
        submittedBy: auth.user.id,
        paymentMethod: parsed.data.paymentMethod || "Corporate Card",
        receiptName: parsed.data.receiptName,
        isEstimate: Boolean(parsed.data.isEstimate),
        approvalStatus: "pending" as const,
        createdAt: now,
      };
      db.expenses.unshift(expense);

      let reimbursement = null;
      if (parsed.data.requestReimbursement) {
        reimbursement = {
          id: `reimb-${crypto.randomUUID().slice(0, 8)}`,
          expenseId: expense.id,
          title: `Reimbursement: ${expense.title}`,
          employeeId: auth.user.id,
          departmentId: expense.departmentId,
          amount: expense.amount,
          stage: "submitted" as const,
          createdAt: now,
          updatedAt: now,
        };
        db.reimbursements.unshift(reimbursement);
        db.approvals.unshift({
          id: `apr-${crypto.randomUUID().slice(0, 8)}`,
          module: "finance",
          entityType: "reimbursement",
          entityId: reimbursement.id,
          title: `${reimbursement.title} (₹${reimbursement.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`,
          description: `Submitted by ${auth.user.fullName}`,
          requesterId: auth.user.id,
          currentStep: 1,
          totalSteps: 2,
          requiredRoleSlug: "department_manager",
          status: "pending",
          history: [{ step: 1, actorId: auth.user.id, action: "submitted", at: now }],
          createdAt: now,
          updatedAt: now,
        });
      }

      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "EXPENSE_SUBMITTED",
        module: "finance",
        resourceId: expense.id,
        severity: "info",
        metadata: { amount: expense.amount, isEstimate: expense.isEstimate },
      });

      return { expense, reimbursement };
    });

    return NextResponse.json(res, { status: 201 });
  }

  if (kind === "fund") {
    const auth = await requirePermission("finance", "manage");
    if (!auth.ok) return auth.response;
    const parsed = createFundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid fund payload." }, { status: 400 });
    }
    const fund = await mutateDb((db) => {
      const now = new Date().toISOString();
      const f = {
        id: `fund-${crypto.randomUUID().slice(0, 8)}`,
        sourceName: parsed.data.sourceName.trim(),
        sourceType: parsed.data.sourceType,
        title: parsed.data.title.trim(),
        amount: Number(parsed.data.amount.toFixed(2)),
        currency: "INR",
        receivedDate: now.slice(0, 10),
        referenceNumber: parsed.data.referenceNumber.trim(),
        recordedBy: auth.user.id,
        createdAt: now,
      };
      db.funds.unshift(f);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "FUND_RECORDED",
        module: "finance",
        resourceId: f.id,
        severity: "info",
        metadata: { amount: f.amount, source: f.sourceName },
      });
      return f;
    });
    return NextResponse.json({ fund }, { status: 201 });
  }

  if (kind === "budget") {
    const auth = await requirePermission("finance", "manage");
    if (!auth.ok) return auth.response;
    const parsed = createBudgetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid budget payload." }, { status: 400 });
    }
    const budget = await mutateDb((db) => {
      const now = new Date().toISOString();
      const b = {
        id: `bud-${crypto.randomUUID().slice(0, 8)}`,
        title: parsed.data.title.trim(),
        fiscalYear: parsed.data.fiscalYear.trim(),
        scopeType: parsed.data.scopeType,
        departmentId: parsed.data.departmentId ?? null,
        projectId: parsed.data.projectId ?? null,
        estimatedAmount: Number(parsed.data.estimatedAmount.toFixed(2)),
        approvedAmount: 0,
        status: "pending_approval" as const,
        createdAt: now,
      };
      db.budgets.unshift(b);
      return b;
    });
    return NextResponse.json({ budget }, { status: 201 });
  }

  if (kind === "invoice") {
    const auth = await requirePermission("finance", "manage");
    if (!auth.ok) return auth.response;
    const parsed = createInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid invoice payload." }, { status: 400 });
    }
    const invoice = await mutateDb((db) => {
      const now = new Date().toISOString();
      const items = parsed.data.items.map((it) => ({
        id: `item-${crypto.randomUUID().slice(0, 6)}`,
        description: it.description.trim(),
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        lineTotal: Number((it.quantity * it.unitPrice).toFixed(2)),
      }));
      const subtotal = Number(items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2));
      const taxAmount = Number(((subtotal * parsed.data.taxRate) / 100).toFixed(2));
      const totalAmount = Number((subtotal + taxAmount).toFixed(2));
      const seq = String(db.invoices.length + 42).padStart(4, "0");
      const inv = {
        id: `inv-${crypto.randomUUID().slice(0, 8)}`,
        invoiceNumber: `INV-NETRA-2026-${seq}`,
        clientName: parsed.data.clientName.trim(),
        clientEmail: parsed.data.clientEmail || "",
        clientAddress: parsed.data.clientAddress || "",
        issueDate: now.slice(0, 10),
        dueDate: parsed.data.dueDate,
        items,
        subtotal,
        taxRate: parsed.data.taxRate,
        taxAmount,
        totalAmount,
        paymentStatus: "sent" as const,
        notes: parsed.data.notes || "",
        createdBy: auth.user.id,
        createdAt: now,
      };
      db.invoices.unshift(inv);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "INVOICE_CREATED",
        module: "finance",
        resourceId: inv.id,
        severity: "info",
        metadata: { invoiceNumber: inv.invoiceNumber, totalAmount },
      });
      return inv;
    });
    return NextResponse.json({ invoice }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported finance operation." }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("finance", "approve");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = financeActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid finance action payload." }, { status: 400 });
  }

  const res = await mutateDb((db) => {
    const now = new Date().toISOString();
    const { kind, id } = parsed.data;

    if (kind === "approve_expense" || kind === "reject_expense") {
      const exp = db.expenses.find((e) => e.id === id);
      if (!exp) return { ok: false as const, status: 404, error: "Expense not found." };
      exp.approvalStatus = kind === "approve_expense" ? "approved" : "rejected";
      exp.isEstimate = false;
      exp.approvedBy = auth.user.id;
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: kind === "approve_expense" ? "EXPENSE_APPROVED" : "EXPENSE_REJECTED",
        module: "finance",
        resourceId: exp.id,
        severity: "warning",
        metadata: { amount: exp.amount, reason: parsed.data.reason || null },
      });
      return { ok: true as const, data: exp };
    }

    if (kind === "approve_budget") {
      const bud = db.budgets.find((b) => b.id === id);
      if (!bud) return { ok: false as const, status: 404, error: "Budget not found." };
      bud.status = "approved";
      bud.approvedAmount = bud.estimatedAmount;
      bud.approvedBy = auth.user.id;
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "BUDGET_APPROVED",
        module: "finance",
        resourceId: bud.id,
        severity: "warning",
        metadata: { approvedAmount: bud.approvedAmount },
      });
      return { ok: true as const, data: bud };
    }

    if (kind === "advance_reimbursement") {
      const reimb = db.reimbursements.find((r) => r.id === id);
      if (!reimb) return { ok: false as const, status: 404, error: "Reimbursement not found." };
      if (parsed.data.decision === "reject") {
        reimb.stage = "rejected";
        reimb.rejectionReason = parsed.data.reason || "Rejected during review";
      } else if (reimb.stage === "submitted" || reimb.stage === "manager_review") {
        reimb.stage = "finance_review";
        reimb.managerReviewedBy = auth.user.id;
      } else if (reimb.stage === "finance_review") {
        reimb.stage = "approved";
        reimb.financeReviewedBy = auth.user.id;
      }
      reimb.updatedAt = now;
      return { ok: true as const, data: reimb };
    }

    if (kind === "record_payment") {
      const txRef = parsed.data.transactionReference?.trim();
      const method = parsed.data.paymentMethod?.trim();
      if (!txRef || !method) {
        return {
          ok: false as const,
          status: 400,
          error: "A verified transaction reference and payment method are required before marking paid.",
        };
      }

      const refType = parsed.data.referenceType ?? "reimbursement";
      let amount = 0;
      let direction: "inbound" | "outbound" = "outbound";

      if (refType === "reimbursement") {
        const reimb = db.reimbursements.find((r) => r.id === id);
        if (!reimb) return { ok: false as const, status: 404, error: "Reimbursement not found." };
        if (reimb.stage !== "approved") {
          return {
            ok: false as const,
            status: 409,
            error: "Reimbursement must be approved before recording payment.",
          };
        }
        amount = reimb.amount;
        const pay = {
          id: `pay-${crypto.randomUUID().slice(0, 8)}`,
          direction,
          referenceType: "reimbursement" as const,
          referenceId: reimb.id,
          amount,
          paymentMethod: method,
          transactionReference: txRef,
          verifiedBy: auth.user.id,
          paidAt: now,
        };
        db.payments.unshift(pay);
        reimb.stage = "paid";
        reimb.paymentId = pay.id;
        reimb.updatedAt = now;
        if (reimb.expenseId) {
          const exp = db.expenses.find((e) => e.id === reimb.expenseId);
          if (exp) exp.approvalStatus = "paid";
        }
        return { ok: true as const, data: pay };
      }

      if (refType === "invoice") {
        const inv = db.invoices.find((i) => i.id === id);
        if (!inv) return { ok: false as const, status: 404, error: "Invoice not found." };
        direction = "inbound";
        amount = inv.totalAmount;
        const pay = {
          id: `pay-${crypto.randomUUID().slice(0, 8)}`,
          direction,
          referenceType: "invoice" as const,
          referenceId: inv.id,
          amount,
          paymentMethod: method,
          transactionReference: txRef,
          verifiedBy: auth.user.id,
          paidAt: now,
        };
        db.payments.unshift(pay);
        inv.paymentStatus = "paid";
        return { ok: true as const, data: pay };
      }
    }

    return { ok: false as const, status: 400, error: "Unsupported action." };
  });

  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
  return NextResponse.json({ ok: true, data: res.data });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("finance", "manage");
  if (!auth.ok) return auth.response;

  const kind = req.nextUrl.searchParams.get("kind") || "fund";
  const queryId = req.nextUrl.searchParams.get("id");
  const body = queryId ? {} : ((await req.json().catch(() => ({}))) as { id?: string; kind?: string });
  const id = (queryId || body.id || "").trim();
  const targetKind = body.kind || kind;
  if (!id) {
    return NextResponse.json({ error: "Record id is required." }, { status: 400 });
  }

  const res = await mutateDb((db) => {
    if (targetKind === "invoice") {
      const idx = db.invoices.findIndex((inv) => inv.id === id);
      if (idx === -1) {
        return { ok: false as const, status: 404, error: "Invoice not found." };
      }
      const [removed] = db.invoices.splice(idx, 1);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "INVOICE_DELETED",
        module: "finance",
        resourceId: removed.id,
        severity: "warning",
        metadata: { invoiceNumber: removed.invoiceNumber, totalAmount: removed.totalAmount },
      });
      return { ok: true as const, id: removed.id };
    }

    const idx = db.funds.findIndex((f) => f.id === id);
    if (idx === -1) {
      return { ok: false as const, status: 404, error: "Fund record not found." };
    }
    const [removed] = db.funds.splice(idx, 1);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "FUND_DELETED",
      module: "finance",
      resourceId: removed.id,
      severity: "warning",
      metadata: { title: removed.title, amount: removed.amount },
    });
    return { ok: true as const, id: removed.id };
  });

  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
  return NextResponse.json({ ok: true, id: res.id });
}
