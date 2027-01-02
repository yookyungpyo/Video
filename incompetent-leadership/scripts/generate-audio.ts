/** Synthesizes the whole soundtrack — effects only, no music, no voice — into work/sound.wav (48 kHz stereo, 32 s).
 *  Everything is made here from noise and sines with a fixed seed, so the file is the same every time.
 *  The cue sheet it follows is src/audio/SoundDesign.ts. */
import { mkdirSync, writeFileSync } from "node:fs";
import { SILENCE } from "../src/audio/SoundDesign";

const SR = 48000, DUR = 32, N = SR * DUR, L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2;
let seed = 20261;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const noise = (n: number) => { const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = rnd() * 2 - 1; return b; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** state-variable filter whose cutoff and resonance may move: mode lp | bp | hp */
const svf = (x: Float32Array, mode: "lp" | "bp" | "hp", fc: (i: number) => number, q = 0.8) => { const y = new Float32Array(x.length); let lo = 0, bd = 0; for (let i = 0; i < x.length; i++) { const f = 2 * Math.sin(Math.PI * Math.min(fc(i), SR * 0.22) / SR); lo += f * bd; const hi = x[i] - lo - bd / q; bd += f * hi; y[i] = mode === "lp" ? lo : mode === "bp" ? bd : hi; } return y; };
/** put a mono sound into the mix at `at` seconds with a gain and a pan (-1 … 1) */
const put = (b: Float32Array, at: number, gain = 1, pan = 0) => { const o = Math.round(at * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < b.length; i++) { const k = o + i; if (k < 0 || k >= N) continue; L[k] += b[i] * gl; R[k] += b[i] * gr; } };
const make = (dur: number, f: (t: number, i: number) => number) => { const n = Math.round(dur * SR), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = f(i / SR, i); return b; };
const env = (t: number, a: number, d: number) => (t < a ? t / a : Math.exp(-(t - a) / d));

// ── instruments ──────────────────────────────────────────────────────────────────────────────────────────────
/** struck metal: inharmonic partials that ring down */
const ring = (dur: number, base: number, decay: number, bright = 1) => { const P = [1, 2.76, 5.4, 8.93, 13.34], ph = P.map(() => rnd() * TAU); return make(dur, (t) => P.reduce((s, p, k) => s + Math.sin(TAU * base * p * t + ph[k]) * Math.exp(-t / (decay / (1 + k * 0.7))) * Math.pow(bright, k) / (1 + k * 0.6), 0) * 0.5); };
/** a low hit: a sine that drops in pitch, with a soft knock on top */
const thump = (dur: number, f0: number, f1: number, decay: number) => { let ph = 0; const n = svf(noise(Math.round(dur * SR)), "lp", () => 260, 0.7); return make(dur, (t, i) => { const f = f1 + (f0 - f1) * Math.exp(-t / 0.05); ph += TAU * f / SR; return Math.sin(ph) * env(t, 0.003, decay) + n[i] * 0.5 * Math.exp(-t / 0.05); }); };
/** air moving: band-passed noise whose band travels */
const whoosh = (dur: number, f0: number, f1: number, q = 0.9, shape = 2) => { const n = Math.round(dur * SR), y = svf(noise(n), "bp", (i) => f0 * Math.pow(f1 / f0, i / n), q); for (let i = 0; i < n; i++) y[i] *= Math.pow(Math.sin(Math.PI * i / n), shape); return y; };
/** steel dragged on steel: bright noise made rough, with a whine in it */
const scrape = (dur: number, f0: number, f1: number, rough: number) => { const n = Math.round(dur * SR), y = svf(noise(n), "bp", (i) => f0 * Math.pow(f1 / f0, i / n), 2.4); let ph = 0; for (let i = 0; i < n; i++) { const k = i / n, f = f0 * 0.5 * Math.pow(f1 / f0, k); ph += TAU * f / SR; y[i] = (y[i] * (0.55 + 0.45 * Math.sign(Math.sin(TAU * rough * (1 + k) * i / SR))) + 0.18 * Math.sin(ph) + 0.1 * Math.sin(ph * 1.503)) * Math.pow(k, 0.6) * clamp((1 - k) * 40); } return y; };
/** the cut: a click, the ring of the blades, a deep body. `w` 0 … 1 is its weight */
const cut = (at: number, w: number, gain: number) => {
  put(make(0.012, (t) => (rnd() * 2 - 1) * Math.exp(-t / 0.002)), at, 0.9 * gain);
  put(ring(1.4, mix(1480, 760, w), mix(0.22, 0.6, w), mix(0.85, 0.7, w)), at, 0.5 * gain, -0.1); put(ring(1.2, mix(2210, 1130, w), mix(0.16, 0.42, w), 0.8), at + 0.004, 0.32 * gain, 0.15);
  put(thump(1.6, mix(150, 110, w), mix(52, 31, w), mix(0.28, 0.75, w)), at, mix(0.8, 1.25, w) * gain);
  put(svf(make(0.5 + 0.5 * w, (t) => (rnd() * 2 - 1) * Math.exp(-t / (0.05 + 0.1 * w))), "lp", () => mix(5200, 2600, w), 0.7), at, mix(0.5, 0.85, w) * gain);
  if (w > 0.4) put(make(1.3, (t) => Math.sin(TAU * (47 - 9 * t) * t) * Math.sin(TAU * 3.1 * t) * env(t, 0.06, 0.5)), at + 0.05, 0.55 * w * gain);          // the structure groans
  if (w > 0.9) { put(ring(1.6, 540, 0.8, 0.75), at + 0.045, 0.45 * gain, 0.3); put(thump(1.6, 95, 27, 0.95), at + 0.045, 0.9 * gain); put(whoosh(0.9, 6000, 700, 0.6, 0.6), at, 0.5 * gain); }   // exaggerated: it hits twice
};
/** a coin: two or three high partials, very short */
const coin = (f: number, d: number) => make(d * 5, (t) => (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.59 * t) + 0.35 * Math.sin(TAU * f * 2.31 * t)) * env(t, 0.0008, d) * 0.4);
const knock = (f: number, d: number) => { const n = Math.round(d * 6 * SR), y = svf(noise(n), "bp", () => f, 5); for (let i = 0; i < n; i++) y[i] *= env(i / SR, 0.001, d); return y; };
const rustle = (dur: number, lo: number, rate: number, depth = 1) => { const n = Math.round(dur * SR), y = svf(noise(n), "hp", () => lo, 0.7); let a = 0, target = 0; for (let i = 0; i < n; i++) { if (i % Math.round(SR / rate) === 0) target = rnd(); a += (target - a) * 0.0009; y[i] *= (1 - depth + depth * a * a * 1.6) * Math.sin(Math.PI * i / n) ** 0.5; } return y; };

