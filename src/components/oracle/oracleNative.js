/**
 * Fonctions propres à l'appli Android (AdMob, notifications, barre d'état).
 * Les plugins Capacitor sont chargés à la demande : sur le site web, rien
 * de tout cela n'est téléchargé ni exécuté.
 */
import { callOracle } from './oracleClient'
import { isNativeApp } from './oraclePlatform'
import { tr } from './oracleI18n'

// Identifiants AdMob de l'appli « Les Cartes de Marc » (compte AdMob JC69Prod).
// Ils ne sont pas secrets : ils sont lisibles dans toute appli publiée.
// Pour forcer les blocs de TEST de Google : VITE_ADMOB_TEST=1 npm run build:app
// (les émulateurs reçoivent de toute façon des annonces de test).
const REAL_REWARDED = 'ca-app-pub-6244816354585064/2968453738'
const REAL_BANNER = 'ca-app-pub-6244816354585064/7238871231'
const TEST_REWARDED = 'ca-app-pub-3940256099942544/5224354917'
const TEST_BANNER = 'ca-app-pub-3940256099942544/6300978111'
const FORCE_TEST = import.meta.env.VITE_ADMOB_TEST === '1'
export const ADMOB_REWARDED_ID = FORCE_TEST ? TEST_REWARDED : REAL_REWARDED
export const ADMOB_BANNER_ID = FORCE_TEST ? TEST_BANNER : REAL_BANNER
const ADS_TESTING = ADMOB_REWARDED_ID === TEST_REWARDED

let admobReady = null

/** Initialise AdMob une seule fois, avec le formulaire de consentement RGPD (UMP) si nécessaire. */
export function initAdMob() {
  if (!isNativeApp()) return Promise.resolve(false)
  if (!admobReady) {
    admobReady = (async () => {
      const { AdMob, AdmobConsentStatus } = await import('@capacitor-community/admob')
      await AdMob.initialize({ initializeForTesting: ADS_TESTING })
      try {
        const info = await AdMob.requestConsentInfo()
        if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
          await AdMob.showConsentForm()
        }
      } catch (err) {
        console.warn('[admob] consentement :', err)
      }
      return true
    })().catch((err) => {
      admobReady = null
      console.warn('[admob] initialisation :', err)
      return false
    })
  }
  return admobReady
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Montre une pub récompensée puis débloque la lecture.
 * Le serveur n'accepte le déblocage que si Google confirme la pub (SSV).
 * @param {(status: string) => void} onStatus  messages d'étape pour l'interface
 */
export async function unlockWithRewardedAd({ draw, question, onStatus }) {
  const ok = await initAdMob()
  if (!ok) throw new Error('Les pubs ne sont pas disponibles pour le moment.')
  const { AdMob } = await import('@capacitor-community/admob')

  onStatus?.('Préparation de la vidéo…')
  const { nonce } = await callOracle({ action: 'ad-start' })
  await AdMob.prepareRewardVideoAd({
    adId: ADMOB_REWARDED_ID,
    isTesting: ADS_TESTING,
    ssv: { customData: nonce },
  })
  onStatus?.('Vidéo en cours…')
  const reward = await AdMob.showRewardVideoAd()
  if (!reward) throw new Error('La vidéo n’a pas été regardée jusqu’au bout.')

  // Google confirme la récompense à notre serveur en quelques secondes.
  onStatus?.('Marc se concentre…')
  for (let attempt = 0; attempt < 12; attempt++) {
    const res = await callOracle({ action: 'unlock-ad', nonce, draw, question })
    if (res?.ok) return res.reading
    await sleep(attempt < 4 ? 1500 : 3000)
  }
  const err = new Error('La confirmation de la pub tarde à arriver. Réessayez dans un instant : votre pub est bien comptée.')
  err.nonce = nonce
  throw err
}

/** Réessaie un déblocage dont la confirmation était en retard. */
export async function retryAdUnlock({ nonce, draw, question }) {
  const res = await callOracle({ action: 'unlock-ad', nonce, draw, question })
  if (res?.ok) return res.reading
  throw new Error('La confirmation n’est pas encore arrivée. Réessayez dans quelques secondes.')
}

// ─── Achats intégrés Google Play (0,99 € sans publicité) ───
export const PLAY_PRODUCT_ID = 'lecture_marc'

async function getPlayBilling() {
  const { registerPlugin } = await import('@capacitor/core')
  return registerPlugin('PlayBilling')
}

/** Retourne les infos Google Play du produit (prix localisé ex. "0,99 €"). */
export async function getPlayProductInfo() {
  if (!isNativeApp()) return { available: false }
  try {
    const PlayBilling = await getPlayBilling()
    return await PlayBilling.getProduct({ productId: PLAY_PRODUCT_ID })
  } catch {
    return { available: false }
  }
}

/**
 * Débloque la lecture via un achat intégré Google Play (0,99 € consommable).
 * Consomme le jeton uniquement après confirmation de la lecture par le serveur,
 * et récupère automatiquement un éventuel achat interrompu avant d'en lancer un nouveau.
 */
