import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getSupabase } from '../../../services/supabase';
import { segnaNonContare } from '../../../utils/trackVisit';
import { useAdmin } from '../../../context/AdminContext';
import { SORGENTI, sorgente, SrcK, isoDi, bandierina, useCitta, useImmagini, percorso, VistaBreve } from '../VisiteLuoghi';
import { VisteScheda, SchedaTab, AnteprimaSito } from '../VisteScheda';
import { Ico, usePacts } from './ShellXP';

/* Visite al sito in stile Windows XP, uguale all'artefatto approvato:
   riquadri, grafico a colori per provenienza, mappa vettoriale con i collegati in tempo reale,
   provenienze, città, dispositivi e ultime visite. Dati veri dalle tabelle visite e visite_pagine. */

type Visita = {
  id: number; created_at: string; visitatore: string | null; ip: string | null;
  paese: string | null; regione: string | null; provincia: string | null; citta: string | null; cap: string | null;
  lat?: number | null; lon?: number | null; pagina: string | null; provenienza: string | null;
  dispositivo: string | null; browser: string | null; sistema: string | null;
};
type Vista = { id: number; created_at: string; visitatore: string | null; tipo: string; titolo: string; prodotto_id: string | null; codice: string | null; percorso: string | null };

const GIORNO = 24 * 3600 * 1000;
const LIVE_MIN = 5;
const PERIODI = [['Oggi', 'Oggi'], ['7 giorni', 'Ultimi 7 giorni'], ['30 giorni', 'Ultimi 30 giorni'], ['12 mesi', 'Ultimi 12 mesi']] as const;
type Periodo = typeof PERIODI[number][0];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const MESI3 = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const NOMI_TIPO: Record<string, string> = { pagina: 'Pagina', categoria: 'Categoria', marca: 'Marca', prodotto: 'Prodotto', ricerca: 'Ricerca' };
const oggi0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const daQuando = (p: Periodo) => (p === 'Oggi' ? oggi0() : Date.now() - ({ '7 giorni': 7, '30 giorni': 30, '12 mesi': 365 } as const)[p] * GIORNO);
const nf = (n: number) => n.toLocaleString('it-IT');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const due = (n: number) => String(n).padStart(2, '0');
const quando = (iso: string, ora: number) => {
  const t = new Date(iso), ms = t.getTime();
  if (ora - ms < LIVE_MIN * 60000) return { live: true, s: `adesso · ${Math.max(1, Math.round((ora - ms) / 60000))} min` };
  const hm = `${due(t.getHours())}:${due(t.getMinutes())}`;
  if (ms >= oggi0()) return { live: false, s: `oggi ${hm}` };
  if (ms >= oggi0() - GIORNO) return { live: false, s: `ieri ${hm}` };
  return { live: false, s: `${t.getDate()} ${MESI3[t.getMonth()]}${t.getFullYear() !== new Date().getFullYear() ? ' ' + t.getFullYear() : ''} ${hm}` };
};
const SRC_COL = Object.fromEntries(SORGENTI.map((s) => [s.k, s])) as Record<SrcK, typeof SORGENTI[number]>;
const LINK = '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
const GLOBO = '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9M12 3C9.5 5.7 8.2 8.7 8.2 12s1.3 6.3 3.8 9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
const Soc: React.FC<{ k: SrcK; sm?: boolean }> = ({ k, sm }) => {
  const s = SRC_COL[k];
  return s.img
    ? <img className={sm ? 'x-socs' : 'x-soc'} src={s.img} alt="" />
    : <span className={`${sm ? 'x-socs' : 'x-soc'} x-socl`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: k === 'di' ? LINK : GLOBO }} />;
};

/* nome in italiano e stemma della città (Wikidata, con memoria nel browser) */
function useLuogo(citta: string, lat: number, lon: number, regione: string, italia: boolean) {
  const cc = useCitta(citta && lat && lon ? citta : '', lat, lon);
  const rg = useImmagini(!cc.stemma && italia && regione ? regione : '');
  return { nome: cc.nome || citta, stemma: cc.stemma || rg.stemma };
}
const Stemma: React.FC<{ src: string; sm?: boolean }> = ({ src, sm }) => {
  const [ko, setKo] = useState(false);
  return src && !ko
    ? <img className={`x-crest${sm ? ' x-sm' : ''}`} src={src} alt="" loading="lazy" onError={() => setKo(true)} />
    : <span className={`x-crest${sm ? ' x-sm' : ''}`}><Ico n="home" s={sm ? 18 : 22} /></span>;
};
const Bandiera: React.FC<{ paese: string }> = ({ paese }) => {
  const iso = isoDi(paese);
  const [ko, setKo] = useState(false);
  return iso && !ko ? <img className="x-flag" src={bandierina(iso)} alt={paese} title={paese} onError={() => setKo(true)} /> : null;
};
const sottotitolo = (v: { provincia?: string | null; regione?: string | null; paese?: string | null; citta?: string | null }) =>
  v.paese === 'Italia'
    ? [v.provincia && v.provincia.length <= 3 ? v.provincia.toUpperCase() : '', v.regione || ''].filter(Boolean).join(' · ')
    : [v.regione && v.regione.length > 3 ? v.regione : '', v.paese || ''].filter(Boolean).join(' · ');

