/**
 * AdminDashboard — Cockpit admin de Mob Y Dick.
 *
 * Remplace l'ancien dropdown 🛠️ Admin par une vraie page :
 *  - "À traiter" : les 4 cartes prioritaires (Commandes, Sponsors,
 *    Affiliations, Messages) avec badge + dernier item en pied de carte
 *  - "Aperçu" : compteurs froids (event count, gallery count, etc.)
 *  - "Gestion" : grille d'accès rapide à TOUS les modules admin
 *
 * Tous les click renvoient au système existant de modals (handleOpenForm),
 * donc rien à toucher côté workflows métier — on remplace seulement la
 * porte d'entrée.
 */
import { useEffect, useState } from 'react'
import './AdminDashboard.css'
import { supabase } from '../supabaseClient'

const formatDateShort = (iso) => {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
  } catch {
    return null
  }
}

const PriorityCard = ({ icon, title, count, latest, accent, onClick, ctaLabel }) => (
  <button
    type="button"
    className={`admin-dash-card admin-dash-priority admin-dash-priority-${accent}`}
    onClick={onClick}
  >
    <div className="admin-dash-priority-top">
      <span className="admin-dash-icon">{icon}</span>
      {count > 0 ? (
        <span className="admin-dash-count-badge">{count}</span>
      ) : (
        <span className="admin-dash-count-badge admin-dash-count-zero">0</span>
      )}
    </div>
    <h3 className="admin-dash-priority-title">{title}</h3>
    {latest ? (
      <div className="admin-dash-priority-latest">
        <span className="admin-dash-latest-label">Dernier :</span>
        <span className="admin-dash-latest-text">{latest.text}</span>
        {latest.date && <span className="admin-dash-latest-date">{latest.date}</span>}
      </div>
    ) : (
      <div className="admin-dash-priority-latest admin-dash-priority-empty">
        Rien en attente 🎉
      </div>
    )}
    <span className="admin-dash-cta">{ctaLabel} →</span>
  </button>
)

const StatTile = ({ icon, value, label }) => (
  <div className="admin-dash-stat">
    <span className="admin-dash-stat-icon">{icon}</span>
    <div className="admin-dash-stat-content">
      <div className="admin-dash-stat-value">{value}</div>
      <div className="admin-dash-stat-label">{label}</div>
    </div>
  </div>
)

const ToolCard = ({ icon, label, count, onClick, accent }) => (
  <button
    type="button"
    className={`admin-dash-tool ${accent ? `admin-dash-tool-${accent}` : ''}`}
    onClick={onClick}
  >
    <span className="admin-dash-tool-icon">{icon}</span>
    <span className="admin-dash-tool-label">{label}</span>
    {typeof count === 'number' && count > 0 && (
      <span className="admin-dash-tool-count">{count}</span>
    )}
  </button>
)


// Lien vers une page du site ou un service externe, présenté comme une carte outil.
const LinkCard = ({ icon, label, sub, href, external = true }) => (
  <a
    className="admin-dash-tool admin-dash-tool-link"
    href={href}
    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
  >
    <span className="admin-dash-tool-icon">{icon}</span>
    <span className="admin-dash-tool-label">{label}</span>
    {sub && <span className="admin-dash-tool-sub">{sub}</span>}
  </a>
)

// Identifiants Play Console de « Les Cartes de Marc » (compte JC69Prod) — pas secrets.
const PLAY_CONSOLE_APP = 'https://play.google.com/console/u/0/developers/8645476973569224896/app/4974539492055020173'
const ORACLE_PACKAGE = 'com.jc69prod.cartesdemarc'
const SUPABASE_PROJECT = 'https://supabase.com/dashboard/project/jmklarbngqkwakogmsec'

const euros = (cents) => ((cents || 0) / 100).toFixed(2).replace('.', ',') + ' €'

// Chiffres clés de l'Oracle (7 derniers jours + depuis le lancement), rafraîchis toutes les minutes.
function useOracleStats() {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    if (!supabase) return undefined
    let alive = true
    const load = async () => {
      const { data, error } = await supabase.rpc('admin_oracle_stats', { p_days: 7 })
      if (alive && !error) setStats(data)
    }
    load()
    const t = setInterval(load, 60000)
    return () => { alive = false; clearInterval(t) }
  }, [])
  return stats
}

