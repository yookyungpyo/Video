import React from "react";
import { BLUE, NAVY, VIOLET, WHITE } from "../theme";

export type Who = "rm" | "customer" | "rate" | "reviewer";
export type Mood = "smile" | "happy" | "worry" | "neutral";
const SKIN = "#F6DCCB", SKIN_D = "#E9C2AD", HAIR = "#14253F", LIP = "#B9675A";
const LOOK: Record<Who, { coat: string; lapel: string; hair: string }> = {
  rm: { coat: NAVY, lapel: "#0E4A80", hair: HAIR },
  customer: { coat: BLUE, lapel: "#2380C8", hair: "#1B2038" },
  rate: { coat: "#2A6FB5", lapel: "#4A8ACB", hair: "#2A2F45" },
  reviewer: { coat: "#243B63", lapel: "#3A5788", hair: "#101B30" },
};
const TORSO = "M56 362 V322 C56 288 84 268 122 261 L164 252 H236 L278 261 C316 268 344 288 344 322 V362 C344 386 330 400 306 400 H94 C70 400 56 386 56 362 Z";
const HEAD = "M140 142 C140 100 166 78 200 78 C234 78 260 100 260 142 V162 C260 198 234 224 200 224 C166 224 140 198 140 162 Z";

/** A person of the film, drawn new (head and shoulders, in the film's colours): proportions of a real bust, a neck,
 *  a jacket with lapels, hair with a shape, and a face that can smile, worry and blink.
 *  viewBox 400×400 — the figure ends below the chest with rounded corners, like a bust. `t` = a running frame number (blink, slight tilt of the head). */
