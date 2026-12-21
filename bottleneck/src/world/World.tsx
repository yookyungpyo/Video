import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { H, LIME, RED, W, mix } from "../theme";
import { BELT_FROM, BELT_TO, BELT_Y, BN, BOX, GX, N, boxes, camera, chip, closing, dark, gates, lanes, paths, phase, shutter } from "./script";

const LEN = BELT_TO - BELT_FROM, MIDX = (BELT_FROM + BELT_TO) / 2;
const col = (red: number) => new THREE.Color(LIME).lerp(new THREE.Color(RED), red);

/** the signs on the gates: one pictogram per process, drawn here (white line on nothing), and a warning sign */
const signs = () => {
  const draw = (fn: (c: CanvasRenderingContext2D) => void, colour = "#FFFFFF") => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const c = cv.getContext("2d") as CanvasRenderingContext2D;
    c.strokeStyle = colour; c.fillStyle = colour; c.lineWidth = 15; c.lineCap = "round"; c.lineJoin = "round";
    fn(c);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const line = (c: CanvasRenderingContext2D, pts: number[][], close = false) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); c.stroke(); };
  return {
    icons: [
      draw((c) => { line(c, [[28, 150], [84, 108], [128, 140], [172, 108], [228, 150]]); line(c, [[84, 108], [128, 76], [172, 108]]); line(c, [[98, 164], [128, 188], [158, 164]]); }),                 // 영업: two hands
      draw((c) => { line(c, [[74, 40], [154, 40], [186, 72], [186, 216], [74, 216]], true); line(c, [[104, 104], [158, 104]]); line(c, [[104, 140], [158, 140]]); line(c, [[104, 176], [140, 176]]); }),    // 제안: a document
      draw((c) => { c.beginPath(); c.arc(128, 108, 54, Math.PI * 0.75, Math.PI * 0.25); c.stroke(); line(c, [[92, 148], [100, 182], [156, 182], [164, 148]]); line(c, [[106, 212], [150, 212]]); }),           // 기획: a bulb
      draw((c) => { line(c, [[176, 40], [216, 80], [96, 200], [44, 212], [56, 160]], true); line(c, [[150, 66], [190, 106]]); }),                                                                              // 디자인: a pencil
      draw((c) => { line(c, [[90, 76], [36, 128], [90, 180]]); line(c, [[166, 76], [220, 128], [166, 180]]); line(c, [[146, 56], [110, 200]]); }),                                                           // 개발: </>
      draw((c) => { c.beginPath(); c.arc(128, 84, 30, 0, 7); c.stroke(); c.beginPath(); c.arc(128, 222, 62, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.arc(54, 108, 22, 0, 7); c.stroke(); c.beginPath(); c.arc(202, 108, 22, 0, 7); c.stroke(); }),   // 경영진: people
    ],
    alert: draw((c) => { line(c, [[128, 34], [230, 212], [26, 212]], true); line(c, [[128, 100], [128, 152]]); c.beginPath(); c.arc(128, 184, 9, 0, 7); c.fill(); }, RED),
  };
};

