import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { COLORS, ENDING, FONT, FPS, VIDEO } from "./config";
import { Smoke } from "./Smoke";
import { WylieLogo } from "./WylieLogo";

const { width: W, height: H } = VIDEO;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const { from: B0, impact: HIT } = ENDING.beams;

// ── three beams spiralling into one point ──
const BEAMS = [
  { color: COLORS.blue, core: "#D6F3FF", angle: Math.PI },
  { color: COLORS.coral, core: "#FFE3DC", angle: 0 },
  { color: COLORS.lilac, core: "#FFFFFF", angle: -Math.PI / 2 },
];
const FILAMENTS = 26;

const headAt = (f: number) => 0.1 + 0.9 * Easing.in(Easing.poly(1.9))(interpolate(f, [B0, HIT], [0, 1], clamp));

/** point on beam `b` at path position p (0 = off screen, 1 = centre), shifted sideways by `off` px */
const point = (b: number, p: number, off: number): [number, number] => {
  const r = 1240 * Math.pow(1 - p, 1.15);
  const a = BEAMS[b].angle + Math.pow(p, 1.4) * Math.PI * 1.7;
  const rr = r + off * Math.min(1, r / 420);
  const aa = a + (off / 900) * Math.min(1, r / 500);
  return [W / 2 + Math.cos(aa) * rr, H / 2 + Math.sin(aa) * rr * 0.62];
};

const Beams: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const halo = useRef<HTMLCanvasElement | null>(null);
  const fil = useMemo(() => BEAMS.map((_, b) => Array.from({ length: FILAMENTS }, (_, i) => ({
    off: (random(`o${b}-${i}`) - 0.5) * 2 * Math.pow(random(`q${b}-${i}`), 0.8) * 92,
    w: 0.8 + random(`w${b}-${i}`) * 2.2,
    len: 0.2 + random(`l${b}-${i}`) * 0.26,
    lag: random(`g${b}-${i}`) * 0.05,
    ph: random(`p${b}-${i}`) * 6.28,
  }))), []);
  const parts = useMemo(() => Array.from({ length: 760 }, (_, i) => {
    const a = random(`a${i}`) * Math.PI * 2;
    const v = 260 + Math.pow(random(`v${i}`), 2.2) * 1500;
    return { a, v, s: 0.8 + Math.pow(random(`s${i}`), 3) * 4.2, life: 1.6 + random(`f${i}`) * 5.2, ph: random(`h${i}`) * 6.28,
      c: random(`c${i}`) < 0.12 ? COLORS.blue : random(`c${i}`) < 0.24 ? COLORS.coral : random(`c${i}`) < 0.6 ? COLORS.lilac : "#B98BFF" };
  }), []);

  useLayoutEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";

    if (f >= B0 && f < HIT + 3) {
      const head = headAt(f);
      const fade = interpolate(f, [HIT, HIT + 3], [1, 0], clamp);
      const stroke = (g: CanvasRenderingContext2D, halo: boolean) => BEAMS.forEach((bm, b) => fil[b].forEach((k, i) => {
        if (halo && i % 3) return;
        const h = Math.max(0, head - k.lag * (1 - head));
        const n = 22;
        const wob = (p: number) => k.off + Math.sin(p * 13 + k.ph + f * 0.09) * 13;
        for (let s = 0; s < n; s++) {
          const p1 = h - (k.len * s) / n, p2 = h - (k.len * (s + 1)) / n;
          if (p2 < 0) break;
          g.globalAlpha = Math.pow(1 - s / n, 1.7) * fade * (halo ? 0.55 : 0.62);
          g.strokeStyle = !halo && s < 5 ? bm.core : bm.color;
          g.lineWidth = halo ? 24 : k.w * (1.5 - (0.9 * s) / n);
          g.beginPath(); g.moveTo(...point(b, p1, wob(p1))); g.lineTo(...point(b, p2, wob(p2))); g.stroke();
        }
      }));
      // soft halo: drawn on a quarter-size canvas and blurred once, then the bright filaments on top
      const small = halo.current ??= Object.assign(document.createElement("canvas"), { width: W / 4, height: H / 4 });
      const g2 = small.getContext("2d")!;
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.clearRect(0, 0, W / 4, H / 4);
      g2.setTransform(0.25, 0, 0, 0.25, 0, 0);
      g2.globalCompositeOperation = "lighter";
      g2.lineCap = "round";
      stroke(g2, true);
      c.globalAlpha = 1;
      c.filter = "blur(18px)";
      c.drawImage(small, 0, 0, W, H);
      c.filter = "none";
      stroke(c, false);
      BEAMS.forEach((bm, b) => {
        const [hx, hy] = point(b, head, 0);
        const g = c.createRadialGradient(hx, hy, 0, hx, hy, 150);
        g.addColorStop(0, bm.core); g.addColorStop(0.12, bm.color); g.addColorStop(1, "transparent");
        c.globalAlpha = 0.75 * fade; c.fillStyle = g; c.fillRect(hx - 150, hy - 150, 300, 300);
      });
      // the point where they meet
      const k = interpolate(f, [HIT - 26, HIT], [0, 1], clamp);
      if (k > 0) {
        const R = 60 + 300 * k * k;
        const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R);
        g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.18, "#D9B8FF"); g.addColorStop(0.5, "rgba(125,35,244,0.55)"); g.addColorStop(1, "transparent");
        c.globalAlpha = k * fade; c.fillStyle = g; c.fillRect(W / 2 - R, H / 2 - R, R * 2, R * 2);
      }
    }

    if (f >= HIT) {
      const s = (f - HIT) / FPS;
      // shock rings
      for (const [delay, wd, al] of [[0, 90, 0.1], [0, 34, 0.2], [0, 7, 0.85], [0.1, 40, 0.1], [0.1, 3, 0.6]] as const) {
        const q = s - delay;
        if (q <= 0 || q > 1.2) continue;
        const R = 1450 * (1 - Math.exp(-q * 2.6));
        c.globalAlpha = al * Math.pow(1 - q / 1.2, 2);
        c.strokeStyle = "#E6CCFF"; c.lineWidth = wd * (1 - q / 1.5);
        c.beginPath(); c.ellipse(W / 2, H / 2, R, R * 0.62, 0, 0, Math.PI * 2); c.stroke();
      }
      parts.forEach((p) => {
        if (s > p.life) return;
        const travel = (t: number) => (p.v * (1 - Math.exp(-t * 2.1))) / 2.1 * 1.75;
        const at = (t: number): [number, number] => [W / 2 + Math.cos(p.a) * travel(t) + Math.sin(t * 0.8 + p.ph) * 14 * t,
          H / 2 + Math.sin(p.a) * travel(t) * 0.68 - t * t * 5 + Math.cos(t * 0.7 + p.ph) * 10 * t];
        const [x, y] = at(s), [x0, y0] = at(Math.max(0, s - 1 / 30));
        c.globalAlpha = Math.min(1, (p.life - s) / 1.2) * (0.45 + 0.45 * Math.sin(s * 5 + p.ph)) * Math.min(1, 0.35 + s);
        c.strokeStyle = p.c; c.lineWidth = p.s;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x + 0.01, y); c.stroke();
      });
    }
    c.globalAlpha = 1;
  }, [f, fil, parts]);

  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }} />;
};

