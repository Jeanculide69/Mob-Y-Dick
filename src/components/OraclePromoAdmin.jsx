/**
 * OraclePromoAdmin — Codes promo de l'Oracle Terre & Ciel (Les Cartes de Marc).
 *
 * - Créer un code : réduction en % (100 % = lecture offerte), nombre
 *   d'utilisations max, date de fin, note interne.
 * - Activer / désactiver, supprimer, voir le compteur d'utilisations.
 * - Statistiques anonymes : lectures débloquées, payées, offertes, recette.
 *
 * Tables : oracle_promo_codes, oracle_unlocks (cf. migration v41).
 * RLS : réservé à role='admin'.
 */
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import './OraclePromoAdmin.css'

const EMPTY_FORM = { code: '', discount: 100, maxUses: '', expiresAt: '', note: '' }

const fmtDate = (iso) => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch {
    return iso
  }
}

const euros = (cents) => (cents / 100).toFixed(2).replace('.', ',') + ' €'

function statusOf(code) {
  if (!code.is_active) return { label: 'Désactivé', cls: 'off' }
  if (code.expires_at && new Date(code.expires_at) <= new Date()) return { label: 'Expiré', cls: 'off' }
  if (code.max_uses != null && code.uses_count >= code.max_uses) return { label: 'Épuisé', cls: 'off' }
  return { label: 'Actif', cls: 'on' }
}

async function fetchAll() {
  const [codesRes, unlocksRes] = await Promise.all([
    supabase.from('oracle_promo_codes').select('*').order('created_at', { ascending: false }),
    supabase
      .from('oracle_unlocks')
      .select('id, created_at, kind, amount_cents, promo_code')
      .order('created_at', { ascending: false })
      .limit(1000),
  ])
  const since = Date.now() - 30 * 86400000
  return {
    codes: codesRes.data || [],
    unlocks: (unlocksRes.data || []).map((u) => ({ ...u, recent: new Date(u.created_at).getTime() >= since })),
    error: codesRes.error?.message || unlocksRes.error?.message || '',
  }
}

