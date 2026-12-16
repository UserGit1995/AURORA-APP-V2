import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IconeRiga } from './iconeVisite';
import { Ic, vib } from '../Icona';
import { getSupabase } from '../../services/supabase';
import { segnaNonContare } from '../../utils/trackVisit';
import { P26Mappa, P26KpiFoto, P26BarreSorgenti, P26Sorgenti, P26Luoghi, sorgente, SrcK } from './VisiteLuoghi';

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
  useEffect(() => {
    load();
  }, [load]);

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

      <div className="a-tool" style={{ marginTop: 14 }}>
        <div className="a-seg2">
          {(Object.keys(PERIODI) as Periodo[]).map((x) => (
            <button key={x} type="button" className={per === x ? 'a-on' : ''} onClick={() => { setPer(x); setQuante(100); vib(5); }}>{x}</button>
          ))}
        </div>
        <button type="button" className="a-btn a-gh a-sm" onClick={() => { setRows(null); load(); }}><Ic n="repeat" s={15} /> Aggiorna</button>
        <button type="button" className="a-btn a-gh a-sm" onClick={esporta} disabled={!elenco.length}><Ic n="download" s={15} /> Scarica Excel</button>
      </div>

      {!rows && <div className="a-card a-empty">Caricamento…</div>}

      {rows && (
        <>
          <div className="a-split" style={{ marginTop: 14 }}>
            <Classifica titolo="Dispositivi" icone righe={classifica(nel, (v) => v.dispositivo || '')} tot={nel.length} />
            <Classifica titolo="Sistemi" icone righe={classifica(nel, (v) => [v.sistema, v.browser].filter(Boolean).join(' · '))} tot={nel.length} />
          </div>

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
              <div key={v.id} className="a-row">
                <span className="a-oav"><Ic n={v.dispositivo === 'Computer' ? 'grid' : 'phone'} s={18} /></span>
                <span className="a-tx">
                  <b>{[v.citta, v.provincia, v.regione, v.paese].filter(Boolean).join(', ') || 'Posizione sconosciuta'}</b>
                  <small>{[dataOra(v.created_at), `IP ${v.ip || '—'}`, [v.dispositivo, v.sistema, v.browser].filter(Boolean).join(' '), sito(v.provenienza)].filter(Boolean).join(' · ')}</small>
                </span>
              </div>
            ))}
            {elenco.length > quante && (
              <div className="a-empty">
                <button type="button" className="a-btn a-gh a-sm" onClick={() => setQuante((n) => n + 200)}>Mostra altre</button>
              </div>
            )}
          </div>
        </>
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