/** the camera of the film, put on the scene's camera before each frame is drawn */
const Rig: React.FC<{ g: number }> = ({ g }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, c = camera(g);
  cam.position.set(c.p[0], c.p[1], c.p[2]); cam.fov = c.fov; cam.near = 0.1; cam.far = 400; cam.lookAt(c.l[0], c.l[1], c.l[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return null;
};

/** a thin bar from one point to another */
const Bar: React.FC<{ a: number[]; b: number[]; w?: number; colour: string; opacity?: number }> = ({ a, b, w = 0.08, colour, opacity = 1 }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
  return opacity <= 0.01 ? null : <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}><boxGeometry args={[len, w, w]} /><meshBasicMaterial color={colour} transparent opacity={opacity} /></mesh>;
};

const Scene: React.FC<{ g: number }> = ({ g }) => {
  const S = useMemo(signs, []);
  const G = gates(g), bx = boxes(g), ph = phase(g), dk = dark(g), sh = shutter(g), ch = chip(g), ln = lanes(g), pa = paths(g), cl = closing(g);
  const lit = 1 - 0.82 * dk;
  return (
    <>
      <Rig g={g} />
      <fogExp2 attach="fog" args={["#050506", 0.004]} />
      <ambientLight intensity={0.75 * lit} />
      <hemisphereLight args={["#e6ecff", "#16161c", 0.9 * lit]} />
      <directionalLight position={[-8, 16, 10]} intensity={2.8 * lit} />
      <directionalLight position={[20, 8, -12]} intensity={1.0 * lit} color="#a9baff" />
      {dk > 0.05 ? <spotLight position={[GX(5) - 3, 10, 0]} target-position={[GX(5), 2, 0]} angle={0.42} penumbra={0.6} intensity={260 * dk} distance={30} color="#ffffff" /> : null}

      {/* the hall floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[MIDX, 0, 0]}><planeGeometry args={[260, 160]} /><meshStandardMaterial color="#0e0f12" roughness={0.9} metalness={0.2} /></mesh>
      <gridHelper args={[240, 120, "#2a2d33", "#191b1f"]} position={[MIDX, 0.01, 0]} />

      {/* the belt: a bed, two rails, the slats that show it running, and its legs */}
      <mesh position={[MIDX, BELT_Y - 0.14, 0]}><boxGeometry args={[LEN, 0.28, 1.72]} /><meshStandardMaterial color="#2a2c31" roughness={0.5} metalness={0.7} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[MIDX, BELT_Y + 0.05, s * 0.9]}><boxGeometry args={[LEN, 0.14, 0.09]} /><meshStandardMaterial color="#9ea3ab" roughness={0.3} metalness={0.85} /></mesh>)}
      {Array.from({ length: Math.floor(LEN / 0.6) }, (_, k) => <mesh key={k} position={[BELT_FROM + ((((k * 0.6 + ph) % LEN) + LEN) % LEN), BELT_Y + 0.006, 0]}><boxGeometry args={[0.07, 0.012, 1.62]} /><meshStandardMaterial color="#555961" roughness={0.6} metalness={0.5} /></mesh>)}
      {Array.from({ length: Math.floor(LEN / 4) + 1 }, (_, k) => [-1, 1].map((s) => <mesh key={`${k}${s}`} position={[BELT_FROM + k * 4, (BELT_Y - 0.28) / 2, s * 0.72]}><boxGeometry args={[0.16, BELT_Y - 0.28, 0.16]} /><meshStandardMaterial color="#3a3d43" roughness={0.6} metalness={0.7} /></mesh>))}
      {cl.glow > 0.01 ? <mesh position={[MIDX, BELT_Y + 0.2, 0]}><boxGeometry args={[LEN, 0.5, 1.9]} /><meshBasicMaterial color={LIME} transparent opacity={cl.glow} /></mesh> : null}

      {/* the gates */}
      {G.map((s, i) => {
        const x = GX(i), half = 1.18 + 0.75 * s.wide, c = col(s.red), power = s.on * (0.55 + 0.45 * Math.max(s.red, s.boost)) + s.boost * 0.6;
        return (
          <group key={i} position={[x, 0, 0]}>
            {[-1, 1].map((q) => <mesh key={q} position={[0, 2.1, q * (half + 0.17)]}><boxGeometry args={[0.36, 4.2, 0.34]} /><meshStandardMaterial color="#6c7078" roughness={0.36} metalness={0.8} /></mesh>)}
            <mesh position={[0, 4.85, 0]}><boxGeometry args={[0.4, 1.3, 2 * half + 0.68]} /><meshStandardMaterial color="#2c2e33" roughness={0.42} metalness={0.8} /></mesh>
            {[-1, 1].map((q) => <mesh key={`n${q}`} position={[0, BELT_Y + 1.6, q * (half - 0.03)]}><boxGeometry args={[0.42, 3.1, 0.07]} /><meshBasicMaterial color={c} transparent opacity={Math.min(1, 0.12 + power)} /></mesh>)}
            <mesh position={[0, 4.18, 0]}><boxGeometry args={[0.42, 0.07, 2 * half]} /><meshBasicMaterial color={c} transparent opacity={Math.min(1, 0.12 + power)} /></mesh>
            <mesh position={[0, BELT_Y + 1.6, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[2 * half, 3.1]} /><meshBasicMaterial color={c} transparent opacity={Math.min(0.3, 0.025 + 0.1 * power)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
            {[-1, 1].map((q) => (
              <mesh key={`s${q}`} position={[q * 0.215, 4.85, 0]} rotation={[0, (q * Math.PI) / 2, 0]}>
                <planeGeometry args={[1.02, 1.02]} />
                <meshBasicMaterial map={s.alert > 0.5 ? S.alert : S.icons[i]} transparent opacity={s.alert > 0.5 ? 1 : s.on * s.icon} color={s.alert > 0.5 ? "#ffffff" : s.red > 0.5 ? RED : s.boost > 0.3 || i === 2 ? LIME : "#ffffff"} depthWrite={false} />
              </mesh>
            ))}
            <pointLight position={[-0.8, BELT_Y + 1.4, 0]} color={c} intensity={46 * power} distance={13} />
          </group>
        );
      })}

      {/* the boxes: white, a strip of lime tape across the top */}
      {bx.map((b, k) => {
        const w = b.warn ?? 0;
        return (
          <group key={k} position={b.p} rotation={b.r} scale={b.s}>
            <mesh><boxGeometry args={[BOX, BOX, BOX]} /><meshStandardMaterial color="#f2f2ee" roughness={0.6} metalness={0.05} emissive={w > 0.02 ? RED : "#ffffff"} emissiveIntensity={w > 0.02 ? 0.55 * w : 0.12} /></mesh>
            <mesh position={[0, BOX / 2 + 0.006, 0]}><boxGeometry args={[BOX * 1.01, 0.012, 0.2]} /><meshBasicMaterial color={w > 0.5 ? RED : LIME} /></mesh>
            <mesh position={[0, 0.16, BOX / 2 + 0.006]}><boxGeometry args={[0.2, BOX * 0.36, 0.012]} /><meshBasicMaterial color={w > 0.5 ? RED : LIME} /></mesh>
          </group>
        );
      })}

      {/* S4: the paths beyond the third gate */}
      {pa.on > 0.01 ? [[[4.2, 0], [11.5, 0]], [[4.2, 0], [7.6, 3.4], [11.5, 3.4]], [[4.2, 0], [7.2, -3.6], [11, -3.6]], [[4.2, 0], [6.2, 2.2], [3.2, 5.2]]].map((pts, j) => pts.slice(1).map((p, q) => {
        const a = pts[q], full = pa.grow * (pts.length - 1), part = Math.max(0, Math.min(1, full - q));
        return part <= 0 ? null : <Bar key={`${j}${q}`} a={[GX(2) + a[0], 0.06, a[1]]} b={[GX(2) + mix(a[0], p[0], part), 0.06, mix(a[1], p[1], part)]} w={0.16} colour={pa.pick === j ? LIME : "#5d7a00"} opacity={pa.on * (pa.pick === j ? 1 : 0.45)} />;
      })) : null}

      {/* S7: the shutter in front of the last gate */}
      {sh === null ? null : (
        <group position={[GX(5) - 0.55, BELT_Y + sh + 1.62, 0]}>
          <mesh><boxGeometry args={[0.34, 3.24, 2.42]} /><meshStandardMaterial color="#141518" roughness={0.45} metalness={0.9} /></mesh>
          {[0.9, 0, -0.9].map((y) => <mesh key={y} position={[-0.18, y, 0]}><boxGeometry args={[0.02, 0.14, 2.2]} /><meshBasicMaterial color={RED} /></mesh>)}
        </group>
      )}

      {/* S9: streams of energy from all sides, into the one gate — they bunch up in front of it */}
      {ln > 0.01 ? [-9, -6, -3.4, -1.2, 1.2, 3.4, 6, 9].map((z, j) => {
        const a = [GX(BN) - 24 - Math.abs(z) * 0.4, 0.08, z * 1.5], b = [GX(BN) - 1.3, 0.08, z * 0.1];
        return (
          <React.Fragment key={j}>
            <Bar a={a} b={b} w={0.07} colour="#6f8f00" opacity={0.7 * ln} />
            {Array.from({ length: 9 }, (_, q) => { const u = (((g * 0.014 + q / 9 + j * 0.37) % 1) + 1) % 1, e = 1 - Math.pow(1 - u, 2.6); return <mesh key={q} position={[mix(a[0], b[0], e), 0.14, mix(a[2], b[2], e)]}><boxGeometry args={[0.5, 0.12, 0.16]} /><meshBasicMaterial color={LIME} transparent opacity={ln} /></mesh>; })}
          </React.Fragment>
        );
      }) : null}

      {/* the chip */}
      {ch.s <= 0.01 ? null : (
        <group position={ch.p} rotation={ch.r} scale={ch.s}>
          <mesh><boxGeometry args={[1.5, 0.2, 1.5]} /><meshStandardMaterial color="#111214" roughness={0.3} metalness={0.9} /></mesh>
          <mesh position={[0, 0.02, 0]}><boxGeometry args={[1.56, 0.08, 1.56]} /><meshBasicMaterial color={LIME} /></mesh>
          <mesh position={[0, 0.115, 0]}><boxGeometry args={[0.92, 0.04, 0.92]} /><meshBasicMaterial color={LIME} /></mesh>
          <mesh position={[0, 0.13, 0]}><boxGeometry args={[0.62, 0.05, 0.62]} /><meshStandardMaterial color="#0c0d0f" roughness={0.3} metalness={0.9} /></mesh>
          {[0, 1, 2, 3].flatMap((side) => [-0.5, -0.25, 0, 0.25, 0.5].map((o) => <mesh key={`${side}${o}`} position={side < 2 ? [o, 0, (side ? 1 : -1) * 0.88] : [(side === 2 ? 1 : -1) * 0.88, 0, o]}><boxGeometry args={side < 2 ? [0.1, 0.07, 0.28] : [0.28, 0.07, 0.1]} /><meshBasicMaterial color={LIME} /></mesh>))}
          <pointLight color={LIME} intensity={30} distance={10} />
        </group>
      )}
    </>
  );
};

/** the production line, seen through the film's camera at time g */
export const World: React.FC<{ g: number }> = ({ g }) => (
  <ThreeCanvas width={W} height={H} camera={{ fov: 40, near: 0.1, far: 400, position: [0, 5, 10] }} gl={{ antialias: true }} style={{ position: "absolute", left: 0, top: 0 }}>
    <color attach="background" args={["#050506"]} />
    <Scene g={g} />
  </ThreeCanvas>
);