export default function OraclePromoAdmin() {
  const [codes, setCodes] = useState([])
  const [unlocks, setUnlocks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [copiedCode, setCopiedCode] = useState('')

  const reload = () =>
    fetchAll().then((r) => {
      setCodes(r.codes)
      setUnlocks(r.unlocks)
      setError(r.error)
      setLoading(false)
    })

  useEffect(() => {
    let alive = true
    fetchAll().then((r) => {
      if (!alive) return
      setCodes(r.codes)
      setUnlocks(r.unlocks)
      setError(r.error)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  const stats = useMemo(() => {
    const paid = unlocks.filter((u) => u.kind === 'paid')
    const free = unlocks.filter((u) => u.kind === 'free')
    return {
      total: unlocks.length,
      paid: paid.length,
      free: free.length,
      revenue: paid.reduce((s, u) => s + (u.amount_cents || 0), 0),
      last30: unlocks.filter((u) => u.recent).length,
    }
  }, [unlocks])

  const copyCode = async (code) => {
    try {
      await navigator.clipboard?.writeText(code)
      setCopiedCode(code)
      setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? '' : prev))
      }, 1500)
    } catch {
      // Clipboard indisponible (HTTP local ou permission refusée)
    }
  }

  const createCode = async (e) => {
    e.preventDefault()
    const code = form.code.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      setFormError('Le code doit faire 3 à 32 caractères : lettres, chiffres, - ou _ (sans espace ni accent).')
      return
    }
    const discount = Number(form.discount)
    if (!Number.isInteger(discount) || discount < 1 || discount > 100) {
      setFormError('La réduction doit être un nombre entier entre 1 et 100 %.')
      return
    }
    const maxUses = form.maxUses === '' ? null : Number(form.maxUses)
    if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) {
      setFormError('Le nombre d’utilisations doit être un entier positif (ou vide pour illimité).')
      return
    }
    setSaving(true)
    setFormError('')
    const { data: auth } = await supabase.auth.getUser()
    const { error: insErr } = await supabase.from('oracle_promo_codes').insert({
      code,
      discount_percent: discount,
      max_uses: maxUses,
      expires_at: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null,
      note: form.note.trim() || null,
      created_by: auth?.user?.id || null,
    })
    setSaving(false)
    if (insErr) {
      setFormError(insErr.code === '23505' ? `Le code ${code} existe déjà.` : insErr.message)
      return
    }
    setForm(EMPTY_FORM)
    reload()
  }

  const toggleActive = async (c) => {
    const { error: upErr } = await supabase
      .from('oracle_promo_codes')
      .update({ is_active: !c.is_active })
      .eq('code', c.code)
    if (upErr) setError(upErr.message)
    reload()
  }

  const removeCode = async (c) => {
    if (!window.confirm(`Supprimer définitivement le code ${c.code} ? (Les stats déjà enregistrées sont conservées, sans le nom du code.)`)) return
    const { error: delErr } = await supabase.from('oracle_promo_codes').delete().eq('code', c.code)
    if (delErr) setError(delErr.message)
    reload()
  }

  return (
    <div className="opa">
      <p className="opa-intro">
        Lecture complète de Marc : <strong>0,99 €</strong>. Un code à <strong>100 %</strong> offre la
        lecture ; une réduction partielle baisse le prix (minimum Stripe : 0,50 €). Page :{' '}
        <a href="/oracle" target="_blank" rel="noreferrer">/oracle</a>
      </p>

      <div className="opa-stats">
        <div><strong>{stats.total}</strong><span>lectures débloquées</span></div>
        <div><strong>{stats.paid}</strong><span>payées</span></div>
        <div><strong>{stats.free}</strong><span>offertes (code 100 %)</span></div>
        <div><strong>{euros(stats.revenue)}</strong><span>encaissé (brut)</span></div>
        <div><strong>{stats.last30}</strong><span>sur 30 jours</span></div>
      </div>

      {error && <p className="opa-error" role="alert">{error}</p>}

      <div className="opa-section">
        <h3 className="opa-list-title">🎟️ Codes ({codes.length})</h3>
        {loading ? (
          <p className="opa-muted">Chargement…</p>
        ) : codes.length === 0 ? (
          <p className="opa-muted">
            Aucun code. Si la liste reste vide alors que TEST26 devrait exister, la migration v41 n’a pas encore été
            appliquée sur la base.
          </p>
        ) : (
          <div className="opa-table-wrap">
            <table className="opa-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Réduction</th>
                  <th>Utilisations</th>
                  <th>Fin</th>
                  <th>Statut</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => {
                  const st = statusOf(c)
                  return (
                    <tr key={c.code}>
                      <td className="opa-code" data-label="Code">
                        <button
                          type="button"
                          className="opa-code-btn"
                          onClick={() => copyCode(c.code)}
                          title="Cliquer pour copier le code"
                        >
                          <span>{c.code}</span>
                          <span className="opa-code-copy">{copiedCode === c.code ? '✓ Copié' : '📋'}</span>
                        </button>
                      </td>
                      <td data-label="Réduction">{c.discount_percent === 100 ? 'Offert' : `−${c.discount_percent} %`}</td>
                      <td data-label="Utilisations">
                        {c.uses_count}
                        {c.max_uses != null ? ` / ${c.max_uses}` : ''}
                      </td>
                      <td data-label="Fin">{fmtDate(c.expires_at)}</td>
                      <td data-label="Statut">
                        <span className={`opa-badge opa-badge-${st.cls}`}>{st.label}</span>
                      </td>
                      <td className={`opa-note ${!c.note ? 'opa-note-empty' : ''}`} data-label="Note">
                        {c.note || '—'}
                      </td>
                      <td className="opa-actions" data-label="Actions">
                        <div className="opa-actions-inner">
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleActive(c)}>
                            {c.is_active ? 'Désactiver' : 'Activer'}
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm opa-danger" onClick={() => removeCode(c)}>
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form className="opa-form" onSubmit={createCode}>
        <h3>➕ Nouveau code</h3>
        <div className="opa-form-grid">
          <label>
            Code
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="NOEL26"
              maxLength={32}
              required
            />
          </label>
          <label>
            Réduction (%)
            <input
              type="number"
              min={1}
              max={100}
              value={form.discount}
              onChange={(e) => setForm({ ...form, discount: e.target.value })}
              required
            />
          </label>
          <label>
            Utilisations max
            <input
              type="number"
              min={1}
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              placeholder="Illimité"
            />
          </label>
          <label>
            Valable jusqu’au
            <input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
          </label>
          <label className="opa-wide">
            Note interne
            <input
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Ex. : influenceuse X, soirée de lancement…"
              maxLength={200}
            />
          </label>
        </div>
        {formError && <p className="opa-error" role="alert">{formError}</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Création…' : 'Créer le code'}
        </button>
      </form>
    </div>
  )
}
