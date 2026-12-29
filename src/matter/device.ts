// Read once, in the browser. Only code that loads there may import this.
export const small = matchMedia("(max-width: 820px)").matches;
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const able = (() => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
})();

export const quality = {
  small,
  /** The blocks lie in a square of this many by this many. */
  side: small ? 88 : 128,
  floor: !small,
  shadows: !small,
  dpr: (small ? [1, 1.5] : [1, 1.75]) as [number, number],
};
