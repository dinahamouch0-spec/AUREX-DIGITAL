// Builds the site into out/ as plain files for any static host.
import { execFileSync } from "node:child_process";
import { readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import config from "../next.config.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = path.join(root, "out");

execFileSync("npx", ["next", "build"], { cwd: root, stdio: "inherit", env: { ...process.env, STATIC_EXPORT: "1" } });

// Every size the pages can ask for. Small originals are never enlarged.
const media = path.join(out, "_next/static/media");
const widths = [...config.images.imageSizes, ...config.images.deviceSizes];
for (const f of (await readdir(media)).filter((f) => f.endsWith(".jpg"))) {
  const src = path.join(media, f);
  await Promise.all(widths.map((w) =>
    sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(src.replace(/\.jpg$/, `.${w}.webp`))));
  if (!f.startsWith("opengraph")) await unlink(src).catch(() => {});
}

// Netlify and Cloudflare Pages both read this format.
const rules = await config.headers();
await writeFile(path.join(out, "_headers"), [
  ...rules.map((r) => `${r.source.replace("(.*)", "*")}\n${r.headers.map((h) => `  ${h.key}: ${h.value}`).join("\n")}`),
  "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable",
].join("\n\n") + "\n");
console.log("\nReady: out/");
