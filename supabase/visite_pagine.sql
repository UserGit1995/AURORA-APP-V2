-- Pagine, categorie, marche, prodotti e ricerche viste dai visitatori del sito.
-- Da eseguire UNA volta su Supabase: SQL Editor > New query > incolla > Run.
-- Scrive solo il sito (con la chiave di servizio, dalla funzione /api/track);
-- legge solo l'amministratore. Nessun dato esistente viene toccato.
CREATE TABLE IF NOT EXISTS public.visite_pagine (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  visitatore text,
  tipo text NOT NULL DEFAULT 'pagina',
  titolo text NOT NULL,
  prodotto_id text,
  codice text,
  percorso text
);
CREATE INDEX IF NOT EXISTS visite_pagine_quando ON public.visite_pagine (created_at DESC);
CREATE INDEX IF NOT EXISTS visite_pagine_visitatore ON public.visite_pagine (visitatore, created_at);
ALTER TABLE public.visite_pagine ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admin legge visite_pagine" ON public.visite_pagine;
CREATE POLICY "admin legge visite_pagine" ON public.visite_pagine
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS "admin cancella visite_pagine" ON public.visite_pagine;
CREATE POLICY "admin cancella visite_pagine" ON public.visite_pagine
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));
NOTIFY pgrst, 'reload schema';
