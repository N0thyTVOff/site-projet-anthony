import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";

const ignoredDirectories = new Set([
  ".codex",
  ".git",
  ".next",
  "coverage",
  "dist",
  "node_modules",
  "playwright-report",
  "server-dist",
  "test-results",
]);

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await filesIn(path)));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

async function exists(path) {
  return stat(path).then(
    () => true,
    () => false,
  );
}

const files = await filesIn(".");
const markdownFiles = files.filter((file) => extname(file) === ".md");
const sourceFiles = files.filter((file) => [".html", ".tsx"].includes(extname(file)));
const errors = [];
let checked = 0;

for (const file of markdownFiles) {
  const content = await readFile(file, "utf8");
  const links = content.matchAll(/!?\[[^\]]*\]\((?<target><[^>]+>|[^\s)]+)/gu);
  for (const match of links) {
    const target = match.groups?.target?.replace(/^<|>$/gu, "");
    if (!target || /^(?:https?:|mailto:|tel:|#|\/)/u.test(target)) continue;
    const path = decodeURIComponent(target.split(/[?#]/u, 1)[0] ?? "");
    if (!path) continue;
    checked += 1;
    if (!(await exists(resolve(dirname(file), path)))) errors.push(`${file}: ${target}`);
  }
}

for (const file of sourceFiles) {
  const content = await readFile(file, "utf8");
  const links = content.matchAll(/\bhref=["'](?<target>\/[^"']*)["']/gu);
  for (const match of links) {
    const target = match.groups?.target;
    if (!target || target === "/" || target.startsWith("/#")) continue;
    checked += 1;
    if (
      target === "/projets" ||
      target.startsWith("/projets/") ||
      target === "/sitemap.xml"
    ) {
      continue;
    }
    if (target.startsWith("/src/") && (await exists(resolve(target.slice(1))))) {
      continue;
    }
    const publicPath = resolve("public", target.slice(1));
    if (!(await exists(publicPath))) errors.push(`${file}: ${target}`);
  }
}

if (errors.length) {
  console.error("Liens locaux introuvables :");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `${markdownFiles.length.toString()} fichiers Markdown et ${checked.toString()} liens locaux contrôlés.`,
  );
}
