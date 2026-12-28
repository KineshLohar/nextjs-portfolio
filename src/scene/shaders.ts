import { Vector3 } from "three";

type Panel = { at: [number, number, number]; width: number; height: number; strength: number; volt?: boolean };

/** The studio: glowing panels around the origin, on near-black. Each faces the centre. */
const panels: Panel[] = [
  { at: [-5, 6.5, 6], width: 5, height: 3, strength: 18 },
  { at: [7, 4.5, -1.5], width: 1.6, height: 6, strength: 43 },
  { at: [-4, 4, -5], width: 7, height: 1.4, strength: 36 },
  { at: [1.5, -0.5, 8], width: 7, height: 1.2, strength: 15 },
  { at: [6, -1, -5], width: 0.6, height: 5, strength: 27, volt: true },
];

const vec3 = (v: Vector3) => `vec3(${v.toArray().map((n) => n.toFixed(5)).join(", ")})`;

/** Calls a shader function once per panel, with its centre, its two half sides, its direction and its light. */
const eachPanel = (call: string) =>
  panels
    .map(({ at, width, height, strength, volt }) => {
      const centre = new Vector3(...at);
      const front = centre.clone().negate().normalize();
      const right = new Vector3(0, 1, 0).cross(front).normalize();
      const up = front.clone().cross(right);
      const light = volt ? new Vector3(0.658, 1, 0.05) : new Vector3(1, 1, 1);
      return `sum += ${call}(${[centre, right, up, front].map(vec3).join(", ")}, vec2(${(width / 2).toFixed(3)}, ${(height / 2).toFixed(3)}), ${vec3(light.multiplyScalar(strength))}${volt ? " * rim" : ""}, from - lightsMoved, along, normal, soft);`;
    })
    .join("\n    ");

/**
 * Follows a reflection through the room, in the Core's own space (its layers are flat, so this is five plane tests).
 * Up is +Y. The numbers are the sizes in design/3d/build.py.
 */
