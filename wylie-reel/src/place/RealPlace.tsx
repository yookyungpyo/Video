import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, CalculateMetadataFunction, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { TYPE } from "../config";
import { clamp, ease, plain, useKoreanFont } from "../shared";
import { LookFile, PlaceData } from "./build";
import { Shot, View, drawPlace, openPlace, Place3D } from "./scene";
import { Time } from "./hours";

// 실제 동네를 배경으로 쓰는 영상. 동네 자료는 scripts/place.py 가 src/place/data 에 만들어 둔다.
const files = (require as any).context("./data", false, /\.json$/), read = <T,>(n: string): T | undefined => (files.keys().includes(`./${n}.json`) ? files(`./${n}.json`) : undefined);
export type Line = { text: string; from: number; to: number };
export type PlaceProps = {
  /** src/place/data 의 이름 */ place: string; /** 아침, 낮, 오후, 해질녘, 흐림, 밤 */ time: Time; /** 비행, 걷기, 하늘 */ view: View; seconds: number; width: number; height: number;
  /** 길 전체를 0~1로 본 시작과 끝 */ from: number; to: number; /** 나는 높이(m) */ fly: number; /** 카메라와 눈길을 옆으로 옮긴 거리(m). +는 오른쪽 */ side: number; lookSide: number; fov: number;
  /** 종이비행기 색. 비우면 비행기 없이 */ plane: string | null; /** 자막 형광펜 색 */ accent: string; /** 자막. **강조**, 시간은 초 */ lines: Line[]; /** 지도 출처 표시. 공개하는 영상에서는 켜 둔다 */ credit: boolean; samples: number;
};
export const PLACE_DEFAULTS: PlaceProps = { place: "seongsu", time: "낮", view: "비행", seconds: 10, width: 1920, height: 1080, from: 0.06, to: 0.62, fly: 2.7, side: 0.5, lookSide: 0, fov: 46, plane: "#7D23F4", accent: "#7D23F4", lines: [], credit: true, samples: 8 };
export const placeMetadata: CalculateMetadataFunction<PlaceProps> = ({ props }) => ({ durationInFrames: Math.max(1, Math.round(props.seconds * 30)), width: props.width, height: props.height });

let kept: { key: string; st: Place3D } | null = null;
const Street: React.FC<PlaceProps> = (p) => {
  const f = useCurrentFrame(), { width, height, durationInFrames, fps } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const key = [p.place, width, height].join(); if (kept?.key !== key) { const data = read<PlaceData>(p.place); if (!data) throw new Error(`src/place/data/${p.place}.json 이 없습니다. python3 scripts/place.py ${p.place} --from 위도,경도 --to 위도,경도 를 먼저 돌려 주세요.`); kept?.st.gl.dispose(); kept = { key, st: openPlace(data, read<LookFile>(`${p.place}.look`) ?? {}, width, height) }; }
    const o: Shot = { time: p.time, view: p.view, from: p.from, to: p.to, frames: durationInFrames, fps, plane: p.plane, height: p.fly, side: p.side, lookSide: p.lookSide, fov: p.fov, samples: p.samples }; drawPlace(kept.st, f, o); ref.current!.getContext("2d")!.drawImage(kept.st.gl.domElement, 0, 0);
  });
  return <canvas ref={ref} width={width} height={height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

const Marked: React.FC<{ text: string; mark: number; color: string }> = ({ text, mark, color }) => (
  <>{text.split("**").map((s, i) => i % 2 ? <span key={i} style={{ position: "relative", display: "inline-block", padding: "0 0.14em", margin: "0 -0.04em" }}><span style={{ position: "absolute", inset: "0.12em 0 0.04em", background: color, borderRadius: "0.1em", clipPath: `inset(0 ${(1 - mark) * 100}% 0 0)` }} /><span style={{ position: "relative" }}>{s}</span></span> : <React.Fragment key={i}>{s}</React.Fragment>)}</>
);
export const RealPlace: React.FC<PlaceProps> = (p) => {
  const f = useCurrentFrame(), { width, height, fps } = useVideoConfig(), title = read<PlaceData>(p.place), names = (title?.fronts ?? []).flatMap((x) => (x.signs ?? []).map((s) => s[1])).join(""), ready = useKoreanFont(p.lines.map((l) => plain(l.text)).join("") + names + "번출구0123456789"), tall = height > width, k = (tall ? width / 1080 : height / 1080);
  return (
    <AbsoluteFill style={{ background: "#0b0c10", fontFamily: TYPE.fontFamily }}>
      {ready && <Street {...p} />}
      {p.lines.map((l, i) => { const a = l.from * fps, z = l.to * fps; if (f < a || f >= z) return null; return (
        <div key={i} style={{ position: "absolute", left: (tall ? 80 : 110) * k, right: (tall ? 150 : 110) * k, ...(tall ? { top: 0.19 * height } : { bottom: 96 * k }), color: "#fff", fontWeight: 900, fontSize: (tall ? 76 : 66) * k, lineHeight: 1.34, letterSpacing: "-0.03em", whiteSpace: "pre-line", textShadow: `0 ${2 * k}px ${18 * k}px rgba(0,0,0,.55), 0 0 ${3 * k}px rgba(0,0,0,.5)`, opacity: interpolate(f, [a, a + 8, z - 7, z], [0, 1, 1, 0], clamp), transform: `translateY(${interpolate(f, [a, a + 12], [16 * k, 0], { ...clamp, easing: ease })}px)` }}><Marked text={l.text} color={p.accent} mark={interpolate(f, [a + 8, a + 24], [0, 1], { ...clamp, easing: ease })} /></div>); })}
      {p.credit && <div style={{ position: "absolute", right: (tall ? 150 : 28) * k, ...(tall ? { bottom: 0.24 * height } : { bottom: 18 * k }), color: "rgba(255,255,255,.72)", fontSize: 17 * k, fontWeight: 700, textShadow: "0 1px 4px rgba(0,0,0,.6)" }}>지도 자료 {title?.source ?? "© OpenStreetMap contributors"}</div>}
    </AbsoluteFill>
  );
};
