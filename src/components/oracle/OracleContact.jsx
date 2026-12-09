export const ORACLE_CONTACT_EMAIL = 'jc69prod@gmail.com'

/** Ligne de contact affichée en pied des pages de l'oracle. */
export default function OracleContact({ prefix = 'Une question, un souci avec votre lecture ?' }) {
  return (
    <p className="oc-contact">
      {prefix} <a href={`mailto:${ORACLE_CONTACT_EMAIL}`}>{ORACLE_CONTACT_EMAIL}</a>
    </p>
  )
}
