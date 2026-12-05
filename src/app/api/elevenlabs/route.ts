import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  ELEVENLABS_VOICE_ID,
  EXPLAINER_SCENES,
} from "@/explainer/data/explainer-scenes";

const ELEVEN_DIR = path.join(
  process.cwd(),
  "public",
  "explainer-audio",
  "elevenlabs"
);

function countGeneratedScenes(): number {
  let count = 0;
  for (const scene of EXPLAINER_SCENES) {
    const p = path.join(ELEVEN_DIR, `scene-${scene.id}.mp3`);
    if (fs.existsSync(p) && fs.statSync(p).size > 512) {
      count += 1;
    }
  }
  return count;
}

export async function GET() {
  const generatedCount = countGeneratedScenes();
  return NextResponse.json({
    voiceId: ELEVENLABS_VOICE_ID,
    hasServerKey: Boolean(process.env.ELEVENLABS_API_KEY),
    generatedCount,
    totalScenes: EXPLAINER_SCENES.length,
    ready: generatedCount === EXPLAINER_SCENES.length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { apiKey?: string };
    const apiKey = (body.apiKey || process.env.ELEVENLABS_API_KEY || "").trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Missing ELEVENLABS_API_KEY. Set it in netra-ai/.env.local or provide it in the Voice Studio.",
        },
        { status: 400 }
      );
    }

    fs.mkdirSync(ELEVEN_DIR, { recursive: true });

    for (const scene of EXPLAINER_SCENES) {
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: scene.narration,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.8,
            style: 0.15,
            use_speaker_boost: true,
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return NextResponse.json(
          {
            ok: false,
            error: `ElevenLabs error on scene ${scene.id} (${res.status}): ${errText}`,
          },
          { status: res.status }
        );
      }

      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(path.join(ELEVEN_DIR, `scene-${scene.id}.mp3`), buf);
    }

    return NextResponse.json({
      ok: true,
      voiceId: ELEVENLABS_VOICE_ID,
      generatedCount: EXPLAINER_SCENES.length,
      versionTag: String(Date.now()),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error generating ElevenLabs narration.",
      },
      { status: 500 }
    );
  }
}