export async function unlockWithPlayBilling({ draw, question, onStatus }) {
  if (!isNativeApp()) throw new Error('Achat Google Play disponible uniquement dans l’application.')
  const PlayBilling = await getPlayBilling()

  onStatus?.('Connexion à Google Play…')
  // 1. Récupère un éventuel achat déjà payé mais non consommé (ex. coupure réseau)
  let purchase = null
  try {
    const pending = await PlayBilling.getPendingPurchase({ productId: PLAY_PRODUCT_ID })
    if (pending?.found && pending.purchaseToken) {
      purchase = pending
    }
  } catch {
    // ignore et poursuit vers un nouvel achat
  }

  // 2. Sinon ouvre la feuille officielle de paiement Google Play
  if (!purchase) {
    purchase = await PlayBilling.purchase({ productId: PLAY_PRODUCT_ID })
  }
  if (!purchase?.purchaseToken) {
    throw new Error('Paiement Google Play non confirmé.')
  }

  // 3. Débloque la lecture côté serveur (anti-rejeu par hash du jeton)
  onStatus?.('Marc se concentre…')
  const res = await callOracle({
    action: 'unlock-play',
    purchaseToken: purchase.purchaseToken,
    productId: purchase.productId || PLAY_PRODUCT_ID,
    orderId: purchase.orderId || '',
    draw,
    question,
  })
  if (!res?.ok || !res.reading) {
    throw new Error('Impossible de débloquer la lecture après paiement.')
  }

  // 4. Consomme l'achat pour permettre les prochains tirages
  try {
    await PlayBilling.consume({ purchaseToken: purchase.purchaseToken })
  } catch (err) {
    console.warn('[play-billing] consume warning:', err)
  }

  return res.reading
}

/** Le formulaire « Confidentialité des pubs » doit être accessible (RGPD) quand Google le demande. */
export async function privacyOptionsRequired() {
  if (!(await initAdMob())) return false
  const { AdMob } = await import('@capacitor-community/admob')
  try {
    const info = await AdMob.requestConsentInfo()
    return info.privacyOptionsRequirementStatus === 'REQUIRED'
  } catch {
    return false
  }
}

export async function showAdPrivacyOptions() {
  const { AdMob } = await import('@capacitor-community/admob')
  await AdMob.showPrivacyOptionsForm()
}

// ─── Bannière discrète (accueil uniquement) ───
export async function showHomeBanner() {
  if (!(await initAdMob())) return
  const { AdMob, BannerAdPosition, BannerAdSize } = await import('@capacitor-community/admob')
  try {
    await AdMob.showBanner({
      adId: ADMOB_BANNER_ID,
      isTesting: ADS_TESTING,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
    })
  } catch (err) {
    console.warn('[admob] bannière :', err)
  }
}

export async function hideHomeBanner() {
  if (!isNativeApp()) return
  const { AdMob } = await import('@capacitor-community/admob')
  try {
    await AdMob.removeBanner()
  } catch {
    /* pas de bannière affichée */
  }
}

// ─── Notification quotidienne de la carte du jour ───
const DAILY_ID = 9001

export async function getDailyReminder() {
  if (!isNativeApp()) return false
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  const { notifications } = await LocalNotifications.getPending()
  return notifications.some((n) => n.id === DAILY_ID)
}

export async function setDailyReminder(enabled, hour = 9) {
  if (!isNativeApp()) return false
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  await LocalNotifications.cancel({ notifications: [{ id: DAILY_ID }] }).catch(() => {})
  if (!enabled) return false
  const perm = await LocalNotifications.requestPermissions()
  if (perm.display !== 'granted') return false
  await LocalNotifications.schedule({
    notifications: [
      {
        id: DAILY_ID,
        title: tr('Votre carte du jour vous attend ☾'),
        body: tr('Marc a tiré une carte pour vous. Découvrez son message.'),
        // Alarme « non exacte » : pas besoin de la permission spéciale SCHEDULE_EXACT_ALARM
        // (Android 12+) ; un rappel à quelques minutes près suffit pour 9 h.
        schedule: { on: { hour, minute: 0 } },
        isExactNotification: false,
        extra: { route: '/oracle/jour' },
      },
    ],
  })
  return true
}

/** Réglages de l'appli au démarrage : barre d'état, bouton retour, clic sur la notification. */
export async function setupNativeShell(navigate) {
  if (!isNativeApp()) return
  const [{ StatusBar, Style }, { App }, { LocalNotifications }, { SplashScreen }] = await Promise.all([
    import('@capacitor/status-bar'),
    import('@capacitor/app'),
    import('@capacitor/local-notifications'),
    import('@capacitor/splash-screen'),
  ])
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
  StatusBar.setBackgroundColor({ color: '#091324' }).catch(() => {})
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else App.exitApp()
  })
  LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const route = event.notification?.extra?.route
    if (route) navigate(route)
  })
  SplashScreen.hide().catch(() => {})
  initAdMob()
}
