"use client";

import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ExplainerBackdrop } from "./ExplainerBackdrop";
import {
  EXPLAINER_SCENE_FRAMES,
  EXPLAINER_TOTAL_FRAMES,
  getExplainerSceneStarts,
} from "./ExplainerPrimitives";
import { EXPLAINER_SCENES, NETRA_PALETTE } from "./data/explainer-scenes";
import { Scene1Problem } from "./scenes/Scene1Problem";
import { Scene2Introducing } from "./scenes/Scene2Introducing";
import { Scene3Discovery } from "./scenes/Scene3Discovery";
import { Scene4Auditing } from "./scenes/Scene4Auditing";
import { Scene5AttackPath } from "./scenes/Scene5AttackPath";
import { Scene6InsiderThreat } from "./scenes/Scene6InsiderThreat";
import { Scene7UnifiedRemediation } from "./scenes/Scene7UnifiedRemediation";
import { Scene8FinalReveal } from "./scenes/Scene8FinalReveal";

export interface NetraExplainerCompositionProps {
  captionsEnabled?: boolean;
  narrationEnabled?: boolean;
  soundEnabled?: boolean;
  hasElevenLabsAudio?: boolean;
  audioVersion?: string;
}

export const NetraExplainerComposition: React.FC<
  NetraExplainerCompositionProps
> = ({
  captionsEnabled = true,
  narrationEnabled = true,
  soundEnabled = true,
  hasElevenLabsAudio = false,
  audioVersion = "1",
}) => {
  const frame = useCurrentFrame();
  const starts = getExplainerSceneStarts();

  let currentSceneIdx = 0;
  for (let i = 0; i < starts.length; i++) {
    if (frame >= starts[i]) {
      currentSceneIdx = i;
    }
  }

  const currentSceneMeta = EXPLAINER_SCENES[currentSceneIdx];
  const localFrame = frame - starts[currentSceneIdx];
  const sceneDur = EXPLAINER_SCENE_FRAMES[currentSceneIdx];
  const captionVisible =
    captionsEnabled && localFrame > 10 && localFrame < sceneDur - 12;

  return (
    <AbsoluteFill
      className="overflow-hidden font-sans"
      style={{
        backgroundColor: NETRA_PALETTE.black,
        color: NETRA_PALETTE.white,
      }}
    >
      {/* 3D WebGL Architectural Backdrop */}
      <ExplainerBackdrop
        frame={frame}
        totalFrames={EXPLAINER_TOTAL_FRAMES}
        sceneIndex={currentSceneIdx}
      />

      {/* Cinematic Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 45%, rgba(9,9,9,0.88) 100%)",
        }}
      />

      {/* Background Music Bed */}
      {soundEnabled && (
        <Audio
          src={staticFile("explainer-audio/ambient-bed.wav")}
          volume={narrationEnabled && hasElevenLabsAudio ? 0.24 : 0.42}
        />
      )}

      {/* Per-Scene Sound Design Cues */}
      {soundEnabled &&
        starts.map((start, idx) => (
          <Sequence
            key={`sfx-${idx}`}
            from={start}
            durationInFrames={EXPLAINER_SCENE_FRAMES[idx]}
          >
            <Audio
              src={staticFile(`explainer-audio/sfx-scene-${idx + 1}.wav`)}
              volume={0.55}
            />
          </Sequence>
        ))}

      {/* ElevenLabs Narration Tracks (active only when generated with voice FmBhnvP58BK0vz65OOj7) */}
      {soundEnabled &&
        narrationEnabled &&
        hasElevenLabsAudio &&
        starts.map((start, idx) => (
          <Sequence
            key={`vo-eleven-${audioVersion}-${idx}`}
            from={start + 12}
            durationInFrames={EXPLAINER_SCENE_FRAMES[idx] - 12}
          >
            <Audio
              src={staticFile(
                `explainer-audio/elevenlabs/scene-${idx + 1}.mp3`
              )}
              volume={0.96}
            />
          </Sequence>
        ))}

      {/* 8 Connected Explainer Scenes */}
      <Sequence from={starts[0]} durationInFrames={EXPLAINER_SCENE_FRAMES[0]}>
        <Scene1Problem durationFrames={EXPLAINER_SCENE_FRAMES[0]} />
      </Sequence>
      <Sequence from={starts[1]} durationInFrames={EXPLAINER_SCENE_FRAMES[1]}>
        <Scene2Introducing durationFrames={EXPLAINER_SCENE_FRAMES[1]} />
      </Sequence>
      <Sequence from={starts[2]} durationInFrames={EXPLAINER_SCENE_FRAMES[2]}>
        <Scene3Discovery durationFrames={EXPLAINER_SCENE_FRAMES[2]} />
      </Sequence>
      <Sequence from={starts[3]} durationInFrames={EXPLAINER_SCENE_FRAMES[3]}>
        <Scene4Auditing durationFrames={EXPLAINER_SCENE_FRAMES[3]} />
      </Sequence>
      <Sequence from={starts[4]} durationInFrames={EXPLAINER_SCENE_FRAMES[4]}>
        <Scene5AttackPath durationFrames={EXPLAINER_SCENE_FRAMES[4]} />
      </Sequence>
      <Sequence from={starts[5]} durationInFrames={EXPLAINER_SCENE_FRAMES[5]}>
        <Scene6InsiderThreat durationFrames={EXPLAINER_SCENE_FRAMES[5]} />
      </Sequence>
      <Sequence from={starts[6]} durationInFrames={EXPLAINER_SCENE_FRAMES[6]}>
        <Scene7UnifiedRemediation durationFrames={EXPLAINER_SCENE_FRAMES[6]} />
      </Sequence>
      <Sequence from={starts[7]} durationInFrames={EXPLAINER_SCENE_FRAMES[7]}>
        <Scene8FinalReveal durationFrames={EXPLAINER_SCENE_FRAMES[7]} />
      </Sequence>

      {/* Simulation Watermark */}
      <div className="absolute top-11 right-14 z-20 pointer-events-none opacity-70">
        <span
          className="text-[10px] font-mono tracking-[0.16em] uppercase"
          style={{ color: NETRA_PALETTE.grey }}
        >
          SIMULATED ENTERPRISE ENVIRONMENT · DEMONSTRATION DATA
        </span>
      </div>

      {/* Synchronized English Lower-Third Subtitles */}
      {captionVisible && (
        <div className="absolute inset-x-0 bottom-10 z-30 flex justify-center px-20 pointer-events-none">
          <div
            className="max-w-[1320px] px-8 py-4 rounded-xl border backdrop-blur-sm text-center shadow-2xl"
            style={{
              backgroundColor: "rgba(9, 9, 9, 0.92)",
              borderColor: "#262626",
            }}
          >
            <p
              className="text-[23px] leading-snug font-normal"
              style={{ color: NETRA_PALETTE.white }}
            >
              {currentSceneMeta.narration}
            </p>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