/* ---------------- mappa vettoriale ---------------- */
type MappaDati = { W: number; H: number; S: number; TX: number; TY: number; countries: { n: string; d: string }[]; regioni: { n: string; d: string }[]; province: { n: string; s: string; d: string }[] };
let mappaP: Promise<MappaDati> | null = null;
const caricaMappa = () => (mappaP ||= fetch('/nuova/pannello/mappa.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { mappaP = null; throw e; }));
type PCitta = { key: string; n: string; v: number; lat: number; lon: number; live: number; r: Visita };
type PLive = { key: string; v: Visita; lat: number; lon: number };
const ZONE: Record<string, [number, number, number, number]> = { it: [47.2, 6.5, 36.5, 18.6], ro: [42.15, 12.1, 41.6, 12.95], eu: [59, -11, 35, 31], w: [72, -170, -52, 179] };

const SchedaLive: React.FC<{ v: Visita; ora: number; guarda: string; onX: () => void }> = ({ v, ora, guarda, onX }) => {
  const it = v.paese === 'Italia';
  const L = useLuogo(v.citta || '', Number(v.lat) || 0, Number(v.lon) || 0, v.regione || '', it);
  const k = sorgente(v.provenienza);
  return (
    <div className="x-mcard">
      <button className="x-mx" type="button" aria-label="Chiudi" onClick={onX}>×</button>
      <b className="x-mt"><i className="x-dotlive" />Collegato adesso · da {Math.max(1, Math.round((ora - new Date(v.created_at).getTime()) / 60000))} min</b>
      <div className="x-mrow"><Stemma src={L.stemma} /><span><b>{L.nome || 'Posizione sconosciuta'}</b>{v.cap ? ` – ${v.cap}` : ''} <Bandiera paese={v.paese || ''} /><br /><span className="x-muted">{sottotitolo(v)}</span></span></div>
      <div className="x-kv">
        <div><small>Indirizzo IP</small><code>{v.ip || '—'}</code></div>
        <div><small>Dispositivo</small>{v.dispositivo || '—'}</div>
        <div><small>Sistema</small>{v.sistema || '—'}</div>
        <div><small>Browser</small>{v.browser || '—'}</div>
        <div><small>Arrivato da</small><Soc k={k} sm /> {SRC_COL[k].n}</div>
        <div><small>Sta guardando</small>{guarda || '—'}</div>
      </div>
    </div>
  );
};
const SchedaCitta: React.FC<{ c: PCitta; per: string; onX: () => void }> = ({ c, per, onX }) => {
  const it = c.r.paese === 'Italia';
  const L = useLuogo(c.n, c.lat, c.lon, c.r.regione || '', it);
  return (
    <div className="x-mcard">
      <button className="x-mx" type="button" aria-label="Chiudi" onClick={onX}>×</button>
      <div className="x-mrow"><Stemma src={L.stemma} /><span><b>{L.nome}</b> <Bandiera paese={c.r.paese || ''} /><br /><span className="x-muted">{sottotitolo(c.r)}</span></span></div>
      <div className="x-kv"><div><small>Visite {per}</small><b>{nf(c.v)}</b></div><div><small>Collegati adesso</small><b>{c.live}</b></div></div>
    </div>
  );
};

const MappaXP: React.FC<{ citta: PCitta[]; live: PLive[]; ora: number; per: string; guarda: (v: Visita) => string }> = ({ citta, live, ora, per, guarda }) => {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [M, setM] = useState<MappaDati | null>(null);
  const [err, setErr] = useState(false);
  const [solo, setSolo] = useState(false);
  const [sel, setSel] = useState<{ t: 'c' | 'l'; k: string } | null>(null);
  const dati = useRef({ citta, live, solo });
  dati.current = { citta, live, solo };
  const api = useRef<{ pins: () => void; fit: (z: string) => void; zoomC: (f: number) => void } | null>(null);

  useEffect(() => { caricaMappa().then(setM).catch(() => setErr(true)); }, []);

  useEffect(() => {
    const s = svg.current, b = box.current;
    if (!M || !s || !b) return;
    const P = (lat: number, lon: number) => [M.S * lon * Math.PI / 180 + M.TX, M.TY - M.S * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
    s.innerHTML = `<rect x="-5000" y="-5000" width="${M.W + 10000}" height="${M.H + 10000}" fill="#a9d0f5"/>
      <g class="x-mpaesi">${M.countries.map((c) => `<path d="${c.d}"${c.n === 'Italia' ? ' class="x-itl"' : ''}><title>${esc(c.n)}</title></path>`).join('')}</g>
      <g class="x-mprov">${M.province.map((p) => `<path d="${p.d}"><title>Provincia di ${esc(p.n)} (${esc(p.s)})</title></path>`).join('')}</g>
      <g class="x-mreg">${M.regioni.map((r) => `<path d="${r.d}"><title>${esc(r.n)}</title></path>`).join('')}</g>
      <g class="x-mpins"></g>`;
    const gp = s.querySelector('.x-mpins') as SVGGElement;
    const vb = { x: 0, y: 0, w: 1, h: 1 };
    const k = () => vb.w / Math.max(1, b.clientWidth);
    const pins = () => {
      const sc = k(), { citta: cc, live: ll, solo: so } = dati.current;
      const max = Math.max(1, ...cc.map((c) => c.v));
      let g = '';
      if (!so) cc.forEach((c) => {
        const [x, y] = P(c.lat, c.lon), r = 4 + 9 * Math.sqrt(c.v / max);
        g += `<g class="x-pin" data-c="${esc(c.key)}" transform="translate(${x} ${y}) scale(${sc})"><circle r="${r + 2}" fill="#fff" opacity=".8"/><circle r="${r}" fill="#2c7be0" stroke="#0b3577" stroke-width="1.4"/>${c.v > 9 ? `<text y="3.5" text-anchor="middle" font-size="9" font-weight="bold" fill="#fff">${c.v > 999 ? Math.round(c.v / 1000) + 'k' : c.v}</text>` : ''}${sc < 60 ? `<text x="${r + 4}" y="4" font-size="11" font-weight="bold" fill="#0d1f38" stroke="#fff" stroke-width="3" paint-order="stroke">${esc(c.n)}</text>` : ''}</g>`;
      });
      ll.forEach((l) => {
        const [x, y] = P(l.lat, l.lon);
        g += `<g class="x-pin x-live" data-l="${esc(l.key)}" transform="translate(${x} ${y}) scale(${sc})"><circle class="x-pulse" r="10" fill="#e33b26"/><path d="M0 0c-1.5-4-8-9.5-8-15.5a8 8 0 0 1 16 0c0 6-6.5 11.5-8 15.5z" fill="#e33b26" stroke="#8a1a0b" stroke-width="1.2"/><circle cy="-15.5" r="3.2" fill="#fff"/></g>`;
      });
      gp.innerHTML = g;
    };
    const set = () => { s.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); pins(); };
    const fit = (z: string) => {
      const [la1, lo1, la2, lo2] = ZONE[z];
      const [x1, y1] = P(la1, lo1), [x2, y2] = P(la2, lo2), r = b.clientWidth / Math.max(1, b.clientHeight);
      let w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
      if (w / h > r) h = w / r; else w = h * r;
      vb.x = (x1 + x2) / 2 - w / 2; vb.y = (y1 + y2) / 2 - h / 2; vb.w = w; vb.h = h; set();
    };
    const toMap = (cx: number, cy: number) => { const r = s.getBoundingClientRect(); return [vb.x + (cx - r.left) / r.width * vb.w, vb.y + (cy - r.top) / r.height * vb.h]; };
    const zoom = (f: number, cx: number, cy: number) => {
      const [mx, my] = toMap(cx, cy), nw = Math.min(M.W * 1.2, Math.max(25, vb.w / f)), g = nw / vb.w;
      vb.x = mx - (mx - vb.x) * g; vb.y = my - (my - vb.y) * g; vb.w = nw; vb.h *= g; set();
    };
    const zoomC = (f: number) => { const r = s.getBoundingClientRect(); zoom(f, r.left + r.width / 2, r.top + r.height / 2); };
    const pt = new Map<number, [number, number]>();
    let last: number | null = null, mosso = 0;
    const down = (e: PointerEvent) => { try { s.setPointerCapture(e.pointerId); } catch { /* niente */ } pt.set(e.pointerId, [e.clientX, e.clientY]); last = null; mosso = 0; };
    const move = (e: PointerEvent) => {
      const prev = pt.get(e.pointerId); if (!prev) return;
      pt.set(e.pointerId, [e.clientX, e.clientY]);
      mosso += Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]);
      if (mosso > 6) setSel(null);
      if (pt.size === 1) { const r = s.getBoundingClientRect(); vb.x -= (e.clientX - prev[0]) / r.width * vb.w; vb.y -= (e.clientY - prev[1]) / r.height * vb.h; set(); }
      else if (pt.size === 2) { const [a, c] = [...pt.values()]; const d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (last) zoom(d / last, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2); last = d; }
    };
    const up = (e: PointerEvent) => { pt.delete(e.pointerId); if (pt.size < 2) last = null; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY); };
    const click = (e: MouseEvent) => {
      if (mosso > 6) return;
      const p = (e.target as Element).closest('.x-pin') as SVGGElement | null;
      if (!p) { setSel(null); return; }
      setSel(p.dataset.l != null ? { t: 'l', k: p.dataset.l } : { t: 'c', k: p.dataset.c || '' });
    };
    s.addEventListener('pointerdown', down); s.addEventListener('pointermove', move);
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    s.addEventListener('wheel', wheel, { passive: false }); s.addEventListener('click', click);
    api.current = { pins, fit, zoomC };
    requestAnimationFrame(() => fit('it'));
    const ro = new ResizeObserver(() => {
      if (!b.clientWidth) return;
      const cy = vb.y + vb.h / 2; vb.h = vb.w * b.clientHeight / b.clientWidth; vb.y = cy - vb.h / 2; set();
    });
    ro.observe(b);
    return () => {
      ro.disconnect(); api.current = null;
      s.removeEventListener('pointerdown', down); s.removeEventListener('pointermove', move);
      s.removeEventListener('pointerup', up); s.removeEventListener('pointercancel', up);
      s.removeEventListener('wheel', wheel); s.removeEventListener('click', click);
    };
  }, [M]);
  useEffect(() => { api.current?.pins(); }, [citta, live, solo]);

  const cSel = sel?.t === 'c' ? citta.find((c) => c.key === sel.k) : undefined;
  const lSel = sel?.t === 'l' ? live.find((l) => l.key === sel.k) : undefined;
  return (
    <fieldset className="x-box"><legend>Mappa dei visitatori</legend>
      <div className="x-mapbar">
        <span className="x-livecount"><i className="x-dotlive" /><b>{live.length}</b> collegati adesso</span>
        <span className="x-grow" />
        {([['it', 'Italia'], ['ro', 'Roma'], ['eu', 'Europa'], ['w', 'Mondo']] as const).map(([z, l]) => (
          <button key={z} className="x-btn" type="button" onClick={() => { setSel(null); api.current?.fit(z); }}>{l}</button>
        ))}
        <label className="x-chk"><input type="checkbox" checked={solo} onChange={(e) => setSolo(e.target.checked)} /> Solo collegati adesso</label>
      </div>
      <div className="x-mapbox" ref={box}>
        <svg ref={svg} aria-label="Mappa dei visitatori" />
        {!M && <div className="x-mload">{err ? 'Mappa non disponibile: controlla la connessione.' : 'Caricamento della mappa…'}</div>}
        <div className="x-mzoom">
          <button type="button" aria-label="Ingrandisci" onClick={() => api.current?.zoomC(1.6)}>+</button>
          <button type="button" aria-label="Rimpicciolisci" onClick={() => api.current?.zoomC(0.625)}>−</button>
        </div>
        {lSel && <SchedaLive v={lSel.v} ora={ora} guarda={guarda(lSel.v)} onX={() => setSel(null)} />}
        {cSel && <SchedaCitta c={cSel} per={per} onX={() => setSel(null)} />}
      </div>
      <div className="x-mleg"><span><i className="x-pinb" />città con visite</span><span><i className="x-pinr" />collegati adesso</span><span className="x-muted">Trascina per spostare la mappa, rotellina o due dita per ingrandire.</span></div>
    </fieldset>
  );
};

