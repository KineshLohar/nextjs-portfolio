import type { Drawn } from "./names";

export type Face = { src: string } & FontFaceDescriptors;
export type Order = { faces: Face[] } | { form: Drawn } | { form: "text" | "ring" | "wall"; items: string[] };

/** The files of the site's own font, as next/font has named them. */
const faces = (): Face[] =>
  [...document.styleSheets]
    .filter(({ href }) => href?.startsWith(location.origin))
    .flatMap((sheet) =>
      [...sheet.cssRules].flatMap((rule) => {
        if (!(rule instanceof CSSFontFaceRule)) return [];
        const get = (name: string) => rule.style.getPropertyValue(name),
          file = get("src").match(/url\("?([^")]+)/)?.[1];
        if (!file) return [];
        return { src: `url(${new URL(file, sheet.href!)})`, weight: get("font-weight"), stretch: get("font-stretch"), unicodeRange: get("unicode-range") || "U+0-10FFFF" };
      }),
    );

type Answer = { part: Uint16Array; error?: string };

/** The worker that builds the forms. An order gives the blocks of one form, ready for the graphics card. */
export function openForge(side: number) {
  // Safari draws text in a worker since 16.4. Before that, the page builds the forms itself.
  if (!("OffscreenCanvas" in window)) {
    const smith = import("./smith"),
      order = async (what: Order) => (await (await smith).make(side, what))!;
    return { order, fonts: () => order({ faces: faces() }), close() {} };
  }
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    waiting = new Map<number, (answer: Answer) => void>();
  let last = 0;
  worker.onmessage = ({ data }) => {
    waiting.get(data.id)?.(data);
    waiting.delete(data.id);
  };
  worker.onerror = ({ message }) => waiting.forEach((answer) => answer({ error: message || "The worker did not start" } as Answer));
  const order = (what: Order) =>
    new Promise<Uint16Array>((resolve, reject) => {
      waiting.set(++last, ({ part, error }) => (error === undefined ? resolve(part) : reject(new Error(error))));
      worker.postMessage({ id: last, side, ...what });
    });
  return { order, fonts: () => order({ faces: faces() }), close: () => worker.terminate() };
}
export type Forge = ReturnType<typeof openForge>;
