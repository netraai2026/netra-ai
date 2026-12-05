"use client";

import React, { useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  Node,
  Edge,
  NodeProps,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  RefreshCw,
  Plus,
  Activity,
  ShieldAlert,
  Check,
  Globe,
  Router,
  Server,
  Shield,
  Laptop,
  Database,
  Layers,
  AlertTriangle,
  ArrowRight,
  FileText,
  GitBranch,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import {
  NORTHSTAR_KPI_METRICS,
  NORTHSTAR_ASSETS,
  NavSectionId,
} from "@/data/northstar-data";

interface TopologyNodeData extends Record<string, unknown> {
  label: string;
  role: string;
  kind: "internet" | "router" | "switch" | "vlan" | "staff" | "firewall" | "server";
  risk?: boolean;
  selected?: boolean;
}

function EnterpriseNode({ data }: NodeProps<Node<TopologyNodeData>>) {
  const Icon = useMemo(() => {
    switch (data.kind) {
      case "internet":
        return Globe;
      case "router":
        return Router;
      case "switch":
        return Layers;
      case "vlan":
        return Server;
      case "staff":
        return Laptop;
      case "firewall":
        return Shield;
      case "server":
        return Database;
    }
  }, [data.kind]);

  return (
    <div
      className={`min-w-[158px] px-3.5 py-2.5 rounded-lg border transition-colors bg-[#121216] ${
        data.risk
          ? "border-[#e31b35]/55 shadow-[0_0_0_1px_rgba(227,27,53,0.12)]"
          : data.selected
          ? "border-[#52525b]"
          : "border-[#26262d] hover:border-[#383842]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-1.5 !h-1.5 !bg-[#3f3f46] !border-0"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top-target"
        className="!w-1.5 !h-1.5 !bg-[#3f3f46] !border-0"
      />
      <div className="flex items-center gap-2.5 relative">
        <div
          className={`w-7 h-7 rounded-md flex items-center justify-center border ${
            data.risk
              ? "bg-[#1a1114] border-[#e31b35]/35 text-[#f4f4f5]"
              : "bg-[#18181d] border-[#272730] text-[#a1a1aa]"
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div className="min-w-0 pr-3">
          <div className="text-[11px] font-medium text-[#f4f4f5] leading-tight whitespace-nowrap">
            {data.label}
          </div>
          <div className="text-[10px] text-[#71717a] leading-tight mt-0.5 whitespace-nowrap">
            {data.role}
          </div>
        </div>
        {data.risk && (
          <span className="w-1.5 h-1.5 rounded-full bg-[#e31b35] absolute top-0 right-0" />
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!w-1.5 !h-1.5 !bg-[#3f3f46] !border-0"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom-source"
        className="!w-1.5 !h-1.5 !bg-[#3f3f46] !border-0"
      />
    </div>
  );
}

const nodeTypes = {
  enterprise: EnterpriseNode,
};

interface NetworkIntelligenceViewProps {
  onNavigate: (section: NavSectionId) => void;
}

export function NetworkIntelligenceView({
  onNavigate,
}: NetworkIntelligenceViewProps) {
  const [filterMode, setFilterMode] = useState<"all" | "critical" | "zones">("all");
  const [selectedAssetId, setSelectedAssetId] = useState<string>("fw-dc-01");

  const selectedAsset = useMemo(
    () =>
      NORTHSTAR_ASSETS.find((a) => a.id === selectedAssetId) ??
      NORTHSTAR_ASSETS.find((a) => a.id === "fw-dc-01")!,
    [selectedAssetId]
  );

  const nodes: Node<TopologyNodeData>[] = useMemo(
    () => [
      {
        id: "internet",
        type: "enterprise",
        position: { x: 40, y: 150 },
        data: {
          label: "Internet",
          role: "Public",
          kind: "internet",
          selected: selectedAssetId === "internet",
        },
      },
      {
        id: "rtr-edge-01",
        type: "enterprise",
        position: { x: 230, y: 150 },
        data: {
          label: "RTR-EDGE-01",
          role: "Internet edge",
          kind: "router",
          selected: selectedAssetId === "rtr-edge-01",
        },
      },
      {
        id: "vlan-40-guest",
        type: "enterprise",
        position: { x: 425, y: 32 },
        data: {
          label: "VLAN 40 - Guest",
          role: "Low trust",
          kind: "vlan",
          selected: selectedAssetId === "vlan-40-guest",
        },
      },
      {
        id: "sw-core-01",
        type: "enterprise",
        position: { x: 425, y: 150 },
        data: {
          label: "SW-CORE-01",
          role: "Core network",
          kind: "switch",
          selected: selectedAssetId === "sw-core-01",
        },
      },
      {
        id: "staff-endpoints",
        type: "enterprise",
        position: { x: 425, y: 274 },
        data: {
          label: "Staff endpoints",
          role: "Corporate",
          kind: "staff",
          selected: selectedAssetId === "staff-endpoints",
        },
      },
      {
        id: "fw-dc-01",
        type: "enterprise",
        position: { x: 635, y: 150 },
        data: {
          label: "FW-DC-01",
          role: "Perimeter",
          kind: "firewall",
          risk: true,
          selected: selectedAssetId === "fw-dc-01",
        },
      },
      {
        id: "srv-cust-01",
        type: "enterprise",
        position: { x: 845, y: 150 },
        data: {
          label: "SRV-CUST-01",
          role: "Customer data",
          kind: "server",
          risk: true,
          selected: selectedAssetId === "srv-cust-01",
        },
      },
    ],
    [selectedAssetId]
  );

  const edges: Edge[] = useMemo(() => {
    const dimNonCritical = filterMode === "critical";
    return [
      {
        id: "e-net-rtr",
        source: "internet",
        target: "rtr-edge-01",
        type: "smoothstep",
        style: {
          stroke: dimNonCritical ? "#27272e" : "#52525b",
          strokeWidth: 1.4,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: dimNonCritical ? "#27272e" : "#71717a",
          width: 14,
          height: 14,
        },
      },
      {
        id: "e-rtr-sw",
        source: "rtr-edge-01",
        target: "sw-core-01",
        type: "smoothstep",
        style: {
          stroke: dimNonCritical ? "#27272e" : "#52525b",
          strokeWidth: 1.4,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: dimNonCritical ? "#27272e" : "#71717a",
          width: 14,
          height: 14,
        },
      },
      {
        id: "e-vlan-sw",
        source: "vlan-40-guest",
        sourceHandle: "bottom-source",
        target: "sw-core-01",
        targetHandle: "top-target",
        type: "smoothstep",
        animated: true,
        style: {
          stroke: "#e31b35",
          strokeWidth: 1.8,
          strokeDasharray: "5 4",
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "#e31b35",
          width: 15,
          height: 15,
        },
      },
      {
        id: "e-sw-fw",
        source: "sw-core-01",
        target: "fw-dc-01",
        type: "smoothstep",
        animated: true,
        style: {
          stroke: "#e31b35",
          strokeWidth: 1.8,
          strokeDasharray: "5 4",
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "#e31b35",
          width: 15,
          height: 15,
        },
      },
      {
        id: "e-fw-srv",
        source: "fw-dc-01",
        target: "srv-cust-01",
        type: "smoothstep",
        animated: true,
        style: {
          stroke: "#e31b35",
          strokeWidth: 1.8,
          strokeDasharray: "5 4",
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "#e31b35",
          width: 15,
          height: 15,
        },
      },
      {
        id: "e-sw-staff",
        source: "sw-core-01",
        sourceHandle: "bottom-source",
        target: "staff-endpoints",
        type: "smoothstep",
        style: {
          stroke: dimNonCritical ? "#27272e" : "#52525b",
          strokeWidth: 1.3,
        },
      },
      {
        id: "e-staff-fw",
        source: "staff-endpoints",
        target: "fw-dc-01",
        type: "smoothstep",
        style: {
          stroke: dimNonCritical ? "#27272e" : "#52525b",
          strokeWidth: 1.3,
        },
      },
    ];
  }, [filterMode]);

  return (
    <div className="p-6 space-y-5 max-w-[1440px] mx-auto">
      {/* Page Title & Action Buttons */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#f4f4f5]">
            Network Intelligence
          </h1>
          <p className="text-[12.5px] text-[#71717a] mt-0.5">
            Complete visibility into your network security posture.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("product-walkthrough")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#121215] hover:bg-[#19191e] border border-[#27272e] text-[12px] font-medium text-[#e4e4e7] transition-colors"
          >
            <Play className="w-3.5 h-3.5 text-[#e31b35]" />
            Product Walkthrough
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#121215] hover:bg-[#19191e] border border-[#27272e] text-[12px] font-medium text-[#e4e4e7] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#a1a1aa]" />
            Refresh data
          </button>
          <button
            type="button"
            onClick={() => onNavigate("configuration-audit")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#e31b35] hover:bg-[#c8162d] text-[12px] font-medium text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New analysis
          </button>
        </div>
      </div>

      {/* 5 KPI Cards matching screenshot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {NORTHSTAR_KPI_METRICS.map((kpi) => {
          const isLast = kpi.id === "last-analysis";
          const isCritical = kpi.accent === "crimson";
          return (
            <div
              key={kpi.id}
              className="rounded-xl bg-[#111114] border border-[#222227] px-4 py-3.5 flex flex-col justify-between min-h-[104px]"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`${
                    isLast
                      ? "text-[10px] tracking-[0.12em] uppercase text-[#71717a]"
                      : "text-[12px] text-[#8e8e98]"
                  }`}
                >
                  {kpi.label}
                </span>
                {!isLast && (
                  <span
                    className={`w-6 h-6 rounded-md border flex items-center justify-center ${
                      isCritical
                        ? "bg-[#1a1114] border-[#e31b35]/35 text-[#e31b35]"
                        : "bg-[#16161b] border-[#26262e] text-[#71717a]"
                    }`}
                  >
                    {isCritical ? (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    ) : (
                      <Activity className="w-3.5 h-3.5" />
                    )}
                  </span>
                )}
              </div>

              <div
                className={`mt-2 font-semibold tracking-tight ${
                  isLast
                    ? "text-[17px] text-[#f4f4f5]"
                    : isCritical
                    ? "text-[26px] text-[#e31b35]"
                    : "text-[26px] text-[#f4f4f5]"
                }`}
              >
                {kpi.value}
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="text-[#71717a] flex items-center gap-1">
                  {kpi.hasStatusCheck && (
                    <Check className="w-3 h-3 text-[#8e8e98]" />
                  )}
                  {kpi.subLeft}
                </span>
                {kpi.subRight && (
                  <span
                    className={
                      isCritical ? "text-[#e31b35] font-medium" : "text-[#8e8e98]"
                    }
                  >
                    {kpi.subRight}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Topology Card */}
      <div className="rounded-xl bg-[#111114] border border-[#222227] overflow-hidden">
        <div className="px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-medium tracking-[0.14em] text-[#64646d] uppercase">
              NETWORK MAP / TRUST BOUNDARIES
            </div>
            <div className="flex items-center gap-2.5 mt-1">
              <h2 className="text-[14px] font-medium text-[#f4f4f5]">
                Enterprise topology
              </h2>
              <span className="px-2 py-0.5 rounded bg-[#18181d] border border-[#26262d] text-[10px] font-mono text-[#a1a1aa]">
                248 assets
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("network-topology")}
            className="text-[11.5px] text-[#a1a1aa] hover:text-[#f4f4f5] inline-flex items-center gap-1 transition-colors"
          >
            Explore topology ↗
          </button>
        </div>

        {/* Filter Bar + Legend */}
        <div className="px-5 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#0d0d10] border border-[#222227]">
              {(
                [
                  { id: "all", label: "All devices" },
                  { id: "critical", label: "Critical path" },
                  { id: "zones", label: "Trust zones" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-colors ${
                    filterMode === tab.id
                      ? "bg-[#1a1a20] text-[#f4f4f5] font-medium"
                      : "text-[#71717a] hover:text-[#d4d4d8]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d0d10] border border-[#222227] text-[11px] text-[#a1a1aa] hover:text-[#f4f4f5]"
            >
              <SlidersHorizontal className="w-3 h-3" />
              All types
            </button>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#8e8e98]">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#71717a]" />
              Monitored
            </span>
            <span className="flex items-center gap-1.5 text-[#d4d4d8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e31b35]" />
              Risk path
            </span>
          </div>
        </div>

        {/* React Flow Canvas */}
        <div className="mx-5 mb-3 h-[340px] rounded-lg border border-[#1e1e24] bg-topology-dots overflow-hidden">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodeClick={(_, node) => setSelectedAssetId(node.id)}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            proOptions={{ hideAttribution: false }}
            nodesDraggable={false}
            nodesConnectable={false}
            zoomOnScroll={false}
          >
            <Background color="#202027" gap={16} size={1} />
            <Controls position="bottom-right" showInteractive={false} />
          </ReactFlow>
        </div>

        {/* Selected Device Status Footer */}
        <div className="px-5 py-2.5 border-t border-[#1c1c21] bg-[#0e0e11] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-wider text-[#64646d] uppercase">
              SELECTED DEVICE
            </span>
            <span className="font-mono font-medium text-[#f4f4f5]">
              {selectedAsset.name}
            </span>
            <span className="text-[#71717a]">{selectedAsset.vendorModel}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#a1a1aa]">
            <AlertTriangle className="w-3.5 h-3.5 text-[#e31b35]" />
            <span>
              A modeled path crosses a trust boundary to customer data.
            </span>
          </div>
        </div>
      </div>

      {/* Workspace Snapshot Bottom Cards */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#64646d] uppercase">
          <span>WORKSPACE SNAPSHOT</span>
          <span className="normal-case tracking-normal text-[11px] text-[#71717a]">
            Reporting period · Last 30 days
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigate("configuration-audit")}
            className="flex items-center justify-between p-4 rounded-xl bg-[#111114] border border-[#222227] hover:border-[#34343c] transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#17171c] border border-[#26262e] flex items-center justify-center text-[#a1a1aa]">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#f4f4f5]">
                  Run a configuration audit
                </div>
                <div className="text-[11px] text-[#71717a] mt-0.5">
                  Review a sample configuration
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#64646d]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("attack-path")}
            className="flex items-center justify-between p-4 rounded-xl bg-[#111114] border border-[#222227] hover:border-[#34343c] transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#17171c] border border-[#26262e] flex items-center justify-center text-[#a1a1aa]">
                <GitBranch className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#f4f4f5]">
                  Trace a critical path
                </div>
                <div className="text-[11px] text-[#71717a] mt-0.5">
                  Explore trust-boundary exposure
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#64646d]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("product-walkthrough")}
            className="flex items-center justify-between p-4 rounded-xl bg-[#111114] border border-[#222227] hover:border-[#e31b35]/40 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#1a1114] border border-[#e31b35]/35 flex items-center justify-center text-[#e31b35]">
                <Play className="w-4 h-4 fill-[#e31b35]" />
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-[#f4f4f5]">
                  Watch product walkthrough
                </div>
                <div className="text-[11px] text-[#71717a] mt-0.5">
                  9-scene animated architecture film
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#e31b35]" />
          </button>
        </div>
      </div>
    </div>
  );
}
