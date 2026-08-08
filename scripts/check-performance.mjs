import { readdir, readFile, stat } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { gzipSync } from "node:zlib";

const kilobyte = 1024;
const budgets = {
  htmlGzip: 10 * kilobyte,
  entryJavaScriptGzip: 70 * kilobyte,
  routeJavaScriptGzip: 20 * kilobyte,
  totalJavaScriptGzip: 90 * kilobyte,
  cssGzip: 10 * kilobyte,
  image: 350 * kilobyte,
  totalImages: 600 * kilobyte,
};

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await filesIn(path)));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

function formatBytes(value) {
  return `${(value / kilobyte).toFixed(1)} Kio`;
}

function assertBudget(label, value, maximum, errors) {
  const result = `${label}: ${formatBytes(value)} / ${formatBytes(maximum)}`;
  if (value > maximum) {
    errors.push(result);
    console.error(`✗ ${result}`);
  } else {
    console.log(`✓ ${result}`);
  }
}

const dist = "dist";
await stat(dist).catch(() => {
  throw new Error("Le répertoire dist est absent. Exécutez d’abord npm run build.");
});
const files = await filesIn(dist);
const errors = [];
const htmlFiles = files.filter((file) => extname(file) === ".html");
const javascriptFiles = files.filter(
  (file) => extname(file) === ".js" && !file.endsWith(".map"),
);
const cssFiles = files.filter((file) => extname(file) === ".css");
const imageFiles = files.filter((file) =>
  [".avif", ".gif", ".jpg", ".jpeg", ".png", ".webp"].includes(
    extname(file).toLocaleLowerCase("en"),
  ),
);

for (const file of htmlFiles) {
  const gzipSize = gzipSync(await readFile(file)).byteLength;
  assertBudget(`HTML ${basename(file)} (gzip)`, gzipSize, budgets.htmlGzip, errors);
}

let totalJavaScriptGzip = 0;
for (const file of javascriptFiles) {
  const gzipSize = gzipSync(await readFile(file)).byteLength;
  totalJavaScriptGzip += gzipSize;
  const isEntry = /^index-[\w-]+\.js$/u.test(basename(file));
  assertBudget(
    `JavaScript ${basename(file)} (gzip)`,
    gzipSize,
    isEntry ? budgets.entryJavaScriptGzip : budgets.routeJavaScriptGzip,
    errors,
  );
}
assertBudget(
  "JavaScript total (gzip)",
  totalJavaScriptGzip,
  budgets.totalJavaScriptGzip,
  errors,
);

let totalCssGzip = 0;
for (const file of cssFiles) totalCssGzip += gzipSync(await readFile(file)).byteLength;
assertBudget("CSS total (gzip)", totalCssGzip, budgets.cssGzip, errors);

let totalImages = 0;
for (const file of imageFiles) {
  const size = (await stat(file)).size;
  totalImages += size;
  assertBudget(`Image ${basename(file)}`, size, budgets.image, errors);
}
assertBudget("Images totales", totalImages, budgets.totalImages, errors);

if (errors.length) {
  console.error(`\n${errors.length.toString()} budget(s) dépassé(s).`);
  process.exitCode = 1;
}
