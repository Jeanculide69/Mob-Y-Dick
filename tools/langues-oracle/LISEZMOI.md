# Langues de l'Oracle (Les Cartes de Marc)

Le code reste en français. `src/components/oracle/oracleI18n.js` traduit à l'affichage tout texte des pages `.tc-root` à partir de `src/components/oracle/lang/<code>.json` (clé = texte français). Le sélecteur est `OracleLangPicker.jsx` (à côté du bouton son).

- `oracle-keys.json` : textes français (l'indice sert d'identifiant ; ne jamais réordonner, ajouter à la fin).
- `oracle-<langue>-*.tsv` : traductions « indice<TAB>texte ».
- `node build.mjs oracle-keys.json <code> src/components/oracle/lang/<code>.json <fichiers .tsv…>` : régénère un dictionnaire.
- `extract-oracle.mjs <dossier du site> <sortie.json>` : ré-extrait les textes pour repérer les nouveaux.

La lecture de Marc est rédigée par Gemini dans la langue choisie (paramètre `lang` envoyé à `oracle-reading`).
