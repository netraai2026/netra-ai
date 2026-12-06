import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  AuditLog,
  EmployeeProfile,
  NetraDatabase,
  PermissionAction,
  PortalModule,
  PublicUser,
} from "@/lib/types";
import {
  generateTotpSecret,
  hashPassword,
  sha256,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  verifyTotpCode,
} from "@/lib/server/crypto";
import { hydrateDb, mutateDb, readDb } from "@/lib/server/store";

export const SESSION_COOKIE_NAME = "netra_session";

export function toPublicUser(db: NetraDatabase, emp: EmployeeProfile): PublicUser {
  const roles = db.roles.filter((r) => emp.roleIds.includes(r.id));
  const isSuperAdmin = roles.some((r) => r.isSuperAdmin);
  const permMap = new Map<string, { module: PortalModule; action: PermissionAction }>();
  for (const r of roles) {
    for (const p of r.permissions) {
      permMap.set(`${p.module}:${p.action}`, p);
    }
  }
  const dept = db.departments.find((d) => d.id === emp.departmentId);
  const desig = db.designations.find((d) => d.id === emp.designationId);

  return {
    id: emp.id,
    employeeCode: emp.employeeCode,
    email: emp.email,
    fullName: emp.fullName,
    headline: emp.headline,
    avatarUrl: emp.avatarUrl,
    departmentId: emp.departmentId,
    departmentName: dept?.name,
    teamId: emp.teamId,
    designationId: emp.designationId,
    designationTitle: desig?.title,
    reportingManagerId: emp.reportingManagerId,
    joiningDate: emp.joiningDate,
    skills: emp.skills,
    tags: emp.tags,
    bio: emp.bio,
    workLocation: emp.workLocation,
    employmentType: emp.employmentType,
    accountStatus: emp.accountStatus,
    isAdminAccount: emp.isAdminAccount,
    mfaEnabled: emp.mfaEnabled,
    roleIds: emp.roleIds,
    roleNames: roles.map((r) => r.name),
    isSuperAdmin,
    permissions: Array.from(permMap.values()),
    lastLoginAt: emp.lastLoginAt,
    lastSeenAt: emp.lastSeenAt || emp.lastLoginAt,
  };
}

export function userHasPermission(
  user: PublicUser | null,
  module: PortalModule,
  action: PermissionAction
): boolean {
  if (!user || user.accountStatus !== "active") return false;
  if (user.isSuperAdmin) return true;
  return user.permissions.some((p) => p.module === module && p.action === action);
}

export async function getCurrentUser(): Promise<{
  user: PublicUser | null;
  isAdminSession: boolean;
}> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(raw);
  if (!payload) return { user: null, isAdminSession: false };

  const db = await hydrateDb();
  const emp = db.employees.find((e) => e.id === payload.userId);
  if (!emp || emp.accountStatus !== "active") {
    return { user: null, isAdminSession: false };
  }
  return { user: toPublicUser(db, emp), isAdminSession: payload.isAdminSession };
}

export async function requireUser(): Promise<
  { ok: true; user: PublicUser; isAdminSession: boolean } | { ok: false; response: NextResponse }
> {
  const { user, isAdminSession } = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { ok: true, user, isAdminSession };
}

export async function requirePermission(
  module: PortalModule,
  action: PermissionAction
): Promise<
  { ok: true; user: PublicUser; isAdminSession: boolean } | { ok: false; response: NextResponse }
> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  if (!userHasPermission(auth.user, module, action)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Forbidden: requires ${module}:${action} permission` },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export function appendAuditLog(
  db: NetraDatabase,
  entry: Omit<AuditLog, "id" | "createdAt">
): void {
  db.auditLogs.unshift({
    id: `aud-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    ...entry,
  });
  if (db.auditLogs.length > 2000) {
    db.auditLogs = db.auditLogs.slice(0, 2000);
  }
}

export function getBootstrapStatus(): {
  hasSuperAdmin: boolean;
  bootstrapConsumed: boolean;
  bootstrapSecretConfigured: boolean;
} {
  const db = readDb();
  const superAdminRoleIds = new Set(
    db.roles.filter((r) => r.isSuperAdmin).map((r) => r.id)
  );
  const hasSuperAdmin = db.employees.some(
    (e) =>
      e.accountStatus === "active" &&
      e.roleIds.some((rid) => superAdminRoleIds.has(rid))
  );
  return {
    hasSuperAdmin,
    bootstrapConsumed: db.meta.bootstrapConsumed,
    bootstrapSecretConfigured: Boolean(
      process.env.NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET?.trim()
    ),
  };
}

export async function authenticateUser(params: {
  email: string;
  password: string;
  mfaCode?: string;
  adminPortal?: boolean;
}): Promise<
  | { ok: true; user: PublicUser; token: string }
  | { ok: false; code: "INVALID_CREDENTIALS" | "SUSPENDED" | "MFA_REQUIRED" | "ADMIN_REQUIRED"; message: string }
