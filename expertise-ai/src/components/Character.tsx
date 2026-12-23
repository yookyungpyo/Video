import React from "react";
import { Img, staticFile } from "remotion";
import meta from "../config/cutouts.json";

export type CutName = keyof typeof meta;
type Info = { w: number; h: number; anchors: Record<string, number[]> };
export const cut = (name: CutName) => meta[name] as unknown as Info;
const src = (name: CutName) => staticFile(`assets/characters/${name}.png`);

/** A figure of the storyboard, cut out (scripts/make_cutouts.py) and placed by one of its anchor points.
 *  x, y: where that anchor sits on the screen.  scale: size (1 = 4× the storyboard).  flip: mirrored.
 *  rot: degrees around the anchor.  sx, sy: squash & stretch around the anchor.
 *  smear: horizontal speed in px per frame — fast moves leave a stretched trail (smear frame). */
export const Cutout: React.FC<{
  name: CutName; x: number; y: number; anchor?: string | [number, number]; scale?: number; flip?: boolean; rot?: number; sx?: number; sy?: number;
  opacity?: number; smear?: number; clip?: string; children?: React.ReactNode;
}> = ({ name, x, y, anchor, scale = 1, flip, rot = 0, sx = 1, sy = 1, opacity = 1, smear = 0, clip, children }) => {
  if (opacity <= 0.003) return null;
  const c = cut(name);
  const a = typeof anchor === "string" ? c.anchors[anchor] : anchor ?? [c.w / 2, c.h];
  const body = (dx: number, o: number, stretch: number, key: string) => (
    <div key={key} style={{ position: "absolute", left: x + dx, top: y, width: 0, height: 0, opacity: o, transform: `rotate(${rot}deg) scale(${(flip ? -1 : 1) * sx * stretch}, ${sy})` }}>
      <Img src={src(name)} style={{ position: "absolute", left: -a[0] * scale, top: -a[1] * scale, width: c.w * scale, height: c.h * scale, clipPath: clip }} />
      {key === "main" ? children : null}
    </div>
  );
  const s = Math.abs(smear);
  return (
    <>
      {s > 10 ? [body(-smear * 1.1, 0.22 * opacity, 1 + s / 260, "t2"), body(-smear * 0.55, 0.4 * opacity, 1 + s / 320, "t1")] : null}
      {body(0, opacity, 1 + s / 600, "main")}
    </>
  );
};

/** fractions of storyboard panel 9 → pixels of the `senior_walk` cut-out */
const P9 = (pts: [number, number][], s: number) => {
  const c = cut("senior_walk"), ox = 0.3 * 1288 - c.anchors.feet[0], oy = 0.99 * 1840 - c.anchors.feet[1];
  return `polygon(${pts.map(([fx, fy]) => `${(fx * 1288 - ox) * s}px ${(fy * 1840 - oy) * s}px`).join(", ")})`;
};
const BACK: [number, number][] = [[-0.02, 0.585], [0.2, 0.585], [0.245, 0.705], [0.16, 0.86], [0.13, 1.01], [-0.02, 1.01]];
const FRONT: [number, number][] = [[0.2, 0.585], [0.38, 0.55], [0.67, 0.86], [0.67, 1.01], [0.33, 1.01], [0.245, 0.705]];
const TORSO: [number, number][] = [[-0.02, 0], [0.7, 0], [0.7, 0.56], [0.39, 0.555], [0.31, 0.605], [0.245, 0.672], [0.1, 0.665], [-0.02, 0.62]];

/** The senior striding (storyboard panel 9), rigged: the two legs are the same drawing, each turning at its hip
 *  under the torso. stride: −1 … 1 swings the legs against each other; lean: degrees forward. */
export const SeniorWalk: React.FC<{ x: number; y: number; scale: number; stride: number; lean?: number; bob?: number; sx?: number; sy?: number; flip?: boolean; opacity?: number }> = ({ x, y, scale, stride, lean = 0, bob = 0, sx = 1, sy = 1, flip, opacity = 1 }) => {
  if (opacity <= 0.003) return null;
  const c = cut("senior_walk"), feet = c.anchors.feet, ox = 0.3 * 1288 - feet[0], oy = 0.99 * 1840 - feet[1];
  const px = (fx: number, fy: number) => [(fx * 1288 - ox) * scale, (fy * 1840 - oy) * scale];
  const part = (poly: [number, number][], pivot: [number, number], deg: number, dy: number, key: string) => {
    const pv = px(pivot[0], pivot[1]);
    return <Img key={key} src={src("senior_walk")} style={{ position: "absolute", left: 0, top: dy, width: c.w * scale, height: c.h * scale, clipPath: P9(poly, scale), transformOrigin: `${pv[0]}px ${pv[1]}px`, transform: `rotate(${deg}deg)` }} />;
  };
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity, transform: `scale(${(flip ? -1 : 1) * sx}, ${sy})` }}>
      <div style={{ position: "absolute", left: -feet[0] * scale, top: -feet[1] * scale, width: c.w * scale, height: c.h * scale, transformOrigin: `${feet[0] * scale}px ${feet[1] * scale}px`, transform: `rotate(${lean}deg)` }}>
        {part(BACK, [0.13, 0.62], stride * 9, Math.max(0, stride) * -10, "back")}
        {part(FRONT, [0.27, 0.6], -stride * 8, Math.max(0, -stride) * -10, "front")}
        {part(TORSO, [0.2, 0.62], 0, -bob, "torso")}
      </div>
    </div>
  );
};
