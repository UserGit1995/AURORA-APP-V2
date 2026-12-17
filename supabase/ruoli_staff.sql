-- =====================================================================
-- Admin e moderatori del pannello di controllo
-- Da eseguire UNA volta su Supabase: SQL Editor > New query > incolla > Run.
--
-- Cosa fa:
--  * aggiunge il ruolo "moderatore";
--  * il proprietario (chi oggi è admin) è l'unico che può nominare o togliere
--    admin e moderatori, dalla pagina "Admin e moderatori" del pannello;
--  * i moderatori possono: vedere e aggiornare gli ordini, usare la chat clienti,
--    modificare i prodotti e le loro foto, ma NON i prezzi, e non possono
--    creare né cancellare prodotti;
--  * gli admin restano come prima: possono fare tutto.
-- Non cancella e non cambia nessun prodotto, ordine o cliente.
-- =====================================================================

-- 1) il ruolo moderatore
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'moderator';

-- 2) il proprietario: chi è admin oggi (solo la prima volta che si esegue)
CREATE TABLE IF NOT EXISTS public.proprietari (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.proprietari ENABLE ROW LEVEL SECURITY;
INSERT INTO public.proprietari (user_id)
SELECT DISTINCT r.user_id FROM public.user_roles r
WHERE r.role::text = 'admin' AND NOT EXISTS (SELECT 1 FROM public.proprietari)
ON CONFLICT DO NOTHING;

-- 3) funzioni di controllo
CREATE OR REPLACE FUNCTION public.e_moderatore(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role::text = 'moderator');
$$;
CREATE OR REPLACE FUNCTION public.e_staff(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role::text IN ('admin', 'moderator'));
$$;
CREATE OR REPLACE FUNCTION public.e_proprietario(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.proprietari WHERE user_id = _uid);
$$;

-- il mio ruolo (lo usa il pannello per sapere cosa mostrare)
CREATE OR REPLACE FUNCTION public.staff_mio_ruolo()
RETURNS json LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT json_build_object(
    'ruolo', CASE
      WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role::text = 'admin') THEN 'admin'
      WHEN public.e_moderatore(auth.uid()) THEN 'moderatore'
      ELSE NULL END,
    'proprietario', public.e_proprietario(auth.uid())
  );
$$;

