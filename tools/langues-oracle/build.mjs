// Assemble lang/xx.json (clé = texte français) depuis les fichiers id<TAB>traduction.
import fs from 'fs';
const [,, keysFile, lang, outFile, ...parts] = process.argv;
const keys = JSON.parse(fs.readFileSync(keysFile, 'utf8'));
const tr = new Map();
for (const p of parts) for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
  if (!line.trim()) continue;
  const i = line.indexOf('\t'); const id = +line.slice(0, i); const t = line.slice(i + 1);
  if (!Number.isInteger(id) || id < 0 || id >= keys.length) throw new Error('id invalide ' + line);
  tr.set(id, t);
}
const missing = keys.map((k, i) => i).filter(i => !tr.has(i));
const out = {}; const badPh = [];
keys.forEach((k, i) => {
  if (!tr.has(i)) return;
  const t = tr.get(i);
  const ph = s => (s.match(/\{\d+\}/g) || []).sort().join();
  if (ph(k) !== ph(t)) badPh.push(i);
  if (t !== k) out[k] = t;
});
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(lang, Object.keys(out).length, 'entrées · manquants:', missing.length, missing.slice(0, 20).join(','), '· gabarits faux:', badPh.join(','));
