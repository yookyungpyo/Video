import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { Cover } from "./Cover";
import { FPS, H, TOTAL, W } from "./theme";

// Fonts are declared with @font-face in each composition (theme.ts → fontCss); the files are in public/fonts.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={FPS} width={W} height={H} />
  </>
);
