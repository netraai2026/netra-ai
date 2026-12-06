"use client";

import React, { useMemo, useState } from "react";
import { formatINR } from "@/lib/format";
import {
  Calculator,
  CheckCircle2,
  CreditCard,
  DollarSign,
  FileText,
  Plane,
  Printer,
  Receipt,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  AnimatedCounter,
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { ExpenseCategory, Invoice } from "@/lib/types";

const CATEGORIES: ExpenseCategory[] = [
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
];

type TabKey = "overview" | "expenses" | "trip" | "reimbursements" | "invoices";

export default function FinanceCentrePage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [tab, setTab] = useState<TabKey>("overview");

  // Expense form
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("Software");
  const [expAmount, setExpAmount] = useState("");
  const [expDept, setExpDept] = useState("");
  const [expProj, setExpProj] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [expReimburse, setExpReimburse] = useState(false);

  // Fund form
  const [fundSource, setFundSource] = useState("");
  const [fundTitle, setFundTitle] = useState("");
  const [fundAmount, setFundAmount] = useState("");
  const [fundRef, setFundRef] = useState("");

  // Trip calculator state
  const [tripMembers, setTripMembers] = useState(3);
  const [tripDest, setTripDest] = useState("London Security Summit");
  const [tripDays, setTripDays] = useState(4);
  const [tripTravel, setTripTravel] = useState(2400);
  const [tripAccom, setTripAccom] = useState(1800);
  const [tripLocal, setTripLocal] = useState(350);
  const [tripFood, setTripFood] = useState(600);
  const [tripEquip, setTripEquip] = useState(400);
  const [tripExtra, setTripExtra] = useState(250);
  const [tripDept, setTripDept] = useState("dept-res");
  const [tripProj, setTripProj] = useState("proj-sentinel");

  // Payment modal state
  const [payingTarget, setPayingTarget] = useState<{
    id: string;
    type: "reimbursement" | "invoice";
    label: string;
  } | null>(null);
  const [txRef, setTxRef] = useState("");
  const [payMethod, setPayMethod] = useState("Corporate Wire / ACH");

  // Invoice creator
  const [invClient, setInvClient] = useState("");
  const [invEmail, setInvEmail] = useState("");
  const [invTaxRate, setInvTaxRate] = useState("8.25");
  const [invItemDesc, setInvItemDesc] = useState("");
  const [invItemQty, setInvItemQty] = useState("1");
  const [invItemPrice, setInvItemPrice] = useState("");
  const [printableInvoice, setPrintableInvoice] = useState<Invoice | null>(null);

  const summary = useMemo(() => {
    if (!data) return null;
    const incomingFunds = data.finance.funds.reduce((s, f) => s + f.amount, 0);
    const approvedBudgets = data.finance.budgets
      .filter((b) => b.status === "approved" || b.status === "locked")
      .reduce((s, b) => s + b.approvedAmount, 0);
    const approvedExpenses = data.finance.expenses
      .filter((e) => e.approvalStatus === "approved" || e.approvalStatus === "paid")
      .reduce((s, e) => s + e.amount, 0);
    const paidOutflows = data.finance.payments
      .filter((p) => p.direction === "outbound")
      .reduce((s, p) => s + p.amount, 0);
    const pendingClaims = data.finance.reimbursements
      .filter((r) => r.stage !== "paid" && r.stage !== "rejected")
      .reduce((s, r) => s + r.amount, 0);
    const outstandingInvoices = data.finance.invoices
      .filter((i) => i.paymentStatus !== "paid" && i.paymentStatus !== "void")
      .reduce((s, i) => s + i.totalAmount, 0);

    const byDept = data.departments.map((d) => ({
      name: d.code,
      approved: data.finance.budgets
        .filter((b) => b.departmentId === d.id && b.status === "approved")
        .reduce((s, b) => s + b.approvedAmount, 0),
      spent: data.finance.expenses
        .filter((e) => e.departmentId === d.id && (e.approvalStatus === "approved" || e.approvalStatus === "paid"))
        .reduce((s, e) => s + e.amount, 0),
    }));

    return {
      incomingFunds,
      approvedBudgets,
      approvedExpenses,
      paidOutflows,
      pendingClaims,
      outstandingInvoices,
      byDept,
    };
  }, [data]);

  const tripCalc = useMemo(() => {
    const total =
      Number(tripTravel) +
      Number(tripAccom) +
      Number(tripLocal) +
      Number(tripFood) +
      Number(tripEquip) +
      Number(tripExtra);
    const perPerson = tripMembers > 0 ? total / tripMembers : total;
    const deptBudget =
      data?.finance.budgets
        .filter((b) => b.departmentId === tripDept && b.status === "approved")
        .reduce((s, b) => s + b.approvedAmount, 0) ?? 0;
    const deptSpent =
      data?.finance.expenses
        .filter((e) => e.departmentId === tripDept && e.approvalStatus !== "rejected")
        .reduce((s, e) => s + e.amount, 0) ?? 0;
    const remainingBudget = Math.max(0, deptBudget - deptSpent - total);
    const deptImpactPct = deptBudget > 0 ? (total / deptBudget) * 100 : 0;
    const projBudget = data?.projects.find((p) => p.id === tripProj)?.allocatedBudget ?? 0;
    const projImpactPct = projBudget > 0 ? (total / projBudget) * 100 : 0;
    return { total, perPerson, deptBudget, remainingBudget, deptImpactPct, projImpactPct };
  }, [data, tripTravel, tripAccom, tripLocal, tripFood, tripEquip, tripExtra, tripMembers, tripDept, tripProj]);

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "expense",
        title: expTitle,
        category: expCategory,
        amount: Number(expAmount),
        departmentId: expDept || null,
        projectId: expProj || null,
        description: expDesc,
        requestReimbursement: expReimburse,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to submit expense.", "error");
      return;
    }
    setExpTitle("");
    setExpAmount("");
    setExpDesc("");
    notify("Expense submitted for approval.", "success");
    await reload();
  }

  async function submitTripEstimate() {
    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "expense",
        title: `ESTIMATE: Research Trip — ${tripDest} (${tripMembers} staff, ${tripDays}d)`,
        category: "Travel",
        amount: tripCalc.total,
        departmentId: tripDept || null,
        projectId: tripProj || null,
        description: `Estimated trip budget (${formatINR(tripCalc.perPerson)}/person). Marked ESTIMATE until Finance approval.`,
        isEstimate: true,
        requestReimbursement: false,
      }),
    });
    if (res.ok) {
      notify("Trip cost estimate submitted for approval.", "success");
      setTab("expenses");
      await reload();
    }
  }

  async function submitFund(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "fund",
        sourceName: fundSource,
        sourceType: "revenue",
        title: fundTitle,
        amount: Number(fundAmount),
        referenceNumber: fundRef,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Forbidden.", "error");
      return;
    }
    setFundSource("");
    setFundTitle("");
    setFundAmount("");
    setFundRef("");
    notify("Incoming fund recorded.", "success");
    await reload();
  }

  async function deleteFund(id: string, title: string) {
    if (!window.confirm(`Delete incoming fund "${title}"?`)) return;
    const res = await fetch(`/api/finance?kind=fund&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to delete fund.", "error");
      return;
    }
    notify("Incoming fund deleted.", "success");
    await reload();
  }

  async function deleteInvoice(id: string, invoiceNumber: string) {
    if (!window.confirm(`Delete invoice "${invoiceNumber}"?`)) return;
    const res = await fetch(`/api/finance?kind=invoice&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to delete invoice.", "error");
      return;
    }
    notify(`Invoice ${invoiceNumber} deleted.`, "success");
    await reload();
  }

  async function decideExpense(id: string, approve: boolean) {
    const res = await fetch("/api/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: approve ? "approve_expense" : "reject_expense", id }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Requires finance:approve permission.", "error");
      return;
    }
    notify(approve ? "Expense approved." : "Expense rejected.", "success");
    await reload();
  }

  async function advanceReimbursement(id: string, decision: "approve" | "reject") {
    const res = await fetch("/api/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "advance_reimbursement", id, decision }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Action forbidden.", "error");
      return;
    }
    notify("Reimbursement workflow updated.", "success");
    await reload();
  }

  async function recordVerifiedPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payingTarget) return;
    const res = await fetch("/api/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "record_payment",
        id: payingTarget.id,
        referenceType: payingTarget.type,
        paymentMethod: payMethod,
        transactionReference: txRef,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Payment verification failed.", "error");
      return;
    }
    setPayingTarget(null);
    setTxRef("");
    notify("Verified payment recorded.", "success");
    await reload();
  }

  async function createInvoice(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "invoice",
        clientName: invClient,
        clientEmail: invEmail,
        dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        taxRate: Number(invTaxRate) || 0,
        items: [
          {
            description: invItemDesc,
            quantity: Number(invItemQty) || 1,
            unitPrice: Number(invItemPrice) || 0,
          },
        ],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Failed to create invoice.", "error");
      return;
    }
    setInvClient("");
    setInvEmail("");
    setInvItemDesc("");
    setInvItemPrice("");
    notify("Invoice generated.", "success");
    await reload();
  }

  return (
    <PortalShell>
      {loading || !data || !summary ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 no-print">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#929292]">
                TREASURY · BUDGETS · REIMBURSEMENTS · BILLING
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                NETRA Finance Centre
              </h1>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "overview", label: "Overview & Funds", icon: Wallet },
                  { id: "expenses", label: "Expenses", icon: Receipt },
                  { id: "trip", label: "Trip Calculator", icon: Plane },
                  { id: "reimbursements", label: "Reimbursements", icon: CreditCard },
                  { id: "invoices", label: "Invoices", icon: FileText },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] border ${
                      tab === t.id
                        ? "bg-[#D7193F] border-[#D7193F] text-white font-medium"
                        : "bg-[#171717] border-[#BFC2C7]/15 text-[#BFC2C7] hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Strict Financial Distinction Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 no-print">
            <SpotlightCard className="p-4">
              <div className="text-[10px] font-mono uppercase text-[#929292]">Incoming Funds</div>
              <div className="font-display text-xl font-bold text-white mt-1">
                ₹<AnimatedCounter value={summary.incomingFunds} />
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <div className="text-[10px] font-mono uppercase text-[#929292]">Approved Budgets</div>
              <div className="font-display text-xl font-bold text-white mt-1">
                ₹<AnimatedCounter value={summary.approvedBudgets} />
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <div className="text-[10px] font-mono uppercase text-[#929292]">Approved Expenses</div>
              <div className="font-display text-xl font-bold text-white mt-1">
                ₹<AnimatedCounter value={summary.approvedExpenses} />
              </div>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <div className="text-[10px] font-mono uppercase text-[#929292]">Actual Paid Out</div>
              <div className="font-display text-xl font-bold text-emerald-400 mt-1">
                ₹<AnimatedCounter value={summary.paidOutflows} />
              </div>
            </SpotlightCard>
            <SpotlightCard accent="crimson" className="p-4">
              <div className="text-[10px] font-mono uppercase text-[#929292]">Pending Claims</div>
              <div className="font-display text-xl font-bold text-white mt-1">
                ₹<AnimatedCounter value={summary.pendingClaims} />
              </div>
            </SpotlightCard>
          </div>

          {tab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <SpotlightCard className="lg:col-span-2 p-5 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Department Budget Utilisation
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.byDept}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(191,194,199,0.08)" />
                      <XAxis dataKey="name" stroke="#929292" fontSize={12} />
                      <YAxis stroke="#929292" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#141417",
                          borderColor: "rgba(191,194,199,0.2)",
                          borderRadius: "10px",
                          color: "#fff",
                        }}
                      />
                      <Bar dataKey="approved" name="Approved Budget" fill="#BFC2C7" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="spent" name="Approved/Paid Spend" fill="#D7193F" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </SpotlightCard>

              <SpotlightCard className="p-5 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-[#D7193F]" /> Incoming Funds
                </h2>
                {data.finance.funds.map((f) => (
                  <div key={f.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3">
                    <div className="flex justify-between items-center gap-2 text-[12px]">
                      <span className="font-medium text-white">{f.title}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-emerald-400">+{formatINR(f.amount)}</span>
                        {data.finance.canApproveFinance && (
                          <button
                            type="button"
                            onClick={() => deleteFund(f.id, f.title)}
                            title="Delete fund"
                            className="p-1 rounded-md text-[#929292] hover:text-[#FF8A9E] hover:bg-[#260D14] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] font-mono text-[#929292] mt-1">
                      {f.sourceName} · {f.referenceNumber}
                    </div>
                  </div>
                ))}

                {data.finance.canApproveFinance && (
                  <form onSubmit={submitFund} className="space-y-2.5 pt-2 border-t border-[#BFC2C7]/10">
                    <div className="text-[11px] font-mono uppercase text-[#929292]">Record New Fund</div>
                    <input required value={fundSource} onChange={(e) => setFundSource(e.target.value)} placeholder="Funding Source" className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12.5px] text-white" />
                    <input required value={fundTitle} onChange={(e) => setFundTitle(e.target.value)} placeholder="Tranche Title" className="w-full bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12.5px] text-white" />
                    <div className="flex gap-2">
                      <input required type="number" value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} placeholder="Amount" className="w-1/2 bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12.5px] text-white" />
                      <input required value={fundRef} onChange={(e) => setFundRef(e.target.value)} placeholder="Wire Ref" className="w-1/2 bg-[#121215] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12.5px] font-mono text-white" />
                    </div>
                    <button type="submit" className="w-full py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12px]">
                      Record Incoming Fund
                    </button>
                  </form>
                )}
              </SpotlightCard>
            </div>
          )}

          {tab === "expenses" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <SpotlightCard className="p-5 space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">Submit Expense</h2>
                <form onSubmit={submitExpense} className="space-y-3">
                  <input required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Expense title" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                  <select value={expCategory} onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input required type="number" step="0.01" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} placeholder="Amount (INR / ₹)" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                  <select value={expDept} onChange={(e) => setExpDept(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                    <option value="">Department</option>
                    {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <select value={expProj} onChange={(e) => setExpProj(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white">
                    <option value="">Project (Optional)</option>
                    {data.projects.map((p) => <option key={p.id} value={p.id}>{p.code}</option>)}
                  </select>
                  <textarea value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="Receipt / purpose notes..." className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] text-white" />
                  <label className="flex items-center gap-2 text-[12.5px] text-[#BFC2C7]">
                    <input type="checkbox" checked={expReimburse} onChange={(e) => setExpReimburse(e.target.checked)} />
                    Also create employee reimbursement claim
                  </label>
                  <button type="submit" className="w-full py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-semibold text-[13px]">
                    Submit Expense
                  </button>
                </form>
              </SpotlightCard>

              <SpotlightCard className="lg:col-span-2 p-5 space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">Expense Ledger</h2>
                <div className="space-y-2.5">
                  {data.finance.expenses.map((e) => (
                    <div key={e.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white text-[13.5px]">{e.title}</span>
                          {e.isEstimate && <StatusBadge label="ESTIMATE" tone="warning" />}
                          <StatusBadge
                            label={e.approvalStatus}
                            tone={
                              e.approvalStatus === "paid" || e.approvalStatus === "approved"
                                ? "success"
                                : e.approvalStatus === "rejected"
                                ? "crimson"
                                : "titanium"
                            }
                          />
                        </div>
                        <div className="text-[11.5px] text-[#929292] mt-0.5">
                          {e.category} · {e.expenseDate} · {e.paymentMethod}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-white font-semibold">{formatINR(e.amount)}</span>
                        {data.finance.canApproveFinance && e.approvalStatus === "pending" && (
                          <>
                            <button type="button" onClick={() => decideExpense(e.id, true)} className="px-2.5 py-1 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[11px]">
                              Approve
                            </button>
                            <button type="button" onClick={() => decideExpense(e.id, false)} className="px-2.5 py-1 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[11px]">
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </div>
          )}

          {tab === "trip" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <SpotlightCard className="p-5 space-y-3">
                <div className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                  <Calculator className="w-4 h-4 text-[#D7193F]" />
                  <span>Research Trip Cost Calculator</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                  <div className="col-span-2">
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Destination</label>
                    <input value={tripDest} onChange={(e) => setTripDest(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Team Members</label>
                    <input type="number" min={1} value={tripMembers} onChange={(e) => setTripMembers(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Days</label>
                    <input type="number" min={1} value={tripDays} onChange={(e) => setTripDays(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Travel Costs ($)</label>
                    <input type="number" value={tripTravel} onChange={(e) => setTripTravel(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Accommodation ($)</label>
                    <input type="number" value={tripAccom} onChange={(e) => setTripAccom(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Local Transport ($)</label>
                    <input type="number" value={tripLocal} onChange={(e) => setTripLocal(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Food Allowance ($)</label>
                    <input type="number" value={tripFood} onChange={(e) => setTripFood(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Equipment ($)</label>
                    <input type="number" value={tripEquip} onChange={(e) => setTripEquip(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Additional ($)</label>
                    <input type="number" value={tripExtra} onChange={(e) => setTripExtra(Number(e.target.value))} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white" />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Department</label>
                    <select value={tripDept} onChange={(e) => setTripDept(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white">
                      {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-mono text-[#929292] mb-1">Project</label>
                    <select value={tripProj} onChange={(e) => setTripProj(e.target.value)} className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white">
                      {data.projects.map((p) => <option key={p.id} value={p.id}>{p.code}</option>)}
                    </select>
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard accent="crimson" className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-semibold text-white">Budget Impact Forecast</span>
                    <StatusBadge label="ESTIMATE UNTIL APPROVED" tone="warning" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#121215] p-3.5 border border-[#BFC2C7]/12">
                      <div className="text-[10.5px] font-mono text-[#929292]">ESTIMATED TOTAL</div>
                      <div className="font-display text-2xl font-bold text-white mt-1">{formatINR(tripCalc.total)}</div>
                    </div>
                    <div className="rounded-xl bg-[#121215] p-3.5 border border-[#BFC2C7]/12">
                      <div className="text-[10.5px] font-mono text-[#929292]">PER-PERSON COST</div>
                      <div className="font-display text-2xl font-bold text-white mt-1">{formatINR(tripCalc.perPerson)}</div>
                    </div>
                    <div className="rounded-xl bg-[#121215] p-3.5 border border-[#BFC2C7]/12">
                      <div className="text-[10.5px] font-mono text-[#929292]">DEPT BUDGET IMPACT</div>
                      <div className="font-display text-xl font-semibold text-[#BFC2C7] mt-1">{tripCalc.deptImpactPct.toFixed(2)}%</div>
                    </div>
                    <div className="rounded-xl bg-[#121215] p-3.5 border border-[#BFC2C7]/12">
                      <div className="text-[10.5px] font-mono text-[#929292]">PROJECT BUDGET IMPACT</div>
                      <div className="font-display text-xl font-semibold text-[#BFC2C7] mt-1">{tripCalc.projImpactPct.toFixed(2)}%</div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#121215] p-3.5 border border-[#BFC2C7]/12 flex justify-between items-center">
                    <span className="text-[12.5px] text-[#929292]">Remaining Department Budget After Trip</span>
                    <span className="font-mono text-white font-semibold">{formatINR(tripCalc.remainingBudget)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={submitTripEstimate}
                  className="w-full py-2.5 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[13px]"
                >
                  Submit Estimate for Approval
                </button>
              </SpotlightCard>
            </div>
          )}

          {tab === "reimbursements" && (
            <SpotlightCard className="p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold text-white">
                Reimbursement Pipeline (Employee → Manager → Finance → Verified Payment)
              </h2>
              <div className="space-y-3">
                {data.finance.reimbursements.map((r) => (
                  <div key={r.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">{r.title}</span>
                        <StatusBadge
                          label={r.stage.replace("_", " ")}
                          tone={r.stage === "paid" ? "success" : r.stage === "rejected" ? "crimson" : "titanium"}
                        />
                      </div>
                      <div className="text-[11.5px] font-mono text-[#929292] mt-1">
                        Amount: {formatINR(r.amount)} {r.paymentId ? `· Verified Payment ${r.paymentId}` : ""}
                      </div>
                    </div>
                    {data.finance.canApproveFinance && (
                      <div className="flex items-center gap-2">
                        {(r.stage === "submitted" || r.stage === "manager_review" || r.stage === "finance_review") && (
                          <>
                            <button type="button" onClick={() => advanceReimbursement(r.id, "approve")} className="px-3 py-1.5 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[12px]">
                              Approve Stage
                            </button>
                            <button type="button" onClick={() => advanceReimbursement(r.id, "reject")} className="px-3 py-1.5 rounded-lg bg-[#260D14] border border-[#D7193F]/45 text-[#FF8A9E] text-[12px]">
                              Reject
                            </button>
                          </>
                        )}
                        {r.stage === "approved" && (
                          <button
                            type="button"
                            onClick={() => setPayingTarget({ id: r.id, type: "reimbursement", label: r.title })}
                            className="px-3 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12px]"
                          >
                            Record Verified Payment
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </SpotlightCard>
          )}

          {tab === "invoices" && (
            <div className="space-y-5">
              {data.finance.canApproveFinance ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 no-print">
                  <SpotlightCard className="p-5 space-y-3">
                    <h2 className="font-display text-lg font-semibold text-white">Create Invoice</h2>
                    <form onSubmit={createInvoice} className="space-y-2.5">
                      <input required value={invClient} onChange={(e) => setInvClient(e.target.value)} placeholder="Client Name" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                      <input type="email" value={invEmail} onChange={(e) => setInvEmail(e.target.value)} placeholder="Client Billing Email" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                      <input required value={invItemDesc} onChange={(e) => setInvItemDesc(e.target.value)} placeholder="Line Item Description" className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white" />
                      <div className="grid grid-cols-3 gap-2">
                        <input required type="number" min={1} value={invItemQty} onChange={(e) => setInvItemQty(e.target.value)} placeholder="Qty" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[13px] text-white" />
                        <input required type="number" step="0.01" value={invItemPrice} onChange={(e) => setInvItemPrice(e.target.value)} placeholder="Unit $" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[13px] text-white" />
                        <input type="number" step="0.01" value={invTaxRate} onChange={(e) => setInvTaxRate(e.target.value)} placeholder="Tax %" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[13px] text-white" />
                      </div>
                      <button type="submit" className="w-full py-2 rounded-xl bg-white text-[#090909] font-semibold text-[13px]">
                        Generate Invoice
                      </button>
                    </form>
                  </SpotlightCard>

                  <SpotlightCard className="lg:col-span-2 p-5 space-y-3">
                    <h2 className="font-display text-lg font-semibold text-white">Invoice History</h2>
                    {data.finance.invoices.map((inv) => (
                      <div key={inv.id} className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12px] text-[#BFC2C7]">{inv.invoiceNumber}</span>
                            <StatusBadge label={inv.paymentStatus} tone={inv.paymentStatus === "paid" ? "success" : "titanium"} />
                          </div>
                          <div className="font-medium text-white mt-0.5">{inv.clientName}</div>
                          <div className="text-[11px] font-mono text-[#929292]">Due {inv.dueDate}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-white font-semibold">{formatINR(inv.totalAmount)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setPrintableInvoice(inv);
                              setTimeout(() => window.print(), 150);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#171717] border border-[#BFC2C7]/20 text-[11.5px] text-white"
                          >
                            <Printer className="w-3.5 h-3.5" /> PDF
                          </button>
                          {inv.paymentStatus !== "paid" && (
                            <button
                              type="button"
                              onClick={() => setPayingTarget({ id: inv.id, type: "invoice", label: inv.invoiceNumber })}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 text-[11.5px]"
                            >
                              Record Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteInvoice(inv.id, inv.invoiceNumber)}
                            title="Delete invoice"
                            className="p-1.5 rounded-lg bg-[#260D14] border border-[#D7193F]/40 text-[#FF8A9E] hover:bg-[#38121D]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </SpotlightCard>
                </div>
              ) : (
                <SpotlightCard className="p-6 text-[13px] text-[#929292]">
                  Billing & Invoices require Finance Controller permissions (`finance:approve`).
                </SpotlightCard>
              )}

              {printableInvoice && (
                <div className="hidden print:block p-8 bg-white text-black space-y-4">
                  <h1 className="text-2xl font-bold">NETRA-AI — INVOICE {printableInvoice.invoiceNumber}</h1>
                  <p>Client: {printableInvoice.clientName} ({printableInvoice.clientEmail})</p>
                  <p>Issue: {printableInvoice.issueDate} | Due: {printableInvoice.dueDate}</p>
                  <table className="w-full border-collapse border border-gray-300 mt-4">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Description</th>
                        <th className="border p-2 text-right">Qty</th>
                        <th className="border p-2 text-right">Unit Price</th>
                        <th className="border p-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {printableInvoice.items.map((it) => (
                        <tr key={it.id}>
                          <td className="border p-2">{it.description}</td>
                          <td className="border p-2 text-right">{it.quantity}</td>
                          <td className="border p-2 text-right">{formatINR(it.unitPrice)}</td>
                          <td className="border p-2 text-right">{formatINR(it.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="text-right font-bold text-lg">
                    Total (incl. {printableInvoice.taxRate}% tax): {formatINR(printableInvoice.totalAmount)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Verified Payment Modal */}
          {payingTarget && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <form onSubmit={recordVerifiedPayment} className="w-full max-w-md netra-glass rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span>Record Verified Payment</span>
                </div>
                <p className="text-[12.5px] text-[#929292]">
                  Target: <span className="text-white">{payingTarget.label}</span>. Payments cannot be marked complete without a verified transaction reference.
                </p>
                <input
                  required
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  placeholder="Payment method"
                  className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
                />
                <input
                  required
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="Bank / Wire / ACH Transaction Reference"
                  className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-mono text-white"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setPayingTarget(null)} className="px-3 py-1.5 rounded-lg bg-[#171717] text-[#BFC2C7] text-[12px]">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-white text-[#090909] font-semibold text-[12.5px]">
                    Confirm & Mark Paid
                  </button>
                </div>
              </form>
            </div>
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}
