import React from "react";
import { Composition } from "remotion";
import { NetraExplainerVideo } from "./NetraExplainerVideo";
import { FPS, TOTAL_VIDEO_FRAMES } from "./ScenePrimitives";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="NetraExplainer"
      component={NetraExplainerVideo}
      durationInFrames={TOTAL_VIDEO_FRAMES}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{
        captionsEnabled: true,
        narrationEnabled: true,
        soundEnabled: true,
        voiceSource: "local",
        audioVersion: "1",
      }}
    />
  );
};
