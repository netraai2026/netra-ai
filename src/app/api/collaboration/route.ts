import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendAuditLog, requirePermission, requireUser, userHasPermission } from "@/lib/server/auth";
import { commitFileToConnectedGitHub } from "@/lib/server/github-sync";
import { mutateDb, readDb } from "@/lib/server/store";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const db = readDb();
  const visibleChannels = db.channels.filter(
    (c) => c.channelType === "company" || c.memberIds.includes(auth.user.id)
  );
  const channelIds = new Set(visibleChannels.map((c) => c.id));
  return NextResponse.json({
    channels: visibleChannels,
    messages: db.messages.filter((m) => channelIds.has(m.channelId)),
    meetings: db.meetings,
    researchProjects: db.researchProjects,
    courses: db.courses,
    knowledgeDocs: db.knowledgeDocs,
    challenges: db.challenges,
    badges: db.badges,
    employeeBadges: db.employeeBadges,
    recognitions: db.recognitions,
    socialPosts: db.socialPosts || [],
    assets: db.assets,
    subscriptions: db.subscriptions,
    okrs: db.okrs,
    notifications: db.notifications.filter((n) => n.recipientId === auth.user.id),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const domain = String(body.domain || "");

  // 1. NETRA Connect
  if (domain === "connect_message") {
    const channelId = String(body.channelId || "");
    const messageBody = String(body.body || "").trim();
    const attachmentName = body.attachmentName ? String(body.attachmentName).trim() : null;
    const attachmentDataUrl = body.attachmentDataUrl ? String(body.attachmentDataUrl) : null;
    if (!channelId || (!messageBody && !attachmentName)) {
      return NextResponse.json({ error: "Channel and message body or attachment required." }, { status: 400 });
    }
    const result = await mutateDb((db) => {
      const ch = db.channels.find((c) => c.id === channelId);
      if (!ch) return { ok: false as const, status: 404, error: "Channel not found." };
      if (ch.channelType !== "company" && !ch.memberIds.includes(auth.user.id)) {
        return { ok: false as const, status: 403, error: "Forbidden: not a member of this channel." };
      }
      const now = new Date().toISOString();
      const sender = db.employees.find((e) => e.id === auth.user.id);
      if (sender) sender.lastSeenAt = now;
      const msg = {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        channelId,
        senderId: auth.user.id,
        parentMessageId: body.parentMessageId ? String(body.parentMessageId) : null,
        body: messageBody || (attachmentName ? `Shared file: ${attachmentName}` : ""),
        attachmentName,
        attachmentDataUrl,
        reactions: {},
        isPinned: false,
        readBy: [auth.user.id],
        createdAt: now,
      };
      db.messages.push(msg);
      return { ok: true as const, message: msg };
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ message: result.message }, { status: 201 });
  }

  if (domain === "connect_mark_read") {
    const channelId = String(body.channelId || "");
    await mutateDb((db) => {
      const now = new Date().toISOString();
      const me = db.employees.find((e) => e.id === auth.user.id);
      if (me) me.lastSeenAt = now;
      for (const m of db.messages) {
        if (m.channelId === channelId) {
          if (!m.readBy) m.readBy = [m.senderId];
          if (!m.readBy.includes(auth.user.id)) {
            m.readBy.push(auth.user.id);
          }
        }
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (domain === "connect_presence") {
    await mutateDb((db) => {
      const me = db.employees.find((e) => e.id === auth.user.id);
      if (me) me.lastSeenAt = new Date().toISOString();
    });
    return NextResponse.json({ ok: true });
  }

  if (domain === "connect_pin") {
    const messageId = String(body.messageId || "");
    const msg = await mutateDb((db) => {
      const m = db.messages.find((x) => x.id === messageId);
      if (!m) return null;
      const ch = db.channels.find((c) => c.id === m.channelId);
      if (!ch || (ch.channelType !== "company" && !ch.memberIds.includes(auth.user.id))) {
        return null;
      }
      m.isPinned = !m.isPinned;
      return m;
    });
    if (!msg) return NextResponse.json({ error: "Message not accessible." }, { status: 404 });
    return NextResponse.json({ message: msg });
  }

  if (domain === "connect_dm") {
    const targetUserId = String(body.targetUserId || "");
    if (!targetUserId || targetUserId === auth.user.id) {
      return NextResponse.json({ error: "Select another teammate to message." }, { status: 400 });
    }
    const result = await mutateDb((db) => {
      const targetUser = db.employees.find((u) => u.id === targetUserId);
      if (!targetUser) return { ok: false as const, status: 404, error: "User not found." };
      const existing = db.channels.find(
        (c) =>
          c.channelType === "dm" &&
          c.memberIds.length === 2 &&
          c.memberIds.includes(auth.user.id) &&
          c.memberIds.includes(targetUserId)
      );
      if (existing) return { ok: true as const, channel: existing };
      const ch = {
        id: `dm-${crypto.randomUUID().slice(0, 8)}`,
        channelType: "dm" as const,
        name: `${auth.user.fullName} ↔ ${targetUser.fullName}`,
        memberIds: [auth.user.id, targetUserId],
        createdAt: new Date().toISOString(),
      };
      db.channels.push(ch);
      return { ok: true as const, channel: ch };
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ channel: result.channel }, { status: 201 });
  }

  if (domain === "connect_reaction") {
    const messageId = String(body.messageId || "");
    const emoji = String(body.emoji || "👍");
    const msg = await mutateDb((db) => {
      const m = db.messages.find((x) => x.id === messageId);
      if (!m) return null;
      const ch = db.channels.find((c) => c.id === m.channelId);
      if (!ch || (ch.channelType !== "company" && !ch.memberIds.includes(auth.user.id))) {
        return null;
      }
      const list = m.reactions[emoji] ?? [];
      if (list.includes(auth.user.id)) {
        m.reactions[emoji] = list.filter((id) => id !== auth.user.id);
      } else {
        m.reactions[emoji] = [...list, auth.user.id];
      }
      return m;
    });
    if (!msg) return NextResponse.json({ error: "Message not accessible." }, { status: 404 });
    return NextResponse.json({ message: msg });
  }

  if (domain === "connect_channel") {
    const name = String(body.name || "").trim();
    const channelType = (String(body.channelType || "group") as "dm" | "group" | "department" | "project");
    const memberIds = Array.isArray(body.memberIds) ? body.memberIds.map(String) : [];
    if (!name) return NextResponse.json({ error: "Channel name required." }, { status: 400 });
    const channel = await mutateDb((db) => {
      const ch = {
        id: `chn-${crypto.randomUUID().slice(0, 8)}`,
        channelType,
        name,
        memberIds: Array.from(new Set([auth.user.id, ...memberIds])),
        createdAt: new Date().toISOString(),
      };
      db.channels.push(ch);
      return ch;
    });
    return NextResponse.json({ channel }, { status: 201 });
  }

  // 2. Meetings
  if (domain === "meeting") {
    const title = String(body.title || "").trim();
    if (!title) return NextResponse.json({ error: "Meeting title required." }, { status: 400 });
    const meeting = await mutateDb((db) => {
      const m = {
        id: `mtg-${crypto.randomUUID().slice(0, 8)}`,
        title,
        agenda: String(body.agenda || ""),
        meetingLink: String(body.meetingLink || "https://meet.netra-ai.local/room"),
        departmentId: body.departmentId ? String(body.departmentId) : auth.user.departmentId,
        projectId: body.projectId ? String(body.projectId) : null,
        organizerId: auth.user.id,
        participantIds: Array.isArray(body.participantIds)
          ? Array.from(new Set([auth.user.id, ...body.participantIds.map(String)]))
          : [auth.user.id],
        attendanceIds: [auth.user.id],
        startsAt: String(body.startsAt || new Date(Date.now() + 3600000).toISOString()),
        endsAt: String(body.endsAt || new Date(Date.now() + 7200000).toISOString()),
        status: "scheduled" as const,
        notesMarkdown: String(body.notesMarkdown || ""),
        followUpTaskIds: [],
      };
      db.meetings.unshift(m);
      return m;
    });
    return NextResponse.json({ meeting }, { status: 201 });
  }

  if (domain === "meeting_notes") {
    const meetingId = String(body.meetingId || "");
    const notesMarkdown = String(body.notesMarkdown || "");
    const meeting = await mutateDb((db) => {
      const m = db.meetings.find((x) => x.id === meetingId);
      if (!m) return null;
      m.notesMarkdown = notesMarkdown;
      if (body.markAttended && !m.attendanceIds.includes(auth.user.id)) {
        m.attendanceIds.push(auth.user.id);
      }
      return m;
    });
    if (!meeting) return NextResponse.json({ error: "Meeting not found." }, { status: 404 });
    return NextResponse.json({ meeting });
  }

  // 3. Research Workspace
  if (domain === "research_project") {
    const title = String(body.title || "").trim();
    const objective = String(body.objective || "").trim();
    if (!title || !objective) {
      return NextResponse.json({ error: "Title and objective required." }, { status: 400 });
    }
    const proj = await mutateDb((db) => {
      const rp = {
        id: `rproj-${crypto.randomUUID().slice(0, 8)}`,
        code: `RES-2026-${String(db.researchProjects.length + 1).padStart(2, "0")}`,
        title,
        researchType: (String(body.researchType || "cybersecurity") as "cybersecurity" | "ai_ml" | "market" | "competitor" | "technical"),
        objective,
        leadId: auth.user.id,
        departmentId: auth.user.departmentId,
        status: "active" as const,
        progressPct: 10,
        findings: [],
        sources: [],
        interviews: [],
        reports: [],
        createdAt: new Date().toISOString(),
      };
      db.researchProjects.unshift(rp);
      return rp;
    });
    return NextResponse.json({ researchProject: proj }, { status: 201 });
  }

  if (domain === "research_finding") {
    const projectId = String(body.projectId || "");
    const title = String(body.title || "").trim();
    const summary = String(body.summary || "").trim();
    const uploadedFile = body.uploadedFile as { fileName?: string; base64Content?: string } | undefined;
    if (!projectId || !title || !summary) {
      return NextResponse.json({ error: "Project, title, and summary required." }, { status: 400 });
    }
    let githubSync: Awaited<ReturnType<typeof commitFileToConnectedGitHub>> | null = null;
    if (uploadedFile?.fileName && uploadedFile?.base64Content) {
      githubSync = await commitFileToConnectedGitHub({
        fileName: uploadedFile.fileName,
        base64Content: uploadedFile.base64Content,
        folder: "research",
        commitMessage: `research(${projectId}): ${title} (${uploadedFile.fileName})`,
        authorName: auth.user.fullName,
      });
    }
    const proj = await mutateDb((db) => {
      const rp = db.researchProjects.find((x) => x.id === projectId);
      if (!rp) return null;
      rp.findings.unshift({
        id: `rf-${crypto.randomUUID().slice(0, 6)}`,
        title,
        summary,
        impact: String(body.impact || "Defensive hardening"),
        authorId: auth.user.id,
        createdAt: new Date().toISOString(),
        fileName: uploadedFile?.fileName,
        fileUrl: githubSync?.fileUrl,
        commitSha: githubSync?.commitSha,
      });
      rp.progressPct = Math.min(100, rp.progressPct + 10);
      return rp;
    });
    if (!proj) return NextResponse.json({ error: "Research project not found." }, { status: 404 });
    return NextResponse.json({ researchProject: proj, githubSync });
  }

  if (domain === "social_post") {
    const postBody = String(body.body || "").trim();
    const title = body.title ? String(body.title).trim() : undefined;
    const postType = (String(body.postType || "update") as
      | "update"
      | "meeting_video"
      | "interview_video"
      | "milestone"
      | "article");
    const videoUrl = body.videoUrl ? String(body.videoUrl).trim() : undefined;
    const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : undefined;
    const tags = Array.isArray(body.tags) ? body.tags.map(String).filter(Boolean) : [];
    if (!postBody && !videoUrl && !imageUrl) {
      return NextResponse.json({ error: "Post content, video, or image is required." }, { status: 400 });
    }
    const post = await mutateDb((db) => {
      if (!db.socialPosts) db.socialPosts = [];
      const created = {
        id: `sp-${crypto.randomUUID().slice(0, 8)}`,
        authorId: auth.user.id,
        postType,
        title,
        body: postBody,
        videoUrl,
        imageUrl,
        tags,
        likes: [],
        celebrates: [],
        comments: [],
        createdAt: new Date().toISOString(),
      };
      db.socialPosts.unshift(created);
      return created;
    });
    return NextResponse.json({ post }, { status: 201 });
  }

  if (domain === "social_react") {
    const postId = String(body.postId || "");
    const reaction = body.reaction === "celebrates" ? "celebrates" : "likes";
    const post = await mutateDb((db) => {
      const p = (db.socialPosts || []).find((x) => x.id === postId);
      if (!p) return null;
      const list = p[reaction];
      if (list.includes(auth.user.id)) {
        p[reaction] = list.filter((id) => id !== auth.user.id);
      } else {
        p[reaction] = [...list, auth.user.id];
      }
      return p;
    });
    if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    return NextResponse.json({ post });
  }

  if (domain === "social_comment") {
    const postId = String(body.postId || "");
    const commentBody = String(body.body || "").trim();
    if (!postId || !commentBody) {
      return NextResponse.json({ error: "Post and comment required." }, { status: 400 });
    }
    const post = await mutateDb((db) => {
      const p = (db.socialPosts || []).find((x) => x.id === postId);
      if (!p) return null;
      p.comments.push({
        id: `spc-${crypto.randomUUID().slice(0, 6)}`,
        authorId: auth.user.id,
        body: commentBody,
        createdAt: new Date().toISOString(),
      });
      return p;
    });
    if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    return NextResponse.json({ post });
  }

  if (domain === "social_delete") {
    const postId = String(body.postId || "");
    const deleted = await mutateDb((db) => {
      if (!db.socialPosts) return false;
      const idx = db.socialPosts.findIndex((x) => x.id === postId);
      if (idx === -1) return false;
      const target = db.socialPosts[idx];
      if (target.authorId !== auth.user.id && !auth.user.isSuperAdmin && !auth.user.isAdminAccount) {
        return false;
      }
      db.socialPosts.splice(idx, 1);
      return true;
    });
    if (!deleted) return NextResponse.json({ error: "Unable to delete post." }, { status: 403 });
    return NextResponse.json({ ok: true });
  }

  // 4. Academy & Knowledge
  if (domain === "academy_create") {
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const lessonTitle = String(body.lessonTitle || "Module 1: Overview").trim();
    const lessonContent = String(body.lessonContent || "Course content.").trim();
    const departmentTrack = String(body.departmentTrack || body.track || "General").trim();
    const youtubeUrl = body.youtubeUrl ? String(body.youtubeUrl).trim() : "";
    const resourceLinks = Array.isArray(body.resourceLinks)
      ? body.resourceLinks
          .map((r: unknown) => {
            const item = r as { label?: string; url?: string };
            return item?.url ? { label: String(item.label || item.url), url: String(item.url) } : null;
          })
          .filter((x): x is { label: string; url: string } => Boolean(x))
      : [];
    if (!title) return NextResponse.json({ error: "Course title required." }, { status: 400 });
    const course = await mutateDb((db) => {
      const c = {
        id: `crs-${crypto.randomUUID().slice(0, 8)}`,
        code: `NTR-ACAD-${101 + db.courses.length}`,
        title,
        description: description || "Department training & YouTube playlist",
        track: departmentTrack,
        departmentTrack,
        youtubeUrl: youtubeUrl || undefined,
        resourceLinks,
        difficulty: (String(body.difficulty || "foundational") as "foundational" | "intermediate" | "advanced"),
        estimatedMinutes: 30,
        lessons: [{ id: `les-${crypto.randomUUID().slice(0, 6)}`, title: lessonTitle, content: lessonContent, durationMinutes: 30 }],
        quiz: [],
        enrolments: [],
      };
      db.courses.unshift(c);
      return c;
    });
    return NextResponse.json({ course }, { status: 201 });
  }

  if (domain === "academy_update") {
    const courseId = String(body.courseId || "");
    const course = await mutateDb((db) => {
      const c = db.courses.find((x) => x.id === courseId);
      if (!c) return null;
      if (body.title) c.title = String(body.title).trim();
      if (body.description !== undefined) c.description = String(body.description).trim();
      if (body.departmentTrack) {
        c.departmentTrack = String(body.departmentTrack).trim();
        c.track = c.departmentTrack;
      }
      if (body.youtubeUrl !== undefined) c.youtubeUrl = String(body.youtubeUrl).trim() || undefined;
      if (Array.isArray(body.resourceLinks)) {
        c.resourceLinks = body.resourceLinks
          .map((r: unknown) => {
            const item = r as { label?: string; url?: string };
            return item?.url ? { label: String(item.label || item.url), url: String(item.url) } : null;
          })
          .filter((x): x is { label: string; url: string } => Boolean(x));
      }
      return c;
    });
    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    return NextResponse.json({ course });
  }

  if (domain === "academy_delete") {
    const courseId = String(body.courseId || "");
    const deleted = await mutateDb((db) => {
      const idx = db.courses.findIndex((x) => x.id === courseId);
      if (idx === -1) return false;
      db.courses.splice(idx, 1);
      return true;
    });
    if (!deleted) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  if (domain === "academy_progress") {
    const courseId = String(body.courseId || "");
    const lessonId = body.lessonId ? String(body.lessonId) : null;
    const quizAnswers = Array.isArray(body.quizAnswers) ? body.quizAnswers.map(Number) : null;
    const course = await mutateDb((db) => {
      const c = db.courses.find((x) => x.id === courseId);
      if (!c) return null;
      let enr = c.enrolments.find((e) => e.employeeId === auth.user.id);
      if (!enr) {
        enr = { employeeId: auth.user.id, completedLessonIds: [] };
        c.enrolments.push(enr);
      }
      if (lessonId && !enr.completedLessonIds.includes(lessonId)) {
        enr.completedLessonIds.push(lessonId);
      }
      if (quizAnswers && c.quiz.length > 0) {
        let correct = 0;
        c.quiz.forEach((q, idx) => {
          if (quizAnswers[idx] === q.answerIndex) correct += 1;
        });
        const score = Math.round((correct / c.quiz.length) * 100);
        enr.quizScore = score;
        if (score >= 70) {
          enr.completedAt = new Date().toISOString();
          enr.certificateCode = `CERT-${c.code}-${auth.user.employeeCode}`;
        }
      }
      return c;
    });
    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
    return NextResponse.json({ course });
  }

  if (domain === "knowledge_doc") {
    const title = String(body.title || "").trim();
    const contentMarkdown = String(body.contentMarkdown || "").trim();
    if (!title || !contentMarkdown) {
      return NextResponse.json({ error: "Title and content required." }, { status: 400 });
    }
    const doc = await mutateDb((db) => {
      const d = {
        id: `kb-${crypto.randomUUID().slice(0, 8)}`,
        title,
        category: String(body.category || "Technical Guides"),
        tags: Array.isArray(body.tags) ? body.tags.map(String) : ["internal"],
        contentMarkdown,
        version: 1,
        departmentId: auth.user.departmentId,
        authorId: auth.user.id,
        isPublished: true,
        updatedAt: new Date().toISOString(),
      };
      db.knowledgeDocs.unshift(d);
      return d;
    });
    return NextResponse.json({ document: doc }, { status: 201 });
  }

  // 5. Quests & Spotlight
  if (domain === "quest_submit") {
    const challengeId = String(body.challengeId || "");
    const submissionText = String(body.submissionText || "").trim();
    if (!challengeId || !submissionText) {
      return NextResponse.json({ error: "Challenge and submission text required." }, { status: 400 });
    }
    const ch = await mutateDb((db) => {
      const target = db.challenges.find((c) => c.id === challengeId);
      if (!target) return null;
      target.submissions.push({
        id: `qsub-${crypto.randomUUID().slice(0, 6)}`,
        employeeId: auth.user.id,
        submissionText,
        status: "verified",
        submittedAt: new Date().toISOString(),
      });
      return target;
    });
    if (!ch) return NextResponse.json({ error: "Challenge not found." }, { status: 404 });
    return NextResponse.json({ challenge: ch });
  }

  if (domain === "quest_create") {
    const perm = await requirePermission("quests", "manage");
    if (!perm.ok) return perm.response;
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    if (!title || !description) {
      return NextResponse.json({ error: "Title and description required." }, { status: 400 });
    }
    const challenge = await mutateDb((db) => {
      const c = {
        id: `chal-${crypto.randomUUID().slice(0, 8)}`,
        title,
        description,
        category: "technical_learning" as const,
        cadence: (String(body.cadence || "weekly") as "daily" | "weekly" | "monthly"),
        points: Number(body.points || 50),
        isActive: true,
        submissions: [],
      };
      db.challenges.unshift(c);
      return c;
    });
    return NextResponse.json({ challenge }, { status: 201 });
  }

  if (domain === "spotlight_nominate") {
    const nomineeId = String(body.nomineeId || "");
    const title = String(body.title || "").trim();
    const narrative = String(body.narrative || "").trim();
    if (!nomineeId || !title || !narrative) {
      return NextResponse.json({ error: "Nominee, title, and narrative required." }, { status: 400 });
    }
    const rec = await mutateDb((db) => {
      const r = {
        id: `rec-${crypto.randomUUID().slice(0, 8)}`,
        category: (String(body.category || "innovation_highlight") as "employee_of_the_week" | "best_research" | "best_technical" | "best_teamwork" | "innovation_highlight" | "project_milestone"),
        nomineeId,
        title,
        narrative,
        nominatedBy: auth.user.id,
        approvalStatus: "pending" as const,
        createdAt: new Date().toISOString(),
      };
      db.recognitions.unshift(r);
      return r;
    });
    return NextResponse.json({ recognition: rec }, { status: 201 });
  }

  if (domain === "spotlight_approve") {
    if (!userHasPermission(auth.user, "spotlight", "approve") && !auth.user.isSuperAdmin) {
      return NextResponse.json({ error: "Forbidden: requires spotlight:approve" }, { status: 403 });
    }
    const id = String(body.id || "");
    const status = body.status === "rejected" ? "rejected" : "approved";
    const rec = await mutateDb((db) => {
      const r = db.recognitions.find((x) => x.id === id);
      if (!r) return null;
      r.approvalStatus = status;
      r.approvedBy = auth.user.id;
      if (status === "approved") r.publishedAt = new Date().toISOString();
      return r;
    });
    if (!rec) return NextResponse.json({ error: "Nomination not found." }, { status: 404 });
    return NextResponse.json({ recognition: rec });
  }

  // 6. Assets, Subscriptions & OKRs
  if (domain === "asset_create") {
    const perm = await requirePermission("assets", "create");
    if (!perm.ok) return perm.response;
    const asset = await mutateDb((db) => {
      const a = {
        id: `ast-${crypto.randomUUID().slice(0, 8)}`,
        assetTag: String(body.assetTag || `NTR-AST-${db.assets.length + 10}`),
        name: String(body.name || "Enterprise Hardware Asset"),
        category: (String(body.category || "laptop") as "laptop" | "computer" | "networking" | "research_equipment" | "software_licence" | "cloud_subscription" | "other"),
        assignedTo: body.assignedTo ? String(body.assignedTo) : null,
        departmentId: body.departmentId ? String(body.departmentId) : null,
        purchaseDate: new Date().toISOString().slice(0, 10),
        cost: Number(body.cost || 0),
        warrantyExpires: String(body.warrantyExpires || "2028-12-31"),
        status: "active" as const,
      };
      db.assets.unshift(a);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "ASSET_REGISTERED",
        module: "assets",
        resourceId: a.id,
        severity: "info",
        metadata: { assetTag: a.assetTag },
      });
      return a;
    });
    return NextResponse.json({ asset }, { status: 201 });
  }

  if (domain === "okr_create") {
    const okr = await mutateDb((db) => {
      const o = {
        id: `okr-${crypto.randomUUID().slice(0, 8)}`,
        scope: (String(body.scope || "department") as "company" | "department" | "project" | "individual"),
        title: String(body.title || "Untitled Objective"),
        quarter: String(body.quarter || "Q4 2026"),
        ownerId: auth.user.id,
        departmentId: auth.user.departmentId,
        progressPct: 0,
        status: "on_track" as const,
        keyResults: Array.isArray(body.keyResults)
          ? body.keyResults.map((k: { title: string; targetValue: number; unit: string }) => ({
              id: `kr-${crypto.randomUUID().slice(0, 6)}`,
              title: String(k.title || "Key Result"),
              currentValue: 0,
              targetValue: Number(k.targetValue || 100),
              unit: String(k.unit || "%"),
            }))
          : [],
      };
      db.okrs.unshift(o);
      return o;
    });
    return NextResponse.json({ okr }, { status: 201 });
  }

  if (domain === "notification_read") {
    const id = body.id ? String(body.id) : null;
    await mutateDb((db) => {
      for (const n of db.notifications) {
        if (n.recipientId === auth.user.id && (!id || n.id === id)) {
          n.isRead = true;
        }
      }
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported collaboration action." }, { status: 400 });
}
