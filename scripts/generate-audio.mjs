import fs from "fs";
import path from "path";

const SAMPLE_RATE = 44100;
const OUT_DIR = path.join(process.cwd(), "public", "explainer-audio");
const SRT_PATH = path.join(process.cwd(), "public", "explainer-subtitles.srt");

const SCENES = [
  {
    id: 1,
    durationSec: 18,
    sfx: "sub-pulse",
    narration:
      "Modern enterprises depend on increasingly complex digital infrastructure. Multiple vendors, interconnected networks, cloud environments and thousands of access points. But how can organisations understand whether their entire security environment is working together effectively?",
  },
  {
    id: 2,
    durationSec: 12,
    sfx: "logo-swell",
    narration:
      "Introducing NETRA-AI. An AI-driven multi-vendor network security compliance and intelligence platform designed to bring enterprise security visibility together.",
  },
  {
    id: 3,
    durationSec: 13,
    sfx: "discovery-ping",
    narration:
      "NETRA-AI begins by discovering and mapping enterprise infrastructure, bringing visibility across different vendors, devices and network environments.",
  },
  {
    id: 4,
    durationSec: 16,
    sfx: "audit-scan",
    narration:
      "It analyses configurations across multiple vendors, identifies potential misconfigurations and evaluates security controls against recognised compliance frameworks and organisational policies.",
  },
  {
    id: 5,
    durationSec: 15,
    sfx: "risk-alert",
    narration:
      "NETRA-AI goes beyond isolated security checks. It analyses how network components interact to identify potentially exposed paths and understand how individual weaknesses can create wider enterprise risks.",
  },
  {
    id: 6,
    durationSec: 16,
    sfx: "correlation-ping",
    narration:
      "With Insider Threat Intelligence, NETRA-AI analyses identity, access and behavioural signals to identify unusual activity and potential unauthorised data movement, helping security teams investigate risks earlier.",
  },
  {
    id: 7,
    durationSec: 16,
    sfx: "validation-lock",
    narration:
      "By correlating intelligence across the enterprise, NETRA-AI helps security teams understand interconnected risks, prioritise remediation and validate proposed improvements before deployment.",
  },
  {
    id: 8,
    durationSec: 14,
    sfx: "final-resolve",
    narration:
      "NETRA-AI brings infrastructure visibility, security compliance and intelligent risk analysis together. Because enterprise security deserves more than isolated protection. It deserves unified intelligence.",
  },
];

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

function generateAmbientBed(totalSec = 120) {
  const len = totalSec * SAMPLE_RATE;
  const out = new Float32Array(len);

  // Dark D-minor / Phrygian enterprise tech harmonic bed
  const freqs = [55.0, 82.41, 110.0, 164.81, 220.0];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Smooth fade in & out
    const envIn = Math.min(1, t / 3.0);
    const envOut = Math.min(1, (totalSec - t) / 4.0);
    const env = envIn * envOut;

    // Gentle tension lift during Attack Path (60s-90s)
    const tension =
      t >= 59 && t <= 92
        ? Math.sin(((t - 59) / 33) * Math.PI) * 0.35
        : 0;

    // Subtle 120 BPM pulse (2 Hz)
    const pulse = 0.72 + 0.28 * Math.sin(2 * Math.PI * 1.0 * t);

    let sample = 0;
    sample += Math.sin(2 * Math.PI * freqs[0] * t) * 0.26 * pulse;
    sample += Math.sin(2 * Math.PI * freqs[1] * t) * 0.14;
    sample += Math.sin(2 * Math.PI * freqs[2] * t) * (0.12 + 0.05 * Math.sin(t * 0.4));
    sample += Math.sin(2 * Math.PI * freqs[3] * t) * (0.07 + tension * 0.08);
    sample += Math.sin(2 * Math.PI * freqs[4] * t) * (0.04 + tension * 0.06);

    out[i] = sample * env * 0.55;
  }

  return out;
}

