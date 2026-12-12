// SCENE 02 — NO LOUD PROMISES.  LOUD, far too large, again and again: rows that race past each other, collide and
// shake, black and ivory turning over on every eighth. Then a hard stop — everything is pressed flat into hairlines,
// the hairlines fall into one, and one composed sentence stands on it. In the end only the line is left.
// (f runs from −36: the first rows are already seen through the figures of scene 1.)
import React from "react";
import { Cap, Dust, RiseLine, Rule, SubIn, lockup, smear } from "../components/Kit";
import { BLOCK, CAP, CX, CY, IVORY, W, aw, hit, inOutExpo, mix, outExpo, per, pick, ramp, rnd } from "../theme";

const STOP = 60;
const FS = 600, CH = CAP * FS, PITCH = aw("LOUD") * FS + 96;
const SPEED = [1900, -2600, 2300, -1800, 2500];
/** the line the sentence stands on (scene 3 starts from it) */
export const lineY = () => pick(1110, 716);
const geo = per(() => ({
  rows: pick([-150, 290, 730, 1170, 1610], [-150, 290, 730]).map((y, i) => ({ y, v: SPEED[i] })),
  lines: lockup(["NO LOUD", "PROMISES."], lineY() - 34 - (CAP * (BLOCK.w / aw("NO LOUD")) + 26 + CAP * (BLOCK.w / aw("PROMISES.")))),
}));

const inverted = (f: number) => f < 15 || (f >= 30 && f < 45) || (f >= 45 && f < STOP && Math.floor((f - 45) / 4) % 2 === 1);

export const S02: React.FC<{ f: number }> = ({ f }) => {
  const G = geo(), LINE_Y = lineY();
  const g = Math.min(f, STOP), tt = (g + 36) / 60;             // the rows run until the stop, then hold their place
  const energy = 0.7 + 0.5 * tt, amp = f >= STOP ? 0 : 4 + 20 * ramp(f, -36, STOP);
  const press = ramp(f, STOP + 4, STOP + 18, inOutExpo), fall = ramp(f, STOP + 18, STOP + 32, outExpo);
  const eighth = Math.floor(g / 15), since = g - eighth * 15;
  return (
    <>
      {f < STOP + 18 && (
        <div style={{ position: "absolute", inset: 0, background: "#000", isolation: "isolate", overflow: "hidden" }}>
          {G.rows.map((r, i) => {
            const pos = r.v * (0.7 * tt + 0.25 * tt * tt);
            const x = (((pos % PITCH) + PITCH) % PITCH) - PITCH;
            const bump = (i + eighth) % 2 === 0 ? 1 : -1;        // on every eighth two neighbours slam into each other
            const dy = f >= STOP ? 0 : bump * 58 * hit(since, 0, 9) + (rnd(i, Math.floor(g)) - 0.5) * 2 * amp;
            const dx = f >= STOP ? 0 : (rnd(i + 9, Math.floor(g)) - 0.5) * 2 * amp;
            const sq = 1 - (f >= STOP ? 0 : 0.1 * hit(since, 0, 9));
            return (
              <div key={i} style={{ position: "absolute", left: 0, top: r.y + dy, width: W, height: CH, mixBlendMode: "difference", transformOrigin: "50% 50%", transform: `scaleY(${(sq * mix(1, 0.006, press)).toFixed(5)})`, filter: f >= STOP ? undefined : smear("h", (r.v * energy) / 60) }}>
                {[0, 1, 2, 3].map((k) => <Cap key={k} x={x + dx + k * PITCH} y={0} size={FS}>LOUD</Cap>)}
              </div>
            );
          })}
          {/* one more LOUD, far larger than the screen, pounding on every beat */}
          <div style={{ position: "absolute", left: CX, top: CY, mixBlendMode: "difference", transform: `translate(-50%, -50%) rotate(-8deg) scale(${(1 + (f >= STOP ? 0 : 0.22 * hit(g - Math.floor(g / 30) * 30, 0, 12)) + 0.12 * tt).toFixed(4)}, ${((1 + 0.12 * tt) * mix(1, 0.004, press)).toFixed(5)})` }}>
            <div style={{ fontFamily: "Anton", fontSize: 1500, lineHeight: 1, whiteSpace: "pre", color: "transparent", WebkitTextStroke: `7px ${IVORY}` }}>LOUD</div>
          </div>
          {inverted(f) && <div style={{ position: "absolute", inset: 0, background: IVORY, mixBlendMode: "difference" }} />}
        </div>
      )}
      {/* pressed flat: hairlines that fall into one */}
      {f >= STOP + 16 && G.rows.map((r, i) => {
        const t = ramp(f, STOP + 18 + i * 1.5, STOP + 32 + i * 1.5, outExpo);
        if (i > 0 && t >= 1) return null;
        return <Rule key={i} x={mix(0, BLOCK.x, t)} y={mix(r.y + CH / 2, LINE_Y, t) - 1.5} w={mix(W, BLOCK.w, t)} h={3} opacity={ramp(f, STOP + 16, STOP + 18)} glow={8 * (1 - fall)} />;
      })}
      {/* NO LOUD PROMISES. — the calm is never dead: the sentence drifts very slowly, a few particles pass */}
      <Dust f={f} n={26} opacity={0.5 * ramp(f, STOP + 30, STOP + 60) * (1 - ramp(f, 160, 176))} seed={9} />
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${BLOCK.x + BLOCK.w / 2}px ${LINE_Y}px`, transform: `scale(${(1 + 0.022 * ramp(f, STOP + 26, 178)).toFixed(5)})` }}>
        <RiseLine f={f} at={STOP + 30} out={160} x={BLOCK.x} line={G.lines[0]} />
        <RiseLine f={f} at={STOP + 26} out={163} x={BLOCK.x} line={G.lines[1]} />
        <SubIn f={f} at={STOP + 40} out={158} x={BLOCK.x} y={LINE_Y + 36}>요란한 다짐은 하지 않는다.</SubIn>
      </div>
    </>
  );
};