/* ---------------- grafico visite nel tempo ---------------- */
const GraficoXP: React.FC<{ righe: Visita[]; per: Periodo; solo: SrcK | null; onSolo: (k: SrcK) => void; srcs: SrcK[] }> = ({ righe, per, solo, onSolo, srcs }) => {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(600);
  const [tip, setTip] = useState<{ i: number; x: number } | null>(null);
  useEffect(() => {
    const b = box.current; if (!b) return;
    const ro = new ResizeObserver(() => setW(Math.max(280, b.clientWidth)));
    ro.observe(b); return () => ro.disconnect();
  }, []);
  const colonne = useMemo(() => {
    const now = new Date();
    let n: number, idx: (t: Date) => number, nome: (i: number) => string, etich: (i: number) => string;
    if (per === 'Oggi') {
      n = 24; idx = (t) => t.getHours(); nome = (i) => `ore ${due(i)}:00`; etich = (i) => String(i);
    } else if (per === '12 mesi') {
      n = 12; const m0 = now.getFullYear() * 12 + now.getMonth() - 11;
      idx = (t) => t.getFullYear() * 12 + t.getMonth() - m0;
      nome = (i) => `${MESI[(m0 + i) % 12]} ${Math.floor((m0 + i) / 12)}`; etich = (i) => MESI3[(m0 + i) % 12];
    } else {
      n = per === '7 giorni' ? 7 : 30; const g0 = oggi0() - (n - 1) * GIORNO;
      idx = (t) => Math.floor((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - g0) / GIORNO + 0.5);
      nome = (i) => { const d = new Date(g0 + i * GIORNO + 3600000); return `${d.getDate()} ${MESI[d.getMonth()]}`; };
      etich = (i) => String(new Date(g0 + i * GIORNO + 3600000).getDate());
    }
    const c = Array.from({ length: n }, () => ({} as Record<string, number>));
    righe.forEach((v) => { const i = idx(new Date(v.created_at)); if (i >= 0 && i < n) { const k = sorgente(v.provenienza); c[i][k] = (c[i][k] || 0) + 1; } });
    return { c, nome, etich };
  }, [righe, per]);
  const vis = (k: SrcK) => solo == null || solo === k;
  const H = 210, pl = 26, pb = 22, top = 26, N = colonne.c.length;
  const somme = colonne.c.map((d) => srcs.reduce((x, k) => x + (vis(k) ? d[k] || 0 : 0), 0));
  const mx = Math.max(1, ...somme);
  const cw = (W - pl) / N, bw = Math.max(4, Math.min(48, cw * 0.66)), y = (v: number) => top + (H - top - pb) * (1 - v / mx);
  const passo = Math.max(1, Math.ceil(N / (W < 500 ? 6 : 10)));
  const mostra = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - pl * r.width / W) / (cw * r.width / W));
    if (i < 0 || i >= N) { setTip(null); return; }
    setTip({ i, x: e.clientX - r.left });
  };
  const tw = 170;
  return (
    <fieldset className="x-box"><legend>Visite nel tempo</legend>
      <div className="x-vchart" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ height: H }} onPointerMove={mostra} onPointerDown={mostra} onPointerLeave={(e) => e.pointerType === 'mouse' && setTip(null)}>
          <defs><linearGradient id="x-vgl" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".12" /></linearGradient></defs>
          {[0, 0.5, 1].map((f) => { const v = Math.round(mx * f); return <g key={f}><line x1={pl} x2={W} y1={y(v)} y2={y(v)} stroke="#e3e6ee" /><text x={pl - 6} y={y(v) + 4} fontSize="11" textAnchor="end" fill="#777">{v}</text></g>; })}
          {colonne.c.map((d, i) => {
            const x = pl + i * cw + (cw - bw) / 2;
            let yy = H - pb, main: SrcK | null = null, mv = 0;
            const rect = srcs.map((k) => {
              const v = d[k] || 0; if (!vis(k) || !v) return null;
              const h = (H - top - pb) * v / mx; yy -= h;
              if (v > mv) { mv = v; main = k; }
              return <rect key={k} x={x} y={yy} width={bw} height={h + 0.4} fill={SRC_COL[k].c} />;
            });
            const im = main ? SRC_COL[main as SrcK].img : '';
            const s = Math.min(bw, 14);
            return (
              <g key={i}>
                {rect}
                {yy < H - pb && <rect x={x} y={yy} width={bw} height={H - pb - yy} fill="url(#x-vgl)" rx="1" />}
                {im && bw >= 9 && yy < H - pb && <image href={im} x={x + bw / 2 - s / 2} y={yy - s - 3} width={s} height={s} />}
                {i % passo === 0 && <text x={pl + i * cw + cw / 2} y={H - 6} fontSize="11" textAnchor="middle" fill="#777">{colonne.etich(i)}</text>}
              </g>
            );
          })}
        </svg>
        {tip && (
          <div className="x-vtip" style={{ left: Math.min(Math.max(4, tip.x - tw / 2), W - tw - 4) }}>
            <b>{colonne.nome(tip.i)}</b>
            {srcs.filter((k) => vis(k) && colonne.c[tip.i][k]).map((k) => <span key={k}><Soc k={k} sm /> {SRC_COL[k].n} <b>{colonne.c[tip.i][k]}</b></span>)}
            {!srcs.some((k) => vis(k) && colonne.c[tip.i][k]) && <span>Nessuna visita</span>}
          </div>
        )}
      </div>
      <div className="x-legenda">
        {srcs.map((k) => (
          <button key={k} type="button" className={`x-lgb${solo === k ? ' x-on' : ''}${solo != null && solo !== k ? ' x-off' : ''}`} onClick={() => onSolo(k)}>
            <Soc k={k} sm /><i style={{ background: SRC_COL[k].c }} />{SRC_COL[k].n}
          </button>
        ))}
      </div>
    </fieldset>
  );
};

