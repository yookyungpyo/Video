import React from "react";
import { local } from "../config";
import { Plate, layer } from "../components/Plate";
import { Bokeh, LightSweep, Tint } from "../effects/Screen";
import { ramp } from "../theme";
import { view } from "./shared";

/** 05 — "the organisation has settled". A slow push-in, shallow depth of field, warm light, dust in the air:
 *  it has to look like a perfect corporate advert, so that the next scene can take it away. */
export const Scene05: React.FC<{ f: number }> = ({ f }) => {
  const t = local(5, f), v = view(5, f, { margin: 22 });
  return (
    <>
      <Plate n={5} cam={v.cam} margin={22} base={layer(5, "bg", "jpg")} filter="saturate(1.1) brightness(1.04)"
        layers={[{ src: layer(5, "worker"), d: 0.5, ax: 0.55, ay: 0.45, grow: 1.04, pivot: [0.5, 1], near: false, dy: Math.sin(t * 5.2) * 0.7 }]} />
      <Tint a={0.2} rgb="255,176,96" />
      <LightSweep p={ramp(t, 0.6, 3.7)} a={0.2} width={640} angle={118} />
      <Bokeh f={f} a={0.55} />
    </>
  );
};
