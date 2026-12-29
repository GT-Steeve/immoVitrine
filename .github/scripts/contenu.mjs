// Régénère content/contenu.js à partir de content/contenu.json (après une modification à la main).
// L'administration (admin/) fait la même chose à chaque enregistrement.
//   node .github/scripts/contenu.mjs            → régénère
//   node .github/scripts/contenu.mjs --verifier → vérifie seulement (code 1 si contenu.js n'est pas à jour)
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const json = JSON.parse(readFileSync("content/contenu.json", "utf8"));
const ENTETE = "/* Généré à partir de content/contenu.json (administration ou node .github/scripts/contenu.mjs). Ne pas modifier à la main. */\n";

if (process.argv.includes("--verifier")) {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(readFileSync("content/contenu.js", "utf8") + ";this.C = CONTENU;", ctx);
  if (JSON.stringify(ctx.C) !== JSON.stringify(json)) {
    console.error("content/contenu.js n'est pas à jour : lancer node .github/scripts/contenu.mjs");
    process.exit(1);
  }
} else {
  writeFileSync("content/contenu.js", `${ENTETE}const CONTENU = ${JSON.stringify(json, null, 2)};\n`);
  console.log("content/contenu.js régénéré.");
}
