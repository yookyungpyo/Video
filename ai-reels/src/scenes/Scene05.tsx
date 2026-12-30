import React from "react";
import raw from "../art/strokes.json";
import { Cut, Panel, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { RabbitCharacter } from "../components/RabbitCharacter";
import { SCREEN05, Smartphone } from "../components/Smartphone";
import { clamp, inCubic, mix, seg, smooth, step, swell } from "../components/motion";
import { BLACK, BLUE, WHITE } from "../config/colors";
import { K } from "../config/timeline";
import { PaperLand } from "../transitions/PaperWipe";

/** SCENE 05 · 00:11.6–00:16.4 · another way to use it. The designer draws a rabbit — ears, face, body, arms and legs,
 *  stroke by stroke under her pen. It blinks, crouches, and jumps off the tablet into her phone: there it is the hero of a
 *  game, and every jump takes it somewhere new. */
const S = 0.74 * K, OY = 546;
const ART = raw as unknown as { rabbit: { p: number[]; len: number }[]; width: number };
const TOTAL = ART.rabbit.reduce((n, s) => n + s.len, 0);
export const GAME_T0 = 429;                                  // the frame the rabbit lands in the game
/** panel 05 → canvas */
export const p5 = (x: number, y: number): [number, number] => [x * S, OY + y * S];
const P0 = [132, 436], P1 = [270, 392], P2 = [SCREEN05.cx - 6, SCREEN05.cy + 8];
const bez = (u: number) => [(1 - u) * (1 - u) * P0[0] + 2 * u * (1 - u) * P1[0] + u * u * P2[0], (1 - u) * (1 - u) * P0[1] + 2 * u * (1 - u) * P1[1] + u * u * P2[1]];

export const Scene05: React.FC<{ f: number }> = ({ f }) => {
  if (f < 348 || f >= 492) return null;
  const drawn = seg(f, 360, 398) * TOTAL;
  const busy = smooth(seg(f, 357, 362)) * (1 - smooth(seg(f, 396, 402)));
  const crouch = swell(f, 404, 5) * (f < 413 ? 1 : 0);
  const fly = clamp((f - 413) / 16), u = 1 - (1 - fly) * (1 - fly);
  const [jx, jy] = bez(u);
  const zout = 1 + 1.9 * inCubic(seg(f, 481, 492));        // … and at the end into the phone
  const tab = p5(130, 432), ph = p5(SCREEN05.cx, SCREEN05.cy);
  let acc = 0;
  return (
    <g>
      <g transform={tf(ph[0], ph[1], 0, zout)}>
        <Panel x={0} y={OY} s={S}>
          <Cut panel="05" name="designer" transform={`translate(0 ${(0.7 * Math.sin(f / 9)).toFixed(2)})`} />
          <Cut panel="05" name="tablet" />
          {f < 398 ? (
            <g fill="none" stroke={BLACK} strokeWidth={ART.width} strokeLinecap="round" strokeLinejoin="round">
              {ART.rabbit.map((s, i) => {
                const from = acc; acc += s.len;
                const on = clamp((drawn - from) / s.len);
                if (on <= 0) return null;
                let d = ""; for (let k = 0; k < s.p.length; k += 2) d += `${k ? "L" : "M"}${s.p[k]} ${s.p[k + 1]}`;
                return <path key={i} d={d} pathLength={1} strokeDasharray={`${on} 2`} />;
              })}
            </g>
          ) : f < 413 ? (
            <g transform={tf(130, 482, 0, 1 + 0.12 * crouch, 1 - 0.24 * crouch)}>
              <Cut panel="05" name="trabbit" />
              {f >= 400 && f < 403 ? <g><rect x={111} y={421} width={29} height={12} fill={WHITE} /><path d="M113 428h8M129 429h8" stroke={BLACK} strokeWidth={2.4} strokeLinecap="round" /></g> : null}
            </g>
          ) : null}
          <Cut panel="05" name="tticks" transform={tf(130, 430, 0, step(f, 398, 1.6, 0.5))} />
          <Cut panel="05" name="penhand" transform={tf(40, 380, busy * 3.2 * Math.sin(f * 1.1), 1, 1, busy * 3 * Math.sin(f * 0.83) + 5 * smooth(seg(f, 400, 410)), busy * 2.4 * Math.cos(f * 1.27) - 7 * smooth(seg(f, 400, 410)))} />
          <Smartphone t={f - GAME_T0} rabbit={f >= GAME_T0} />
          <Cut panel="05" name="ticks" transform={tf(136, 44, 0, step(f, GAME_T0, 1.5, 0.45))} />
          {f >= 413 && f < GAME_T0 + 8 ? <path d={`M${P0[0]} ${P0[1]}Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`} fill="none" stroke={BLUE} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${Math.max(0.001, u - seg(f, 420, GAME_T0 + 8))} 2`} strokeDashoffset={-seg(f, 420, GAME_T0 + 8)} /> : null}
          {f >= 413 && f < GAME_T0 ? <RabbitCharacter x={jx} y={jy} size={mix(96, 52, u)} rot={mix(-38, -8, u)} sx={1 + 0.1 * Math.sin(Math.PI * u)} sy={1 - 0.06 * Math.sin(Math.PI * u)} /> : null}
        </Panel>
      </g>
      <PaperLand f={f} at={348} dur={11} x={tab[0] + 20} y={tab[1]} w={560} rot={-4} />
      <KineticText f={f} out={409} outDur={4} lines={[
        { at: 352, words: [{ t: "그런데", size: 78, fx: "calm" }, { t: "디자이너인", size: 78, fx: "calm", d: 3 }] },
        { at: 362, words: [{ t: "내", size: 78, fx: "calm" }, { t: "친구는", size: 78, fx: "calm", d: 3 }] },
      ]} />
      <KineticText f={f} out={484} outDur={4} lines={[
        { at: 414, words: [{ t: "자기가", size: 78 }, { t: "그린", size: 78 }, { t: "캐릭터로", size: 78 }] },
        { at: 428, words: [{ t: "게임", size: 126, blue: true, fx: "punch" }, { t: "을", size: 84, join: true, d: 4 }, { t: "만들어", size: 84, d: 6 }, { t: "왔다.", size: 84, d: 8 }] },
      ]} />
    </g>
  );
};
