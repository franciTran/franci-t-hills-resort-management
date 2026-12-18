import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { vietnameseUi } from "../src/i18n/uiTranslations.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const translateFile = path.join(root, "components/Translate.jsx");

async function jsxFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const name = path.join(directory, entry.name);
    return entry.isDirectory() ? jsxFiles(name) : entry.name.endsWith(".jsx") ? [name] : [];
  }));
  return nested.flat();
}

for (const file of await jsxFiles(root)) {
  if (file === translateFile) continue;
  const original = await readFile(file, "utf8");
  let count = 0;
  const translated = original.replace(/>(\s*)([^<>{}\r\n]+?)(\s*)</g, (match, before, content, after, offset) => {
    const label = content.trim();
    if (!vietnameseUi[label]) return match;
    const prior = original.slice(0, offset);
    if (prior.lastIndexOf("<option") > prior.lastIndexOf("</option")) return match;
    if (prior.endsWith("<Translate")) return match;
    count += 1;
    return `>${before}<Translate>${label}</Translate>${after}<`;
  });
  if (!count) continue;
  const relative = path.relative(path.dirname(file), translateFile).replaceAll("\\", "/").replace(/\.jsx$/, "");
  const specifier = relative.startsWith(".") ? relative : `./${relative}`;
  const next = translated.includes(`from "${specifier}"`) ? translated : `import Translate from "${specifier}";\n${translated}`;
  await writeFile(file, next, "utf8");
  process.stdout.write(`${path.relative(root, file)}: ${count}\n`);
}
