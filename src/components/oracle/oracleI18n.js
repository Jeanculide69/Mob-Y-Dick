/**
 * Langues de l'Oracle (site + appli Android).
 *
 * Le code et les textes restent écrits en français : chaque texte AFFICHÉ dans une page
 * de l'Oracle (.tc-root) est remplacé à la volée par sa traduction, sans toucher aux composants.
 * Ordre de recherche : texte exact → gabarit avec « {0} » → fragments connus (phrases composées).
 * Les dictionnaires (./lang/xx.json, clé = texte français) ne sont chargés que pour la langue choisie.
 * Une zone marquée data-no-i18n (lecture rédigée par l'IA, journal) n'est jamais modifiée.
 */
import { useSyncExternalStore } from 'react'

export const ORACLE_LANGS = [
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt', name: 'Português', flag: '🇧🇷' },
]
const STORAGE_KEY = 'oracle-lang'
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt']
const loaders = import.meta.glob('./lang/*.json')

const supported = (c) => ORACLE_LANGS.some((l) => l.code === c)
function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && supported(saved)) return saved
  } catch { /* stockage indisponible */ }
  const nav = typeof navigator !== 'undefined' ? (navigator.languages?.[0] || navigator.language || 'fr') : 'fr'
  const code = nav.slice(0, 2).toLowerCase()
  return supported(code) ? code : 'en'
}

let lang = initialLang()
let dict = null // Map français → traduction (null = français)
let patterns = []
let fragRe = null
let cache = new Map()
let ready = lang === 'fr' ? Promise.resolve() : load()
const listeners = new Set()
const textSrc = new WeakMap() // nœud texte → { src, out }
const attrSrc = new WeakMap() // élément → { attr: { src, out } }

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

let upper = new Map() // MAJUSCULES (noms de cartes en capitales sur les illustrations)

function prepare(entries) {
  dict = new Map(entries)
  upper = new Map(entries.filter(([, out]) => out).map(([fr, out]) => [fr.toLocaleUpperCase('fr'), out.toLocaleUpperCase()]))
  patterns = []
  const frags = []
  for (const [fr, out] of entries) {
    if (!out) continue
    if (/\{\d+\}/.test(fr)) {
      const order = [...fr.matchAll(/\{(\d+)\}/g)].map((m) => +m[1])
      const re = new RegExp('^' + escapeRe(fr).replace(/\\\{\d+\\\}/g, '(.+?)') + '$')
      patterns.push({ re, order, out })
    } else if (fr.length >= 6 && /[\s’'«»:,.]/.test(fr)) {
      frags.push(fr)
    }
  }
  frags.sort((a, b) => b.length - a.length)
  fragRe = frags.length ? new RegExp(frags.map(escapeRe).join('|'), 'g') : null
  cache = new Map()
}

async function load() {
  const loader = loaders[`./lang/${lang}.json`]
  if (!loader) { dict = null; return }
  const mod = await loader()
  prepare(Object.entries(mod.default || mod))
}

/** Traduit un texte français (renvoie le texte tel quel s'il est inconnu ou si la langue est le français). */
export function tr(text) {
  if (!dict || text == null) return text
  const s = String(text)
  if (cache.has(s)) return cache.get(s)
  const res = translateCore(s)
  if (cache.size > 4000) cache.clear()
  cache.set(s, res)
  return res
}

function translateCore(s) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)
  const [, lead, core, trail] = m
  if (!core || !/[A-Za-zÀ-ÿ]/.test(core)) return s
  if (dict.has(core)) return lead + dict.get(core) + trail
  if (core.includes('\n')) return lead + core.split('\n').map(tr).join('\n') + trail
  if (core.includes(' · ')) {
    const parts = core.split(' · ')
    const outs = parts.map(tr)
    if (outs.some((o, i) => o !== parts[i])) return lead + outs.join(' · ') + trail
  }
  // Texte entouré de symboles décoratifs (« ✦ … ✦ », « ❀ … ❀ ») ou écrit en capitales.
  const deco = /^([^A-Za-zÀ-ÿ0-9]*)([\s\S]*?[A-Za-zÀ-ÿ0-9.…!?)])([^A-Za-zÀ-ÿ0-9]*)$/.exec(core)
  if (deco) {
    const [, pre, inner, post] = deco
    if ((pre || post) && dict.has(inner)) return lead + pre + dict.get(inner) + post + trail
    if (inner === inner.toLocaleUpperCase('fr') && upper.has(inner)) return lead + pre + upper.get(inner) + post + trail
  }
  for (const p of patterns) {
    const g = p.re.exec(core)
    if (g) {
      let out = p.out
      p.order.forEach((n, i) => { out = out.split(`{${n}}`).join(tr(g[i + 1])) })
      return lead + out + trail
    }
  }
  if (fragRe) {
    const out = core.replace(fragRe, (f) => dict.get(f) ?? f)
    if (out !== core) return lead + out + trail
  }
  return s
}

