"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  CheckSquare,
  ChevronRight,
  Command,
  DollarSign,
  FileText,
  FlaskConical,
  FolderKanban,
  GitBranch,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  User,
  Users,
  Video,
  X,
} from "lucide-react";
import { NetraLogo } from "@/components/brand/netra-logo";
import { useNetraApp } from "@/components/providers/app-providers";
import { NetworkIntelligenceBackdrop } from "@/components/visuals/netra-signature-visuals";
import { NotificationItem, PortalModule } from "@/lib/types";
import { SkeletonBlock } from "@/components/ui/motion-primitives";

const ICON_BY_KEY: Record<string, React.ElementType> = {
  my_netra: Home,
  dashboard: LayoutDashboard,
  intelligence: ShieldCheck,
  projects: FolderKanban,
  tasks: CheckSquare,
  submissions: FileText,
  progress: TrendingUp,
  github: GitBranch,
  research: FlaskConical,
  finance: DollarSign,
  directory: Users,
  connect: MessageSquare,
  meetings: Video,
  calendar: Calendar,
  ai: Bot,
  academy: GraduationCap,
  knowledge: BookOpen,
  quests: Trophy,
  spotlight: Award,
  assets: Briefcase,
  okrs: Target,
  profile: User,
  settings: Settings,
};

const ADMIN_NAV = [
  { label: "Admin Home", route: "/admin", module: "employees" as PortalModule },
  { label: "Team & Members", route: "/admin/employees", module: "employees" as PortalModule },
  { label: "Roles & Access", route: "/admin/roles", module: "roles" as PortalModule },
  { label: "Departments", route: "/admin/departments", module: "departments" as PortalModule },
  { label: "Approvals", route: "/admin/approvals", module: "approvals" as PortalModule },
  { label: "Portal Studio", route: "/admin/studio", module: "studio" as PortalModule },
];

