"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCheck,
  Download,
  Hash,
  MessageSquare,
  Paperclip,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Smile,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { PortalShell } from "@/components/shell/portal-shell";
import { PageTransition, SkeletonBlock } from "@/components/ui/motion-primitives";
import { useWorkspace } from "@/lib/use-workspace";
import { useNetraApp } from "@/components/providers/app-providers";
import { ConnectMessage } from "@/lib/types";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "🙏", "🔥"];
const COMPOSER_EMOJIS = ["😀", "😂", "❤️", "👍", "🙏", "🔥", "🎉", "✅", "🚀", "🛡️", "📌", "💡"];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "N";
}

function formatDayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

function isUserOnline(lastSeenAt?: string): boolean {
  if (!lastSeenAt) return false;
  return Date.now() - new Date(lastSeenAt).getTime() < 2 * 60 * 1000;
}

function formatLastSeen(lastSeenAt?: string): string {
  if (!lastSeenAt) return "offline";
  if (isUserOnline(lastSeenAt)) return "online";
  const d = new Date(lastSeenAt);
  const today = new Date();
  const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === today.toDateString()) {
    return `last seen today at ${timeStr}`;
  }
  return `last seen ${d.toLocaleDateString([], { day: "numeric", month: "short" })} at ${timeStr}`;
}

