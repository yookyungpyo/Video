import "@fontsource/black-han-sans/400.css";
import "@fontsource/jua/400.css";
import "@fontsource/kaushan-script/400.css";
import "@fontsource/libre-baskerville/400.css";
import "@fontsource/libre-baskerville/700-italic.css";
import "@fontsource/nanum-myeongjo/400.css";
import "@fontsource/nanum-myeongjo/800.css";
import "@fontsource/playfair-display/400.css";
import * as THREE from "three";
import { DAYLIGHT, LAMPS, Look, glassy, random, surface } from "./surface";

// 가게 앞모습을 이루는 부품: 유리 너머의 방, 창틀, 상자 간판, 도드라진 글자, 유리에 붙인 종이, 차양. 실제 가게는 shops.ts에 있다.
type Any = any;
type Q = CanvasRenderingContext2D;
/** 1이 1cm인 그림판에 그린다 */
export type Draw = (q: Q, W: number, H: number) => void;

/** 간판 글씨에 쓰는 공개 글꼴 */
const FONT = { sans: "Noto Sans KR", heavy: "Black Han Sans", round: "Jua", hand: "Kaushan Script", serif: "Playfair Display", book: "Libre Baskerville", myeong: "Nanum Myeongjo" };
/** 글꼴마다 간판에 쓰는 글자. 한글 글꼴은 글자 묶음별로 나눠 받으므로 새 간판을 그리면 여기에도 적는다 */
const LETTERS: [string, keyof typeof FONT, string][] = [["400", "heavy", "0123456789365활새우창우수산라쿵푸마라탕싸다김밥천국분식사허브약국서오릉피자팔당닭발청담까스대하"], ["400", "round", "baskinrobbinsBR금성부동산중개법인아이스크림강남구행복일자리박람회24시"], ["400", "hand", "Membership"], ["400", "serif", "Paragon"], ["400", "book", "Gong chaMilk Tea"], ["italic 700", "book", "Slow Cali"], ["400", "myeong", "강남정문"], ["800", "myeong", "세무사정관장"]];
export const signFonts = () => Promise.all(LETTERS.map(([w, k, s]) => document.fonts.load(`${w} 64px "${FONT[k]}"`, s)));

const box = (q: Q, c: string, x: number, y: number, w: number, h: number) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
const disc = (q: Q, c: string, x: number, y: number, r: number, ry = r) => { q.fillStyle = c; q.beginPath(); q.ellipse(x, y, r, ry, 0, 0, 7); q.fill(); };
const pill = (q: Q, c: string, x: number, y: number, w: number, h: number, r = 4) => { q.fillStyle = c; q.beginPath(); q.roundRect(x, y, w, h, r); q.fill(); };
const fade = (q: Q, x: number, y: number, w: number, h: number, stops: [number, string][], across = false) => { const g = across ? q.createLinearGradient(x, 0, x + w, 0) : q.createLinearGradient(0, y, 0, y + h); for (const [t, c] of stops) g.addColorStop(t, c); q.fillStyle = g; q.fillRect(x, y, w, h); };
type Say = { f?: keyof typeof FONT; w?: number; a?: CanvasTextAlign; sp?: number; it?: boolean; /** 가로로 늘이거나 줄이는 정도 */ k?: number; max?: number; /** 테두리 [굵기, 색] */ line?: [number, string] };
/** 글자. 폭을 돌려준다 */
const say = (q: Q, s: string, x: number, y: number, size: number, c: string, { f = "sans", w = f === "sans" ? 900 : 400, a = "center", sp = 0, it, k = 1, max, line }: Say = {}) => {
  q.save(); q.font = `${it ? "italic " : ""}${w} ${size}px "${FONT[f]}", "${FONT.sans}"`; q.textAlign = a; q.textBaseline = "middle"; q.letterSpacing = `${sp}px`; const wide = q.measureText(s).width * k; if (max && wide > max) k *= max / wide;
  q.translate(x, y); q.scale(k, 1); if (line) { q.lineWidth = line[0]; q.strokeStyle = line[1]; q.lineJoin = "round"; q.strokeText(s, 0, 0); } q.fillStyle = c; q.fillText(s, 0, 0); q.restore(); return Math.min(wide, max ?? 1e9);
};
/** 세로로 한 글자씩 */
const down = (q: Q, s: string, x: number, y0: number, y1: number, size: number, c: string, o: Say = {}) => { const l = [...s], g = (y1 - y0) / l.length; l.forEach((ch, i) => say(q, ch, x, y0 + g * (i + 0.5), size, c, o)); };

