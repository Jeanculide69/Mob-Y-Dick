import { useEffect, useRef, useState } from 'react'
import { ORACLE_LANGS, getOracleLang, onOracleLangChange, setOracleLang, startOracleI18n } from './oracleI18n'

/** Choix de la langue de l'Oracle : drapeau + code dans l'en-tête de chaque page, liste au clic. */
export default function OracleLangPicker() {
  const [lang, setLang] = useState(getOracleLang())
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    startOracleI18n()
    return onOracleLangChange(setLang)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const current = ORACLE_LANGS.find((l) => l.code === lang) || ORACLE_LANGS[0]
  return (
    <div className="tc-lang" ref={box} data-no-i18n>
      <button
        type="button"
        className="tc-sound-btn tc-lang-btn"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Langue · Language"
      >
        <span aria-hidden="true">{current.flag}</span>
        <span>{current.code.toUpperCase()}</span>
        <span aria-hidden="true" className="tc-lang-caret">▾</span>
      </button>
      {open && (
        <ul className="tc-lang-menu" role="listbox">
          {ORACLE_LANGS.map((l) => (
            <li key={l.code}>
              <button
                type="button"
                role="option"
                aria-selected={l.code === lang}
                className={l.code === lang ? 'is-active' : ''}
                onClick={() => { setOpen(false); setOracleLang(l.code) }}
              >
                <span aria-hidden="true">{l.flag}</span> {l.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
