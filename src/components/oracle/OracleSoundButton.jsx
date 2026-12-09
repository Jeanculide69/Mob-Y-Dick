/** Bouton son de l'oracle : égaliseur animé quand l'ambiance joue, « Muet » sinon. */
export default function OracleSoundButton({ soundEnabled, ambientPlaying, onToggle }) {
  return (
    <button
      type="button"
      className={`tc-sound-btn ${ambientPlaying ? 'is-playing' : ''}`}
      onClick={onToggle}
      aria-pressed={soundEnabled}
      title={soundEnabled ? 'Couper l’ambiance sonore' : 'Activer l’ambiance sonore'}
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
    </button>
  )
}
