import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  appendAuditLog,
  requirePermission,
  requireUser,
  toPublicUser,
} from "@/lib/server/auth";
import { hashPassword, sha256 } from "@/lib/server/crypto";
import { hydrateDb, mutateDb } from "@/lib/server/store";

const createDeptSchema = z.object({
  kind: z.literal("department"),
  code: z.string().min(2).max(10),
  name: z.string().min(2),
  description: z.string().optional(),
  budgetLimit: z.number().nonnegative().optional(),
});

const createDesignationSchema = z.object({
  kind: z.literal("designation"),
  title: z.string().min(2),
  category: z.enum(["Executive", "Technology", "Research", "Business", "General", "Custom"]),
  level: z.number().int().min(1).max(10).optional(),
  description: z.string().optional(),
});

const inviteEmployeeSchema = z.object({
  kind: z.literal("invitation"),
  email: z.string().email(),
  fullName: z.string().min(2),
  departmentId: z.string().nullable().optional(),
  designationId: z.string().nullable().optional(),
  roleId: z.string().nullable().optional(),
});

const createEmployeeSchema = z.object({
  kind: z.literal("employee"),
  email: z.string().email(),
  fullName: z.string().min(2),
  password: z.string().min(6),
  departmentId: z.string().nullable().optional(),
  designationId: z.string().nullable().optional(),
  roleIds: z.array(z.string()).min(1),
  workLocation: z.string().optional(),
  employmentType: z.enum(["full_time", "part_time", "contractor", "intern"]).optional(),
});

