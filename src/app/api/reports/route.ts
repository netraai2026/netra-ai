import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendAuditLog, requireUser, userHasPermission } from "@/lib/server/auth";
import {
  inferDayNumber,
  parsePromptDayRange,
  retrieveScopedReportSources,
  ScopedReportSources,
} from "@/lib/server/doc-intelligence";
import {
  fetchConnectedGitHubActivity,
  GitHubActivitySnapshot,
} from "@/lib/server/github-sync";
import { hydrateDb, mutateDb, readDb } from "@/lib/server/store";
import {
  CorporateReport,
  CorporateReportSection,
  CorporateReportSourceRef,
  NetraDatabase,
} from "@/lib/types";

let reportLlmCooldownUntil = 0;

async function callReportLlm(
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  if (Date.now() < reportLlmCooldownUntil) return null;

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: AbortSignal.timeout(6000),
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.NETRA_AI_MODEL?.trim() || "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        return json.choices?.[0]?.message?.content ?? null;
      }
    } catch {
      // Fall through to Gemini / deterministic synthesis
    }
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const key = process.env.GEMINI_API_KEY.trim();
      const model = process.env.NETRA_GEMINI_MODEL?.trim() || "gemini-2.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: "POST",
          signal: AbortSignal.timeout(6000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        return json.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
      }
    } catch {
      // Fall through
    }
  }

  reportLlmCooldownUntil = Date.now() + 10 * 60 * 1000;
  return null;
}

