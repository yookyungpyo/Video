import React from "react";
import { Composition } from "remotion";
import { WylieReel } from "./WylieReel";
import { VIDEO } from "./config";
import { RouteReel } from "./route/RouteReel";
import { ROUTE } from "./route/config";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id={VIDEO.id} component={WylieReel} durationInFrames={VIDEO.durationInFrames} fps={VIDEO.fps} width={VIDEO.width} height={VIDEO.height} />
    <Composition id={ROUTE.id} component={RouteReel} durationInFrames={ROUTE.durationInFrames} fps={ROUTE.fps} width={ROUTE.width} height={ROUTE.height} />
  </>
);
