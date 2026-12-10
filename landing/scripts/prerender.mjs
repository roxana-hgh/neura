// Renders the page to static HTML so it reads without JavaScript and paints before the bundle loads.
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { render } = await import(pathToFileURL(resolve(root, "dist-ssr/entry-server.js")).href);
const file = resolve(root, "dist/index.html");
const html = readFileSync(file, "utf8").replace("<!--app-->", render());
writeFileSync(file, html);
rmSync(resolve(root, "dist-ssr"), { recursive: true, force: true });
console.log("prerendered dist/index.html");