export default function NetraConnectPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify } = useNetraApp();

  const [selectedChannelId, setSelectedChannelId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [body, setBody] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [showNewCh, setShowNewCh] = useState(false);
  const [showDmPicker, setShowDmPicker] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyTo, setReplyTo] = useState<ConnectMessage | null>(null);
  const [attachment, setAttachment] = useState<{ name: string; dataUrl: string } | null>(null);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      void reload();
    }, 4000);
    return () => clearInterval(id);
  }, [reload]);

  useEffect(() => {
    void fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_presence" }),
    }).catch(() => {});
    const id = setInterval(() => {
      void fetch("/api/collaboration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "connect_presence" }),
      }).catch(() => {});
    }, 20000);
    return () => clearInterval(id);
  }, []);

  const activeChannelId = selectedChannelId || data?.channels[0]?.id || "";
  const activeChannel = useMemo(
    () => data?.channels.find((c) => c.id === activeChannelId),
    [data, activeChannelId]
  );

  const channelMessages = useMemo(
    () => (data?.messages || []).filter((m) => m.channelId === activeChannelId),
    [data, activeChannelId]
  );

  useEffect(() => {
    if (!data || !activeChannelId) return;
    const hasUnread = channelMessages.some(
      (m) => m.senderId !== data.user.id && !(m.readBy || []).includes(data.user.id)
    );
    if (!hasUnread) return;
    void fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_mark_read", channelId: activeChannelId }),
    })
      .then(() => reload())
      .catch(() => {});
  }, [activeChannelId, channelMessages, data, reload]);

  const pinnedMessages = useMemo(
    () => channelMessages.filter((m) => m.isPinned),
    [channelMessages]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [channelMessages.length, activeChannelId]);

  const getChannelDisplayName = useCallback(
    (ch: { channelType: string; name: string; memberIds: string[] }) => {
      if (ch.channelType !== "dm" || !data) return ch.name;
      const otherId = ch.memberIds.find((id: string) => id !== data.user.id);
      const otherEmp = data.employees.find((e) => e.id === otherId);
      return otherEmp?.fullName || ch.name;
    },
    [data]
  );

  const filteredChannels = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.channels.filter((ch) => {
      if (!q) return true;
      return getChannelDisplayName(ch).toLowerCase().includes(q);
    });
  }, [data, searchQuery, getChannelDisplayName]);

  const dmChannels = filteredChannels.filter((c) => c.channelType === "dm");
  const groupChannels = filteredChannels.filter((c) => c.channelType !== "dm");

  function handleAttachment(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("Chat attachment must be under 2 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({ name: file.name, dataUrl: String(reader.result || "") });
    };
    reader.readAsDataURL(file);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if ((!body.trim() && !attachment) || !activeChannelId) return;
    setSending(true);
    try {
      const res = await fetch("/api/collaboration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: "connect_message",
          channelId: activeChannelId,
          body: body.trim(),
          parentMessageId: replyTo?.id || null,
          attachmentName: attachment?.name || null,
          attachmentDataUrl: attachment?.dataUrl || null,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        notify(j.error || "Unable to send message.", "error");
        return;
      }
      setBody("");
      setReplyTo(null);
      setAttachment(null);
      setShowEmojiPicker(false);
      await reload();
    } finally {
      setSending(false);
    }
  }

  async function toggleReaction(messageId: string, emoji: string) {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_reaction", messageId, emoji }),
    });
    await reload();
  }

  async function togglePin(messageId: string) {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_pin", messageId }),
    });
    await reload();
  }

  async function startDirectMessage(targetUserId: string) {
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "connect_dm", targetUserId }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to open personal chat.", "error");
      return;
    }
    setShowDmPicker(false);
    setSelectedChannelId(json.channel.id);
    await reload();
  }

  async function createChannel(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: "connect_channel",
        name: newChannelName,
        channelType: "group",
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setNewChannelName("");
      setShowNewCh(false);
      setSelectedChannelId(json.channel.id);
      await reload();
    }
  }

  return (
    <PortalShell>
      {loading || !data ? (
        <SkeletonBlock className="h-[520px]" />
      ) : (
        <PageTransition className="grid grid-cols-1 lg:grid-cols-4 h-[calc(100vh-8.5rem)] min-h-0 rounded-2xl overflow-hidden border border-[#2A3942] bg-[#111B21]">
          {/* WhatsApp Left Sidebar */}
          <div className="flex flex-col min-h-0 border-r border-[#2A3942] bg-[#111B21]">
            {/* Profile & Action Header */}
            <div className="px-4 py-3 bg-[#202C33] flex items-center justify-between border-b border-[#2A3942]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#00A884] text-[#111B21] font-bold text-[13px] flex items-center justify-center shrink-0">
                  {getInitials(data.user.fullName)}
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#E9EDEF] truncate">Chats</div>
                  <div className="text-[10.5px] text-[#8696A0] truncate">{data.user.fullName}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowDmPicker((v) => !v);
                    setShowNewCh(false);
                  }}
                  title="New Personal Chat"
                  className="p-2 rounded-full text-[#AEBAC1] hover:bg-[#2A3942] hover:text-white transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCh((v) => !v);
                    setShowDmPicker(false);
                  }}
                  title="New Group"
                  className="p-2 rounded-full text-[#AEBAC1] hover:bg-[#2A3942] hover:text-white transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="p-2.5 border-b border-[#2A3942]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8696A0] absolute left-3 top-2.5" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search or start new chat"
                  className="w-full bg-[#202C33] rounded-lg pl-9 pr-3 py-1.5 text-[12.5px] text-[#E9EDEF] placeholder-[#8696A0] focus:outline-none"
                />
              </div>
            </div>

            {showDmPicker && (
              <div className="m-2.5 rounded-xl bg-[#202C33] border border-[#00A884]/40 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#00A884] uppercase">
                  <span>New Personal Chat</span>
                  <button type="button" onClick={() => setShowDmPicker(false)} className="text-[#8696A0] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1">
                  {data.employees
                    .filter((emp) => emp.id !== data.user.id)
                    .map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => startDirectMessage(emp.id)}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#2A3942] text-[12.5px] text-[#E9EDEF] flex items-center gap-2.5"
                      >
                        <div className="w-7 h-7 rounded-full bg-[#2A3942] text-[#00A884] text-[11px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(emp.fullName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">{emp.fullName}</div>
                          <div className="text-[10.5px] text-[#8696A0] truncate">{emp.designationTitle || emp.employeeCode}</div>
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            )}

            {showNewCh && (
              <form onSubmit={createChannel} className="m-2.5 flex gap-1.5">
                <input
                  required
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder="Group name..."
                  className="flex-1 bg-[#202C33] border border-[#2A3942] rounded-lg px-2.5 py-1.5 text-[12px] text-[#E9EDEF] focus:outline-none"
                />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#00A884] text-[#111B21] font-semibold text-[11.5px]">
                  Add
                </button>
              </form>
            )}

            {/* Chat List */}
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#202C33]">
              {dmChannels.length > 0 && (
                <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#00A884] bg-[#111B21]">
                  Personal Chats
                </div>
              )}
              {dmChannels.map((ch) => {
                const chMsgs = data.messages.filter((m) => m.channelId === ch.id);
                const last = chMsgs.at(-1);
                const unreadCount = chMsgs.filter(
                  (m) => m.senderId !== data.user.id && !(m.readBy || []).includes(data.user.id)
                ).length;
                const otherId = ch.memberIds.find((id) => id !== data.user.id);
                const otherEmp = data.employees.find((e) => e.id === otherId);
                const otherOnline = isUserOnline(otherEmp?.lastSeenAt);
                const displayName = getChannelDisplayName(ch);
                const active = ch.id === activeChannelId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannelId(ch.id)}
                    className={`w-full text-left px-3 py-2.5 flex items-center gap-3 transition-colors ${
                      active ? "bg-[#2A3942]" : "hover:bg-[#202C33]"
                    }`}
                  >
                    <div className="relative w-10 h-10 rounded-full bg-[#005C4B] text-white font-semibold text-[13px] flex items-center justify-center shrink-0">
                      {getInitials(displayName)}
                      {otherOnline && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#00A884] border-2 border-[#111B21] absolute bottom-0 right-0" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-medium text-[#E9EDEF] truncate">{displayName}</span>
                        {last && (
                          <span className={`text-[10.5px] shrink-0 ${unreadCount > 0 ? "text-[#00A884] font-semibold" : "text-[#8696A0]"}`}>
                            {new Date(last.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-[12px] text-[#8696A0] truncate">
                          {last ? last.body : "Tap to start chatting"}
                        </span>
                        {unreadCount > 0 && (
                          <span className="px-1.5 min-w-[18px] h-[18px] rounded-full bg-[#00A884] text-[#111B21] text-[10.5px] font-bold flex items-center justify-center shrink-0">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8696A0] bg-[#111B21]">
                Groups & Channels
              </div>
              {groupChannels.map((ch) => {
                const chMsgs = data.messages.filter((m) => m.channelId === ch.id);
                const last = chMsgs.at(-1);
                const unreadCount = chMsgs.filter(
                  (m) => m.senderId !== data.user.id && !(m.readBy || []).includes(data.user.id)
                ).length;
                const active = ch.id === activeChannelId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannelId(ch.id)}
                    className={`w-full text-left px-3 py-2.5 flex items-center gap-3 transition-colors ${
                      active ? "bg-[#2A3942]" : "hover:bg-[#202C33]"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-[#2A3942] text-[#E9EDEF] flex items-center justify-center shrink-0">
                      {ch.channelType === "group" ? <Users className="w-4 h-4" /> : <Hash className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-medium text-[#E9EDEF] truncate">{ch.name}</span>
                        {last && (
                          <span className={`text-[10.5px] shrink-0 ${unreadCount > 0 ? "text-[#00A884] font-semibold" : "text-[#8696A0]"}`}>
                            {new Date(last.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-[12px] text-[#8696A0] truncate">
                          {last ? last.body : `${ch.memberIds.length} members`}
                        </span>
                        {unreadCount > 0 && (
                          <span className="px-1.5 min-w-[18px] h-[18px] rounded-full bg-[#00A884] text-[#111B21] text-[10.5px] font-bold flex items-center justify-center shrink-0">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* WhatsApp Right Chat Pane */}
          <div className="lg:col-span-3 flex flex-col min-h-0 bg-[#0B141A]">
            {/* Chat Header */}
            <div className="px-4 py-2.5 bg-[#202C33] border-b border-[#2A3942] flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#005C4B] text-white font-semibold text-[13px] flex items-center justify-center shrink-0">
                  {activeChannel ? getInitials(getChannelDisplayName(activeChannel)) : <MessageSquare className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#E9EDEF] truncate">
                    {activeChannel ? getChannelDisplayName(activeChannel) : "Select a chat"}
                  </div>
                  {(() => {
                    if (activeChannel?.channelType !== "dm") {
                      return (
                        <div className="text-[11px] text-[#8696A0]">
                          {activeChannel?.memberIds.length || 0} participants
                        </div>
                      );
                    }
                    const otherId = activeChannel.memberIds.find((id) => id !== data.user.id);
                    const otherEmp = data.employees.find((e) => e.id === otherId);
                    const online = isUserOnline(otherEmp?.lastSeenAt);
                    return (
                      <div className={`text-[11px] ${online ? "text-[#00A884] font-medium" : "text-[#8696A0]"}`}>
                        {formatLastSeen(otherEmp?.lastSeenAt)}
                      </div>
                    );
                  })()}
                </div>
              </div>
              {pinnedMessages.length > 0 && (
                <div className="text-[11px] text-[#00A884] flex items-center gap-1 bg-[#111B21] border border-[#00A884]/30 px-2.5 py-1 rounded-full">
                  <Pin className="w-3 h-3" /> {pinnedMessages.length} pinned
                </div>
              )}
            </div>

            {/* Messages Stream with WhatsApp Wallpaper */}
            <div
              className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-4 space-y-2"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(134, 150, 160, 0.08) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            >
              {channelMessages.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <div className="px-4 py-2 rounded-lg bg-[#182229] text-[12px] text-[#8696A0] border border-[#2A3942]">
                    Messages are secured inside NETRA-AI. Say hello!
                  </div>
                </div>
              ) : (
                channelMessages.map((msg, idx) => {
                  const isMine = msg.senderId === data.user.id;
                  const sender = data.employees.find((e) => e.id === msg.senderId);
                  const quoted = msg.parentMessageId
                    ? channelMessages.find((m) => m.id === msg.parentMessageId)
                    : null;
                  const isImage = msg.attachmentDataUrl?.startsWith("data:image/");
                  const prevMsg = idx > 0 ? channelMessages[idx - 1] : null;
                  const showDayPill =
                    !prevMsg || formatDayLabel(prevMsg.createdAt) !== formatDayLabel(msg.createdAt);

                  return (
                    <React.Fragment key={msg.id}>
                      {showDayPill && (
                        <div className="flex justify-center my-2">
                          <span className="px-3 py-1 rounded-lg bg-[#182229] text-[11px] text-[#8696A0] shadow-sm">
                            {formatDayLabel(msg.createdAt)}
                          </span>
                        </div>
                      )}
                      <div className={`group flex ${isMine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`relative max-w-[76%] rounded-xl px-3 py-2 shadow-sm ${
                            isMine
                              ? "bg-[#005C4B] text-[#E9EDEF] rounded-tr-none"
                              : "bg-[#202C33] text-[#E9EDEF] rounded-tl-none"
                          }`}
                        >
                          {!isMine && activeChannel?.channelType !== "dm" && (
                            <div className="text-[11.5px] font-semibold text-[#53BDEB] mb-0.5">
                              {sender?.fullName || "Member"}
                            </div>
                          )}

                          {quoted && (
                            <div className="rounded-md bg-black/25 border-l-4 border-[#00A884] px-2.5 py-1 mb-1.5 text-[11.5px] text-[#D1D7DB]">
                              <div className="font-semibold text-[#00A884] text-[10.5px]">
                                {data.employees.find((e) => e.id === quoted.senderId)?.fullName || "Member"}
                              </div>
                              <div className="truncate">{quoted.body}</div>
                            </div>
                          )}

                          {msg.attachmentName && msg.attachmentDataUrl && (
                            <div className="mb-1.5">
                              {isImage ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={msg.attachmentDataUrl}
                                  alt={msg.attachmentName}
                                  className="max-h-60 rounded-lg"
                                />
                              ) : (
                                <a
                                  href={msg.attachmentDataUrl}
                                  download={msg.attachmentName}
                                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-black/25 text-[12px] text-white hover:bg-black/40"
                                >
                                  <Download className="w-4 h-4 text-[#00A884]" />
                                  <span>{msg.attachmentName}</span>
                                </a>
                              )}
                            </div>
                          )}

                          <div className="flex items-end gap-2">
                            <p className="text-[13.5px] leading-snug whitespace-pre-wrap break-words">
                              {msg.body}
                            </p>
                            <span className="text-[10px] text-[#ffffffb3] inline-flex items-center gap-0.5 shrink-0 translate-y-0.5">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                              {isMine && (
                                <span
                                  title={
                                    msg.readBy?.some((id) => id !== data.user.id)
                                      ? "Seen"
                                      : "Delivered"
                                  }
                                >
                                  <CheckCheck
                                    className={`w-3.5 h-3.5 ${
                                      msg.readBy?.some((id) => id !== data.user.id)
                                        ? "text-[#53BDEB]"
                                        : "text-[#8696A0]"
                                    }`}
                                  />
                                </span>
                              )}
                            </span>
                          </div>

                          {/* Reactions pill strip */}
                          {Object.entries(msg.reactions).some(([, users]) => users.length > 0) && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {Object.entries(msg.reactions).map(([emoji, users]) =>
                                users.length > 0 ? (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => toggleReaction(msg.id, emoji)}
                                    className="px-1.5 py-0.5 rounded-full bg-[#111B21]/80 border border-[#2A3942] text-[11px]"
                                  >
                                    {emoji} {users.length}
                                  </button>
                                ) : null
                              )}
                            </div>
                          )}

                          {/* Hover Action Bar */}
                          <div
                            className={`hidden group-hover:flex items-center gap-0.5 absolute -top-7 ${
                              isMine ? "right-0" : "left-0"
                            } bg-[#233138] border border-[#2A3942] rounded-full px-1.5 py-0.5 shadow-lg z-10`}
                          >
                            {QUICK_EMOJIS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => toggleReaction(msg.id, emoji)}
                                className="px-1 py-0.5 text-[12px] hover:scale-110 transition-transform"
                              >
                                {emoji}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setReplyTo(msg)}
                              className="p-1 text-[#AEBAC1] hover:text-white"
                              title="Reply"
                            >
                              <Reply className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => togglePin(msg.id)}
                              className={`p-1 ${msg.isPinned ? "text-[#00A884]" : "text-[#AEBAC1] hover:text-white"}`}
                              title={msg.isPinned ? "Unpin" : "Pin"}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {/* WhatsApp Bottom Composer */}
            <div className="bg-[#202C33] px-3 py-2.5 border-t border-[#2A3942] space-y-2 relative">
              {showEmojiPicker && (
                <div className="absolute bottom-16 left-3 bg-[#233138] border border-[#2A3942] rounded-xl p-2 flex flex-wrap gap-1.5 shadow-xl z-20 max-w-xs">
                  {COMPOSER_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setBody((prev) => `${prev}${em}`)}
                      className="p-1.5 rounded-lg hover:bg-[#2A3942] text-[16px]"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              {replyTo && (
                <div className="flex items-center justify-between rounded-lg bg-[#111B21] px-3 py-1.5 text-[11.5px] border-l-4 border-[#00A884]">
                  <span className="truncate text-[#D1D7DB]">
                    Replying to: <strong className="text-white">{replyTo.body}</strong>
                  </span>
                  <button type="button" onClick={() => setReplyTo(null)} className="text-[#8696A0] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {attachment && (
                <div className="flex items-center justify-between rounded-lg bg-[#111B21] px-3 py-1.5 text-[11.5px]">
                  <span className="truncate text-[#00A884]">Attached: {attachment.name}</span>
                  <button type="button" onClick={() => setAttachment(null)} className="text-[#8696A0] hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={sendMessage} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  className="p-2 rounded-full text-[#8696A0] hover:text-white hover:bg-[#2A3942]"
                  title="Emoji"
                >
                  <Smile className="w-5 h-5" />
                </button>
                <label
                  title="Attach photo or file"
                  className="p-2 rounded-full text-[#8696A0] hover:text-white hover:bg-[#2A3942] cursor-pointer"
                >
                  <Paperclip className="w-5 h-5" />
                  <input type="file" onChange={handleAttachment} className="hidden" />
                </label>
                <input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Type a message"
                  className="flex-1 bg-[#2A3942] rounded-xl px-4 py-2.5 text-[13.5px] text-[#E9EDEF] placeholder-[#8696A0] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="p-2.5 rounded-full bg-[#00A884] hover:bg-[#06CF9C] text-[#111B21] disabled:opacity-60 transition-colors"
                  title="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </PageTransition>
      )}
    </PortalShell>
  );
}