function buildSynthesizedSections(params: {
  db: NetraDatabase;
  prompt: string;
  title: string;
  reportingPeriod: string;
  detailLevel: "executive" | "technical";
  sources: ScopedReportSources;
  github: GitHubActivitySnapshot;
}): {
  sections: CorporateReportSection[];
  sourceRefs: CorporateReportSourceRef[];
} {
  const { db, prompt, title, reportingPeriod, detailLevel, sources, github } = params;
  const empName = (id: string) =>
    db.employees.find((e) => e.id === id)?.fullName || "Team Member";
  const deptName = (id: string | null) =>
    db.departments.find((d) => d.id === id)?.name || "General";

  const sourceRefs: CorporateReportSourceRef[] = [];

  const sortedSubs = [...sources.submissions].sort(
    (a, b) =>
      (a.dayNumber ?? inferDayNumber(a.title, 0)) -
      (b.dayNumber ?? inferDayNumber(b.title, 0))
  );
  const sortedDaily = [...sources.dailyReports].sort(
    (a, b) =>
      (a.dayNumber ?? inferDayNumber(a.accomplishments, 0)) -
      (b.dayNumber ?? inferDayNumber(b.accomplishments, 0))
  );

  for (const s of sortedSubs) {
    sourceRefs.push({
      label: `Day ${String(s.dayNumber ?? 1).padStart(2, "0")} · ${s.title}`,
      type: "submission",
      detail: `${empName(s.employeeId)} (${deptName(s.departmentId)}) · ${s.submissionDate}`,
      url: s.githubReference,
    });
  }
  for (const d of sortedDaily) {
    sourceRefs.push({
      label: `Day ${String(d.dayNumber ?? 1).padStart(2, "0")} Daily Log (${d.reportDate})`,
      type: "daily_report",
      detail: `${empName(d.employeeId)} · Confidence ${d.confidence}/5`,
      url: d.githubReference,
    });
  }
  if (github.connected && github.repoFullName) {
    sourceRefs.push({
      label: `GitHub: ${github.repoFullName} (${github.branch})`,
      type: "github",
      detail: `${github.commits.length} commits, ${github.pullRequests.length} pull requests`,
    });
  }
  for (const rp of sources.researchHighlights) {
    sourceRefs.push({
      label: `Research [${rp.code}] ${rp.title}`,
      type: "research",
      detail: `${rp.findings.length} recorded findings`,
    });
  }

  // Group daily activities by day
  const dayMap = new Map<number, string[]>();
  for (const s of sortedSubs) {
    const day = s.dayNumber ?? inferDayNumber(s.title, 0);
    const list = dayMap.get(day) ?? [];
    list.push(
      `• [Submission · ${s.submissionType.replace("_", " ")}] **${s.title}** by ${empName(s.employeeId)} (${deptName(s.departmentId)}): ${s.description}`
    );
    dayMap.set(day, list);
  }
  for (const d of sortedDaily) {
    const day = d.dayNumber ?? inferDayNumber(d.accomplishments, 0);
    const list = dayMap.get(day) ?? [];
    list.push(
      `• [Daily Report] ${empName(d.employeeId)}: ${d.accomplishments}${
        d.plannedNext ? ` | Next: ${d.plannedNext}` : ""
      }${d.blockers && d.blockers !== "None" ? ` | Blocker: ${d.blockers}` : ""}`
    );
    dayMap.set(day, list);
  }
  const orderedDays = Array.from(dayMap.keys()).sort((a, b) => a - b);
  const dailyActivitiesText =
    orderedDays.length > 0
      ? orderedDays
          .map(
            (day) =>
              `### Day ${String(day).padStart(2, "0")}\n${dayMap.get(day)!.join("\n")}`
          )
          .join("\n\n")
      : "No daily submissions or logs matched the selected reporting period.";

  // Extract detailed research findings & document facts
  const docFindingsLines: string[] = [];
  for (const s of sortedSubs) {
    const facts = s.keyFacts?.length
      ? s.keyFacts
      : s.extractedText
      ? [s.extractedText.slice(0, 320)]
      : [s.description];
    docFindingsLines.push(
      `**${s.title}** (Day ${String(s.dayNumber ?? 1).padStart(2, "0")} · ${empName(s.employeeId)}):\n` +
        facts.map((f) => `  - ${f}`).join("\n")
    );
  }
  for (const rp of sources.researchHighlights) {
    if (rp.findings.length > 0) {
      docFindingsLines.push(
        `**[${rp.code}] ${rp.title}**:\n` +
          rp.findings.slice(0, 5).map((f) => `  - ${f}`).join("\n")
      );
    }
  }

  // Cross-day synthesis & combined analysis
  const uspItems = sortedSubs.filter((s) =>
    `${s.title} ${s.description} ${s.extractedText || ""}`.toLowerCase().includes("usp") ||
    `${s.title} ${s.description} ${s.extractedText || ""}`.toLowerCase().includes("vision") ||
    (s.dayNumber ?? 0) === 1
  );
  const technicalItems = sortedSubs.filter(
    (s) =>
      !uspItems.includes(s) ||
      `${s.title} ${s.description} ${s.extractedText || ""}`.toLowerCase().includes("router") ||
      `${s.title} ${s.description} ${s.extractedText || ""}`.toLowerCase().includes("security")
  );

  const combinedAnalysisLines: string[] = [];
  if (uspItems.length > 0 && technicalItems.length > 0) {
    combinedAnalysisLines.push(
      `1. **Strategic Alignment**: Early foundational work (${uspItems
        .map((u) => `"${u.title}"`)
        .join(", ")}) establishes core product objectives and value proposition, while subsequent technical work (${technicalItems
        .map((t) => `"${t.title}"`)
        .join(", ")}) operationalises those objectives into concrete architectural and security controls.`
    );
  } else if (sortedSubs.length > 0) {
    combinedAnalysisLines.push(
      `1. **Cross-Submission Continuity**: Across ${sortedSubs.length} work submission(s) and ${sortedDaily.length} daily log(s), the team progressed from initial scoping to documented technical execution.`
    );
  } else {
    combinedAnalysisLines.push(
      `1. **Baseline Scope**: No matching submissions were found for this filter; expand the day range or upload supporting documents to enrich cross-document synthesis.`
    );
  }
  if (github.commits.length > 0) {
    combinedAnalysisLines.push(
      `2. **Research-to-Code Traceability**: ${github.commits.length} real commit(s) and ${github.pullRequests.length} pull request(s) in \`${github.repoFullName}\` show active implementation alongside documented research. Code committed is tracked separately from verified runtime testing.`
    );
  } else {
    combinedAnalysisLines.push(
      `2. **Implementation Traceability**: ${github.note} Ensure engineering commits reference corresponding research deliverables.`
    );
  }

  // Blockers & Knowledge Gaps
  const blockers = sortedDaily
    .map((d) => d.blockers)
    .filter((b) => b && b.toLowerCase() !== "none");

  const githubSectionText = [
    `**Repository:** ${github.repoFullName || "Not connected"} (Branch: ${github.branch})`,
    `**Status:** ${github.note}`,
    "",
    `**Code Committed (${github.commits.length} recent commits):**`,
    github.commits.length > 0
      ? github.commits
          .slice(0, 8)
          .map((c) => `• \`${c.sha}\` (${c.date}) — ${c.message} _by ${c.author}_`)
          .join("\n")
      : "• No live commits retrieved.",
    "",
    `**Pull Requests (${github.pullRequests.length}):**`,
    github.pullRequests.length > 0
      ? github.pullRequests
          .slice(0, 6)
          .map((p) => `• #${p.number} [${p.state.toUpperCase()}] ${p.title}`)
          .join("\n")
      : "• No pull requests found.",
    "",
    github.changedFiles.length > 0
      ? `**Changed Modules / Files:** ${github.changedFiles.slice(0, 12).join(", ")}`
      : "",
    "",
    "**Verification Distinction:** Commits and pull requests listed above reflect repository changes only; they do not independently prove end-to-end runtime verification unless paired with explicit testing results.",
  ]
    .filter((line) => line !== undefined)
    .join("\n");

  const sections: CorporateReportSection[] = [
    {
      id: "exec-summary",
      heading: "Executive Summary",
      content: [
        `This ${detailLevel} corporate report was generated for request: "${prompt}" covering **${reportingPeriod}**.`,
        `It synthesises **${sortedSubs.length}** work submission(s), **${sortedDaily.length}** daily progress log(s), **${sources.researchHighlights.length}** research initiative(s), and **${github.commits.length}** GitHub commit(s) from \`${github.repoFullName || "portal"}\`.`,
        sortedSubs.length > 0
          ? `Key deliverables include: ${sortedSubs.slice(0, 4).map((s) => `"${s.title}"`).join(", ")}.`
          : "No uploaded submissions matched the selected period.",
      ].join("\n\n"),
    },
    {
      id: "background",
      heading: "Project Background and Objectives",
      content:
        uspItems.length > 0
          ? uspItems
              .map(
                (u) =>
                  `• **${u.title}** (Day ${String(u.dayNumber ?? 1).padStart(2, "0")}): ${
                    u.extractedText ? u.extractedText.slice(0, 380) : u.description
                  }`
              )
              .join("\n")
          : `NETRA-AI Enterprise Operating System coordinates product strategy, defensive cybersecurity research, and engineering execution across ${db.departments.length} departments.`,
    },
    {
      id: "scope",
      heading: "Scope of Work",
      content: `Reporting Period: **${reportingPeriod}** | Detail Level: **${detailLevel.toUpperCase()}** | Sources Indexed: ${sortedSubs.length} submissions, ${sortedDaily.length} daily logs, ${github.commits.length} commits, ${github.pullRequests.length} pull requests.`,
    },
    {
      id: "daily-activities",
      heading: "Daily Research Activities",
      content: dailyActivitiesText,
    },
    {
      id: "detailed-findings",
      heading: "Detailed Research Findings",
      content:
        docFindingsLines.length > 0
          ? docFindingsLines.join("\n\n")
          : "No extracted document findings recorded for this period yet.",
    },
    {
      id: "combined-analysis",
      heading: "Combined Analysis and Key Insights",
      content: combinedAnalysisLines.join("\n\n"),
    },
    {
      id: "technical-observations",
      heading: "Technical Observations",
      content:
        detailLevel === "technical" && technicalItems.length > 0
          ? technicalItems
              .map(
                (t) =>
                  `• **${t.title}**: ${
                    t.extractedText ? t.extractedText.slice(0, 420) : t.description
                  }`
              )
              .join("\n\n")
          : `Technical scope spans ${github.changedFiles.length} recently modified repository files and ${technicalItems.length} technical submission(s).`,
    },
    {
      id: "github-progress",
      heading: "GitHub Development Progress",
      content: githubSectionText,
    },
    {
      id: "challenges",
      heading: "Challenges and Limitations",
      content:
        blockers.length > 0
          ? blockers.map((b) => `• Reported Blocker: ${b}`).join("\n")
          : "• No critical blockers were explicitly flagged in daily reports during this period.",
    },
    {
      id: "risks-gaps",
      heading: "Risks and Knowledge Gaps",
      content: [
        "• **Unverified Assumptions:** Findings extracted from early research documents remain subject to peer review (`under_review` / `submitted`) until formally approved.",
        github.commits.length > 0
          ? "• **Test Coverage Verification:** Committed code in GitHub requires explicit QA/testing submissions to confirm runtime behaviour."
          : "• **Repository Traceability:** Ensure all deliverables include GitHub PR or commit references.",
      ].join("\n"),
    },
    {
      id: "recommendations",
      heading: "Recommendations and Next Steps",
      content: [
        "1. Review and approve pending research submissions in `/submissions` to lock verified findings.",
        "2. Link upcoming GitHub pull requests to corresponding project milestones and testing results.",
        "3. Continue tagging daily uploads with sequential Day numbers (`Day 01`, `Day 02`, ...) for longitudinal versioned reporting.",
      ].join("\n"),
    },
    {
      id: "conclusion",
      heading: "Conclusion",
      content: `${title} demonstrates measurable continuity between strategic product objectives, daily research submissions, and repository activity across ${reportingPeriod}.`,
    },
    {
      id: "references",
      heading: "Source Documents and References",
      content:
        sourceRefs.length > 0
          ? sourceRefs
              .map(
                (r, idx) =>
                  `${idx + 1}. **${r.label}** (${r.type}) — ${r.detail}${r.url ? ` · ${r.url}` : ""}`
              )
              .join("\n")
          : "No external or internal source references matched.",
    },
  ];

  return { sections, sourceRefs };
}

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const db = await hydrateDb();
  const canSeeAll =
    auth.user.isSuperAdmin || userHasPermission(auth.user, "submissions", "approve");

  const reports = (db.corporateReports || []).filter(
    (r) => canSeeAll || r.generatedBy === auth.user.id
  );
  const availableSubmissions = canSeeAll
    ? db.submissions
    : db.submissions.filter((s) => s.employeeId === auth.user.id);
  const availableDailyReports = canSeeAll
    ? db.dailyReports
    : db.dailyReports.filter((d) => d.employeeId === auth.user.id);

  return NextResponse.json({
    reports,
    availableSubmissions,
    availableDailyReports,
    departments: db.departments,
    employees: db.employees.map((e) => ({
      id: e.id,
      fullName: e.fullName,
      email: e.email,
      departmentId: e.departmentId,
    })),
    githubRepo: db.githubRepos[0]?.fullName || null,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action || "generate");
  const db = await hydrateDb();

  if (action === "generate") {
    const prompt = String(body.prompt || "").trim();
    if (!prompt) {
      return NextResponse.json({ error: "Report prompt is required." }, { status: 400 });
    }
    const detailLevel: "executive" | "technical" =
      body.detailLevel === "technical" ||
      /technical|router|code|architecture|security/i.test(prompt)
        ? "technical"
        : "executive";

    const dayFrom = body.dayFrom ? Number(body.dayFrom) : null;
    const dayTo = body.dayTo ? Number(body.dayTo) : null;
    const inferredRange = parsePromptDayRange(prompt);
    const effectiveFrom = dayFrom ?? inferredRange.dayFrom ?? null;
    const effectiveTo = dayTo ?? inferredRange.dayTo ?? null;

    const reportingPeriod =
      String(body.reportingPeriod || "").trim() ||
      (effectiveFrom && effectiveTo
        ? `Day ${String(effectiveFrom).padStart(2, "0")} – Day ${String(effectiveTo).padStart(2, "0")}`
        : effectiveTo
        ? `Until Day ${String(effectiveTo).padStart(2, "0")}`
        : "Cumulative Workspace Period");

    const title =
      String(body.title || "").trim() ||
      `NETRA-AI Corporate Report (${reportingPeriod})`;

    const sources = retrieveScopedReportSources({
      db,
      user: auth.user,
      prompt,
      dayFrom: effectiveFrom,
      dayTo: effectiveTo,
      departmentId: body.departmentId ? String(body.departmentId) : null,
      contributorId: body.contributorId ? String(body.contributorId) : null,
      includeSubmissionIds: Array.isArray(body.includeSubmissionIds)
        ? body.includeSubmissionIds.map(String)
        : undefined,
      includeDailyReportIds: Array.isArray(body.includeDailyReportIds)
        ? body.includeDailyReportIds.map(String)
        : undefined,
    });

    const includeGitHub = body.includeGitHub !== false;
    const github: GitHubActivitySnapshot = includeGitHub
      ? await fetchConnectedGitHubActivity()
      : {
          connected: false,
          repoFullName: null,
          branch: "main",
          commits: [],
          pullRequests: [],
          changedFiles: [],
          syncLogEvents: [],
          note: "GitHub data excluded by user.",
        };

    const { sections, sourceRefs } = buildSynthesizedSections({
      db,
      prompt,
      title,
      reportingPeriod,
      detailLevel,
      sources,
      github,
    });

    // Optional LLM enhancement for Executive Summary & Combined Analysis when key is active
    const llmSummary = await callReportLlm(
      "You are NETRA-AI Corporate Report Synthesizer. Write a crisp, factual 2-paragraph Executive Summary and Combined Analysis grounded strictly in the provided JSON sources and GitHub commits. Never invent facts or claim features work just because a commit exists.",
      JSON.stringify({
        prompt,
        reportingPeriod,
        submissions: sources.submissions.map((s) => ({
          day: s.dayNumber,
          title: s.title,
          description: s.description,
          facts: s.keyFacts,
        })),
        dailyReports: sources.dailyReports.map((d) => ({
          day: d.dayNumber,
          accomplishments: d.accomplishments,
          blockers: d.blockers,
        })),
        github: {
          repo: github.repoFullName,
          commits: github.commits.slice(0, 6),
          pullRequests: github.pullRequests.slice(0, 4),
        },
      })
    );
    if (llmSummary) {
      const execSec = sections.find((s) => s.id === "exec-summary");
      if (execSec) execSec.content = llmSummary;
    }

    const now = new Date().toISOString();
    const draftReport: CorporateReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      title,
      prompt,
      reportingPeriod,
      dayFrom: effectiveFrom,
      dayTo: effectiveTo,
      detailLevel,
      status: "draft",
      version: 1,
      generatedBy: auth.user.id,
      generatedByName: auth.user.fullName,
      sections,
      sourceSubmissionIds: sources.submissions.map((s) => s.id),
      sourceDailyReportIds: sources.dailyReports.map((d) => d.id),
      sourceRefs,
      githubSummary: {
        repoFullName: github.repoFullName,
        commitsCount: github.commits.length,
        prsCount: github.pullRequests.length,
        note: github.note,
      },
      followUps: [],
      createdAt: now,
      updatedAt: now,
    };

    await mutateDb((draft) => {
      appendAuditLog(draft, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "CORPORATE_REPORT_GENERATED",
        module: "ai",
        resourceId: draftReport.id,
        severity: "info",
        metadata: {
          title: draftReport.title,
          sources: sourceRefs.length,
          commits: github.commits.length,
        },
      });
    });

    return NextResponse.json({ report: draftReport });
  }

  if (action === "save" || action === "approve") {
    const incoming = body.report as CorporateReport | undefined;
    if (!incoming?.title || !Array.isArray(incoming.sections)) {
      return NextResponse.json({ error: "Valid report object is required." }, { status: 400 });
    }
    const saveAsNewVersion = Boolean(body.saveAsNewVersion);

    const saved = await mutateDb((draft) => {
      if (!draft.corporateReports) draft.corporateReports = [];
      const now = new Date().toISOString();
      const existing = draft.corporateReports.find((r) => r.id === incoming.id);

      if (existing && !saveAsNewVersion) {
        existing.title = incoming.title.trim();
        existing.reportingPeriod = incoming.reportingPeriod;
        existing.sections = incoming.sections;
        existing.status = action === "approve" ? "approved" : incoming.status || "draft";
        existing.updatedAt = now;
        return existing;
      }

      const priorVersions = draft.corporateReports.filter(
        (r) => r.title.toLowerCase() === incoming.title.trim().toLowerCase()
      );
      const nextVersion = priorVersions.length > 0
        ? Math.max(...priorVersions.map((r) => r.version)) + 1
        : incoming.version || 1;

      const created: CorporateReport = {
        ...incoming,
        id: saveAsNewVersion ? `rep-${crypto.randomUUID().slice(0, 8)}` : incoming.id,
        version: nextVersion,
        parentReportId: existing?.id || incoming.parentReportId,
        status: action === "approve" ? "approved" : "draft",
        updatedAt: now,
      };
      draft.corporateReports.unshift(created);
      appendAuditLog(draft, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: action === "approve" ? "CORPORATE_REPORT_APPROVED" : "CORPORATE_REPORT_SAVED",
        module: "ai",
        resourceId: created.id,
        severity: "info",
        metadata: { title: created.title, version: created.version },
      });
      return created;
    });

    return NextResponse.json({ report: saved }, { status: 201 });
  }

  if (action === "followup") {
    const reportId = String(body.reportId || "");
    const question = String(body.question || "").trim();
    if (!reportId || !question) {
      return NextResponse.json({ error: "Report ID and question required." }, { status: 400 });
    }
    const report = (db.corporateReports || []).find((r) => r.id === reportId);
    if (!report) {
      return NextResponse.json({ error: "Saved report not found." }, { status: 404 });
    }

    const qLower = question.toLowerCase();
    const matchedSections = report.sections.filter((s) =>
      qLower
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3)
        .some((t) => `${s.heading} ${s.content}`.toLowerCase().includes(t))
    );
    const topSections = (matchedSections.length ? matchedSections : report.sections).slice(0, 3);
    const sourcesUsed = report.sourceRefs.map((r) => r.label);

    const answer = [
      `Based on **${report.title}** (v${report.version}, ${report.reportingPeriod}):`,
      ...topSections.map((s) => `**${s.heading}:**\n${s.content.slice(0, 450)}`),
    ].join("\n\n");

    const updated = await mutateDb((draft) => {
      const target = (draft.corporateReports || []).find((r) => r.id === reportId);
      if (!target) return null;
      const entry = {
        id: `rfu-${crypto.randomUUID().slice(0, 6)}`,
        question,
        answer,
        sources: sourcesUsed,
        createdAt: new Date().toISOString(),
      };
      target.followUps.push(entry);
      return target;
    });

    return NextResponse.json({ report: updated });
  }

  if (action === "delete") {
    const reportId = String(body.reportId || "");
    const ok = await mutateDb((draft) => {
      if (!draft.corporateReports) return false;
      const idx = draft.corporateReports.findIndex((r) => r.id === reportId);
      if (idx === -1) return false;
      const target = draft.corporateReports[idx];
      if (target.generatedBy !== auth.user.id && !auth.user.isSuperAdmin && !auth.user.isAdminAccount) {
        return false;
      }
      draft.corporateReports.splice(idx, 1);
      return true;
    });
    if (!ok) return NextResponse.json({ error: "Unable to delete report." }, { status: 403 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
