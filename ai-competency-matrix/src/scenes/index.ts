import React from "react";
import { Scene02 } from "./Scene02";
import { Scene03 } from "./Scene03";
import { Scene04, Scene05 } from "./Scene04";
import { Scene06 } from "./Scene06";
import { Scene08 } from "./Scene08";
import { Scene09 } from "./Scene09";
import { SceneProps } from "./common";

/** One component per scene. Scenes 1, 7 and 10 are the matrix itself: it is one object for the whole film
 *  (components/Matrix.tsx), driven by config/state.ts and placed by Film.tsx. */
export const SCENE_LIST: (React.FC<SceneProps> | null)[] = [null, Scene02, Scene03, Scene04, Scene05, Scene06, null, Scene08, Scene09, null];
