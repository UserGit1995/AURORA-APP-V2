-- SKIN STAGIONALI (es. Natale)
-- Permette a tutti i clienti di leggere SOLO l'impostazione "skinAttiva",
-- così il sito sa se mostrare la skin. Tutte le altre impostazioni restano visibili solo all'admin.
-- Non modifica né cancella nessun dato. Si può eseguire più volte senza problemi.

GRANT SELECT ON public.settings TO anon, authenticated;

DROP POLICY IF EXISTS "Lettura pubblica skin attiva" ON public.settings;
CREATE POLICY "Lettura pubblica skin attiva" ON public.settings
  FOR SELECT TO anon, authenticated
  USING (key = 'skinAttiva');
