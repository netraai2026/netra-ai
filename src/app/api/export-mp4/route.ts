import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function POST() {
  const mp4Path = path.join(process.cwd(), "public", "netra-ai-explainer.mp4");
  if (fs.existsSync(mp4Path)) {
    return NextResponse.json({
      ok: true,
      url: "/netra-ai-explainer.mp4",
    });
  }

  return NextResponse.json(
    {
      ok: false,
      message:
        "Pre-rendered MP4 not found in public/netra-ai-explainer.mp4. Run `npm run render:mp4` locally with Remotion CLI to generate it.",
    },
    { status: 404 }
  );
}
