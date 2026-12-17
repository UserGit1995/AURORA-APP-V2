import { useEffect } from 'react';
import { useAdmin } from '../context/AdminContext';
import { SKINS } from './skins';

// Carica i file della skin attiva (public/skin/<id>/skin.css e skin.js).
// Se nessuna skin è attiva non carica niente: il sito resta quello originale.
export const SkinLoader: React.FC = () => {
  const { systemSettings } = useAdmin();
  const id = (systemSettings.skinAttiva || '').trim();

  useEffect(() => {
    const prev = document.documentElement.getAttribute('data-skin') || '';
    if (prev && prev !== id) {
      // si spegne o si cambia skin: ricarico la pagina per togliere ogni addobbo,
      // ma se la scelta l'ha appena fatta l'admin aspetto che sia salvata sul database
      const w = window as unknown as { __skinSalvataggio?: Promise<boolean> };
      const attesa = w.__skinSalvataggio;
      if (attesa) {
        w.__skinSalvataggio = undefined;
        attesa.finally(() => window.location.reload());
      } else window.location.reload();
      return;
    }
    if (!id || !SKINS.some((s) => s.id === id) || prev === id) return;
    document.documentElement.setAttribute('data-skin', id);
    const v = '20261205';
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `/skin/${id}/skin.css?v=${v}`;
    css.setAttribute('data-skin-file', id);
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = `/skin/${id}/skin.js?v=${v}`;
    js.defer = true;
    js.setAttribute('data-skin-file', id);
    document.body.appendChild(js);
  }, [id]);

  return null;
};
