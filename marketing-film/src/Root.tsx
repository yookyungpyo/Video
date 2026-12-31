import React from "react";
import { Composition } from "remotion";
import { MarketingFilm } from "./MarketingFilm";
import { FPS, H, TOTAL, W } from "./design/layout";

export const RemotionRoot: React.FC = () => (
  <Composition id="MarketingFilm" component={MarketingFilm} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ sound: true, type: true }} />
);
