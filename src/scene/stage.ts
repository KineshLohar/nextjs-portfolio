import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OneMinusSrcColorFactor,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector4,
  WebGLRenderer,
} from "three";

import { light, type Model, zones } from "./model";
import { at, frames, type Shape, type Shot } from "./shots";

export type Rect = { left: number; top: number; width: number; height: number };

export type View = {
  shot: Shot;
  shape: Shape;
  /** Where the picture goes, in CSS pixels from the top left of the canvas. */
  frame: Rect;
  fit: "cover" | "contain";
  /** Points fade out over `soft` pixels at the edges of this area. */
  area: Rect;
  soft: number;
  /** Draw only inside the area, and leave the rest of the canvas clear. */
  cut?: boolean;
  /** Draw on a clear canvas, so the page shows between the points. */
  over?: boolean;
  /** The doorway in this view, if it shows only one. */
  door?: number;
};

const vertexShader = /* glsl */ `
  attribute vec4 facing; // normal, brightness
  attribute vec4 info; // colour, light, zone, size x 50

  uniform float zoneOn[${zones.length}];
  uniform float lightOn[${light.count}];
  uniform float alpha, focal, density, ratio, settle, soft;
  uniform vec2 canvas;
  uniform vec4 area; // left, top, right, bottom
  uniform vec3 torch; // x, y, strength

  varying vec3 tint;

  const vec3 pista = vec3(0.725, 0.847, 0.627);
  const vec3 lamp = vec3(1.0, 0.878, 0.639);
  const vec3 peach = vec3(0.957, 0.69, 0.549);
  const vec3 mist = vec3(0.616, 0.71, 0.671);

  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }

  void main() {
    float seen = zoneOn[int(info.z + 0.5)] * lightOn[int(info.y + 0.5)] * alpha;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    tint = vec3(0.0);
    if (seen < 0.01) return;

    // Once, at the start, points drift down into place from the top.
    vec3 p = position;
    if (settle < 1.0) {
      float seed = hash(position);
      float t = clamp(settle * 1.7 - seed * 0.7, 0.0, 1.0);
      float left = pow(1.0 - t, 3.0);
      p += left * vec3(seed - 0.5, 0.6 + 2.2 * fract(seed * 7.3), fract(seed * 3.1) - 0.5) * 3.0;
      seen *= 0.25 + 0.75 * t;
    }

    vec4 seenFrom = viewMatrix * vec4(p, 1.0);
    float distance = length(seenFrom.xyz);
    gl_Position = projectionMatrix * seenFrom;

    // Walls hide what is behind them: points that face away fade out.
    if (dot(facing.xyz, facing.xyz) > 0.1) {
      seen *= smoothstep(-0.05, 0.2, dot(normalize(facing.xyz), normalize(cameraPosition - p)));
    }
    seen *= smoothstep(0.35, 1.1, distance) * (info.z > 3.5 ? 1.0 : 1.0 - 0.5 * smoothstep(40.0, 230.0, distance));

    vec2 pixel = (gl_Position.xy / gl_Position.w * vec2(0.5, -0.5) + 0.5) * canvas;
    vec4 edge = smoothstep(vec4(0.0), vec4(soft), vec4(pixel - area.xy, area.zw - pixel));
    seen *= edge.x * edge.y * edge.z * edge.w;

    vec3 colour = info.x < 0.5 ? pista : info.x < 1.5 ? lamp : info.x < 2.5 ? peach : mist;
    float near = torch.z * exp(-dot(pixel - torch.xy, pixel - torch.xy) / 30000.0);
    colour = mix(colour, lamp, near * 0.6);

    // Very small points keep their size and lose brightness instead.
    float wanted = 0.044 * (info.w / 50.0) * density * focal / distance;
    float drawn = clamp(wanted, 1.15 * ratio, 5.0 * ratio);
    seen *= clamp(wanted / drawn, 0.45, 1.0);
    gl_PointSize = drawn * (1.0 + 0.35 * near + 0.25 * max(0.0, lightOn[int(info.y + 0.5)] - 1.0)) + 1.0;
    tint = colour * min(1.0, seen * facing.w * (1.0 + 2.2 * near));
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 tint;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    vec3 colour = tint * (1.0 - smoothstep(0.55, 1.0, d));
    gl_FragColor = vec4(colour, max(colour.r, max(colour.g, colour.b)));
  }
`;

