import { useSyncExternalStore } from 'react'

function detectStandalone() {
  if (typeof window === 'undefined') return false
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator?.standalone === true,
  )
}

function detectIosSafari() {
  if (typeof window === 'undefined') return false
  const ua = window.navigator?.userAgent || ''
  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator?.platform === 'MacIntel' && (window.navigator?.maxTouchPoints || 0) > 1)
  if (!isIos) return false
  const lower = ua.toLowerCase()
  return lower.includes('safari') && !/(crios|fxios|edgios|opios)/i.test(lower)
}

const isIosSafari = detectIosSafari()

let state = {
  deferredPrompt: null,
  isStandalone: detectStandalone(),
  iosGuideOpen: false,
}

let snapshot = computeSnapshot()
const listeners = new Set()

function computeSnapshot() {
  return {
    isStandalone: state.isStandalone,
    isIosSafari,
    canInstall: !state.isStandalone && (Boolean(state.deferredPrompt) || isIosSafari),
    iosGuideOpen: state.iosGuideOpen,
  }
}

function updateState(patch) {
  state = { ...state, ...patch }
  snapshot = computeSnapshot()
  listeners.forEach((listener) => listener())
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    updateState({ deferredPrompt: e })
  })

  window.addEventListener('appinstalled', () => {
    updateState({ deferredPrompt: null, isStandalone: true, iosGuideOpen: false })
  })

  const mq = window.matchMedia?.('(display-mode: standalone)')
  mq?.addEventListener?.('change', (e) => {
    updateState({ isStandalone: e.matches })
  })
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return snapshot
}

export async function triggerInstall() {
  if (state.deferredPrompt) {
    const promptEvent = state.deferredPrompt
    updateState({ deferredPrompt: null })
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    return choice?.outcome || 'dismissed'
  }
  if (isIosSafari) {
    updateState({ iosGuideOpen: true })
    return 'ios-guide'
  }
  return 'unavailable'
}

export function closeIosGuide() {
  updateState({ iosGuideOpen: false })
}

export function usePwaInstall() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return {
    ...snap,
    triggerInstall,
    closeIosGuide,
  }
}
