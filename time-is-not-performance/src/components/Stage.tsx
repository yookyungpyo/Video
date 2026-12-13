import React from "react";
import { Img, staticFile } from "remotion";
import { Clock, Part, nat } from "../data";
import { INK_RGB, LIME, mix } from "../theme";

/** a card on the screen (px) */
export type Rect = { x: number; y: number; w: number; h: number };
export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
export const rectMix = (a: Rect, b: Rect, t: number): Rect => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
/** the camera inside a card: the picture is `w` px wide and its point (cx, cy) sits in the middle of the card */
export type Cam = { w: number; cx: number; cy: number };
export const cam = (w: number, cx = 0.5, cy = 0.5): Cam => ({ w, cx, cy });
export const camMix = (a: Cam, b: Cam, t: number): Cam => ({ w: mix(a.w, b.w, t), cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t) });
/** the same camera, magnified by z around the point (fx, fy) of the picture */
export const zoomAt = (c: Cam, z: number, fx: number, fy: number): Cam => ({ w: c.w * z, cx: fx - (fx - c.cx) / z, cy: fy - (fy - c.cy) / z });

/** where the picture lies inside the card: it always covers the card's width; where it is not tall enough, it sits in
 *  the middle and the card continues it upwards and downwards in the colour of its edges */
const place = (r: Rect, n: number, c: Cam) => {
  const N = nat(n), k = Math.max(c.w, r.w) / N.w, pw = N.w * k, ph = N.h * k;
  const left = Math.min(0, Math.max(r.w - pw, r.w / 2 - c.cx * pw));
  const top = ph >= r.h ? Math.min(0, Math.max(r.h - ph, r.h / 2 - c.cy * ph)) : (r.h - ph) / 2;
  return { k, left, top, pw, ph, short: ph < r.h - 1 };
};
/** where a point of picture n (fractions) lands on the screen */
export const onScreen = (r: Rect, n: number, c: Cam, fx: number, fy: number) => { const p = place(r, n, c); return { x: r.x + p.left + fx * p.pw, y: r.y + p.top + fy * p.ph, k: p.k }; };

/** A picture of the storyboard as a rounded card on the warm white. The picture is cropped by the card, never
 *  stretched; the camera moves inside it. `children` are laid out in the picture's own pixels (they move with the
 *  camera), `over` in the card's pixels. `transform` moves the whole card (around its middle). */
export const Card: React.FC<{
  r: Rect; n: number; c: Cam; plate?: string; opacity?: number; transform?: string; filter?: string; radius?: number; clip?: string; shadow?: number; turn?: number; children?: React.ReactNode; over?: React.ReactNode;
}> = ({ r, n, c, plate, opacity = 1, transform, filter, radius = 46, clip, shadow = 1, turn = 0, children, over }) => {
  if (opacity <= 0.003) return null;
  const N = nat(n), p = place(r, n, c);
  const soft = p.short ? "linear-gradient(to bottom, transparent 0%, #000 9%, #000 91%, transparent 100%)" : undefined;
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, opacity, transform, transformOrigin: "50% 50%", clipPath: clip }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: radius, boxShadow: `0 ${26 * shadow}px ${70 * shadow}px rgba(${INK_RGB},${0.13 * shadow}), 0 2px 6px rgba(${INK_RGB},0.06)` }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", background: `linear-gradient(to bottom, rgb(${N.top.join(",")}) 0%, rgb(${N.top.join(",")}) ${(p.top / r.h) * 100 + 4}%, rgb(${N.bottom.join(",")}) ${((p.top + p.ph) / r.h) * 100 - 4}%, rgb(${N.bottom.join(",")}) 100%)`, filter }}>
        <div style={{ position: "absolute", left: p.left, top: p.top, width: N.w, height: N.h, transformOrigin: "0 0", transform: `scale(${p.k})` }}>
          <div style={{ position: "absolute", inset: 0, transformOrigin: `${c.cx * 100}% ${c.cy * 100}%`, transform: turn ? `rotate(${turn}deg)` : undefined, WebkitMaskImage: soft, maskImage: soft }}>
            <Img src={staticFile(plate ?? `scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: N.w, height: N.h }} />
            {children}
          </div>
        </div>
        {over}
      </div>
    </div>
  );
};

/** a part of picture n, exactly where it was cut out; `origin` (fractions of the picture) is the point it turns or grows around */
export const Layer: React.FC<{ n: number; p: Part; opacity?: number; transform?: string; origin?: [number, number]; filter?: string }> = ({ n, p, opacity = 1, transform, origin, filter }) => {
  const { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  const o = origin ? `${((origin[0] - p.x) / p.w) * 100}% ${((origin[1] - p.y) / p.h) * 100}%` : "50% 50%";
  return <Img src={staticFile(p.file)} style={{ position: "absolute", left: p.x * w, top: p.y * h, width: p.w * w, height: p.h * h, opacity, transform, transformOrigin: o, filter }} />;
};

/** A clock face laid over a clock of the picture (inside its own rim): the lime sector from 12 o'clock to `sector`
 *  degrees, and two hands. The picture's own hands are under it, so the hands can turn. */
export const ClockFace: React.FC<{ n: number; k: Clock; minute: number; hour: number; sector: number; opacity?: number }> = ({ n, k, minute, hour, sector, opacity = 1 }) => {
  const N = nat(n), R = k.r * N.w * 0.985, x = k.x * N.w, y = k.y * N.h, grey = "rgb(150,149,156)";
  const hand = (deg: number, len: number, wd: number) => <div style={{ position: "absolute", left: R - (wd * R) / 2, top: R - len * R, width: wd * R, height: len * R + (wd * R) / 2, borderRadius: wd * R, background: grey, transformOrigin: `50% ${len * R}px`, transform: `rotate(${deg}deg)` }} />;
  return (
    <div style={{ position: "absolute", left: x - R, top: y - R, width: 2 * R, height: 2 * R, borderRadius: "50%", background: `rgb(${k.face.join(",")})`, opacity, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: R * 0.07, borderRadius: "50%", background: `conic-gradient(from 0deg, ${LIME} 0deg, ${LIME} ${Math.min(360, sector)}deg, transparent ${Math.min(360, sector)}deg)` }} />
      {Array.from({ length: 12 }, (_, i) => <div key={i} style={{ position: "absolute", left: R - R * 0.018, top: R * 0.1, width: R * 0.036, height: R * 0.13, borderRadius: R * 0.02, background: "rgba(150,149,156,0.8)", transformOrigin: `50% ${R * 0.9}px`, transform: `rotate(${i * 30}deg)` }} />)}
      {hand(hour, 0.46, 0.075)}
      {hand(minute, 0.74, 0.055)}
      <div style={{ position: "absolute", left: R * 0.91, top: R * 0.91, width: R * 0.18, height: R * 0.18, borderRadius: "50%", background: grey }} />
    </div>
  );
};
