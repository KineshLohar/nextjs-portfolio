import {
  CustomBlending,
  CustomToneMapping,
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type Object3D,
  OneFactor,
  OneMinusDstColorFactor,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderChunk,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

import type { levels } from "./quality";
import { clearFragment, glassFragment, glassVertex, studioLight, studioLightUse } from "./shaders";

export const PAPER = "#141416";
export const VOLT = "#D4FF3F";

/** AgX with more contrast and colour, like the "Medium High Contrast" look of the approved render. */
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  `vec3 CustomToneMapping( vec3 color ) {
    vec3 seen = pow( AgXToneMapping( color ), vec3( 1.3 ) );
    return clamp( mix( vec3( dot( seen, vec3( 0.2126, 0.7152, 0.0722 ) ) ), seen, 1.35 ), 0.0, 1.0 );
  }`
);

export type Studio = ReturnType<typeof createStudio>;

/** What one machine can have for itself. */
export type Own = {
  /** A round hole through it, around its eye. */
  toEye?: { value: Matrix4 };
  opening?: { value: number };
  /** The lights follow it this far. */
  lightsMoved?: { value: Vector3 };
  /** How much of the volt light from behind it shows. */
  rim?: { value: number };
  /** 0 keeps the Core out of its reflections. */
  coreSeen?: { value: number };
};

/** The renderer, the light and the materials that all scenes share. Throws if there is no usable WebGL. */
export function createStudio(canvas: HTMLCanvasElement, level: (typeof levels)["high" | "medium"]) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  renderer.toneMapping = CustomToneMapping;
  renderer.toneMappingExposure = 1;
  // The clear colour is not tone mapped, so it is exactly the colour of the page.
  renderer.setClearColor(PAPER);
  renderer.shadowMap.enabled = level.shadow;
  renderer.shadowMap.type = PCFShadowMap;

  const bloom = level.bloom ? createBloom(renderer) : null;

  /** What the reflections know about the Core. The scene that shows it keeps this up to date. */
  const shared = {
    coreInverse: { value: new Matrix4() },
    layerY: { value: [0, 0.5, 1, 1.5, 2] },
    /** How bright the volt light of each layer is, from 0 to 1. */
    layerGlow: { value: [1, 1, 1, 1, 1] },
    /** How far each layer has slid out, along its own X and Z. */
    layerShift: { value: [0, 1, 2, 3, 4].map(() => new Vector2()) },
    /** 0 hides the Core from all reflections. */
    coreSeen: { value: 0 },
    studioLevel: { value: 1 },
    lightsMoved: { value: new Vector3() },
    rim: { value: 1 },
  };

  /** Reflections see the layers of the Core, so it is dark between them and their light shows up in the metal. */
  function withStudioLight(material: MeshPhysicalMaterial, own?: Own) {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared, own);
      if (own?.opening) {
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nuniform mat4 toEye; varying vec3 vFromEye;")
          .replace("#include <project_vertex>", "#include <project_vertex>\nvFromEye = (toEye * modelMatrix * vec4(transformed, 1.0)).xyz;");
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float opening; varying vec3 vFromEye;")
          .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (length(vFromEye.xy) < opening) discard;");
      }
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <lights_physical_pars_fragment>", `#include <lights_physical_pars_fragment>\n${studioLight}`)
        .replace("#include <lights_fragment_maps>", studioLightUse);
    };
    material.customProgramCacheKey = () => (own?.opening ? "studio with opening" : "studio");
    return material;
  }

  const glass = () =>
    new ShaderMaterial({ name: "clear_glass", uniforms: shared, vertexShader: glassVertex, fragmentShader: glassFragment, defines: { RAYS: level.bloom ? 4 : 1 } });

  /** Thin glass. Any number of sheets can lie behind each other. */
  function clear() {
    const uniforms = { ...shared, strength: { value: 1 } };
    const material = new ShaderMaterial({
      name: "clear",
      uniforms,
      vertexShader: glassVertex,
      fragmentShader: clearFragment,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      side: DoubleSide,
    });
    return { material, uniforms };
  }

  let width = 1;
  let height = 1;
  let glowing = true;

  return {
    renderer,
    shared,
    level,
    withStudioLight,
    volt: createVolt,
    glass,
    clear,
    /** `glow` only counts where the level has bloom. */
    setSize(w: number, h: number, ratio: number, glow = true) {
      glowing = glow;
      if (w === width && h === height && ratio === renderer.getPixelRatio()) return;
      [width, height] = [w, h];
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      bloom?.setSize(w * ratio, h * ratio);
    },
    render(scene: Scene, camera: PerspectiveCamera) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      if (glowing) bloom?.render(scene, camera);
    },
    dispose() {
      bloom?.dispose();
      renderer.dispose();
    },
  };
}

