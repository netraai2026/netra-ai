import path from "path";
import fs from "fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const ENTRY = path.join(process.cwd(), "src", "explainer", "index.ts");
const PUBLIC_DIR = path.join(process.cwd(), "public");
const OUT_MP4 = path.join(PUBLIC_DIR, "netra-ai-explainer.mp4");
const ELEVEN_DIR = path.join(PUBLIC_DIR, "explainer-audio", "elevenlabs");

function checkElevenLabsReady() {
  for (let i = 1; i <= 8; i++) {
    const p = path.join(ELEVEN_DIR, `scene-${i}.mp3`);
    if (!fs.existsSync(p) || fs.statSync(p).size <= 512) {
      return false;
    }
  }
  return true;
}

async function main() {
  const hasElevenLabsAudio = checkElevenLabsReady();
  console.log(
    `Bundling NETRA-AI Explainer (hasElevenLabsAudio=${hasElevenLabsAudio})...`
  );

  const bundleLocation = await bundle({
    entryPoint: ENTRY,
    publicDir: PUBLIC_DIR,
    webpackOverride: (config) => {
      return {
        ...config,
        resolve: {
          ...config.resolve,
          alias: {
            ...(config.resolve?.alias || {}),
            "@": path.join(process.cwd(), "src"),
          },
        },
      };
    },
  });

  const inputProps = {
    captionsEnabled: true,
    narrationEnabled: hasElevenLabsAudio,
    soundEnabled: true,
    hasElevenLabsAudio,
    audioVersion: "1",
  };

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "NetraExplainer",
    inputProps,
  });

  console.log(
    `Rendering ${composition.id}: ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames)...`
  );

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: "h264",
    outputLocation: OUT_MP4,
    inputProps,
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct % 10 === 0) {
        process.stdout.write(`\rRender progress: ${pct}%`);
      }
    },
  });

  console.log(`\nRendered MP4 successfully: ${OUT_MP4}`);
}

main().catch((err) => {
  console.error("Failed to render MP4:", err);
  process.exit(1);
});
