import React from "react";
import { Composition } from "remotion";
import { BeautifulTrash } from "./compositions/BeautifulTrash";
import { TIMING } from "./data";
import { FPS, H, W } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BeautifulTrash" component={BeautifulTrash} durationInFrames={TIMING.totalFrames} fps={FPS} width={W} height={H} />
  </>
);