export const getOracleLang = () => lang
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', de: 'de-DE', pt: 'pt-BR' }
/** Locale pour les dates (toLocaleDateString). */
export const oracleLocale = () => LOCALES[lang] || 'fr-FR'
/** Re-rendu d'un composant quand la langue change (dates, textes calculés). */
export function useOracleLang() {
  return useSyncExternalStore(onOracleLangChange, getOracleLang, getOracleLang)
}
export const onOracleLangChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
/** Langue envoyée au serveur pour que la lecture de Marc soit rédigée dans la bonne langue. */
export const oracleLangName = () => ORACLE_LANGS.find((l) => l.code === lang)?.name || 'Français'

export async function setOracleLang(code) {
  if (!supported(code) || code === lang) return
  lang = code
  try { localStorage.setItem(STORAGE_KEY, code) } catch { /* stockage indisponible */ }
  if (code === 'fr') { dict = null; patterns = []; fragRe = null; cache = new Map() } else { ready = load(); await ready }
  document.documentElement.lang = code
  retranslateAll()
  listeners.forEach((fn) => fn(code))
}

// ─── Branchement sur la page ───────────────────────────────────────
const inScope = (el) => el && el.closest && el.closest('.tc-root') && !el.closest('[data-no-i18n], textarea, input, [contenteditable="true"]')

function applyText(node) {
  const parent = node.parentElement
  if (!inScope(parent)) return
  const value = node.nodeValue
  const known = textSrc.get(node)
  const src = known && value === known.out ? known.src : value
  const out = tr(src)
  textSrc.set(node, { src, out })
  if (out !== value) node.nodeValue = out
}

// Attributs (placeholder, title…) : traduits aussi sur les champs de saisie, mais jamais leur contenu.
const inScopeAttr = (el) => el && el.closest && el.closest('.tc-root') && !el.closest('[data-no-i18n]')

function applyAttrs(el) {
  if (!inScopeAttr(el)) return
  let rec = attrSrc.get(el)
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue
    const value = el.getAttribute(a)
    const known = rec?.[a]
    const src = known && value === known.out ? known.src : value
    const out = tr(src)
    rec = rec || {}
    rec[a] = { src, out }
    if (out !== value) el.setAttribute(a, out)
  }
  if (rec) attrSrc.set(el, rec)
}

function applyTree(root) {
  if (root.nodeType === Node.TEXT_NODE) { applyText(root); return }
  if (root.nodeType !== Node.ELEMENT_NODE) return
  applyAttrs(root)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let n = walker.nextNode()
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) applyText(n)
    else applyAttrs(n)
    n = walker.nextNode()
  }
}

function retranslateAll() {
  document.querySelectorAll('.tc-root').forEach(applyTree)
  if (titleSrc) document.title = tr(titleSrc)
}

let observer = null
let titleSrc = null
/** Démarre la traduction automatique (idempotent). Appelé par le sélecteur de langue. */
export function startOracleI18n() {
  if (observer || typeof document === 'undefined') return
  document.documentElement.lang = lang
  observer = new MutationObserver((muts) => {
    if (!dict) return
    for (const m of muts) {
      if (m.type === 'characterData') applyText(m.target)
      else if (m.type === 'attributes') applyAttrs(m.target)
      else m.addedNodes.forEach(applyTree)
    }
  })
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
  ready.then(retranslateAll)
}

/** Titre d'onglet traduit (useOracleHead). */
export function setOracleTitle(title) {
  titleSrc = title
  document.title = tr(title)
}
