import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, attachSessionCookie, toPublicUser } from "@/lib/server/auth";
import { hashPassword, sha256, signSessionToken } from "@/lib/server/crypto";
import { hydrateDb, mutateDb } from "@/lib/server/store";

const acceptInviteSchema = z.object({
  token: z.string().min(8),
  password: z.string().min(6),
  fullName: z.string().min(2).optional(),
});

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 400 });
  }
  const db = await hydrateDb();
  const tokenHash = sha256(token);
  const inv = db.invitations.find((i) => i.tokenHash === tokenHash);
  if (!inv || inv.status !== "pending" || new Date(inv.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "Invitation invalid or expired." }, { status: 404 });
  }
  return NextResponse.json({
    invitation: {
      email: inv.email,
      fullName: inv.fullName,
      expiresAt: inv.expiresAt,
    },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const parsed = acceptInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid token and password (10+ chars) required." }, { status: 400 });
  }

  const tokenHash = sha256(parsed.data.token);
  const res = await mutateDb((db) => {
    const inv = db.invitations.find((i) => i.tokenHash === tokenHash);
    if (!inv || inv.status !== "pending" || new Date(inv.expiresAt).getTime() < Date.now()) {
      return { ok: false as const, error: "Invitation invalid or expired." };
    }
    if (db.employees.some((e) => e.email.toLowerCase() === inv.email.toLowerCase())) {
      return { ok: false as const, error: "Account already exists for this email." };
    }

    const id = `emp-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const empCount = db.employees.length + 1;
    const newEmp = {
      id,
      employeeCode: `NTR-${String(empCount).padStart(3, "0")}`,
      email: inv.email.toLowerCase(),
      fullName: parsed.data.fullName?.trim() || inv.fullName,
      departmentId: inv.departmentId,
      teamId: null,
      designationId: inv.designationId,
      reportingManagerId: null,
      joiningDate: now.slice(0, 10),
      skills: [],
      tags: ["Invited Onboarding"],
      bio: "",
      workLocation: "HQ / Hybrid",
      employmentType: "full_time" as const,
      accountStatus: "active" as const,
      isAdminAccount: false,
      mfaEnabled: false,
      passwordHash: hashPassword(parsed.data.password.trim()),
      roleIds: inv.roleId ? [inv.roleId] : ["role-employee"],
      lastLoginAt: now,
      createdAt: now,
    };
    db.employees.push(newEmp);
    inv.status = "accepted";
    appendAuditLog(db, {
      actorId: id,
      actorEmail: newEmp.email,
      action: "INVITATION_ACCEPTED",
      module: "employees",
      severity: "info",
      metadata: { invitationId: inv.id },
    });
    const pub = toPublicUser(db, newEmp);
    const token = signSessionToken({
      userId: id,
      email: newEmp.email,
      isAdminSession: false,
      mfaVerified: false,
      exp: Date.now() + 12 * 3600 * 1000,
    });
    return { ok: true as const, user: pub, token };
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }
  const response = NextResponse.json({ ok: true, user: res.user });
  return attachSessionCookie(response, res.token);
}
