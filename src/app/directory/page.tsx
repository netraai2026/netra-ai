"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Camera,
  ExternalLink,
  FileText,
  Film,
  Flame,
  Globe,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  Network,
  Newspaper,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  Shield,
  Sparkles,
  ThumbsUp,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import {
  PageTransition,
  SkeletonBlock,
  SpotlightCard,
  StatusBadge,
} from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { PublicUser, SocialPost } from "@/lib/types";

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "N"
  );
}

function getRelativeTime(iso: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return `${Math.floor(diffSec / 86400)}d`;
}

function getEmbedUrl(url?: string): string | null {
  if (!url || url.startsWith("data:")) return null;
  try {
    const u = new URL(url.trim());
    const listId = u.searchParams.get("list");
    if (listId) return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}`;
    const vid =
      u.searchParams.get("v") ||
      (u.hostname.includes("youtu.be") ? u.pathname.replace("/", "") : "");
    if (vid) return `https://www.youtube.com/embed/${encodeURIComponent(vid)}`;
    if (u.hostname.includes("loom.com") && u.pathname.includes("/share/")) {
      return `https://www.loom.com/embed/${u.pathname.split("/share/")[1]}`;
    }
  } catch {
    return null;
  }
  return null;
}

function Avatar({ user, size = "md" }: { user?: PublicUser | null; size?: "sm" | "md" | "lg" | "xl" }) {
  const cls =
    size === "xl"
      ? "w-24 h-24 text-2xl"
      : size === "lg"
      ? "w-16 h-16 text-lg"
      : size === "sm"
      ? "w-8 h-8 text-[11px]"
      : "w-11 h-11 text-[13px]";

  if (user?.avatarUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={user.avatarUrl}
        alt={user.fullName}
        className={`${cls} rounded-full object-cover border-2 border-[#1B1F23] ring-1 ring-white/20 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${cls} rounded-full bg-gradient-to-br from-[#0A66C2] via-[#1B3A5C] to-[#17171D] border-2 border-[#1B1F23] ring-1 ring-white/20 flex items-center justify-center font-display font-bold text-white shrink-0`}
    >
      {getInitials(user?.fullName || "N")}
    </div>
  );
}

