"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Camera,
  ExternalLink,
  Film,
  Flame,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Network,
  Play,
  Plus,
  Search,
  Send,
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
      ? "w-20 h-20 text-2xl"
      : size === "lg"
      ? "w-14 h-14 text-lg"
      : size === "sm"
      ? "w-8 h-8 text-[11px]"
      : "w-11 h-11 text-[13px]";

  if (user?.avatarUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={user.avatarUrl}
        alt={user.fullName}
        className={`${cls} rounded-full object-cover border border-[#BFC2C7]/35 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${cls} rounded-full bg-gradient-to-br from-[#2A1017] to-[#17171D] border border-[#D7193F]/40 flex items-center justify-center font-display font-bold text-white shrink-0`}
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

  const filteredPosts = useMemo(() => {
    if (feedFilter === "videos") {
      return posts.filter(
        (p) => p.postType === "meeting_video" || p.postType === "interview_video" || Boolean(p.videoUrl)
      );
    }
    if (feedFilter === "milestones") {
      return posts.filter((p) => p.postType === "milestone");
    }
    return posts;
  }, [posts, feedFilter]);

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
        : "Update";

    return (
      <SpotlightCard key={post.id} className="p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => author && setSelectedMember(author)}
            className="flex items-center gap-3 text-left group"
          >
            <Avatar user={author} size="md" />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                {author?.isSuperAdmin && (
                  <span className="px-1.5 py-0.5 rounded bg-[#D7193F]/20 border border-[#D7193F]/50 text-[9.5px] font-mono font-bold text-[#FF8A9E]">
                    FOUNDER
                  </span>
                )}
                <span className="font-display font-semibold text-[14.5px] text-white group-hover:text-[#FF7A93] transition-colors">
                  {author?.fullName || "NETRA Member"}
                </span>
                {!author?.isSuperAdmin && author?.isAdminAccount && (
                  <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-[9.5px] font-mono text-[#BFC2C7]">
                    ADMIN
                  </span>
                )}
              </div>
              <div className="text-[11.5px] text-[#929292]">
                {author?.headline || `${author?.designationTitle || "Member"} · ${author?.departmentName || "NETRA-AI"}`}
              </div>
              <div className="text-[10.5px] font-mono text-[#767682]">
                {new Date(post.createdAt).toLocaleString([], {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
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

        {post.title && <h3 className="font-display text-[16px] font-semibold text-white">{post.title}</h3>}
        {post.body && (
          <p className="text-[13.5px] text-[#E5E7EB] whitespace-pre-wrap leading-relaxed">
            {post.body}
          </p>
        )}

        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <span key={tag} className="text-[11.5px] font-mono text-[#FF8A9E]">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {post.videoUrl && (
          <div className="rounded-xl overflow-hidden border border-[#BFC2C7]/15 bg-black">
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
              <video src={post.videoUrl} controls className="w-full max-h-[400px]" />
            ) : (
              <a
                href={post.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-3.5 text-[13px] text-white hover:bg-[#17171D]"
              >
                <span className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-[#D7193F]" /> Watch Video Recording
                </span>
                <ExternalLink className="w-4 h-4 text-[#929292]" />
              </a>
            )}
          </div>
        )}

        {post.imageUrl && (
          <div className="rounded-xl overflow-hidden border border-[#BFC2C7]/15 bg-black/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.imageUrl} alt={post.title || "Post attachment"} className="w-full max-h-[420px] object-contain" />
          </div>
        )}

        {/* LinkedIn Action Bar */}
        <div className="pt-2.5 border-t border-[#BFC2C7]/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleReaction(post.id, "likes")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors ${
                liked
                  ? "bg-[#D7193F]/20 text-[#FF8A9E] border border-[#D7193F]/40"
                  : "text-[#BFC2C7] hover:bg-[#17171D]"
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" /> Like {post.likes.length > 0 && `(${post.likes.length})`}
            </button>
            <button
              type="button"
              onClick={() => toggleReaction(post.id, "celebrates")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors ${
                celebrated
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-[#BFC2C7] hover:bg-[#17171D]"
              }`}
            >
              <Flame className="w-3.5 h-3.5" /> Celebrate {post.celebrates.length > 0 && `(${post.celebrates.length})`}
            </button>
            <button
              type="button"
              onClick={() => setOpenComments((p) => ({ ...p, [post.id]: !p[post.id] }))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] text-[#BFC2C7] hover:bg-[#17171D]"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Comment {post.comments.length > 0 && `(${post.comments.length})`}
            </button>
          </div>
        </div>

        {/* Comments Section */}
        {openComments[post.id] && (
          <div className="pt-2 space-y-2.5 border-t border-[#BFC2C7]/10">
            {post.comments.map((c) => {
              const cAuth = data.employees.find((e) => e.id === c.authorId);
              return (
                <div key={c.id} className="flex items-start gap-2.5">
                  <Avatar user={cAuth} size="sm" />
                  <div className="flex-1 rounded-xl bg-[#121216] border border-[#BFC2C7]/10 px-3 py-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white">{cAuth?.fullName || "Member"}</span>
                      <span className="font-mono text-[#767682]">
                        {new Date(c.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#D1D5DB] mt-0.5">{c.body}</p>
                  </div>
                </div>
              );
            })}
            <form onSubmit={(e) => addComment(post.id, e)} className="flex gap-2">
              <input
                value={commentText[post.id] || ""}
                onChange={(e) => setCommentText((p) => ({ ...p, [post.id]: e.target.value }))}
                placeholder="Add a comment..."
                className="flex-1 bg-[#121216] border border-[#BFC2C7]/20 rounded-xl px-3 py-1.5 text-[12.5px] text-white"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[#D7193F] text-white text-[12px] font-semibold"
              >
                Reply
              </button>
            </form>
          </div>
        )}
      </SpotlightCard>
    );
  }

  function renderOrgNode(emp: PublicUser, depth = 0): React.ReactNode {
    const reports = (data?.employees || []).filter((e) => e.reportingManagerId === emp.id);
    return (
      <div key={emp.id} className={depth > 0 ? "ml-6 pl-4 border-l border-[#BFC2C7]/20 mt-3" : "mt-3"}>
        <div
          onClick={() => setSelectedMember(emp)}
          className="cursor-pointer rounded-xl bg-[#121215] border border-[#BFC2C7]/15 hover:border-[#BFC2C7]/45 p-3.5 inline-flex items-center gap-3 min-w-[260px]"
        >
          <Avatar user={emp} size="sm" />
          <div>
            <div className="text-[13px] font-semibold text-white">{emp.fullName}</div>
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
          {/* LinkedIn Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-[#FF7A93]">
                NETRA NETWORK · FOUNDER & TEAM SOCIAL FEED · INTERVIEWS & PROFILES
              </div>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                NETRA Network & Team Hub
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 bg-[#121216] p-1 rounded-xl border border-[#BFC2C7]/15">
              {(
                [
                  { key: "feed", label: "LinkedIn Feed", icon: Sparkles },
                  { key: "videos", label: `Meetings & Interviews (${videoPosts.length})`, icon: Video },
                  { key: "network", label: `People (${data.employees.length})`, icon: Users },
                  { key: "org", label: "Org Chart", icon: Network },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors ${
                      tab === item.key
                        ? "bg-[#D7193F] text-white font-semibold"
                        : "text-[#BFC2C7] hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {tab === "feed" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Rail: My LinkedIn Profile Card */}
              <div className="lg:col-span-3 space-y-4">
                <SpotlightCard className="overflow-hidden">
                  <div className="h-16 bg-gradient-to-r from-[#5A0B1E] via-[#D7193F]/70 to-[#1A1A22]" />
                  <div className="px-4 pb-4 -mt-8 space-y-3">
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
                      <div className="text-[12px] text-[#BFC2C7]">
                        {data.user.headline || `${data.user.designationTitle || "Member"} · ${data.user.departmentName || "NETRA-AI"}`}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#BFC2C7]/10 space-y-1.5 text-[12px] text-[#929292]">
                      <div className="flex justify-between">
                        <span>My Posts</span>
                        <span className="font-mono text-white">
                          {posts.filter((p) => p.authorId === data.user.id).length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Network Connections</span>
                        <span className="font-mono text-white">{data.employees.length}</span>
                      </div>
                    </div>
                    <Link
                      href="/profile"
                      className="block w-full text-center py-1.5 rounded-xl bg-[#18181F] hover:bg-[#22222B] border border-[#BFC2C7]/20 text-[12px] font-semibold text-white"
                    >
                      Edit Profile & Photo
                    </Link>
                  </div>
                </SpotlightCard>
              </div>

              {/* Center Column: Composer + Feed */}
              <div className="lg:col-span-6 space-y-4">
                <SpotlightCard className="p-4 space-y-3">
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
                                : "Headline / Milestone title..."
                            }
                            className="w-full bg-[#121216] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] font-semibold text-white"
                          />
                        )}
                        <textarea
                          rows={2}
                          value={postBody}
                          onChange={(e) => setPostBody(e.target.value)}
                          placeholder="Share an update, meeting video, interview, or milestone with NETRA-AI..."
                          className="w-full bg-[#121216] border border-[#BFC2C7]/20 rounded-xl p-3 text-[13px] text-white resize-none"
                        />
                      </div>
                    </div>

                    {showMediaInputs && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#111115] border border-[#BFC2C7]/15">
                        <input
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          placeholder="Paste YouTube / Loom / MP4 video URL"
                          className="sm:col-span-2 bg-[#18181F] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12px] font-mono text-white"
                        />
                        <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#18181F] border border-dashed border-[#BFC2C7]/25 text-[11.5px] text-[#BFC2C7] cursor-pointer">
                          <Film className="w-3.5 h-3.5 text-[#D7193F]" />
                          <span className="truncate">{videoUrl.startsWith("data:") ? "Video attached!" : "Upload Video (<4 MB)"}</span>
                          <input type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
                        </label>
                        <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#18181F] border border-dashed border-[#BFC2C7]/25 text-[11.5px] text-[#BFC2C7] cursor-pointer">
                          <Camera className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="truncate">{imageUrl ? "Photo attached!" : "Upload Photo (<2 MB)"}</span>
                          <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                        </label>
                        <input
                          value={postTags}
                          onChange={(e) => setPostTags(e.target.value)}
                          placeholder="Hashtags (e.g. engineering, launch, yc)"
                          className="sm:col-span-2 bg-[#18181F] border border-[#BFC2C7]/15 rounded-lg px-3 py-1.5 text-[12px] text-white"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPostType("meeting_video");
                            setShowMediaInputs(true);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] ${
                            postType === "meeting_video" ? "bg-[#D7193F]/20 text-[#FF8A9E]" : "text-[#BFC2C7] hover:bg-[#17171D]"
                          }`}
                        >
                          <Video className="w-3.5 h-3.5 text-[#D7193F]" /> Meeting Video
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPostType("interview_video");
                            setShowMediaInputs(true);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] ${
                            postType === "interview_video" ? "bg-[#D7193F]/20 text-[#FF8A9E]" : "text-[#BFC2C7] hover:bg-[#17171D]"
                          }`}
                        >
                          <Film className="w-3.5 h-3.5 text-sky-400" /> Interview
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPostType("milestone");
                            setShowMediaInputs(true);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] ${
                            postType === "milestone" ? "bg-emerald-500/20 text-emerald-300" : "text-[#BFC2C7] hover:bg-[#17171D]"
                          }`}
                        >
                          <Award className="w-3.5 h-3.5 text-emerald-400" /> Milestone
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMediaInputs((v) => !v)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] text-[#BFC2C7] hover:bg-[#17171D]"
                        >
                          <Plus className="w-3.5 h-3.5" /> Media / Tags
                        </button>
                      </div>
                      <button
                        type="submit"
                        disabled={posting}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#D7193F] hover:bg-[#B81435] text-white font-semibold text-[12.5px] disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" /> {posting ? "Posting..." : "Post"}
                      </button>
                    </div>
                  </form>
                </SpotlightCard>

                {/* Feed Filter Strip */}
                <div className="flex gap-2">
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
                      className={`px-3 py-1 rounded-full text-[11.5px] border ${
                        feedFilter === f.k
                          ? "bg-white text-[#090909] border-white font-semibold"
                          : "bg-[#121216] text-[#BFC2C7] border-[#BFC2C7]/15"
                      }`}
                    >
                      {f.l}
                    </button>
                  ))}
                </div>

                {filteredPosts.length === 0 ? (
                  <SpotlightCard className="p-8 text-center space-y-2">
                    <Sparkles className="w-6 h-6 text-[#D7193F] mx-auto" />
                    <div className="font-display font-semibold text-white">No posts yet</div>
                    <p className="text-[12.5px] text-[#929292]">
                      Share the first team update, founder interview, or meeting recording above!
                    </p>
                  </SpotlightCard>
                ) : (
                  filteredPosts.map((post) => renderPostCard(post))
                )}
              </div>

              {/* Right Rail: People & Pulse */}
              <div className="lg:col-span-3 space-y-4">
                <SpotlightCard className="p-4 space-y-3">
                  <div className="font-display font-semibold text-white text-[13.5px] flex items-center gap-2">
                    <Heart className="w-4 h-4 text-[#D7193F]" /> People at NETRA-AI
                  </div>
                  <div className="space-y-2.5">
                    {data.employees.slice(0, 6).map((emp) => (
                      <div key={emp.id} className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedMember(emp)}
                          className="flex items-center gap-2.5 min-w-0 text-left group"
                        >
                          <Avatar user={emp} size="sm" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-white truncate group-hover:text-[#FF7A93]">
                              {emp.fullName}
                            </div>
                            <div className="text-[10.5px] text-[#929292] truncate">
                              {emp.headline || emp.designationTitle || "Member"}
                            </div>
                          </div>
                        </button>
                        <Link
                          href="/connect"
                          className="px-2 py-1 rounded-lg bg-[#18181F] border border-[#BFC2C7]/20 text-[10.5px] text-white hover:bg-[#D7193F] hover:border-[#D7193F] shrink-0"
                        >
                          Chat
                        </Link>
                      </div>
                    ))}
                  </div>
                </SpotlightCard>
              </div>
            </div>
          )}

          {tab === "videos" && (
            <div className="space-y-4">
              {videoPosts.length === 0 ? (
                <SpotlightCard className="p-8 text-center space-y-2">
                  <Video className="w-7 h-7 text-[#D7193F] mx-auto" />
                  <div className="font-display font-semibold text-white">No Meeting or Interview Videos Yet</div>
                  <p className="text-[12.5px] text-[#929292]">
                    Switch to the LinkedIn Feed tab and click &ldquo;Meeting Video&rdquo; or &ldquo;Interview&rdquo; to post a recording.
                  </p>
                </SpotlightCard>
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
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name, headline, role, or skill..."
                    className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl pl-10 pr-4 py-2 text-[13px] text-white"
                  />
                </div>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[13px] text-white"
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
                  <SpotlightCard
                    key={emp.id}
                    onClick={() => setSelectedMember(emp)}
                    className="overflow-hidden cursor-pointer"
                  >
                    <div className="h-12 bg-gradient-to-r from-[#450A18] via-[#1C1C24] to-[#121216]" />
                    <div className="p-4 -mt-7 space-y-3">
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
                        <div className="text-[12px] text-[#BFC2C7]">
                          {emp.headline || `${emp.designationTitle || "Member"} · ${emp.departmentName || "NETRA-AI"}`}
                        </div>
                      </div>
                      <div className="text-[11.5px] text-[#929292] space-y-1">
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
                            className="px-2 py-0.5 rounded bg-[#121215] border border-[#BFC2C7]/15 text-[10.5px] text-[#BFC2C7]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </SpotlightCard>
                ))}
              </div>
            </div>
          )}

          {tab === "org" && (
            <SpotlightCard className="p-6 overflow-x-auto">
              <div className="flex items-center gap-2 mb-4 text-[12px] font-mono text-[#929292]">
                <UserCheck className="w-4 h-4 text-[#D7193F]" />
                <span>Interactive Reporting Hierarchy — Click any employee node to view their LinkedIn profile</span>
              </div>
              {orgRoots.map((root) => renderOrgNode(root))}
            </SpotlightCard>
          )}

          {/* LinkedIn Member Profile Modal */}
          {selectedMember && (
            <div
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSelectedMember(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg netra-glass rounded-2xl overflow-hidden shadow-2xl"
              >
                <div className="h-20 bg-gradient-to-r from-[#5A0B1E] via-[#D7193F]/60 to-[#18181F] relative">
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 text-white hover:bg-black"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-6 -mt-10 space-y-4">
                  <div className="flex items-end justify-between gap-3">
                    <Avatar user={selectedMember} size="xl" />
                    <Link
                      href="/connect"
                      className="px-4 py-1.5 rounded-full bg-[#D7193F] text-white font-semibold text-[12px]"
                    >
                      Message in Connect
                    </Link>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedMember.isSuperAdmin && (
                        <span className="px-2 py-0.5 rounded bg-[#D7193F]/20 border border-[#D7193F]/50 text-[10px] font-mono font-bold text-[#FF8A9E]">
                          FOUNDER
                        </span>
                      )}
                      <h2 className="font-display text-xl font-bold text-white">{selectedMember.fullName}</h2>
                    </div>
                    <p className="text-[13px] text-[#BFC2C7]">
                      {selectedMember.headline || `${selectedMember.designationTitle || "Member"} · ${selectedMember.departmentName || "NETRA-AI"}`}
                    </p>
                    <p className="text-[12px] text-[#929292] mt-1">
                      <Briefcase className="w-3.5 h-3.5 inline mr-1" />
                      {selectedMember.workLocation} · {selectedMember.email}
                    </p>
                  </div>
                  <p className="text-[13px] text-[#D1D5DB]">
                    {selectedMember.bio || "No bio provided yet."}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMember.skills.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-lg bg-[#121215] border border-[#BFC2C7]/15 text-[11.5px] text-white"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[#BFC2C7]/12 text-[12px] text-[#929292] flex items-center gap-2">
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
