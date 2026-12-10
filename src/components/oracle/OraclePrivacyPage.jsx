import { Link } from 'react-router-dom'
import OracleContact, { ORACLE_CONTACT_EMAIL } from './OracleContact'
import { useOracleHead } from './useOracleHead'
import OracleLangPicker from './OracleLangPicker'
import './TerreEtCiel.css'
import './OracleCroix.css'
import './OracleHub.css'

/** Politique de confidentialité de Les Cartes de Marc (site + appli Android). */
export default function OraclePrivacyPage() {
  useOracleHead('Confidentialité — Les Cartes de Marc')
  return (
    <div className="tc-root tc-mood-neutral oc-root">
      <div className="tc-backdrop" aria-hidden="true" />
      <header className="tc-header">
        <Link to="/oracle" className="tc-brand oc-brand-link">
          <span className="tc-brand-sigil" aria-hidden="true">☾</span>
          <span className="tc-brand-name">LES CARTES DE MARC</span>
        </Link>
        <OracleLangPicker />
      </header>
      <main className="oh-main op-main">
        <article className="oc-reading op-text">
          <h1>Politique de confidentialité</h1>
          <p className="oc-pay-note">Les Cartes de Marc — site web et application Android. Dernière mise à jour : 10 décembre 2026.</p>

          <h2>En bref</h2>
          <p>
            Pas de compte, pas d’inscription. Nous ne conservons ni vos questions, ni vos tirages, ni vos lectures.
            Votre journal de lectures reste uniquement sur votre appareil.
          </p>

          <h2>Ce qui passe par nos serveurs</h2>
          <p>
            Pour rédiger la lecture complète, votre question et les cartes tirées sont envoyées à notre serveur
            (hébergé par Supabase, dans l’Union européenne), puis à un service tiers d’intelligence artificielle qui
            écrit le texte. Ni notre serveur ni nous ne les enregistrons : la lecture est renvoyée à votre appareil et
            n’est conservée nulle part chez nous.
          </p>
          <p>
            Nous tenons seulement un journal anonyme des déblocages (date, type : vidéo, paiement ou code promo,
            montant, code promo utilisé) et des statistiques de fréquentation anonymes (pays approximatif, déduit du centre de données le plus proche, sans conserver d’adresse IP), sans aucune donnée vous concernant.
          </p>

          <h2>Publicité (application Android)</h2>
          <p>
            L’application affiche des publicités fournies par Google AdMob. Google peut utiliser l’identifiant
            publicitaire de votre appareil et des cookies pour diffuser et mesurer les annonces, personnalisées ou non
            selon votre choix. Au premier lancement, un formulaire vous demande votre consentement ; vous pouvez le
            modifier à tout moment depuis le bouton « Confidentialité des pubs » de l’accueil. Pour vérifier qu’une
            vidéo a bien été regardée, Google transmet à notre serveur un jeton aléatoire, qui ne vous identifie pas.
            En savoir plus :{' '}
            <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer">
              policies.google.com/technologies/ads
            </a>
            .
          </p>

          <h2>Paiement (site web)</h2>
          <p>
            Sur le site, le paiement de 0,99 € est traité par Stripe. Vos données de carte sont saisies directement chez
            Stripe : nous n’y avons jamais accès.
          </p>

          <h2>Sur votre appareil</h2>
          <p>
            Votre journal de lectures, votre préférence « son actif / muet » et la graine de votre carte du jour sont
            enregistrés localement sur votre appareil. Le rappel quotidien de 9 h est une notification locale : rien
            n’est envoyé pour la programmer. Désinstaller l’application ou effacer les données du site supprime tout.
          </p>

          <h2>Enfants</h2>
          <p>Les Cartes de Marc est un divertissement destiné aux adultes et ne s’adresse pas aux moins de 18 ans.</p>

          <h2>Vos droits</h2>
          <p>
            Comme nous ne conservons aucune donnée personnelle, il n’y a rien à consulter, rectifier ou supprimer de
            notre côté. Pour toute question : <a href={`mailto:${ORACLE_CONTACT_EMAIL}`}>{ORACLE_CONTACT_EMAIL}</a>.
          </p>

          <h2>Divertissement</h2>
          <p>
            Les tirages et lectures sont proposés à des fins de divertissement uniquement et ne remplacent pas l’avis
            d’un professionnel (médical, juridique, financier ou autre).
          </p>
        </article>
        <footer className="tc-footer">
          <OracleContact prefix="Contact :" />
        </footer>
      </main>
    </div>
  )
}
