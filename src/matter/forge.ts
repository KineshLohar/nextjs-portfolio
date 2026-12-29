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

/** The worker that builds the forms. An order gives the blocks of one form, ready for the graphics card. */
export function openForge(side: number) {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    waiting = new Map<number, PromiseWithResolvers<Uint16Array>>();
  let last = 0;
  worker.onmessage = ({ data }) => {
    waiting.get(data.id)?.resolve(data.part);
    waiting.delete(data.id);
  };
  worker.onerror = () => waiting.forEach(({ reject }) => reject(new Error("The forms could not be built")));
  const order = (what: Order) => {
    const answer = Promise.withResolvers<Uint16Array>();
    waiting.set(++last, answer);
    worker.postMessage({ id: last, side, ...what });
    return answer.promise;
  };
  return { order, fonts: () => order({ faces: faces() }), close: () => worker.terminate() };
}
export type Forge = ReturnType<typeof openForge>;
