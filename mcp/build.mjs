// Bundle the view into one HTML file, then the server (with that HTML) into one script.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

mkdirSync("dist", { recursive: true });
const view = await build({ entryPoints: ["src/view.js"], bundle: true, format: "esm", minify: true, write: false, target: "es2022" });
const js = view.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = readFileSync("src/view.html", "utf8").replace("/*VIEW_JS*/", () => js);
writeFileSync("dist/view.html", html);
await build({
  entryPoints: ["src/server.js"], bundle: true, platform: "node", format: "esm", target: "node20",
  outfile: "dist/server.js", loader: { ".html": "text" }, minify: true,
  banner: { js: "#!/usr/bin/env node\nimport { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
console.log(`dist/view.html ${(html.length / 1024).toFixed(0)} KB, dist/server.js built`);
