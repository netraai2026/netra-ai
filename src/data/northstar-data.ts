export type NavSectionId =
  | "command-centre"
  | "product-walkthrough"
  | "network-overview"
  | "configuration-audit"
  | "attack-path"
  | "security-findings"
  | "risk-assessment"
  | "network-topology"
  | "router-explorer"
  | "firewall-policies"
  | "configuration-lab"
  | "remediation-validation"
  | "training-centre"
  | "learning-roadmap";

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  subLeft: string;
  subRight: string;
  accent?: "crimson" | "neutral";
  hasStatusCheck?: boolean;
}

export interface TopologyAsset {
  id: string;
  name: string;
  role: string;
  vendorModel: string;
  ip: string;
  zone: string;
  trustLevel: "untrusted" | "low" | "corporate" | "perimeter" | "restricted" | "cloud";
  status: "monitored" | "risk";
  discoveredInWave: 1 | 2 | 3;
}

export interface AuditFindingItem {
  id: string;
  ruleId: string;
  device: string;
  category: string;
  title: string;
  detail: string;
  framework: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  status: string;
}

export interface FirewallRuleRow {
  id: string;
  name: string;
  source: string;
  destination: string;
  service: string;
  action: "ALLOW" | "DENY";
  logging: boolean;
  hits30d: number;
  flag?: string;
}

export interface InsiderSignal {
  id: string;
  timestamp: string;
  category: string;
  description: string;
  deviation: string;
  weight: "High" | "Medium" | "Context";
}

export interface WalkthroughSceneMeta {
  id: number;
  key: string;
  code: string;
  title: string;
  subtitle: string;
  durationSec: number;
  narration: string;
  workflowTag: string;
}

export const NORTHSTAR_KPI_METRICS: KpiMetric[] = [
  {
    id: "assets",
    label: "Network assets",
    value: "248",
    subLeft: "Across 6 trust zones",
    subRight: "+12 this month",
    accent: "neutral",
  },
  {
    id: "configs",
    label: "Configs analysed",
    value: "184",
    subLeft: "Last run 14 minutes ago",
    subRight: "98% coverage",
    accent: "neutral",
  },
  {
    id: "findings",
    label: "Security findings",
    value: "17",
    subLeft: "5 require attention",
    subRight: "-4 this week",
    accent: "neutral",
  },
  {
    id: "critical",
    label: "Critical risks",
    value: "03",
    subLeft: "2 paths to sensitive data",
    subRight: "Needs review",
    accent: "crimson",
  },
  {
    id: "last-analysis",
    label: "LAST ANALYSIS",
    value: "14 min ago",
    subLeft: "Complete",
    subRight: "",
    hasStatusCheck: true,
    accent: "neutral",
  },
];