> {
  const db = await hydrateDb();
  const normalizedLogin = params.email.trim().toLowerCase();
  const emp = db.employees.find(
    (e) =>
      e.email.toLowerCase() === normalizedLogin ||
      e.employeeCode.toLowerCase() === normalizedLogin
  );
  const passwordMatches =
    emp &&
    (verifyPassword(params.password, emp.passwordHash) ||
      (params.password.trim() !== params.password &&
        verifyPassword(params.password.trim(), emp.passwordHash)));
  if (!emp || !passwordMatches) {
    return { ok: false, code: "INVALID_CREDENTIALS", message: "Invalid email or password." };
  }
  if (emp.accountStatus !== "active") {
    return {
      ok: false,
      code: "SUSPENDED",
      message: `Account status is '${emp.accountStatus}'. Contact an administrator.`,
    };
  }

  const pub = toPublicUser(db, emp);
  if (params.adminPortal && !emp.isAdminAccount && !pub.isSuperAdmin && !userHasPermission(pub, "studio", "view") && !userHasPermission(pub, "employees", "manage")) {
    return {
      ok: false,
      code: "ADMIN_REQUIRED",
      message: "This account does not have administrative portal privileges.",
    };
  }

  if (emp.mfaEnabled && emp.mfaSecret) {
    if (!params.mfaCode) {
      return { ok: false, code: "MFA_REQUIRED", message: "Multi-factor authentication code required." };
    }
    if (!verifyTotpCode(emp.mfaSecret, params.mfaCode)) {
      return { ok: false, code: "INVALID_CREDENTIALS", message: "Invalid MFA verification code." };
    }
  }

  const ttlHours = db.portalConfig.securitySettings.sessionTtlHours || 12;
  const token = signSessionToken({
    userId: emp.id,
    email: emp.email,
    isAdminSession: Boolean(params.adminPortal),
    mfaVerified: Boolean(emp.mfaEnabled),
    exp: Date.now() + ttlHours * 3600 * 1000,
  });

  await mutateDb((draft) => {
    const target = draft.employees.find((e) => e.id === emp.id);
    if (target) {
      target.lastLoginAt = new Date().toISOString();
    }
    appendAuditLog(draft, {
      actorId: emp.id,
      actorEmail: emp.email,
      action: params.adminPortal ? "ADMIN_LOGIN" : "EMPLOYEE_LOGIN",
      module: "security",
      severity: "info",
      metadata: { mfaUsed: emp.mfaEnabled },
    });
  });

  return { ok: true, user: pub, token };
}

export async function bootstrapSuperAdmin(params: {
  bootstrapSecret: string;
  fullName: string;
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: PublicUser; token: string }
  | { ok: false; status: number; error: string }
> {
  const configuredSecret = process.env.NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET?.trim();
  if (!configuredSecret) {
    return {
      ok: false,
      status: 503,
      error:
        "NETRA_SUPER_ADMIN_BOOTSTRAP_SECRET is not configured on the server. Set it in .env.local to provision the initial Super Admin.",
    };
  }

  const providedHash = sha256(params.bootstrapSecret.trim());
  const expectedHash = sha256(configuredSecret);
  if (providedHash !== expectedHash) {
    return { ok: false, status: 403, error: "Invalid bootstrap secret." };
  }

  return mutateDb((db) => {
    const superRole = db.roles.find((r) => r.isSuperAdmin);
    if (!superRole) {
      return { ok: false, status: 500, error: "Super Admin role definition missing." };
    }

    const existingSuper = db.employees.some(
      (e) => e.accountStatus === "active" && e.roleIds.includes(superRole.id)
    );
    if (db.meta.bootstrapConsumed || existingSuper) {
      return {
        ok: false,
        status: 409,
        error: "Bootstrap secret has already been invalidated after initial Super Admin creation.",
      };
    }

    if (db.employees.some((e) => e.email.toLowerCase() === params.email.trim().toLowerCase())) {
      return { ok: false, status: 409, error: "Email already exists." };
    }

    const id = `emp-sa-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const newAdmin: EmployeeProfile = {
      id,
      employeeCode: `NTR-SA-01`,
      email: params.email.trim().toLowerCase(),
      fullName: params.fullName.trim(),
      departmentId: db.departments[0]?.id ?? null,
      teamId: null,
      designationId: "des-cto",
      reportingManagerId: null,
      joiningDate: now.slice(0, 10),
      skills: ["Security Governance", "Zero Trust", "RBAC Administration"],
      tags: ["Super Admin", "Bootstrap Founder"],
      bio: "Initial NETRA-AI Super Administrator provisioned via single-use server bootstrap.",
      workLocation: "HQ",
      employmentType: "full_time",
      accountStatus: "active",
      isAdminAccount: true,
      mfaEnabled: false,
      mfaSecret: generateTotpSecret(),
      passwordHash: hashPassword(params.password),
      roleIds: [superRole.id],
      lastLoginAt: now,
      createdAt: now,
    };

    db.employees.unshift(newAdmin);
    db.meta.bootstrapConsumed = true;
    appendAuditLog(db, {
      actorId: id,
      actorEmail: newAdmin.email,
      action: "SUPER_ADMIN_BOOTSTRAPPED",
      module: "security",
      severity: "critical",
      metadata: { bootstrapConsumed: true },
    });

    const pub = toPublicUser(db, newAdmin);
    const token = signSessionToken({
      userId: id,
      email: newAdmin.email,
      isAdminSession: true,
      mfaVerified: false,
      exp: Date.now() + 12 * 3600 * 1000,
    });

    return { ok: true, user: pub, token };
  });
}

export function attachSessionCookie(res: NextResponse, token: string): NextResponse {
  const isHttps = Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://"));
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return res;
}
