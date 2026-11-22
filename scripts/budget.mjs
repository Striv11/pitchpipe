// Performance budget: fails if the production bundle grows past the limits.
// Run after `vite build` (check.sh does this). Sizes are gzip bytes.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const BUDGETS = { js: 20 * 1024, css: 6 * 1024, html: 6 * 1024 };
const dist = new URL("../dist/", import.meta.url).pathname;
const files = [];
for (const entry of readdirSync(dist, { recursive: true })) {
  const ext = String(entry).split(".").pop();
  if (ext in BUDGETS) files.push([ext, String(entry)]);
}
const totals = { js: 0, css: 0, html: 0 };
for (const [ext, f] of files) {
  totals[ext] += gzipSync(readFileSync(join(dist, f))).length;
}
let failed = false;
for (const [ext, limit] of Object.entries(BUDGETS)) {
  const ok = totals[ext] <= limit;
  if (!ok) failed = true;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${ext}: ${totals[ext]} B gzip (budget ${limit})`,
  );
}
if (files.length === 0) {
  console.error("no build output found in dist/");
  failed = true;
}
process.exit(failed ? 1 : 0);
