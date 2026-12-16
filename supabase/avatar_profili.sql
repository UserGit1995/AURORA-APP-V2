-- Foto profilo e immagine di copertina dei clienti registrati.
-- Da eseguire UNA volta su Supabase: SQL Editor > New query > incolla > Run.
-- Ogni cliente può già leggere e modificare solo la propria riga di "profiles":
-- foto e copertina seguono le stesse regole, l'admin le vede tutte.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cover_url text;
NOTIFY pgrst, 'reload schema';
