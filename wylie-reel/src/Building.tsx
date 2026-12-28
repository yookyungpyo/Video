import React, { useLayoutEffect, useRef } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CAMERA, FOV, LIFTS, LIGHTS_OFF, LIGHTS_ON, Lift, NIGHT, SIGN_ON, SLIDES, VIEW_SHIFT } from "./config";
import { Stage, createStage, glowSign, paintPanes, placeCamera } from "./stage";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = { inOut: Easing.bezier(0.45, 0, 0.2, 1), out: Easing.bezier(0.12, 0.7, 0.3, 1), linear: (t: number) => t };
export const nightAt = (f: number) => interpolate(f, NIGHT, [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });

const cameraAt = (f: number) => {
  let i = CAMERA.length - 2;
  for (let k = 0; k < CAMERA.length - 1; k++) if (!CAMERA[k + 1].cut && f >= CAMERA[k].f && f < CAMERA[k + 1].f) { i = k; break; }
  const a = CAMERA[i], b = CAMERA[i + 1];
  const t = EASE[b.ease ?? "inOut"](Math.min(1, Math.max(0, (f - a.f) / (b.f - a.f))));
  const mix = (k: "az" | "el" | "x" | "y" | "z") => a[k] + (b[k] - a[k]) * t;
  return { az: mix("az"), el: mix("el"), x: mix("x"), y: mix("y"), z: mix("z"), d: a.d * Math.pow(b.d / a.d, t) }; // 거리는 비율로 이어야 속도가 고르다
};

// 떨어질 때는 가속했다가 살짝 튀고, 들릴 때는 조금 넘쳤다 돌아온다
const drop = (t: number) => (t < 0.78 ? Math.pow(t / 0.78, 2) : 1 - 0.035 * Math.sin(((t - 0.78) / 0.22) * Math.PI));
const rise = Easing.bezier(0.3, 1.25, 0.45, 1);
const liftAt = (keys: Lift[] | undefined, f: number) => {
  if (!keys || f <= keys[0][0]) return keys ? keys[0][1] : 0;
  for (let i = 0; i < keys.length - 1; i++) {
    const [fa, va] = keys[i], [fb, vb, how] = keys[i + 1];
    if (f < fb) { const t = (f - fa) / (fb - fa); return how === "snap" ? va : va + (vb - va) * (how === "drop" ? drop(t) : how === "ease" ? rise(t) : how === "out" ? EASE.out(t) : t); }
  }
  return keys[keys.length - 1][1];
};

const NEAR = new THREE.Color("#2a1a5e");

export const Building: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);

  useLayoutEffect(() => {
    if (!stage.current) {
      stage.current = createStage(ref.current!, width, height, FOV, {});
      stage.current.cam.setViewOffset(width, height, 0, -VIEW_SHIFT, width, height);
    }
    const { gl, cam, w, cars } = stage.current;
    const t = f / fps, n = nightAt(f);

    // 층
    const up: Record<string, number> = {};
    for (const k of w.ORDER as string[]) { up[k] = liftAt(LIFTS[k], f); w.F[k].position.y = up[k]; w.F[k].position.x = SLIDES[k] && f >= SLIDES[k][0][0] ? liftAt(SLIDES[k], f) : 0; w.F[k].visible = k[0] !== "B" && up[k] < 55; }
    w.shade((k: string) => up[k] > 12 && f < 420); // 화면 밖으로 치운 층은 아래층에 그림자를 드리우지 않는다

    // 조명: 닫히며 꺼지고, 아래층부터 켜진다
    const level: Record<string, number> = {};
    const off = interpolate(f, [LIGHTS_OFF.from, LIGHTS_OFF.to], [1, 0.05], clamp);
    for (const k in LIGHTS_ON) level[k] = f < LIGHTS_ON[k] ? off : interpolate(f, [LIGHTS_ON[k], LIGHTS_ON[k] + 4], [0.05, 1.15], clamp);
    const open = f >= 500 && f < 650 ? 0.55 : 1; // 벌어진 층은 조명이 직접 보여 조금 낮춘다
    for (const k in level) level[k] *= open;
    // 로고: 두 번 깜박이고 켜진다
    const s = f - SIGN_ON;
    const sign = f < LIGHTS_OFF.from ? 1 : f < SIGN_ON ? off * 0.6 : s === 1 || s === 2 || s === 5 ? 0.15 : 2;
    w.light(n, level, sign);
    glowSign(stage.current, f < SIGN_ON ? 0 : sign / 2);
    // 이웃 건물은 밤하늘에 묻히게 어둡게
    w.M.mass.color.copy(w.M.mass.userData.day ??= w.M.mass.color.clone()).lerp(NEAR, n * 0.72);
    w.M.massTop.color.copy(w.M.massTop.userData.day ??= w.M.massTop.color.clone()).lerp(NEAR, n * 0.72);
    paintPanes(stage.current, n * (f > LIGHTS_OFF.from ? 1 : 0), (k) => (level[k] ?? 1) / open);

    // 차와 사람
    w.cars.forEach((c: any, i: number) => {
      const x = ((((cars[i] + c.v * t + 36) % 72) + 72) % 72) - 36;
      c.g.position.x = x;
      c.g.scale.setScalar(Math.min(1, Math.max(0.001, (33 - Math.abs(x)) / 4)));
    });
    w.crew.forEach((p: any, i: number) => {
      const walking = p.y < 0.1 && p.z > 12;
      const ph = i * 2.1;
      p.g.position.set(p.x + (walking ? Math.sin(p.r) * t * 0.9 : 0), p.y + Math.abs(Math.sin(t * (walking ? 7 : 3.2) + ph)) * (walking ? 0.05 : 0.035), p.z);
      p.g.rotation.y = p.r + (walking ? 0 : Math.sin(t * 1.7 + ph) * 0.22);
    });

    placeCamera(cam, cameraAt(f));
    gl.shadowMap.needsUpdate = true;
    gl.render(w.scene, cam);
  }, [f, fps, width, height]);

  return <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
