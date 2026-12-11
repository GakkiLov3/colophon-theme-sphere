// 把构建产物里的根绝对路径（/blog、/ui.svg …）加上 BASE_PATH。
// 只有 .site.json 声明 "rewriteBase": true 的主题才需要它——
// 这些主题默认假定站点挂在域名根路径，迁到项目站（/<repo>/）会全部 404。
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const base = (process.env.BASE_PATH || "/").replace(/\/+$/, "");
if (!base) process.exit(0);

const root = path.resolve("dist");
const exts = new Set([".html", ".css"]);

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (exts.has(path.extname(entry.name))) await patch(full);
  }
}

async function patch(file) {
  const before = await readFile(file, "utf8");
  let out = before;
  if (file.endsWith(".html")) {
    out = out
      .replace(/(href|src|action)="\/(?!\/)/g, `$1="${base}/`)
      .replace(/(srcset|imagesrcset)="([^"]*)"/g, (_, attr, value) =>
        `${attr}="${value.replace(/(^|,\s*)\/(?!\/)/g, `$1${base}/`)}"`)
      .replace(/url\(\s*\/(?!\/)/g, `url(${base}/`);
  } else {
    out = out.replace(/url\(\s*\/(?!\/)/g, `url(${base}/`);
  }
  if (out !== before) await writeFile(file, out);
}

await walk(root);
console.log(`rewrote root-absolute URLs with base ${base}`);
