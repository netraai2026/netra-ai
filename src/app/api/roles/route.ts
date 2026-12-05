import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requirePermission, toPublicUser } from "@/lib/server/auth";
import { ALL_ACTIONS, ALL_MODULES } from "@/lib/server/seed";
import { mutateDb, readDb } from "@/lib/server/store";

const updateRolePermsSchema = z.object({
  kind: z.literal("role_permissions"),
  roleId: z.string().min(1),
  permissions: z.array(
    z.object({
      module: z.enum(ALL_MODULES as [typeof ALL_MODULES[number], ...typeof ALL_MODULES[number][]]),
      action: z.enum(ALL_ACTIONS as [typeof ALL_ACTIONS[number], ...typeof ALL_ACTIONS[number][]]),
    })
  ),
});

const assignUserRolesSchema = z.object({
  kind: z.literal("user_roles"),
  employeeId: z.string().min(1),
  roleIds: z.array(z.string()),
});

const createRoleSchema = z.object({
  kind: z.literal("create_role"),
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9_]+$/),
  description: z.string().optional(),
});

export async function GET() {
  const auth = await requirePermission("roles", "view");
  if (!auth.ok) return auth.response;
  const db = readDb();
  return NextResponse.json({
    roles: db.roles,
    modules: ALL_MODULES,
    actions: ALL_ACTIONS,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("roles", "configure");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = createRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role definition." }, { status: 400 });
  }

  const res = await mutateDb((db) => {
    if (db.roles.some((r) => r.slug === parsed.data.slug)) {
      return { ok: false as const, error: "Role slug already exists." };
    }
    const role = {
      id: `role-${crypto.randomUUID().slice(0, 8)}`,
      slug: parsed.data.slug,
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || "",
      isSystem: false,
      isSuperAdmin: false,
      permissions: [],
    };
    db.roles.push(role);
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "ROLE_CREATED",
      module: "roles",
      resourceId: role.id,
      severity: "warning",
      metadata: { slug: role.slug },
    });
    return { ok: true as const, role };
  });

  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 409 });
  return NextResponse.json({ role: res.role }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("roles", "configure");
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));

  if ((body as { kind?: string }).kind === "role_permissions") {
    const parsed = updateRolePermsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid permission matrix payload." }, { status: 400 });
    }
    const result = await mutateDb((db) => {
      const role = db.roles.find((r) => r.id === parsed.data.roleId);
      if (!role) return { ok: false as const, status: 404, error: "Role not found." };
      if (role.isSuperAdmin) {
        return {
          ok: false as const,
          status: 403,
          error: "Super Admin full-control matrix cannot be stripped.",
        };
      }
      role.permissions = parsed.data.permissions;
      appendAuditLog(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "ROLE_PERMISSIONS_UPDATED",
        module: "roles",
        resourceId: role.id,
        severity: "critical",
        metadata: { roleSlug: role.slug, permissionCount: role.permissions.length },
      });
      return { ok: true as const, role };
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ role: result.role });
  }

  const parsed = assignUserRolesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user role assignment payload." }, { status: 400 });
  }

  const result = await mutateDb((db) => {
    const emp = db.employees.find((e) => e.id === parsed.data.employeeId);
    if (!emp) return { ok: false as const, status: 404, error: "Employee not found." };

    const superRoleIds = new Set(db.roles.filter((r) => r.isSuperAdmin).map((r) => r.id));
    const wasSuper = emp.roleIds.some((rid) => superRoleIds.has(rid));
    const willBeSuper = parsed.data.roleIds.some((rid) => superRoleIds.has(rid));

    if (wasSuper && !willBeSuper) {
      const otherActiveSupers = db.employees.filter(
        (e) =>
          e.id !== emp.id &&
          e.accountStatus === "active" &&
          e.roleIds.some((rid) => superRoleIds.has(rid))
      );
      if (otherActiveSupers.length === 0) {
        return {
          ok: false as const,
          status: 409,
          error: "Security safeguard: cannot remove the final Super Admin role.",
        };
      }
    }

    emp.roleIds = parsed.data.roleIds;
    emp.isAdminAccount = parsed.data.roleIds.some((rid) => {
      const r = db.roles.find((x) => x.id === rid);
      return r?.isSuperAdmin || r?.slug === "admin";
    });

    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "USER_ROLES_UPDATED",
      module: "roles",
      resourceId: emp.id,
      severity: "critical",
      metadata: { targetEmail: emp.email, roleIds: emp.roleIds },
    });

    return { ok: true as const, employee: toPublicUser(db, emp) };
  });

  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ employee: result.employee });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("roles", "configure");
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Role id required." }, { status: 400 });

  const result = await mutateDb((db) => {
    const role = db.roles.find((r) => r.id === id);
    if (!role) return { ok: false as const, status: 404, error: "Role not found." };
    if (role.isSystem || role.isSuperAdmin) {
      return { ok: false as const, status: 403, error: "Built-in system roles cannot be deleted." };
    }
    db.roles = db.roles.filter((r) => r.id !== id);
    db.employees.forEach((e) => {
      e.roleIds = e.roleIds.filter((rid) => rid !== id);
    });
    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "ROLE_DELETED",
      module: "roles",
      resourceId: id,
      severity: "warning",
      metadata: { slug: role.slug },
    });
    return { ok: true as const };
  });

  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