// ── 01 · the leader ──────────────────────────────────────────────────────────────────────────────────────────
put(scrape(0.2, 3200, 7200, 70), 0.0, 0.26, -0.2); cut(0.2, 0.15, 0.8);
put(whoosh(0.55, 500, 3600, 0.8), 0.28, 0.5, 0.2); put(thump(0.7, 120, 55, 0.16), 0.74, 0.5); put(ring(0.7, 1900, 0.14), 0.742, 0.16, -0.3);
put(scrape(0.68, 900, 5200, 38), 2.3, 0.3, -0.25); put(whoosh(0.7, 300, 5200, 1.2, 3), 2.3, 0.45);
// ── 02 · cut the cost ────────────────────────────────────────────────────────────────────────────────────────
put(ring(0.9, 3100, 0.22), 3.0, 0.22, 0.1); put(whoosh(0.6, 2400, 500, 0.8), 3.2, 0.32, -0.3);
for (let i = 0; i < 16; i++) put(coin(4200 + 4200 * rnd(), 0.025 + 0.03 * rnd()), 3.3 + 1.6 * rnd(), 0.05 + 0.07 * rnd(), rnd() * 1.6 - 0.8);
{ const n = Math.round(1.5 * SR), y = svf(noise(n), "bp", () => 3400, 6); for (let i = 0; i < n; i++) y[i] *= (0.5 + 0.5 * Math.sin(TAU * (9 + 5 * i / n) * i / SR)) * Math.sin(Math.PI * i / n) ** 2; put(y, 3.5, 0.07, 0.4); }   // one coin rolling
put(scrape(0.55, 700, 1500, 22), 4.5, 0.2, 0.25); cut(5.1, 0.2, 1.0);
for (let i = 0; i < 70; i++) { const u = rnd(), t = 5.17 + (u < 0.25 ? 0.42 * rnd() : 0.42 + 1.15 * Math.pow(rnd(), 0.8)); put(coin(3000 + 6000 * rnd(), 0.02 + 0.05 * rnd()), t, (0.07 + 0.16 * rnd()) * clamp((6.95 - t) / 0.9), rnd() * 1.8 - 0.9); }
put(whoosh(1.0, 1400, 240, 0.8), 5.55, 0.3); put(whoosh(0.5, 900, 6200, 1.4, 3), 6.47, 0.5, 0.1); put(ring(0.5, 2600, 0.2), 6.9, 0.2);
// ── 03 · cut the people ──────────────────────────────────────────────────────────────────────────────────────
{ const n = Math.round(2.55 * SR), y = svf(noise(n), "lp", () => 420, 0.7); for (let i = 0; i < n; i++) y[i] *= clamp(i / (0.3 * SR)) * clamp((n - i) / (0.25 * SR)); put(y, 7.0, 0.09); }
for (let t = 7.45; t < 9.5; t += 0.09 + 0.16 * rnd()) if (rnd() > 0.18) put(knock(2600 + 1800 * rnd(), 0.006), t, 0.045 + 0.04 * rnd(), 0.35 + 0.3 * rnd());
put(whoosh(0.6, 700, 3000, 0.9), 8.05, 0.36, -0.3); put(scrape(0.8, 500, 1300, 18), 8.6, 0.24, 0.2); cut(9.6, 0.6, 1.1);
put(make(1.9, (t) => Math.sin(TAU * (74 * t - 9 * t * t)) * clamp(t / 0.25) * clamp((1.9 - t) / 0.5) * 0.8 + 0.3 * Math.sin(TAU * (37 * t - 4.5 * t * t))), 9.65, 0.42);
{ const n = Math.round(1.8 * SR), y = svf(noise(n), "lp", (i) => 900 - 650 * (i / n), 0.8); for (let i = 0; i < n; i++) y[i] *= Math.sin(Math.PI * i / n) ** 1.2; put(y, 9.7, 0.36); }
put(whoosh(0.62, 2600, 180, 1.1, 1.4), 10.9, 0.62);
// ── 04 · even the supplies ───────────────────────────────────────────────────────────────────────────────────
put(whoosh(0.9, 220, 1600, 0.9, 1.2), 11.5, 0.3); put(rustle(2.4, 3800, 26, 0.85), 11.6, 0.11, -0.2); put(rustle(1.1, 5200, 40, 1), 12.5, 0.13, 0.4);
put(whoosh(0.5, 900, 2600, 1.2), 12.5, 0.22, 0.5); put(whoosh(0.5, 1400, 700, 1.2), 13.05, 0.2, -0.4); put(knock(820, 0.03), 12.95, 0.12, 0.3);
put(scrape(0.8, 420, 1500, 16), 13.2, 0.28, -0.1); cut(14.1, 1.0, 1.15);
put(rustle(1.7, 2400, 19, 1), 14.25, 0.3, -0.3); put(rustle(1.5, 3600, 31, 1), 14.4, 0.24, 0.45);
for (let i = 0; i < 11; i++) put(knock(520 + 900 * rnd(), 0.02 + 0.03 * rnd()), 14.3 + 1.3 * rnd(), 0.16 + 0.16 * rnd(), rnd() * 1.6 - 0.8);
put(whoosh(1.4, 300, 2400, 0.8, 1.5), 14.5, 0.34); put(whoosh(0.55, 700, 7000, 1.0, 3.5), 15.45, 0.6);
// ── 05 · false victory ───────────────────────────────────────────────────────────────────────────────────────
put(make(0.25, (t) => (rnd() * 2 - 1) * Math.exp(-t / 0.03)), 16.0, 0.6); put(thump(0.9, 130, 48, 0.3), 16.0, 0.7);
put(rustle(3.8, 4200, 34, 0.7), 16.0, 0.12, 0); put(whoosh(0.7, 400, 2200, 0.9), 16.95, 0.34);
for (const [pan, dt] of [[-0.8, 0], [0.8, 0.03]] as const) { put(svf(make(0.5, (t) => (rnd() * 2 - 1) * Math.exp(-t / 0.07)), "bp", () => 1300, 0.8), 17.42 + dt, 0.95, pan); put(thump(0.8, 170, 60, 0.22), 17.42 + dt, 0.8, pan * 0.5); put(whoosh(1.2, 5200, 1500, 0.6, 0.7), 17.44 + dt, 0.4, pan); }
put(thump(1.3, 120, 38, 0.6), 17.6, 1.0); put(ring(1.4, 980, 0.6, 0.8), 17.6, 0.3, -0.3); put(thump(1.2, 105, 34, 0.55), 18.0, 1.05); put(svf(make(0.3, (t) => (rnd() * 2 - 1) * Math.exp(-t / 0.04)), "lp", () => 1800, 0.7), 18.0, 0.5);
for (let i = 0; i < 90; i++) put(coin(5200 + 6000 * rnd(), 0.012 + 0.02 * rnd()), 17.5 + 2.3 * rnd(), 0.018 + 0.03 * rnd(), rnd() * 2 - 1);      // the glitter of it
put(whoosh(1.9, 700, 1800, 0.5, 0.6), 17.95, 0.16);
// ── 06 · the reality ─────────────────────────────────────────────────────────────────────────────────────────
put(make(0.03, (t) => (rnd() * 2 - 1) * Math.exp(-t / 0.004)), 21.6, 0.2, -0.1); put(make(0.02, (t) => (rnd() * 2 - 1) * Math.exp(-t / 0.003)), 21.66, 0.13, 0.1); put(knock(1900, 0.012), 21.72, 0.08); put(thump(0.5, 80, 44, 0.16), 21.6, 0.14);
// ── 07 · the last tile ───────────────────────────────────────────────────────────────────────────────────────
[22.0, 22.32, 22.64].forEach((t, i) => { put(make(0.05, (u) => (rnd() * 2 - 1) * Math.exp(-u / 0.008)), t, 0.6, [-0.5, 0.5, 0][i]); put(thump(1.3, 105 - 10 * i, 36 - 3 * i, 0.5), t, 0.85, [-0.4, 0.4, 0][i]); put(svf(make(0.9, (u) => (rnd() * 2 - 1) * Math.exp(-u / 0.22)), "lp", (k) => 1700 - 1300 * (k / (0.9 * SR)), 0.8), t + 0.02, 0.45, [-0.5, 0.5, 0][i]); });
put(whoosh(0.9, 2400, 260, 1.0, 1.3), 22.1, 0.55); put(thump(0.9, 90, 40, 0.3), 23.0, 0.5);
{ const dur = 2.7, n = Math.round(dur * SR), fr = svf(noise(n), "bp", (i) => 700 + 2600 * (i / n) ** 2, 3); const P = [1, 1.503, 2.76, 4.07], ph = [0, 0, 0, 0];
  const y = make(dur, (t, i) => { const k = t / dur, f = 58 * Math.pow(2, (5 * k * k) / 12); let s = 0; P.forEach((p, j) => { ph[j] += TAU * f * p / SR; s += Math.sin(ph[j] + 0.3 * Math.sin(TAU * (0.7 + j * 0.31) * t)) / (1 + j); }); return (s * 0.5 * (0.25 + 0.75 * k) + fr[i] * 1.1 * clamp((k - 0.62) / 0.38) ** 1.5 * (0.6 + 0.4 * Math.sign(Math.sin(TAU * (14 + 40 * k) * t)))) * clamp(t / 0.5); });
  put(y, 23.2, 0.5); put(scrape(0.9, 380, 900, 12), 23.1, 0.16, -0.2); put(scrape(1.0, 520, 1400, 15), 24.0, 0.18, 0.2); }
