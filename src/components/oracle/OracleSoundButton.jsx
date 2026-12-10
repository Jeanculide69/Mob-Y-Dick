import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import OracleLangPicker from './OracleLangPicker'
import {
  AMBIENT_TRACKS,
  getActiveTrackId,
  getAmbientMode,
  setAmbientMode,
  subscribeAudio,
} from './oracleAudio'

const TRACK_ICONS = {
  'voyage-zen': '✦',
  'lofi-mystique': '☾',
}

/** Bouton son de l'oracle : égaliseur animé quand l'ambiance joue, menu de choix de piste ou « Muet ». */
export default function OracleSoundButton({ soundEnabled, ambientPlaying, onToggle }) {
  const ambientMode = useSyncExternalStore(subscribeAudio, getAmbientMode, () => 'auto')
  const activeTrackId = useSyncExternalStore(subscribeAudio, getActiveTrackId, () => AMBIENT_TRACKS[0].id)
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const closePointer = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false)
    }
    const closeKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closePointer)
    document.addEventListener('keydown', closeKey)
    return () => {
      document.removeEventListener('pointerdown', closePointer)
      document.removeEventListener('keydown', closeKey)
    }
  }, [open])

  const handleMainClick = () => {
    if (!soundEnabled) {
      setOpen(false)
      onToggle()
      return
    }
    setOpen((v) => !v)
  }

  return (
    <div className="tc-header-tools">
      <OracleLangPicker />
      <div className="tc-sound-wrap" ref={box}>
        <button
          type="button"
          className={`tc-sound-btn ${ambientPlaying ? 'is-playing' : ''}`}
          onClick={handleMainClick}
          aria-pressed={soundEnabled}
          aria-haspopup={soundEnabled ? 'listbox' : undefined}
          aria-expanded={soundEnabled ? open : undefined}
          title={soundEnabled ? 'Choisir l’ambiance sonore' : 'Activer l’ambiance sonore'}
        >
          {ambientPlaying ? (
            <span className="tc-eq-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          ) : (
            <span aria-hidden="true">{soundEnabled ? '♪' : '✕'}</span>
          )}
          <span>{soundEnabled ? (ambientPlaying ? 'Ambiance' : 'Son actif') : 'Muet'}</span>
          {soundEnabled && <span aria-hidden="true" className="tc-lang-caret">▾</span>}
        </button>

        {soundEnabled && open && (
          <ul className="tc-lang-menu tc-sound-menu" role="listbox">
            {AMBIENT_TRACKS.map((track) => {
              const isSelected = ambientMode === track.id
              const isPlayingThis = ambientPlaying && activeTrackId === track.id
              return (
                <li key={track.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={isSelected ? 'is-active' : ''}
                    onClick={() => { setOpen(false); setAmbientMode(track.id) }}
                  >
                    <span aria-hidden="true">{TRACK_ICONS[track.id] || '♪'}</span>
                    <span data-no-i18n>{track.label}</span>
                    {isPlayingThis && <span className="tc-sound-playing-dot" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
            <li>
              <button
                type="button"
                role="option"
                aria-selected={ambientMode === 'auto'}
                className={ambientMode === 'auto' ? 'is-active' : ''}
                onClick={() => { setOpen(false); setAmbientMode('auto') }}
              >
                <span aria-hidden="true">↻</span>
                <span>Alterner les deux</span>
              </button>
            </li>
            <li className="tc-sound-menu-sep" role="separator" />
            <li>
              <button
                type="button"
                className="tc-sound-mute-item"
                onClick={() => { setOpen(false); onToggle() }}
              >
                <span aria-hidden="true">✕</span>
                <span>Couper le son</span>
              </button>
            </li>
          </ul>
        )}
      </div>
    </div>
  )
}