const lifecyclePatchSchema = z.object({
  employeeId: z.string().min(1),
  action: z.enum(["update", "suspend", "reactivate", "offboard", "transfer", "revoke_access"]),
  fullName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  newPassword: z.string().min(6).optional(),
  workLocation: z.string().optional(),
  employmentType: z.enum(["full_time", "part_time", "contractor", "intern"]).optional(),
  bio: z.string().optional(),
  departmentId: z.string().nullable().optional(),
  designationId: z.string().nullable().optional(),
  reportingManagerId: z.string().nullable().optional(),
  skills: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  reason: z.string().optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const db = await hydrateDb();
  return NextResponse.json({
    employees: db.employees.map((e) => toPublicUser(db, e)),
    departments: db.departments,
    designations: db.designations,
    teams: db.teams,
    invitations: db.invitations,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const kind = (body as { kind?: string }).kind;

  if (kind === "department") {
    const auth = await requirePermission("departments", "manage");
    if (!auth.ok) return auth.response;
    const parsed = createDeptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid department payload." }, { status: 400 });
    }
    const created = await mutateDb((db) => {
      const dept = {
        id: `dept-${crypto.randomUUID().slice(0, 8)}`,
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() || "",
        headProfileId: null,
        budgetLimit: parsed.data.budgetLimit ?? 0,
        status: "active" as const,
        createdAt: new Date().toISOString(),
      };
      db.departments.push(dept);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "DEPARTMENT_CREATED",
        module: "departments",
        resourceId: dept.id,
        severity: "info",
        metadata: { name: dept.name },
      });
      return dept;
    });
    return NextResponse.json({ department: created }, { status: 201 });
  }

  if (kind === "designation") {
    const auth = await requirePermission("employees", "manage");
    if (!auth.ok) return auth.response;
    const parsed = createDesignationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid designation payload." }, { status: 400 });
    }
    const created = await mutateDb((db) => {
      const des = {
        id: `des-${crypto.randomUUID().slice(0, 8)}`,
        title: parsed.data.title.trim(),
        category: parsed.data.category,
        level: parsed.data.level ?? 4,
        description: parsed.data.description?.trim() || "Custom organisational designation",
        isCustom: true,
      };
      db.designations.push(des);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "DESIGNATION_CREATED",
        module: "employees",
        resourceId: des.id,
        severity: "info",
        metadata: { title: des.title },
      });
      return des;
    });
    return NextResponse.json({ designation: created }, { status: 201 });
  }

  if (kind === "invitation") {
    const auth = await requirePermission("employees", "create");
    if (!auth.ok) return auth.response;
    const parsed = inviteEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid invitation payload." }, { status: 400 });
    }
    const rawToken = crypto.randomBytes(20).toString("hex");
    const invitation = await mutateDb((db) => {
      const inv = {
        id: `inv-${crypto.randomUUID().slice(0, 8)}`,
        email: parsed.data.email.trim().toLowerCase(),
        fullName: parsed.data.fullName.trim(),
        departmentId: parsed.data.departmentId ?? null,
        designationId: parsed.data.designationId ?? null,
        roleId: parsed.data.roleId ?? "role-employee",
        tokenHash: sha256(rawToken),
        invitedBy: auth.user.id,
        status: "pending" as const,
        expiresAt: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      };
      db.invitations.unshift(inv);
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "EMPLOYEE_INVITED",
        module: "employees",
        resourceId: inv.id,
        severity: "info",
        metadata: { invitedEmail: inv.email },
      });
      return inv;
    });
    return NextResponse.json(
      {
        invitation,
        inviteLink: `/invite/${rawToken}`,
      },
      { status: 201 }
    );
  }

  const auth = await requirePermission("employees", "create");
  if (!auth.ok) return auth.response;
  const parsed = createEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid employee payload." },
      { status: 400 }
    );
  }

  const result = await mutateDb((db) => {
    if (
      db.employees.some(
        (e) => e.email.toLowerCase() === parsed.data.email.trim().toLowerCase()
      )
    ) {
      return { ok: false as const, error: "Email already registered." };
    }
    const now = new Date().toISOString();
    const emp = {
      id: `emp-${crypto.randomUUID().slice(0, 8)}`,
      employeeCode: `NTR-${String(db.employees.length + 1).padStart(3, "0")}`,
      email: parsed.data.email.trim().toLowerCase(),
      fullName: parsed.data.fullName.trim(),
      departmentId: parsed.data.departmentId ?? null,
      teamId: null,
      designationId: parsed.data.designationId ?? "des-employee",
      reportingManagerId: null,
      joiningDate: now.slice(0, 10),
      skills: [],
      tags: [],
      bio: "",
      workLocation: parsed.data.workLocation || "HQ / Hybrid",
      employmentType: parsed.data.employmentType || "full_time",
      accountStatus: "active" as const,
      isAdminAccount: false,
      mfaEnabled: false,
      passwordHash: hashPassword(parsed.data.password.trim()),
      roleIds: parsed.data.roleIds,
      createdAt: now,
    };
    db.employees.push(emp);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "EMPLOYEE_ONBOARDED",
      module: "employees",
      resourceId: emp.id,
      severity: "info",
      metadata: { email: emp.email, roleIds: emp.roleIds },
    });
    return { ok: true as const, employee: toPublicUser(db, emp) };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json({ employee: result.employee }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("employees", "manage");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = lifecyclePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid employee lifecycle request." }, { status: 400 });
  }

  const res = await mutateDb((db) => {
    const emp = db.employees.find((e) => e.id === parsed.data.employeeId);
    if (!emp) return { ok: false as const, status: 404, error: "Employee not found." };

    const superRoleIds = new Set(db.roles.filter((r) => r.isSuperAdmin).map((r) => r.id));
    const isTargetSuper = emp.roleIds.some((rid) => superRoleIds.has(rid));
    const activeSuperCount = db.employees.filter(
      (e) => e.accountStatus === "active" && e.roleIds.some((rid) => superRoleIds.has(rid))
    ).length;

    if (
      isTargetSuper &&
      activeSuperCount <= 1 &&
      ["suspend", "offboard", "revoke_access"].includes(parsed.data.action)
    ) {
      return {
        ok: false as const,
        status: 409,
        error: "Cannot suspend, offboard, or revoke access from the final active Super Admin.",
      };
    }

    if (parsed.data.action === "suspend") emp.accountStatus = "suspended";
    if (parsed.data.action === "reactivate") emp.accountStatus = "active";
    if (parsed.data.action === "offboard") {
      emp.accountStatus = "offboarded";
      emp.roleIds = [];
    }
    if (parsed.data.action === "revoke_access") {
      emp.roleIds = [];
      emp.isAdminAccount = false;
    }
    if (parsed.data.fullName !== undefined) emp.fullName = parsed.data.fullName.trim();
    if (parsed.data.email !== undefined) emp.email = parsed.data.email.trim().toLowerCase();
    if (parsed.data.newPassword && parsed.data.newPassword.trim().length >= 6) {
      emp.passwordHash = hashPassword(parsed.data.newPassword.trim());
    }
    if (parsed.data.workLocation !== undefined) emp.workLocation = parsed.data.workLocation.trim();
    if (parsed.data.employmentType !== undefined) emp.employmentType = parsed.data.employmentType;
    if (parsed.data.bio !== undefined) emp.bio = parsed.data.bio.trim();
    if (parsed.data.departmentId !== undefined) emp.departmentId = parsed.data.departmentId;
    if (parsed.data.designationId !== undefined) emp.designationId = parsed.data.designationId;
    if (parsed.data.reportingManagerId !== undefined) {
      emp.reportingManagerId = parsed.data.reportingManagerId;
    }
    if (parsed.data.skills) emp.skills = parsed.data.skills;
    if (parsed.data.tags) emp.tags = parsed.data.tags;

    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: `EMPLOYEE_${parsed.data.action.toUpperCase()}`,
      module: "employees",
      resourceId: emp.id,
      severity: parsed.data.action === "offboard" || parsed.data.action === "revoke_access" ? "critical" : "info",
      metadata: { reason: parsed.data.reason || null },
    });

    return { ok: true as const, employee: toPublicUser(db, emp) };
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ employee: res.employee });
}

