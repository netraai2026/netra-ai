"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Player, PlayerRef } from "@remotion/player";
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Maximize2,
  Minimize2,
  Captions,
  Volume2,
  VolumeX,
  Mic,
  Download,
  X,
  CheckCircle2,
  Loader2,
  FileText,
} from "lucide-react";
import { NetraExplainerComposition } from "@/explainer/NetraExplainerComposition";
import {
  EXPLAINER_FPS,
  EXPLAINER_SCENE_FRAMES,
  EXPLAINER_TOTAL_FRAMES,
  getExplainerSceneStarts,
} from "@/explainer/ExplainerPrimitives";
import {
  ELEVENLABS_VOICE_ID,
  EXPLAINER_SCENES,
} from "@/explainer/data/explainer-scenes";

interface WalkthroughPlayerProps {
  onExit: () => void;
}

function formatTime(frames: number): string {
  const totalSeconds = Math.max(0, Math.floor(frames / EXPLAINER_FPS));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function WalkthroughPlayer({ onExit }: WalkthroughPlayerProps) {
  const playerRef = useRef<PlayerRef | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [elevenReady, setElevenReady] = useState(false);
  const [hasServerKey, setHasServerKey] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [elevenApiKey, setElevenApiKey] = useState("");
  const [elevenStatus, setElevenStatus] = useState<
    "idle" | "generating" | "success" | "error"
  >("idle");
  const [elevenMessage, setElevenMessage] = useState<string | null>(null);
  const [audioVersion, setAudioVersion] = useState("1");

  const [mp4Status, setMp4Status] = useState<"idle" | "checking" | "error">("idle");
  const [mp4Message, setMp4Message] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/elevenlabs")
      .then((r) => r.json())
      .then((data: { ready?: boolean; hasServerKey?: boolean }) => {
        if (data.hasServerKey) setHasServerKey(true);
        if (data.ready) setElevenReady(true);
      })
      .catch(() => {});
  }, []);

  const sceneStarts = useMemo(() => getExplainerSceneStarts(), []);

  const currentSceneIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < sceneStarts.length; i++) {
      if (currentFrame >= sceneStarts[i]) {
        idx = i;
      }
    }
    return idx;
  }, [currentFrame, sceneStarts]);

  const currentScene = EXPLAINER_SCENES[currentSceneIndex];

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrameUpdate = (e: { detail: { frame: number } }) => {
      setCurrentFrame(e.detail.frame);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    player.addEventListener("frameupdate", onFrameUpdate);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    player.addEventListener("ended", onEnded);

    return () => {
      player.removeEventListener("frameupdate", onFrameUpdate);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      player.removeEventListener("ended", onEnded);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) player.pause();
    else player.play();
  }, [isPlaying]);

  const replay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    player.seekTo(0);
    player.play();
  }, []);

  const jumpToScene = useCallback(
    (idx: number) => {
      const player = playerRef.current;
      if (!player) return;
      const clamped = Math.max(0, Math.min(EXPLAINER_SCENES.length - 1, idx));
      player.seekTo(sceneStarts[clamped]);
      player.play();
    },
    [sceneStarts]
  );

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const player = playerRef.current;
    if (!player) return;
    player.seekTo(Number(e.target.value));
  };

  const toggleFullscreen = () => {
    if (!stageContainerRef.current) return;
    if (!document.fullscreenElement) {
      stageContainerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleGenerateElevenLabs = async () => {
    setElevenStatus("generating");
    setElevenMessage(null);
    try {
      const res = await fetch("/api/elevenlabs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: elevenApiKey.trim() || undefined }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        versionTag?: string;
      };
      if (!res.ok || !data.ok) {
        setElevenStatus("error");
        setElevenMessage(data.error || "Failed to generate narration.");
        return;
      }
      setElevenReady(true);
      setAudioVersion(data.versionTag || String(Date.now()));
      setElevenStatus("success");
      setElevenMessage(
        `Generated 8 narration tracks using ElevenLabs voice ${ELEVENLABS_VOICE_ID}.`
      );
    } catch {
      setElevenStatus("error");
      setElevenMessage("Network error calling /api/elevenlabs.");
    }
  };

  const handleDownloadMp4 = async () => {
    setMp4Status("checking");
    setMp4Message(null);
    try {
      const res = await fetch("/api/export-mp4", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        message?: string;
      };
      if (res.ok && data.ok && data.url) {
        setMp4Status("idle");
        const a = document.createElement("a");
        a.href = data.url;
        a.download = "netra-ai-explainer.mp4";
        a.click();
      } else {
        setMp4Status("error");
        setMp4Message(
          data.message || "Run npm run render:mp4 inside netra-ai to generate the MP4."
        );
      }
    } catch {
      setMp4Status("error");
      setMp4Message("Unable to check MP4 export status.");
    }
  };

  return (
    <div
      ref={stageContainerRef}
      className="flex flex-col h-full w-full bg-[#090909] text-[#FFFFFF] p-4 gap-3 select-none"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#171717] border border-[#262626]">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#D7193F]" />
          <span className="text-[12px] font-mono tracking-[0.16em] text-[#BFC2C7]">
            {currentScene.code}
          </span>
          <span className="text-[13px] font-semibold tracking-wide text-[#FFFFFF]">
            {currentScene.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setVoiceModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] border border-[#2c2c2c] bg-[#090909] hover:border-[#BFC2C7] text-[#BFC2C7]"
          >
            <Mic className="w-3.5 h-3.5 text-[#D7193F]" />
            {elevenReady ? "Voice Ready (FmBhnv...)" : "ElevenLabs Voice"}
          </button>

          <a
            href="/explainer-subtitles.srt"
            download="netra-ai-explainer.srt"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] border border-[#2c2c2c] bg-[#090909] hover:border-[#BFC2C7] text-[#BFC2C7]"
          >
            <FileText className="w-3.5 h-3.5" />
            SRT
          </a>

          <button
            onClick={handleDownloadMp4}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] bg-[#D7193F] hover:bg-[#b81536] text-[#FFFFFF] font-medium"
          >
            {mp4Status === "checking" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Export MP4
          </button>

          <button
            onClick={onExit}
            className="p-1.5 rounded-lg border border-[#2c2c2c] text-[#929292] hover:text-[#FFFFFF]"
            title="Exit Explainer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {mp4Message && (
        <div className="px-4 py-2 rounded-lg bg-[#171717] border border-[#D7193F]/50 text-[12px] text-[#BFC2C7]">
          {mp4Message}
        </div>
      )}

      {/* 16:9 Remotion Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center bg-[#090909] rounded-xl border border-[#262626] overflow-hidden">
        <div className="w-full max-w-[1280px] aspect-video">
          <Player
            ref={playerRef}
            component={NetraExplainerComposition}
            durationInFrames={EXPLAINER_TOTAL_FRAMES}
            fps={EXPLAINER_FPS}
            compositionWidth={1920}
            compositionHeight={1080}
            style={{ width: "100%", height: "100%" }}
            autoPlay
            inputProps={{
              captionsEnabled,
              narrationEnabled: elevenReady,
              soundEnabled,
              hasElevenLabsAudio: elevenReady,
              audioVersion,
            }}
          />
        </div>
      </div>

      {/* Timeline & Controls */}
      <div className="px-4 py-3 rounded-xl bg-[#171717] border border-[#262626] flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="text-[12px] font-mono text-[#BFC2C7] w-12">
            {formatTime(currentFrame)}
          </span>
          <input
            type="range"
            min={0}
            max={EXPLAINER_TOTAL_FRAMES - 1}
            value={currentFrame}
            onChange={handleScrub}
            className="flex-1 accent-[#D7193F] cursor-pointer"
          />
          <span className="text-[12px] font-mono text-[#929292] w-12 text-right">
            {formatTime(EXPLAINER_TOTAL_FRAMES)}
          </span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => jumpToScene(currentSceneIndex - 1)}
              className="p-2 rounded-lg bg-[#090909] border border-[#262626] text-[#BFC2C7] hover:text-[#FFFFFF]"
              title="Previous Scene"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={togglePlay}
              className="px-4 py-2 rounded-lg bg-[#FFFFFF] text-[#090909] font-semibold text-[13px] flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              onClick={replay}
              className="p-2 rounded-lg bg-[#090909] border border-[#262626] text-[#BFC2C7] hover:text-[#FFFFFF]"
              title="Replay"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => jumpToScene(currentSceneIndex + 1)}
              className="p-2 rounded-lg bg-[#090909] border border-[#262626] text-[#BFC2C7] hover:text-[#FFFFFF]"
              title="Next Scene"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* 8 Scene Selector Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {EXPLAINER_SCENES.map((s, idx) => {
              const active = idx === currentSceneIndex;
              return (
                <button
                  key={s.id}
                  onClick={() => jumpToScene(idx)}
                  className="px-2.5 py-1 rounded text-[11px] font-mono border transition-colors"
                  style={{
                    backgroundColor: active ? "#D7193F" : "#090909",
                    borderColor: active ? "#D7193F" : "#262626",
                    color: active ? "#FFFFFF" : "#929292",
                  }}
                >
                  0{s.id} · {s.workflowTag}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCaptionsEnabled((v) => !v)}
              className="p-2 rounded-lg bg-[#090909] border border-[#262626]"
              style={{ color: captionsEnabled ? "#FFFFFF" : "#929292" }}
              title="Toggle Subtitles"
            >
              <Captions className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSoundEnabled((v) => !v)}
              className="p-2 rounded-lg bg-[#090909] border border-[#262626]"
              style={{ color: soundEnabled ? "#FFFFFF" : "#929292" }}
              title="Toggle Audio"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg bg-[#090909] border border-[#262626] text-[#BFC2C7]"
              title="Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* ElevenLabs Voice Integration Modal */}
      {voiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl bg-[#171717] border border-[#2c2c2c] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#FFFFFF]">
                ElevenLabs Narration Integration
              </h2>
              <button
                onClick={() => setVoiceModalOpen(false)}
                className="text-[#929292] hover:text-[#FFFFFF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[13px] text-[#BFC2C7] leading-relaxed">
              Configured Voice ID:{" "}
              <code className="px-1.5 py-0.5 rounded bg-[#090909] text-[#FFFFFF]">
                {ELEVENLABS_VOICE_ID}
              </code>
              .{" "}
              {elevenReady
                ? "All 8 narration MP3s are present and active."
                : "No ElevenLabs narration files are generated yet. Enter your ElevenLabs API key or set ELEVENLABS_API_KEY in netra-ai/.env.local and click Generate."}
            </p>

            {!hasServerKey && (
              <input
                type="password"
                value={elevenApiKey}
                onChange={(e) => setElevenApiKey(e.target.value)}
                placeholder="xi-... (optional if ELEVENLABS_API_KEY is set on server)"
                className="w-full px-3 py-2 rounded-lg bg-[#090909] border border-[#2c2c2c] text-[13px] text-[#FFFFFF]"
              />
            )}

            {elevenMessage && (
              <div className="flex items-center gap-2 text-[12.5px] text-[#BFC2C7] bg-[#090909] p-3 rounded-lg border border-[#262626]">
                {elevenStatus === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                )}
                <span>{elevenMessage}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setVoiceModalOpen(false)}
                className="px-4 py-2 rounded-lg text-[13px] border border-[#2c2c2c] text-[#BFC2C7]"
              >
                Close
              </button>
              <button
                onClick={handleGenerateElevenLabs}
                disabled={elevenStatus === "generating"}
                className="px-4 py-2 rounded-lg text-[13px] bg-[#D7193F] text-[#FFFFFF] font-medium flex items-center gap-2"
              >
                {elevenStatus === "generating" && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                Generate 8-Scene Narration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
