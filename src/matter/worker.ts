// Builds the forms beside the page, so that the page never waits for them.
import { formIndex } from "./names";
import { forms, headline, listForms, writeForm } from "./shapes";
import type { Face, Order } from "./forge";

const { fonts } = self as unknown as { fonts: FontFaceSet };
const load = (text: string) => fonts.load(headline, text).catch(() => {});

addEventListener("message", async ({ data: { id, side, ...order } }: MessageEvent<Order & { id: number; side: number }>) => {
  if ("faces" in order) {
    for (const { src, ...how } of order.faces as Face[]) fonts.add(new FontFace("Anek", src, how));
    await load("Kinesh");
    return postMessage({ id });
  }
  // A name with an accent needs the second file of the font.
  if (order.form === "text") await load(order.items.join());
  const [index, build] = "items" in order ? [formIndex[order.form === "wall" ? order.form : (`${order.form}A` as const)], listForms[order.form](order.items)] : [formIndex[order.form], forms[order.form]];
  const part = writeForm(side, index, build);
  postMessage({ id, part }, { transfer: [part.buffer] });
});
