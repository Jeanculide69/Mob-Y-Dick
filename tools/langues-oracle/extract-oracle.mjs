// Extrait les textes français affichables de l'Oracle (JSX, chaînes, gabarits).
import fs from "fs"; import path from "path"; import { createRequire } from "module";
const root = process.argv[2];
const require = createRequire(path.join(root, "package.json"));
const { parse } = require("@babel/parser");
const files = [
  ...fs.readdirSync(path.join(root, "src/components/oracle")).filter(f => /\.(jsx?|tsx?)$/.test(f)).map(f => "src/components/oracle/" + f),
  "supabase/functions/_shared/oracle/oracleDeck.js", "supabase/functions/_shared/oracle/oracleDraw.js",
  "supabase/functions/_shared/oracle/dailyCard.js", "supabase/functions/oracle-reading/index.ts",
];
const skipFiles = /oracleAudio|CelestialCanvas|oracleAdsConfig|useOracleSound|admobSsv|geminiReading|marcEngine/;
const out = new Map();
const looksText = (s) => {
  const t = s.trim();
  if (t.length < 2 || !/[A-Za-zÀ-ÿ]/.test(t)) return false;
  if (/^[a-z0-9_\-./:#@?=&%]+$/i.test(t) && !/[À-ÿ]/.test(t) && !/^[A-ZÀ-Ý][a-zà-ÿ]+$/.test(t)) return false; // ids, classes, chemins
  if (/^(https?:|\/|\.\/|data:|#|rgba?\(|var\(|M\d|[0-9.]+(px|rem|em|%|s|ms)\b)/.test(t)) return false;
  if (/^[a-z][a-zA-Z0-9]*$/.test(t)) return false; // identifiants
  if (/^(oc|tc|oh|oj|op)-/.test(t)) return false;
  return true;
};
const add = (s, kind, file) => { const t = s.replace(/\s+/g, " ").trim(); if (looksText(t)) { if (!out.has(t)) out.set(t, { kind, files: new Set() }); out.get(t).files.add(path.basename(file)); } };
function walk(node, parent, file, key) {
  if (!node || typeof node.type !== "string") return;
  if (node.type === "ImportDeclaration" || node.type === "ExportAllDeclaration") return;
  if (node.type === "JSXAttribute" && ["className", "to", "href", "src", "key", "id", "role", "type", "rel", "target", "style", "viewBox", "d", "fill", "stroke"].includes(node.name?.name)) return;
  if (node.type === "CallExpression" && /console|require|import|querySelector|getElementById|classList|addEventListener|getItem|setItem|removeItem|test|match|replace|split|startsWith|endsWith|includes|from|eq|select|order|rpc|invoke|get|setProperty/.test(node.callee?.property?.name || node.callee?.name || "")) {
    if (!/^(includes)$/.test(node.callee?.property?.name || "")) { walk(node.callee, node, file); return; }
  }
  if (node.type === "StringLiteral") add(node.value, "text", file);
  if (node.type === "JSXText") add(node.value, "text", file);
  if (node.type === "TemplateLiteral") {
    const parts = node.quasis.map(q => q.value.cooked ?? q.value.raw);
    if (node.expressions.length === 0) add(parts[0], "text", file);
    else {
      let pat = ""; parts.forEach((p, i) => { pat += p; if (i < node.expressions.length) pat += "{" + i + "}"; });
      if (/[A-Za-zÀ-ÿ]{3,}/.test(parts.join(""))) add(pat, "pattern", file);
      parts.forEach(p => add(p, "fragment", file));
    }
  }
  for (const k of Object.keys(node)) {
    if (["loc", "start", "end", "leadingComments", "trailingComments", "innerComments", "extra"].includes(k)) continue;
    const v = node[k];
    if (k === "key" && node.type === "ObjectProperty") continue; // clés d'objet
    if (Array.isArray(v)) v.forEach(c => walk(c, node, file)); else if (v && typeof v === "object") walk(v, node, file);
  }
}
for (const f of files) {
  if (skipFiles.test(f)) continue;
  const src = fs.readFileSync(path.join(root, f), "utf8");
  const ast = parse(src, { sourceType: "module", plugins: ["jsx", "typescript"], errorRecovery: true });
  walk(ast.program, null, f);
}
const list = [...out.entries()].map(([s, v]) => ({ s, kind: v.kind, files: [...v.files] }));
fs.writeFileSync(process.argv[3], JSON.stringify(list, null, 1));
console.log(list.length, "textes ;", list.filter(x => x.kind === "pattern").length, "gabarits ;", list.reduce((a, x) => a + x.s.length, 0), "caractères");
const byFile = {}; list.forEach(x => x.files.forEach(f => byFile[f] = (byFile[f] || 0) + 1)); console.log(byFile);
