import { useEffect, useSyncExternalStore } from 'react'
import {
  holdAmbient,
  isAmbientPlaying,
  isSoundOn,
  releaseAmbient,
  setSoundOn,
  startAmbientLoop,
  subscribeAudio,
} from './oracleAudio'

/**
 * Ambiance sonore de l'oracle, partagée par /oracle, /oracle/oui-medite et /oracle/croix :
 *  - démarre au premier clic ou touche (les navigateurs bloquent la lecture automatique) ;
 *  - continue sans coupure d'une page de l'oracle à l'autre ;
 *  - s'arrête en fondu quand on quitte l'oracle ;
 *  - le choix « Muet » est retenu le temps de l'onglet.
 */
export function useOracleSound() {
  const soundEnabled = useSyncExternalStore(subscribeAudio, isSoundOn, () => true)
  const ambientPlaying = useSyncExternalStore(subscribeAudio, isAmbientPlaying, () => false)

  useEffect(() => {
    holdAmbient()
    const unlock = () => {
      if (isSoundOn() && !isAmbientPlaying()) startAmbientLoop()
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      releaseAmbient()
    }
  }, [])

  return {
    soundEnabled,
    ambientPlaying,
    toggleSound: () => setSoundOn(!isSoundOn()),
  }
}
