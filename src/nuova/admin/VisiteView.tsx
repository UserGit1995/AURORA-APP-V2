import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IconaVisita, IconeRiga } from './iconeVisite';
import { Ic, vib } from '../Icona';
import { getSupabase } from '../../services/supabase';
import { segnaNonContare } from '../../utils/trackVisit';
import { P26Mappa, P26KpiFoto, P26BarreSorgenti, P26Sorgenti, P26Luoghi, RigaVisita, IcoTipo, sorgente, SrcK, VistaBreve } from './VisiteLuoghi';
import { useAdmin } from '../../context/AdminContext';
import { VisteScheda, SchedaTab, AnteprimaSito } from './VisteScheda';

/* Visite al sito: quante persone entrano, da dove (paese, regione, città) e con quale IP.
   La posizione viene dall'indirizzo IP: è la zona del gestore internet, non l'indirizzo di casa. */

type Visita = {
  id: number;
  created_at: string;
  visitatore: string | null;
  ip: string | null;
  paese: string | null;
  regione: string | null;
  provincia: string | null;
  citta: string | null;
  cap: string | null;
  lat?: number | null;
  lon?: number | null;
  pagina: string | null;
  provenienza: string | null;
  dispositivo: string | null;
  browser: string | null;
  sistema: string | null;
};

const GIORNO = 24 * 3600 * 1000;

type VistaRiga = { id: number; created_at: string; visitatore: string | null; tipo: string; titolo: string; prodotto_id: string | null; codice: string | null; percorso: string | null };
const NOMI_TIPO: Record<string, string> = { pagina: 'Pagina', categoria: 'Categoria', marca: 'Marca', prodotto: 'Prodotto', ricerca: 'Ricerca' };
const PERIODI = { Oggi: 0, '7 giorni': 7, '30 giorni': 30, '12 mesi': 365 } as const;
type Periodo = keyof typeof PERIODI;

const inizioOggi = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
const daQuando = (p: Periodo) => (p === 'Oggi' ? inizioOggi() : Date.now() - PERIODI[p] * GIORNO);
const dataOra = (iso: string) =>
  new Date(iso).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' alle');
const sito = (u: string | null) => {
  if (!u) return 'Accesso diretto';
  try {
    return new URL(u).host.replace(/^www\./, '');
  } catch {
    return u;
  }
};

