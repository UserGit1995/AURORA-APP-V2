/* Scheda "Cosa guardano": tutte le pagine, sezioni, marche, prodotti e ricerche
   viste dai visitatori, con chi le ha guardate. Si chiude con la X e torna alle Visite. */
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { indirizzoVista } from '../../utils/deepLinks';
import { Sheet } from './gestione/ui';
import { IcoTipo, bandierina, isoDi, nomeItaliano } from './VisiteLuoghi';
import { IconaVisita } from './iconeVisite';

export type VistaDati = { id: number; created_at: string; visitatore: string | null; tipo: string; titolo: string; prodotto_id: string | null; codice: string | null; percorso: string | null };
export type VisitaDati = { id: number; created_at: string; visitatore: string | null; ip: string | null; paese: string | null; regione: string | null; provincia?: string | null; citta: string | null; lat?: number | null; lon?: number | null; dispositivo: string | null; sistema: string | null; browser: string | null };
export type SchedaTab = 'prodotto' | 'pagina' | 'categoria' | 'marca' | 'ricerca';

const TABS: { k: SchedaTab; n: string }[] = [
  { k: 'prodotto', n: 'Prodotti' },
  { k: 'pagina', n: 'Pagine' },
  { k: 'categoria', n: 'Categorie' },
  { k: 'marca', n: 'Marche' },
  { k: 'ricerca', n: 'Ricerche' },
];
const quando = (iso: string) =>
  new Date(iso).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' alle');

type Voce = { k: string; tipo: string; titolo: string; img: string; codice: string; id: string | null; viste: VistaDati[]; persone: number; ultima: string };

/** La pagina del sito aperta sopra al pannello: si chiude con la X e si torna dov'eri. */
export const AnteprimaSito: React.FC<{ tipo: string; titolo: string; id?: string | null; onClose: () => void }> = ({ tipo, titolo, id, onClose }) => {
  const url = indirizzoVista(tipo, titolo, id);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const prima = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prima; };
  }, [onClose]);
  const NOMI: Record<string, string> = { prodotto: 'Prodotto', pagina: 'Pagina', categoria: 'Categoria', marca: 'Marca', ricerca: 'Ricerca' };
  return createPortal(
    <div className="p26-ant" role="dialog" aria-modal="true" aria-label={titolo}>
      <div className="p26-ant-bar">
        <button type="button" className="x" onClick={onClose} aria-label="Chiudi e torna al pannello">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
        <span className="t"><small>{NOMI[tipo] || 'Pagina'} visitata</small><b>{tipo === 'ricerca' ? `«${titolo}»` : titolo}</b></span>
        <a className="nuova" href={url} target="_blank" rel="noopener noreferrer">Apri nel sito</a>
      </div>
      <iframe src={url} title={titolo} />
    </div>,
    document.body,
  );
};

