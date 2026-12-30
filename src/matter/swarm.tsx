import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

import { quality } from "./device";
import { whenIdle } from "@/lib/when-idle";
import { openForge } from "./forge";
import { loaded } from "./loading";
import { drawn, dust, formIndex, motions, movesLike, names, seats, type FormName } from "./names";
import { dress } from "./play";
import { bakeStudio } from "./stage";
import { S, scenes } from "./store";
import { rehearse, warm } from "./warm";

type Uniforms = Record<string, THREE.IUniform>;

const m = Object.fromEntries(motions.map((name, i) => [name, i])) as Record<(typeof motions)[number], number>;

/** A cube with cut edges: 44 triangles, and every edge catches the light. Phones get a plain cube, and `cut` shades its edges. */
function blockGeometry() {
  if (quality.small) {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry() as unknown as THREE.InstancedBufferGeometry);
    g.instanceCount = quality.side ** 2;
    return g;
  }
  const c = 0.5,
    b = 0.41,
    P: number[] = [],
    N: number[] = [];
  const tri = (...v: number[][]) => {
    const [p, q, r] = v.map((a) => new THREE.Vector3().fromArray(a));
    const n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
    const o = n.dot(p.clone().add(q).add(r)) < 0 ? [p, r, q] : [p, q, r];
    if (o[1] === r) n.negate();
    o.forEach((a) => {
      P.push(...a);
      N.push(...n);
    });
  };
  const at = (axis: number, u: number, v: number, w: number) => {
    const r = [0, 0, 0];
    r[axis] = u;
    r[(axis + 1) % 3] = v;
    r[(axis + 2) % 3] = w;
    return r;
  };
  for (let a = 0; a < 3; a++)
    for (const s of [-1, 1]) {
      const q = [
        [-b, -b],
        [b, -b],
        [b, b],
        [-b, b],
      ].map(([v, w]) => at(a, s * c, v, w));
      tri(q[0], q[1], q[2]);
      tri(q[0], q[2], q[3]);
    }
  for (let a = 0; a < 3; a++)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const e = (u: number, x: number, y: number) => {
          const r = [0, 0, 0];
          r[a] = u;
          r[(a + 1) % 3] = s * x;
          r[(a + 2) % 3] = t * y;
          return r;
        };
        const q = [e(-b, c, b), e(b, c, b), e(b, b, c), e(-b, b, c)];
        tri(q[0], q[1], q[2]);
        tri(q[0], q[2], q[3]);
      }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri([x * c, y * b, z * b], [x * b, y * c, z * b], [x * b, y * b, z * c]);
  const flat = new THREE.BufferGeometry();
  flat.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  flat.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  const merged = mergeVertices(flat),
    g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", merged.attributes.position);
  g.setAttribute("normal", merged.attributes.normal);
  g.setIndex(merged.index);
  g.instanceCount = quality.side ** 2;
  return g;
}

