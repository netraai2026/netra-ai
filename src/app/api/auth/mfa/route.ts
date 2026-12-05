import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requireUser } from "@/lib/server/auth";
import {
  generateTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from "@/lib/server/crypto";
import { mutateDb } from "@/lib/server/store";

const mfaActionSchema = z.object({
  action: z.enum(["setup", "enable", "disable"]),
  code: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = mfaActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid MFA request." }, { status: 400 });
  }

  if (parsed.data.action === "setup") {
    const secret = await mutateDb((db) => {
      const emp = db.employees.find((e) => e.id === auth.user.id);
      if (!emp) return null;
      if (!emp.mfaSecret) {
        emp.mfaSecret = generateTotpSecret();
      }
      return emp.mfaSecret;
    });
    if (!secret) return NextResponse.json({ error: "User not found." }, { status: 404 });
    const otpauthUrl = `otpauth://totp/NETRA-AI:${encodeURIComponent(
      auth.user.email
    )}?secret=${secret}&issuer=NETRA-AI`;
    return NextResponse.json({
      secret,
      otpauthUrl,
      sampleCodeForVerification:
        process.env.NODE_ENV !== "production" ? generateTotpCode(secret) : undefined,
    });
  }

  if (parsed.data.action === "enable") {
    const code = parsed.data.code ?? "";
    const ok = await mutateDb((db) => {
      const emp = db.employees.find((e) => e.id === auth.user.id);
      if (!emp || !emp.mfaSecret) return false;
      if (!verifyTotpCode(emp.mfaSecret, code)) return false;
      emp.mfaEnabled = true;
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "MFA_ENABLED",
        module: "security",
        severity: "info",
        metadata: {},
      });
      return true;
    });
    if (!ok) {
      return NextResponse.json({ error: "Invalid verification code." }, { status: 400 });
    }
    return NextResponse.json({ ok: true, mfaEnabled: true });
  }

  await mutateDb((db) => {
    const emp = db.employees.find((e) => e.id === auth.user.id);
    if (emp) {
      emp.mfaEnabled = false;
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "MFA_DISABLED",
        module: "security",
        severity: "warning",
        metadata: {},
      });
    }
  });
  return NextResponse.json({ ok: true, mfaEnabled: false });
}
