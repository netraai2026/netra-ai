import { NextResponse } from "next/server";
import { getBootstrapStatus, getCurrentUser } from "@/lib/server/auth";
import { getStorageHealth, hydrateDb, readDb } from "@/lib/server/store";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  await hydrateDb();
  const { user, isAdminSession } = await getCurrentUser();
  const db = readDb();
  const bootstrap = getBootstrapStatus();

  return NextResponse.json({
    user,
    isAdminSession,
    bootstrap,
    storageHealth: getStorageHealth(),
    portalConfig: db.portalConfig,
    integrations: {
      supabaseConfigured: isSupabaseServerConfigured(),
      githubConfigured: Boolean(
        process.env.GITHUB_APP_ID && process.env.GITHUB_APP_PRIVATE_KEY
      ),
      aiConfigured: Boolean(
        process.env.OPENAI_API_KEY ||
          process.env.GEMINI_API_KEY ||
          process.env.ANTHROPIC_API_KEY
      ),
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
    },
  });
}
