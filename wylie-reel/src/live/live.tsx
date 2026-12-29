import React, { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Player, PlayerRef } from "@remotion/player";
import { TYPE } from "../config";
import { INTRO } from "../intro/config";
import { Quality, prepare } from "../intro/Flight";
import { IntroFilm } from "../intro/IntroFilm";
import { signFonts } from "../real/front";

// 렌더링하지 않고 브라우저에서 인트로를 바로 재생하는 페이지. 만들기: npm run build:live
declare const GLYPHS: string; // 간판과 자막에 쓰인 글자들. 빌드할 때 채운다
const PHONE = matchMedia("(pointer: coarse)").matches;
/** 재생 화질 단계. 기기가 버거우면 내려가고 여유가 있으면 올라간다 */
const STEPS: Quality[] = [{ w: 640, h: 360, samples: 1 }, { w: 960, h: 540, samples: 1 }, { w: 1280, h: 720, samples: 1 }, { w: 1280, h: 720, samples: 2 }, { w: 1920, h: 1080, samples: 2 }, { w: 1920, h: 1080, samples: 4 }];
const STILL: Quality = PHONE ? { w: 1280, h: 720, samples: 6 } : { w: 1920, h: 1080, samples: 8 };
const CHAPTERS: [string, number][] = [["어두운 계단", 0], ["2006", 290], ["2009", 456], ["2018", 736], ["2023 도착", 1004], ["비가 갠 하늘", 1800], ["2027 컨버전스", 2016], ["마지막 문구", 2132]];
const COVER = 58;
const mmss = (f: number) => { const s = Math.floor(f / INTRO.fps); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

const App: React.FC = () => {
  const player = useRef<PlayerRef>(null), [load, setLoad] = useState(0), [error, setError] = useState(""), [begun, setBegun] = useState(false);
  const [playing, setPlaying] = useState(false), [frame, setFrame] = useState(COVER), [step, setStep] = useState(PHONE ? 1 : 2), [sharp, setSharp] = useState(false), [rate, setRate] = useState(0), slow = step === 0 && rate < 12;
  const need = useRef(2), count = useRef(0), live = sharp && !playing ? STILL : STEPS[step];

  useEffect(() => { (async () => {
    if (!document.createElement("canvas").getContext("webgl2")) throw Error("이 브라우저에서는 3D 화면을 열 수 없습니다. 크롬, 엣지, 사파리의 최신 버전에서 열어 주세요.");
    const fonts = Promise.all([...[400, 700, 900].map((w) => document.fonts.load(`${w} 64px "${TYPE.fontFamily}"`, GLYPHS)), signFonts()]).catch(() => {});
    await Promise.race([fonts, new Promise((r) => setTimeout(r, 12000))]); setLoad(0.1);
    const gl = await prepare(STEPS[step], PHONE ? 2048 : 4096, (p) => setLoad(0.1 + p * 0.9));
    gl.domElement.addEventListener("webglcontextlost", () => setError("기기의 그래픽 메모리가 모자라 3D가 멈췄습니다. 새로 고치거나 컴퓨터에서 열어 주세요."));
  })().catch((e) => { console.error(e); setError(e instanceof Error ? e.message : String(e)); }); }, []);

  const on = load >= 1;
  useEffect(() => {
    const p = player.current; if (!p) return;
    const play = () => setPlaying(true), stop = () => setPlaying(false), move = (e: { detail: { frame: number } }) => { count.current++; setFrame(e.detail.frame); };
    p.addEventListener("play", play); p.addEventListener("pause", stop); p.addEventListener("ended", stop); p.addEventListener("frameupdate", move);
    return () => { p.removeEventListener("play", play); p.removeEventListener("pause", stop); p.removeEventListener("ended", stop); p.removeEventListener("frameupdate", move); };
  }, [on]);
  useEffect(() => { // 1초마다 실제로 그려진 장수를 세어 화질을 맞춘다
    if (!playing) return; setSharp(false); count.current = 0; let good = 0, bad = 0, first = true, before = performance.now();
    const id = setInterval(() => {
      const now = performance.now(), fps = (count.current * 1000) / (now - before); count.current = 0; before = now; if (document.hidden || first) { first = false; return; } setRate(Math.min(INTRO.fps, Math.round(fps)));
      if (fps < 23) { good = 0; if (++bad >= 2 || fps < 8) { bad = 0; need.current = Math.min(30, need.current * 2); setStep((s) => Math.max(0, s - 1)); } } // 내려갈 때마다 더 오래 지켜본 뒤에 올린다
      else { bad = 0; if (fps > 27 && ++good >= need.current) { good = 0; setStep((s) => Math.min(STEPS.length - 1, s + 1)); } }
    }, 1000);
    return () => clearInterval(id);
  }, [playing]);
  useEffect(() => { if (playing || !on) return; setSharp(false); const id = setTimeout(() => setSharp(true), 350); return () => clearTimeout(id); }, [playing, frame, on]); // 멈추면 또렷하게 다시 그린다

  const begin = (e: React.SyntheticEvent, f = 0) => { flushSync(() => { setBegun(true); player.current?.seekTo(f); }); // 옮긴 자리를 먼저 알려야 끝난 뒤에도 그 장면부터 재생한다
    player.current?.play(e as React.MouseEvent); };
  const input = useMemo(() => ({ live }), [live]), now = CHAPTERS.reduce((a, [, f], i) => (frame >= f ? i : a), 0);
  return (
    <>
      <div id="screen" className={on ? "on" : ""}>
        {on && <Player ref={player} component={IntroFilm} inputProps={input} durationInFrames={INTRO.durationInFrames} fps={INTRO.fps} compositionWidth={INTRO.width} compositionHeight={INTRO.height}
          initialFrame={COVER} moveToBeginningWhenEnded={false} controls={begun} clickToPlay={begun} doubleClickToFullscreen={begun} spaceKeyToPlayOrPause={begun} style={{ width: "100%", height: "100%" }} />}
        {on && !begun && !error && <button id="begin" onClick={begin}><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg>처음부터 재생</span></button>}
        {!on && !error && <div id="load" role="status"><b>{load < 0.1 ? "글꼴을 불러오는 중" : load < 0.35 ? "거리와 건물을 짓는 중" : "장면마다 빛을 준비하는 중"}</b><span>처음 한 번만 준비합니다. 기기에 따라 1분 넘게 걸릴 수 있습니다.</span><i><em style={{ width: `${Math.round(load * 100)}%` }} /></i></div>}
        {error && <div id="load" role="alert"><b>{error}</b></div>}
      </div>
      <nav aria-label="장면으로 이동">{CHAPTERS.map(([name, f], i) => <button key={f} disabled={!on} aria-current={begun && i === now} onClick={(e) => begin(e, f)}><small>{mmss(f)}</small>{name}</button>)}</nav>
      <p>{playing && rate >= 12 ? `지금 ${live.w}×${live.h}, 1초에 ${rate}장으로 그리고 있습니다. 완성 영상은 1920×1080, 30장입니다.` : playing && slow ? "이 기기에서는 끊겨 보일 수 있습니다. 장면 단추로 건너뛴 뒤 멈춰서 보면 또렷합니다. 완성 영상은 끊기지 않습니다." : "재생하는 동안에는 기기 성능에 맞춰 화질이 달라지고, 멈추면 또렷하게 다시 그립니다. 완성 영상은 이보다 매끄럽습니다."}</p>
      <p>직원들이 나오는 실제 사진은 이 페이지에 올리지 않았습니다. 완성 영상에서는 와일리에 도착한 뒤의 장면을 실제 사진으로 채웁니다.</p>
    </>
  );
};
createRoot(document.getElementById("app")!).render(<App />);