-- elenco di admin e moderatori (solo per il proprietario)
CREATE OR REPLACE FUNCTION public.staff_elenco()
RETURNS TABLE (uid uuid, ruolo text, proprietario boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.e_proprietario(auth.uid()) THEN
    RAISE EXCEPTION 'Solo il proprietario può vedere e cambiare i ruoli';
  END IF;
  RETURN QUERY
    SELECT r.user_id,
           CASE WHEN bool_or(r.role::text = 'admin') THEN 'admin' ELSE 'moderatore' END,
           EXISTS (SELECT 1 FROM public.proprietari p WHERE p.user_id = r.user_id)
    FROM public.user_roles r
    WHERE r.role::text IN ('admin', 'moderator')
    GROUP BY r.user_id;
END $$;

-- nomina o togli (solo il proprietario; il proprietario non si può togliere)
CREATE OR REPLACE FUNCTION public.staff_imposta(_utente uuid, _ruolo text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.e_proprietario(auth.uid()) THEN
    RAISE EXCEPTION 'Solo il proprietario può nominare admin e moderatori';
  END IF;
  IF _ruolo NOT IN ('admin', 'moderatore', 'cliente') THEN
    RAISE EXCEPTION 'Ruolo non valido';
  END IF;
  IF EXISTS (SELECT 1 FROM public.proprietari WHERE user_id = _utente) THEN
    RAISE EXCEPTION 'Il ruolo del proprietario non si può cambiare';
  END IF;
  DELETE FROM public.user_roles WHERE user_id = _utente AND role::text IN ('admin', 'moderator');
  IF _ruolo = 'admin' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_utente, 'admin'::public.app_role);
  ELSIF _ruolo = 'moderatore' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_utente, 'moderator'::public.app_role);
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.e_moderatore(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.e_staff(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.e_proprietario(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.staff_mio_ruolo() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.staff_elenco() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.staff_imposta(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.e_moderatore(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.e_staff(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.e_proprietario(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_mio_ruolo() TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_elenco() TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_imposta(uuid, text) TO authenticated;

-- 4) ORDINI: i moderatori li vedono e ne cambiano lo stato
DROP POLICY IF EXISTS "Moderatori leggono ordini" ON public.orders;
CREATE POLICY "Moderatori leggono ordini" ON public.orders
  FOR SELECT TO authenticated USING (public.e_moderatore(auth.uid()));
DROP POLICY IF EXISTS "Moderatori aggiornano ordini" ON public.orders;
CREATE POLICY "Moderatori aggiornano ordini" ON public.orders
  FOR UPDATE TO authenticated USING (public.e_moderatore(auth.uid())) WITH CHECK (public.e_moderatore(auth.uid()));
DROP POLICY IF EXISTS "Moderatori leggono righe ordini" ON public.order_items;
CREATE POLICY "Moderatori leggono righe ordini" ON public.order_items
  FOR SELECT TO authenticated USING (public.e_moderatore(auth.uid()));

-- 5) PRODOTTI: i moderatori modificano schede e foto, non i prezzi
DROP POLICY IF EXISTS "Moderatori leggono prodotti" ON public.products;
CREATE POLICY "Moderatori leggono prodotti" ON public.products
  FOR SELECT TO authenticated USING (public.e_moderatore(auth.uid()));
DROP POLICY IF EXISTS "Moderatori aggiornano prodotti" ON public.products;
CREATE POLICY "Moderatori aggiornano prodotti" ON public.products
  FOR UPDATE TO authenticated USING (public.e_moderatore(auth.uid())) WITH CHECK (public.e_moderatore(auth.uid()));
-- serve al salvataggio dell'app (che scrive la scheda intera); i prodotti NUOVI restano vietati (vedi sotto)
DROP POLICY IF EXISTS "Moderatori salvano prodotti" ON public.products;
CREATE POLICY "Moderatori salvano prodotti" ON public.products
  FOR INSERT TO authenticated WITH CHECK (public.e_moderatore(auth.uid()));

CREATE OR REPLACE FUNCTION public.moderatori_limiti_prodotti()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cambiati text;
BEGIN
  IF auth.uid() IS NULL
     OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role::text = 'admin')
     OR NOT public.e_moderatore(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NOT EXISTS (SELECT 1 FROM public.products WHERE id = NEW.id) THEN
      RAISE EXCEPTION 'I moderatori non possono creare prodotti nuovi';
    END IF;
    RETURN NEW;
  END IF;
  SELECT string_agg(k, ', ') INTO cambiati
  FROM jsonb_object_keys(to_jsonb(OLD)) AS k
  WHERE (k ILIKE '%price%' OR k ILIKE '%prezz%' OR k ILIKE '%offer%' OR k ILIKE '%discount%' OR k ILIKE '%scont%')
    AND (to_jsonb(NEW) -> k) IS DISTINCT FROM (to_jsonb(OLD) -> k);
  IF cambiati IS NOT NULL THEN
    RAISE EXCEPTION 'I moderatori non possono cambiare i prezzi (%)', cambiati;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS moderatori_limiti_prodotti ON public.products;
CREATE TRIGGER moderatori_limiti_prodotti
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.moderatori_limiti_prodotti();

-- 6) FOTO dei prodotti (archivio aurora-images)
DROP POLICY IF EXISTS "Moderatori caricano aurora-images" ON storage.objects;
CREATE POLICY "Moderatori caricano aurora-images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'aurora-images' AND public.e_moderatore(auth.uid()));
DROP POLICY IF EXISTS "Moderatori aggiornano aurora-images" ON storage.objects;
CREATE POLICY "Moderatori aggiornano aurora-images" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'aurora-images' AND public.e_moderatore(auth.uid()))
  WITH CHECK (bucket_id = 'aurora-images' AND public.e_moderatore(auth.uid()));

-- 7) CHAT CLIENTI: le funzioni admin della chat accettano anche i moderatori
DO $$
DECLARE f record; def text;
BEGIN
  FOR f IN
    SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname LIKE 'chat\_admin\_%'
  LOOP
    def := pg_get_functiondef(f.oid);
    IF position('public.has_role(auth.uid(), ''admin''::public.app_role)' IN def) > 0 THEN
      def := replace(def, 'public.has_role(auth.uid(), ''admin''::public.app_role)', 'public.e_staff(auth.uid())');
      EXECUTE def;
    END IF;
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
