import { FPS, TOTAL } from "./config";
import { Renderer } from "./renderer";
import { Film } from "./timeline";

/** The page. In a browser it is a player (play, pause, scrub). Opened with ?render it shows only the 1080 × 1920
 *  stage and waits to be told which frame to draw: window.renderFrame(i). ?q=0.33 draws the picture at a third of
 *  the resolution (for previews); ?text=0 leaves the captions out. */
declare global { interface Window { probe: (i: number) => Record<string, unknown>; renderFrame: (i: number) => number; seekToTime: (s: number) => number; play: () => void; pause: () => void; reset: () => void; __ready?: boolean } }
const q = new URLSearchParams(location.search), render = q.has("render"), stage = document.getElementById("stage")!, ui = document.getElementById("ui")!;
(async () => {
  await Promise.all([document.fonts.load('900 90px "Pretendard"', "무능한 리더"), document.fonts.load('800 60px "Pretendard"', "그런데 말이다")]); await document.fonts.ready;
  const film = new Film(new Renderer(document.getElementById("gl") as HTMLCanvasElement, Number(q.get("q") ?? (render ? 1 : 0.5))), document.getElementById("captions")!);
  if (q.get("text") === "0") document.getElementById("captions")!.style.display = "none";
  window.renderFrame = (i) => film.renderFrame(i); window.seekToTime = (s) => film.seekToTime(s); window.play = () => film.play(); window.pause = () => film.pause(); window.reset = () => film.reset();
  // where things land in the frame (px) at a frame: used to compose shots and to check that no caption sits on a face
  window.probe = (i) => { film.renderFrame(i); const w = film.world, P = (v: { x: number; y: number; z: number }) => w.rig.project(v as never).slice(0, 2).map((n) => Math.round(n)), hp = w.leader.headPos(), up = hp.clone(); up.y += 0.62; const c = P(hp), e = P(up), box = Array.from(document.querySelectorAll<HTMLElement>("#captions span")).filter((s) => getComputedStyle(s.parentElement!.parentElement!.parentElement!).visibility === "visible").map((s) => s.getBoundingClientRect()).filter((r) => r.width > 0);
    const wp = (o: { getWorldPosition: (v: never) => { x: number; y: number; z: number } }) => P(o.getWorldPosition(hp.clone() as never));
    const fw = w.rig.cam.getWorldDirection(hp.clone()), front = (v: typeof hp) => v.clone().sub(w.rig.cam.position).dot(fw) > 0.3;
    const emp = w.office.root.parent!.visible ? w.office.staff.map((s) => { const h = s.headPos(), u = h.clone(); u.y += 0.55; const a = P(h), b = P(u); return [...a, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])), front(h) ? 1 : 0]; }) : [];
    return { f: i, emp, headFront: front(hp) ? 1 : 0, head: c, headR: Math.round(Math.hypot(c[0] - e[0], c[1] - e[1])), handL: P(w.leader.handPos(false)), handR: P(w.leader.handPos(true)), feet: wp(w.leader.root as never), scissors: wp(w.hand.root as never), cutter: w.cutter.root.visible ? wp(w.cutter.root as never) : null, sprout: P({ x: w.sprout.root.position.x, y: 0.8, z: w.sprout.root.position.z }), crack: P(w.sprout.root.position), cam: w.rig.cam.position.toArray().map((n) => +n.toFixed(2)),
      hit: box.length ? (() => { const x0 = Math.min(...box.map((r) => r.left)), x1 = Math.max(...box.map((r) => r.right)), y0 = Math.min(...box.map((r) => r.top)), y1 = Math.max(...box.map((r) => r.bottom)), r = Math.hypot(c[0] - e[0], c[1] - e[1]), dx = Math.max(x0 - c[0], 0, c[0] - x1), dy = Math.max(y0 - c[1], 0, c[1] - y1); return Math.round(Math.hypot(dx, dy) - r); })() : null,
      caption: box.length ? [Math.round(Math.min(...box.map((r) => r.left))), Math.round(Math.min(...box.map((r) => r.top))), Math.round(Math.max(...box.map((r) => r.right))), Math.round(Math.max(...box.map((r) => r.bottom)))] : null }; };
  if (render) ui.style.display = "none";
  else {
    const fit = () => { const k = Math.min(innerWidth / 1080, (innerHeight - 44) / 1920); stage.style.transform = `translate(${((innerWidth - 1080 * k) / 2).toFixed(1)}px,0) scale(${k.toFixed(4)})`; }; fit(); addEventListener("resize", fit);
    const seek = document.getElementById("seek") as HTMLInputElement, clock = document.getElementById("clock")!, play = document.getElementById("play")!;
    seek.max = String(TOTAL - 1); film.onFrame = (f) => { seek.value = String(f); clock.textContent = `${String(f).padStart(4, "0")} · ${(f / FPS).toFixed(2).padStart(5, "0")} s`; };
    seek.addEventListener("input", () => { film.pause(); play.textContent = "재생"; film.renderFrame(Number(seek.value)); });
    play.addEventListener("click", () => { if (film.playing) { film.pause(); play.textContent = "재생"; } else { film.play(); play.textContent = "일시정지"; } });
    document.getElementById("reset")!.addEventListener("click", () => { film.reset(); play.textContent = "재생"; });
  }
  film.renderFrame(Number(q.get("f") ?? 0)); window.__ready = true;
})();