const room = /* glsl */ `
  uniform mat4 coreInverse;
  uniform float layerY[5];
  uniform float layerGlow[5];
  uniform vec2 layerShift[5];
  uniform float coreSeen;
  uniform float studioLevel;
  uniform vec3 lightsMoved;
  uniform float rim;

  const vec3 VOLT_LIGHT = vec3(0.658, 1.0, 0.05);

  float inPlate(vec2 at, float size, float soft) {
    vec2 q = abs(at) - (size - 0.68);
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.68;
    return 1.0 - smoothstep(-soft, soft, edge);
  }

  /** The volt light on a layer, seen from above or below. */
  vec3 layerLight(int layer, vec2 at, bool fromAbove, float soft) {
    if (layer == 3) {
      // Five glowing strips between the fins.
      float strip = abs(fract(at.x / 0.63 + 0.5) - 0.5) * 0.63;
      float wide = 0.02 + soft;
      return VOLT_LIGHT * layerGlow[3] * (0.055 / wide) * (1.0 - smoothstep(wide * 0.5, wide * 1.6, strip)) * step(abs(at.x), 1.4) * step(abs(at.y), 1.28);
    }
    if (layer == 2 && fromAbove) {
      vec2 q = abs(at) - 0.5;
      float edge = abs(max(q.x, q.y));
      return VOLT_LIGHT * layerGlow[2] * 1.2 * (1.0 - smoothstep(0.0, 0.06 + soft, edge)) + VOLT_LIGHT * layerGlow[2] * 0.03;
    }
    if (layer == 1 && fromAbove) return VOLT_LIGHT * layerGlow[1] * 0.35 * inPlate(at, 1.25, 0.2);
    return vec3(0.0);
  }

  /** What the ray sees of the Core: its light, and in w how much of the studio it hides. */
  vec4 traceCore(vec3 from, vec3 along, float roughness) {
    vec4 seen = vec4(0.0);
    if (coreSeen < 0.01) return seen;
    vec3 p = (coreInverse * vec4(from, 1.0)).xyz;
    vec3 r = normalize(mat3(coreInverse) * along);
    bool up = r.y > 0.0;
    float slope = max(abs(r.y), 0.0005);
    for (int n = 0; n < 5; n++) {
      int i = up ? n : 4 - n;
      float face = layerY[i] + (up ? (i == 0 ? -0.2 : -0.09) : (i == 0 ? 0.38 : 0.09));
      float t = (up ? face - p.y : p.y - face) / slope;
      if (t < 0.03) continue;
      vec2 at = p.xz + r.xz * t - layerShift[i];
      float soft = 0.015 + t * roughness * 0.55;
      float cover = inPlate(at, i == 0 || i == 4 ? 1.65 : 1.55, soft);
      seen.rgb += (1.0 - seen.w) * cover * (layerLight(i, at, !up, soft * 0.6) + vec3(0.0025));
      seen.w += (1.0 - seen.w) * cover;
    }
    return seen * coreSeen;
  }

  /** The share of a blurred reflection that lies left of x: a GGX lobe has a small bright core and long tails. */
  vec2 lobe(vec2 x) { return 0.5 + 0.5 * x / sqrt(1.0 + x * x); }

  /** How much of a blurred reflection falls on a panel. */
  vec3 panelMirror(vec3 centre, vec3 right, vec3 up, vec3 front, vec2 size, vec3 light, vec3 from, vec3 along, vec3 normal, float soft) {
    float towards = -dot(along, front);
    float t = dot(from - centre, front) / max(towards, 0.02);
    if (t <= 0.0) return vec3(0.0);
    vec3 at = from + along * t - centre;
    vec2 p = vec2(dot(at, right), dot(at, up));
    // Brushed metal spreads light further upwards than sideways.
    vec2 blur = vec2(0.004) + t * soft * vec2(1.0, 1.4);
    vec2 cover = lobe((p + size) / blur) - lobe((p - size) / blur);
    // The part of the panel below the surface gives it no light.
    float rise = abs(dot(right, normal)) * size.x + abs(dot(up, normal)) * size.y;
    float above = smoothstep(-rise, rise, dot(centre - from, normal));
    return light * cover.x * cover.y * above * smoothstep(0.0, 0.25, towards);
  }

  /** Soft light from a panel on a matt surface. */
  vec3 panelGlow(vec3 centre, vec3 right, vec3 up, vec3 front, vec2 size, vec3 light, vec3 from, vec3 along, vec3 normal, float soft) {
    vec3 way = centre - from;
    float far2 = dot(way, way);
    way /= sqrt(far2);
    float lit = clamp(dot(way, normal) * 0.9 + 0.1, 0.0, 1.0) * max(-dot(way, front), 0.0);
    return light * lit * size.x * size.y * 4.0 / far2;
  }

  vec3 studioMirror(vec3 from, vec3 along, vec3 normal, float roughness) {
    // The width of the GGX lobe around the mirrored ray.
    float soft = roughness * roughness * 2.0;
    vec3 sum = vec3(0.02);
    ${eachPanel("panelMirror")}
    return sum * studioLevel;
  }

  /** How deep a place lies between the layers of the Core, from 0 to 1. The normal is in world space. */
  float between(vec3 p, vec3 normal) {
    float up = normalize(mat3(coreInverse) * normal).y;
    return coreSeen * inPlate(p.xz, 1.56, 0.16) * step(p.y, layerY[4] - 0.05) * step(layerY[0] + 0.2, p.y) * abs(up);
  }

  vec3 studioGlow(vec3 from, vec3 normal) {
    vec3 along = normal;
    float soft = 0.0;
    vec3 sum = vec3(0.04);
    ${eachPanel("panelGlow")}
    sum *= studioLevel;
    if (coreSeen < 0.01) return sum;
    // Between the layers of the Core it is dark, and the board and the tray lie in their own volt light.
    vec3 p = (coreInverse * vec4(from, 1.0)).xyz;
    float up = normalize(mat3(coreInverse) * normal).y;
    sum *= 1.0 - 0.85 * between(p, normal);
    float board = layerGlow[2] * inPlate(p.xz - layerShift[2], 1.58, 0.06) * smoothstep(0.35, 0.05, abs(p.y - layerY[2] - 0.05)) * (0.4 + 0.6 * exp(-max(length(p.xz - layerShift[2]) - 0.6, 0.0) * 1.2));
    float tray = layerGlow[1] * smoothstep(0.3, 0.05, abs(p.y - layerY[1] - 0.05)) * inPlate(p.xz - layerShift[1], 1.35, 0.25);
    return sum + VOLT_LIGHT * max(up, 0.0) * coreSeen * (board * 150.0 + tray * 13.0);
  }
`;