export function PortalShell({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  requireAdmin?: boolean;
}) {
  const { user, loadingAuth, portalConfig, refreshSession, notify } = useNetraApp();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPrompt, setCopilotPrompt] = useState("");
  const [copilotMsgs, setCopilotMsgs] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const [copilotBusy, setCopilotBusy] = useState(false);
  const copilotEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    copilotEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [copilotMsgs.length, copilotOpen]);

  useEffect(() => {
    if (!loadingAuth && !user) {
      router.replace(requireAdmin ? "/admin/login" : "/login");
    }
  }, [loadingAuth, user, requireAdmin, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetch("/api/collaboration")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.notifications) setNotifications(data.notifications);
      })
      .catch(() => {});
  }, [user, pathname]);

  const navGroups = useMemo(() => {
    const items = portalConfig?.navigationOrder ?? [];
    const enabled = portalConfig?.enabledModules ?? {};
    const visibleItems = items.filter(
      (it) => it.visible && enabled[it.key] !== false
    );
    const groups = new Map<string, typeof visibleItems>();
    for (const it of visibleItems) {
      const list = groups.get(it.group) ?? [];
      list.push(it);
      groups.set(it.group, list);
    }
    return Array.from(groups.entries());
  }, [portalConfig]);

  const hasAdminAccess = useMemo(() => {
    if (!user) return false;
    if (user.isSuperAdmin || user.isAdminAccount) return true;
    return user.permissions.some((p) =>
      ["studio", "roles", "audit", "employees"].includes(p.module) &&
      ["view", "manage", "configure"].includes(p.action)
    );
  }, [user]);

  const commandRoutes = useMemo(() => {
    const base = (portalConfig?.navigationOrder ?? []).map((n) => ({
      label: n.label,
      route: n.route,
      group: n.group,
    }));
    const extras = [
      { label: "AI Corporate Report Generator", route: "/reports", group: "INTELLIGENCE" },
      { label: "Notifications", route: "/notifications", group: "PERSONAL" },
      { label: "My Profile", route: "/profile", group: "PERSONAL" },
      { label: "Security & Settings", route: "/settings", group: "PERSONAL" },
      ...(hasAdminAccess
        ? ADMIN_NAV.map((a) => ({ label: a.label, route: a.route, group: "ADMIN" }))
        : []),
    ];
    const all = [...base, ...extras];
    if (!cmdQuery.trim()) return all;
    const q = cmdQuery.toLowerCase();
    return all.filter(
      (r) => r.label.toLowerCase().includes(q) || r.route.toLowerCase().includes(q)
    );
  }, [portalConfig, hasAdminAccess, cmdQuery]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshSession();
    notify("Signed out securely.", "info");
    router.replace(requireAdmin ? "/admin/login" : "/login");
  }

  async function markNotificationsRead() {
    await fetch("/api/collaboration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "notification_read" }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function sendQuickCopilot(e: React.FormEvent) {
    e.preventDefault();
    if (!copilotPrompt.trim() || copilotBusy) return;
    const text = copilotPrompt.trim();
    setCopilotPrompt("");
    setCopilotMsgs((prev) => [...prev, { role: "user", content: text }]);
    setCopilotBusy(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text }),
      });
      const data = await res.json();
      const last = data?.conversation?.messages?.slice(-1)?.[0];
      setCopilotMsgs((prev) => [
        ...prev,
        {
          role: "assistant",
          content: last?.content || data.error || "Unable to respond right now.",
        },
      ]);
    } finally {
      setCopilotBusy(false);
    }
  }

  if (loadingAuth || !user) {
    return (
      <div className="min-h-screen bg-[#090909] p-6 flex items-center justify-center">
        <div className="w-full max-w-4xl space-y-4">
          <SkeletonBlock className="h-12 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" />
          </div>
          <SkeletonBlock className="h-72" />
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0C0C0E] border-r border-[#BFC2C7]/12">
      <div className="px-4 py-3.5 border-b border-[#BFC2C7]/10 flex items-center justify-between">
        <Link href="/my-netra" className="flex items-center">
          <NetraLogo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-[#929292] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 pt-3 pb-2">
        <button
          type="button"
          onClick={() => setCmdOpen(true)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#141417] border border-[#BFC2C7]/14 hover:border-[#BFC2C7]/30 text-[12px] text-[#929292] transition-colors"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#BFC2C7]" />
            <span>Command Palette</span>
          </span>
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1D1D1F] border border-[#BFC2C7]/15 text-[#BFC2C7]">
            ⌘K
          </kbd>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
        {navGroups.map(([groupName, items]) => (
          <div key={groupName}>
            <div className="px-2.5 pb-1 text-[10px] font-mono tracking-[0.14em] text-[#929292] uppercase">
              {groupName}
            </div>
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = ICON_BY_KEY[item.key] ?? Activity;
                const active = pathname === item.route || pathname.startsWith(`${item.route}/`);
                return (
                  <Link
                    key={item.key}
                    href={item.route}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors ${
                      active
                        ? "text-white font-medium bg-[#171717]"
                        : "text-[#BFC2C7]/80 hover:text-white hover:bg-[#141416]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeNavIndicator"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#D7193F]"
                      />
                    )}
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? "text-[#D7193F]" : "text-[#929292]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {hasAdminAccess && (
          <div>
            <div className="px-2.5 pb-1 text-[10px] font-mono tracking-[0.14em] text-[#D7193F] uppercase">
              ADMINISTRATION
            </div>
            <div className="space-y-0.5">
              {ADMIN_NAV.map((item) => {
                const active = pathname === item.route;
                return (
                  <Link
                    key={item.route}
                    href={item.route}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12px] transition-colors ${
                      active
                        ? "text-white font-medium bg-[#1C1215] border border-[#D7193F]/30"
                        : "text-[#BFC2C7]/80 hover:text-white hover:bg-[#141416]"
                    }`}
                  >
                    <Shield className={`w-3.5 h-3.5 shrink-0 ${active ? "text-[#D7193F]" : "text-[#929292]"}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-[#BFC2C7]/10 p-3 bg-[#090909]">
        <div className="flex items-center justify-between gap-2">
          <Link href="/profile" className="flex items-center gap-2.5 min-w-0 group">
            <div className="w-8 h-8 rounded-full bg-[#171717] border border-[#BFC2C7]/25 flex items-center justify-center text-[11px] font-mono text-white shrink-0">
              {user.fullName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-white truncate group-hover:text-[#BFC2C7]">
                {user.fullName}
              </div>
              <div className="text-[10px] text-[#929292] truncate">
                {user.designationTitle || user.roleNames[0] || "Member"}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-md text-[#929292] hover:text-[#D7193F] hover:bg-[#171717] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-[#090909] text-white">
      <NetworkIntelligenceBackdrop />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden flex"
          >
            <div className="w-[260px] h-full">{sidebarContent}</div>
            <div
              className="flex-1 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative z-10">
        <header className="h-13 shrink-0 bg-[#0C0C0E]/90 backdrop-blur-md border-b border-[#BFC2C7]/12 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md bg-[#171717] border border-[#BFC2C7]/15 text-[#BFC2C7]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-[12px] truncate">
              <span className="font-mono text-[10px] tracking-widest uppercase text-[#929292]">
                {portalConfig?.companyName || "NETRA-AI"} OS
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#5C5F66]" />
              <span className="font-display font-medium text-white capitalize truncate">
                {pathname.split("/").filter(Boolean).join(" / ") || "Workspace"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user.isSuperAdmin && (
              <Link
                href="/admin/studio"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1C1115] border border-[#D7193F]/40 text-[11px] font-mono text-[#FF7A93] hover:bg-[#26141A]"
              >
                <Sparkles className="w-3 h-3" />
                <span>SUPER ADMIN STUDIO</span>
              </Link>
            )}

            <Link
              href="/reports"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#171717] hover:bg-[#1D1D1F] border border-[#BFC2C7]/20 text-[11.5px] text-[#BFC2C7] hover:text-white transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-[#D7193F]" />
              <span>Reports</span>
            </Link>

            <button
              type="button"
              onClick={() => setCopilotOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#171717] hover:bg-[#1D1D1F] border border-[#BFC2C7]/20 text-[11.5px] text-[#BFC2C7] hover:text-white transition-colors"
            >
              <Bot className="w-3.5 h-3.5 text-[#D7193F]" />
              <span className="hidden sm:inline">NETRA AI</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="p-1.5 rounded-md bg-[#171717] border border-[#BFC2C7]/15 text-[#BFC2C7] hover:text-white relative"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D7193F] text-[9px] font-mono text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 mt-2 w-80 netra-glass rounded-xl shadow-graphite-lg p-3 z-50"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#BFC2C7]/10">
                      <span className="text-[12px] font-display font-semibold text-white">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={markNotificationsRead}
                        className="text-[11px] text-[#BFC2C7] hover:text-white"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-[#BFC2C7]/10 mt-1">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-[12px] text-[#929292]">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <Link
                            key={n.id}
                            href={n.actionUrl || "/notifications"}
                            onClick={() => setNotifOpen(false)}
                            className="block py-2 hover:bg-white/5 rounded px-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-medium text-white">
                                {n.title}
                              </span>
                              {!n.isRead && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#D7193F]" />
                              )}
                            </div>
                            <p className="text-[11px] text-[#929292] line-clamp-2 mt-0.5">
                              {n.body}
                            </p>
                          </Link>
                        ))
                      )}
                    </div>
                    <Link
                      href="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block mt-2 pt-2 border-t border-[#BFC2C7]/10 text-center text-[11px] text-[#BFC2C7] hover:text-white"
                    >
                      Open Notification Centre →
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              href="/settings"
              className="p-1.5 rounded-md bg-[#171717] border border-[#BFC2C7]/15 text-[#BFC2C7] hover:text-white"
              title="Settings & Security"
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-[1440px] mx-auto">{children}</div>
        </main>
      </div>

      {/* Command Palette Modal */}
      <AnimatePresence>
        {cmdOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
            onClick={() => setCmdOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl netra-glass rounded-2xl overflow-hidden shadow-graphite-lg"
            >
              <div className="flex items-center gap-3 px-4 py-3 border-b border-[#BFC2C7]/12">
                <Command className="w-4 h-4 text-[#D7193F]" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to module, admin studio, directory, finance..."
                  className="flex-1 bg-transparent text-[13.5px] text-white placeholder-[#929292] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="text-[10px] font-mono text-[#929292] px-1.5 py-0.5 rounded bg-[#171717]"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {commandRoutes.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      setCmdQuery("");
                      router.push(item.route);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-[#1D1D1F] transition-colors"
                  >
                    <span className="text-[13px] text-white">{item.label}</span>
                    <span className="text-[10px] font-mono text-[#929292]">
                      {item.group} · {item.route}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating NETRA Intelligence Copilot */}
      <AnimatePresence>
        {copilotOpen && (
          <motion.aside
            initial={{ opacity: 0, x: 320 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 320 }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            className="fixed right-4 bottom-4 top-16 w-[360px] max-w-[calc(100vw-2rem)] z-[70] netra-glass rounded-2xl shadow-graphite-lg flex flex-col overflow-hidden no-print"
          >
            <div className="px-4 py-3 border-b border-[#BFC2C7]/12 flex items-center justify-between bg-[#121215]">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#D7193F]" />
                <div>
                  <div className="font-display text-[13px] font-semibold text-white">
                    NETRA Intelligence
                  </div>
                  <div className="text-[10px] font-mono text-[#929292]">
                    RBAC-Scoped Company Copilot
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/ai"
                  onClick={() => setCopilotOpen(false)}
                  className="text-[10px] font-mono text-[#BFC2C7] hover:text-white underline"
                >
                  Full Workspace
                </Link>
                <button
                  type="button"
                  onClick={() => setCopilotOpen(false)}
                  className="p-1 text-[#929292] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 text-[12.5px]">
              {copilotMsgs.length === 0 && (
                <div className="rounded-xl bg-[#141417] border border-[#BFC2C7]/12 p-3 text-[#929292] space-y-2">
                  <p className="text-white font-medium">Ask NETRA Intelligence</p>
                  <p>Summaries, overdue tasks, project blockers, SOP lookup, or draft tasks (all scoped strictly to your permissions).</p>
                </div>
              )}
              {copilotMsgs.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl px-3 py-2.5 whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-[#1D1D1F] text-white ml-6 border border-[#BFC2C7]/15"
                      : "bg-[#111114] text-[#BFC2C7] mr-4 border border-[#BFC2C7]/10"
                  }`}
                >
                  {m.content}
                </div>
              ))}
              <div ref={copilotEndRef} />
            </div>
            <form
              onSubmit={sendQuickCopilot}
              className="p-3 border-t border-[#BFC2C7]/12 flex items-center gap-2 bg-[#101013]"
            >
              <input
                value={copilotPrompt}
                onChange={(e) => setCopilotPrompt(e.target.value)}
                placeholder="Ask about tasks, SOPs, blockers..."
                className="flex-1 bg-[#171717] border border-[#BFC2C7]/15 rounded-lg px-3 py-2 text-[12px] text-white placeholder-[#929292] focus:outline-none focus:border-[#BFC2C7]/40"
              />
              <button
                type="submit"
                disabled={copilotBusy}
                className="p-2 rounded-lg bg-[#D7193F] hover:bg-[#B81435] text-white disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
