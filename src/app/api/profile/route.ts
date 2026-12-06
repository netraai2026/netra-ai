import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditLog, requireUser, toPublicUser } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/store";

const profileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  headline: z.string().max(180).optional(),
  bio: z.string().max(1500).optional(),
  workLocation: z.string().max(120).optional(),
  skills: z.array(z.string().min(1)).max(30).optional(),
  avatarUrl: z.string().max(2_000_000).optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile update payload." }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const emp = db.employees.find((e) => e.id === auth.user.id);
    if (!emp) return null;

    if (parsed.data.fullName !== undefined) emp.fullName = parsed.data.fullName.trim();
    if (parsed.data.headline !== undefined) emp.headline = parsed.data.headline.trim();
    if (parsed.data.bio !== undefined) emp.bio = parsed.data.bio.trim();
    if (parsed.data.workLocation !== undefined) emp.workLocation = parsed.data.workLocation.trim();
    if (parsed.data.skills !== undefined) emp.skills = parsed.data.skills;
    if (parsed.data.avatarUrl !== undefined) emp.avatarUrl = parsed.data.avatarUrl.trim() || undefined;

    appendAuditLog(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "PROFILE_UPDATED",
      module: "employees",
      resourceId: emp.id,
      severity: "info",
      metadata: { selfEdit: true },
    });

    return toPublicUser(db, emp);
  });

  if (!updated) return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  return NextResponse.json({ user: updated });
}