/* ---------------- righe con stemma ---------------- */
const RigaCitta: React.FC<{ c: PCitta }> = ({ c }) => {
  const L = useLuogo(c.n, c.lat, c.lon, c.r.regione || '', c.r.paese === 'Italia');
  return (
    <tr className="x-row">
      <td className="x-th"><Stemma src={L.stemma} /></td>
      <td><span className="x-nw"><b>{L.nome}</b> <Bandiera paese={c.r.paese || ''} /></span><br /><span className="x-muted">{sottotitolo(c.r)}</span></td>
      <td className="x-r">{nf(c.v)}</td>
    </tr>
  );
};
const RigaVisita: React.FC<{ v: Visita; ora: number; pag: string }> = ({ v, ora, pag }) => {
  const it = v.paese === 'Italia';
  const L = useLuogo(v.citta || '', Number(v.lat) || 0, Number(v.lon) || 0, v.regione || '', it);
  const q = quando(v.created_at, ora);
  const k = sorgente(v.provenienza);
  const pc = v.dispositivo === 'Computer';
  return (
    <tr className="x-row">
      <td>{q.live ? <span className="x-st x-r"><i className="x-blink" /><b>{q.s}</b></span> : q.s}</td>
      <td><span className="x-nw"><Stemma src={L.stemma} sm /> <b>{L.nome || v.regione || v.paese || 'Sconosciuta'}</b> <Bandiera paese={v.paese || ''} /></span>{sottotitolo(v) ? <><br /><span className="x-muted">{sottotitolo(v)}</span></> : null}</td>
      <td><code>{v.ip || '—'}</code></td>
      <td className="x-hm"><Ico n={pc ? 'dash' : v.dispositivo === 'Tablet' ? 'tablet' : 'phone'} s={16} /> {v.dispositivo || '—'}<br /><span className="x-muted">{[v.sistema, v.browser].filter(Boolean).join(' · ')}</span></td>
      <td className="x-hm"><Soc k={k} sm /> {SRC_COL[k].n}</td>
      <td className="x-hm"><span className="x-muted" title={pag}>{pag}</span></td>
    </tr>
  );
};

