import React from "react";
import { Plate, layer } from "../components/Plate";
import { view } from "./shared";

/** 03 — the meeting. Fast push-in on the presenter while the two listeners in front slide across (a short orbit);
 *  then the focus is pulled from him to them. They do not move at all — only the camera does.
 *  `whip` = sideways speed of the whip pan that carries the film into scene 4 (px per frame). */
export const Scene03: React.FC<{ f: number; whip?: number }> = ({ f, whip = 0 }) => {
  const v = view(3, f, { margin: 26 });
  return (
    <Plate n={3} cam={v.cam} margin={26} mb={[v.mb[0] + whip * 0.34, v.mb[1]]} ghost={v.ghost} base={layer(3, "bg", "jpg")} filter="saturate(1.05) contrast(1.03)"
      layers={[
        { src: layer(3, "left"), d: 0.9, ax: 0.5, ay: 0.4, grow: 1.06, pivot: [0, 1] },
        { src: layer(3, "right"), d: 0.75, ax: 0.5, ay: 0.4, grow: 1.06, pivot: [1, 1] },
      ]} />
  );
};