export default function DirectoryAndNetworkPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [tab, setTab] = useState<"feed" | "network" | "videos" | "org">("feed");
  const [feedFilter, setFeedFilter] = useState<"all" | "videos" | "milestones">("all");
  const [tagFilter, setTagFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [selectedMember, setSelectedMember] = useState<PublicUser | null>(null);

  // LinkedIn Composer state
  const [postType, setPostType] = useState<SocialPost["postType"]>("update");
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");
  const [postTags, setPostTags] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [showMediaInputs, setShowMediaInputs] = useState(false);
  const [posting, setPosting] = useState(false);

  // Comments state
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentText, setCommentText] = useState<Record<string, string>>({});

  const posts = useMemo(() => data?.socialPosts || [], [data?.socialPosts]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) {
      for (const t of p.tags) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag]) => tag);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (
        feedFilter === "videos" &&
        p.postType !== "meeting_video" &&
        p.postType !== "interview_video" &&
        !p.videoUrl
      ) {
        return false;
      }
      if (feedFilter === "milestones" && p.postType !== "milestone") {
        return false;
      }
      if (tagFilter && !p.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase())) {
        return false;
      }
      if (q) {
        const matchText =
          p.body.toLowerCase().includes(q) ||
          (p.title || "").toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchText) return false;
      }
      return true;
    });
  }, [posts, feedFilter, tagFilter, search]);

  const videoPosts = useMemo(
    () =>
      posts.filter(
        (p) => p.postType === "meeting_video" || p.postType === "interview_video" || Boolean(p.videoUrl)
      ),
    [posts]
  );

  const filteredEmployees = useMemo(() => {
    if (!data) return [];
    const q = search.toLowerCase();
    return data.employees.filter((e) => {
      if (deptFilter !== "all" && e.departmentId !== deptFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.headline || "").toLowerCase().includes(q) ||
        (e.designationTitle || "").toLowerCase().includes(q) ||
        e.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [data, search, deptFilter]);

  const orgRoots = useMemo(() => {
    if (!data) return [];
    return data.employees.filter((e) => !e.reportingManagerId);
  }, [data]);

  const myImpressions = useMemo(() => {
    if (!data) return 0;
    return posts
      .filter((p) => p.authorId === data.user.id)
      .reduce((sum, p) => sum + p.likes.length * 12 + p.celebrates.length * 18 + p.comments.length * 15 + 24, 0);
  }, [posts, data]);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("Image must be under 2 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  function handleVideoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify("Uploaded video must be under 4 MB (or paste a YouTube/Loom link for larger recordings).", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setVideoUrl(String(reader.result || ""));
      if (postType === "update") setPostType("meeting_video");
    };
    reader.readAsDataURL(file);
  }

  async function publishPost(e: React.FormEvent) {
    e.preventDefault();
    if (!postBody.trim() && !videoUrl.trim() && !imageUrl.trim()) return;
    setPosting(true);
    try {
      const tags = postTags
        .split(/[,\s]+/)
        .map((t) => t.replace(/^#/, "").trim())
        .filter(Boolean);
      const res = await fetch("/api/collaboration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "social_post",
          postType,
          title: postTitle.trim() || undefined,
          body: postBody.trim(),
          videoUrl: videoUrl.trim() || undefined,
          imageUrl: imageUrl.trim() || undefined,
          tags,
        }),
      });
      if (!res.ok) {
        notify("Unable to publish post.", "error");
        return;
      }
      setPostTitle("");
      setPostBody("");
      setPostTags("");
      setVideoUrl("");
      setImageUrl("");
      setShowMediaInputs(false);
      setPostType("update");
      notify("Published to NETRA Network!", "success");
      await reload();
    } finally {
      setPosting(false);
    }
  }

  async function toggleReaction(postId: string, reaction: "likes" | "celebrates") {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "social_react", postId, reaction }),
    });
    await reload();
  }

  async function addComment(postId: string, e: React.FormEvent) {
    e.preventDefault();
    const txt = (commentText[postId] || "").trim();
    if (!txt) return;
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "social_comment", postId, body: txt }),
    });
    if (res.ok) {
      setCommentText((p) => ({ ...p, [postId]: "" }));
      await reload();
    }
  }

  async function deletePost(postId: string) {
    if (!window.confirm("Delete this post?")) return;
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "social_delete", postId }),
    });
    if (res.ok) {
      notify("Post removed.", "success");
      await reload();
    }
  }

  function renderPostCard(post: SocialPost) {
    if (!data) return null;
    const author = data.employees.find((e) => e.id === post.authorId);
    const embed = getEmbedUrl(post.videoUrl);
    const liked = post.likes.includes(data.user.id);
    const celebrated = post.celebrates.includes(data.user.id);
    const totalReactions = post.likes.length + post.celebrates.length;
    const canDelete =
      post.authorId === data.user.id || data.user.isSuperAdmin || data.user.isAdminAccount;
    const typeLabel =
      post.postType === "meeting_video"
        ? "Meeting Recording"
        : post.postType === "interview_video"
        ? "Interview Video"
        : post.postType === "milestone"
        ? "Milestone"
        : post.postType === "article"
        ? "Article"
        : "Post";

    return (
      <div
        key={post.id}
        className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 shadow-xl overflow-hidden transition-all hover:border-white/20"
      >
        <div className="p-4 sm:p-5 space-y-3">
          {/* LinkedIn Author Header */}
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => author && setSelectedMember(author)}
              className="flex items-start gap-3 text-left group"
            >
              <Avatar user={author} size="md" />
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {author?.isSuperAdmin && (
                    <span className="px-1.5 py-0.5 rounded bg-[#D7193F]/20 border border-[#D7193F]/50 text-[9.5px] font-mono font-bold text-[#FF8A9E]">
                      FOUNDER
                    </span>
                  )}
                  <span className="font-display font-semibold text-[14.5px] text-white group-hover:text-[#70B5F9] group-hover:underline transition-colors">
                    {author?.fullName || "NETRA Member"}
                  </span>
                  {!author?.isSuperAdmin && author?.isAdminAccount && (
                    <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-[9.5px] font-mono text-[#BFC2C7]">
                      ADMIN
                    </span>
                  )}
                  <span className="text-[11.5px] text-[#9CA3AF]">· 1st</span>
                </div>
                <div className="text-[12px] text-[#9CA3AF] line-clamp-1">
                  {author?.headline || `${author?.designationTitle || "Member"} · ${author?.departmentName || "NETRA-AI"}`}
                </div>
                <div className="text-[11px] text-[#7D8590] flex items-center gap-1 mt-0.5">
                  <span>{getRelativeTime(post.createdAt)}</span>
                  <span>·</span>
                  <Globe className="w-3 h-3" />
                  <span>NETRA-AI</span>
                </div>
              </div>
            </button>
            <div className="flex items-center gap-2">
              <StatusBadge
                label={typeLabel}
                tone={
                  post.postType === "meeting_video" || post.postType === "interview_video"
                    ? "crimson"
                    : post.postType === "milestone"
                    ? "success"
                    : "titanium"
                }
              />
              {canDelete && (
                <button
                  type="button"
                  onClick={() => deletePost(post.id)}
                  className="p-1.5 rounded-lg text-[#929292] hover:text-[#FF8A9E] hover:bg-[#260D14]"
                  title="Delete post"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {post.title && <h3 className="font-display text-[16px] font-bold text-white">{post.title}</h3>}
          {post.body && (
            <p className="text-[13.5px] text-[#E5E7EB] whitespace-pre-wrap leading-relaxed">
              {post.body}
            </p>
          )}

          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                  className="text-[12px] font-medium text-[#70B5F9] hover:underline"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Full-bleed LinkedIn Media */}
        {post.videoUrl && (
          <div className="border-y border-white/10 bg-black">
            {embed ? (
              <div className="aspect-video w-full">
                <iframe
                  src={embed}
                  title={post.title || "NETRA Video"}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : post.videoUrl.startsWith("data:video/") || /\.(mp4|webm|ogg)(\?|$)/i.test(post.videoUrl) ? (
              <video src={post.videoUrl} controls className="w-full max-h-[420px]" />
            ) : (
              <a
                href={post.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-4 text-[13px] text-white hover:bg-[#17171D]"
              >
                <span className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-[#0A66C2]" /> Watch Video Recording
                </span>
                <ExternalLink className="w-4 h-4 text-[#929292]" />
              </a>
            )}
          </div>
        )}

        {post.imageUrl && (
          <div className="border-y border-white/10 bg-black/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.imageUrl} alt={post.title || "Post attachment"} className="w-full max-h-[440px] object-contain" />
          </div>
        )}

        {/* LinkedIn Social Proof + 4-Button Action Bar */}
        <div className="px-4 sm:px-5 pb-3 pt-2.5 space-y-2">
          {(totalReactions > 0 || post.comments.length > 0) && (
            <div className="flex items-center justify-between text-[11.5px] text-[#9CA3AF] pb-2 border-b border-white/10">
              <div className="flex items-center gap-1.5">
                {post.likes.length > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#0A66C2] text-white inline-flex items-center justify-center">
                    <ThumbsUp className="w-2.5 h-2.5" />
                  </span>
                )}
                {post.celebrates.length > 0 && (
                  <span className="w-4 h-4 rounded-full bg-amber-500 text-black inline-flex items-center justify-center">
                    <Flame className="w-2.5 h-2.5" />
                  </span>
                )}
                <span>{totalReactions > 0 ? `${totalReactions} reactions` : ""}</span>
              </div>
              <button
                type="button"
                onClick={() => setOpenComments((p) => ({ ...p, [post.id]: !p[post.id] }))}
                className="hover:text-[#70B5F9] hover:underline"
              >
                {post.comments.length} {post.comments.length === 1 ? "comment" : "comments"}
              </button>
            </div>
          )}

          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => toggleReaction(post.id, "likes")}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12.5px] font-medium transition-colors ${
                liked
                  ? "text-[#70B5F9] bg-[#0A66C2]/15"
                  : "text-[#B0B7C0] hover:bg-white/5 hover:text-white"
              }`}
            >
              <ThumbsUp className="w-4 h-4" /> <span>Like</span>
            </button>
            <button
              type="button"
              onClick={() => toggleReaction(post.id, "celebrates")}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12.5px] font-medium transition-colors ${
                celebrated
                  ? "text-amber-300 bg-amber-500/15"
                  : "text-[#B0B7C0] hover:bg-white/5 hover:text-white"
              }`}
            >
              <Flame className="w-4 h-4" /> <span>Celebrate</span>
            </button>
            <button
              type="button"
              onClick={() => setOpenComments((p) => ({ ...p, [post.id]: !p[post.id] }))}
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12.5px] font-medium text-[#B0B7C0] hover:bg-white/5 hover:text-white transition-colors"
            >
              <MessageCircle className="w-4 h-4" /> <span>Comment</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(window.location.href);
                notify("Link copied to clipboard!", "success");
              }}
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12.5px] font-medium text-[#B0B7C0] hover:bg-white/5 hover:text-white transition-colors"
            >
              <Share2 className="w-4 h-4" /> <span>Share</span>
            </button>
          </div>

          {openComments[post.id] && (
            <div className="pt-2.5 space-y-2.5 border-t border-white/10">
              <form onSubmit={(e) => addComment(post.id, e)} className="flex items-center gap-2">
                <Avatar user={data.user} size="sm" />
                <input
                  value={commentText[post.id] || ""}
                  onChange={(e) => setCommentText((p) => ({ ...p, [post.id]: e.target.value }))}
                  placeholder="Add a comment..."
                  className="flex-1 bg-[#121417] border border-white/15 rounded-full px-3.5 py-1.5 text-[12.5px] text-white focus:outline-none focus:border-[#70B5F9]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-[12px] font-semibold"
                >
                  Post
                </button>
              </form>
              {post.comments.map((c) => {
                const cAuth = data.employees.find((e) => e.id === c.authorId);
                return (
                  <div key={c.id} className="flex items-start gap-2.5">
                    <Avatar user={cAuth} size="sm" />
                    <div className="flex-1 rounded-xl bg-[#121417] border border-white/10 px-3 py-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-white flex items-center gap-1.5">
                          {cAuth?.isSuperAdmin && (
                            <span className="px-1 py-0.5 rounded bg-[#D7193F]/20 text-[9px] font-mono text-[#FF8A9E]">
                              FOUNDER
                            </span>
                          )}
                          {cAuth?.fullName || "Member"}
                        </span>
                        <span className="font-mono text-[#7D8590]">{getRelativeTime(c.createdAt)}</span>
                      </div>
                      <p className="text-[12.5px] text-[#D1D5DB] mt-0.5">{c.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  function renderOrgNode(emp: PublicUser, depth = 0): React.ReactNode {
    const reports = (data?.employees || []).filter((e) => e.reportingManagerId === emp.id);
    return (
      <div key={emp.id} className={depth > 0 ? "ml-6 pl-4 border-l border-[#BFC2C7]/20 mt-3" : "mt-3"}>
        <div
          onClick={() => setSelectedMember(emp)}
          className="cursor-pointer rounded-xl bg-[#121215] border border-[#BFC2C7]/15 hover:border-[#0A66C2]/60 p-3.5 inline-flex items-center gap-3 min-w-[260px]"
        >
          <Avatar user={emp} size="sm" />
          <div>
            <div className="text-[13px] font-semibold text-white flex items-center gap-1.5">
              {emp.isSuperAdmin && (
                <span className="px-1 py-0.5 rounded bg-[#D7193F]/20 text-[9px] font-mono text-[#FF8A9E]">
                  FOUNDER
                </span>
              )}
              <span>{emp.fullName}</span>
            </div>
            <div className="text-[11px] text-[#929292]">
              {emp.designationTitle || "Member"} · {emp.departmentName || "NETRA-AI"}
            </div>
          </div>
        </div>
        {reports.map((r) => renderOrgNode(r, depth + 1))}
      </div>
    );
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <PageTransition className="space-y-5">
          {/* 200% LinkedIn Sticky Top Navbar */}
          <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-3 flex-1 min-w-[240px]">
              <div className="w-9 h-9 rounded-lg bg-[#0A66C2] text-white font-display font-black text-[18px] flex items-center justify-center shrink-0 shadow">
                in
              </div>
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search people, posts, videos, or skills..."
                  className="w-full bg-[#121417] border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-[12.5px] text-white placeholder-[#8B949E] focus:outline-none focus:border-[#0A66C2]"
                />
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              {(
                [
                  { key: "feed", label: "Home", icon: Home },
                  { key: "network", label: "My Network", icon: Users },
                  { key: "videos", label: "Videos", icon: Video },
                  { key: "org", label: "Org Chart", icon: Network },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    className={`flex flex-col items-center px-3 py-1.5 rounded-lg text-[11px] transition-colors border-b-2 ${
                      active
                        ? "text-white border-white bg-white/5 font-semibold"
                        : "text-[#9CA3AF] border-transparent hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-0.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedMember(data.user)}
                className="flex flex-col items-center px-3 py-1.5 rounded-lg text-[11px] text-[#9CA3AF] hover:text-white"
              >
                <Avatar user={data.user} size="sm" />
                <span className="mt-0.5">Me</span>
              </button>
            </div>
          </div>

          {tab === "feed" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Rail: LinkedIn Profile Mini-Card & Hashtags */}
              <div className="lg:col-span-3 space-y-4">
                <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 overflow-hidden shadow-xl">
                  <div className="h-16 bg-gradient-to-r from-[#0A66C2] via-[#27112B] to-[#D7193F]" />
                  <div className="px-4 pb-4 -mt-9 space-y-3">
                    <Avatar user={data.user} size="lg" />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {data.user.isSuperAdmin && (
                          <span className="px-1.5 py-0.5 rounded bg-[#D7193F]/20 border border-[#D7193F]/50 text-[9.5px] font-mono font-bold text-[#FF8A9E]">
                            FOUNDER
                          </span>
                        )}
                        <span className="font-display font-bold text-white text-[15px]">{data.user.fullName}</span>
                      </div>
                      <div className="text-[12px] text-[#9CA3AF] mt-0.5">
                        {data.user.headline || `${data.user.designationTitle || "Member"} · ${data.user.departmentName || "NETRA-AI"}`}
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-white/10 space-y-1.5 text-[12px] text-[#9CA3AF]">
                      <div className="flex justify-between">
                        <span>Post impressions</span>
                        <span className="font-mono font-semibold text-[#70B5F9]">{myImpressions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Network connections</span>
                        <span className="font-mono font-semibold text-[#70B5F9]">{data.employees.length}</span>
                      </div>
                    </div>
                    <Link
                      href="/profile"
                      className="block w-full text-center py-1.5 rounded-full bg-[#0A66C2]/15 hover:bg-[#0A66C2]/30 border border-[#0A66C2]/50 text-[12px] font-semibold text-[#70B5F9] transition-colors"
                    >
                      Edit Profile & Photo
                    </Link>
                  </div>
                </div>

                {allTags.length > 0 && (
                  <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 p-4 space-y-2.5 shadow-xl">
                    <div className="text-[12px] font-semibold text-white">Trending Topics</div>
                    <div className="flex flex-wrap gap-1.5">
                      {allTags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                          className={`px-2.5 py-1 rounded-full text-[11.5px] border ${
                            tagFilter === tag
                              ? "bg-[#0A66C2] border-[#0A66C2] text-white"
                              : "bg-[#121417] border-white/10 text-[#70B5F9] hover:border-[#70B5F9]"
                          }`}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Center Column: LinkedIn Composer + Feed */}
              <div className="lg:col-span-6 space-y-4">
                <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 p-4 space-y-3 shadow-xl">
                  <form onSubmit={publishPost} className="space-y-3">
                    <div className="flex items-start gap-3">
                      <Avatar user={data.user} size="md" />
                      <div className="flex-1 space-y-2">
                        {postType !== "update" && (
                          <input
                            value={postTitle}
                            onChange={(e) => setPostTitle(e.target.value)}
                            placeholder={
                              postType === "meeting_video"
                                ? "Meeting recording title..."
                                : postType === "interview_video"
                                ? "Interview title & guest..."
                                : postType === "article"
                                ? "Article headline..."
                                : "Milestone title..."
                            }
                            className="w-full bg-[#121417] border border-white/15 rounded-xl px-3.5 py-2 text-[13px] font-semibold text-white focus:outline-none focus:border-[#0A66C2]"
                          />
                        )}
                        <textarea
                          rows={2}
                          value={postBody}
                          onChange={(e) => setPostBody(e.target.value)}
                          placeholder="Start a post, share a founder interview, meeting recording, or milestone..."
                          className="w-full bg-[#121417] border border-white/15 rounded-2xl px-4 py-2.5 text-[13.5px] text-white resize-none focus:outline-none focus:border-[#0A66C2]"
                        />
                      </div>
                    </div>

                    {showMediaInputs && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#121417] border border-white/10">
                        <input
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          placeholder="Paste YouTube / Loom / MP4 video URL"
                          className="sm:col-span-2 bg-[#1B1F23] border border-white/15 rounded-lg px-3 py-1.5 text-[12px] font-mono text-white"
                        />
                        <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1B1F23] border border-dashed border-white/25 text-[11.5px] text-[#BFC2C7] cursor-pointer">
                          <Film className="w-3.5 h-3.5 text-[#70B5F9]" />
                          <span className="truncate">{videoUrl.startsWith("data:") ? "Video attached!" : "Upload Video (<4 MB)"}</span>
                          <input type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
                        </label>
                        <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1B1F23] border border-dashed border-white/25 text-[11.5px] text-[#BFC2C7] cursor-pointer">
                          <Camera className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="truncate">{imageUrl ? "Photo attached!" : "Upload Photo (<2 MB)"}</span>
                          <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                        </label>
                        <input
                          value={postTags}
                          onChange={(e) => setPostTags(e.target.value)}
                          placeholder="Hashtags (e.g. engineering, launch, yc)"
                          className="sm:col-span-2 bg-[#1B1F23] border border-white/15 rounded-lg px-3 py-1.5 text-[12px] text-white"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setPostType("meeting_video");
                            setShowMediaInputs(true);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium ${
                            postType === "meeting_video" ? "bg-[#0A66C2]/20 text-[#70B5F9]" : "text-[#B0B7C0] hover:bg-white/5"
                          }`}
                        >
                          <Video className="w-4 h-4 text-[#70B5F9]" /> Video
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPostType("interview_video");
                            setShowMediaInputs(true);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium ${
                            postType === "interview_video" ? "bg-[#D7193F]/20 text-[#FF8A9E]" : "text-[#B0B7C0] hover:bg-white/5"
                          }`}
                        >
                          <Film className="w-4 h-4 text-[#FF8A9E]" /> Interview
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPostType("milestone");
                            setShowMediaInputs(true);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium ${
                            postType === "milestone" ? "bg-emerald-500/20 text-emerald-300" : "text-[#B0B7C0] hover:bg-white/5"
                          }`}
                        >
                          <Award className="w-4 h-4 text-emerald-400" /> Milestone
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPostType("article");
                            setShowMediaInputs(true);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium ${
                            postType === "article" ? "bg-amber-500/20 text-amber-300" : "text-[#B0B7C0] hover:bg-white/5"
                          }`}
                        >
                          <FileText className="w-4 h-4 text-amber-400" /> Article
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMediaInputs((v) => !v)}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[12px] text-[#9CA3AF] hover:bg-white/5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Media
                        </button>
                      </div>
                      <button
                        type="submit"
                        disabled={posting}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white font-semibold text-[12.5px] disabled:opacity-60 transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" /> {posting ? "Posting..." : "Post"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Feed Filter Strip */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { k: "all", l: "All Activity" },
                      { k: "videos", l: "Meetings & Interviews" },
                      { k: "milestones", l: "Milestones" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.k}
                      type="button"
                      onClick={() => setFeedFilter(f.k)}
                      className={`px-3.5 py-1 rounded-full text-[12px] border transition-colors ${
                        feedFilter === f.k
                          ? "bg-white text-[#090909] border-white font-semibold"
                          : "bg-[#1B1F23] text-[#BFC2C7] border-white/10 hover:border-white/25"
                      }`}
                    >
                      {f.l}
                    </button>
                  ))}
                  {tagFilter && (
                    <button
                      type="button"
                      onClick={() => setTagFilter("")}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0A66C2]/20 border border-[#0A66C2]/50 text-[12px] text-[#70B5F9]"
                    >
                      #{tagFilter} <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {filteredPosts.length === 0 ? (
                  <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 p-8 text-center space-y-2">
                    <Sparkles className="w-6 h-6 text-[#70B5F9] mx-auto" />
                    <div className="font-display font-semibold text-white">No posts yet</div>
                    <p className="text-[12.5px] text-[#9CA3AF]">
                      Share the first team update, founder interview, or meeting recording above!
                    </p>
                  </div>
                ) : (
                  filteredPosts.map((post) => renderPostCard(post))
                )}
              </div>

              {/* Right Rail: NETRA News & People You May Know */}
              <div className="lg:col-span-3 space-y-4">
                <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 p-4 space-y-3 shadow-xl">
                  <div className="font-display font-semibold text-white text-[14px] flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-[#70B5F9]" /> NETRA News & Pulse
                  </div>
                  <div className="space-y-2.5 text-[12px]">
                    <div className="border-l-2 border-[#0A66C2] pl-2.5">
                      <div className="font-medium text-white">{data.projects.length} Active Initiatives</div>
                      <div className="text-[11px] text-[#9CA3AF]">{data.tasks.length} tasks tracked across teams</div>
                    </div>
                    <div className="border-l-2 border-[#D7193F] pl-2.5">
                      <div className="font-medium text-white">{videoPosts.length} Recorded Sessions</div>
                      <div className="text-[11px] text-[#9CA3AF]">Meetings & founder interviews</div>
                    </div>
                    <div className="border-l-2 border-emerald-400 pl-2.5">
                      <div className="font-medium text-white">{data.courses.length} Academy Tracks</div>
                      <div className="text-[11px] text-[#9CA3AF]">Department playlists & resources</div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 p-4 space-y-3 shadow-xl">
                  <div className="font-display font-semibold text-white text-[13.5px] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#D7193F]" /> People at NETRA-AI
                  </div>
                  <div className="space-y-3">
                    {data.employees.slice(0, 6).map((emp) => (
                      <div key={emp.id} className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedMember(emp)}
                          className="flex items-center gap-2.5 min-w-0 text-left group"
                        >
                          <Avatar user={emp} size="sm" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-white truncate group-hover:text-[#70B5F9] flex items-center gap-1">
                              {emp.isSuperAdmin && (
                                <span className="px-1 py-0.5 rounded bg-[#D7193F]/20 text-[8.5px] font-mono text-[#FF8A9E]">
                                  FOUNDER
                                </span>
                              )}
                              <span className="truncate">{emp.fullName}</span>
                            </div>
                            <div className="text-[10.5px] text-[#9CA3AF] truncate">
                              {emp.headline || emp.designationTitle || "Member"}
                            </div>
                          </div>
                        </button>
                        <Link
                          href="/connect"
                          className="px-2.5 py-1 rounded-full border border-[#70B5F9]/60 text-[11px] font-semibold text-[#70B5F9] hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2] transition-colors shrink-0"
                        >
                          Message
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "videos" && (
            <div className="space-y-4">
              {videoPosts.length === 0 ? (
                <div className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 p-8 text-center space-y-2">
                  <Video className="w-7 h-7 text-[#70B5F9] mx-auto" />
                  <div className="font-display font-semibold text-white">No Meeting or Interview Videos Yet</div>
                  <p className="text-[12.5px] text-[#9CA3AF]">
                    Switch to the Home Feed tab and click &ldquo;Video&rdquo; or &ldquo;Interview&rdquo; to post a recording.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {videoPosts.map((post) => renderPostCard(post))}
                </div>
              )}
            </div>
          )}

          {tab === "network" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="bg-[#1B1F23] border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white"
                >
                  <option value="all">All Departments</option>
                  {data.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredEmployees.map((emp) => (
                  <div
                    key={emp.id}
                    onClick={() => setSelectedMember(emp)}
                    className="rounded-2xl bg-[#1B1F23]/95 border border-white/10 hover:border-[#0A66C2]/60 overflow-hidden cursor-pointer shadow-xl transition-all"
                  >
                    <div className="h-14 bg-gradient-to-r from-[#0A66C2]/60 via-[#1E222A] to-[#D7193F]/50" />
                    <div className="p-4 -mt-8 space-y-3">
                      <div className="flex items-end justify-between">
                        <Avatar user={emp} size="lg" />
                        <StatusBadge
                          label={emp.accountStatus}
                          tone={emp.accountStatus === "active" ? "success" : "crimson"}
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {emp.isSuperAdmin && (
                            <span className="px-1.5 py-0.5 rounded bg-[#D7193F]/20 border border-[#D7193F]/50 text-[9.5px] font-mono font-bold text-[#FF8A9E]">
                              FOUNDER
                            </span>
                          )}
                          <span className="font-display font-semibold text-white text-[15px]">{emp.fullName}</span>
                        </div>
                        <div className="text-[12px] text-[#9CA3AF] mt-0.5">
                          {emp.headline || `${emp.designationTitle || "Member"} · ${emp.departmentName || "NETRA-AI"}`}
                        </div>
                      </div>
                      <div className="text-[11.5px] text-[#9CA3AF] space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" /> {emp.email}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" /> {emp.workLocation}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {emp.skills.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded-full bg-[#121417] border border-white/10 text-[10.5px] text-[#70B5F9]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "org" && (
            <SpotlightCard className="p-6 overflow-x-auto">
              <div className="flex items-center gap-2 mb-4 text-[12px] font-mono text-[#929292]">
                <UserCheck className="w-4 h-4 text-[#0A66C2]" />
                <span>Interactive Reporting Hierarchy — Click any employee node to view their LinkedIn profile</span>
              </div>
              {orgRoots.map((root) => renderOrgNode(root))}
            </SpotlightCard>
          )}

          {/* Full 200% LinkedIn Member Profile Modal */}
          {selectedMember && (
            <div
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSelectedMember(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#1B1F23] border border-white/15 shadow-2xl"
              >
                <div className="h-28 bg-gradient-to-r from-[#0A66C2] via-[#27112B] to-[#D7193F] relative">
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 text-white hover:bg-black"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-6 -mt-12 space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <Avatar user={selectedMember} size="xl" />
                    <div className="flex items-center gap-2">
                      {selectedMember.id === data.user.id && (
                        <Link
                          href="/profile"
                          className="px-4 py-1.5 rounded-full border border-white/25 text-white font-semibold text-[12px] hover:bg-white/10"
                        >
                          Edit Profile & PFP
                        </Link>
                      )}
                      <Link
                        href="/connect"
                        className="px-4 py-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white font-semibold text-[12px]"
                      >
                        Message in Connect
                      </Link>
                    </div>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedMember.isSuperAdmin && (
                        <span className="px-2 py-0.5 rounded bg-[#D7193F]/20 border border-[#D7193F]/50 text-[10px] font-mono font-bold text-[#FF8A9E]">
                          FOUNDER
                        </span>
                      )}
                      <h2 className="font-display text-2xl font-bold text-white">{selectedMember.fullName}</h2>
                    </div>
                    <p className="text-[13.5px] text-[#E5E7EB] mt-0.5">
                      {selectedMember.headline || `${selectedMember.designationTitle || "Member"} · ${selectedMember.departmentName || "NETRA-AI"}`}
                    </p>
                    <p className="text-[12px] text-[#9CA3AF] mt-1">
                      <Briefcase className="w-3.5 h-3.5 inline mr-1" />
                      {selectedMember.workLocation} · {selectedMember.email}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#121417] border border-white/10 p-4 space-y-1.5">
                    <div className="text-[12px] font-semibold text-white">About</div>
                    <p className="text-[13px] text-[#D1D5DB]">
                      {selectedMember.bio || "No bio provided yet."}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[12px] font-semibold text-white">Skills</div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedMember.skills.map((s) => (
                        <span
                          key={s}
                          className="px-3 py-1 rounded-full bg-[#121417] border border-white/10 text-[12px] text-[#70B5F9]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 text-[12px] text-[#9CA3AF] flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-[#D7193F]" />
                    <span>Roles: {selectedMember.roleNames.join(", ")}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </PageTransition>
      )}
    </PortalShell>
  );
}
