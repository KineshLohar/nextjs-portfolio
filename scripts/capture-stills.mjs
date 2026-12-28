// Saves the still pictures that the server sends before the live scenes run.
// Usage: npm run stills
// shortcut: the hero still is a crop of the approved preview, replace it with a capture once the live scenes exist.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const out = "src/content/stills";
mkdirSync(out, { recursive: true });

const { size } = await sharp("design/hero-preview.png")
  .extract({ left: 520, top: 155, width: 1000, height: 650 })
  .removeAlpha()
  .avif({ quality: 70, effort: 6, chromaSubsampling: "4:4:4" })
  .toFile(`${out}/hero.avif`);
console.log(`${out}/hero.avif  ${(size / 1024).toFixed(1)} KB`);
