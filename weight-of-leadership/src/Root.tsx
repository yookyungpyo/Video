import React from "react";
import { Composition } from "remotion";
import { FPS, H, TOTAL, W } from "./config";
import { LeadershipReel } from "./LeadershipReel";

export const RemotionRoot: React.FC = () => <Composition id="Leadership" component={LeadershipReel} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ sound: true, text: true, cover: false }} />;
