import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "node20",
  platform: "node",
  clean: true,
  sourcemap: true,
  // Bundle the workspace package so `dist/` is runnable with plain `node`.
  noExternal: ["@framewise/shared"],
});
