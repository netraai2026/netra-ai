import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog } from "@/lib/server/auth";
import { hashPassword, sha256 } from "@/lib/server/crypto";
import { hydrateDb, mutateDb } from "@/lib/server/store";

const resetTokens = new Map<string, { email: string; expiresAt: number }>();

const requestSchema = z.object({
  action: z.enum(["request", "complete"]),
  email: z.string().email().optional(),
  token: z.string().optional(),
  newPassword: z.string().min(6).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid password reset payload." }, { status: 400 });
  }

  if (parsed.data.action === "request") {
    const email = parsed.data.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email required." }, { status: 400 });
    }
    const db = await hydrateDb();
    const emp = db.employees.find((e) => e.email.toLowerCase() === email);
    if (emp) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      resetTokens.set(sha256(rawToken), {
        email,
        expiresAt: Date.now() + 30 * 60 * 1000,
      });
      await mutateDb((draft) => {
        appendAuditLog(draft, {
          actorId: emp.id,
          actorEmail: emp.email,
          action: "PASSWORD_RESET_REQUESTED",
          module: "security",
          severity: "info",
          metadata: { emailConfigured: Boolean(process.env.RESEND_API_KEY) },
        });
      });
      // Only return preview token in non-production when email provider is unconfigured
      return NextResponse.json({
        ok: true,
        message: "If an account exists, a password recovery token has been issued.",
        devResetToken:
          !process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production"
            ? rawToken
            : undefined,
      });
    }
    return NextResponse.json({
      ok: true,
      message: "If an account exists, a password recovery token has been issued.",
    });
  }

  const token = parsed.data.token?.trim();
  const newPassword = parsed.data.newPassword;
  if (!token || !newPassword) {
    return NextResponse.json({ error: "Token and new password (10+ chars) required." }, { status: 400 });
  }
  const entry = resetTokens.get(sha256(token));
  if (!entry || entry.expiresAt < Date.now()) {
    return NextResponse.json({ error: "Reset token invalid or expired." }, { status: 400 });
  }

  await mutateDb((db) => {
    const emp = db.employees.find((e) => e.email.toLowerCase() === entry.email);
    if (emp) {
      emp.passwordHash = hashPassword(newPassword);
      appendAuditLog(db, {
        actorId: emp.id,
        actorEmail: emp.email,
        action: "PASSWORD_RESET_COMPLETED",
        module: "security",
        severity: "warning",
        metadata: {},
      });
    }
  });
  resetTokens.delete(sha256(token));
  return NextResponse.json({ ok: true });
}