function generateSceneSfx(scene) {
  const len = scene.durationSec * SAMPLE_RATE;
  const out = new Float32Array(len);

  const addTone = (startSec, durSec, freqStart, freqEnd, amp, type = "sine") => {
    const s0 = Math.floor(startSec * SAMPLE_RATE);
    const s1 = Math.min(len, Math.floor((startSec + durSec) * SAMPLE_RATE));
    for (let i = s0; i < s1; i++) {
      const localT = (i - s0) / SAMPLE_RATE;
      const p = localT / durSec;
      const f = freqStart + (freqEnd - freqStart) * p;
      const env = Math.sin(Math.PI * p) * Math.exp(-localT * 1.8);
      const wave =
        type === "tri"
          ? (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * f * localT))
          : Math.sin(2 * Math.PI * f * localT);
      out[i] += wave * env * amp;
    }
  };

  // Subtle transition whoosh at scene start
  addTone(0.05, 0.7, 140, 62, 0.18, "sine");

  switch (scene.sfx) {
    case "sub-pulse":
      addTone(0.4, 1.2, 65, 55, 0.22);
      addTone(6.0, 0.45, 440, 440, 0.07);
      addTone(11.5, 0.9, 180, 120, 0.14);
      break;
    case "logo-swell":
      addTone(0.3, 1.8, 110, 220, 0.22);
      addTone(1.6, 1.2, 440, 440, 0.12);
      addTone(3.2, 0.8, 660, 660, 0.08);
      break;
    case "discovery-ping":
      [1.0, 2.2, 3.4, 4.6, 5.8].forEach((t, idx) => {
        addTone(t, 0.35, 520 + idx * 65, 520 + idx * 65, 0.11);
      });
      break;
    case "audit-scan":
      [0.8, 2.4, 4.0, 5.6, 7.2].forEach((t, idx) => {
        addTone(t, 0.28, 360 + idx * 45, 420 + idx * 45, 0.1, "tri");
      });
      break;
    case "risk-alert":
      addTone(1.5, 0.8, 220, 185, 0.16);
      addTone(4.5, 0.5, 620, 480, 0.14);
      addTone(5.1, 0.5, 620, 480, 0.12);
      break;
    case "correlation-ping":
      addTone(1.2, 0.4, 480, 480, 0.1);
      addTone(3.5, 0.4, 540, 540, 0.1);
      addTone(5.8, 0.4, 640, 640, 0.12);
      addTone(8.0, 0.7, 740, 520, 0.14);
      break;
    case "validation-lock":
      addTone(1.0, 1.0, 220, 330, 0.14);
      addTone(6.5, 0.45, 523.25, 523.25, 0.12);
      addTone(7.0, 0.7, 659.25, 659.25, 0.12);
      break;
    case "final-resolve":
      addTone(0.5, 2.5, 220, 220, 0.14);
      addTone(1.2, 2.5, 329.63, 329.63, 0.1);
      addTone(2.0, 3.0, 440, 440, 0.1);
      break;
  }

  return out;
}

function formatSrtTime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
    secs
  ).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function generateSrt() {
  let cursor = 0;
  const blocks = [];
  for (const scene of SCENES) {
    const start = cursor + 0.4;
    const end = cursor + scene.durationSec - 0.4;
    blocks.push(
      `${scene.id}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${
        scene.narration
      }\n`
    );
    cursor += scene.durationSec;
  }
  return blocks.join("\n");
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, "elevenlabs"), { recursive: true });

writeWav(path.join(OUT_DIR, "ambient-bed.wav"), generateAmbientBed(120));
for (const scene of SCENES) {
  writeWav(
    path.join(OUT_DIR, `sfx-scene-${scene.id}.wav`),
    generateSceneSfx(scene)
  );
}
fs.writeFileSync(SRT_PATH, generateSrt(), "utf-8");

console.log(
  `Generated ambient-bed.wav, ${SCENES.length} SFX tracks, and ${SRT_PATH}`
);
