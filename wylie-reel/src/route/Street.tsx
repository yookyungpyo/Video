import React, { useLayoutEffect, useRef } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { TYPE } from "../config";
import { Stage, createStage, glowSign, paintPanes, placeCamera } from "../stage";
import { BLUR, BUS, CAMERA, DIM, DRAW, FLOORS_ON, FOV, NIGHT, PINS, SIGN_ON, STEP, WALK } from "./config";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = { inOut: Easing.bezier(0.45, 0, 0.2, 1), out: Easing.bezier(0.12, 0.7, 0.3, 1), in: Easing.in(Easing.cubic), linear: (t: number) => t };
export const nightAt = (f: number) => interpolate(f, NIGHT, [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });

// 앞뒤 속도에 맞춰 부드럽게 잇는 곡선(에르미트). 걷는 속도가 뚝 끊기지 않게 한다
const slopes = WALK.map(([f, v], i) => {
  const k = (a: number, b: number) => (WALK[b][1] - WALK[a][1]) / (WALK[b][0] - WALK[a][0]);
  if (i === 0) return k(0, 1); if (i === WALK.length - 1) return 0;
  return Math.min(k(i - 1, i), k(i, i + 1)); // 느린 쪽에 맞춘다
});
export const walkAt = (f: number) => {
  if (f <= WALK[0][0]) return WALK[0][1];
  for (let i = 0; i < WALK.length - 1; i++) {
    const [a, va] = WALK[i], [b, vb] = WALK[i + 1];
    if (f < b) { const h = b - a, t = (f - a) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * va + (t3 - 2 * t2 + t) * h * slopes[i] + (3 * t2 - 2 * t3) * vb + (t3 - t2) * h * slopes[i + 1]; }
  }
  return WALK[WALK.length - 1][1];
};
export const stepAt = (f: number) => { // 걸음 박자: 거리만큼 걷되 너무 빠르면 일정하게
  let s = 0; const n = Math.floor(f);
  for (let i = WALK[0][0]; i < n; i++) s += Math.min(STEP.maxSpeed, walkAt(i + 1) - walkAt(i));
  return (s + Math.min(STEP.maxSpeed, walkAt(n + 1) - walkAt(n)) * (f - n)) * STEP.perMetre;
};

const cameraAt = (f: number, walkerX: number) => {
  let i = CAMERA.length - 2;
  for (let k = 0; k < CAMERA.length - 1; k++) if (!CAMERA[k + 1].cut && f >= CAMERA[k].f && f < CAMERA[k + 1].f) { i = k; break; }
  const a = CAMERA[i], b = CAMERA[i + 1];
  const t = EASE[b.ease ?? "inOut"](Math.min(1, Math.max(0, (f - a.f) / (b.f - a.f))));
  const mix = (k: "az" | "el" | "x" | "y" | "z" | "shift" | "follow") => a[k] + (b[k] - a[k]) * t;
  return { az: mix("az"), el: mix("el"), x: mix("x") + mix("follow") * walkerX, y: mix("y"), z: mix("z"), shift: mix("shift"), d: a.d * Math.pow(b.d / a.d, t) };
};
// 걷는 사람의 x는 길이 거의 직선이라 거리로 바로 구한다(카메라가 흔들리지 않게)
const walkerX = (f: number) => -101.4 + walkAt(f) * 0.985;
const busAt = (f: number) => { // 달리다가 정류장에서 선다
  const b = BUS.stop - BUS.brake, far = BUS.x + (BUS.speed * BUS.brake) / 2;
  if (f >= BUS.stop) return BUS.x;
  return f < b ? far + (b - f) * BUS.speed : BUS.x + (BUS.speed * (BUS.stop - f) ** 2) / (2 * BUS.brake);
};

const setCamera = (cam: THREE.PerspectiveCamera, f: number, width: number, height: number) => {
  const c = cameraAt(f, walkerX(f));
  cam.setViewOffset(width, height, 0, -c.shift, width, height);
  placeCamera(cam, c);
};

/** 첫 장면 지도 위 이름표 */
export const Pins: React.FC = () => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig();
  const cam = new THREE.PerspectiveCamera(FOV, width / height, 1, 500);
  setCamera(cam, f, width, height); cam.updateMatrixWorld();
  return (
    <>
      {PINS.filter((p) => f >= p.from && f < p.to).map((p) => {
        const v = new THREE.Vector3(...p.at).project(cam);
        const k = p.from === 0 ? 1 : interpolate(f, [p.from, p.from + 9], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 1.6, 0.5, 1) });
        return (
          <div key={p.text} style={{ position: "absolute", left: ((v.x + 1) / 2) * width, top: ((1 - v.y) / 2) * height, transform: `translate(-50%,-100%) scale(${k})`, transformOrigin: "50% 100%", textAlign: "center" }}>
            <div style={{ background: "#1D0A42", color: "#fff", fontWeight: 900, fontSize: 46, lineHeight: 1, letterSpacing: "-0.02em", padding: "18px 26px 20px", borderRadius: 18, whiteSpace: "nowrap" }}>{p.text}</div>
            <div style={{ width: 0, height: 0, margin: "-1px auto 0", borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderTop: "20px solid #1D0A42" }} />
          </div>
        );
      })}
    </>
  );
};

