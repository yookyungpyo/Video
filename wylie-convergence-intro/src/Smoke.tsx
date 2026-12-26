import React, { useLayoutEffect, useRef } from "react";
import { FPS } from "./config";

// Half-resolution WebGL smoke: cold blue from the left and hot coral from the right drift
// in the dark, then turn into one violet cloud at the impact. Purely a function of `frame`.
const W = 960, H = 540;

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `
precision highp float;
uniform float t, build, hit, calm;
const vec2 R = vec2(${W}., ${H}.);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / R, q = (gl_FragCoord.xy - .5*R) / R.y;
  float r = length(q);
  // the hit throws the cloud open: fast at first, then it keeps drifting
  float push = 1. - exp(-hit * 2.2);
  vec2 s = q * mix(3.4, 1.25, push) + vec2(1.7, .4);
  vec2 w = vec2(fbm(s + vec2(0., t*.13)), fbm(s + vec2(5.2, -t*.11)));
  float d = fbm(s * 1.25 + 2.6 * w + vec2(t*.05, 0.));
  float fil = pow(smoothstep(.30, .80, d), 1.5);

  vec3 blue = vec3(.10,.52,.86), coral = vec3(1.,.30,.22);
  float side = smoothstep(-.75, .75, q.x + (d-.5)*.6);
  vec3 pre = mix(blue, coral, side) * fil * smoothstep(.15, 1.05, abs(q.x)) * .55 * build;

  vec3 deep = vec3(.150,.028,.40), vio = vec3(.49,.137,.957), pink = vec3(.94,.70,1.);
  vec3 post = mix(deep, vio * 1.02, fil);
  post = mix(post, pink, pow(fil, 3.2) * .62);
  // soft light falling from above
  float ray = smoothstep(.62, 0., abs(q.x + (uv.y - 1.) * .3 * sin(t*.2))) * smoothstep(0., 1.05, uv.y);
  post += vec3(.50,.26,.98) * ray * .26;
  post *= mix(1., .60, calm * exp(-r * r * 3.2));           // darker core behind the text
  post *= 1. - .42 * smoothstep(.55, 1.2, r);               // vignette

  float on = step(1e-4, hit);
  float front = smoothstep(push * 3. + .02, push * 3. - .5, r);
  vec3 c = mix(pre, post, on * front);
  c += on * vio * exp(-hit * 4.5) * 1.1 * exp(-r * 1.1);     // violet bloom
  c += on * vec3(1.,.96,1.) * exp(-hit * 17.) * (1.7 - r * .5); // white flash, gone in a few frames
  c += (hash(gl_FragCoord.xy + fract(t) * 91.7) - .5) * .022;    // grain, hides banding
  gl_FragColor = vec4(c, 1.);
}`;

type GL = { gl: WebGLRenderingContext; u: (n: string) => WebGLUniformLocation | null };

const setup = (cv: HTMLCanvasElement): GL => {
  const gl = cv.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error("WebGL을 사용할 수 없습니다 (remotion.config.ts 의 OpenGL 설정을 확인하세요)");
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader error");
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, W, H);
  return { gl, u: (n) => gl.getUniformLocation(prog, n) };
};

/** build 0-1: colour gathering before the hit · hit: seconds since the impact (0 = not yet) · calm 0-1: dim the centre for text */
export const Smoke: React.FC<{ frame: number; build: number; hit: number; calm: number }> = ({ frame, build, hit, calm }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const ctx = useRef<GL | null>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    ctx.current ??= setup(ref.current);
    const { gl, u } = ctx.current;
    gl.uniform1f(u("t"), frame / FPS + 7);
    gl.uniform1f(u("build"), build);
    gl.uniform1f(u("hit"), hit);
    gl.uniform1f(u("calm"), calm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }, [frame, build, hit, calm]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