/** Draws the building. It knows nothing about the page. */
export class Stage {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera();
  private geometry = new BufferGeometry();
  private material: ShaderMaterial;
  private uniforms = {
    zoneOn: { value: [] as number[] },
    lightOn: { value: [] as number[] },
    alpha: { value: 1 },
    focal: { value: 1 },
    density: { value: 1 },
    ratio: { value: 1 },
    settle: { value: 1 },
    soft: { value: 1 },
    canvas: { value: new Vector2() },
    area: { value: new Vector4() },
    torch: { value: { x: 0, y: 0, z: 0 } },
  };
  private width = 0;
  private height = 0;
  /** How many points each zone has, and the most to draw in one picture. */
  private sizes: number[];
  private budget = Infinity;

  constructor(canvas: HTMLCanvasElement, model: Model) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    this.renderer.autoClear = false;
    this.renderer.setClearColor(new Color("#05211f"), 1);

    this.sizes = model.sizes;
    this.geometry.setAttribute("position", new BufferAttribute(model.positions, 3));
    this.geometry.setAttribute("facing", new BufferAttribute(model.normals, 4, true));
    this.geometry.setAttribute("info", new BufferAttribute(model.infos, 4));
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      // Overlapping points get lighter but never burn out.
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcColorFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: OneMinusSrcAlphaFactor,
    });
    const points = new Points(this.geometry, [this.material]);
    points.frustumCulled = false;
    this.scene.add(points);
  }

  /** Compiles the shader without holding up the page. */
  ready() {
    return this.renderer.compileAsync(this.scene, this.camera);
  }

  /** The most points to draw in one picture. */
  setBudget(points: number) {
    this.budget = points;
  }

  /** Leaves out the zones that cannot be seen, and thins the others to fit the budget. */
  private pick(shown: number[]) {
    const total = this.sizes.reduce((sum, size, i) => sum + (shown[i] > 0.01 ? size : 0), 0);
    const share = Math.min(1, this.budget / total);
    // Fewer points are drawn a little larger.
    this.uniforms.density.value = share ** -0.25;
    this.geometry.clearGroups();
    let start = 0;
    this.sizes.forEach((size, i) => {
      if (shown[i] > 0.01) this.geometry.addGroup(start, Math.floor(size * share), 0);
      start += size;
    });
  }

  setSize(width: number, height: number, ratio: number) {
    // A new size, even the same one, makes the browser build the canvas again.
    if (width === this.width && height === this.height && ratio === this.uniforms.ratio.value) return;
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.uniforms.canvas.value.set(width, height);
    this.uniforms.ratio.value = ratio;
  }

  draw(views: View[], { settle = 1, torch = { x: 0, y: 0, z: 0 } } = {}) {
    const { renderer, camera, uniforms } = this;
    renderer.setScissorTest(false);
    renderer.setClearAlpha(views.some((view) => !view.cut && !view.over) ? 1 : 0);
    renderer.clear();
    renderer.setClearAlpha(1);

    for (const { shot, shape, frame, fit, area, soft, cut } of views) {
      const picture = frames[shape];
      const scale = Math[fit === "cover" ? "max" : "min"](frame.width / picture.width, frame.height / picture.height);
      const width = picture.width * scale;
      const height = picture.height * scale;

      camera.fov = shot[at.fov];
      camera.near = 0.1;
      camera.far = 500;
      camera.position.set(shot[0], shot[1], shot[2]);
      camera.lookAt(shot[3], shot[4], shot[5]);
      camera.setViewOffset(
        width,
        height,
        (width - frame.width) / 2 - frame.left,
        (height - frame.height) / 2 - frame.top,
        this.width,
        this.height
      );

      uniforms.zoneOn.value = shot.slice(at.zones, at.lights);
      this.pick(uniforms.zoneOn.value);
      uniforms.lightOn.value = shot.slice(at.lights);
      uniforms.alpha.value = shot[at.alpha];
      uniforms.focal.value = (height * uniforms.ratio.value) / (2 * Math.tan((camera.fov * Math.PI) / 360));
      uniforms.settle.value = settle;
      uniforms.soft.value = soft;
      uniforms.area.value.set(area.left, area.top, area.left + area.width, area.top + area.height);
      uniforms.torch.value = torch;

      renderer.setScissorTest(!!cut);
      if (cut) {
        renderer.setScissor(area.left, this.height - area.top - area.height, area.width, area.height);
        renderer.clear();
      }
      renderer.render(this.scene, camera);
    }
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
