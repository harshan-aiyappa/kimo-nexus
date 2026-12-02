// Test-only: lets node:test import app modules that use the "@/" alias and extensionless paths
// (as Next.js does). Node 24 strips the TypeScript types itself.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = new URL("../src/", import.meta.url);
const withExt = (url) => {
  for (const ext of ["", ".ts", ".tsx", "/index.ts"]) {
    const candidate = new URL(url.href + ext);
    if (existsSync(fileURLToPath(candidate)) && !candidate.href.endsWith("/")) return candidate.href;
  }
  return null;
};

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      const hit = withExt(new URL(specifier.slice(2), src));
      if (hit) return { url: hit, shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.includes("/src/") && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier)) {
      const hit = withExt(new URL(specifier, context.parentURL));
      if (hit) return { url: hit, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