export default function AdminDashboard({
  dbOrders: rawOrders,
  dbSponsors: rawSponsors,
  dbAffiliations: rawAffiliations,
  dbContactMessages: rawContact,
  dbEvents: rawEvents,
  dbGallery: rawGallery,
  dbProducts: rawProducts,
  dbTeam: rawTeam,
  dbBikes: rawBikes,
  dbUsers: rawUsers,
  onOpenForm,
  onInitializeDatabase,
  onNavigateHome,
  siteVersion,
}) {
  // Certains states App.jsx démarrent à `null` puis se peuplent — on
  // coalesce ici pour que .filter/.length ne pètent jamais avant le chargement.
  const dbOrders = rawOrders || []
  const dbSponsors = rawSponsors || []
  const dbAffiliations = rawAffiliations || []
  const dbContactMessages = rawContact || []
  const dbEvents = rawEvents || []
  const dbGallery = rawGallery || []
  const dbProducts = rawProducts || []
  const dbTeam = rawTeam || []
  const dbBikes = rawBikes || []
  const dbUsers = rawUsers || []
  // ─── Compteurs à traiter ────────────────────────────────────────
  const pendingOrders = dbOrders.filter(o => o.status === 'En attente de paiement')
  const pendingSponsors = dbSponsors.filter(s => s.status === 'En attente')
  const pendingAffiliations = dbAffiliations.filter(a => a.status === 'pending')
  const pendingContact = dbContactMessages.filter(m => m.status === 'nouveau')
  const pendingPseudos = dbUsers.filter(u => u.display_name_status === 'pending')

  const latestPendingOrder = pendingOrders[0]
  const latestPendingSponsor = pendingSponsors[0]
  const latestPendingAffiliation = pendingAffiliations[0]
  const latestPendingContact = pendingContact[0]
  const latestPendingPseudo = pendingPseudos[0]

  // ─── Stats froides ──────────────────────────────────────────────
  const upcomingEvents = dbEvents.filter(e => {
    if (!e.date) return false
    const d = new Date(e.date)
    return !isNaN(d) && d >= new Date(new Date().toDateString())
  }).length

  const showInitButton = !dbProducts || dbProducts.length === 0

  const oracle = useOracleStats()
  const [oracleOpen, setOracleOpen] = useState(false)
  const oracleLive = (oracle?.live || []).reduce((a, l) => a + (l.visitors || 0), 0)
  const oracleVisitors = (oracle?.countries || []).reduce((a, c) => a + (c.visitors || 0), 0)
  const oracleWeek = (oracle?.unlocks_daily || []).reduce((a, d) => a + d.paid + d.ad + d.free, 0)
  const oracleCountries = (oracle?.countries || []).filter(c => c.iso2 !== '??').length

  return (
    <section className="admin-dashboard">
      <div className="admin-dash-header">
        <div>
          <h1 className="admin-dash-title">
            <span className="admin-dash-title-emoji">🛠️</span> Cockpit Admin
          </h1>
          <p className="admin-dash-subtitle">
            Vue d'ensemble de l'activité Mob Y Dick
            {siteVersion && <span className="admin-dash-version"> · {siteVersion}</span>}
          </p>
        </div>
        <button className="btn btn-ghost admin-dash-back" onClick={onNavigateHome}>
          ← Retour au site
        </button>
      </div>

      {showInitButton && (
        <div className="admin-dash-init-banner">
          <span className="admin-dash-init-icon">🚀</span>
          <div>
            <strong>Première utilisation ?</strong>
            <p>Aucun produit dans la base. Initialise la boutique pour démarrer.</p>
          </div>
          <button className="btn btn-primary" onClick={onInitializeDatabase}>
            Remplir la base
          </button>
        </div>
      )}

      {/* ─── À TRAITER ───────────────────────────────────────────── */}
      <div className="admin-dash-section">
        <div className="admin-dash-section-header">
          <h2>⚡ À traiter</h2>
          <span className="admin-dash-section-meta">
            {pendingOrders.length + pendingSponsors.length + pendingAffiliations.length + pendingContact.length + pendingPseudos.length} item(s) en attente
          </span>
        </div>
        <div className="admin-dash-grid admin-dash-grid-priority">
          <PriorityCard
            icon="✏️"
            title="Pseudos"
            count={pendingPseudos.length}
            accent="red"
            ctaLabel="Voir les pseudos"
            latest={latestPendingPseudo && {
              text: `${latestPendingPseudo.email || '?'} ➔ ${latestPendingPseudo.pending_display_name || '?'}`,
              date: null,
            }}
            onClick={() => onOpenForm('users_admin')}
          />
          <PriorityCard
            icon="📦"
            title="Commandes"
            count={pendingOrders.length}
            accent="orange"
            ctaLabel="Voir les commandes"
            latest={latestPendingOrder && {
              text: `${latestPendingOrder.customer_name || 'Client'} — ${latestPendingOrder.product_name || ''}`.slice(0, 60),
              date: formatDateShort(latestPendingOrder.created_at),
            }}
            onClick={() => onOpenForm('orders')}
          />
          <PriorityCard
            icon="🤝"
            title="Demandes sponsors"
            count={pendingSponsors.length}
            accent="purple"
            ctaLabel="Voir les sponsors"
            latest={latestPendingSponsor && {
              text: `${latestPendingSponsor.name || 'Anonyme'}${latestPendingSponsor.budget ? ' — ' + latestPendingSponsor.budget : ''}`.slice(0, 60),
              date: formatDateShort(latestPendingSponsor.created_at),
            }}
            onClick={() => onOpenForm('sponsors_admin')}
          />
          <PriorityCard
            icon="🏍️"
            title="Affiliations moto"
            count={pendingAffiliations.length}
            accent="blue"
            ctaLabel="Voir les affiliations"
            latest={latestPendingAffiliation && {
              text: `Moto #${latestPendingAffiliation.moto_number || '?'} — ${latestPendingAffiliation.profiles?.display_name || latestPendingAffiliation.profiles?.email || 'User'}`.slice(0, 60),
              date: formatDateShort(latestPendingAffiliation.requested_at),
            }}
            onClick={() => onOpenForm('affiliations_admin')}
          />
          <PriorityCard
            icon="📩"
            title="Messages contact"
            count={pendingContact.length}
            accent="green"
            ctaLabel="Voir la boîte de réception"
            latest={latestPendingContact && {
              text: `${latestPendingContact.email || '?'} (${latestPendingContact.category || 'autre'})`.slice(0, 60),
              date: formatDateShort(latestPendingContact.created_at),
            }}
            onClick={() => onOpenForm('contact_admin')}
          />
        </div>
      </div>

      {/* ─── APERÇU CHIFFRES ─────────────────────────────────────── */}
      <div className="admin-dash-section">
        <div className="admin-dash-section-header">
          <h2>📊 Aperçu</h2>
        </div>
        <div className="admin-dash-stats-grid">
          <StatTile icon="📅" value={upcomingEvents} label="Événements à venir" />
          <StatTile icon="🛍️" value={dbOrders.length} label="Commandes totales" />
          <StatTile icon="👥" value={dbUsers?.length || 0} label="Membres inscrits" />
          <StatTile icon="📸" value={dbGallery?.length || 0} label="Médias galerie" />
        </div>
      </div>

      {/* ─── GESTION DU CONTENU ──────────────────────────────────── */}
      <div className="admin-dash-section">
        <div className="admin-dash-section-header">
          <h2>🗂️ Gestion du contenu</h2>
          <span className="admin-dash-section-meta">Tous les modules d'administration</span>
        </div>
        <div className="admin-dash-grid admin-dash-grid-tools">
          <ToolCard icon="📅" label="Événements" count={dbEvents.length} onClick={() => onOpenForm('event')} />
          <ToolCard icon="📸" label="Galerie" count={dbGallery?.length || 0} onClick={() => onOpenForm('gallery')} />
          <ToolCard icon="🛍️" label="Boutique" count={dbProducts?.length || 0} onClick={() => onOpenForm('product')} />
          <ToolCard icon="👥" label="Équipe" count={dbTeam?.length || 0} onClick={() => onOpenForm('team')} />
          <ToolCard icon="🏍️" label="Motos" count={dbBikes?.length || 0} onClick={() => onOpenForm('bikes_admin')} />
          <ToolCard icon="🔗" label="Réseaux sociaux" onClick={() => onOpenForm('socials')} />
          <ToolCard icon="🎉" label="Emotes & Sons" onClick={() => onOpenForm('emotes_admin')} />
          <ToolCard icon="💬" label="Messages live" onClick={() => onOpenForm('donations_admin')} />
          <ToolCard icon="🧑‍🚀" label="Utilisateurs" count={dbUsers?.length || 0} onClick={() => onOpenForm('users_admin')} />
          <ToolCard icon="🫂" label="Teams Privées" onClick={() => onOpenForm('user_teams_admin')} />
        </div>
      </div>

      {/* ─── ORACLE — LES CARTES DE MARC ─────────────────────────── */}
      <div className={`admin-dash-section admin-dash-oracle ${oracleOpen ? 'is-open' : ''}`}>
        <button
          type="button"
          className="admin-dash-oracle-toggle"
          aria-expanded={oracleOpen}
          aria-controls="admin-oracle-panel"
          onClick={() => setOracleOpen((open) => !open)}
        >
          <div className="admin-dash-oracle-toggle-left">
            <span className="admin-dash-oracle-title">🔮 Oracle — Les Cartes de Marc</span>
            <span className="admin-dash-section-meta">Appli Android + pages /oracle du site</span>
          </div>
          <div className="admin-dash-oracle-toggle-right">
            {oracle && !oracleOpen && (
              <span className="admin-dash-oracle-pill">
                🟢 {oracleLive} · 💶 {euros(oracle.unlocks_total?.cents)}
              </span>
            )}
            <span className="admin-dash-oracle-chevron" aria-hidden="true">▾</span>
          </div>
        </button>

        {oracleOpen && (
          <div id="admin-oracle-panel" className="admin-dash-oracle-body">
            <div className="admin-dash-stats-grid">
              <StatTile icon="🟢" value={oracle ? oracleLive : '…'} label="En ce moment" />
              <StatTile icon="👤" value={oracle ? oracleVisitors : '…'} label="Visiteurs (7 j)" />
              <StatTile icon="🃏" value={oracle ? oracleWeek : '…'} label="Lectures (7 j)" />
              <StatTile icon="🌍" value={oracle ? oracleCountries : '…'} label="Pays (7 j)" />
              <StatTile icon="💶" value={oracle ? euros(oracle.unlocks_total?.cents) : '…'} label={`Ventes · ${oracle?.unlocks_total?.all ?? '…'} lectures au total`} />
            </div>

            <h3 className="admin-dash-subheading">Suivi &amp; réglages</h3>
            <div className="admin-dash-grid admin-dash-grid-tools">
              <LinkCard icon="📊" label="Statistiques en direct" sub="Carte, parcours, ventes" href="/oracle-stats.html" />
              <ToolCard icon="🎟️" label="Codes promo" onClick={() => onOpenForm('oracle_promos_admin')} />
              <LinkCard icon="🧑‍🔬" label="Testeurs (TestersCommunity)" sub="Avancement du test 14 jours" href="https://www.testerscommunity.com/dashboard" />
            </div>

            <h3 className="admin-dash-subheading">Pages de l'Oracle</h3>
            <div className="admin-dash-grid admin-dash-grid-tools">
              <LinkCard icon="🌙" label="Accueil Oracle" href="/oracle" />
              <LinkCard icon="✝️" label="Tirage en croix" sub="Lecture payante" href="/oracle/croix" />
              <LinkCard icon="☀️" label="Carte du jour" href="/oracle/jour" />
              <LinkCard icon="⚖️" label="Oui ou Médite" href="/oracle/oui-medite" />
              <LinkCard icon="📔" label="Journal" href="/oracle/journal" />
              <LinkCard icon="🔐" label="Confidentialité" sub="Lien exigé par Google Play" href="/oracle/confidentialite" />
            </div>

            <h3 className="admin-dash-subheading">Google Play</h3>
            <div className="admin-dash-grid admin-dash-grid-tools">
              <LinkCard icon="🎛️" label="Play Console" sub="Tableau de bord de l'appli" href={`${PLAY_CONSOLE_APP}/app-dashboard`} />
              <LinkCard icon="🧪" label="Tests fermés" sub="Versions & testeurs" href={`${PLAY_CONSOLE_APP}/closed-testing`} />
              <LinkCard icon="📈" label="Statistiques Play" sub="Installations, pays" href={`${PLAY_CONSOLE_APP}/statistics`} />
              <LinkCard icon="💬" label="Retours des testeurs" sub="Commentaires privés" href={`${PLAY_CONSOLE_APP}/user-feedback/beta-feedback`} />
              <LinkCard icon="⭐" label="Avis publics" href={`${PLAY_CONSOLE_APP}/user-feedback/reviews`} />
              <LinkCard icon="🩺" label="Plantages (Vitals)" href={`${PLAY_CONSOLE_APP}/vitals/crashes`} />
              <LinkCard icon="🔗" label="Lien testeurs" sub="À partager" href={`https://play.google.com/apps/testing/${ORACLE_PACKAGE}`} />
              <LinkCard icon="🛒" label="Fiche Play Store" href={`https://play.google.com/store/apps/details?id=${ORACLE_PACKAGE}`} />
            </div>

            <h3 className="admin-dash-subheading">Argent &amp; services</h3>
            <div className="admin-dash-grid admin-dash-grid-tools">
              <LinkCard icon="💳" label="Stripe" sub="Paiements carte (site)" href="https://dashboard.stripe.com/payments" />
              <LinkCard icon="📺" label="AdMob" sub="Revenus des vidéos" href="https://admob.google.com/v2/home" />
              <LinkCard icon="✨" label="Gemini (AI Studio)" sub="Clé & quota des lectures" href="https://aistudio.google.com/" />
              <LinkCard icon="⚙️" label="Fonction serveur" sub="Logs oracle-reading" href={`${SUPABASE_PROJECT}/functions/oracle-reading/logs`} />
              <LinkCard icon="🗄️" label="Base de données" sub="Déblocages & événements" href={`${SUPABASE_PROJECT}/editor`} />
              <LinkCard icon="▲" label="Vercel" sub="Visites du site" href="https://vercel.com/mob-y-dick-s-projects/mob-y-dick/analytics" />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