/** Put into three's physical material, in place of its look-ups in an environment map. */
export const studioLight = /* glsl */ `
  ${room}
  vec3 studioReflection(vec3 from, vec3 view, vec3 normal, float roughness) {
    vec3 along = reflect(-view, normal);
    along = normalize(mix(along, normal, pow4(roughness)));
    along = transformDirectionByInverseViewMatrix(along, viewMatrix);
    vec4 core = traceCore(from, along, roughness);
    vec3 facing = transformDirectionByInverseViewMatrix(normal, viewMatrix);
    // The layers also hide what lies beside the ray.
    float open = (1.0 - core.w) * (1.0 - 0.8 * between((coreInverse * vec4(from, 1.0)).xyz, facing) * min(1.0, roughness * 4.0));
    return studioMirror(from, along, facing, roughness) * open + core.rgb;
  }
`;

export const studioLightUse = /* glsl */ `
  vec3 studioFrom = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
  irradiance += studioGlow(studioFrom, transformDirectionByInverseViewMatrix(geometryNormal, viewMatrix));
  radiance += studioReflection(studioFrom, geometryViewDir, geometryNormal, material.roughness);
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += studioReflection(studioFrom, geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness);
  #endif
`;

export const glassVertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormalWorld;
  void main() {
    mat4 matrix = modelMatrix;
    #ifdef USE_INSTANCING
      matrix = modelMatrix * instanceMatrix;
    #endif
    vec4 world = matrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalWorld = normalize(mat3(matrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/**
 * The glass blocks of the data layer. three.js cannot show glass behind glass, so this follows each ray itself:
 * into the block, around the rod inside it, and on through the blocks behind.
 */
export const glassFragment = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormalWorld;
  ${room}

  const float STEP = 0.46;
  const float HALF = 0.18;

  /** Distances to a box around the origin: entry in x, exit in y. */
  vec2 box(vec3 p, vec3 r, vec3 size, out vec3 inNormal, out vec3 outNormal) {
    vec3 safe = vec3(abs(r.x) < 1e-4 ? 1e-4 : r.x, abs(r.y) < 1e-4 ? 1e-4 : r.y, abs(r.z) < 1e-4 ? 1e-4 : r.z);
    vec3 m = 1.0 / safe;
    vec3 k = abs(m) * size;
    vec3 a = -m * p - k;
    vec3 b = -m * p + k;
    float near = max(max(a.x, a.y), a.z);
    float far = min(min(b.x, b.y), b.z);
    inNormal = -sign(safe) * step(vec3(near), a);
    outNormal = sign(safe) * step(b, vec3(far));
    return vec2(near, far);
  }

  /** Volt light that hangs around the lit rods. */
  float nearLight(vec2 at) {
    vec2 cell = clamp(floor(at / STEP + 0.5), vec2(-2.0), vec2(2.0));
    float sum = 0.0;
    for (int x = -1; x <= 1; x++) for (int z = -1; z <= 1; z++) {
      vec2 c = cell + vec2(float(x), float(z));
      if (max(abs(c.x), abs(c.y)) > 2.5) continue;
      if (mod((c.x + 2.0) * 7.0 + (2.0 - c.y) * 3.0, 4.0) > 0.5) continue;
      vec2 d = at - c * STEP;
      sum += 1.0 / (1.0 + dot(d, d) * 42.0);
    }
    return sum * layerGlow[1];
  }

  /** The rod in a block: lit or titanium. Returns its light, and in w if it was hit before the given distance. */
  vec4 rod(vec3 p, vec3 r, vec2 cell, float limit) {
    // The rows run the other way in three.js.
    float i = cell.x + 2.0;
    float j = 2.0 - cell.y;
    float height = 0.2 + 0.06 * mod(i * 3.0 + j * 5.0, 3.0);
    vec3 a;
    vec3 b;
    vec2 hit = box(p - vec3(cell.x * STEP, 0.06, cell.y * STEP), r, vec3(0.06, height * 0.5, 0.06), a, b);
    if (hit.x > hit.y || hit.x < 0.0 || hit.x > limit) return vec4(0.0);
    bool lit = mod(i * 7.0 + j * 3.0, 4.0) < 0.5;
    if (lit) return vec4(VOLT_LIGHT * 5.0 * layerGlow[1], 1.0);
    // Titanium seen through glass: a half clear, softly shaded shape.
    vec3 at = p + r * hit.x;
    vec3 metal = vec3(0.006 + 0.05 * abs(a.x) * smoothstep(-0.12, 0.16, at.y)) * studioLevel + VOLT_LIGHT * nearLight(at.xz + a.xz * 0.12) * 0.12;
    return vec4(metal * 0.75, 0.75);
  }

  vec3 trace(vec3 world, vec3 n, vec3 view) {
    vec3 p = (coreInverse * vec4(world, 1.0)).xyz;
    p.y -= layerY[1];
    p.xz -= layerShift[1];
    vec3 normal = normalize(mat3(coreInverse) * n);
    vec3 r = refract(normalize(mat3(coreInverse) * view), normal, 1.0 / 1.45);
    vec2 cell = clamp(floor(p.xz / STEP + 0.5), vec2(-2.0), vec2(2.0));
    vec3 light = vec3(0.0);
    float through = 1.0;
    vec3 a;
    vec3 b;

    // Inside this block: up to three passes between its walls.
    p += r * 0.002;
    for (int k = 0; k < 3; k++) {
      vec3 local = p - vec3(cell.x * STEP, 0.1, cell.y * STEP);
      vec2 hit = box(local, r, vec3(HALF, 0.21, HALF), a, b);
      float exit = max(hit.y, 0.0);
      vec4 inside = rod(p, r, cell, exit);
      light += through * inside.rgb;
      through *= 1.0 - inside.w;
      if (through < 0.01) return light;
      p += r * exit;
      // The walls catch the volt light of the rods around them.
      float caught = nearLight(p.xz);
      light += through * VOLT_LIGHT * (0.03 * caught + 1.0 * caught * caught) * smoothstep(0.42, -0.1, p.y);
      vec3 leave = refract(r, -b, 1.45);
      if (dot(leave, leave) > 0.01) {
        r = leave;
        p += r * 0.003;
        break;
      }
      r = reflect(r, -b);
      p += r * 0.002;
    }

    // Outside again: the rods of the blocks behind, the floor of the tray, or the studio.
    float ground = r.y < -0.001 ? (-0.09 - p.y) / r.y : 1e3;
    for (int k = 0; k < 3; k++) {
      vec2 next = floor((p.xz + r.xz * (0.14 + 0.40 * float(k))) / STEP + 0.5);
      if (next == cell || max(abs(next.x), abs(next.y)) > 2.5) continue;
      vec4 behind = rod(p, r, next, ground);
      light += through * behind.rgb * 0.8;
      through *= 1.0 - behind.w;
    }
    if (ground < 2.0) {
      vec2 at = p.xz + r.xz * ground;
      return light + through * (VOLT_LIGHT * nearLight(at) * 0.3 + vec3(0.006));
    }
    vec3 outside = normalize(transpose(mat3(coreInverse)) * r);
    vec4 core = traceCore(world, outside, 0.05);
    return light + through * (studioMirror(world, outside, outside, 0.2) * 0.1 * (1.0 - core.w) + core.rgb);
  }

  void main() {
    vec3 n = normalize(vNormalWorld);
    if (dot(n, vWorld - cameraPosition) > 0.0) n = -n;
    vec3 dx = dFdx(vWorld);
    vec3 dy = dFdy(vWorld);

    // The lines inside the glass are not edges of triangles, so they need smoothing of their own.
    vec3 light = vec3(0.0);
    for (int i = 0; i < RAYS; i++) {
      vec2 shift = RAYS == 1 ? vec2(0.0) : vec2(float(i % 2) - 0.5, float(i / 2) - 0.5) * vec2(0.55, 0.55) + vec2(float(i / 2) - 0.5, 0.5 - float(i % 2)) * 0.2;
      vec3 world = vWorld + dx * shift.x + dy * shift.y;
      light += min(trace(world, n, normalize(world - cameraPosition)), vec3(6.0));
    }
    light /= float(RAYS);

    // The rounded edges of a block gather the light around it into thin bright lines.
    vec3 local = (coreInverse * vec4(vWorld, 1.0)).xyz - vec3(layerShift[1].x, layerY[1] + 0.1, layerShift[1].y);
    vec2 cell = clamp(floor(local.xz / STEP + 0.5), vec2(-2.0), vec2(2.0));
    vec3 q = abs(local - vec3(cell.x * STEP, 0.0, cell.y * STEP)) / vec3(HALF, 0.21, HALF);
    float second = max(min(q.x, q.y), min(max(q.x, q.y), q.z));
    float caught = nearLight(local.xz * 1.03);
    float edge = smoothstep(0.86, 0.98, second);
    // Upright edges also show a soft band of the light beside them.
    float band = smoothstep(0.5, 0.9, min(q.x, q.z)) * (1.0 - smoothstep(0.9, 1.0, min(q.x, q.z)));
    light *= 1.0 - 0.45 * edge;
    light += VOLT_LIGHT * caught * caught * (edge * 0.7 + band * 2.6) + edge * vec3(0.03 * studioLevel);

    vec3 view = normalize(vWorld - cameraPosition);
    float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(-dot(n, view), 0.0, 1.0), 5.0);
    vec3 bounce = reflect(view, n);
    vec4 core = traceCore(vWorld, bounce, 0.08);
    vec3 mirror = studioMirror(vWorld, bounce, n, 0.08) * (1.0 - core.w) + core.rgb;

    gl_FragColor = vec4(light * vec3(0.94, 0.97, 0.88) * (1.0 - fresnel) + mirror * fresnel, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Thin clear glass: almost nothing where you look straight through, bright at the edges. Meant for premultiplied blending. */
export const clearFragment = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormalWorld;
  uniform float strength;
  ${room}
  void main() {
    vec3 n = normalize(vNormalWorld);
    vec3 view = normalize(vWorld - cameraPosition);
    if (dot(n, view) > 0.0) n = -n;
    float edge = 1.0 - clamp(-dot(n, view), 0.0, 1.0);
    float fresnel = 0.05 + 0.95 * pow(edge, 4.0);
    vec3 light = studioMirror(vWorld, reflect(view, n), n, 0.12) * fresnel + vec3(0.02, 0.022, 0.018) * studioLevel;
    gl_FragColor = vec4(light, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float alpha = clamp(0.10 + 0.6 * fresnel, 0.0, 1.0);
    gl_FragColor = vec4(gl_FragColor.rgb, alpha) * strength;
  }
`;
