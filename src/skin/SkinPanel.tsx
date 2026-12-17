import React, { useState } from 'react';
import { useAdmin } from '../context/AdminContext';
import { SKINS } from './skins';

const cardCls = 'bg-[#111a2b] border border-[#1c2433] rounded-xl';

// Pannello di controllo > Impostazioni > Skin stagionali
export const SkinPanel: React.FC = () => {
  const { systemSettings, updateSystemSettings } = useAdmin();
  const attiva = (systemSettings.skinAttiva || '').trim();
  const [msg, setMsg] = useState('');

  const scegli = (id: string) => {
    if (id === attiva) return;
    setMsg('Salvo la scelta…');
    // la pagina si ricarica solo DOPO che la scelta è salvata: così non torna la skin di prima
    const salvataggio = updateSystemSettings({ skinAttiva: id }).then((ok) => {
      try { localStorage.setItem('aurora-skin', id); } catch { /* storage non disponibile */ }
      if (!ok) setMsg('Non sono riuscito a salvare la skin: controlla la connessione e riprova.');
      return ok;
    });
    (window as unknown as { __skinSalvataggio?: Promise<boolean> }).__skinSalvataggio = salvataggio;
    setMsg(id ? 'Skin attivata: la vedono tutti i clienti dal prossimo caricamento della pagina.' : 'Skin spenta: il sito è tornato alla grafica originale.');
  };

  return (
    <div className="flex flex-col gap-4">
      <div className={`${cardCls} p-4 text-sm text-slate-300`}>
        Le skin sono grafiche temporanee (per esempio quella di Natale) che si appoggiano sopra il sito.
        La grafica originale non viene toccata: quando spegni la skin il sito torna esattamente com'era.
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => scegli('')}
          className={`${cardCls} p-4 text-left transition ${!attiva ? 'ring-2 ring-sky-400' : 'hover:border-slate-500'}`}
        >
          <div className="flex items-center justify-between">
            <b className="text-white">Grafica originale</b>
            {!attiva && <span className="text-xs font-semibold text-sky-300">In uso</span>}
          </div>
          <p className="mt-1 text-xs text-slate-400">Nessuna skin: il sito come lo hai disegnato.</p>
        </button>
        {SKINS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => scegli(s.id)}
            className={`${cardCls} p-4 text-left transition ${attiva === s.id ? 'ring-2 ring-amber-400' : 'hover:border-slate-500'}`}
          >
            <div className="flex items-center justify-between">
              <b className="text-white">Skin {s.nome}</b>
              {attiva === s.id && <span className="text-xs font-semibold text-amber-300">Attiva</span>}
            </div>
            <p className="mt-1 text-xs text-slate-400">{s.descrizione}</p>
            <div className="mt-3 flex gap-1.5">
              {s.colori.map((c) => (
                <span key={c} className="h-5 w-5 rounded-full border border-white/20" style={{ background: c }} />
              ))}
            </div>
          </button>
        ))}
      </div>
      {msg && <div className="text-sm text-emerald-300">{msg}</div>}
    </div>
  );
};
