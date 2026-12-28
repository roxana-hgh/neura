// Renders the page to static HTML so it reads without JavaScript and paints before the bundle loads.
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { render } = await import(pathToFileURL(resolve(root, "dist-ssr/entry-server.js")).href);
const file = resolve(root, "dist/index.html");
// Share tags need absolute URLs. Render sets RENDER_EXTERNAL_URL by itself; VITE_SITE_URL wins (custom domain).
const site = (process.env.VITE_SITE_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
if (!site) console.warn("VITE_SITE_URL is not set: share image URLs will be relative, which most social sites ignore");
const app = render();
const html = readFileSync(file, "utf8").replaceAll("__SITE_URL__", site).replace("<!--app-->", () => app);
writeFileSync(file, html);
rmSync(resolve(root, "dist-ssr"), { recursive: true, force: true });
console.log("prerendered dist/index.html");
