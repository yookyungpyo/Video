import React from "react";
import { Composition } from "remotion";
import { TOTAL } from "./config";
import { Film } from "./Film";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <Composition id="QuietQuitting" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ voice: true, bgm: true, sfx: true, only: "" }} />
);