export const NORTHSTAR_ASSETS: TopologyAsset[] = [
  {
    id: "internet",
    name: "Internet",
    role: "Public",
    vendorModel: "External WAN Transit",
    ip: "0.0.0.0/0",
    zone: "Untrusted",
    trustLevel: "untrusted",
    status: "monitored",
    discoveredInWave: 1,
  },
  {
    id: "rtr-edge-01",
    name: "RTR-EDGE-01",
    role: "Internet edge",
    vendorModel: "Cisco ASR 1001-X · IOS-XE 17.9",
    ip: "203.0.113.1",
    zone: "Edge Perimeter",
    trustLevel: "perimeter",
    status: "monitored",
    discoveredInWave: 1,
  },
  {
    id: "sw-core-01",
    name: "SW-CORE-01",
    role: "Core network",
    vendorModel: "Arista 7050X3 · EOS 4.30.2F",
    ip: "10.10.0.1",
    zone: "Core Backbone",
    trustLevel: "corporate",
    status: "monitored",
    discoveredInWave: 1,
  },
  {
    id: "vlan-40-guest",
    name: "VLAN 40 - Guest",
    role: "Low trust",
    vendorModel: "Aruba ClearPass Guest Segment",
    ip: "172.16.40.0/24",
    zone: "Guest Access",
    trustLevel: "low",
    status: "monitored",
    discoveredInWave: 2,
  },
  {
    id: "staff-endpoints",
    name: "Staff endpoints",
    role: "Corporate",
    vendorModel: "142 Managed Workstations",
    ip: "10.20.0.0/16",
    zone: "Corporate LAN",
    trustLevel: "corporate",
    status: "monitored",
    discoveredInWave: 2,
  },
  {
    id: "fw-dc-01",
    name: "FW-DC-01",
    role: "Perimeter",
    vendorModel: "Palo Alto · PAN-OS 11.0.3",
    ip: "10.10.10.2",
    zone: "Data Centre Boundary",
    trustLevel: "perimeter",
    status: "risk",
    discoveredInWave: 1,
  },
  {
    id: "srv-cust-01",
    name: "SRV-CUST-01",
    role: "Customer data",
    vendorModel: "PostgreSQL Ledger · RHEL 9.3",
    ip: "10.40.8.12",
    zone: "Restricted Vault",
    trustLevel: "restricted",
    status: "risk",
    discoveredInWave: 2,
  },
  {
    id: "vpn-gw-01",
    name: "VPN-GW-01",
    role: "Remote gateway",
    vendorModel: "Fortinet FortiGate 200F · 7.4",
    ip: "198.51.100.14",
    zone: "Remote Access",
    trustLevel: "perimeter",
    status: "monitored",
    discoveredInWave: 3,
  },
  {
    id: "cloud-aws-prod",
    name: "AWS-VPC-PROD",
    role: "Cloud infrastructure",
    vendorModel: "AWS Transit Gateway · ap-south-1",
    ip: "10.80.0.0/16",
    zone: "Hybrid Cloud",
    trustLevel: "cloud",
    status: "monitored",
    discoveredInWave: 3,
  },
];

export const FW_DC_01_RULES: FirewallRuleRow[] = [
  {
    id: "R-104",
    name: "Corp-Staff-Ledger-HTTPS",
    source: "Staff endpoints (10.20.0.0/16)",
    destination: "Core App / SRV-CUST-01",
    service: "TCP/443",
    action: "ALLOW",
    logging: true,
    hits30d: 48210,
  },
  {
    id: "R-118",
    name: "Allow-Guest-Legacy-Transit",
    source: "VLAN 40 - Guest (172.16.40.0/24)",
    destination: "Customer-Data (10.40.8.0/24)",
    service: "TCP/443, 5432, 8443",
    action: "ALLOW",
    logging: false,
    hits30d: 19,
    flag: "Excessive access + logging off",
  },
  {
    id: "R-042",
    name: "Temp-Vendor-2023",
    source: "203.0.113.88/32",
    destination: "DMZ-Jump-02",
    service: "TCP/22, 3389",
    action: "ALLOW",
    logging: false,
    hits30d: 0,
    flag: "Unused 214 days (shadow rule)",
  },
  {
    id: "R-121",
    name: "VPN-To-Vault-Fallback",
    source: "VPN-GW-01 Pool",
    destination: "10.40.8.0/24",
    service: "ANY",
    action: "ALLOW",
    logging: false,
    hits30d: 7,
    flag: "Inconsistent TLS + missing logs",
  },
];

