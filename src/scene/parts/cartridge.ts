import {
  BufferAttribute,
  CanvasTexture,
  Color,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from "three";

import { loadModel, releaseModel, rig } from "../assets";
import type { Studio } from "../studio";
import { dress } from "./dress";

const parts = ["cart_body", "cart_pins", "cart_light", "cart_screen"] as const;
/** The width of the screen divided by its height. */
const RATIO = 1.46 / 0.7;

/** What a cartridge shows: the address of a screenshot, or a title if there is none. */
export type Label = { picture: string | null; title: string };

/** The title in the letters of the site, for a project without a screenshot. */
function drawTitle(title: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = Math.round(canvas.width / RATIO);
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#0c0c0d";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = "#f1f1ee";
  const { fontFamily } = getComputedStyle(document.body);
  pen.font = `750 150px ${fontFamily}`;
  pen.fontStretch = "expanded";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(title, canvas.width / 2, canvas.height / 2, canvas.width * 0.86);
  return new CanvasTexture(canvas);
}

/** Fills the screen like "object-fit: cover; object-position: top". */
function fit(texture: Texture, width: number, height: number) {
  const ratio = width / height;
  if (ratio > RATIO) {
    texture.repeat.set(RATIO / ratio, 1);
    texture.offset.set((1 - RATIO / ratio) / 2, 0);
  } else {
    texture.repeat.set(1, ratio / RATIO);
    texture.offset.set(0, 1 - ratio / RATIO);
  }
}

/** One cartridge per label. They share the model, and each has its own screen. */
export async function loadCartridges(studio: Studio, labels: Label[]) {
  const model = await loadModel("cart");
  const { lights, dispose } = dress(studio, rig(model, parts));
  const screens: { material: MeshBasicMaterial; texture: Texture | null }[] = [];
  const loader = new TextureLoader();

  const groups = labels.map(() => {
    const group = new Group();
    const copy = model.clone();
    const material = new MeshBasicMaterial({ color: 0x050506, toneMapped: false });
    copy.traverse((object) => {
      if (!(object instanceof Mesh) || object.material.name !== "screen") return;
      // The compressed model has lost the picture coordinates of its screen. It is a flat rectangle, so its corners give them back.
      const { position } = object.geometry.attributes;
      object.geometry.computeBoundingBox();
      const { min, max } = object.geometry.boundingBox;
      const uv = new Float32Array(position.count * 2);
      for (let i = 0; i < position.count; i++) {
        uv[i * 2] = (position.getX(i) - min.x) / (max.x - min.x);
        uv[i * 2 + 1] = (position.getY(i) - min.y) / (max.y - min.y);
      }
      object.geometry.setAttribute("uv", new BufferAttribute(uv, 2));
      object.material = material;
      object.castShadow = false;
    });
    group.add(copy);
    group.visible = false;
    screens.push({ material, texture: null });
    return group;
  });

  let gone = false;
  const dim = new Color(0x050506);
  const bright = new Color(0.9, 0.9, 0.9);
  return {
    groups,
    /** Gets the picture of one cartridge, the first time it is needed. */
    show(i: number) {
      const screen = screens[i];
      if (!screen || screen.texture) return;
      const { picture, title } = labels[i];
      const put = (texture: Texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.minFilter = LinearMipmapLinearFilter;
        texture.magFilter = LinearFilter;
        texture.anisotropy = 8;
        screen.texture?.dispose();
        screen.material.map = screen.texture = texture;
        screen.material.needsUpdate = true;
      };
      // The title stays if there is no picture, or if it does not arrive.
      put(drawTitle(title));
      if (!picture) return;
      loader.load(picture, (texture) => {
        if (gone) return texture.dispose();
        fit(texture, texture.image.width, texture.image.height);
        put(texture);
      });
    },
    /** How bright the screen of a cartridge is, from 0 to 1. */
    light(i: number, power: number) {
      const { material } = screens[i];
      material.color.lerpColors(dim, bright, material.map ? power : 0);
    },
    lights,
    dispose() {
      gone = true;
      dispose();
      for (const { material, texture } of screens) {
        material.dispose();
        texture?.dispose();
      }
      releaseModel("cart");
    },
  };
}
