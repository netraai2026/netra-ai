"use client";

import React from "react";
import { AbsoluteFill, Audio, Sequence, useCurrentFrame } from "remotion";
import { ThreeBackdrop } from "./ThreeBackdrop";
import {
  getSceneStartFrames,
  SCENE_FRAMES,
  TOTAL_VIDEO_FRAMES,
} from "./ScenePrimitives";
import { Scene1EnterpriseProblem } from "./scenes/Scene1EnterpriseProblem";
import { Scene2IntroducingNetra } from "./scenes/Scene2IntroducingNetra";
import { Scene3InfrastructureDiscovery } from "./scenes/Scene3InfrastructureDiscovery";
import { Scene4ConfigurationAuditing } from "./scenes/Scene4ConfigurationAuditing";
import { Scene5AttackPathIntelligence } from "./scenes/Scene5AttackPathIntelligence";
import { Scene6InsiderThreatIntelligence } from "./scenes/Scene6InsiderThreatIntelligence";
import { Scene7UnifiedIntelligence } from "./scenes/Scene7UnifiedIntelligence";
import { Scene8RemediationProtection } from "./scenes/Scene8RemediationProtection";
import { Scene9FinalReveal } from "./scenes/Scene9FinalReveal";
import { WALKTHROUGH_SCENES } from "@/data/northstar-data";

export interface NetraExplainerProps {
  captionsEnabled?: boolean;
  narrationEnabled?: boolean;
  soundEnabled?: boolean;
  voiceSource?: "elevenlabs" | "local";
  audioVersion?: string;
}

export const NetraExplainerVideo: React.FC<NetraExplainerProps> = ({
  captionsEnabled = true,
  narrationEnabled = true,
  soundEnabled = true,
  voiceSource = "local",
  audioVersion = "1",
}) => {
  const frame = useCurrentFrame();
  const starts = getSceneStartFrames();

  let currentSceneIdx = 0;
  for (let i = 0; i < starts.length; i++) {
    if (frame >= starts[i]) {
      currentSceneIdx = i;
    }
  }

  const currentSceneMeta = WALKTHROUGH_SCENES[currentSceneIdx];
  const localFrame = frame - starts[currentSceneIdx];
  const sceneDur = SCENE_FRAMES[currentSceneIdx];
  const captionVisible =
    captionsEnabled && localFrame > 10 && localFrame < sceneDur - 12;

  return (
    <AbsoluteFill className="bg-[#050507] text-[#f4f4f5] overflow-hidden font-sans">
      {/* Subtle 3D WebGL Perspective Grid & Particle Backdrop */}
      <ThreeBackdrop
        frame={frame}
        totalFrames={TOTAL_VIDEO_FRAMES}
        sceneIndex={currentSceneIdx}
      />

      {/* Subtle Vignette & Cinema Framing */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 45%, rgba(5,5,7,0.86) 100%)",
        }}
      />

      {/* Ambient Score */}
      {soundEnabled && (
        <Audio src="/audio/ambient-bed.wav" volume={narrationEnabled ? 0.28 : 0.45} />
      )}

      {/* Scene-Locked Voiceover Narration Tracks (ElevenLabs MP3 or Local WAV fallback) */}
      {soundEnabled &&
        narrationEnabled &&
        starts.map((start, idx) => (
          <Sequence
            key={`vo-${voiceSource}-${audioVersion}-${idx}`}
            from={start + 12}
            durationInFrames={SCENE_FRAMES[idx] - 12}
          >
            <Audio
              src={
                voiceSource === "elevenlabs"
                  ? `/audio/eleven-scene-${idx + 1}.mp3?v=${audioVersion}`
                  : `/audio/scene-${idx + 1}.wav`
              }
              volume={0.96}
            />
          </Sequence>
        ))}

      {/* 9 Continuous Animated Scenes */}
      <Sequence from={starts[0]} durationInFrames={SCENE_FRAMES[0]}>
        <Scene1EnterpriseProblem durationFrames={SCENE_FRAMES[0]} />
      </Sequence>
      <Sequence from={starts[1]} durationInFrames={SCENE_FRAMES[1]}>
        <Scene2IntroducingNetra durationFrames={SCENE_FRAMES[1]} />
      </Sequence>
      <Sequence from={starts[2]} durationInFrames={SCENE_FRAMES[2]}>
        <Scene3InfrastructureDiscovery durationFrames={SCENE_FRAMES[2]} />
      </Sequence>
      <Sequence from={starts[3]} durationInFrames={SCENE_FRAMES[3]}>
        <Scene4ConfigurationAuditing durationFrames={SCENE_FRAMES[3]} />
      </Sequence>
      <Sequence from={starts[4]} durationInFrames={SCENE_FRAMES[4]}>
        <Scene5AttackPathIntelligence durationFrames={SCENE_FRAMES[4]} />
      </Sequence>
      <Sequence from={starts[5]} durationInFrames={SCENE_FRAMES[5]}>
        <Scene6InsiderThreatIntelligence durationFrames={SCENE_FRAMES[5]} />
      </Sequence>
      <Sequence from={starts[6]} durationInFrames={SCENE_FRAMES[6]}>
        <Scene7UnifiedIntelligence durationFrames={SCENE_FRAMES[6]} />
      </Sequence>
      <Sequence from={starts[7]} durationInFrames={SCENE_FRAMES[7]}>
        <Scene8RemediationProtection durationFrames={SCENE_FRAMES[7]} />
      </Sequence>
      <Sequence from={starts[8]} durationInFrames={SCENE_FRAMES[8]}>
        <Scene9FinalReveal durationFrames={SCENE_FRAMES[8]} />
      </Sequence>

      {/* Subtle Top-Right Simulation Watermark */}
      <div className="absolute top-11 right-14 z-20 pointer-events-none opacity-65">
        <span className="text-[10px] font-mono tracking-[0.16em] text-[#71717a] uppercase">
          SIMULATED ENTERPRISE ENVIRONMENT · DEMONSTRATION
        </span>
      </div>

      {/* Synchronized Cinema Lower-Third Subtitles */}
      {captionVisible && (
        <div className="absolute inset-x-0 bottom-10 z-30 flex justify-center px-20 pointer-events-none">
          <div className="max-w-[1280px] px-8 py-4 rounded-xl bg-[#09090c]/90 border border-[#2a2a33] backdrop-blur-sm text-center shadow-2xl">
            <p className="text-[24px] leading-snug font-normal text-[#f4f4f5]">
              {currentSceneMeta.narration}
            </p>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
