-- ============================================
-- V42 — Oracle : déblocage de la lecture par pub récompensée AdMob (appli Android)
-- ============================================
-- Dans l'appli « Les Cartes de Marc », la lecture complète se débloque en
-- regardant une pub vidéo récompensée. Pour qu'on ne puisse pas tricher, le
-- déblocage n'est accepté que si Google AdMob confirme lui-même la récompense
-- (Server-Side Verification, SSV) :
--
--   1. l'appli demande un jeton  → oracle-reading  action 'ad-start'
--   2. elle montre la pub avec ce jeton en custom_data
--   3. AdMob appelle oracle-admob-ssv (signature ECDSA vérifiée) → rewarded_at
--   4. l'appli demande la lecture → oracle-reading action 'unlock-ad' (jeton
--      récompensé, non utilisé, de moins d'une heure) → used_at
--
-- Aucune donnée personnelle : le jeton est aléatoire, jamais lié à une personne.
-- Idempotent.
-- ============================================

CREATE TABLE IF NOT EXISTS public.oracle_ad_tokens (
  nonce           text PRIMARY KEY,
  created_at      timestamptz NOT NULL DEFAULT now(),
  rewarded_at     timestamptz,
  used_at         timestamptz,
  ad_unit         text,
  transaction_id  text UNIQUE,
  CONSTRAINT oracle_ad_nonce_format CHECK (nonce ~ '^[a-f0-9]{32,64}$')
);

CREATE INDEX IF NOT EXISTS oracle_ad_tokens_created_idx ON public.oracle_ad_tokens (created_at DESC);

ALTER TABLE public.oracle_ad_tokens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "oracle_ad_tokens_admin_read" ON public.oracle_ad_tokens;
CREATE POLICY "oracle_ad_tokens_admin_read" ON public.oracle_ad_tokens
  FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
-- Écriture : service_role uniquement (Edge Functions).

GRANT SELECT ON public.oracle_ad_tokens TO authenticated;
GRANT ALL ON public.oracle_ad_tokens TO service_role;

-- Le journal anonyme accepte maintenant les déblocages par pub
ALTER TABLE public.oracle_unlocks DROP CONSTRAINT IF EXISTS oracle_unlocks_kind_chk;
ALTER TABLE public.oracle_unlocks
  ADD CONSTRAINT oracle_unlocks_kind_chk CHECK (kind IN ('paid', 'free', 'ad'));

SELECT 'oracle_ad_tokens' AS check, count(*) FROM public.oracle_ad_tokens;

-- Fin V42
