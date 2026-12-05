import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie, authenticateUser } from "@/lib/server/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  mfaCode: z.string().optional(),
  adminPortal: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid email and password are required." },
        { status: 400 }
      );
    }

    const result = await authenticateUser(parsed.data);
    if (!result.ok) {
      const status =
        result.code === "MFA_REQUIRED"
          ? 202
          : result.code === "ADMIN_REQUIRED" || result.code === "SUSPENDED"
          ? 403
          : 401;
      return NextResponse.json(
        { error: result.message, code: result.code },
        { status }
      );
    }

    const res = NextResponse.json({ ok: true, user: result.user });
    return attachSessionCookie(res, result.token);
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
