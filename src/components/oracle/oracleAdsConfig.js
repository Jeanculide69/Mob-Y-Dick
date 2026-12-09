/**
 * Configuration centralisée des publicités pour l'univers Oracle ("Terre & Ciel" + futur "Oracle Gé").
 *
 * Publisher ID issu de /public/ads.txt : ca-pub-6244816354585064
 *
 * POUR ACTIVER LES VRAIES PUBS GOOGLE ADSENSE SUR CETTE PAGE :
 *   1. Dans votre dashboard Google AdSense, créez vos blocs d'annonces Display
 *      et copiez les vrais identifiants `data-ad-slot` ci-dessous.
 *   2. Passez `ORACLE_ADSENSE_ENABLED` à `true` (ou définissez VITE_ORACLE_ADSENSE=true sur Vercel).
 *   3. Le script AdSense est chargé dynamiquement UNIQUEMENT sur cette page
 *      pour ne jamais impacter les autres écrans du site Mob-Y Dick.
 */

export const ORACLE_ADSENSE_CLIENT = 'ca-pub-6244816354585064'

export const ORACLE_ADSENSE_ENABLED =
  import.meta.env.VITE_ORACLE_ADSENSE === 'true' || false

/**
 * 7 emplacements IAB haute visibilité habillés aux couleurs "Terre & Ciel".
 * Remplacez chaque `adSlot` par l'ID numérique créé dans Google AdSense.
 */
export const ORACLE_AD_SLOTS = {
  topLeaderboard: {
    id: 'top-leaderboard',
    adSlot: '1111111111',
    format: 'horizontal',
    label: 'Bannière Haute · 728×90',
    fallbackTitle: 'Espace Partenaire — Bannière d’ouverture',
    fallbackSubtitle: 'Format Leaderboard 728×90 (Desktop) · 320×50 (Mobile)',
  },
  leftSkyscraper: {
    id: 'left-skyscraper',
    adSlot: '2222222222',
    format: 'vertical',
    label: 'Colonne Gauche · 160×600',
    fallbackTitle: 'Skyscraper Gauche',
    fallbackSubtitle: 'Format 160×600 haute visibilité · Reste visible pendant le tirage',
  },
  rightSkyscraper: {
    id: 'right-skyscraper',
    adSlot: '3333333333',
    format: 'vertical',
    label: 'Colonne Droite · 160×600',
    fallbackTitle: 'Skyscraper Droit',
    fallbackSubtitle: 'Format 160×600 haute visibilité · Encadre l’autel du tirage',
  },
  postDrawBanner: {
    id: 'post-draw-banner',
    adSlot: '4444444444',
    format: 'fluid',
    label: 'Encart Post-Tirage · 468×60 / Natif',
    fallbackTitle: 'Espace Sponsorisé — Instant Révélation',
    fallbackSubtitle: 'Emplacement premium situé juste sous le message de votre carte',
  },
  midRectLeft: {
    id: 'mid-rect-left',
    adSlot: '5555555555',
    format: 'rectangle',
    label: 'Pavé Médian Gauche · 300×250',
    fallbackTitle: 'Pavé Médium Rectangle',
    fallbackSubtitle: 'Format IAB 300×250 · Meilleur taux de clic AdSense',
  },
  midRectRight: {
    id: 'mid-rect-right',
    adSlot: '6666666666',
    format: 'rectangle',
    label: 'Pavé Médian Droit · 300×250',
    fallbackTitle: 'Pavé Médium Rectangle',
    fallbackSubtitle: 'Format IAB 300×250 · Idéal pour annonces Display & Shopping',
  },
  bottomMultiplex: {
    id: 'bottom-multiplex',
    adSlot: '7777777777',
    format: 'autorelaxed',
    label: 'Bandeau Bas de Page · Multiplex / 728×90',
    fallbackTitle: 'Recommandations & Découvertes Partenaires',
    fallbackSubtitle: 'Format Multiplex ou Leaderboard 728×90 en pied de rituel',
  },
  mobileSticky: {
    id: 'mobile-sticky',
    adSlot: '8888888888',
    format: 'horizontal',
    label: 'Ancre Mobile · 320×50',
    fallbackTitle: 'Ancre Mobile 320×50 · Espace Publicitaire',
    fallbackSubtitle: 'Toujours visible sur smartphone (fermable)',
  },
}
