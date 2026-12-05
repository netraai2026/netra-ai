import crypto from "crypto";
import { NetraDatabase } from "@/lib/types";
import { mutateDb, readDb } from "@/lib/server/store";

export interface GitHubConnectionSecrets {
  token: string;
  repoFullName: string;
  branch: string;
}

export function getStoredGitHubConnection(db: NetraDatabase): {
  connected: boolean;
  repoFullName: string | null;
  branch: string;
  hasToken: boolean;
} {
  const repo = db.githubRepos[0];
  const token =
    process.env.GITHUB_TOKEN?.trim() ||
    (db.portalConfig as unknown as { githubTokenSecret?: string }).githubTokenSecret?.trim() ||
    "";
  return {
    connected: Boolean(repo && token),
    repoFullName: repo?.fullName || null,
    branch: repo?.defaultBranch || "main",
    hasToken: Boolean(token),
  };
}

export async function commitFileToConnectedGitHub(params: {
  fileName: string;
  base64Content: string;
  folder: string;
  commitMessage: string;
  authorName: string;
}): Promise<{
  committed: boolean;
  commitSha?: string;
  fileUrl?: string;
  repoFullName?: string;
  note: string;
}> {
  const db = readDb();
  const repo = db.githubRepos[0];
  const token =
    process.env.GITHUB_TOKEN?.trim() ||
    (db.portalConfig as unknown as { githubTokenSecret?: string }).githubTokenSecret?.trim() ||
    "";

  if (!repo || !token) {
    return {
      committed: false,
      note: "No GitHub repository/token connected yet — saved inside NETRA-AI portal.",
    };
  }

  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const datePrefix = new Date().toISOString().slice(0, 10);
  const filePath = `${params.folder}/${datePrefix}-${crypto.randomUUID().slice(0, 6)}-${safeName}`;
  const apiUrl = `https://api.github.com/repos/${repo.fullName}/contents/${filePath}`;

  try {
    const res = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "NETRA-AI-Enterprise-OS",
      },
      body: JSON.stringify({
        message: `${params.commitMessage} (uploaded by ${params.authorName})`,
        content: params.base64Content,
        branch: repo.defaultBranch || "main",
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      await mutateDb((draft) => {
        draft.githubSyncLogs.unshift({
          id: `ghlog-${crypto.randomUUID().slice(0, 8)}`,
          repository: repo.fullName,
          eventType: "FILE_COMMIT",
          status: "failed",
          details: `HTTP ${res.status}: ${errText.slice(0, 160)}`,
          createdAt: new Date().toISOString(),
        });
      });
      return {
        committed: false,
        repoFullName: repo.fullName,
        note: `GitHub upload returned HTTP ${res.status}. Saved in portal.`,
      };
    }

    const json = (await res.json()) as {
      content?: { html_url?: string; path?: string };
      commit?: { sha?: string; html_url?: string };
    };
    const sha = json.commit?.sha || "";
    const fileUrl = json.content?.html_url || json.commit?.html_url || "";

    await mutateDb((draft) => {
      const target = draft.githubRepos.find((r) => r.id === repo.id);
      if (target) {
        target.lastCommitSha = sha.slice(0, 7);
        target.lastSyncedAt = new Date().toISOString();
        target.syncStatus = "synced";
      }
      draft.githubSyncLogs.unshift({
        id: `ghlog-${crypto.randomUUID().slice(0, 8)}`,
        repository: repo.fullName,
        eventType: "FILE_COMMIT",
        status: "success",
        details: `Committed ${filePath} (${sha.slice(0, 7)})`,
        createdAt: new Date().toISOString(),
      });
    });

    return {
      committed: true,
      commitSha: sha.slice(0, 7),
      fileUrl,
      repoFullName: repo.fullName,
      note: `Committed to ${repo.fullName} (${sha.slice(0, 7)})`,
    };
  } catch (err) {
    return {
      committed: false,
      repoFullName: repo.fullName,
      note: err instanceof Error ? err.message : "Network error committing to GitHub.",
    };
  }
}
