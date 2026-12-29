import type { Order } from "./forge";
import { formIndex } from "./names";
import { forms, headline, listForms, writeForm } from "./shapes";

const { fonts = document.fonts } = self as unknown as { fonts?: FontFaceSet };
const load = (text: string) => fonts.load(headline, text).catch(() => {});

/** Builds what is ordered: the font that the letters need, or the blocks of one form. */
export async function make(side: number, order: Order) {
  if ("faces" in order) {
    for (const { src, ...how } of order.faces) fonts.add(new FontFace("Anek", src, how));
    await load("Kinesh");
    return;
  }
  // A name with an accent needs the second file of the font.
  if (order.form === "text") await load(order.items.join());
  return "items" in order
    ? writeForm(side, formIndex[order.form === "wall" ? order.form : (`${order.form}A` as const)], listForms[order.form](order.items))
    : writeForm(side, formIndex[order.form], forms[order.form]);
}
