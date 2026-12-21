import React from "react";
import { Img, staticFile } from "remotion";
import { INT } from "../config";
import { H, W, clamp } from "../theme";
import { Cam, geom } from "./Camera";

/** a near layer cut out of the picture. d = how near (0 = far … 1 = nearest); (ax, ay) = the camera position at which
 *  it sits exactly where it was painted; grow = drawn a little larger (from `pivot`), so a layer that touches the
 *  edge of the picture never shows its cut */
export type Layer = { src: string; d: number; ax?: number; ay?: number; grow?: number; pivot?: [number, number]; near?: boolean; dx?: number; dy?: number; filter?: string; opacity?: number };

/** px a fully near layer is shifted by one unit of orbit (before intensity.parallax) */
const ORBIT = 150;
const hd = (n: number) => `scenes/hd/scene_${String(n).padStart(2, "0")}.jpg`;
export const layer = (n: number, name: string, ext = "webp") => `scenes/layers/${String(n).padStart(2, "0")}_${name}.${ext}`;

/** A picture of the storyboard under the camera.  The far plate fills the screen at every moment (the camera is
 *  clamped to the picture); near layers move more than the far plate (parallax), `cam.bg` / `cam.fg` put the far or
 *  the near layers out of focus, `mb` smears along the camera's movement, `ghost` along a zoom.
 *  `mid` is drawn between the far plate and the near layers, `children` on top — both in the picture's own pixels. */
export const Plate: React.FC<{
  n: number; cam: Cam; base?: string; layers?: Layer[]; margin?: number; filter?: string; bgFilter?: string; opacity?: number;
  mb?: [number, number]; ghost?: number; mid?: React.ReactNode; children?: React.ReactNode;
}> = ({ n, cam, base, layers = [], margin = 0, filter, bgFilter, opacity = 1, mb, ghost = 0, mid, children }) => {
  if (opacity <= 0.003) return null;
  const g = geom(n, cam, margin);
  const P = 0.3 * INT.parallax;
  const blurId = `mb-${n}`;
  const smear = mb && Math.hypot(mb[0], mb[1]) > 1.2 ? mb : null;
  const tilt = cam.rx ? `perspective(2600px) rotateX(${cam.rx}deg) scale(${1 + Math.abs(cam.rx) * 0.024})` : undefined;
  const stack = (mul: number, o: number, key: string) => {
    const k = g.k * mul, left = W / 2 - (W / 2 - g.left) * mul, top = H / 2 - (H / 2 - g.top) * mul;
    const f = [bgFilter, cam.bg > 0.3 ? `blur(${cam.bg / g.k}px)` : ""].filter(Boolean).join(" ") || undefined;
    return (
      <div key={key} style={{ position: "absolute", left, top, width: g.w, height: g.h, transformOrigin: "0 0", transform: `scale(${k})`, opacity: o, filter: smear ? `url(#${blurId})` : undefined }}>
        <Img src={staticFile(base ?? hd(n))} style={{ position: "absolute", left: 0, top: 0, width: g.w, height: g.h, transform: cam.ox || cam.oy ? `translate(${(-cam.ox * ORBIT * 0.4 * P) / g.k}px, ${(-cam.oy * ORBIT * 0.4 * P) / g.k}px)` : undefined, filter: f }} />
        {mid}
        {layers.map((l, i) => {
          const px = -(g.x - (l.ax ?? 0.5)) * g.w * g.k * l.d * P + cam.ox * ORBIT * l.d * P + (l.dx ?? 0);
          const py = -(g.y - (l.ay ?? 0.5)) * g.h * g.k * l.d * P + cam.oy * ORBIT * l.d * P + (l.dy ?? 0);
          const pv = l.pivot ?? [0.5, 0.5];
          const lf = [l.filter, cam.fg > 0.3 && l.near !== false ? `blur(${cam.fg / g.k}px)` : ""].filter(Boolean).join(" ") || undefined;
          return <Img key={i} src={staticFile(l.src)} style={{ position: "absolute", left: 0, top: 0, width: g.w, height: g.h, opacity: l.opacity ?? 1, transformOrigin: `${pv[0] * 100}% ${pv[1] * 100}%`, transform: `translate(${px / g.k}px, ${py / g.k}px) scale(${l.grow ?? 1})`, filter: lf }} />;
        })}
        {children}
      </div>
    );
  };
  const gh = clamp(ghost, -1, 1);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", opacity, filter }}>
      {smear ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={blurId} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={`${Math.abs(smear[0]) / g.k} ${Math.abs(smear[1]) / g.k}`} />
          </filter>
        </svg>
      ) : null}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "50% 50%", transform: tilt }}>
        {stack(1, 1, "a")}
        {Math.abs(gh) > 0.02 ? [stack(1 + gh * 0.045, 0.42, "b"), stack(1 + gh * 0.095, 0.26, "c"), stack(1 + gh * 0.15, 0.16, "d")] : null}
      </div>
    </div>
  );
};

/** something placed in the picture's own pixels (fractions of the picture) — it moves with the camera */
export const At: React.FC<{ n: number; fx: number; fy: number; children: React.ReactNode; size: { w: number; h: number } }> = ({ fx, fy, children, size }) => (
  <div style={{ position: "absolute", left: fx * size.w, top: fy * size.h, width: 0, height: 0 }}>{children}</div>
);
