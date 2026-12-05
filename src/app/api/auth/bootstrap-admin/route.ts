import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { hydrateDb } from "@/lib/server/store";

export const dynamic = "force-dynamic";
import {
  attachSessionCookie,
  bootstrapSuperAdmin,
  getBootstrapStatus,
} from "@/lib/server/auth";

const bootstrapSchema = z.object({
  bootstrapSecret: z.string().min(6),
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(10, "Password must be at least 10 characters."),
});

export async function GET() {
  await hydrateDb();
  return NextResponse.json(getBootstrapStatus());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = bootstrapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bootstrap payload." },
        { status: 400 }
      );
    }

    const result = await bootstrapSuperAdmin(parsed.data);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const res = NextResponse.json({ ok: true, user: result.user });
    return attachSessionCookie(res, result.token);
  } catch {
    return NextResponse.json({ error: "Bootstrap failed." }, { status: 500 });
  }
}
