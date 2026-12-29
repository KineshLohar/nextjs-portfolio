// Packs K27 for the browser: from design/prototype/dist/k27/k27.gltf to public/k27.glb.
// Its tools are not packages of this site. Copy this file to an empty folder and run there:
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node pack-k27.mjs <root of this repository>
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRTextureTransform } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

const root = process.argv[2];
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const model = await io.read(join(root, "design/prototype/dist/k27/k27.gltf"));
const parts = model.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives());

// Texture coordinates between 0 and 1 take half the room. The material scales them back.
const scale = model.createExtension(KHRTextureTransform);
for (const material of model.getRoot().listMaterials()) {
  const textures = [material.getBaseColorTextureInfo(), material.getNormalTextureInfo(), material.getMetallicRoughnessTextureInfo()].filter(Boolean);
  const own = parts.filter((part) => part.getMaterial() === material && part.getAttribute("TEXCOORD_0"));
  if (!textures.length) {
    for (const part of own) part.setAttribute("TEXCOORD_0", null);
    continue;
  }
  const places = own.map((part) => part.getAttribute("TEXCOORD_0")),
    low = Math.floor(Math.min(...places.flatMap((uv) => uv.getMinNormalized([])))),
    size = Math.ceil(Math.max(...places.flatMap((uv) => uv.getMaxNormalized([])))) - low;
  for (const info of textures) info.setExtension("KHR_texture_transform", scale.createTransform().setScale([size, size]));
  own.forEach((part, n) => {
    const values = Float32Array.from({ length: places[n].getCount() * 2 }, (_, i) => (places[n].getElement(i >> 1, [])[i % 2] - low) / size);
    part.setAttribute("TEXCOORD_0", model.createAccessor().setType("VEC2").setArray(values).setBuffer(model.getRoot().listBuffers()[0]));
  });
}
await model.transform(
  dedup(), // materials share their textures
  weld(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [256, 256], quality: 80 }),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: "high" }),
);
const packed = await io.writeBinary(model);
writeFileSync(join(root, "public/k27.glb"), packed);
console.log(`${Math.round(packed.length / 1024)} KB`);