export type Volt = ReturnType<typeof createVolt>;

/** The volt light of one part. It is never tone mapped, so when it is on it is exactly the colour of the page. */
function createVolt() {
  const uniforms = {
    /** From dark (0) to lit (1). */
    power: { value: 1 },
    /** How far the light has run around the part, from 0 to 1. */
    run: { value: 1 },
    /** Everything further than this from the middle is dark: the eyelids. */
    lid: { value: 100 },
    /** The hole in the middle, and how far out the light still reaches. */
    inner: { value: 0 },
    outer: { value: 100 },
    /** Lines around a circle that move like a voice. */
    wave: { value: 0 },
    time: { value: 0 },
    /** From the world to the space of the part. */
    toPart: { value: new Matrix4() },
  };
  const material = new MeshBasicMaterial({ name: "lime_light", color: VOLT, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 toPart; uniform float wave; varying vec3 vAt;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        if (wave > 0.0) {
          // Makes room for loud moments: the lines of the lens grow from the circle at 1.30. The model is stored 1.376 times smaller.
          vec2 at = (toPart * modelMatrix * vec4(position, 1.0)).xy;
          transformed.xy += normalize(at) * (length(at) - 1.30) * 2.0 * wave / 1.376;
        }`
      )
      .replace("#include <project_vertex>", "#include <project_vertex>\nvAt = (toPart * modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float wave; uniform float time; uniform float power; uniform float run; uniform float lid; uniform float inner; uniform float outer; varying vec3 vAt;")
      .replace(
        "#include <color_fragment>",
        `float away = length(vAt.xy);
        if (away < inner || (outer < 1.0 && away > outer)) discard;
        if (wave > 0.0) {
          // Each line reaches out from the circle in the middle of the band as far as the voice is loud there.
          float angle = floor((atan(vAt.y, vAt.x) / 6.28318 + 0.5) * 72.0 + 0.5);
          float loud = abs(sin(angle * 0.55 + time * 3.1) * sin(angle * 0.19 - time * 1.7 + 0.6)) * (0.7 + 0.3 * sin(time * 5.3));
          if (abs(away - 1.30) > mix(0.09, 0.012 + 0.075 * loud, wave)) discard;
        }
        // The line starts at the corner on the left of the picture and comes past the front first.
        float place = fract((-2.356 - atan(vAt.z, vAt.x)) / 6.2832);
        float lit = power * (1.0 - smoothstep(run - 0.03, run, place * 0.999)) * (1.0 - smoothstep(lid - 0.012, lid, abs(vAt.y)));
        if (run >= 1.0) lit = power * (1.0 - smoothstep(lid - 0.012, lid, abs(vAt.y)));
        diffuseColor.rgb = mix(vec3(0.008, 0.009, 0.005), diffuseColor.rgb, lit);`
      );
  };
  return { material, uniforms };
}

const quadVertex = /* glsl */ `
  varying vec2 at;
  void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Draws the volt parts alone, small, blurs them, and lays the glow over the picture. Nothing else can bloom. */
function createBloom(renderer: WebGLRenderer) {
  const options = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter };
  const mask = new WebGLRenderTarget(1, 1, options);
  const near = [new WebGLRenderTarget(1, 1, { ...options, depthBuffer: false }), new WebGLRenderTarget(1, 1, { ...options, depthBuffer: false })];
  const far = [new WebGLRenderTarget(1, 1, { ...options, depthBuffer: false }), new WebGLRenderTarget(1, 1, { ...options, depthBuffer: false })];
  const black = new MeshBasicMaterial({ color: 0, side: DoubleSide });
  const hidden = new MeshBasicMaterial({ visible: false });
  const lines = new Map<Texture, MeshBasicMaterial>();

  const blur = new ShaderMaterial({
    uniforms: { map: { value: null }, by: { value: new Vector2() } },
    vertexShader: quadVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform vec2 by; varying vec2 at;
      void main() {
        vec4 sum = texture2D(map, at) * 0.1964;
        sum += (texture2D(map, at + by * 1.411) + texture2D(map, at - by * 1.411)) * 0.2969;
        sum += (texture2D(map, at + by * 3.294) + texture2D(map, at - by * 3.294)) * 0.0945;
        sum += (texture2D(map, at + by * 5.176) + texture2D(map, at - by * 5.176)) * 0.0104;
        gl_FragColor = sum;
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const lay = new ShaderMaterial({
    uniforms: { mask: { value: mask.texture }, near: { value: near[0].texture }, far: { value: far[0].texture } },
    vertexShader: quadVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D mask; uniform sampler2D near; uniform sampler2D far; varying vec2 at;
      void main() {
        vec3 glow = texture2D(near, at).rgb * 0.28 + texture2D(far, at).rgb * 0.22;
        // The light itself keeps its exact colour.
        gl_FragColor = vec4(glow * (1.0 - min(1.0, texture2D(mask, at).g)), 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
    // Like "screen": it brightens the dark more than the bright.
    blending: CustomBlending,
    blendSrc: OneMinusDstColorFactor,
    blendDst: OneFactor,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), blur);
  quad.frustumCulled = false;
  const page = new Scene();
  page.add(quad);
  const flat = new OrthographicCamera();

  const pass = (from: WebGLRenderTarget, to: WebGLRenderTarget, x: number, y: number) => {
    blur.uniforms.map.value = from.texture;
    blur.uniforms.by.value.set(x / to.width, y / to.height);
    renderer.setRenderTarget(to);
    renderer.render(page, flat);
  };
  /** Leaves its result in the first of the two targets. */
  const soften = (from: WebGLRenderTarget, [a, b]: WebGLRenderTarget[]) => {
    pass(from, b, 1, 0);
    pass(b, a, 0, 1);
  };

  return {
    setSize(width: number, height: number) {
      mask.setSize(Math.ceil(width / 3), Math.ceil(height / 3));
      for (const target of near) target.setSize(Math.ceil(width / 5), Math.ceil(height / 5));
      for (const target of far) target.setSize(Math.ceil(width / 14), Math.ceil(height / 14));
    },
    render(scene: Scene, camera: PerspectiveCamera) {
      const swapped: [Mesh, Mesh["material"]][] = [];
      scene.traverseVisible((object: Object3D) => {
        if (!(object instanceof Mesh) || object.material.name === "lime_light") return;
        swapped.push([object, object.material]);
        const { emissiveMap, emissiveIntensity, transparent } = object.material;
        if (transparent) object.material = hidden;
        else if (emissiveMap) {
          if (!lines.has(emissiveMap)) lines.set(emissiveMap, new MeshBasicMaterial({ map: emissiveMap }));
          object.material = lines.get(emissiveMap)!;
          object.material.color.setScalar(Math.min(1, emissiveIntensity / 3) * 0.7);
        } else object.material = black;
      });
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setClearColor(0);
      renderer.setRenderTarget(mask);
      renderer.render(scene, camera);
      for (const [mesh, material] of swapped) mesh.material = material;
      quad.material = blur;
      soften(mask, near);
      soften(near[0], far);
      soften(far[0], far);
      renderer.setRenderTarget(null);
      renderer.setClearColor(PAPER);
      renderer.shadowMap.autoUpdate = shadows;
      renderer.autoClear = false;
      quad.material = lay;
      renderer.render(page, flat);
      renderer.autoClear = true;
    },
    dispose() {
      for (const target of [mask, ...near, ...far]) target.dispose();
      for (const material of [black, hidden, blur, lay, ...lines.values()]) material.dispose();
      quad.geometry.dispose();
    },
  };
}
