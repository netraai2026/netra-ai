import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendAuditLog, requirePermission, requireUser } from "@/lib/server/auth";
import { fetchConnectedGitHubActivity, getStoredGitHubConnection } from "@/lib/server/github-sync";
import { hydrateDb, mutateDb, readDb } from "@/lib/server/store";

export async function GET() {
  await hydrateDb();
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const db = readDb();
  const conn = getStoredGitHubConnection(db);
  const liveActivity = conn.connected ? await fetchConnectedGitHubActivity() : null;
  return NextResponse.json({
    config: {
      configured: conn.connected,
      hasToken: conn.hasToken,
      repoFullName: conn.repoFullName,
      branch: conn.branch,
      hasWebhookSecret: Boolean(process.env.GITHUB_WEBHOOK_SECRET?.trim()),
    },
    repositories: db.githubRepos,
    syncLogs: db.githubSyncLogs,
    liveActivity,
  });
}

function parseGitHubRepoFullName(raw: string): string | null {
  const trimmed = raw.trim().replace(/\.git$/i, "");
  if (!trimmed) return null;
  if (trimmed.includes("github.com")) {
    try {
      const normalized = trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
      const url = new URL(normalized);
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0]}/${parts[1]}`;
      }
    } catch {
      return null;
    }
  }
  const parts = trimmed.split("/").filter(Boolean);
  if (parts.length === 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  return null;
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("github", "manage");
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => ({}))) as {
    fullName?: string;
    repoUrl?: string;
    branch?: string;
    githubToken?: string;
    projectId?: string;
  };
  const repoFull = parseGitHubRepoFullName(body.repoUrl || body.fullName || "");
  if (!repoFull) {
    return NextResponse.json(
      { error: "Enter a valid GitHub repository link (e.g. https://github.com/owner/repo) or owner/repo." },
      { status: 400 }
    );
  }

  const db = await hydrateDb();
  const token =
    body.githubToken?.trim() ||
    process.env.GITHUB_TOKEN?.trim() ||
    (db.portalConfig as unknown as { githubTokenSecret?: string }).githubTokenSecret?.trim() ||
    "";

  if (!token) {
    return NextResponse.json(
      {
        error:
          "A GitHub Personal Access Token (with Contents: Read & Write) or server GITHUB_TOKEN is required to connect and push files to your repository.",
      },
      { status: 400 }
    );
  }

  // Verify real repository access on GitHub
  const ghRes = await fetch(`https://api.github.com/repos/${repoFull}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "NETRA-AI-Enterprise-OS",
    },
  });

  if (!ghRes.ok) {
    const errText = await ghRes.text().catch(() => "");
    return NextResponse.json(
      {
        error: `GitHub verification failed (HTTP ${ghRes.status}): ${errText.slice(0, 140)}`,
      },
      { status: 400 }
    );
  }

  const ghData = (await ghRes.json()) as {
    full_name: string;
    default_branch?: string;
    private?: boolean;
  };

  const targetBranch = body.branch?.trim() || ghData.default_branch || "main";

  await mutateDb((draft) => {
    // Store token strictly on server-side config if provided by admin
    if (body.githubToken?.trim()) {
      (draft.portalConfig as unknown as { githubTokenSecret?: string }).githubTokenSecret =
        body.githubToken.trim();
    }

    const existing = draft.githubRepos.find((r) => r.fullName === ghData.full_name);
    const repoObj = {
      id: existing?.id || `ghr-${crypto.randomUUID().slice(0, 8)}`,
      fullName: ghData.full_name,
      defaultBranch: targetBranch,
      isPrivate: Boolean(ghData.private),
      projectId: body.projectId || null,
      lastCommitSha: existing?.lastCommitSha || "",
      lastSyncedAt: new Date().toISOString(),
      syncStatus: "synced" as const,
      branches: [{ name: targetBranch, sha: "head", protected: true }],
      pullRequests: existing?.pullRequests || [],
      issues: existing?.issues || [],
    };
    draft.githubRepos = [repoObj, ...draft.githubRepos.filter((r) => r.fullName !== ghData.full_name)];

    draft.githubSyncLogs.unshift({
      id: `ghlog-${crypto.randomUUID().slice(0, 8)}`,
      repository: ghData.full_name,
      eventType: "REPO_CONNECTED",
      status: "success",
      details: `Connected ${ghData.full_name} (branch: ${targetBranch}) for automatic submission & research commits`,
      createdAt: new Date().toISOString(),
    });

    appendAuditLog(draft, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "GITHUB_REPOSITORY_CONNECTED",
      module: "github",
      severity: "info",
      metadata: { repository: ghData.full_name, branch: targetBranch },
    });
  });

  return NextResponse.json({
    ok: true,
    message: `Connected ${ghData.full_name} (${targetBranch}). Uploaded submissions & research files will now push directly to this repo!`,
  });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("github", "manage");
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id")?.trim();

  await mutateDb((draft) => {
    const removedNames = id
      ? draft.githubRepos.filter((r) => r.id === id).map((r) => r.fullName)
      : draft.githubRepos.map((r) => r.fullName);

    if (id) {
      draft.githubRepos = draft.githubRepos.filter((r) => r.id !== id);
    } else {
      draft.githubRepos = [];
    }

    if (draft.githubRepos.length === 0) {
      delete (draft.portalConfig as unknown as { githubTokenSecret?: string }).githubTokenSecret;
    }

    draft.githubSyncLogs.unshift({
      id: `ghlog-${crypto.randomUUID().slice(0, 8)}`,
      repository: removedNames.join(", ") || "connected-repo",
      eventType: "REPO_DISCONNECTED",
      status: "success",
      details: `Disconnected repository (${removedNames.join(", ") || "all"})`,
      createdAt: new Date().toISOString(),
    });

    appendAuditLog(draft, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "GITHUB_REPOSITORY_DISCONNECTED",
      module: "github",
      severity: "warning",
      metadata: { repositories: removedNames },
    });
  });

  return NextResponse.json({ ok: true, message: "GitHub repository disconnected." });
}
