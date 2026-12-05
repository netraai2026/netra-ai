import fs from "fs";
import path from "path";

const ELEVENLABS_VOICE_ID = "FmBhnvP58BK0vz65OOj7";
const OUT_DIR = path.join(process.cwd(), "public", "explainer-audio", "elevenlabs");

const SCENES = [
  {
    id: 1,
    narration:
      "Modern enterprises depend on increasingly complex digital infrastructure. Multiple vendors, interconnected networks, cloud environments and thousands of access points. But how can organisations understand whether their entire security environment is working together effectively?",
  },
  {
    id: 2,
    narration:
      "Introducing NETRA-AI. An AI-driven multi-vendor network security compliance and intelligence platform designed to bring enterprise security visibility together.",
  },
  {
    id: 3,
    narration:
      "NETRA-AI begins by discovering and mapping enterprise infrastructure, bringing visibility across different vendors, devices and network environments.",
  },
  {
    id: 4,
    narration:
      "It analyses configurations across multiple vendors, identifies potential misconfigurations and evaluates security controls against recognised compliance frameworks and organisational policies.",
  },
  {
    id: 5,
    narration:
      "NETRA-AI goes beyond isolated security checks. It analyses how network components interact to identify potentially exposed paths and understand how individual weaknesses can create wider enterprise risks.",
  },
  {
    id: 6,
    narration:
      "With Insider Threat Intelligence, NETRA-AI analyses identity, access and behavioural signals to identify unusual activity and potential unauthorised data movement, helping security teams investigate risks earlier.",
  },
  {
    id: 7,
    narration:
      "By correlating intelligence across the enterprise, NETRA-AI helps security teams understand interconnected risks, prioritise remediation and validate proposed improvements before deployment.",
  },
  {
    id: 8,
    narration:
      "NETRA-AI brings infrastructure visibility, security compliance and intelligent risk analysis together. Because enterprise security deserves more than isolated protection. It deserves unified intelligence.",
  },
];

function loadLocalEnvKey() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return "";
  const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*ELEVENLABS_API_KEY\s*=\s*(.+)\s*$/);
    if (match) return match[1].replace(/^["']|["']$/g, "").trim();
  }
  return "";
}

async function main() {
  const apiKey = (process.env.ELEVENLABS_API_KEY || loadLocalEnvKey()).trim();
  if (!apiKey) {
    console.error(
      "ELEVENLABS_API_KEY is not set in environment or netra-ai/.env.local.\n" +
        "Set ELEVENLABS_API_KEY and re-run to synthesize narration with voice FmBhnvP58BK0vz65OOj7."
    );
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const scene of SCENES) {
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
      throw new Error(`ElevenLabs failed on scene ${scene.id} (${res.status}): ${errText}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    const outPath = path.join(OUT_DIR, `scene-${scene.id}.mp3`);
    fs.writeFileSync(outPath, buf);
    console.log(`Saved ${outPath} (${buf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
