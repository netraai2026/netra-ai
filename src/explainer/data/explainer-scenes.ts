export const NETRA_PALETTE = {
  black: "#090909",
  graphite: "#171717",
  graphiteBorder: "#262626",
  silver: "#BFC2C7",
  white: "#FFFFFF",
  grey: "#929292",
  crimson: "#D7193F",
  emerald: "#22C55E",
} as const;

export const ELEVENLABS_VOICE_ID = "FmBhnvP58BK0vz65OOj7";
export const ELEVENLABS_VOICE_URL =
  "https://elevenlabs.io/voices/FmBhnvP58BK0vz65OOj7";

export interface ExplainerSceneMeta {
  id: number;
  key: string;
  code: string;
  title: string;
  subtitle: string;
  durationSec: number;
  workflowTag: string;
  narration: string;
  sfxCue: string;
}

export const EXPLAINER_SCENES: ExplainerSceneMeta[] = [
  {
    id: 1,
    key: "enterprise-security-problem",
    code: "SCENE 01 / 08",
    title: "THE ENTERPRISE SECURITY PROBLEM",
    subtitle:
      "Multi-vendor infrastructure, cloud environments & thousands of access points",
    durationSec: 18,
    workflowTag: "CHALLENGE",
    narration:
      "Modern enterprises depend on increasingly complex digital infrastructure. Multiple vendors, interconnected networks, cloud environments and thousands of access points. But how can organisations understand whether their entire security environment is working together effectively?",
    sfxCue: "sub-pulse",
  },
  {
    id: 2,
    key: "introducing-netra-ai",
    code: "SCENE 02 / 08",
    title: "INTRODUCING NETRA-AI",
    subtitle:
      "AI-driven multi-vendor network security compliance & intelligence platform",
    durationSec: 12,
    workflowTag: "PLATFORM",
    narration:
      "Introducing NETRA-AI. An AI-driven multi-vendor network security compliance and intelligence platform designed to bring enterprise security visibility together.",
    sfxCue: "logo-swell",
  },
  {
    id: 3,
    key: "infrastructure-discovery",
    code: "SCENE 03 / 08",
    title: "INFRASTRUCTURE DISCOVERY",
    subtitle:
      "Discovering & mapping routers, switches, firewalls, VPNs, cloud & servers",
    durationSec: 13,
    workflowTag: "DISCOVER",
    narration:
      "NETRA-AI begins by discovering and mapping enterprise infrastructure, bringing visibility across different vendors, devices and network environments.",
    sfxCue: "discovery-ping",
  },
  {
    id: 4,
    key: "configuration-auditing-compliance",
    code: "SCENE 04 / 08",
    title: "CONFIGURATION AUDITING AND COMPLIANCE",
    subtitle:
      "Evaluating multi-vendor controls against compliance frameworks & policies",
    durationSec: 16,
    workflowTag: "AUDIT",
    narration:
      "It analyses configurations across multiple vendors, identifies potential misconfigurations and evaluates security controls against recognised compliance frameworks and organisational policies.",
    sfxCue: "audit-scan",
  },
  {
    id: 5,
    key: "attack-path-intelligence",
    code: "SCENE 05 / 08",
    title: "ATTACK-PATH INTELLIGENCE",
    subtitle:
      "Tracing trust boundaries & exposed paths toward sensitive enterprise data",
    durationSec: 15,
    workflowTag: "ANALYSE",
    narration:
      "NETRA-AI goes beyond isolated security checks. It analyses how network components interact to identify potentially exposed paths and understand how individual weaknesses can create wider enterprise risks.",
    sfxCue: "risk-alert",
  },
  {
    id: 6,
    key: "insider-threat-intelligence",
    code: "SCENE 06 / 08",
    title: "INSIDER THREAT INTELLIGENCE",
    subtitle:
      "Correlating identity, access permissions, activity & behavioural signals",
    durationSec: 16,
    workflowTag: "DETECT",
    narration:
      "With Insider Threat Intelligence, NETRA-AI analyses identity, access and behavioural signals to identify unusual activity and potential unauthorised data movement, helping security teams investigate risks earlier.",
    sfxCue: "correlation-ping",
  },
  {
    id: 7,
    key: "unified-intelligence-remediation",
    code: "SCENE 07 / 08",
    title: "UNIFIED INTELLIGENCE AND REMEDIATION",
    subtitle:
      "Correlating enterprise risk & validating remediation in an isolated sandbox",
    durationSec: 16,
    workflowTag: "VALIDATE",
    narration:
      "By correlating intelligence across the enterprise, NETRA-AI helps security teams understand interconnected risks, prioritise remediation and validate proposed improvements before deployment.",
    sfxCue: "validation-lock",
  },
  {
    id: 8,
    key: "final-reveal",
    code: "SCENE 08 / 08",
    title: "UNIFIED ENTERPRISE SECURITY INTELLIGENCE",
    subtitle:
      "See the entire security environment. Understand the risks. Validate the protection.",
    durationSec: 14,
    workflowTag: "REPORT",
    narration:
      "NETRA-AI brings infrastructure visibility, security compliance and intelligent risk analysis together. Because enterprise security deserves more than isolated protection. It deserves unified intelligence.",
    sfxCue: "final-resolve",
  },
];

export const EXPLAINER_WORKFLOW_STAGES = [
  "DISCOVER",
  "AUDIT",
  "ANALYSE",
  "DETECT",
  "CORRELATE",
  "VALIDATE",
  "REPORT",
] as const;

export const SIMULATED_AUDIT_FINDINGS = [
  {
    id: "SIM-F01",
    category: "Excessive permissions",
    device: "FW-DC-01 · PAN-OS 11.0.3",
    detail: "Guest VLAN 40 permitted across Customer Data boundary (Rule #118)",
    framework: "PCI-DSS 1.3",
    severity: "CRITICAL" as const,
  },
  {
    id: "SIM-F02",
    category: "Unused firewall rules",
    device: "FW-DC-01 · Rule #042",
    detail: "14 zero-hit legacy rules retained (Temp-Vendor-2023, 214d idle)",
    framework: "CIS Control 4.4",
    severity: "MEDIUM" as const,
  },
  {
    id: "SIM-F03",
    category: "Missing logging",
    device: "FW-DC-01 · Rule #118 / #121",
    detail: "Session-end audit logging disabled on perimeter transit policies",
    framework: "SOC2 CC7.2 · CERT-In",
    severity: "HIGH" as const,
  },
  {
    id: "SIM-F04",
    category: "Configuration inconsistencies",
    device: "RTR-EDGE-01 / VPN-GW-01",
    detail: "Asymmetric TLS inspection & service ANY fallback across edge",
    framework: "NIST 800-41",
    severity: "HIGH" as const,
  },
  {
    id: "SIM-F05",
    category: "Compliance gaps",
    device: "AWS-VPC-PROD · SW-CORE-01",
    detail: "S3 VPC endpoint policy & VLAN ACL drift against baseline",
    framework: "ISO 27001 A.13",
    severity: "HIGH" as const,
  },
] as const;