let seed = random(8123);
const pick = <T,>(l: T[]) => l[Math.floor(seed() * l.length)], between = (a: number, b: number) => a + (b - a) * seed();
/** 물건이 놓인 선반 */
const shelf = (q: Q, x: number, y: number, w: number, h: number, rows: number, cols: string[], wood = "#d9d4c8") => {
  const rh = h / rows; box(q, "#0000002e", x, y, w, h);
  for (let r = 0; r < rows; r++) { const b = y + rh * (r + 1) - 3; for (let u = x + 2; u < x + w - 5; ) { const c = pick(cols), n = 1 + Math.floor(seed() * 4), pw = between(4, 9), ph = rh * between(0.45, 0.82); for (let i = 0; i < n && u + pw < x + w; i++) { box(q, c, u, b - ph, pw, ph); box(q, "#ffffff38", u, b - ph, pw * 0.28, ph); box(q, "#ffffffb8", u + pw * 0.16, b - ph * 0.66, pw * 0.68, ph * 0.24); box(q, "#00000030", u + pw - 0.8, b - ph, 0.8, ph); u += pw + 0.4; } u += between(0.3, 2.2); } fade(q, x, b - rh + 3, w, rh * 0.34, [[0, "#00000066"], [1, "#00000000"]]); box(q, wood, x, b, w, 3); box(q, "#ffffff70", x, b, w, 0.8); }
};
/** 음식 사진 */
const dish = (q: Q, x: number, y: number, r: number, kind: "gimbap" | "soup" | "rice" | "cup" | "pizza") => {
  if (kind === "cup") { q.save(); q.translate(x, y); const c = pick(["#c98a55", "#7a4a2a", "#e7c9a3", "#d95b6a"]); q.fillStyle = c; q.beginPath(); q.moveTo(-r * 0.5, -r * 0.7); q.lineTo(r * 0.5, -r * 0.7); q.lineTo(r * 0.38, r); q.lineTo(-r * 0.38, r); q.fill(); box(q, "#ffffff66", -r * 0.38, -r * 0.6, r * 0.18, r * 1.4); pill(q, "#f7f3ec", -r * 0.58, -r * 0.95, r * 1.16, r * 0.3, r * 0.1); q.restore(); return; }
  disc(q, "#00000040", x + r * 0.06, y + r * 0.1, r); disc(q, "#f3efe6", x, y, r); disc(q, "#d8d2c4", x, y, r * 0.88);
  if (kind === "gimbap") for (let i = 0; i < 7; i++) { const a = (i / 6) * 6.283, d = i === 6 ? 0 : r * 0.54, u = x + Math.cos(a) * d, v = y + Math.sin(a) * d; disc(q, "#1c211b", u, v, r * 0.27); disc(q, "#f4f0e4", u, v, r * 0.22); disc(q, "#e88a2d", u - r * 0.05, v, r * 0.07); disc(q, "#5d9a44", u + r * 0.06, v + r * 0.04, r * 0.06); disc(q, "#f3c93b", u, v - r * 0.07, r * 0.05); }
  else if (kind === "pizza") { disc(q, "#c98436", x, y, r * 0.97); disc(q, "#e9b04a", x, y, r * 0.86); for (let i = 0; i < 26; i++) { const a = seed() * 6.283, d = Math.sqrt(seed()) * r * 0.76; disc(q, pick(["#a3301f", "#a3301f", "#4e6b2c", "#f0d28a", "#3a2a20"]), x + Math.cos(a) * d, y + Math.sin(a) * d, r * between(0.05, 0.11)); } }
  else { disc(q, kind === "soup" ? "#b5371d" : "#f2ead6", x, y, r * 0.78); for (let i = 0; i < 22; i++) { const a = seed() * 6.283, d = Math.sqrt(seed()) * r * 0.66; disc(q, pick(kind === "soup" ? ["#e8c27a", "#d9572b", "#6f9a3f", "#f2e6cf", "#7a2413", "#e9d7a0"] : ["#d99a3a", "#6f9a3f", "#c9482b", "#5a3a22", "#f0c94a"]), x + Math.cos(a) * d, y + Math.sin(a) * d, r * between(0.07, 0.17), r * between(0.05, 0.1)); } }
};
/** 안에서 빛나는 메뉴판 */
const menu = (q: Q, x: number, y: number, w: number, h: number, bg: string, fg: string, pic?: "gimbap" | "soup" | "rice" | "cup") => { box(q, "#15161a", x - 1.5, y - 1.5, w + 3, h + 3); box(q, bg, x, y, w, h); box(q, fg, x + w * 0.08, y + h * 0.08, w * between(0.34, 0.6), h * 0.09); const n = pic ? 2 : 0, sx = pic ? 0.5 : 0.08; for (let i = 0; i < n; i++) dish(q, x + w * 0.26, y + h * (0.4 + i * 0.36), Math.min(w * 0.17, h * 0.15), pic!); for (let k = 0; k < 8; k++) { box(q, fg, x + w * sx, y + h * (0.27 + k * 0.085), w * between(0.16, 0.26), h * 0.026); box(q, fg, x + w * 0.82, y + h * (0.27 + k * 0.085), w * 0.1, h * 0.026); } };
/** 유리에 붙인 안내문 */
const note = (q: Q, x: number, y: number, w: number, h: number, bg = "#f2f0ea", fg = "#4a4d52", head?: string) => { box(q, "#00000026", x + 0.8, y + 1, w, h); box(q, bg, x, y, w, h); if (head) say(q, head, x + w / 2, y + h * 0.24, Math.min(h * 0.26, w * 0.3), fg, { max: w * 0.86 }); for (let k = 0; k < 5; k++) box(q, fg + "99", x + w * 0.14, y + h * (0.46 + k * 0.1), w * between(0.4, 0.72), Math.max(0.6, h * 0.026)); };

