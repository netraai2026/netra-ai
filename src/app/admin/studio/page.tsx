"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  GripVertical,
  History,
  LayoutGrid,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  UploadCloud,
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
import { ALL_ACTIONS, ALL_MODULES } from "@/lib/server/seed";
import {
  ConfigVersion,
  PermissionAction,
  PortalBlock,
  PortalConfig,
  PortalModule,
} from "@/lib/types";

const STUDIO_CATEGORIES = [
  "Company Management",
  "Employee Management",
  "Roles and Permissions",
  "Departments",
  "Designations",
  "Teams",
  "Projects",
  "Tasks",
  "Finance",
  "Research",
  "GitHub",
  "AI",
  "Challenges",
  "Academy",
  "Communication",
  "Meetings",
  "Documents",
  "Notifications",
  "Approval Workflows",
  "Assets",
  "Analytics",
  "Appearance",
  "Navigation",
  "Integrations",
  "Security",
  "Audit Logs",
  "Backup",
  "System Health",
] as const;

export default function SuperAdminStudioPage() {
  const { data, loading, reload } = useWorkspace();
  const { notify, refreshSession } = useNetraApp();

  const [category, setCategory] = useState<string>("Appearance");
  const [draftOverride, setDraftConfig] = useState<PortalConfig | null>(null);
  const draftConfig = draftOverride ?? data?.portalConfig ?? null;
  const [publishSummary, setPublishSummary] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("role-employee");
  const [dragBlockId, setDragBlockId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  // Custom field form
  const [cfEntity, setCfEntity] = useState<"employee" | "task" | "project" | "research_report" | "expense">("employee");
  const [cfKey, setCfKey] = useState("");
  const [cfLabel, setCfLabel] = useState("");
  const [cfType, setCfType] = useState<"text" | "number" | "date" | "dropdown" | "checkbox" | "attachment">("text");

  async function saveDraft(nextCfg?: PortalConfig) {
    const cfg = nextCfg ?? draftConfig;
    if (!cfg) return;
    const res = await fetch("/api/studio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_draft",
        portalConfig: cfg,
        summary: `Draft update in ${category}`,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Requires studio:configure permission.", "error");
      return;
    }
    notify("Draft configuration saved.", "success");
    await reload();
    await refreshSession();
  }

  async function publishConfig() {
    if (!draftConfig) return;
    const res = await fetch("/api/studio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "publish",
        portalConfig: draftConfig,
        summary: publishSummary || `Published from Studio (${category})`,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Publish failed.", "error");
      return;
    }
    setPublishSummary("");
    setDraftConfig(JSON.parse(JSON.stringify(json.portalConfig)));
    notify("Configuration published & versioned.", "success");
    await reload();
    await refreshSession();
  }

  async function rollbackTo(version: ConfigVersion) {
    const res = await fetch("/api/studio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "rollback",
        rollbackVersionId: version.id,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Rollback failed.", "error");
      return;
    }
    setDraftConfig(JSON.parse(JSON.stringify(json.portalConfig)));
    notify(`Rolled back to v${version.versionNumber}.`, "success");
    await reload();
    await refreshSession();
  }

  async function togglePermission(mod: PortalModule, act: PermissionAction) {
    if (!data) return;
    const role = data.roles.find((r) => r.id === selectedRoleId);
    if (!role) return;
    const exists = role.permissions.some((p) => p.module === mod && p.action === act);
    const nextPerms = exists
      ? role.permissions.filter((p) => !(p.module === mod && p.action === act))
      : [...role.permissions, { module: mod, action: act }];

    const res = await fetch("/api/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "role_permissions",
        roleId: role.id,
        permissions: nextPerms,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Permission update blocked.", "error");
      return;
    }
    notify(`Updated ${role.name} matrix.`, "success");
    await reload();
  }

  async function addCustomField(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/studio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_custom_field",
        customField: {
          entityType: cfEntity,
          fieldKey: cfKey,
          label: cfLabel,
          fieldType: cfType,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Unable to add custom field.", "error");
      return;
    }
    setCfKey("");
    setCfLabel("");
    notify("Custom field added.", "success");
    await reload();
  }

  function addPageBlock(type: PortalBlock["type"]) {
    if (!draftConfig) return;
    const block: PortalBlock = {
      id: `blk-${crypto.randomUUID().slice(0, 8)}`,
      type,
      title: `New ${type.replace("_", " ").toUpperCase()}`,
      subtitle: "Configured via Visual Page Builder",
      span: "1",
      visible: true,
      config: {},
    };
    setDraftConfig({
      ...draftConfig,
      dashboardDraftBlocks: [...draftConfig.dashboardDraftBlocks, block],
    });
  }

  function moveNavItem(idx: number, delta: number) {
    if (!draftConfig) return;
    const target = idx + delta;
    if (target < 0 || target >= draftConfig.navigationOrder.length) return;
    const arr = [...draftConfig.navigationOrder];
    const [item] = arr.splice(idx, 1);
    arr.splice(target, 0, item);
    setDraftConfig({ ...draftConfig, navigationOrder: arr });
  }

  function reorderBlock(fromId: string, toId: string) {
    if (!draftConfig || fromId === toId) return;
    const arr = [...draftConfig.dashboardDraftBlocks];
    const fromIdx = arr.findIndex((b) => b.id === fromId);
    const toIdx = arr.findIndex((b) => b.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, moved);
    setDraftConfig({ ...draftConfig, dashboardDraftBlocks: arr });
  }

  if (loading || !data || !draftConfig) {
    return (
      <PortalShell requireAdmin>
        <SkeletonBlock className="h-96" />
      </PortalShell>
    );
  }

  const hasStudioAccess =
    data.user.isSuperAdmin ||
    data.user.permissions.some((p) => p.module === "studio" && p.action === "view");

  if (!hasStudioAccess) {
    return (
      <PortalShell requireAdmin>
        <SpotlightCard accent="crimson" className="p-8 text-center space-y-2">
          <Shield className="w-8 h-8 text-[#D7193F] mx-auto" />
          <h1 className="font-display text-xl font-bold text-white">Access Denied</h1>
          <p className="text-[13px] text-[#929292]">
            Super Admin Studio requires `studio:configure` permissions. Organisational designation alone does not grant Studio access.
          </p>
        </SpotlightCard>
      </PortalShell>
    );
  }

  const activeRole = data.roles.find((r) => r.id === selectedRoleId);

  return (
    <PortalShell requireAdmin>
      <PageTransition className="space-y-5">
        {/* Studio Header */}
        <div className="netra-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border-[#D7193F]/30">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono tracking-[0.2em] uppercase text-[#FF7A93]">
              <Sparkles className="w-3.5 h-3.5 text-[#D7193F]" />
              <span>SUPER ADMIN STUDIO · LIVE PORTAL CONTROL PLANE</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              NETRA-AI Configuration Studio
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#171717] border border-[#BFC2C7]/20 text-[12px] text-white"
            >
              <Eye className="w-3.5 h-3.5" /> {previewMode ? "Edit Mode" : "Live Preview"}
            </button>
            <button
              type="button"
              onClick={() => saveDraft()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#171717] border border-[#BFC2C7]/25 text-[12px] text-white"
            >
              <Save className="w-3.5 h-3.5" /> Save Draft
            </button>
            <input
              value={publishSummary}
              onChange={(e) => setPublishSummary(e.target.value)}
              placeholder="Version note..."
              className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12px] text-white w-44"
            />
            <button
              type="button"
              onClick={publishConfig}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D7193F] hover:bg-[#B81435] text-white font-display font-semibold text-[12.5px]"
            >
              <UploadCloud className="w-4 h-4" /> Publish
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* 28 Studio Categories */}
          <SpotlightCard className="p-3 h-fit max-h-[70vh] overflow-y-auto space-y-1">
            <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-[#929292]">
              28 Control Categories
            </div>
            {STUDIO_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-[12.5px] transition-colors ${
                  category === cat
                    ? "bg-[#D7193F] text-white font-medium"
                    : "text-[#BFC2C7] hover:bg-[#171717] hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </SpotlightCard>

          {/* Studio Workspace */}
          <div className="lg:col-span-3 space-y-5">
            {category === "Appearance" && (
              <SpotlightCard className="p-5 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Visual Customisation Studio (Brand, Typography & Glassmorphism)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
                  <div>
                    <label className="block text-[11px] font-mono text-[#929292] mb-1">Company Title</label>
                    <input
                      value={draftConfig.companyName}
                      onChange={(e) => setDraftConfig({ ...draftConfig, companyName: e.target.value })}
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-[#929292] mb-1">Operational Tagline</label>
                    <input
                      value={draftConfig.tagline}
                      onChange={(e) => setDraftConfig({ ...draftConfig, tagline: e.target.value })}
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-[#929292] mb-1">Typography Scale</label>
                    <select
                      value={draftConfig.typographyScale}
                      onChange={(e) =>
                        setDraftConfig({
                          ...draftConfig,
                          typographyScale: e.target.value as PortalConfig["typographyScale"],
                        })
                      }
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="compact">Compact Operational</option>
                      <option value="balanced">Balanced Enterprise</option>
                      <option value="editorial">Sora Editorial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-[#929292] mb-1">Glassmorphism Intensity</label>
                    <select
                      value={draftConfig.glassmorphismIntensity}
                      onChange={(e) =>
                        setDraftConfig({
                          ...draftConfig,
                          glassmorphismIntensity: e.target.value as PortalConfig["glassmorphismIntensity"],
                        })
                      }
                      className="w-full bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="subtle">Subtle Graphite</option>
                      <option value="standard">Standard Titanium Blur</option>
                      <option value="high">High Frosted Glass</option>
                    </select>
                  </div>
                </div>
              </SpotlightCard>
            )}

            {(category === "Navigation" || category === "Company Management") && (
              <SpotlightCard className="p-5 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Navigation Reordering & Module Toggles (Data Preserved When Disabled)
                </h2>
                <div className="space-y-2">
                  {draftConfig.navigationOrder.map((item, idx) => (
                    <div
                      key={item.key}
                      className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[10.5px] text-[#929292] w-6">{idx + 1}.</span>
                        <div>
                          <div className="text-[13px] font-medium text-white">{item.label}</div>
                          <div className="text-[11px] font-mono text-[#929292]">{item.route}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[11.5px] text-[#BFC2C7]">
                          <input
                            type="checkbox"
                            checked={draftConfig.enabledModules[item.key] !== false}
                            onChange={(e) =>
                              setDraftConfig({
                                ...draftConfig,
                                enabledModules: {
                                  ...draftConfig.enabledModules,
                                  [item.key]: e.target.checked,
                                },
                              })
                            }
                          />
                          Enabled
                        </label>
                        <button type="button" onClick={() => moveNavItem(idx, -1)} className="p-1 rounded bg-[#171717] text-[#BFC2C7] hover:text-white">
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => moveNavItem(idx, 1)} className="p-1 rounded bg-[#171717] text-[#BFC2C7] hover:text-white">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            )}

            {/* Drag-and-Drop Visual Page Builder (always accessible or via Analytics/Projects/Tasks/Appearance) */}
            <SpotlightCard className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-[#D7193F]" />
                    <span>Visual Drag-and-Drop Page Builder (Dashboard Panels)</span>
                  </h2>
                  <p className="text-[12px] text-[#929292]">
                    Drag blocks to reorder, toggle visibility, or add approved widgets. Supports Draft, Publish & Rollback.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["metric_card", "chart", "table", "widget", "text_block"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => addPageBlock(t)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#BFC2C7]/20 text-[11px] text-white"
                    >
                      <Plus className="w-3 h-3" /> {t.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {draftConfig.dashboardDraftBlocks.map((blk) => (
                  <div
                    key={blk.id}
                    draggable={!previewMode}
                    onDragStart={() => setDragBlockId(blk.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragBlockId) reorderBlock(dragBlockId, blk.id);
                      setDragBlockId(null);
                    }}
                    className={`rounded-xl bg-[#121215] border p-4 space-y-2 ${
                      blk.span === "3" ? "md:col-span-3" : blk.span === "2" ? "md:col-span-2" : ""
                    } ${blk.visible ? "border-[#BFC2C7]/20" : "border-[#D7193F]/30 opacity-60"}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {!previewMode && <GripVertical className="w-4 h-4 text-[#929292] cursor-grab" />}
                        <StatusBadge label={blk.type} tone="titanium" />
                      </div>
                      {!previewMode && (
                        <div className="flex items-center gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              setDraftConfig({
                                ...draftConfig,
                                dashboardDraftBlocks: draftConfig.dashboardDraftBlocks.map((b) =>
                                  b.id === blk.id ? { ...b, visible: !b.visible } : b
                                ),
                              })
                            }
                            className="text-[#BFC2C7] hover:text-white"
                          >
                            {blk.visible ? "Hide" : "Show"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraftConfig({
                                ...draftConfig,
                                dashboardDraftBlocks: draftConfig.dashboardDraftBlocks.filter(
                                  (b) => b.id !== blk.id
                                ),
                              })
                            }
                            className="text-[#FF8A9E]"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="font-display font-semibold text-white text-[14px]">{blk.title}</div>
                    <div className="text-[11.5px] text-[#929292]">{blk.subtitle}</div>
                  </div>
                ))}
              </div>
            </SpotlightCard>

            {/* Role Permission Matrix */}
            {category === "Roles and Permissions" && (
              <SpotlightCard className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      Role Permission Matrix (8 Actions × 28 Modules)
                    </h2>
                    <p className="text-[12px] text-[#929292]">
                      Designations never grant permissions; access is strictly enforced via this matrix.
                    </p>
                  </div>
                  <select
                    value={selectedRoleId}
                    onChange={(e) => setSelectedRoleId(e.target.value)}
                    className="bg-[#121215] border border-[#BFC2C7]/25 rounded-xl px-3 py-2 text-[13px] text-white"
                  >
                    {data.roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-[11.5px]">
                    <thead className="bg-[#111114] text-[#929292] font-mono uppercase sticky top-0">
                      <tr>
                        <th className="px-3 py-2">Module</th>
                        {ALL_ACTIONS.map((a) => (
                          <th key={a} className="px-2 py-2 text-center">
                            {a}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#BFC2C7]/10">
                      {ALL_MODULES.map((m) => (
                        <tr key={m} className="hover:bg-[#171717]">
                          <td className="px-3 py-2 font-mono text-white">{m}</td>
                          {ALL_ACTIONS.map((a) => {
                            const checked = Boolean(
                              activeRole?.permissions.some((p) => p.module === m && p.action === a)
                            );
                            return (
                              <td key={a} className="px-2 py-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={activeRole?.isSuperAdmin}
                                  onChange={() => togglePermission(m, a)}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SpotlightCard>
            )}

            {/* Custom Forms & Fields */}
            {(category === "Employee Management" ||
              category === "Projects" ||
              category === "Tasks" ||
              category === "Finance" ||
              category === "Research") && (
              <SpotlightCard className="p-5 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Custom Fields Builder ({category})
                </h2>
                <form onSubmit={addCustomField} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <select value={cfEntity} onChange={(e) => setCfEntity(e.target.value as typeof cfEntity)} className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white">
                    <option value="employee">Employee Profile</option>
                    <option value="task">Task</option>
                    <option value="project">Project</option>
                    <option value="research_report">Research Report</option>
                    <option value="expense">Expense Form</option>
                  </select>
                  <input required value={cfKey} onChange={(e) => setCfKey(e.target.value)} placeholder="field_key (snake_case)" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] font-mono text-white" />
                  <input required value={cfLabel} onChange={(e) => setCfLabel(e.target.value)} placeholder="Display Label" className="bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-3 py-2 text-[12.5px] text-white" />
                  <div className="flex gap-2">
                    <select value={cfType} onChange={(e) => setCfType(e.target.value as typeof cfType)} className="flex-1 bg-[#121215] border border-[#BFC2C7]/20 rounded-xl px-2.5 py-2 text-[12px] text-white">
                      <option value="text">Text</option>
                      <option value="number">Number</option>
                      <option value="date">Date</option>
                      <option value="dropdown">Dropdown</option>
                      <option value="checkbox">Checkbox</option>
                      <option value="attachment">Attachment</option>
                    </select>
                    <button type="submit" className="px-3 py-2 rounded-xl bg-white text-[#090909] font-semibold text-[12px]">
                      Add
                    </button>
                  </div>
                </form>
                <div className="flex flex-wrap gap-2">
                  {data.customFields.map((cf) => (
                    <span key={cf.id} className="px-3 py-1 rounded-lg bg-[#121215] border border-[#BFC2C7]/15 text-[12px] text-[#BFC2C7]">
                      <span className="font-mono text-white">{cf.entityType}.{cf.fieldKey}</span> ({cf.fieldType})
                    </span>
                  ))}
                </div>
              </SpotlightCard>
            )}

            {/* Configuration Version History & Rollback */}
            <SpotlightCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-[#BFC2C7]" />
                  <span>Configuration Version History & Rollback</span>
                </h2>
                <span className="font-mono text-[11px] text-[#929292]">
                  {data.configVersions.length} snapshots
                </span>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {data.configVersions.map((v, idx) => (
                  <div
                    key={v.id}
                    className="rounded-xl bg-[#121215] border border-[#BFC2C7]/12 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11.5px] text-white font-semibold">
                          v{v.versionNumber}
                        </span>
                        <span className="text-[12.5px] text-[#BFC2C7]">{v.summary}</span>
                        {idx === 0 && <StatusBadge label="CURRENT" tone="success" />}
                      </div>
                      <div className="text-[11px] font-mono text-[#929292]">
                        {v.authorEmail} · {new Date(v.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => rollbackTo(v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#171717] border border-[#BFC2C7]/20 text-[11.5px] text-white hover:border-[#D7193F]/50"
                      >
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>
        </div>
      </PageTransition>
    </PortalShell>
  );
}