// ── 08 · what will you grow? ─────────────────────────────────────────────────────────────────────────────────
put(whoosh(0.8, 500, 160, 0.9, 1), 26.55, 0.16); put(ring(0.9, 1750, 0.2, 0.7), 26.98, 0.1, 0.25); put(thump(0.4, 110, 62, 0.08), 26.98, 0.2, 0.25); put(ring(0.5, 2600, 0.1, 0.6), 27.05, 0.05, 0.3);
{ const dur = 2.5, n = Math.round(dur * SR), y = svf(noise(n), "bp", (i) => 900 + 1400 * (i / n), 0.9); for (let i = 0; i < n; i++) y[i] *= Math.sin(Math.PI * i / n) ** 1.4 * (0.75 + 0.25 * Math.sin(TAU * 0.9 * i / SR)); put(y, 28.15, 0.15, -0.15); }
for (let i = 0; i < 9; i++) { const t = 28.25 + 1.3 * (i / 9) + 0.05 * rnd(), f = 1300 + 160 * i; put(make(0.09, (u) => Math.sin(TAU * (f + 900 * u) * u) * env(u, 0.004, 0.02)), t, 0.07, -0.2 + 0.05 * i); }         // the stem: small fibres giving
for (const t of [29.14, 29.5]) { put(rustle(0.5, 2600, 60, 0.5), t, 0.13, t > 29.3 ? 0.1 : -0.3); put(make(0.25, (u) => Math.sin(TAU * (620 + 500 * u) * u) * env(u, 0.02, 0.07)), t + 0.02, 0.06, -0.1); }   // a leaf opening
{ const dur = 1.45, n = Math.round(dur * SR), y = svf(noise(n), "lp", () => 700, 0.7); for (let i = 0; i < n; i++) y[i] *= (1 - i / n) ** 2; put(y, 30.5, 0.05); }

