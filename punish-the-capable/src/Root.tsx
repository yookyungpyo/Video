import React from "react";
import { Composition } from "remotion";
import { FPS, H, TOTAL, W } from "./config/tokens";
import { Film } from "./Film";

export const RemotionRoot: React.FC = () => (
  <Composition id="PunishTheCapable" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ music: true, sfx: true, only: "" }} />
);
