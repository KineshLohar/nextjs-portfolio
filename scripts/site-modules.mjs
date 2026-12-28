// Lets plain Node import the site's own TypeScript: resolves "@/", and stubs the Next.js modules.
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const stub = `data:text/javascript,${encodeURIComponent(
  "export const cacheLife=()=>{},cacheTag=()=>{},cookies=()=>{},redirect=()=>{}"
)}`;
const src = pathToFileURL("src/").href;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only" || specifier.startsWith("next/")) {
      return { url: stub, shortCircuit: true };
    }
    const local = specifier.startsWith("@/")
      ? src + specifier.slice(2)
      : specifier.startsWith(".") && context.parentURL?.startsWith(src)
        ? new URL(specifier, context.parentURL).href
        : null;
    if (!local) return next(specifier, context);
    return next(/\.(ts|json)$/.test(local) ? local : `${local}.ts`, context);
  },
});

/** Imports a module from src, for example load("lib/data/project"). */
export const load = (path) => import(`${src}${path}.ts`);