// ── a little room on the hits, the two silences, the master ──────────────────────────────────────────────────
for (const ch of [L, R]) { const d1 = Math.round(0.043 * SR), d2 = Math.round(0.071 * SR), w = new Float32Array(N); for (let i = 0; i < N; i++) { const a = i >= d1 ? w[i - d1] : 0, b = i >= d2 ? w[i - d2] : 0; w[i] = ch[i] * 0.16 + 0.3 * a + 0.22 * b; } const lp = svf(w, "lp", () => 2400, 0.7); for (let i = 0; i < N; i++) ch[i] += lp[i] * 0.5; }
for (const [a, b] of SILENCE) for (const ch of [L, R]) { const i0 = Math.round(a * SR), i1 = Math.round(b * SR), f = Math.round(0.004 * SR); for (let i = i0 - f; i < i0; i++) ch[i] *= (i0 - i) / f; ch.fill(0, i0, i1); }   // cut dead: nothing rings into it
{ const f = Math.round(0.25 * SR); for (const ch of [L, R]) for (let i = N - f; i < N; i++) ch[i] *= (N - i) / f; }
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const drive = 2.3 / peak, ceil = Math.pow(10, -2.6 / 20) / Math.tanh(2.3); for (const ch of [L, R]) for (let i = 0; i < N; i++) ch[i] = Math.tanh(ch[i] * drive) * ceil;   // soft ceiling at −2.6 dBFS: AAC overshoots a little
const pcm = Buffer.alloc(44 + N * 4); pcm.write("RIFF", 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write("WAVEfmt ", 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write("data", 36); pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { pcm.writeInt16LE(Math.round(clamp(L[i], -1, 1) * 32767), 44 + i * 4); pcm.writeInt16LE(Math.round(clamp(R[i], -1, 1) * 32767), 46 + i * 4); }
mkdirSync("work", { recursive: true }); writeFileSync("work/sound.wav", pcm); console.log(`work/sound.wav  ${DUR} s, 48 kHz stereo, peak before the ceiling ${peak.toFixed(2)}`);
