#!/usr/bin/env node
/**
 * Vérifie que chaque langue a exactement les mêmes clés que le français
 * (langue source), namespace par namespace, et qu'aucune valeur n'est vide.
 * Usage : pnpm i18n:check   (code de sortie 1 en cas d'écart)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..", "messages");
const SOURCE = "fr";

const flatten = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v]],
  );

const load = (lang, file) =>
  new Map(flatten(JSON.parse(readFileSync(join(ROOT, lang, file), "utf8"))));

const placeholders = (s) =>
  typeof s === "string" ? [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort().join(",") : "";

export function checkI18n() {
  const problems = [];
  const langs = readdirSync(ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const files = readdirSync(join(ROOT, SOURCE)).filter((f) => f.endsWith(".json"));

  for (const lang of langs.filter((l) => l !== SOURCE)) {
    const langFiles = new Set(readdirSync(join(ROOT, lang)));
    for (const f of langFiles) if (!files.includes(f)) problems.push(`${lang}/${f} : absent en ${SOURCE}`);
    for (const file of files) {
      if (!langFiles.has(file)) {
        problems.push(`${lang}/${file} : fichier manquant`);
        continue;
      }
      const src = load(SOURCE, file);
      const dst = load(lang, file);
      for (const [key, value] of src) {
        if (!dst.has(key)) problems.push(`${lang}/${file} : clé manquante « ${key} »`);
        else if (placeholders(value) !== placeholders(dst.get(key)))
          problems.push(`${lang}/${file} : variables différentes pour « ${key} »`);
      }
      for (const key of dst.keys())
        if (!src.has(key)) problems.push(`${lang}/${file} : clé en trop « ${key} »`);
    }
  }
  for (const lang of langs)
    for (const file of readdirSync(join(ROOT, lang)))
      for (const [key, value] of load(lang, file))
        if (value === "") problems.push(`${lang}/${file} : valeur vide « ${key} »`);

  return { langs, files, problems };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { langs, files, problems } = checkI18n();
  if (problems.length) {
    console.error(problems.join("\n"));
    console.error(`\n✖ ${problems.length} écart(s)`);
    process.exit(1);
  }
  console.log(`✓ ${files.length} namespaces alignés (${langs.join(", ")})`);
}