const tools = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2D;
vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 around(vec3 a, float t) { return vec4(a * sin(t * .5), cos(t * .5)); }
vec4 both(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; layout(location = 3) out vec4 o3;
`;

/** Pass 1: how the blocks of one form move. Each form is its own small program, so drivers compile it quickly. */
const motion = /* glsl */ `
uniform sampler2DArray uForms;
uniform float uSide, uTime, uSelect, uLaunch, uVoice, uTurn, uWas, uOn;
uniform vec2 uLook;
uniform int uForm;
uniform float uTickets[${seats}];
const int f = MOTION;
/** How far the streams are from each other at x. They part at the gateway and meet in Kafka. */
float apart(float x) { return x < 0. ? smoothstep(-5.2, -1.3, x) : 1. - smoothstep(1.3, 5.2, x); }
void form(ivec2 at, float seed, out vec3 p, out vec3 s, out vec4 q, out float tone, out float glow, out float dim) {
  vec4 a = texelFetch(uForms, ivec3(at, uForm * 3), 0), b = texelFetch(uForms, ivec3(at, uForm * 3 + 1), 0);
  q = texelFetch(uForms, ivec3(at, uForm * 3 + 2), 0);
  p = a.xyz; s = b.xyz; tone = b.w; glow = 1.0; dim = 1.0;
  float g = floor(a.w + .5);
  float on1 = abs(g - uSelect) < .5 ? uOn : abs(g - uWas) < .5 ? 1. - uOn : 0., some = mix(step(.5, uWas), step(.5, uSelect), uOn);
  if (g > ${dust}. - .5) { p.y += sin(uTime * .2 + seed * 40.) * .5; return; }
  if (f == ${m.sea}) { float w = sin(p.x * .42 + uTime * .7) * .42 + sin(p.z * .55 - uTime * .5 + p.x * .2) * .42 + sin((p.x + p.z) * 1.3 + uTime) * .1; p.y += w; tone = tone > 1.5 && tone < 2.5 ? 2. : tone; dim = .75 + w * .5; }
  else if (f == ${m.text}) { float w = sin(p.x * .9 - uTime * 1.3 + p.y * .7); p.z += w * .09; s.z *= 1. + .35 * w; }
  else if (f == ${m.city}) { if (g > .5) { float sp = (1.2 + seed * 2.6) * (g > 1.5 ? -1. : 1.); float x = mod(p.x + uTime * sp + 11., 22.) - 11.; vec3 m = vec3(x, p.y, p.z); if (seed > .5) { m = vec3(p.z, p.y, x); q = around(vec3(0, 1, 0), 1.5708); } p = m; glow = 1.6 * smoothstep(11., 7., abs(x)); s *= smoothstep(11., 9., abs(x)); } else { float scan = fract(uTime * .11) * 11. - 3.5; glow = 1. + 3. * exp(-pow((p.y - scan) * 4., 2.)); if (abs(p.y - scan) < .09) tone = 2.; } }
  else if (f == ${m.flow}) {
    if (g > .5 && g < 3.5) { float z = (g - 2.) * 3.4, x = mod(p.x + uTime * (1.4 + seed * 1.6) + 5.7, 11.4) - 5.7, open = apart(x); p = vec3(x, p.y + sin(open * 3.1416) * .55, p.z + z * open); s *= 1. - smoothstep(1.4, .7, abs(x)) * .7; glow = 1.2; }
    // a message that waits lights its part of Kafka, and a sold seat its floors
    else if (g > 29.5) { float t = uTickets[int(g) - 30], on = smoothstep(.94, 1., t) * (1. - smoothstep(1., 1.12, t)); p.x += on * .45; if (on > .5) { tone = 2.; glow = 1.3; } }
    else if (g > 19.5) { float t = uTickets[int(g) - 20], on = smoothstep(.44, .5, t); s.xz *= 1. + on * .12; if (on > .5) { tone = 2.; glow = .8 + 2.5 * exp(-pow((t - .55) * 9., 2.)); } }
    else if (g > 9.5) {
      float i = g - 10., t = uTickets[int(i)], out1 = smoothstep(0., .16, t), way = clamp((t - .16) / .84, 0., 1.), mail = clamp(t - 1., 0., 1.), x = mix(-6., 6.3, way), open = apart(x);
      vec3 rest = vec3(-4.7 + i * .46, 2.15 + i * .1 + sin(uTime * 1.1 + i * .7) * .07, 1.3 - i * .5);
      vec3 to = mix(rest, vec3(x, sin(open * 3.1416) * .55, 3.4 * open), out1);
      to = mix(to, vec3(6.6, 5.4, 7.), mail * mail) + vec3(0, sin(mail * 3.1416) * 1.3, 0);
      float size = smoothstep(-1., 0., t) * mix(1., .8, out1) * (1. - .75 * smoothstep(1.5, .8, abs(x)) * out1) * (1. - smoothstep(.95, 1., t)) + smoothstep(0., .2, mail) * (1. - smoothstep(.82, 1., mail)) * 1.15;
      // the ticket has a stub, the email a flap
      tone = mail > 0. ? (abs(p.y - .42 + (.85 - abs(p.x)) * .62) < .07 ? 2. : 1.) : abs(p.x - .36) < .06 ? 0. : p.x > .36 ? 2. : 1.;
      vec4 r = both(around(vec3(0, 1, 0), .62 + (1. - out1) * .1 + sin(mail * 3.1416) * .5), around(vec3(0, 0, 1), (1. - out1) * (.1 - i * .03) + out1 * (1. - step(1., t)) * way * 6.2832));
      p = to + turn(r, p * size); s *= size; q = r; glow = 1.1;
    }
  }
  else if (f == ${m.library}) { if (g > .5) { float on = 1. - smoothstep(.0, .5, abs(g - uSelect)); p.z += on * (1.1 + sin(p.x * 1.4 + uTime * 2.) * .08); s.y *= 1. + on * .6; if (on > .5) { tone = 2.; glow = .9; } } dim = uSelect > .5 && g < .5 ? .5 : 1.; }
  else if (f == ${m.eye}) {
    if (g < 1.5) { float r = length(p.xy); if (r < 2.5 && p.z > -.4) { float open = 1. + uVoice * .24 + sin(uTime * .8) * .03; float nr = mix(r * open, 2.42, smoothstep(.85, 2.42, r)); nr = mix(r, .85 * open + (r - .85) * (2.42 - .85 * open) / 1.57, 1.); p.xy *= nr / r; }
      vec3 c = vec3(0, 0, -2.6); vec4 look = both(around(vec3(0, 1, 0), uLook.x * .5), around(vec3(1, 0, 0), -uLook.y * .42)); p = turn(look, p - c) + c; q = both(look, q); }
    else { float a2 = atan(p.y, p.x), v = abs(sin(a2 * 9. + uTime * 2.2) * sin(a2 * 4. - uTime * 1.3) * sin(a2 * 23. + uTime * 5.)); v = .06 + v * (.7 + uVoice * 2.2); s.x = .12 + v; p.xy *= 1. + v * .5 / 4.35; glow = .7 + v; }
  }
  else if (f == ${m.reactor}) {
    if (g > 5.5) { vec4 r = around(vec3(0, 1, 0), uTime * .5); p = turn(r, p) * (1. + sin(uTime * 2.) * .03); q = both(r, q); glow = 1.4; }
    else { float on = 1. - smoothstep(0., .5, abs(g - uSelect)); vec4 r = both(around(normalize(vec3(sin(g * 2.1), 0., cos(g * 2.1))), sin(uTime * .23 + g * 1.7) * .55 * (1. - on)), around(vec3(0, 1, 0), uTime * (.9 - g * .13) * (mod(g, 2.) < .5 ? -1. : 1.))); p *= 1. + on * .05; p = turn(r, p); p.y += on * .0; q = both(r, q); s.y *= 1. + on * 1.5; if (on > .5 && hash(seed * 91.) > .72) tone = 2.; glow = 1. + on; dim = uSelect > .5 ? mix(.38, 1.25, on) : 1.; }
  }
  else if (f == ${m.helix}) { vec4 r = around(vec3(0, 1, 0), uTime * .22); p = turn(r, p); q = both(r, q); }
  else if (f == ${m.portal}) { if (g < 1.5) { float z = mod(p.z + uTime * (3. + seed * 5.) * (1. + uLaunch * 5.) + 24., 29.) - 24.; vec4 r = around(vec3(0, 0, 1), z * .22); p = turn(r, vec3(p.xy * (1. + smoothstep(0., 5., z) * .5), z)); s.z *= 1. + uLaunch * 5.; s *= smoothstep(5., 3., z); glow = 1.3; } else { vec4 r = around(vec3(0, 0, 1), uTime * (g > 2.5 ? -.35 : .28)); p = turn(r, p); q = both(r, q); } }
  else if (f == ${m.loose}) { if (g > .5) { p.y += sin(uTime * .5 + seed * 6.28) * .3; vec4 r = around(normalize(vec3(seed - .5, .6, hash(seed * 9.) - .5)), uTime * (seed - .5) * .8); q = both(r, q); p = turn(around(vec3(0, 1, 0), uTime * .04), p); } }
  else if (f == ${m.ring}) { vec4 r = around(vec3(0, 1, 0), uTurn); p = turn(r, p); q = both(r, q); if (g > .5) { p += turn(q, vec3(0, 0, 1)) * on1 * .9; p.y *= 1. + on1 * .12; if (tone > 2.5 && tone < 3.5 && on1 > .5) tone = 2.; dim = mix(1., mix(.42, 1.1, on1), some); } }
  else if (f == ${m.wall}) { if (g > .5) { p.z += on1 * 1.5 + sin(uTime * .5 + g * 1.9) * .05; if (tone > 2.5 && tone < 3.5 && on1 > .5) tone = 2.; dim = mix(1., mix(.4, 1.15, on1), some); } }
  else if (f == ${m.board}) { if (g > .5) { float c = fract(uTime * .09 + g * .333), go = smoothstep(.35, .55, c); p.x += go * 1.95; p.z += sin(go * 3.1416) * 1.1; p.y += sin(go * 3.1416) * .25; float there = smoothstep(0., .08, c) * smoothstep(1., .92, c); s *= there; glow = 1.2; } }
  else if (f == ${m.face}) { p.y += sin(uTime * .9) * .1; if (g > .5 && g < 1.5) { float shut = smoothstep(.985, .997, sin(uTime * .9)); p.y = mix(p.y, .1, shut * .92); s.y *= 1. - shut * .85; p.xy += uLook * vec2(.42, .3); } else if (g > 1.5) glow = 1.2 + sin(uTime * 3. + p.x * 3.) * .5; }
  else if (f == ${m.bubbles}) { if (g > 1.5) { float d = floor((p.x - .6) / .88); float up = max(0., sin(uTime * 3.2 - d * .9)); p.y += up * .16; glow = .8 + up; } else if (g > .5) { float t = p.x * 1.5, v = abs(sin(t * 1.3 + uTime * 2.4) * sin(t * .55 - uTime * 1.2) + .35 * sin(t * 3.7 + uTime * 4.)) * (1. - pow(abs(p.x) / 4.9, 2.)); s.y = .07 + v * (1.35 + uVoice) * (1. - abs(p.z - .1) * 1.3); glow = .7 + v; } else p.y += sin(uTime * .8 + p.z * 1.7) * .07; }
  else if (f == ${m.glass}) { if (g > .5) { float y = mod(p.y + 2.35 + uTime * (.18 + seed * .5), 4.5); p.y = y - 2.35; p.x += sin(uTime * 1.3 + seed * 30.) * .06; p.xz *= .92 + y * .05; s *= smoothstep(0., .4, y) * smoothstep(4.5, 4., y); glow = .8 + seed; } }
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); float seed = hash(float(at.y * int(uSide) + at.x) * .137 + 1.);
  vec3 p, s; vec4 q; float tone, glow, dim;
  form(at, seed, p, s, q, tone, glow, dim);
  o0 = vec4(p, 1.); o1 = vec4(s, 1.); o2 = q; o3 = vec4(tone, glow, dim, seed);
}
`;

/** Pass 2: travel between two forms, then the pointer and click forces. */
const travel = /* glsl */ `
uniform sampler2D a0, a1, a2, a3, b0, b1, b2, b3;
uniform float uTime, uMix, uShockAge, uPush, uShake, uBuild, uFollow, uUnwind, uTwist;
uniform vec3 uRayO, uRayD, uShock, uGuide;
/** The helix without its twist is a ladder. t says how much of the twist is gone. */
void untwist(inout vec3 p, inout vec4 q, float t) {
  if (length(p.xz) > 3.) return;
  vec4 r = around(vec3(0, 1, 0), (26.389 * (7. - p.y) / 14. - uTwist) * t); p = turn(r, p); q = both(r, q);
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  vec3 pa = texelFetch(a0, at, 0).xyz, pb = texelFetch(b0, at, 0).xyz, sa = texelFetch(a1, at, 0).xyz, sb = texelFetch(b1, at, 0).xyz;
  vec4 qa = texelFetch(a2, at, 0), qb = texelFetch(b2, at, 0), ia = texelFetch(a3, at, 0), ib = texelFetch(b3, at, 0);
  float seed = ia.w, ta = ia.x, tb = ib.x, ga = ia.y, gb = ib.y, da = ia.z, db = ib.z, tone, glow, dim;
  // between two forms every block leaves when it likes, but something is built from the ground up
  float rise = clamp((pb.y + 3.) / 6.4, 0., 1.) * .86 + seed * .14;
  float wait = mix(seed * .42, rise * .8, uBuild), m = clamp((uMix - wait) / mix(.58, .2, uBuild), 0., 1.);
  if (uUnwind > .5) { untwist(pa, qa, smoothstep(0., .55, uMix)); m = clamp((uMix - .32 - seed * .2) / .48, 0., 1.); }
  else if (uUnwind < -.5) { untwist(pb, qb, 1. - smoothstep(.45, 1., uMix)); m = clamp((uMix - seed * .2) / .48, 0., 1.); }
  m = m * m * (3. - 2. * m);
  float fly = sin(m * 3.14159) * (1. - uBuild * .45) * (1. - abs(uUnwind) * .65);
  vec3 p = mix(pa, pb, m);
  float t = uTime * .5 + seed * 6.283;
  p += fly * vec3(sin(p.y * .8 + t), cos(p.x * .7 + t * 1.2) + .4, sin(p.x * .6 - t)) * (1.1 + seed * 1.6);
  vec4 swirl = around(vec3(0, 1, 0), fly * (.9 + seed * .7)); p = turn(swirl, p);
  p = mix(p, uGuide + (vec3(hash(seed * 3.), hash(seed * 5.), hash(seed * 11.)) - .5) * vec3(3.4, 2.6, 3.), fly * uFollow);
  vec3 s = mix(mix(sa, sb, m), vec3(.075), fly * .72);
  vec4 q = normalize(mix(qa, dot(qa, qb) < 0. ? -qb : qb, m) + vec4(0, 0, 0, 1e-5));
  q = both(around(normalize(vec3(seed - .5, hash(seed * 7.) - .5, hash(seed * 13.) - .5) + 1e-4), fly * 7.), q);
  tone = m < .5 ? ta : tb; glow = mix(ga, gb, m) + fly * .5; dim = mix(da, db, m);
  // the pointer pushes a hole through the matter
  vec3 rel = p - uRayO; vec3 off = rel - uRayD * dot(rel, uRayD); float d = length(off) + 1e-3;
  float hit = exp(-d * d / (.55 + uPush * .5)) * uPush;
  p += off / d * hit * (.55 + seed * .5) - uRayD * hit * (.3 + seed * .9);
  q = both(around(normalize(vec3(off.y, -off.x, seed - .5) + 1e-4), hit * (1. + seed * 3.)), q);
  glow += hit * 1.4; if (hit > .34 && seed > .88) tone = 2.;
  // a click sends a wave through it
  vec3 so = p - uShock; float sd = length(so) + 1e-3, wave = exp(-pow((sd - uShockAge * 11.) * .85, 2.)) * exp(-uShockAge * 1.5);
  p.x += uShake;
  p += so / sd * wave * (1.2 + seed * 1.4); q = both(around(normalize(so + vec3(.01, seed, .02)), wave * 4.), q); glow += wave * 2.; if (wave > .3 && seed > .8) tone = 2.;
  o0 = vec4(p, 1.); o1 = vec4(s, 1.); o2 = q; o3 = vec4(tone, glow, dim, seed);
}
`;

/** Drawing: each corner only reads where its block ended up. */
const head = /* glsl */ `
uniform highp sampler2D t0, t1, t2, t3;
uniform float uSide, uMirror;
varying float vTone, vGlow, vSeed, vDim;
varying vec3 vWorld;
#ifdef CUT
varying vec3 vAt; flat varying vec3 vSize; flat varying vec4 vTurn;
#endif
vec3 turnBy(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void matter(inout vec3 pos, inout vec3 nor) {
  int w = int(uSide); ivec2 at = ivec2(gl_InstanceID % w, gl_InstanceID / w);
  vec3 s = texelFetch(t1, at, 0).xyz; vec4 q = texelFetch(t2, at, 0), i = texelFetch(t3, at, 0);
  vTone = i.x; vGlow = i.y; vDim = i.z; vSeed = i.w;
  vec3 at0 = pos;
  pos = turnBy(q, pos * s) + texelFetch(t0, at, 0).xyz; nor = turnBy(q, normalize(nor / max(s, vec3(.01))));
  if (uMirror > .5) { pos.y = -6.2 - pos.y; nor.y = -nor.y; }
  vWorld = pos;
  #ifdef CUT
  vAt = at0; vSize = s; vTurn = q;
  #endif
}
`;

const patch = (uniforms: Uniforms, lit: boolean) => (shader: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n" + head);
  if (lit) {
    shader.vertexShader = shader.vertexShader
      .replace("#include <beginnormal_vertex>", "vec3 mp = position, objectNormal = normal; matter(mp, objectNormal);")
      .replace("#include <begin_vertex>", "vec3 transformed = mp;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vTone, vGlow, vSeed, vDim; varying vec3 vWorld; uniform float uMirror;\n#ifdef CUT\nvarying vec3 vAt; flat varying vec3 vSize; flat varying vec4 vTurn;\n#endif")
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
        #ifdef CUT
        // Near an edge or a corner the light sees the cut between the faces that meet there.
        vec3 cut = normalize(step(vec3(.41), abs(vAt)) * sign(vAt) / max(vSize, vec3(.01)));
        normal = normalize(mat3(viewMatrix) * (cut + 2. * cross(vTurn.xyz, cross(vTurn.xyz, cut) + vTurn.w * cut)));
        #endif`,
      )
      .replace(
        "#include <color_fragment>",
        `
        float graphite = step(vTone, .5), ceramic = step(.5, vTone) * step(vTone, 1.5), volt = step(1.5, vTone) * step(vTone, 2.5), metal = step(2.5, vTone) * step(vTone, 3.5), white = step(3.5, vTone);
        diffuseColor.rgb = (graphite * vec3(.034, .034, .039) + ceramic * vec3(.8, .8, .77) + volt * vec3(.2, .26, .02) + metal * vec3(.42, .43, .45) + white * vec3(.6)) * (.72 + vSeed * .5) * vDim;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = graphite * (.24 + vSeed * .2) + ceramic * .36 + volt * .4 + white * .5 + metal * (.2 + vSeed * .16);",
      )
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = graphite * .75 + metal * 1.;")
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance += (volt * vec3(.66, 1., .045) * (.95 + .5 * vGlow) + white * vec3(1., .93, .82) * (.8 + .5 * vGlow)) * min(vDim, 1.2);",
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
        if (uMirror > .5) { float depth = clamp((-3.1 - vWorld.y) / 4.2, 0., 1.); if (vWorld.y > -3.1) discard; gl_FragColor.rgb = mix(gl_FragColor.rgb * .3, vec3(.0334, .0334, .0352), smoothstep(0., 1., depth)); }`,
      );
  } else
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed = position, mn = normal; matter(transformed, mn);",
    );
};