export type Room = { back: Draw; mid?: Draw; /** 앞의 물건이 놓인 깊이 */ at?: number; deep?: number; floor?: string; ceil?: string; side?: string; /** 옆벽에 안쪽 벽의 그림을 이어 붙이는 정도 */ wrap?: number; /** 실내등의 밝기 */ on?: number; /** 천장등 간격 [가로, 깊이], 0이면 없다 */ spot?: [number, number]; warm?: string; px?: number };

export const fronts = (g: THREE.Group, api: Any) => {
  const { box: B, cyl, put, paint, M } = api; seed = random(8123);
  const std = (color: string, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, envMapIntensity: 1, ...o }), own = (c: string, o: Look = {}, p = {}) => surface(std(c, p), { scale: 1.1, grain: 0.05, blot: 0.12, bump: 0.0003, ...o });
  const span = (m: Any, x0: number, x1: number, y: number, h: number, z0: number, z1: number) => B(g, m, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0);
  const mats = new Map<string, THREE.Material>(), tone = (c: string, p: Any = { roughness: 0.42 }) => { const k = c + JSON.stringify(p); if (!mats.has(k)) mats.set(k, own(c, {}, p)); return mats.get(k)!; };
  const steel = tone("#9a9da0", { roughness: 0.34, metalness: 0.75 }), white = tone("#d9d7d1", { roughness: 0.5 }), black = tone("#1a1b1e", { roughness: 0.42 });
  const clear = glassy(std("#10171a"), "#10171a", 0.16, 1.15, 0.001), teal = glassy(std("#0c2629"), "#0c2629", 0.52, 1.25, 0.0014), smoke = glassy(std("#14181b"), "#14181b", 0.42, 1.2, 0.001);
  const canvas = (w: number, h: number, px: number, draw: Draw) => { const cv = document.createElement("canvas"); cv.width = Math.max(2, Math.round(w * px)); cv.height = Math.max(2, Math.round(h * px)); const q = cv.getContext("2d")!; q.scale(px / 100, px / 100); q.textBaseline = "middle"; draw(q, w * 100, h * 100); return cv; };
  const map = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };

  /** 유리 너머의 방: 보는 자리에 따라 안쪽 벽, 옆벽, 바닥, 천장이 실제 깊이로 움직인다 */
  const room = (x0: number, x1: number, y: number, h: number, z: number, o: Room) => {
    const w = x1 - x0, { deep = 4, at = 1, floor = "#8d8375", ceil = "#d8d5cd", side = "#c9c3b7", wrap = 0.6, on = 0.75, spot = [1.1, 1.2], warm = "#ffe9cc", px = 130 } = o, v = (c: string) => `vec3(${new THREE.Color(c).toArray().map((n) => n.toFixed(4)).join()})`, n = (k: number) => k.toFixed(4);
    const m = new THREE.MeshStandardMaterial({ color: "#000", roughness: 1, envMapIntensity: 0 }), back = map(canvas(w, h, px, o.back)), mid = o.mid ? map(canvas(w, h, px, o.mid)) : null;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tBack: { value: back }, tMid: { value: mid }, uDay: DAYLIGHT, uLit: LAMPS, uS: { value: new THREE.Vector3(w, h, deep) }, uAt: { value: at } });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uS;varying vec2 vP;varying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position.xy/uS.xy+.5;vWp=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;varying vec3 vWp;uniform sampler2D tBack;uniform sampler2D tMid;uniform float uDay;uniform float uLit;uniform vec3 uS;uniform float uAt;")
        .replace("#include <emissivemap_fragment>", `{vec3 r=normalize(vWp-cameraPosition);r.z=max(.07,-r.z);vec2 P=vP*uS.xy;vec3 t=vec3(((r.x>0.?uS.x:0.)-P.x)/(abs(r.x)<1e-4?1e-4:r.x),((r.y>0.?uS.y:0.)-P.y)/(abs(r.y)<1e-4?1e-4:r.y),uS.z/r.z);
        float k=min(max(t.x,0.),min(max(t.y,0.),t.z));vec3 p=vec3(P+r.xy*k,r.z*k);vec2 e=clamp(p.xy/uS.xy,vec2(.002),vec2(.998));vec3 c;float lamp=0.;
        vec2 dx=vec2(length(fwidth(vP))*(1.+p.z*.25));
        if(k==t.z)c=textureGrad(tBack,e,vec2(dx.x,0.),vec2(0.,dx.y)).rgb;
        else if(k==max(t.y,0.)){if(r.y>0.){c=${v(ceil)};${spot[0] ? `vec2 l=(fract(vec2(p.x,p.z)/vec2(${n(spot[0])},${n(spot[1])}))-.5)*vec2(${n(spot[0])},${n(spot[1])});lamp=1.-smoothstep(.055,.085,length(l));` : ""}}else c=${v(floor)}*(.72+.28*textureGrad(tBack,vec2(e.x,.3),vec2(dx.x,0.),vec2(0.,dx.y)).rgb);}
        else c=mix(${v(side)},textureGrad(tBack,vec2(fract(p.z/uS.x*.9+.07),e.y),vec2(dx.x,0.),vec2(0.,dx.y)).rgb,${n(wrap)})*.86;
        float shade=.62+.38*smoothstep(0.,.55,min(min(p.x,uS.x-p.x),min(p.y+.12,uS.y-p.y+.12)));
        ${mid ? `float z1=uAt/r.z;if(z1<k){vec2 q=(P+r.xy*z1)/uS.xy;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 u=textureGrad(tMid,q,vec2(dx.x,0.),vec2(0.,dx.y));c=mix(c,u.rgb,u.a);shade=mix(shade,1.,u.a);lamp*=1.-u.a;p.z=mix(p.z,uAt,u.a);}}` : ""}
        c*=shade*(uDay*(.16*exp(-p.z*.7)+.30*${n(on)})+uLit*.95*${n(on)})*mix(vec3(1.),${v(warm)},.75);totalEmissiveRadiance+=c+lamp*(uDay*.9+uLit*1.8)*${v(warm)}*${n(Math.min(1, on * 1.4))};}`);
    };
    m.customProgramCacheKey = () => "room" + [floor, ceil, side, wrap, on, warm, spot, !!mid].join(); const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set((x0 + x1) / 2, y + h / 2, z); g.add(b); return b;
  };
  /** 앞유리 */
  const pane = (x0: number, x1: number, y: number, h: number, z: number, m: THREE.Material = clear) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, h), m); b.position.set((x0 + x1) / 2, y + h / 2, z); b.renderOrder = 2; g.add(b); };
  /** 창틀: xs, ys는 0~1 자리, t 굵기, d 두께 */
  const bars = (m: Any, x0: number, x1: number, y: number, h: number, z: number, xs: number[], ys: number[] = [], t = 0.05, d = 0.08) => { for (const u of xs) { const x = x0 + t / 2 + (x1 - x0 - t) * u; span(m, x - t / 2, x + t / 2, y, h, z, z + d); } for (const u of ys) span(m, x0, x1, y + (h - t) * u, t, z, z + d * 0.92); };
  /** 유리나 벽에 붙인 그림. 빈 곳은 비친다 */
  const sheet = (x0: number, x1: number, y: number, h: number, z: number, draw: Draw, o = {}) => paint(g, (x0 + x1) / 2, y, z, x1 - x0, h, draw, { clear: true, day: 0.03, night: 0.4, px: 150, ...o });
  /** 상자 간판: 옆면 재료 m, 두께 d */
  const plate = (x0: number, x1: number, y: number, h: number, z: number, d: number, m: Any, draw: Draw, o = {}) => { span(m, x0, x1, y, h, z, z + d); return paint(g, (x0 + x1) / 2, y, z + d + 0.006, x1 - x0, h, draw, { px: 180, day: 0.05, night: 0.7, ...o }); };
  /** 도드라진 글자: 그림자, 두께 t의 옆면, 앞면 */
  const raised = (x0: number, x1: number, y: number, h: number, z: number, t: number, draw: Draw, { edge = "#3b3d42", px = 160, day = 0.05, night = 0.8, shade = 0.5, ry = 0 }: { edge?: string; px?: number; day?: number; night?: number; shade?: number; ry?: number } = {}) => {
    const w = x1 - x0, face = canvas(w, h, px, draw), dim = canvas(w, h, px, (q) => { q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(face, 0, 0); q.globalCompositeOperation = "source-in"; box(q, edge, 0, 0, face.width, face.height); });
    const soft = canvas(w, h, px, (q) => { q.setTransform(1, 0, 0, 1, 0, 0); q.shadowColor = `rgba(0,0,0,${shade})`; q.shadowBlur = px * 0.05; q.shadowOffsetX = face.width * 2 + px * 0.02; q.shadowOffsetY = px * 0.035; q.drawImage(dim, -face.width * 2, 0); });
    const add = (cv: HTMLCanvasElement, d: number, order: number, o = {}) => { const m = new THREE.MeshStandardMaterial({ map: map(cv), roughness: 0.5, transparent: true, depthWrite: false, ...o }), b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); if (ry) { b.position.set(z + d * Math.sign(ry), y + h / 2, (x0 + x1) / 2); b.rotation.y = ry; } else b.position.set((x0 + x1) / 2, y + h / 2, z + d); b.renderOrder = order; b.receiveShadow = true; g.add(b); };
    add(soft, 0.004, 1); const n = Math.max(2, Math.round(t / 0.018)), side = map(dim); for (let i = 0; i < n; i++) { const m = new THREE.MeshStandardMaterial({ map: side, roughness: 0.5, transparent: true, depthWrite: false }), b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), d = 0.008 + ((t - 0.01) * i) / n; if (ry) { b.position.set(z + d * Math.sign(ry), y + h / 2, (x0 + x1) / 2); b.rotation.y = ry; } else b.position.set((x0 + x1) / 2, y + h / 2, z + d); b.renderOrder = 1.02 + i * 0.01; g.add(b); }
    const f = paint(g, (x0 + x1) / 2, y, z + t, w, h, draw, { clear: true, px, day, night }); if (ry) { f.position.set(z + t * Math.sign(ry), y + h / 2, (x0 + x1) / 2); f.rotation.y = ry; } f.renderOrder = 1.6; return f;
  };
  /** 비탈진 차양 천 */
  const awning = (x0: number, x1: number, y: number, z: number, out: number, drop: number, c: string, edge?: Draw) => { const a = Math.atan2(drop, out), L = Math.hypot(drop, out); put("box", g, tone(c, { roughness: 0.85 }), (x0 + x1) / 2, y - drop / 2, z + out / 2, x1 - x0, 0.03, L, 0, a); if (edge) paint(g, (x0 + x1) / 2, y - drop - 0.17, z + out + 0.012, x1 - x0, 0.2, edge, { clear: true, px: 120, day: 0.03 }); };
  const pot = (x: number, z: number, y: number, s = 0.5) => { cyl(g, M.pot, x, y, z, s, s * 0.8, s); put("ico", g, M.shrub, x, y + s * 1.25, z, s * 1.5, s * 1.4, s * 1.5, seed() * 6); };
  return { B, cyl, put, paint, M, g, span, tone, steel, white, black, clear, teal, smoke, room, pane, bars, sheet, plate, raised, awning, pot };
};
export const pen = { box, disc, pill, fade, say, down, shelf, dish, menu, note, pick, between, rnd: () => seed() };
