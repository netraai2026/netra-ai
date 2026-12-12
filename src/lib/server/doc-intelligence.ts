import zlib from "zlib";
import { DailyReport, NetraDatabase, PublicUser, WorkSubmission } from "@/lib/types";
import { userHasPermission } from "@/lib/server/auth";

/**
 * Extract readable text from an uploaded Office Open XML (.docx/.pptx/.xlsx)
 * buffer by scanning ZIP entries with Node's built-in zlib (zero external deps).
 */
function extractOoxmlText(buf: Buffer): string {
  const texts: string[] = [];
  let offset = 0;
  while (offset + 30 < buf.length) {
    // Local file header signature: 0x04034b50
    if (buf.readUInt32LE(offset) !== 0x04034b50) {
      offset += 1;
      continue;
    }
    const compression = buf.readUInt16LE(offset + 8);
    const compressedSize = buf.readUInt32LE(offset + 18);
    const fileNameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + fileNameLen + extraLen;
    const entryName = buf.subarray(nameStart, nameStart + fileNameLen).toString("utf8");

    if (compressedSize > 0 && dataStart + compressedSize <= buf.length) {
      if (
        entryName.endsWith(".xml") &&
        (entryName.includes("document") ||
          entryName.includes("slide") ||
          entryName.includes("sharedStrings") ||
          entryName.includes("sheet"))
      ) {
        try {
          const rawSlice = buf.subarray(dataStart, dataStart + compressedSize);
          const xmlBuf = compression === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
          const xml = xmlBuf.toString("utf8");
          const stripped = xml
            .replace(/<\/w:p>|<\/a:p>|<\/row>/g, "\n")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (stripped) texts.push(stripped);
        } catch {
          // Skip malformed/encrypted XML entry
        }
      }
      offset = dataStart + compressedSize;
    } else {
      offset += 30;
    }
  }
  return texts.join("\n").trim();
}

/**
 * Extract readable text from a PDF buffer by inspecting uncompressed text
 * operators and inflating FlateDecode streams when present.
 */
function extractPdfText(buf: Buffer): string {
  const chunks: string[] = [];
  const rawLatin = buf.toString("latin1");

  // Inflate FlateDecode streams
  const streamRegex = /stream\r?\n([\s\S]*?)endstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(rawLatin)) !== null) {
    const streamStr = match[1];
    const streamBuf = Buffer.from(streamStr, "latin1");
    let decoded = "";
    try {
      decoded = zlib.inflateSync(streamBuf).toString("latin1");
    } catch {
      decoded = streamStr;
    }
    const parenMatches = decoded.match(/\(([^()\\]{2,200})\)/g);
    if (parenMatches) {
      chunks.push(
        parenMatches
          .map((m) => m.slice(1, -1).replace(/\\[nrt]/g, " "))
          .join(" ")
      );
    }
  }

  // Fallback: direct readable ASCII strings in PDF body
  if (chunks.length === 0) {
    const ascii = rawLatin.match(/[A-Za-z0-9 ,.;:!?()'"/-]{18,}/g);
    if (ascii) chunks.push(ascii.slice(0, 120).join(" "));
  }

  return chunks.join("\n").replace(/\s+/g, " ").trim();
}

export function extractTextFromBase64File(fileName: string, base64Content: string): string {
  try {
    const buf = Buffer.from(base64Content, "base64");
    const lower = fileName.toLowerCase();

    let extracted = "";
    if (lower.endsWith(".docx") || lower.endsWith(".pptx") || lower.endsWith(".xlsx")) {
      extracted = extractOoxmlText(buf);
    } else if (lower.endsWith(".pdf")) {
      extracted = extractPdfText(buf);
    } else {
      extracted = buf.toString("utf8");
    }

    if (!extracted.trim()) {
      extracted = buf
        .toString("utf8")
        .replace(/[^\x20-\x7E\r\n]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    return extracted
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]/g, " ")
      .replace(/[\uD800-\uDFFF]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 16000);
  } catch {
    return "";
  }
}

export function extractKeyFacts(text: string, fallbackTitle: string): string[] {
  const clean = text.replace(/\r/g, "\n").trim();
  if (!clean) return [fallbackTitle];
  const sentences = clean
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 18 && s.length <= 240);
  return Array.from(new Set(sentences)).slice(0, 6);
}