/* ---------------- pagina ---------------- */
export const VisiteXP: React.FC<{ toast: (t: string) => void }> = ({ toast }) => {
  const pacts = usePacts();
  const [rows, setRows] = useState<Visita[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [per, setPer] = useState<Periodo>('30 giorni');
  const [solo, setSolo] = useState<SrcK | null>(null);
  const [pagina, setPagina] = useState(0);
  const [viste, setViste] = useState<Vista[]>([]);
  const [visteErr, setVisteErr] = useState<string | null>(null);
  const [ora, setOra] = useState(() => Date.now());

  useEffect(() => { segnaNonContare(); }, []);
  const load = useCallback(async () => {
    setError(null);
    const sb = getSupabase();
    if (!sb) { setError('Database non disponibile.'); setRows([]); return; }
    const since = new Date(Date.now() - 365 * GIORNO).toISOString();
    const out: Visita[] = [];
    for (let from = 0; from < 50000; from += 1000) {
      const { data, error: e } = await sb.from('visite').select('*').gte('created_at', since).order('created_at', { ascending: false }).range(from, from + 999);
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
  const caricaViste = useCallback(async () => {
    const sb = getSupabase(); if (!sb) return;
    const since = new Date(Date.now() - 365 * GIORNO).toISOString();
    const out: Vista[] = [];
    for (let from = 0; from < 100000; from += 1000) {
      const { data, error: e } = await sb.from('visite_pagine').select('*').gte('created_at', since).order('created_at', { ascending: false }).range(from, from + 999);
      if (e) {
        setVisteErr(/visite_pagine|schema cache|does not exist|could not find/i.test(e.message)
          ? 'Per vedere pagine e prodotti guardati dai visitatori esegui una volta lo script visite_pagine.sql su Supabase.'
          : 'Pagine viste non disponibili: ' + e.message);
        return;
      }
      out.push(...((data as Vista[]) || []));
      if (!data || data.length < 1000) break;
    }
    setVisteErr(null); setViste(out);
  }, []);
  useEffect(() => { load(); caricaViste(); }, [load, caricaViste]);

  // in tempo reale: ogni 15 secondi arrivano le visite nuove
  const rif = useRef<{ r: Visita[] | null; v: Vista[] }>({ r: null, v: [] });
  rif.current = { r: rows, v: viste };
  useEffect(() => {
    const t = window.setInterval(async () => {
      setOra(Date.now());
      const sb = getSupabase();
      if (!sb || document.hidden) return;
      const u = rif.current.r?.[0]?.created_at;
      if (u) {
        const { data } = await sb.from('visite').select('*').gt('created_at', u).order('created_at', { ascending: false }).limit(500);
        if (data && data.length) setRows((r) => { const ids = new Set((r || []).map((x) => x.id)); const n = (data as Visita[]).filter((x) => !ids.has(x.id)); return n.length ? [...n, ...(r || [])] : r; });
      }
      const uv = rif.current.v[0]?.created_at;
      if (uv) {
        const { data } = await sb.from('visite_pagine').select('*').gt('created_at', uv).order('created_at', { ascending: false }).limit(1000);
        if (data && data.length) setViste((r) => { const ids = new Set(r.map((x) => x.id)); const n = (data as Vista[]).filter((x) => !ids.has(x.id)); return n.length ? [...n, ...r] : r; });
      }
    }, 15000);
    return () => window.clearInterval(t);
  }, []);

  const all = rows || [];
  const nel = useMemo(() => { const t = daQuando(per); return all.filter((v) => new Date(v.created_at).getTime() >= t); }, [all, per]);
  const nelSrc = useMemo(() => (solo ? nel.filter((v) => sorgente(v.provenienza) === solo) : nel), [nel, solo]);
  const unici = (l: Visita[]) => new Set(l.map((v) => v.visitatore || v.ip || String(v.id))).size;
  const perTesto = per === 'Oggi' ? 'oggi' : `in ${per}`;

  // cosa ha guardato ogni visita (viste dello stesso visitatore fino alla visita successiva)
  const perVisita = useMemo(() => {
    const out = new Map<number, Vista[]>();
    if (!viste.length) return out;
    const pv = new Map<string, Vista[]>();
    viste.forEach((x) => { if (x.visitatore) { const a = pv.get(x.visitatore) || []; a.push(x); pv.set(x.visitatore, a); } });
    const vv = new Map<string, Visita[]>();
    all.forEach((v) => { if (v.visitatore) { const a = vv.get(v.visitatore) || []; a.push(v); vv.set(v.visitatore, a); } });
    vv.forEach((lista, chi) => {
      const ev = (pv.get(chi) || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
      if (!ev.length) return;
      const ord = lista.slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
      ord.forEach((v, i) => {
        const da = new Date(v.created_at).getTime() - 15000;
        const a = i + 1 < ord.length ? new Date(ord[i + 1].created_at).getTime() - 15000 : Infinity;
        const sue = ev.filter((x) => { const t = new Date(x.created_at).getTime(); return t >= da && t < a; });
        if (sue.length) out.set(v.id, sue);
      });
    });
    return out;
  }, [viste, all]);
  const guarda = useCallback((v: Visita) => { const l = perVisita.get(v.id); return l && l.length ? l[l.length - 1].titolo : percorso(v.pagina); }, [perVisita]);
  const pagineDi = useCallback((v: Visita) => { const l = perVisita.get(v.id); return l && l.length ? l.map((x) => x.titolo).join(' › ') : percorso(v.pagina); }, [perVisita]);

  // tempo medio sul sito: dall'arrivo all'ultima pagina guardata (al massimo 30 minuti)
  const tempo = useMemo(() => {
    let tot = 0, n = 0;
    nelSrc.forEach((v) => {
      const l = perVisita.get(v.id); if (!l || !l.length) return;
      const d = new Date(l[l.length - 1].created_at).getTime() - new Date(v.created_at).getTime();
      if (d > 5000) { tot += Math.min(d, 30 * 60000); n++; }
    });
    if (!n) return '—';
    const s = Math.round(tot / n / 1000);
    return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
  }, [nelSrc, perVisita]);

  // collegati adesso: ultimi 5 minuti, una persona una volta sola
  const liveV = useMemo(() => {
    const lim = ora - LIVE_MIN * 60000, m = new Map<string, Visita>();
    all.forEach((v) => { if (new Date(v.created_at).getTime() >= lim) { const k = v.visitatore || v.ip || String(v.id); if (!m.has(k)) m.set(k, v); } });
    return [...m.values()];
  }, [all, ora]);
  const live = useMemo<PLive[]>(() => liveV.filter((v) => Number(v.lat) && Number(v.lon)).map((v) => ({ key: String(v.id), v, lat: Number(v.lat), lon: Number(v.lon) })), [liveV]);

  const citta = useMemo<PCitta[]>(() => {
    const m = new Map<string, PCitta & { la: number; lo: number; c: number }>();
    const liveK = new Set(liveV.map((v) => ((v.citta || '') + '|' + (v.paese || '')).toLowerCase()));
    nelSrc.forEach((r) => {
      const n = (r.citta || '').trim(), lat = Number(r.lat), lon = Number(r.lon);
      if (!n || !lat || !lon) return;
      const key = (n + '|' + (r.paese || '')).toLowerCase();
      const o = m.get(key);
      if (o) { o.v++; o.la += lat; o.lo += lon; o.c++; } else m.set(key, { key, n, v: 1, lat, lon, live: 0, r, la: lat, lo: lon, c: 1 });
    });
    return [...m.values()].map((p) => ({ key: p.key, n: p.n, v: p.v, r: p.r, lat: p.la / p.c, lon: p.lo / p.c, live: liveK.has(p.key) ? liveV.filter((v) => ((v.citta || '') + '|' + (v.paese || '')).toLowerCase() === p.key).length : 0 })).sort((a, b) => b.v - a.v);
  }, [nelSrc, liveV]);

  const srcs = useMemo(() => SORGENTI.map((s) => s.k).filter((k) => k !== 'al' || nel.some((v) => sorgente(v.provenienza) === 'al')), [nel]);
  const conta = useMemo(() => { const c: Record<string, number> = {}; nel.forEach((v) => { const k = sorgente(v.provenienza); c[k] = (c[k] || 0) + 1; }); return c; }, [nel]);
  const maxSrc = Math.max(1, ...srcs.map((k) => conta[k] || 0));
  const sceglI = (k: SrcK) => { setSolo((s) => (s === k ? null : k)); setPagina(0); };

  // con cosa si collegano
  const pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);
  const tel = nelSrc.filter((v) => v.dispositivo === 'Telefono');
  const tab = nelSrc.filter((v) => v.dispositivo === 'Tablet');
  const pc = nelSrc.filter((v) => v.dispositivo === 'Computer');
  const mob = [...tel, ...tab];
  const classifica = (l: Visita[], f: (v: Visita) => string, n = 6) => {
    const m = new Map<string, number>();
    l.forEach((v) => { const k = f(v); if (k) m.set(k, (m.get(k) || 0) + 1); });
    const tot = [...m.values()].reduce((a, b) => a + b, 0);
    return { righe: [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n), tot };
  };
  const blocco = (tit: string, ic: string, c: { righe: [string, number][]; tot: number }, col: string, vuoto = 'Nessun dato in questo periodo.') => (
    <div className="x-devc" key={tit}>
      <h4><Ico n={ic} s={18} />{tit}</h4>
      {c.righe.length === 0 && <p className="x-muted" style={{ margin: '4px 0' }}>{vuoto}</p>}
      {c.righe.map(([n, v]) => (
        <div className="x-drow" key={n}><span className="x-dn">{n}</span><span className="x-dp">{pct(v, c.tot)}%</span><span className="x-sbar"><i style={{ width: `${Math.max(2, pct(v, c.tot))}%`, background: col }} /></span></div>
      ))}
    </div>
  );

  // pagine e prodotti guardati (funzione del pannello di prima, tenuta)
  const { productsList } = useAdmin();
  const prodotti = useMemo(() => { const m = new Map<string, { image: string; name: string; code?: string }>(); productsList.forEach((p) => m.set(p.id, { image: p.image, name: p.name, code: p.code })); return m; }, [productsList]);
  const visteNel = useMemo(() => { const t = daQuando(per); return viste.filter((x) => new Date(x.created_at).getTime() >= t); }, [viste, per]);
  const top = (tipi: string[], n = 8) => {
    const m = new Map<string, { k: string; tipo: string; titolo: string; img: string; id: string | null; n: number }>();
    visteNel.forEach((x) => {
      if (!tipi.includes(x.tipo)) return;
      const k = x.tipo + '|' + (x.prodotto_id || x.titolo.toLowerCase());
      const o = m.get(k);
      if (o) o.n++; else m.set(k, { k, tipo: x.tipo, titolo: x.titolo, img: (x.prodotto_id && prodotti.get(x.prodotto_id)?.image) || '', id: x.prodotto_id, n: 1 });
    });
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, n);
  };
  const [scheda, setScheda] = useState<SchedaTab | null>(null);
  const [vedi, setVedi] = useState<VistaBreve | null>(null);

  const esporta = () => {
    const head = ['Data e ora', 'IP', 'Paese', 'Regione', 'Provincia', 'Città', 'CAP', 'Pagina', 'Provenienza', 'Dispositivo', 'Sistema', 'Browser'];
    const cell = (x: unknown) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const lines = [head.join(';'), ...nelSrc.map((v) => [new Date(v.created_at).toLocaleString('it-IT'), v.ip, v.paese, v.regione, v.provincia, v.citta, v.cap, percorso(v.pagina), SRC_COL[sorgente(v.provenienza)].n, v.dispositivo, v.sistema, v.browser].map(cell).join(';'))];
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `visite-${per.replace(' ', '-')}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Elenco visite scaricato');
  };

  const PER_PAG = 60;
  const pagine = Math.max(1, Math.ceil(nelSrc.length / PER_PAG));
  const pg = Math.min(pagina, pagine - 1);

  const azioni = (
    <>
      <select aria-label="Periodo" value={per} onChange={(e) => { setPer(e.target.value as Periodo); setPagina(0); }}>
        {PERIODI.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      <button className="x-btn" type="button" onClick={esporta} disabled={!nelSrc.length}><Ico n="excel" />Scarica Excel</button>
    </>
  );

  return (
    <div className="x-visite">
      {pacts ? createPortal(azioni, pacts) : <div className="x-acts" style={{ marginBottom: 12 }}>{azioni}</div>}
      {error && <div className="x-note x-warnbox"><Ico n="warn" s={20} />{error}</div>}
      {!rows && <p className="x-note">Caricamento delle visite…</p>}

      <div className="x-tiles">
        <div className="x-tile x-livet"><span className="x-ic x-tic"><i className="x-dotlive x-big" /></span><span><b>{liveV.length}</b><small>collegati adesso</small></span></div>
        <div className="x-tile"><Ico n="eye" s={36} /><span><b>{nf(nelSrc.length)}</b><small>visite {perTesto}</small></span></div>
        <div className="x-tile"><Ico n="users" s={36} /><span><b>{nf(unici(nelSrc))}</b><small>persone diverse</small></span></div>
        <div className="x-tile"><Ico n="phone" s={36} /><span><b>{pct(tel.length, nelSrc.length)}%</b><small>da telefono</small></span></div>
        <div className="x-tile"><Ico n="timer" s={36} /><span><b>{tempo}</b><small>tempo medio sul sito</small></span></div>
      </div>

      <GraficoXP righe={nel} per={per} solo={solo} onSolo={sceglI} srcs={srcs} />

      <MappaXP citta={citta} live={live} ora={ora} per={perTesto} guarda={guarda} />

      <div className="x-grid2">
        <fieldset className="x-box"><legend>Da dove arrivano</legend>
          <div className="x-srcs">
            {srcs.map((k) => (
              <button key={k} type="button" className={`x-srow${solo === k ? ' x-on' : ''}`} onClick={() => sceglI(k)}>
                <Soc k={k} />
                <span className="x-stx"><b>{SRC_COL[k].n}</b><span className="x-sbar"><i style={{ width: `${((conta[k] || 0) / maxSrc) * 100}%`, background: SRC_COL[k].c }} /></span></span>
                <span className="x-sn"><b>{pct(conta[k] || 0, nel.length)}%</b><small>{nf(conta[k] || 0)} visite</small></span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="x-box"><legend>Da dove si collegano</legend>
          <div className="x-lv x-lvh">
            <table className="x-lt">
              <thead><tr><th className="x-thi" /><th>Città</th><th className="x-r">Visite</th></tr></thead>
              <tbody>
                {citta.slice(0, 100).map((c) => <RigaCitta key={c.key} c={c} />)}
                {!citta.length && <tr><td colSpan={3} className="x-empty">Nessuna città in questo periodo.</td></tr>}
              </tbody>
            </table>
          </div>
        </fieldset>
      </div>

      <fieldset className="x-box"><legend>Con cosa si collegano</legend>
        <div className="x-devtop">
          <div className="x-devk"><Ico n="phone" s={30} /><b>{pct(tel.length, nelSrc.length)}%</b><small>da telefono</small></div>
          <div className="x-devk"><Ico n="dash" s={30} /><b>{pct(pc.length, nelSrc.length)}%</b><small>da computer</small></div>
          <div className="x-devk"><Ico n="tablet" s={30} /><b>{pct(tab.length, nelSrc.length)}%</b><small>da tablet</small></div>
        </div>
        <div className="x-devcols">
          {blocco('Sistema del telefono', 'phone', classifica(mob, (v) => v.sistema || ''), '#4285F4')}
          {blocco('Browser del telefono', 'eye', classifica(mob, (v) => v.browser || ''), '#2fb52f')}
          {blocco('Sistema del computer', 'dash', classifica(pc, (v) => v.sistema || ''), '#7d5bd6')}
          {blocco('Browser del computer', 'eye', classifica(pc, (v) => v.browser || ''), '#f08a24')}
          {blocco('Modelli di telefono', 'phone', classifica(mob, (v) => (v as Visita & { modello?: string | null }).modello || ''), '#e04a2a', 'Il modello del telefono non viene ancora registrato dal sito.')}
        </div>
      </fieldset>

      <fieldset className="x-box"><legend>Ultime visite</legend>
        <div className="x-lv">
          <table className="x-lt x-fix">
            <colgroup><col style={{ width: 130 }} /><col /><col style={{ width: 130 }} /><col className="x-hm" /><col className="x-hm" style={{ width: 140 }} /><col className="x-hm" /></colgroup>
            <thead><tr><th>Quando</th><th>Città</th><th>Indirizzo IP</th><th className="x-hm">Dispositivo</th><th className="x-hm">Arrivato da</th><th className="x-hm">Pagina</th></tr></thead>
            <tbody>
              {nelSrc.slice(pg * PER_PAG, pg * PER_PAG + PER_PAG).map((v) => <RigaVisita key={v.id} v={v} ora={ora} pag={pagineDi(v)} />)}
              {!nelSrc.length && rows && <tr><td colSpan={6} className="x-empty">{all.length ? 'Nessuna visita in questo periodo.' : 'Nessuna visita registrata ancora.'}</td></tr>}
            </tbody>
          </table>
        </div>
        {pagine > 1 && (
          <div className="x-pager">{nf(nelSrc.length)} visite · pagina {pg + 1} di {pagine}
            <button className="x-btn" type="button" disabled={!pg} onClick={() => setPagina(pg - 1)}>‹ Precedente</button>
            <button className="x-btn" type="button" disabled={pg >= pagine - 1} onClick={() => setPagina(pg + 1)}>Successiva ›</button>
          </div>
        )}
      </fieldset>

      {visteErr ? <div className="x-note x-warnbox"><Ico n="info" s={20} />{visteErr}</div> : (
        <fieldset className="x-box"><legend>Pagine e prodotti guardati</legend>
          <div className="x-guarda">
            {([['Prodotti più guardati', ['prodotto'], 'prodotto'], ['Pagine, categorie e marche', ['pagina', 'categoria', 'marca'], 'pagina'], ['Cosa cercano', ['ricerca'], 'ricerca']] as [string, string[], SchedaTab][]).map(([t, tipi, tb]) => {
              const l = top(tipi);
              return (
                <div className="x-devc" key={t}>
                  <h4><Ico n={tb === 'prodotto' ? 'package' : tb === 'ricerca' ? 'search' : 'doc'} s={18} />{t}<button type="button" className="x-btn x-sm" onClick={() => setScheda(tb)}>Vedi tutti</button></h4>
                  {!l.length && <p className="x-muted" style={{ margin: '4px 0' }}>Niente in questo periodo.</p>}
                  {l.map((x) => (
                    <button type="button" key={x.k} className="x-grow2" onClick={() => setVedi({ tipo: x.tipo, titolo: x.titolo, img: x.img, id: x.id })}>
                      {x.img ? <img src={x.img} alt="" loading="lazy" /> : <Ico n={x.tipo === 'prodotto' ? 'package' : x.tipo === 'ricerca' ? 'search' : 'doc'} s={24} />}
                      <span><b>{x.tipo === 'ricerca' ? `«${x.titolo}»` : x.titolo}</b>{x.tipo !== 'prodotto' && x.tipo !== 'ricerca' ? <small>{NOMI_TIPO[x.tipo] || x.tipo}</small> : null}</span>
                      <em>{nf(x.n)}</em>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </fieldset>
      )}
      {vedi && <AnteprimaSito tipo={vedi.tipo} titolo={vedi.titolo} id={vedi.id} onClose={() => setVedi(null)} />}
      {scheda && <VisteScheda viste={visteNel} visite={all} prodotti={prodotti} periodo={per} tab={scheda} onClose={() => setScheda(null)} />}
    </div>
  );
};