export const VisteScheda: React.FC<{
  viste: VistaDati[];
  visite: VisitaDati[];
  prodotti: Map<string, { image: string; name: string; code?: string }>;
  periodo: string;
  tab: SchedaTab;
  focus?: string;
  onClose: () => void;
}> = ({ viste, visite, prodotti, periodo, tab: tab0, focus, onClose }) => {
  const [tab, setTab] = useState<SchedaTab>(tab0);
  const [q, setQ] = useState(focus || '');
  const [aperta, setAperta] = useState<string | null>(null);
  const [vedi, setVedi] = useState<Voce | null>(null);

  // per ogni visitatore le sue visite in ordine: servono per sapere da dove guardava
  const visPer = useMemo(() => {
    const m = new Map<string, VisitaDati[]>();
    visite.forEach((v) => { if (v.visitatore) { const a = m.get(v.visitatore) || []; a.push(v); m.set(v.visitatore, a); } });
    m.forEach((a) => a.sort((x, y) => x.created_at.localeCompare(y.created_at)));
    return m;
  }, [visite]);
  const visitaDi = (x: VistaDati): VisitaDati | null => {
    const a = x.visitatore ? visPer.get(x.visitatore) : undefined;
    if (!a || !a.length) return null;
    const t = new Date(x.created_at).getTime() + 15000;
    let r: VisitaDati | null = null;
    for (const v of a) { if (new Date(v.created_at).getTime() <= t) r = v; else break; }
    return r || a[0];
  };

  const voci = useMemo(() => {
    const m = new Map<string, Voce>();
    viste.forEach((x) => {
      const k = x.tipo + '|' + (x.prodotto_id || x.titolo.toLowerCase());
      let o = m.get(k);
      if (!o) {
        const p = x.prodotto_id ? prodotti.get(x.prodotto_id) : undefined;
        o = { k, tipo: x.tipo, titolo: p?.name || x.titolo, img: p?.image || '', codice: x.codice || p?.code || '', id: x.prodotto_id, viste: [], persone: 0, ultima: x.created_at };
        m.set(k, o);
      }
      o.viste.push(x);
      if (x.created_at > o.ultima) o.ultima = x.created_at;
    });
    m.forEach((o) => {
      o.persone = new Set(o.viste.map((x) => x.visitatore || String(x.id))).size;
      o.viste.sort((a, b) => b.created_at.localeCompare(a.created_at));
    });
    return [...m.values()].sort((a, b) => b.viste.length - a.viste.length || b.ultima.localeCompare(a.ultima));
  }, [viste, prodotti]);

  const conta = (t: SchedaTab) => voci.filter((v) => v.tipo === t).length;
  const s = q.trim().toLowerCase();
  const lista = voci.filter((v) => v.tipo === tab && (!s || v.titolo.toLowerCase().includes(s) || v.codice.toLowerCase().includes(s)));

  return (
    <Sheet title="Cosa guardano i visitatori" onClose={onClose} wide className="a-pd p26-vsch">
      <p className="p26-vsch-per">Periodo: {periodo} · {viste.length.toLocaleString('it-IT')} visualizzazioni</p>
      <div className="p26-vsch-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} className={tab === t.k ? 'on' : ''} onClick={() => { setTab(t.k); setAperta(null); }}>
            <IcoTipo t={t.k} />{t.n}<em>{conta(t.k)}</em>
          </button>
        ))}
      </div>
      <div className="p26-vsch-cerca">
        <IcoTipo t="ricerca" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === 'prodotto' ? 'Cerca prodotto o codice…' : 'Cerca…'} />
        {q && <button type="button" onClick={() => setQ('')} aria-label="Svuota">×</button>}
      </div>

      {lista.length === 0 && <div className="p26-vsch-vuoto">Niente da mostrare in questo periodo.</div>}
      <div className="p26-vsch-lista">
        {lista.map((v, i) => {
          const on = aperta === v.k;
          return (
            <div key={v.k} className={'p26-vsch-voce' + (on ? ' on' : '')}>
              <button type="button" className="testa" onClick={() => setAperta(on ? null : v.k)} aria-expanded={on}>
                <span className="pos">{i + 1}</span>
                <span className={'img' + (v.img ? '' : ' ic')}>{v.img ? <img src={v.img} alt="" loading="lazy" /> : <IcoTipo t={v.tipo} />}</span>
                <span className="tx">
                  <b>{v.tipo === 'ricerca' ? `«${v.titolo}»` : v.titolo}</b>
                  <small>
                    {v.codice ? `Cod. ${v.codice} · ` : ''}
                    {v.persone.toLocaleString('it-IT')} {v.persone === 1 ? 'persona' : 'persone'} · ultima {quando(v.ultima)}
                  </small>
                </span>
                <span className="n">{v.viste.length.toLocaleString('it-IT')}<i>{v.viste.length === 1 ? 'vista' : 'viste'}</i></span>
              </button>
              <button type="button" className="apri" onClick={() => setVedi(v)}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
                {v.tipo === 'prodotto' ? 'Apri il prodotto' : v.tipo === 'ricerca' ? 'Apri la ricerca' : v.tipo === 'marca' ? 'Apri la marca' : v.tipo === 'categoria' ? 'Apri la categoria' : 'Apri la pagina'}
              </button>
              {on && (
                <div className="chi">
                  {v.viste.slice(0, 60).map((x) => {
                    const vis = visitaDi(x);
                    const paese = vis?.paese || '';
                    const flag = bandierina(isoDi(paese));
                    const citta = vis?.citta ? nomeItaliano(vis.citta, vis.lat, vis.lon) : '';
                    return (
                      <div key={x.id} className="r">
                        {flag ? <img className="fl" src={flag} alt="" loading="lazy" /> : <span className="fl" />}
                        <span className="dove">
                          <b>{[citta, vis?.regione, paese].filter(Boolean).join(', ') || 'Posizione sconosciuta'}</b>
                          <small>{quando(x.created_at)}{vis?.ip ? ` · IP ${vis.ip}` : ''}</small>
                        </span>
                        <span className="dev">
                          {vis?.dispositivo && <IconaVisita nome={vis.dispositivo} s={16} />}
                          {vis?.sistema && <IconaVisita nome={vis.sistema} s={16} />}
                          {vis?.browser && <IconaVisita nome={vis.browser} s={16} />}
                        </span>
                      </div>
                    );
                  })}
                  {v.viste.length > 60 && <div className="altre">e altre {v.viste.length - 60} visualizzazioni</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {vedi && <AnteprimaSito tipo={vedi.tipo} titolo={vedi.titolo} id={vedi.id} onClose={() => setVedi(null)} />}
    </Sheet>
  );
};