export function inferDayNumber(hint: string, existingCount: number): number {
  const m = hint.match(/\bday\s*0*(\d{1,3})\b/i);
  if (m) return Number(m[1]);
  return Math.max(1, existingCount + 1);
}

export function parsePromptDayRange(prompt: string): { dayFrom?: number; dayTo?: number } {
  const rangeMatch = prompt.match(/\bday\s*0*(\d+)\s*(?:to|through|-|–)\s*day\s*0*(\d+)\b/i);
  if (rangeMatch) {
    return { dayFrom: Number(rangeMatch[1]), dayTo: Number(rangeMatch[2]) };
  }
  const untilMatch = prompt.match(/\b(?:until|up to|through|till|by)\s*day\s*0*(\d+)\b/i);
  if (untilMatch) {
    return { dayFrom: 1, dayTo: Number(untilMatch[1]) };
  }
  const singleMatch = prompt.match(/\bday\s*0*(\d+)\b/i);
  if (singleMatch) {
    return { dayFrom: Number(singleMatch[1]), dayTo: Number(singleMatch[1]) };
  }
  return {};
}

export interface ScopedReportSources {
  submissions: WorkSubmission[];
  dailyReports: DailyReport[];
  researchHighlights: { code: string; title: string; findings: string[] }[];
  knowledgeTitles: string[];
}

export function retrieveScopedReportSources(params: {
  db: NetraDatabase;
  user: PublicUser;
  prompt: string;
  dayFrom?: number | null;
  dayTo?: number | null;
  departmentId?: string | null;
  contributorId?: string | null;
  includeSubmissionIds?: string[];
  includeDailyReportIds?: string[];
}): ScopedReportSources {
  const { db, user, prompt } = params;
  const canSeeAll = user.isSuperAdmin || userHasPermission(user, "submissions", "approve");
  const canViewResearch = user.isSuperAdmin || userHasPermission(user, "research", "view");

  const inferredRange = parsePromptDayRange(prompt);
  const effectiveFrom = params.dayFrom ?? inferredRange.dayFrom ?? null;
  const effectiveTo = params.dayTo ?? inferredRange.dayTo ?? null;

  let submissions = canSeeAll
    ? db.submissions
    : db.submissions.filter((s) => s.employeeId === user.id);

  let dailyReports = canSeeAll
    ? db.dailyReports
    : db.dailyReports.filter((d) => d.employeeId === user.id);

  if (params.includeSubmissionIds && params.includeSubmissionIds.length > 0) {
    const allow = new Set(params.includeSubmissionIds);
    submissions = submissions.filter((s) => allow.has(s.id));
  }
  if (params.includeDailyReportIds && params.includeDailyReportIds.length > 0) {
    const allow = new Set(params.includeDailyReportIds);
    dailyReports = dailyReports.filter((d) => allow.has(d.id));
  }

  if (params.departmentId) {
    submissions = submissions.filter((s) => s.departmentId === params.departmentId);
  }
  if (params.contributorId) {
    submissions = submissions.filter((s) => s.employeeId === params.contributorId);
    dailyReports = dailyReports.filter((d) => d.employeeId === params.contributorId);
  }

  if (effectiveFrom !== null || effectiveTo !== null) {
    submissions = submissions.filter((s) => {
      const day = s.dayNumber ?? inferDayNumber(`${s.title} ${s.description}`, 0);
      if (effectiveFrom !== null && day < effectiveFrom) return false;
      if (effectiveTo !== null && day > effectiveTo) return false;
      return true;
    });
    dailyReports = dailyReports.filter((d) => {
      const day = d.dayNumber ?? inferDayNumber(d.accomplishments, 0);
      if (effectiveFrom !== null && day < effectiveFrom) return false;
      if (effectiveTo !== null && day > effectiveTo) return false;
      return true;
    });
  }

  const researchHighlights = canViewResearch
    ? db.researchProjects.map((rp) => ({
        code: rp.code,
        title: rp.title,
        findings: rp.findings.map((f) => `${f.title}: ${f.summary}`),
      }))
    : [];

  const qTerms = prompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  const knowledgeTitles = db.knowledgeDocs
    .filter(
      (k) =>
        k.isPublished &&
        (qTerms.length === 0 ||
          qTerms.some((t) => `${k.title} ${k.contentMarkdown}`.toLowerCase().includes(t)))
    )
    .slice(0, 6)
    .map((k) => k.title);

  return {
    submissions,
    dailyReports,
    researchHighlights,
    knowledgeTitles,
  };
}