export const Figure: React.FC<{ who: Who; size: number; mood?: Mood; t?: number; back?: boolean; style?: React.CSSProperties }> = ({ who, size, mood = "smile", t = 0, back = false, style }) => {
  const L = LOOK[who], seed = { rm: 0, customer: 47, rate: 21, reviewer: 73 }[who], woman = who === "customer" || who === "reviewer";
  const c = (t + seed) % 104, blink = c < 3 ? 0.12 : c < 5 ? 0.55 : 1, tilt = Math.sin((t + seed) * 0.045) * 1.4;
  const brow = mood === "worry" ? ["M165 143 L186 136", "M235 143 L214 136"] : mood === "happy" ? ["M165 139 Q176 132 187 138", "M213 138 Q224 132 235 139"] : ["M165 141 Q176 136 187 140", "M213 140 Q224 136 235 141"];
  return (
    <svg viewBox="0 0 400 400" width={size} height={size} style={style}>
      <defs>
        <clipPath id={`torso-${who}`}><path d={TORSO} /></clipPath>
        <clipPath id={`head-${who}`}><path d={HEAD} /></clipPath>
      </defs>
      {/* long hair falls behind the shoulders */}
      {woman && !back ? <path d={who === "customer" ? "M124 176 C114 98 158 54 202 54 C248 54 288 100 276 178 C274 214 266 244 256 262 H144 C134 244 126 214 124 176 Z" : "M132 150 C128 96 162 60 200 60 C240 60 272 96 268 150 C268 176 262 196 252 208 H148 C138 196 132 176 132 150 Z"} fill={L.hair} /> : null}
      {/* shoulders and jacket */}
      <path d={TORSO} fill={L.coat} />
      <g clipPath={`url(#torso-${who})`}>
        <path d="M56 330 C100 318 130 300 150 262 L56 262 Z" fill="#FFFFFF" opacity={0.05} />
        <path d="M118 400 C116 360 112 330 104 300" fill="none" stroke="#000000" strokeOpacity={0.14} strokeWidth={5} strokeLinecap="round" />
        <path d="M282 400 C284 360 288 330 296 300" fill="none" stroke="#000000" strokeOpacity={0.14} strokeWidth={5} strokeLinecap="round" />
      </g>
      {back ? (
        <>
          <path d="M164 252 H236 L226 270 H174 Z" fill={WHITE} opacity={0.9} />
          <rect x={174} y={208} width={52} height={56} rx={18} fill={SKIN_D} />
          <g transform={`rotate(${tilt} 200 236)`}>
            <circle cx={138} cy={158} r={11} fill={SKIN} /><circle cx={262} cy={158} r={11} fill={SKIN} />
            <path d={HEAD} fill={SKIN} />
            <g clipPath={`url(#head-${who})`}><rect x={130} y={60} width={140} height={who === "customer" ? 170 : 146} fill={L.hair} /></g>
            <path d="M136 150 C130 100 160 64 200 64 C240 64 270 100 264 150 Z" fill={L.hair} />
          </g>
        </>
      ) : (
        <>
          {woman ? <path d="M156 254 C170 300 230 300 244 254 Z" fill="#F4F8FC" /> : <path d="M156 254 L200 336 L244 254 Z" fill={WHITE} />}
          {woman ? null : <>
            <path d="M190 262 H210 L206 281 H194 Z" fill={who === "rm" ? VIOLET : "#0B2F57"} />
            <path d="M194 281 H206 L213 320 L200 336 L187 320 Z" fill={who === "rm" ? VIOLET : "#0B2F57"} opacity={0.92} />
          </>}
          <path d={woman ? "M150 256 C160 300 184 322 200 330 L172 334 L134 280 Z" : "M150 256 L200 338 L170 328 L136 280 Z"} fill={L.lapel} />
          <path d={woman ? "M250 256 C240 300 216 322 200 330 L228 334 L266 280 Z" : "M250 256 L200 338 L230 328 L264 280 Z"} fill={L.lapel} />
          {/* neck */}
          <path d="M174 206 H226 V246 C226 262 214 270 200 270 C186 270 174 262 174 246 Z" fill={SKIN_D} />
          <g transform={`rotate(${tilt} 200 236)`}>
            <circle cx={138} cy={160} r={11} fill={SKIN} /><circle cx={262} cy={160} r={11} fill={SKIN} />
            <circle cx={138} cy={160} r={5} fill={SKIN_D} /><circle cx={262} cy={160} r={5} fill={SKIN_D} />
            {who === "customer" ? <><circle cx={138} cy={176} r={4.5} fill={VIOLET} /><circle cx={262} cy={176} r={4.5} fill={VIOLET} /></> : null}
            <path d={HEAD} fill={SKIN} />
            {/* hair */}
            {who === "rm" ? <path d="M136 152 C128 98 158 60 204 60 C248 60 274 96 264 152 C262 130 254 116 242 108 C216 118 180 118 158 104 C146 116 139 132 136 152 Z" fill={L.hair} /> : null}
            {who === "rate" ? <path d="M136 150 C130 100 160 62 200 62 C240 62 270 100 264 150 C258 126 246 110 226 104 C204 100 174 104 156 114 C146 124 140 136 136 150 Z" fill={L.hair} /> : null}
            {who === "customer" ? <path d="M134 168 C126 104 160 64 204 64 C246 64 274 102 266 168 C262 140 250 118 232 100 C214 124 174 140 142 138 C138 148 135 158 134 168 Z" fill={L.hair} /> : null}
            {who === "reviewer" ? <><circle cx={200} cy={52} r={22} fill={L.hair} /><path d="M136 156 C128 102 160 64 200 64 C240 64 272 102 264 156 C258 128 240 106 200 104 C160 106 142 128 136 156 Z" fill={L.hair} /></> : null}
            {/* face */}
            <circle cx={166} cy={182} r={10} fill="#F3AE9C" opacity={0.38} /><circle cx={234} cy={182} r={10} fill="#F3AE9C" opacity={0.38} />
            {brow.map((d, i) => <path key={i} d={d} fill="none" stroke={L.hair} strokeWidth={4.5} strokeLinecap="round" />)}
            {mood === "happy" ? <>
              <path d="M167 160 Q176 150 185 160" fill="none" stroke={HAIR} strokeWidth={4.5} strokeLinecap="round" />
              <path d="M215 160 Q224 150 233 160" fill="none" stroke={HAIR} strokeWidth={4.5} strokeLinecap="round" />
            </> : <>
              <ellipse cx={176} cy={159} rx={5.6} ry={7.2 * blink} fill={HAIR} /><ellipse cx={224} cy={159} rx={5.6} ry={7.2 * blink} fill={HAIR} />
              {blink === 1 ? <><circle cx={178} cy={156} r={1.8} fill={WHITE} /><circle cx={226} cy={156} r={1.8} fill={WHITE} /></> : null}
            </>}
            <path d="M200 168 C203 176 203 180 197 182" fill="none" stroke={SKIN_D} strokeWidth={3.5} strokeLinecap="round" />
            {mood === "happy" ? <path d="M181 192 C188 210 212 210 219 192 Z" fill={WHITE} stroke={LIP} strokeWidth={3.5} strokeLinejoin="round" /> : null}
            {mood === "smile" ? <path d="M184 194 Q200 207 216 194" fill="none" stroke={LIP} strokeWidth={4} strokeLinecap="round" /> : null}
            {mood === "neutral" ? <path d="M188 197 Q200 201 212 197" fill="none" stroke={LIP} strokeWidth={4} strokeLinecap="round" /> : null}
            {mood === "worry" ? <path d="M187 201 Q200 192 213 201" fill="none" stroke={LIP} strokeWidth={4} strokeLinecap="round" /> : null}
            {who === "rate" ? <><rect x={160} y={146} width={32} height={26} rx={10} fill="none" stroke={HAIR} strokeWidth={3.5} /><rect x={208} y={146} width={32} height={26} rx={10} fill="none" stroke={HAIR} strokeWidth={3.5} /><path d="M192 157 H208" stroke={HAIR} strokeWidth={3.5} /></> : null}
          </g>
        </>
      )}
    </svg>
  );
};
