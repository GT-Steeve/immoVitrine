// Vérifications du site avant mise en ligne (lancé par la CI, ou en local : node .github/scripts/check-site.mjs)
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, normalize } from "node:path";

const SITE_URL = "https://gt-steeve.github.io/immoVitrine/";
const errors = [];
const ok = (msg) => console.log("✓ " + msg);

// 1. Syntaxe JavaScript
const TEMPLATE_DIRS = ["supportLogement", "supportLivret", "template-proprietaire", "supportAfficheQR", "template-nature", "template-urbain"];
const jsFiles = ["js", ...TEMPLATE_DIRS].flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".js")).map((f) => join(d, f)));
for (const f of jsFiles) {
  try {
    execFileSync(process.execPath, ["--check", f], { stdio: "pipe" });
  } catch (e) {
    errors.push(`${f} : erreur de syntaxe\n${e.stderr}`);
  }
}
ok(`syntaxe JS (${jsFiles.length} fichiers)`);

// 2. Manifest valide
try {
  const m = JSON.parse(readFileSync("site.webmanifest", "utf8"));
  for (const i of m.icons ?? []) if (!existsSync(i.src)) errors.push(`site.webmanifest : icône introuvable ${i.src}`);
  ok("site.webmanifest");
} catch (e) {
  errors.push(`site.webmanifest : JSON invalide (${e.message})`);
}

// 3. Liens et ressources locales des pages HTML + images d'aperçu de partage
const htmlFiles = ["index.html", ...readdirSync("pages").filter((f) => f.endsWith(".html")).map((f) => join("pages", f))];
for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  for (const [, ref] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
    if (/^([a-z]+:|#|\/\/)/i.test(ref)) continue; // URL externe, mailto:, tel:, ancre
    const path = normalize(join(dirname(file), ref.split(/[?#]/)[0]));
    if (!existsSync(path)) errors.push(`${file} : ressource introuvable « ${ref} »`);
  }
  for (const [, url] of html.matchAll(/<meta (?:property|name)="(?:og|twitter):image" content="([^"]+)"/g)) {
    if (!url.startsWith(SITE_URL)) errors.push(`${file} : l'image d'aperçu doit être une URL absolue du site (${url})`);
    else if (!existsSync(url.slice(SITE_URL.length))) errors.push(`${file} : image d'aperçu introuvable ${url}`);
  }
  if (!/<meta property="og:title"/.test(html)) errors.push(`${file} : balise og:title manquante`);
}
ok(`liens et aperçus de partage (${htmlFiles.length} pages)`);

// 4. Templates : ressources présentes, et plan 3D identique à celui du site
{
  for (const dir of TEMPLATE_DIRS) {
    const file = `${dir}/index.html`;
    if (!existsSync(file)) { errors.push(`${file} introuvable`); continue; }
    for (const [, ref] of readFileSync(file, "utf8").matchAll(/\s(?:src|href)="([^"]+)"/g)) {
      if (/^([a-z]+:|#|\/\/)/i.test(ref)) continue;
      if (!existsSync(normalize(join(dirname(file), ref.split(/[?#]/)[0])))) errors.push(`${file} : ressource introuvable « ${ref} »`);
    }
  }
  if (readFileSync("supportLogement/plan3d.js", "utf8") !== readFileSync("js/plan3d.js", "utf8"))
    errors.push("supportLogement/plan3d.js diffère de js/plan3d.js : recopier js/plan3d.js dans le template");
  const data = readFileSync("js/data.js", "utf8");
  for (const [, chemin] of data.matchAll(/(?:demo|vignette): "([^"]+)"/g)) if (!existsSync(chemin)) errors.push(`js/data.js : fichier de template introuvable ${chemin}`);
  ok(`templates (${TEMPLATE_DIRS.length})`);
}

// 5. Version du pied de page présente dans le patchNote
const version = readFileSync("js/data.js", "utf8").match(/version:\s*"([^"]+)"/)?.[1];
if (!version) errors.push("js/data.js : SITE.version manquant");
else if (!new RegExp(`^${version.replace(/\./g, "\\.")}\\b`, "m").test(readFileSync("patchNote.txt", "utf8")))
  errors.push(`patchNote.txt : la version ${version} (js/data.js) n'y est pas décrite`);
else ok(`version ${version} décrite dans le patchNote`);

if (errors.length) {
  console.error("\n✗ " + errors.join("\n✗ "));
  process.exit(1);
}
console.log("\nTout est bon.");