export const Street: React.FC<{ sky: string }> = ({ sky }) => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const stage = useRef<(Stage & { mix: HTMLCanvasElement; trail: number }) | null>(null);

  useLayoutEffect(() => {
    if (!stage.current) {
      const s = createStage(document.createElement("canvas"), width, height, FOV, { route: true, follow: true, font: `"${TYPE.fontFamily}"` });
      const mix = document.createElement("canvas"); mix.width = width; mix.height = height;
      stage.current = { ...s, mix, trail: s.w.route.wide.count };
    }
    const { gl, cam, w, cars, panes, mix, trail } = stage.current;

    const paint = (f: number) => {
      const t = f / fps, n = nightAt(f), m = walkAt(f), map = f < WALK[0][0];
      // 길과 걷는 사람
      const p = w.route.walkTo(Math.max(0, m), Math.PI + stepAt(f));
      if (m < 0) w.route.walker.position.set(p.x + m, m * 0.62, p.z); // 계단을 올라온다
      w.route.walker.visible = !map; w.route.wide.visible = map; w.route.trail.visible = !map;
      w.route.wide.count = Math.round(trail * interpolate(f, [DRAW[0][0], DRAW[1][0]], [DRAW[0][1], DRAW[1][1]], { ...clamp, easing: EASE.inOut }));
      if (f > NIGHT[0]) w.route.trail.count = trail;

      // 빛: 해가 지면 4층과 5층, 로고가 차례로 켜진다
      const level: Record<string, number> = {}, dusk = interpolate(f, NIGHT, [0, 1], clamp);
      for (const k in DIM) level[k] = 1 + (DIM[k] - 1) * dusk;
      for (const k in FLOORS_ON) level[k] = f < FLOORS_ON[k] ? 1 - 0.95 * dusk : interpolate(f, [FLOORS_ON[k], FLOORS_ON[k] + 4], [0.05, 1.5], clamp);
      const s = f - SIGN_ON, on = s < 0 ? 0 : s >= 1 && s < 3 ? 0.08 : s >= 5 && s < 6 ? 0.08 : 1;
      w.light(n, level, s < 0 ? 0.1 : on * 2);
      glowSign(stage.current!, on);
      paintPanes(stage.current!, n, (k) => level[k] ?? 1);
      panes["1"].opacity = Math.max(panes["1"].opacity, 0.88); // 1층은 와일리가 아니라서 안을 보여 주지 않는다

      // 차와 행인
      const [lo, hi] = w.span as [number, number], L = hi - lo;
      w.cars.forEach((c: any, i: number) => {
        const x = i === 0 && f >= BUS.from ? busAt(f) : ((((cars[i] + (i === 6 ? 78 : 0) + c.v * t - lo) % L) + L) % L) + lo;
        c.g.position.x = x;
        c.g.scale.setScalar(Math.min(1, Math.max(0.001, Math.min(x - lo, hi - x) / 5)));
      });
      w.crew.forEach((p: any, i: number) => {
        const walking = p.y < 0.1 && Math.abs(Math.sin(p.r)) > 0.9 && (p.z > 12 || p.x < -12), ph = i * 2.1;
        p.g.position.set(p.x + (walking ? Math.sin(p.r) * t * 0.9 : 0), p.y + Math.abs(Math.sin(t * (walking ? 7 : 3.2) + ph)) * (walking ? 0.05 : 0.035), p.z);
        p.g.rotation.y = p.r + (walking ? 0 : Math.sin(t * 1.7 + ph) * 0.22);
      });

      // 그림자 범위는 장면마다 고정해 가장자리가 떨리지 않게 한다
      if (map) w.aim(-60, 120); else if (f < 440) w.aim(-55, 78); else w.aim(-8, 60);
      setCamera(cam, f, width, height);
      gl.shadowMap.needsUpdate = true;
      gl.render(w.scene, cam);
    };

    // 빠르게 넘어가는 구간은 셔터가 열린 동안을 여러 번 그려 겹친다
    const out = ref.current!.getContext("2d")!, one = mix.getContext("2d")!;
    const count = walkAt(f + 0.5) - walkAt(f - 0.5) > BLUR.minSpeed ? BLUR.samples : 1;
    for (let i = 0; i < count; i++) {
      paint(f + (count > 1 ? ((i + 0.5) / count - 0.5) * BLUR.shutter : 0));
      one.fillStyle = sky; one.fillRect(0, 0, width, height); one.drawImage(gl.domElement, 0, 0);
      out.globalAlpha = 1 / (i + 1); out.drawImage(mix, 0, 0);
    }
    out.globalAlpha = 1;
  }, [f, fps, width, height, sky]);

  return <canvas ref={ref} width={width} height={height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
