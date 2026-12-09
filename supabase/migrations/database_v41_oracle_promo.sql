-- ============================================
-- V41 — Oracle Terre & Ciel : lectures payantes + codes promo
-- ============================================
-- La lecture complète « Madame Irma » de l'Oracle (page cachée
-- /terre-et-ciel/oracle, 5 tas × 3 cartes) coûte 0,99 €. Elle est générée CÔTÉ SERVEUR par
-- l'Edge Function `oracle-reading`, uniquement après :
--   • un PaymentIntent Stripe réussi, ou
--   • un code promo valide (gratuit à 100 %, ou réduction partielle).
--
-- Tables :
--   oracle_promo_codes : codes gérés depuis le Cockpit Admin (🔮 Codes promo Oracle)
--   oracle_unlocks     : journal ANONYME des déblocages (date, montant, code,
--                        id de paiement). Promesse affichée au visiteur :
--                        « 100 % anonyme, rien n'est sauvegardé » → on ne stocke
--                        JAMAIS la question, le tirage ni le texte de la lecture.
--                        (Le tirage voyage dans les metadata du PaymentIntent
--                        Stripe le temps du paiement, la question est renvoyée
--                        par le navigateur au moment du déblocage.)
--
-- Sécurité :
--   • Aucune lecture/écriture publique : seul le service_role (Edge Function)
--     et les admins (RLS) y accèdent.
--   • La consommation d'un code passe par la fonction atomique
--     oracle_redeem_promo() (pas de double usage sur un code à usages limités).
--
-- Idempotent.
-- ============================================


-- ─────────────────────────────────────────
-- 1. Codes promo
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.oracle_promo_codes (
  code              text PRIMARY KEY,
  discount_percent  integer NOT NULL DEFAULT 100,
  max_uses          integer,                 -- NULL = illimité
  uses_count        integer NOT NULL DEFAULT 0,
  expires_at        timestamptz,             -- NULL = sans date de fin
  is_active         boolean NOT NULL DEFAULT true,
  note              text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  created_by        uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  CONSTRAINT oracle_promo_code_format CHECK (code ~ '^[A-Z0-9_-]{3,32}$'),
  CONSTRAINT oracle_promo_discount_range CHECK (discount_percent BETWEEN 1 AND 100),
  CONSTRAINT oracle_promo_max_uses_pos CHECK (max_uses IS NULL OR max_uses > 0),
  CONSTRAINT oracle_promo_uses_pos CHECK (uses_count >= 0),
  CONSTRAINT oracle_promo_note_len CHECK (note IS NULL OR LENGTH(note) <= 200)
);

ALTER TABLE public.oracle_promo_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "oracle_promo_admin_all" ON public.oracle_promo_codes;
CREATE POLICY "oracle_promo_admin_all" ON public.oracle_promo_codes
  FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Codes toujours en MAJUSCULES (saisie insensible à la casse côté visiteur)
CREATE OR REPLACE FUNCTION public.oracle_promo_uppercase()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.code := upper(trim(NEW.code));
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS oracle_promo_uppercase_trg ON public.oracle_promo_codes;
CREATE TRIGGER oracle_promo_uppercase_trg
  BEFORE INSERT OR UPDATE OF code ON public.oracle_promo_codes
  FOR EACH ROW EXECUTE FUNCTION public.oracle_promo_uppercase();


-- ─────────────────────────────────────────
-- 2. Journal anonyme des déblocages (stats admin)
-- ─────────────────────────────────────────
-- Aucune donnée personnelle : ni question, ni tirage, ni lecture, ni email.
CREATE TABLE IF NOT EXISTS public.oracle_unlocks (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at         timestamptz NOT NULL DEFAULT now(),
  kind               text NOT NULL,                     -- paid | free
  amount_cents       integer NOT NULL DEFAULT 0,
  promo_code         text REFERENCES public.oracle_promo_codes(code) ON DELETE SET NULL ON UPDATE CASCADE,
  payment_intent_id  text UNIQUE,                       -- NULL pour un code 100 %
  CONSTRAINT oracle_unlocks_kind_chk CHECK (kind IN ('paid', 'free')),
  CONSTRAINT oracle_unlocks_amount_pos CHECK (amount_cents >= 0)
);

CREATE INDEX IF NOT EXISTS oracle_unlocks_created_idx ON public.oracle_unlocks (created_at DESC);

ALTER TABLE public.oracle_unlocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "oracle_unlocks_admin_read" ON public.oracle_unlocks;
CREATE POLICY "oracle_unlocks_admin_read" ON public.oracle_unlocks
  FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
-- Pas de policy INSERT/UPDATE/DELETE : seul le service_role (Edge Function) écrit.


-- ─────────────────────────────────────────
-- 3. Consommation atomique d'un code promo
-- ─────────────────────────────────────────
-- Incrémente uses_count SI le code est actif, non expiré et pas épuisé.
-- Retourne la ligne du code (ou rien si refusé). p_force = true compte
-- l'usage même si le code vient d'être épuisé (cas d'un paiement déjà
-- encaissé avec réduction partielle : on honore toujours ce qui est payé).
CREATE OR REPLACE FUNCTION public.oracle_redeem_promo(p_code text, p_force boolean DEFAULT false)
RETURNS SETOF public.oracle_promo_codes
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.oracle_promo_codes
     SET uses_count = uses_count + 1
   WHERE code = upper(trim(p_code))
     AND (
       p_force
       OR (
         is_active
         AND (expires_at IS NULL OR expires_at > now())
         AND (max_uses IS NULL OR uses_count < max_uses)
       )
     )
  RETURNING *;
$$;

REVOKE ALL ON FUNCTION public.oracle_redeem_promo(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.oracle_redeem_promo(text, boolean) TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.oracle_promo_codes TO authenticated;
GRANT SELECT ON public.oracle_unlocks TO authenticated;
GRANT ALL ON public.oracle_promo_codes, public.oracle_unlocks TO service_role;


-- ─────────────────────────────────────────
-- 4. Code de lancement : TEST26 (100 % gratuit, à désactiver après les tests)
-- ─────────────────────────────────────────
INSERT INTO public.oracle_promo_codes (code, discount_percent, note)
VALUES ('TEST26', 100, 'Code de test du lancement — à désactiver ou supprimer ensuite')
ON CONFLICT (code) DO NOTHING;


-- ─────────────────────────────────────────
-- 5. Vérifications
-- ─────────────────────────────────────────
SELECT 'oracle_promo_codes' AS check, code, discount_percent, is_active, uses_count
  FROM public.oracle_promo_codes ORDER BY created_at;

-- Fin V41
