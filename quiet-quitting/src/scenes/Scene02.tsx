import React from "react";
import { local } from "../config";
import { Plate, layer } from "../components/Plate";
import { view } from "./shared";

/** 02 — the orderly office. A dolly across the room: plants pass close to the lens, the nearest worker slides in front
 *  of the others (three depths), then the camera stops dead on him. The people hardly move — only the camera does. */
export const Scene02: React.FC<{ f: number }> = ({ f }) => {
  const t = local(2, f), v = view(2, f);
  return (
    <Plate n={2} cam={v.cam} mb={v.mb} ghost={v.ghost} base={layer(2, "bg", "jpg")} filter="saturate(1.06)"
      layers={[
        { src: layer(2, "worker"), d: 0.45, ax: 0.54, ay: 0.57, dy: Math.sin(t * 5.2) * 0.9 },                       // typing: the only life in him
        { src: layer(2, "plant"), d: 1, ax: 0.31, ay: 0.5, grow: 1.1, pivot: [0, 0.5], filter: "blur(1.5px) brightness(0.92)" },
      ]} />
  );
};