/** Everything the simulation keeps on the graphics card. */
function createKit(gl: THREE.WebGLRenderer) {
  const side = quality.side,
    size = side * side * 4 * 3,
    data = new Uint16Array(size * names.length);
  const tex = new THREE.DataArrayTexture(data, side, side, names.length * 3);
  tex.type = THREE.HalfFloatType;
  tex.format = THREE.RGBAFormat;
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  gl.initTexture(tex); // all of it now, because put() sends only the layers that it changes
  const float = gl.extensions.has("EXT_color_buffer_float") ? THREE.FloatType : THREE.HalfFloatType;
  const slate = () =>
    new THREE.WebGLRenderTarget(side, side, {
      count: 4,
      type: float,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
    });
  let out = slate(),
    /** Where the blocks were when a flight began. */
    left = slate();
  const A = slate(),
    B = slate(),
    /** Where the page wants them while they fly. */
    goal = slate(),
    v = <T,>(value: T) => ({ value });
  const u = {
    uForms: v(tex),
    uSide: v(side),
    uTime: v(0),
    uSelect: v(0),
    uTickets: v(new Float32Array(seats)),
    uLaunch: v(0),
    uVoice: v(0),
    uLook: v(new THREE.Vector2()),
    uMix: v(0),
    uShockAge: v(99),
    uShock: v(new THREE.Vector3()),
    uPush: v(0),
    uShake: v(0),
    uTurn: v(0),
    uWas: v(0),
    uOn: v(1),
    uBuild: v(0),
    uForm: v(0),
    uRayO: v(new THREE.Vector3()),
    uRayD: v(new THREE.Vector3(0, 0, -1)),
    uFollow: v(0),
    uUnwind: v(0),
    uTwist: v(0),
    uGuide: v(new THREE.Vector3()),
  };
  const pass = (fragmentShader: string, uniforms: Uniforms, defines = {}) =>
    new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: "in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: tools + fragmentShader,
      uniforms,
      defines,
      depthTest: false,
      depthWrite: false,
    });
  const movers = motions.map((_, i) => pass(motion, u, { MOTION: i })),
    moverOf = names.map((name) => movers[movesLike(name)]);
  const between = (a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget) =>
    Object.fromEntries(
      [0, 1, 2, 3].flatMap((i) => [
        ["a" + i, v(a.textures[i])],
        ["b" + i, v(b.textures[i])],
      ]),
    );
  const mover = pass(travel, { ...u, ...between(A, B) }),
    // The same program without the forces, because the goal has them already.
    hop = { uMix: v(0), uFollow: v(0), uUnwind: v(0), uTwist: v(0) },
    hopper = pass(travel, { ...u, ...hop, ...between(left, goal), uBuild: v(0), uPush: v(0), uShake: v(0), uShockAge: v(99) });
  let flight = S.hop,
    turns = 0;
  const full = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)),
    quad = new THREE.Mesh(full, mover),
    flat = new THREE.Camera();
  quad.frustumCulled = false;
  const places: Uniforms = { uSide: u.uSide, ...Object.fromEntries([0, 1, 2, 3].map((i) => ["t" + i, v(out.textures[i])])) };
  const keep = () => {
    [out, left] = [left, out];
    for (const i of [0, 1, 2, 3]) {
      places["t" + i].value = out.textures[i];
      hopper.uniforms["a" + i].value = left.textures[i];
    }
  };
  const make = (flag: number) => {
    const m = new THREE.MeshStandardMaterial({ side: quality.small ? THREE.FrontSide : THREE.DoubleSide });
    if (quality.small) m.defines = { ...m.defines, CUT: "" };
    m.onBeforeCompile = patch({ ...places, uMirror: { value: flag } }, true);
    m.customProgramCacheKey = () => "matter";
    return m;
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = patch({ ...places, uMirror: { value: 0 } }, false);
  const geometry = blockGeometry(),
    solid = make(0),
    glassy = make(1);
  const ray = new THREE.Raycaster();

  const draw = (m: THREE.RawShaderMaterial, target: THREE.WebGLRenderTarget) => {
    quad.material = m;
    gl.setRenderTarget(target);
    gl.render(quad, flat);
  };

  /** Compiles a small program in the background, once. */
  const compiled = new Map<THREE.Material, Promise<void>>();
  const compile = (material: THREE.Material, shape = full, scene?: THREE.Scene) => {
    if (!compiled.has(material)) compiled.set(material, warm(gl, new THREE.Scene().add(new THREE.Mesh(shape, material)), flat, scene));
    return compiled.get(material);
  };

  return {
    /** What every form needs to travel and to throw a shadow from the lights of the scene. */
    async compileTravel(scene: THREE.Scene) {
      const { fog } = scene;
      scene.fog = null; // three.js draws shadows without it, and that is another program
      const shadow = quality.shadows && compile(depth, geometry, scene);
      scene.fog = fog;
      await compile(mover);
      // Drivers finish this program when it draws for the first time. Reading a pixel says when, and holds up nothing.
      const was = gl.getRenderTarget();
      draw(mover, out);
      gl.setRenderTarget(was);
      const pixel = float === THREE.FloatType ? new Float32Array(4) : new Uint16Array(4);
      await gl.readRenderTargetPixelsAsync(out, 0, 0, 1, 1, pixel).catch(() => {}); // a device that cannot read it only starts a little later
      await shadow;
    },
    compileMotion: (name: FormName) => compile(moverOf[formIndex[name]]),
    geometry,
    solid,
    glassy,
    depth,
    /** Moves every block by one frame. */
    frame(camera: THREE.Camera) {
      u.uTime.value = S.time;
      u.uMix.value = S.mix;
      S.tickets.forEach(({ t }, i) => (u.uTickets.value[i] = t));
      u.uLaunch.value = S.launch;
      u.uVoice.value = S.kick;
      u.uTurn.value = S.turn;
      u.uWas.value = S.was;
      u.uOn.value = S.on;
      u.uBuild.value = S.building ? 1 : 0;
      u.uShake.value = Math.sin((1 - S.shake) * 30) * S.shake * 0.35;
      ray.setFromCamera(new THREE.Vector2(S.pointer.x, S.pointer.y), camera);
      u.uRayO.value.copy(ray.ray.origin);
      u.uRayD.value.copy(ray.ray.direction);
      u.uPush.value += ((S.pointer.active ? 0.75 + S.pointer.down * 1.1 : 0) - u.uPush.value) * 0.12;
      u.uShockAge.value = S.clock - S.shock.at;
      u.uShock.value.set(S.shock.x, S.shock.y, S.shock.z);
      u.uLook.value.set(S.look.x, S.look.y);

      const was = gl.getRenderTarget(),
        auto = gl.shadowMap.autoUpdate,
        flies = S.hop.t < 1;
      gl.shadowMap.autoUpdate = false;
      if (S.hop !== flight) {
        flight = S.hop;
        if (flies) keep();
        turns = Math.round((26.389 / 2 - S.time * 0.22) / Math.PI) * Math.PI;
        hop.uTwist.value = S.time * 0.22 + turns;
      }
      if (flies) {
        hop.uMix.value = S.hop.t;
        hop.uFollow.value = S.hop.lead ? 0.62 : 0;
        u.uGuide.value.copy(S.guide as THREE.Vector3);
        if (S.hop.unwind < 0) hop.uTwist.value = S.time * 0.22 + turns;
        // The page may only find its old scroll position after a few frames.
        if (S.hop.t < 0.1) hop.uUnwind.value = S.hop.unwind < 0 && (S.mix > 0.5 ? S.to : S.from) !== formIndex.helix ? 0 : S.hop.unwind;
      }
      for (const [m, target, form] of [
        [moverOf[S.from], A, S.from],
        [moverOf[S.to], B, S.to],
        [mover, flies ? goal : out],
      ] as const) {
        u.uSelect.value = S.picks[form ?? -1] ?? 0;
        u.uForm.value = form ?? 0;
        m.uniformsNeedUpdate = true;
        draw(m, target);
      }
      if (flies) draw(hopper, out);
      gl.setRenderTarget(was);
      gl.shadowMap.autoUpdate = auto;
    },
    /** Sends the blocks of one form to the graphics card. */
    put(name: FormName, part: Uint16Array) {
      const i = formIndex[name];
      data.set(part, i * size);
      for (let l = 0; l < 3; l++) tex.addLayerUpdate(i * 3 + l);
      tex.needsUpdate = true;
      S.made.add(i);
      return i;
    },
    dispose: () => [tex, A, B, out, left, goal, ...movers, mover, hopper, full, geometry, solid, glassy, depth].forEach((o) => o.dispose()),
  };
}
type Kit = ReturnType<typeof createKit>;