export async function DELETE(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get("kind") || "employee";
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Missing id parameter." }, { status: 400 });
  }

  if (kind === "department") {
    const auth = await requirePermission("departments", "delete");
    if (!auth.ok) return auth.response;
    const res = await mutateDb((db) => {
      const exists = db.departments.some((d) => d.id === id);
      if (!exists) return false;
      db.departments = db.departments.filter((d) => d.id !== id);
      db.employees.forEach((e) => {
        if (e.departmentId === id) e.departmentId = null;
      });
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "DEPARTMENT_DELETED",
        module: "departments",
        resourceId: id,
        severity: "warning",
        metadata: {},
      });
      return true;
    });
    if (!res) return NextResponse.json({ error: "Department not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  const auth = await requirePermission("employees", "delete");
  if (!auth.ok) return auth.response;

  const res = await mutateDb((db) => {
    const emp = db.employees.find((e) => e.id === id);
    if (!emp) return { ok: false as const, status: 404, error: "Employee not found." };
    if (emp.id === auth.user.id) {
      return { ok: false as const, status: 409, error: "You cannot delete your own active account." };
    }
    const superRoleIds = new Set(db.roles.filter((r) => r.isSuperAdmin).map((r) => r.id));
    const isTargetSuper = emp.roleIds.some((rid) => superRoleIds.has(rid));
    const activeSuperCount = db.employees.filter(
      (e) => e.accountStatus === "active" && e.roleIds.some((rid) => superRoleIds.has(rid))
    ).length;
    if (isTargetSuper && activeSuperCount <= 1) {
      return { ok: false as const, status: 409, error: "Cannot delete the final Super Admin." };
    }

    db.employees = db.employees.filter((e) => e.id !== id);
    db.channels.forEach((c) => {
      c.memberIds = c.memberIds.filter((m) => m !== id);
    });
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "EMPLOYEE_DELETED",
      module: "employees",
      resourceId: id,
      severity: "critical",
      metadata: { deletedEmail: emp.email },
    });
    return { ok: true as const };
  });

  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
  return NextResponse.json({ ok: true });
}
