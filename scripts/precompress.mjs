// After `vite build`: write .br and .gz copies of text assets next to the originals.
// The backend serves them directly, so no CPU is spent compressing on every request.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const EXT = new Set([".js", ".css", ".html", ".svg", ".json", ".txt", ".map"]);
let n = 0;

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (EXT.has(path.extname(e.name)) && fs.statSync(p).size > 1024) {
      const buf = fs.readFileSync(p);
      fs.writeFileSync(p + ".br", zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }));
      fs.writeFileSync(p + ".gz", zlib.gzipSync(buf, { level: 9 }));
      n++;
    }
  }
}
if (fs.existsSync(dist)) walk(dist);
console.log(`precompressed ${n} files (br + gz)`);