/** The form of the section that the visitor is at, and the sea that it rises from. */
function firstForms() {
  const { form, from, built } = scenes[Math.max(0, S.tops.findLastIndex(([top]) => scrollY + 1 >= top))] ?? { form: formIndex.sea };
  const needed = [formIndex.sea, form, from ?? (built === undefined ? form : formIndex.loose)];
  return drawn.filter((name) => needed.includes(formIndex[name]));
}

/** Has the forms built and sent to the graphics card: what the first screen shows at once, and the rest while the browser is idle. */
function supply(kit: Kit) {
  const forge = openForge(quality.side),
    turns = { text: 0, ring: 0, wall: 0 };
  let off = false,
    slot: "A" | "B" = "A";
  const write = async (form: keyof typeof turns, items: string[]) => {
    const mine = ++turns[form],
      [part] = await Promise.all([forge.order({ form, items }), kit.compileMotion(form === "wall" ? form : `${form}A`)]);
    if (off || mine !== turns[form]) return;
    if (form === "wall") return kit.put(form, part);
    slot = slot === "A" ? "B" : "A";
    return kit.put(`${form}${slot}`, part);
  };
  S.retext = (text) => write("text", [text]);
  S.ring = (projects) => write("ring", projects);
  S.wall = (plates) => write("wall", plates);
  const make = async (form: (typeof drawn)[number]) => {
    if (S.made.has(formIndex[form])) return;
    const [part] = await Promise.all([forge.order({ form }), kit.compileMotion(form)]);
    if (!off) kit.put(form, part);
  };
  const first = async () => {
    await forge.fonts();
    if (off) return;
    loaded("font");
    await Promise.all([...firstForms().map(make), dress()]);
    if (!off) loaded("forms");
  };
  const rest = async () => {
    for (const form of drawn) {
      await new Promise<void>((idle) => whenIdle(idle, 200));
      if (off) return;
      await make(form);
    }
  };
  return {
    first: first(),
    rest,
    close() {
      off = true;
      S.retext = S.ring = S.wall = undefined;
      S.made.clear();
      forge.close();
    },
  };
}