function classifica(list: Visita[], key: (v: Visita) => string, n = 10) {
  const m = new Map<string, number>();
  list.forEach((v) => {
    const k = key(v) || 'Sconosciuto';
    m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

const Classifica: React.FC<{ titolo: string; righe: [string, number][]; tot: number; icone?: boolean }> = ({ titolo, righe, tot, icone }) => (
  <div className="a-card a-list">
    <div className="a-ch"><h2>{titolo}</h2></div>
    {righe.length === 0 && <div className="a-empty">Nessun dato.</div>}
    {righe.map(([k, n]) => (
      <div key={k} className="a-row">
        <span className="a-tx">
          <b style={icone ? { display: 'flex', alignItems: 'center' } : undefined}>{icone && <IconeRiga testo={k} />}{k}</b>
          <span className="a-bar"><i style={{ width: `${Math.max(3, (n / Math.max(1, tot)) * 100)}%` }} /></span>
        </span>
        <span style={{ font: '600 14px var(--display)' }}>{n.toLocaleString('it-IT')}</span>
      </div>
    ))}
  </div>
);

/* Con cosa si collegano: telefono o computer, e per ognuno sistema e browser */
const ConCosa: React.FC<{ list: Visita[] }> = ({ list }) => {
  const tel = list.filter((v) => v.dispositivo === 'Telefono' || v.dispositivo === 'Tablet');
  const pc = list.filter((v) => v.dispositivo === 'Computer');
  const pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);
  const blocco = (titolo: string, righe: [string, number][], tot: number, col: string) => (
    <div className="a-card a-list p26-cc">
      <div className="a-ch"><h2>{titolo}</h2></div>
      {righe.length === 0 && <div className="a-empty">Nessun dato.</div>}
      {righe.map(([k, n]) => (
        <div key={k} className="a-row">
          <span className="a-tx">
            <b style={{ display: 'flex', alignItems: 'center' }}><IconeRiga testo={k} />{k}</b>
            <span className="a-bar"><i style={{ width: `${Math.max(3, pct(n, tot))}%`, background: col }} /></span>
          </span>
          <span style={{ font: '600 14px var(--display)', textAlign: 'right' }}>{pct(n, tot)}%<small style={{ display: 'block', fontSize: 11, color: '#777', fontWeight: 400 }}>{n.toLocaleString('it-IT')}</small></span>
        </div>
      ))}
    </div>
  );
  return (
    <div className="p26-concosa" style={{ marginTop: 14 }}>
      {blocco('Telefono, computer o tablet', classifica(list, (v) => v.dispositivo || ''), list.length, '#2c96d8')}
      {blocco('Sistema del telefono', classifica(tel, (v) => v.sistema || ''), tel.length, '#4285f4')}
      {blocco('Browser del telefono', classifica(tel, (v) => v.browser || ''), tel.length, '#25a244')}
      {blocco('Sistema del computer', classifica(pc, (v) => v.sistema || ''), pc.length, '#7d5bd6')}
      {blocco('Browser del computer', classifica(pc, (v) => v.browser || ''), pc.length, '#f08a24')}
    </div>
  );
};

export const VisiteView: React.FC<{ toast: (t: string) => void }> = ({ toast }) => {
  const [rows, setRows] = useState<Visita[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [per, setPer] = useState<Periodo>('30 giorni');
  const [q, setQ] = useState('');
  const [quante, setQuante] = useState(100);
  const [src, setSrc] = useState<SrcK | null>(null);
  const [citta, setCitta] = useState<string | null>(null);

  // chi apre questo pannello è l'amministratore: le sue visite non si contano
  useEffect(() => {
    segnaNonContare();
  }, []);

  const load = useCallback(async () => {
    setError(null);
    const sb = getSupabase();
    if (!sb) {
      setError('Database non disponibile.');
      setRows([]);
      return;
    }
    const since = new Date(Date.now() - 365 * GIORNO).toISOString();
    const out: Visita[] = [];
    for (let from = 0; from < 50000; from += 1000) {
      const { data, error: e } = await sb
        .from('visite')
        .select('*')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .range(from, from + 999);
      if (e) {
        if (/visite|schema cache|does not exist|could not find/i.test(e.message)) setError('Manca la tabella delle visite: esegui lo script VISITE_SITO.sql su Supabase.');
        else if (/permission|42501/i.test(e.message)) setError('Devi essere entrato come amministratore.');
        else setError('Visite non disponibili: ' + e.message);
        break;
      }
      out.push(...((data as Visita[]) || []));
      if (!data || data.length < 1000) break;
    }
    setRows(out);
  }, []);
  // pagine, categorie, marche, prodotti e ricerche viste (tabella visite_pagine)
  const [viste, setViste] = useState<VistaRiga[]>([]);
  const [visteErr, setVisteErr] = useState<string | null>(null);
  const caricaViste = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const since = new Date(Date.now() - 365 * GIORNO).toISOString();
    const out: VistaRiga[] = [];
    for (let from = 0; from < 100000; from += 1000) {
      const { data, error: e } = await sb.from('visite_pagine').select('*').gte('created_at', since).order('created_at', { ascending: false }).range(from, from + 999);
      if (e) {
        setVisteErr(/visite_pagine|schema cache|does not exist|could not find/i.test(e.message)
          ? 'Per vedere pagine e prodotti guardati dai visitatori esegui una volta lo script visite_pagine.sql su Supabase.'
          : 'Pagine viste non disponibili: ' + e.message);
        return;
      }
      out.push(...((data as VistaRiga[]) || []));
      if (!data || data.length < 1000) break;
    }
    setVisteErr(null);
    setViste(out);
  }, []);
  useEffect(() => {
    load();
    caricaViste();
  }, [load, caricaViste]);

  const visteRef = useRef<VistaRiga[]>([]);
  visteRef.current = viste;
  const caricaVisteNuove = async () => {
    const sb = getSupabase();
    const ultima = visteRef.current[0]?.created_at;
    if (!sb || !ultima) return;
    const { data } = await sb.from('visite_pagine').select('*').gt('created_at', ultima).order('created_at', { ascending: false }).limit(1000);
    if (data && data.length) setViste((r) => {
      const ids = new Set(r.map((x) => x.id));
      const nuove = (data as VistaRiga[]).filter((x) => !ids.has(x.id));
      return nuove.length ? [...nuove, ...r] : r;
    });
  };
  // in tempo reale: ogni 15 secondi arrivano le visite nuove, senza ricaricare la pagina
  const [ora, setOra] = useState(() => Date.now());
  const righe = useRef<Visita[] | null>(null);
  righe.current = rows;
  useEffect(() => {
    const t = window.setInterval(async () => {
      setOra(Date.now());
      const sb = getSupabase();
      if (!sb || document.hidden) return;
      const ultima = righe.current && righe.current[0] ? righe.current[0].created_at : '';
      if (!ultima) return;
      const { data } = await sb.from('visite').select('*').gt('created_at', ultima).order('created_at', { ascending: false }).limit(500);
      caricaVisteNuove();
      if (data && data.length) setRows((r) => {
        const ids = new Set((r || []).map((x) => x.id));
        const nuove = (data as Visita[]).filter((x) => !ids.has(x.id));
        return nuove.length ? [...nuove, ...(r || [])] : r;
      });
    }, 15000);
    return () => window.clearInterval(t);
  }, []);

  const all = rows || [];
  const nel = useMemo(() => {
    const t = daQuando(per);
    return all.filter((v) => new Date(v.created_at).getTime() >= t);
  }, [all, per]);

  const unici = (l: Visita[]) => new Set(l.map((v) => v.visitatore || v.ip || String(v.id))).size;
  const elenco = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return nel;
    return nel.filter((v) => [v.ip, v.citta, v.regione, v.paese, v.provincia, v.dispositivo, v.browser, sito(v.provenienza)].some((x) => (x || '').toLowerCase().includes(s)));
  }, [nel, q]);

  const esporta = () => {
    const head = ['Data e ora', 'IP', 'Paese', 'Regione', 'Provincia', 'Città', 'CAP', 'Pagina', 'Provenienza', 'Dispositivo', 'Sistema', 'Browser'];
    const cell = (x: unknown) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const lines = [head.join(';'), ...elenco.map((v) => [dataOra(v.created_at), v.ip, v.paese, v.regione, v.provincia, v.citta, v.cap, v.pagina, sito(v.provenienza), v.dispositivo, v.sistema, v.browser].map(cell).join(';'))];
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `visite-${per.replace(' ', '-')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Elenco visite scaricato');
  };

  const nelSrc = src ? nel.filter((v) => sorgente(v.provenienza) === src) : nel;

  // foto dei prodotti dal catalogo
  const { productsList } = useAdmin();
  const prodotti = useMemo(() => {
    const m = new Map<string, { image: string; name: string; code?: string }>();
    productsList.forEach((p) => m.set(p.id, { image: p.image, name: p.name, code: p.code }));
    return m;
  }, [productsList]);
  const breve = useCallback((x: VistaRiga): VistaBreve => {
    const p = x.prodotto_id ? prodotti.get(x.prodotto_id) : undefined;
    return { tipo: x.tipo, titolo: x.titolo, img: p?.image || '', id: x.prodotto_id };
  }, [prodotti]);
  // cosa ha guardato ogni visita: le viste dello stesso visitatore fino alla sua visita successiva
  const vistePerVisita = useMemo(() => {
    const out = new Map<number, VistaBreve[]>();
    if (!viste.length) return out;
    const perVis = new Map<string, VistaRiga[]>();
    viste.forEach((x) => { if (x.visitatore) { const a = perVis.get(x.visitatore) || []; a.push(x); perVis.set(x.visitatore, a); } });
    const visPer = new Map<string, Visita[]>();
    all.forEach((v) => { if (v.visitatore) { const a = visPer.get(v.visitatore) || []; a.push(v); visPer.set(v.visitatore, a); } });
    visPer.forEach((lista, chi) => {
      const ev = (perVis.get(chi) || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
      if (!ev.length) return;
      const ord = lista.slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
      ord.forEach((v, i) => {
        const da = new Date(v.created_at).getTime() - 15000;
        const a = i + 1 < ord.length ? new Date(ord[i + 1].created_at).getTime() - 15000 : Infinity;
        const sue = ev.filter((x) => { const t = new Date(x.created_at).getTime(); return t >= da && t < a; });
        if (sue.length) out.set(v.id, sue.map(breve));
      });
    });
    return out;
  }, [viste, all, breve]);
  // classifiche del periodo
  const visteNel = useMemo(() => {
    const t = daQuando(per);
    return viste.filter((x) => new Date(x.created_at).getTime() >= t);
  }, [viste, per]);
  const top = (tipi: string[], n = 10) => {
    const m = new Map<string, { k: string; tipo: string; titolo: string; img: string; id: string | null; n: number }>();
    visteNel.forEach((x) => {
      if (!tipi.includes(x.tipo)) return;
      const k = x.tipo + '|' + (x.prodotto_id || x.titolo.toLowerCase());
      const o = m.get(k);
      if (o) o.n++;
      else m.set(k, { k, tipo: x.tipo, titolo: x.titolo, img: (x.prodotto_id && prodotti.get(x.prodotto_id)?.image) || '', id: x.prodotto_id, n: 1 });
    });
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, n);
  };
  const topProdotti = top(['prodotto']);
  const topPagine = top(['pagina', 'categoria', 'marca']);
  const topRicerche = top(['ricerca']);
  const [scheda, setScheda] = useState<{ tab: SchedaTab; focus?: string } | null>(null);
  const [vedi, setVedi] = useState<{ tipo: string; titolo: string; id?: string | null } | null>(null);
  const apri = (tab: string, focus?: string) => { setScheda({ tab: (['prodotto', 'pagina', 'categoria', 'marca', 'ricerca'].includes(tab) ? tab : 'pagina') as SchedaTab, focus }); vib(5); };

  return (
    <>
      {error && <div className="a-card a-warn"><Ic n="shield" s={18} />{error}</div>}
      <div className="p26-vis">
        <div className="p26-vis-a">
          <P26Mappa list={nelSrc} periodi={['Oggi', '7 giorni', '30 giorni']} per={per} perLabel={per === 'Oggi' ? 'oggi' : `ultimi ${per}`}
            onPer={(x) => { setPer(x as Periodo); setQuante(100); vib(5); }} sel={citta} onSel={setCitta} iniziale="S" ora={ora} />
        </div>
        <div className="p26-vis-b">
          <P26KpiFoto items={[
            { v: nelSrc.length.toLocaleString('it-IT'), l: 'Visite', img: '/nuova/pannello/kpi/visite-pagina.jpg' },
            { v: unici(nelSrc).toLocaleString('it-IT'), l: 'Persone diverse', img: '/nuova/pannello/kpi/persone.jpg' },
          ]} />
          <P26BarreSorgenti all={all} sel={src} />
          <P26Sorgenti list={nel} sel={src} onSel={setSrc} />
        </div>
      </div>
      <div style={{ marginTop: 14 }}>
        <P26Luoghi list={nelSrc} onCity={(k) => { setCitta(k); window.scrollTo({ top: 0, behavior: 'smooth' }); document.querySelector('.p26-main')?.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      </div>

      {visteErr && <div className="a-card a-warn" style={{ marginTop: 14 }}><Ic n="shield" s={18} />{visteErr}</div>}
      {!visteErr && (
        <button type="button" className="p26-guarda-apri" onClick={() => apri('prodotto')}>
          <span className="ic"><IcoTipo t="prodotto" /></span>
          <span className="tx"><b>Pagine e prodotti visitati</b><small>Tutti i prodotti, le pagine, le categorie, le marche e le ricerche, con chi li ha guardati</small></span>
          <span className="vai">Apri</span>
        </button>
      )}
      {!visteErr && (
        <div className="p26-guarda" style={{ marginTop: 14 }}>
          <div className="a-card a-list">
            <div className="a-ch"><h2>Prodotti più guardati</h2><button type="button" className="a-btn a-gh a-sm" onClick={() => apri('prodotto')}>Vedi tutti</button></div>
            {topProdotti.length === 0 && <div className="a-empty">Nessun prodotto guardato in questo periodo.</div>}
            {topProdotti.map((x) => (
              <div key={x.k} className="a-row p26-grow" role="button" tabIndex={0} onClick={() => setVedi(x)}>
                <span className="p26-gimg">{x.img ? <img src={x.img} alt="" loading="lazy" /> : <IcoTipo t="prodotto" />}</span>
                <span className="a-tx"><b>{x.titolo}</b></span>
                <span className="p26-gn">{x.n.toLocaleString('it-IT')}</span>
              </div>
            ))}
          </div>
          <div className="a-card a-list">
            <div className="a-ch"><h2>Pagine, categorie e marche</h2><button type="button" className="a-btn a-gh a-sm" onClick={() => apri('pagina')}>Vedi tutte</button></div>
            {topPagine.length === 0 && <div className="a-empty">Nessuna pagina guardata in questo periodo.</div>}
            {topPagine.map((x) => (
              <div key={x.k} className="a-row p26-grow" role="button" tabIndex={0} onClick={() => setVedi(x)}>
                <span className="p26-gimg ic"><IcoTipo t={x.tipo} /></span>
                <span className="a-tx"><b>{x.titolo}</b><small>{NOMI_TIPO[x.tipo] || x.tipo}</small></span>
                <span className="p26-gn">{x.n.toLocaleString('it-IT')}</span>
              </div>
            ))}
          </div>
          <div className="a-card a-list">
            <div className="a-ch"><h2>Cosa cercano</h2><button type="button" className="a-btn a-gh a-sm" onClick={() => apri('ricerca')}>Vedi tutte</button></div>
            {topRicerche.length === 0 && <div className="a-empty">Nessuna ricerca in questo periodo.</div>}
            {topRicerche.map((x) => (
              <div key={x.k} className="a-row p26-grow" role="button" tabIndex={0} onClick={() => setVedi(x)}>
                <span className="p26-gimg ic"><IcoTipo t="ricerca" /></span>
                <span className="a-tx"><b>«{x.titolo}»</b></span>
                <span className="p26-gn">{x.n.toLocaleString('it-IT')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="a-tool" style={{ marginTop: 14 }}>
        <div className="a-seg2">
          {(Object.keys(PERIODI) as Periodo[]).map((x) => (
            <button key={x} type="button" className={per === x ? 'a-on' : ''} onClick={() => { setPer(x); setQuante(100); vib(5); }}>{x}</button>
          ))}
        </div>
        <button type="button" className="a-btn a-gh a-sm" onClick={() => { setRows(null); load(); caricaViste(); }}><Ic n="repeat" s={15} /> Aggiorna</button>
        <button type="button" className="a-btn a-gh a-sm" onClick={esporta} disabled={!elenco.length}><Ic n="download" s={15} /> Scarica Excel</button>
      </div>

      {!rows && <div className="a-card a-empty">Caricamento…</div>}

      {rows && (
        <>
          <ConCosa list={nel} />

          <div className="a-tool" style={{ marginTop: 14 }}>
            <label className="a-fin">
              <Ic n="search" s={18} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per IP, città, regione, paese…" />
            </label>
          </div>
          <div className="a-card a-list">
            <div className="a-ch"><h2>{elenco.length === 1 ? '1 visita' : `${elenco.length.toLocaleString('it-IT')} visite`} · {per}</h2></div>
            {elenco.length === 0 && !error && <div className="a-empty">{all.length ? 'Nessuna visita in questo periodo.' : 'Nessuna visita registrata ancora.'}</div>}
            {elenco.slice(0, quante).map((v) => (
              <RigaVisita key={v.id} v={v} quando={dataOra(v.created_at)} icona={(n) => <IconaVisita nome={n} s={15} />} viste={vistePerVisita.get(v.id)} onApri={(x) => setVedi(x)} />
            ))}
            {elenco.length > quante && (
              <div className="a-empty">
                <button type="button" className="a-btn a-gh a-sm" onClick={() => setQuante((n) => n + 200)}>Mostra altre</button>
              </div>
            )}
          </div>
        </>
      )}
      {vedi && <AnteprimaSito tipo={vedi.tipo} titolo={vedi.titolo} id={vedi.id} onClose={() => setVedi(null)} />}
      {scheda && (
        <VisteScheda viste={visteNel} visite={all} prodotti={prodotti} periodo={per} tab={scheda.tab} focus={scheda.focus} onClose={() => setScheda(null)} />
      )}
    </>
  );
};

/* Box per la home del pannello: visite di oggi + andamento degli ultimi 7 giorni. */
export function useVisiteSettimana() {
  const [v, setV] = useState<{ oggi: number; giorni: number[]; pct: number | null } | null>(null);
  useEffect(() => {
    let vivo = true;
    (async () => {
      const sb = getSupabase();
      if (!sb) return;
      const t0 = inizioOggi();
      const { data } = await sb
        .from('visite')
        .select('created_at')
        .gte('created_at', new Date(t0 - 13 * GIORNO).toISOString())
        .limit(20000);
      if (!vivo || !data) return;
      const giorni = Array(14).fill(0);
      (data as { created_at: string }[]).forEach((r) => {
        const i = Math.floor((new Date(r.created_at).getTime() - (t0 - 13 * GIORNO)) / GIORNO);
        if (i >= 0 && i < 14) giorni[i]++;
      });
      const prima = giorni.slice(0, 7).reduce((a, b) => a + b, 0);
      const ora = giorni.slice(7).reduce((a, b) => a + b, 0);
      setV({ oggi: giorni[13], giorni: giorni.slice(7), pct: prima > 0 ? Math.round(((ora - prima) / prima) * 100) : null });
    })().catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return v;
}