export const AUDIT_FINDINGS: AuditFindingItem[] = [
  {
    id: "F-01",
    ruleId: "Rule #118",
    device: "FW-DC-01",
    category: "Excessive access permissions",
    title: "Guest VLAN permitted across Customer Data boundary",
    detail: "VLAN 40 - Guest (172.16.40.0/24) can reach SRV-CUST-01 on PostgreSQL/HTTPS ports.",
    framework: "PCI-DSS 1.3 · CIS PAN-OS 3.4",
    severity: "CRITICAL",
    status: "Open · Modeled exposure",
  },
  {
    id: "F-02",
    ruleId: "Rule #042",
    device: "FW-DC-01",
    category: "Unused firewall policies",
    title: "14 stale / zero-hit firewall rules retained",
    detail: "Legacy vendor rule Temp-Vendor-2023 shows 0 hits over 214 days and shadows strict deny rules.",
    framework: "CIS Control 4.4 · RBI IT Governance",
    severity: "MEDIUM",
    status: "Open · Cleanup candidate",
  },
  {
    id: "F-03",
    ruleId: "Rule #118 / #121",
    device: "FW-DC-01",
    category: "Missing logging",
    title: "Session-end audit logging disabled on perimeter rules",
    detail: "Log at Session End is unset on 2 high-privilege transit rules, creating forensic blind spots.",
    framework: "CERT-In 180-Day Mandate · SOC2 CC7.2",
    severity: "HIGH",
    status: "Open · Audit gap",
  },
  {
    id: "F-04",
    ruleId: "Profile TLS-v1",
    device: "FW-DC-01 / VPN-GW-01",
    category: "Inconsistent security settings",
    title: "Asymmetric zone inspection across perimeter & VPN",
    detail: "VPN-GW-01 enforces strict app-ID while FW-DC-01 permits service 'ANY' fallback.",
    framework: "NIST 800-41 · DPDP Safeguards",
    severity: "HIGH",
    status: "Open · Drift detected",
  },
];

export const INSIDER_BEHAVIOUR_DATA = {
  subjectId: "USR-0419",
  displayName: "E. Vance",
  role: "Senior Data Operations Analyst",
  department: "Settlements & Reporting",
  riskLevel: "Elevated",
  riskScore: 78,
  confidence: 86,
  statusLabel: "Requires Security Investigation",
  disclaimer:
    "Simulated behavioural correlation indicator. Flags anomalous access patterns for analyst review — does not assert intent or guilt.",
  baselineSummary: {
    window: "09:00 – 18:30 IST",
    avgDailyExport: "14 MB / day",
    usualDevice: "CORP-WS-084 (Corporate LAN)",
    typicalSource: "Staff endpoints",
  },
  observedSummary: {
    window: "02:14 IST (Off-hours)",
    observedExport: "312 MB staged query",
    observedPath: "VPN-GW-01 → FW-DC-01 (#121) → SRV-CUST-01",
    deviationFactor: "22× 30-day average",
  },
  signals: [
    {
      id: "SIG-01",
      timestamp: "02:14:08 IST",
      category: "Temporal Baseline Deviation",
      description: "VPN authentication outside 90-day working-hour distribution (+4.2σ).",
      deviation: "+4.2σ",
      weight: "High",
    },
    {
      id: "SIG-02",
      timestamp: "02:17:41 IST",
      category: "Data Access Volume Spike",
      description: "312 MB read query against SRV-CUST-01 customer ledger replica.",
      deviation: "22× baseline",
      weight: "High",
    },
    {
      id: "SIG-03",
      timestamp: "02:17:45 IST",
      category: "Control Plane Correlation",
      description: "Session traversed FW-DC-01 Rule #121 where session-end logging is disabled.",
      deviation: "Log gap",
      weight: "Context",
    },
  ] as InsiderSignal[],
  timelinePoints: [
    { label: "D-14", baseline: 12, observed: 11 },
    { label: "D-12", baseline: 15, observed: 14 },
    { label: "D-10", baseline: 14, observed: 16 },
    { label: "D-08", baseline: 13, observed: 12 },
    { label: "D-06", baseline: 16, observed: 18 },
    { label: "D-04", baseline: 14, observed: 15 },
    { label: "D-02", baseline: 15, observed: 21 },
    { label: "Today", baseline: 14, observed: 312 },
  ],
};