const Labels: React.FC<{ f: number }> = ({ f }) => (
  <>
    {ENDING.labels.map((t, b) => {
      if (!t) return null;
      // rides just inside the head of its own beam
      const [hx, hy] = point(b, headAt(f), 0);
      const x = W / 2 + (hx - W / 2) * 0.7, y = H / 2 + (hy - H / 2) * 0.66;
      const op = interpolate(f, [B0 + 10, B0 + 18, B0 + 44, B0 + 51], [0, 1, 1, 0], clamp);
      return <div key={b} style={{ position: "absolute", left: x - 300, top: y - 30, width: 600, textAlign: "center", fontSize: 48, fontWeight: 700,
        color: BEAMS[b].core, opacity: op, textShadow: `0 0 26px ${BEAMS[b].color}, 0 0 8px ${BEAMS[b].color}` }}>{t}</div>;
    })}
  </>
);

export const Ending: React.FC = () => {
  const f = useCurrentFrame();
  const { copy, logo, title } = ENDING;
  const shake = f >= HIT ? 15 * Math.exp(-(f - HIT) / 5) : 0;
  const copyOut = interpolate(f, [copy.to - 10, copy.to], [1, 0], clamp);
  const lk = interpolate(f, [logo, logo + 26], [0, 1], { ...clamp, easing: out });
  const tk = interpolate(f, [title.from, title.from + 22], [0, 1], { ...clamp, easing: out });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", fontFamily: FONT, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${Math.sin(f * 2.7) * shake}px, ${Math.cos(f * 3.3) * shake}px) scale(${1.02 + shake / 900})` }}>
        <Smoke frame={f} build={interpolate(f, [B0 - 6, HIT], [0, 1], clamp)} hit={f >= HIT ? (f - HIT + 0.5) / FPS : 0}
          calm={interpolate(f, [HIT + 4, copy.from + 14], [0, 1], clamp)} />
        <Beams f={f} />
      </AbsoluteFill>
      <Labels f={f} />

      {f < copy.to && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: copyOut, filter: `blur(${(1 - copyOut) * 10}px)` }}>
          {copy.lines.map((ln, i) => {
            const k = interpolate(f, [copy.from + i * copy.stagger, copy.from + i * copy.stagger + 20], [0, 1], { ...clamp, easing: out });
            return <div key={i} style={{ fontSize: i === 0 ? 72 : 112, fontWeight: i === 0 ? 700 : 900, lineHeight: 1.36, letterSpacing: "-0.02em", color: "#fff",
              opacity: k, transform: `translateY(${(1 - k) * 34}px)`, filter: `blur(${(1 - k) * 12}px)`, textShadow: "0 4px 40px rgba(20,0,50,0.65)" }}>{ln}</div>;
          })}
        </AbsoluteFill>
      )}

      {f >= logo && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ opacity: lk, transform: `scale(${1.14 - 0.14 * lk})`, filter: `blur(${(1 - lk) * 14}px) drop-shadow(0 0 ${40 * (1 - lk) + 5}px rgba(239,178,254,${0.95 - 0.6 * lk}))` }}>
            <WylieLogo width={430} />
          </div>
          <div style={{ marginTop: 58, fontSize: 96, fontWeight: 900, letterSpacing: "-0.02em", lineHeight: 1.3, color: "#fff", whiteSpace: "nowrap",
            opacity: tk, transform: `translateY(${(1 - tk) * 30}px)`, filter: `blur(${(1 - tk) * 10}px)`, textShadow: "0 4px 40px rgba(20,0,50,0.6)" }}>{title.text}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
