import React from "react";
import { Composition } from "remotion";
import { FPS, H, TOTAL, W } from "./config";
import { LeadershipReel } from "./LeadershipReel";
import { LeadershipReel3D } from "./LeadershipReel3D";
import { LeadershipReelFX } from "./LeadershipReelFX";
import { LeaderFlowReel } from "./flow/LeaderFlowReel";
import { FLOW_TOTAL } from "./flow/FilmFlow";

/** Leadership — the film (2D: cut-outs, canvas crowds, SVG). Leadership3D — the same film as a lit 3D world. LeadershipFX — the same film as a cloud of particles. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Leadership" component={LeadershipReel} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ sound: true, text: true, cover: false }} />
    <Composition id="Leadership3D" component={LeadershipReel3D} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ sound: true, text: true, cover: false }} />
    <Composition id="LeadershipFX" component={LeadershipReelFX} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ sound: true, text: true, cover: false }} />
    {/* a separate film on the same theme, made of objects only (src/flow) */}
    <Composition id="LeaderFlow" component={LeaderFlowReel} durationInFrames={FLOW_TOTAL} fps={FPS} width={W} height={H} defaultProps={{ sound: true, text: true, cover: false }} />
  </>
);