export const WALKTHROUGH_SCENES: WalkthroughSceneMeta[] = [
  {
    id: 1,
    key: "enterprise-problem",
    code: "SCENE 01 / 09",
    title: "THE ENTERPRISE PROBLEM",
    subtitle: "Fragmented multi-vendor networks operating in isolated silos",
    durationSec: 16,
    workflowTag: "CHALLENGE",
    narration:
      "Today's enterprises depend on complex networks, multiple vendors and interconnected security systems. But how can an organisation understand whether its entire environment is actually secure?",
  },
  {
    id: 2,
    key: "introducing-netra",
    code: "SCENE 02 / 09",
    title: "INTRODUCING NETRA-AI",
    subtitle: "AI-driven multi-vendor network security compliance & intelligence",
    durationSec: 10,
    workflowTag: "PLATFORM",
    narration:
      "NETRA-AI is an AI-driven multi-vendor network security compliance and intelligence platform.",
  },
  {
    id: 3,
    key: "infrastructure-discovery",
    code: "SCENE 03 / 09",
    title: "INFRASTRUCTURE DISCOVERY",
    subtitle: "Mapping routers, switches, firewalls, VPNs & cloud into one topology",
    durationSec: 11,
    workflowTag: "DISCOVER",
    narration:
      "NETRA-AI begins by discovering and mapping the enterprise infrastructure.",
  },
  {
    id: 4,
    key: "configuration-auditing",
    code: "SCENE 04 / 09",
    title: "CONFIGURATION AUDITING",
    subtitle: "Multi-vendor AI inspection across IOS-XE, EOS & PAN-OS policies",
    durationSec: 13,
    workflowTag: "AUDIT",
    narration:
      "It analyses configurations across different vendors and identifies potential security weaknesses.",
  },
  {
    id: 5,
    key: "attack-path-intelligence",
    code: "SCENE 05 / 09",
    title: "ATTACK-PATH INTELLIGENCE",
    subtitle: "Tracing cross-boundary exposure routes toward sensitive data",
    durationSec: 14,
    workflowTag: "ANALYSE",
    narration:
      "It correlates network relationships to identify potentially exposed paths and understand how individual weaknesses can combine.",
  },
  {
    id: 6,
    key: "insider-threat-intelligence",
    code: "SCENE 06 / 09",
    title: "INSIDER THREAT INTELLIGENCE",
    subtitle: "Identity verification, behavioural baselines & anomalous data movement",
    durationSec: 14,
    workflowTag: "DETECT",
    narration:
      "NETRA-AI also analyses user behaviour and access patterns to identify potential insider threats and suspicious data movement.",
  },
  {
    id: 7,
    key: "unified-intelligence",
    code: "SCENE 07 / 09",
    title: "UNIFIED AI INTELLIGENCE",
    subtitle: "Converging all telemetry into one enterprise risk engine",
    durationSec: 14,
    workflowTag: "CORRELATE",
    narration:
      "By correlating information across the entire environment, NETRA-AI gives security teams a unified understanding of enterprise risk.",
  },
  {
    id: 8,
    key: "remediation-protection",
    code: "SCENE 08 / 09",
    title: "REMEDIATION AND PROTECTION",
    subtitle: "Recommended fix, isolated sandbox validation & handler alert",
    durationSec: 14,
    workflowTag: "VALIDATE",
    narration:
      "It helps security teams prioritise risks, validate corrective actions and coordinate protective responses.",
  },
  {
    id: 9,
    key: "final-reveal",
    code: "SCENE 09 / 09",
    title: "UNIFIED ENTERPRISE SECURITY INTELLIGENCE",
    subtitle: "See the entire security environment. Understand the risks. Validate the protection.",
    durationSec: 14,
    workflowTag: "REPORT",
    narration:
      "See the entire security environment. Understand the risks. Validate the protection.",
  },
];

export const WORKFLOW_STAGES = [
  "DISCOVER",
  "AUDIT",
  "ANALYSE",
  "DETECT",
  "CORRELATE",
  "VALIDATE",
  "REPORT",
];