type SwarmProps = { level: number; settled: boolean; onLit: () => void; onBuilt: () => void; onFail: () => void };

export function Swarm({ level, settled, onLit, onBuilt, onFail }: SwarmProps) {
  const advance = useThree((s) => s.advance),
    gl = useThree((s) => s.gl),
    scene = useThree((s) => s.scene);
  const [{ kit, supplies } = {}, setKit] = useState<{ kit: Kit; supplies: ReturnType<typeof supply> }>(),
    [built, setBuilt] = useState(false);
  const body = useRef<THREE.Mesh>(null);

  useEffect(() => {
    let own: { kit: Kit; supplies: ReturnType<typeof supply> } | undefined;
    const t = setTimeout(() => {
      try {
        const kit = createKit(gl);
        own = { kit, supplies: supply(kit) };
        setKit(own);
      } catch {
        onFail();
      }
    });
    return () => {
      clearTimeout(t);
      own?.supplies.close();
      own?.kit.dispose();
    };
  }, [gl, onFail]);

  useLayoutEffect(() => {
    if (body.current && kit) body.current.customDepthMaterial = kit.depth;
  }, [kit]);

  useEffect(() => {
    if (!kit || !supplies) return;
    let off = false,
      darken = () => {};
    const start = async () => {
      // The small programs compile while the light is baked. The material of the blocks needs that light.
      const travel = kit.compileTravel(scene),
        dark = await bakeStudio(gl, scene, travel);
      if (off) return dark();
      darken = dark;
      onLit();
      await Promise.all([rehearse(gl, () => advance(performance.now() / 1000)), supplies.first]);
      if (off) return;
      loaded("shaders");
      setBuilt(true);
      onBuilt();
    };
    start().catch(onFail);
    return () => {
      off = true;
      darken();
    };
  }, [gl, scene, advance, kit, supplies, onLit, onBuilt, onFail]);

  // Not earlier, or the tuner would measure this work instead of the drawing.
  useEffect(() => {
    if (settled) supplies?.rest().catch(onFail);
  }, [settled, supplies, onFail]);

  useFrame(({ camera }) => {
    if (built) kit?.frame(camera);
  }, -1);

  if (!kit) return null;
  return (
    <>
      <mesh
        ref={body}
        geometry={kit.geometry}
        material={kit.solid}
        frustumCulled={false}
        visible={built}
        castShadow={quality.shadows}
        receiveShadow={quality.shadows}
      />
      {quality.floor && level < 2 && <mesh visible={built} geometry={kit.geometry} material={kit.glassy} frustumCulled={false} />}
    </>
  );
}
