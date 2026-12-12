import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { Cover } from "./Cover";
import { FPS, TOTAL } from "./theme";

// Fonts are declared with @font-face in each composition (theme.ts → fontCss); the files are in public/fonts.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{ format: "tall" as const }} />
    <Composition id="FilmWide" component={Film} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ format: "wide" as const }} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={FPS} width={1080} height={1920} />
  </>
);
