import React from "react";
import { Composition } from "remotion";
import { NetraExplainerComposition } from "./NetraExplainerComposition";
import {
  EXPLAINER_FPS,
  EXPLAINER_SCENE_FRAMES,
  EXPLAINER_TOTAL_FRAMES,
} from "./ExplainerPrimitives";
import { Scene1Problem } from "./scenes/Scene1Problem";
import { Scene2Introducing } from "./scenes/Scene2Introducing";
import { Scene3Discovery } from "./scenes/Scene3Discovery";
import { Scene4Auditing } from "./scenes/Scene4Auditing";
import { Scene5AttackPath } from "./scenes/Scene5AttackPath";
import { Scene6InsiderThreat } from "./scenes/Scene6InsiderThreat";
import { Scene7UnifiedRemediation } from "./scenes/Scene7UnifiedRemediation";
import { Scene8FinalReveal } from "./scenes/Scene8FinalReveal";

export const ExplainerRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="NetraExplainer"
        component={NetraExplainerComposition}
        durationInFrames={EXPLAINER_TOTAL_FRAMES}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{
          captionsEnabled: true,
          narrationEnabled: true,
          soundEnabled: true,
          hasElevenLabsAudio: false,
          audioVersion: "1",
        }}
      />

      <Composition
        id="Scene1Problem"
        component={Scene1Problem}
        durationInFrames={EXPLAINER_SCENE_FRAMES[0]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[0] }}
      />
      <Composition
        id="Scene2Introducing"
        component={Scene2Introducing}
        durationInFrames={EXPLAINER_SCENE_FRAMES[1]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[1] }}
      />
      <Composition
        id="Scene3Discovery"
        component={Scene3Discovery}
        durationInFrames={EXPLAINER_SCENE_FRAMES[2]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[2] }}
      />
      <Composition
        id="Scene4Auditing"
        component={Scene4Auditing}
        durationInFrames={EXPLAINER_SCENE_FRAMES[3]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[3] }}
      />
      <Composition
        id="Scene5AttackPath"
        component={Scene5AttackPath}
        durationInFrames={EXPLAINER_SCENE_FRAMES[4]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[4] }}
      />
      <Composition
        id="Scene6InsiderThreat"
        component={Scene6InsiderThreat}
        durationInFrames={EXPLAINER_SCENE_FRAMES[5]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[5] }}
      />
      <Composition
        id="Scene7UnifiedRemediation"
        component={Scene7UnifiedRemediation}
        durationInFrames={EXPLAINER_SCENE_FRAMES[6]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[6] }}
      />
      <Composition
        id="Scene8FinalReveal"
        component={Scene8FinalReveal}
        durationInFrames={EXPLAINER_SCENE_FRAMES[7]}
        fps={EXPLAINER_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durationFrames: EXPLAINER_SCENE_FRAMES[7] }}
      />
    </>
  );
};
