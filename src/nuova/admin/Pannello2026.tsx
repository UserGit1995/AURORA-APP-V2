import React, { useEffect, useMemo, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { Order, Product } from '../../types';
import { useVisiteSettimana } from './VisiteView';
import { eur } from '../Icona';

/*
 * Grafica 2026 del pannello di gestione (come la bozza approvata):
 * barra in alto e menu laterale in tinta unita, sfondo ghiaccio con il cigno,
 * home con meteo, riquadri con foto, azioni rapide, ordini, vendite, controlli e avvisi.
 */

export type P26Tab =
  | 'overview' | 'products' | 'orders' | 'categories' | 'subcategories' | 'images' | 'removebg' | 'requests'
  | 'packaging' | 'flash' | 'flyer' | 'backup' | 'supplierphotos' | 'settings' | 'chat'
  | 'clienti' | 'utenti' | 'magazzino' | 'ddt' | 'fatture' | 'azienda' | 'visite' | 'fornitore' | 'skin' | 'ruoli';

const F = '/nuova/pannello/';

/* ---------------- gruppi del menu (come nella bozza) ---------------- */
export type P26Item = { tab: P26Tab; l: string; s: string; img: string };
export type P26Group = { id: string; label: string; short: string; d: string; items: P26Item[] };

export const P26_GROUPS: P26Group[] = [
  { id: 'home', label: 'Panoramica', short: 'Home', d: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z', items: [] },
  { id: 'cat', label: 'Catalogo', short: 'Catalogo', d: 'M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10', items: [
    { tab: 'products', l: 'Prodotti', s: 'Aggiungi, modifica prezzi e disponibilità', img: 'prodotti' },
    { tab: 'categories', l: 'Categorie', s: 'Le categorie principali del sito', img: 'categorie' },
    { tab: 'subcategories', l: 'Sottocategorie', s: 'Le voci dentro ogni categoria', img: 'sottocategorie' },
    { tab: 'fornitore', l: 'Fornitore', s: 'Aggiorna prezzi e articoli dal fornitore', img: 'fornitore' },
  ] },
  { id: 'ord', label: 'Ordini e vendite', short: 'Ordini', d: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', items: [
    { tab: 'orders', l: 'Ordini', s: 'Ordini ricevuti e da consegnare', img: 'ordini' },
    { tab: 'flash', l: 'Offerte a tempo', s: 'Offerte con il conto alla rovescia', img: 'offerte' },
    { tab: 'flyer', l: 'Volantino', s: 'Il volantino del mese', img: 'volantino' },
  ] },
  { id: 'cli', label: 'Clienti', short: 'Clienti', d: 'M16 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 11a4 4 0 100-8 4 4 0 000 8zM22 20v-1a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8', items: [
    { tab: 'chat', l: 'Chat clienti', s: 'Rispondi ai messaggi', img: 'chat' },
    { tab: 'utenti', l: 'Utenti registrati', s: 'Chi si è registrato al sito', img: 'utenti' },
    { tab: 'clienti', l: 'Portafoglio clienti', s: 'Le attività che servi', img: 'portafoglio' },
  ] },
  { id: 'ges', label: 'Gestionale', short: 'Gestione', d: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', items: [
    { tab: 'magazzino', l: 'Magazzino', s: 'Giacenze e scorte', img: 'magazzino' },
    { tab: 'ddt', l: 'DDT', s: 'Documenti di trasporto', img: 'ddt' },
    { tab: 'fatture', l: 'Fatture elettroniche', s: 'Crea e invia le fatture', img: 'fatture' },
    { tab: 'azienda', l: 'Dati azienda', s: 'Ragione sociale, indirizzo, contatti', img: 'azienda' },
  ] },
  { id: 'img', label: 'Immagini', short: 'Immagini', d: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01', items: [
    { tab: 'images', l: 'Immagini prodotti', s: 'Trova e assegna le foto', img: 'immagini' },
    { tab: 'supplierphotos', l: 'Copia foto fornitore', s: 'Prendi le foto dal fornitore', img: 'copiafoto' },
    { tab: 'removebg', l: 'Rimuovi sfondo', s: 'Scontorna le foto dei prodotti', img: 'rimuovi' },
  ] },
  { id: 'per', label: 'Personalizzazioni', short: 'Packaging', d: 'M20 12l-8 8-9-9V3h8zM7.5 7.5h.01', items: [
    { tab: 'requests', l: 'Richieste', s: 'Richieste di packaging con logo', img: 'richieste' },
    { tab: 'packaging', l: 'Prezzi personalizzazione', s: 'Listino della stampa con logo', img: 'prezzipers' },
  ] },
  { id: 'vis', label: 'Visite al sito', short: 'Visite', d: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', items: [
    { tab: 'visite', l: 'Visite al sito', s: 'Quante persone entrano e da dove', img: 'visite' },
  ] },
  { id: 'staff', label: 'Admin e moderatori', short: 'Ruoli', d: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6zM9 12l2 2 4-4', items: [
    { tab: 'ruoli', l: 'Admin e moderatori', s: 'Scegli chi fa cosa nel pannello', img: 'utenti' },
  ] },
  { id: 'imp', label: 'Impostazioni', short: 'Opzioni', d: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4', items: [
    { tab: 'settings', l: 'Parametri', s: 'Consegne, ordine minimo, opzioni del sito', img: 'parametri' },
    { tab: 'skin', l: 'Skin stagionali', s: 'Natale, Capodanno e altre grafiche', img: 'skin' },
    { tab: 'backup', l: 'Backup e ripristino', s: 'Salva e recupera i dati', img: 'backup' },
  ] },
];

/** Moderatore: vede solo ordini, chat clienti, prodotti e foto. La pagina dei ruoli solo il proprietario. */
export const MOD_TABS = ['orders', 'chat', 'products', 'images', 'removebg'];
const P26_TUTTI = P26_GROUPS.slice();
export function p26Imposta(moderatore: boolean, proprietario: boolean) {
  const g = P26_TUTTI
    .filter((x) => x.id !== 'staff' || proprietario)
    .map((x) => (moderatore ? { ...x, items: x.items.filter((i) => MOD_TABS.includes(i.tab)) } : x))
    .filter((x) => !moderatore || x.items.length > 0);
  P26_GROUPS.splice(0, P26_GROUPS.length, ...g);
}

export const p26GroupOf = (tab: P26Tab) => P26_GROUPS.find((g) => g.items.some((i) => i.tab === tab));
export const p26ItemOf = (tab: P26Tab) => P26_GROUPS.flatMap((g) => g.items).find((i) => i.tab === tab);

const Svg: React.FC<{ d: string; s?: number; w?: number; stroke?: string }> = ({ d, s = 22, w = 1.8, stroke = 'currentColor' }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/* ---------------- barra in alto ---------------- */
export const P26Header: React.FC<{ onSearch: () => void; onNotif: () => void; onSite: () => void; notif: number }> = ({ onSearch, onNotif, onSite, notif }) => (
  <header className="p26-hd">
    <div className="p26-brand">
      <img src={F + 'logo-chiaro.png'} alt="Aurora" />
      <p>Pannello di gestione</p>
    </div>
    <button type="button" className="p26-hb" aria-label="Ricerca" onClick={onSearch}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <span>Ricerca</span>
    </button>
    <button type="button" className="p26-hb" aria-label="Notifiche" onClick={onNotif}>
      <span className="p26-bell">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 004 0" /></svg>
        {notif > 0 && <b>{notif > 99 ? '99+' : notif}</b>}
      </span>
      <span>Notifiche</span>
    </button>
    <button type="button" className="p26-hb p26-hbw" aria-label="Vai al sito" onClick={onSite}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" /></svg>
      <span>Vai al sito</span>
    </button>
  </header>
);

/* ---------------- menu laterale ---------------- */
export const P26Rail: React.FC<{ active: string; onPick: (g: P26Group) => void }> = ({ active, onPick }) => (
  <nav className="p26-rail" aria-label="Sezioni">
    {P26_GROUPS.map((g) => (
      <button key={g.id} type="button" className={`p26-rb${active === g.id ? ' p26-on' : ''}`} aria-label={g.label} onClick={() => onPick(g)}>
        <Svg d={g.d} />
        <span>{g.short}</span>
        <span className="p26-tip">{g.label}</span>
      </button>
    ))}
  </nav>
);

/* ---------------- titolo della pagina ---------------- */
export const P26Title: React.FC<{ crumb: string; title: string; onBack?: () => void }> = ({ crumb, title, onBack }) => (
  <div className="p26-title">
    {onBack && (
      <button type="button" className="p26-back p26-glass" aria-label="Indietro" onClick={onBack}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
      </button>
    )}
    <div>
      <p>{crumb}</p>
      <h1>{title}</h1>
    </div>
  </div>
);

/* ---------------- elenco delle voci di un gruppo ---------------- */
export const P26List: React.FC<{ group: P26Group; onOpen: (tab: P26Tab) => void; extra?: { l: string; s: string; img: string; onClick: () => void }[] }> = ({ group, onOpen, extra }) => (
  <div className="p26-list">
    {group.items.map((it) => (
      <button key={it.tab} type="button" className="p26-li" onClick={() => onOpen(it.tab)}>
        <img src={`${F}sezioni/${it.img}.jpg`} alt="" loading="lazy" />
        <span className="p26-lfade" />
        <span className="p26-ltx"><b>{it.l}</b><small>{it.s}</small></span>
        <span className="p26-lgo"><Svg d="M9 6l6 6-6 6" s={16} w={2.2} stroke="#5b6676" /></span>
      </button>
    ))}
    {extra?.map((it) => (
      <button key={it.l} type="button" className="p26-li" onClick={it.onClick}>
        <img src={`${F}sezioni/${it.img}.jpg`} alt="" loading="lazy" />
        <span className="p26-lfade" />
        <span className="p26-ltx"><b>{it.l}</b><small>{it.s}</small></span>
        <span className="p26-lgo"><Svg d="M9 6l6 6-6 6" s={16} w={2.2} stroke="#5b6676" /></span>
      </button>
    ))}
  </div>
);

/* ================= METEO (Open-Meteo, gratuito, senza chiave) ================= */
export type Mode = 'giorno' | 'notte' | 'nuvole' | 'pioggia' | 'temporale' | 'neve' | 'bufera';
export type Meteo = {
  temp: number; feel: number; hum: number; wind: number; gust: number; code: number; isDay: boolean;
  max: number; min: number; hours: { h: number; t: number; code: number; day: boolean }[]; at: number; rain: number;
};

const ROMA = { lat: 41.8933, lon: 12.4829 };

export function modeOf(code: number, isDay: boolean, gust: number): Mode {
  if (code >= 95) return 'temporale';
  if (gust >= 70) return 'bufera';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'neve';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'pioggia';
  if (code >= 2) return 'nuvole';
  return isDay ? 'giorno' : 'notte';
}
export const COND: Record<number, string> = {
  0: 'Sereno', 1: 'Poco nuvoloso', 2: 'Parzialmente nuvoloso', 3: 'Coperto', 45: 'Nebbia', 48: 'Nebbia con brina',
  51: 'Pioviggine leggera', 53: 'Pioviggine', 55: 'Pioviggine intensa', 56: 'Pioviggine gelata', 57: 'Pioviggine gelata',
  61: 'Pioggia debole', 63: 'Pioggia moderata', 65: 'Pioggia forte', 66: 'Pioggia gelata', 67: 'Pioggia gelata forte',
  71: 'Neve debole', 73: 'Neve moderata', 75: 'Neve forte', 77: 'Granelli di neve', 80: 'Rovesci deboli', 81: 'Rovesci', 82: 'Rovesci violenti',
  85: 'Rovesci di neve', 86: 'Rovesci di neve forti', 95: 'Temporale', 96: 'Temporale con grandine', 99: 'Temporale forte con grandine',
};

export function useMeteo() {
  const [m, setM] = useState<Meteo | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let vivo = true;
    const load = async () => {
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${ROMA.lat}&longitude=${ROMA.lon}` +
          '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,is_day,precipitation' +
          '&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FRome&forecast_days=2';
        const r = await fetch(u);
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        const c = j.current;
        const nowH = new Date(c.time).getTime();
        const hrs: Meteo['hours'] = [];
        (j.hourly.time as string[]).forEach((t, i) => {
          const ts = new Date(t).getTime();
          if (ts > nowH && hrs.length < 6) hrs.push({ h: new Date(t).getHours(), t: Math.round(j.hourly.temperature_2m[i]), code: j.hourly.weather_code[i], day: !!j.hourly.is_day[i] });
        });
        if (!vivo) return;
        setM({
          temp: Math.round(c.temperature_2m), feel: Math.round(c.apparent_temperature), hum: Math.round(c.relative_humidity_2m),
          wind: Math.round(c.wind_speed_10m), gust: Math.round(c.wind_gusts_10m), code: c.weather_code, isDay: !!c.is_day,
          max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]), hours: hrs, at: Date.now(), rain: c.precipitation || 0,
        });
        setErr(false);
      } catch {
        if (vivo) setErr(true);
      }
    };
    load();
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(), 15 * 60 * 1000);
    return () => { vivo = false; window.clearInterval(t); };
  }, []);
  return { m, err };
}

/* ================= AVVISI (Meteoalarm, INGV) ================= */
export type Lv = 0 | 1 | 2 | 3;
type Avvisi = { meteo: { lv: Lv; testo: string } | null; sisma: { mag: number; luogo: string; km: number; quando: string; lv: Lv } | null; maremoto: Lv; ok: { meteo: boolean; sisma: boolean } };

const kmDa = (lat: number, lon: number) => {
  const R = 6371, dLat = ((lat - ROMA.lat) * Math.PI) / 180, dLon = ((lon - ROMA.lon) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((ROMA.lat * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

export function useAvvisi() {
  const [a, setA] = useState<Avvisi>({ meteo: null, sisma: null, maremoto: 0, ok: { meteo: false, sisma: false } });
  useEffect(() => {
    let vivo = true;
    const load = async () => {
      const out: Avvisi = { meteo: null, sisma: null, maremoto: 0, ok: { meteo: false, sisma: false } };
      // allerte meteo ufficiali per il Lazio (Meteoalarm, rete europea dei servizi meteo nazionali)
      try {
        const r = await fetch('https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-italy');
        if (r.ok) {
          const x = new DOMParser().parseFromString(await r.text(), 'application/xml');
          const entries = Array.from(x.getElementsByTagName('entry'));
          let best: { lv: Lv; testo: string } = { lv: 0, testo: '' };
          const sev: Record<string, Lv> = { Minor: 0, Moderate: 1, Severe: 2, Extreme: 3 };
          for (const e of entries) {
            const area = e.getElementsByTagName('cap:areaDesc')[0]?.textContent || '';
            if (!/lazio|roma/i.test(area)) continue;
            const exp = e.getElementsByTagName('cap:expires')[0]?.textContent;
            if (exp && new Date(exp).getTime() < Date.now()) continue;
            const lv = sev[e.getElementsByTagName('cap:severity')[0]?.textContent || ''] ?? 0;
            const ev = e.getElementsByTagName('cap:event')[0]?.textContent || e.getElementsByTagName('title')[0]?.textContent || 'Allerta meteo';
            if (lv > best.lv) best = { lv, testo: `${ev} · ${area}` };
          }
          out.meteo = best.lv ? best : { lv: 0, testo: '' };
          out.ok.meteo = true;
        }
      } catch { /* lascia la stima dal meteo */ }
      // terremoti delle ultime 48 ore entro 300 km da Roma (INGV)
      try {
        const da = new Date(Date.now() - 48 * 3600 * 1000).toISOString().slice(0, 19);
        const r = await fetch(`https://webservices.ingv.it/fdsnws/event/1/query?format=geojson&starttime=${da}&lat=${ROMA.lat}&lon=${ROMA.lon}&maxradiuskm=300&minmag=1.5&orderby=time&limit=20`);
        if (r.ok) {
          const j = await r.json();
          const ev = (j.features || []).map((f: { properties: { mag: number; place: string; time: string }; geometry: { coordinates: number[] } }) => ({
            mag: f.properties.mag, luogo: f.properties.place, t: new Date(f.properties.time), km: kmDa(f.geometry.coordinates[1], f.geometry.coordinates[0]),
          }));
          const top = ev.sort((p: { mag: number }, q: { mag: number }) => q.mag - p.mag)[0];
          if (top) {
            const lv: Lv = top.mag >= 5 ? 3 : top.mag >= 4 ? 2 : top.mag >= 3 ? 1 : 0;
            out.sisma = { mag: top.mag, luogo: top.luogo, km: top.km, lv, quando: top.t.toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) };
            out.maremoto = top.mag >= 6 ? 2 : 0;
          }
          out.ok.sisma = true;
        }
      } catch { /* niente dati */ }
      if (vivo) setA(out);
    };
    load();
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(), 10 * 60 * 1000);
    return () => { vivo = false; window.clearInterval(t); };
  }, []);
  return a;
}

/* ---------------- icone meteo ---------------- */
const SUN = 'M12 7.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';
const MOON = 'M20 14.5A8.5 8.5 0 119.5 4a6.6 6.6 0 0010.5 10.5z';
const CLOUD = 'M7 19h10.5a4 4 0 00.6-8 6 6 0 00-11.6 1.2A3.4 3.4 0 007 19z';
const RAIN = 'M7 15h10.5a4 4 0 00.6-8 6 6 0 00-11.6 1.2A3.4 3.4 0 007 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3';
const STORM = 'M7 15h10.5a4 4 0 00.6-8 6 6 0 00-11.6 1.2A3.4 3.4 0 007 15zM13 15l-3 4h4l-3 4';
const SNOW = 'M7 15h10.5a4 4 0 00.6-8 6 6 0 00-11.6 1.2A3.4 3.4 0 007 15zM8 19h.01M12 21h.01M16 19h.01M10 17h.01M14 17h.01';
const WIND = 'M3 8h11a3 3 0 10-3-3M3 12h16a3 3 0 11-3 3M3 16h8';
export const ICO_METEO: Record<Mode, string> = { giorno: SUN, notte: MOON, nuvole: CLOUD, pioggia: RAIN, temporale: STORM, neve: SNOW, bufera: WIND };
export const BG_METEO: Record<Mode, (dark: boolean) => string> = {
  giorno: () => 'radial-gradient(120% 90% at 85% 0%, rgba(255,236,170,0.5) 0%, rgba(255,236,170,0) 55%), linear-gradient(160deg, #5cc4f5 0%, #2c96d8 70%, #1f7fc0 100%)',
  notte: () => 'radial-gradient(120% 90% at 85% 0%, rgba(92,196,245,0.35) 0%, rgba(92,196,245,0) 60%), linear-gradient(160deg, #1d4a85 0%, #12305c 55%, #0b1a2e 100%)',
  nuvole: (dark) => 'linear-gradient(160deg, ' + (dark ? '#3a4f6b 0%, #24344b 60%, #182436 100%' : '#8fa9c4 0%, #6b87a6 60%, #4f6b8a 100%') + ')',
  pioggia: () => 'linear-gradient(160deg, #4f6680 0%, #344a63 60%, #1f3047 100%)',
  temporale: () => 'linear-gradient(160deg, #3b4256 0%, #262c3d 60%, #151a27 100%)',
  neve: () => 'linear-gradient(160deg, #a9bfd6 0%, #7f99b6 60%, #5d7896 100%)',
  bufera: () => 'linear-gradient(160deg, #56677d 0%, #3a4a5f 60%, #253244 100%)',
};

export const rnd = (i: number, k: number) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;

/* ---------------- widget meteo ---------------- */
export const P26Meteo: React.FC<{ m: Meteo | null; err: boolean; maxLv: Lv; alertText: string }> = ({ m, err, maxLv, alertText }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const n = new Date(now);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...o }).format(n);
  const H = +f({ hour: '2-digit', hourCycle: 'h23' });
  const dark = H >= 17 || H < 7;
  const mode: Mode = m ? modeOf(m.code, m.isDay, m.gust) : dark ? 'notte' : 'giorno';
  const d = f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fx = useMemo(() => ({
    stars: Array.from({ length: 26 }, (_, i) => ({ left: (rnd(i, 1) * 100).toFixed(1) + '%', top: (rnd(i, 2) * 70).toFixed(1) + '%', s: rnd(i, 3) > 0.8 ? 3 : 2, a: `wx-twinkle ${(2 + rnd(i, 4) * 3).toFixed(1)}s ease-in-out ${(rnd(i, 5) * 3).toFixed(1)}s infinite` })),
    rain: Array.from({ length: 56 }, (_, i) => ({ left: (rnd(i, 6) * 104 - 2).toFixed(1) + '%', h: Math.round(12 + rnd(i, 7) * 10), a: `wx-fall ${(0.55 + rnd(i, 8) * 0.4).toFixed(2)}s linear ${(rnd(i, 9) * 1.2).toFixed(2)}s infinite` })),
    snow: Array.from({ length: 30 }, (_, i) => ({ left: (rnd(i, 10) * 100).toFixed(1) + '%', s: Math.round(3 + rnd(i, 11) * 3), a: `wx-snow ${(5 + rnd(i, 12) * 4).toFixed(1)}s linear ${(rnd(i, 13) * 6).toFixed(1)}s infinite` })),
    wind: Array.from({ length: 10 }, (_, i) => ({ top: Math.round(10 + rnd(i, 14) * 80) + '%', w: Math.round(60 + rnd(i, 15) * 70), a: `wx-streak ${(0.9 + rnd(i, 16) * 0.8).toFixed(2)}s linear ${(rnd(i, 17) * 1.5).toFixed(2)}s infinite` })),
  }), []);
  const clouds = [0, 1, 2, 3].map((i) => ({
    w: 110 + i * 30, h: 55 + i * 15,
    f: mode === 'temporale' || mode === 'bufera' ? 'rgba(40,48,66,0.55)' : `rgba(255,255,255,${(0.18 + i * 0.05).toFixed(2)})`,
    st: { position: 'absolute' as const, left: 0, top: i * 22 - 14, animation: `wx-drift ${mode === 'bufera' ? 6 + i * 2 : 28 + i * 9}s linear ${-i * 9}s infinite` },
  }));
  const rainN = mode === 'pioggia' ? 34 : 56;
  const hourIco = (h: { code: number; day: boolean }) => ICO_METEO[modeOf(h.code, h.day, 0)];
  const alertBg = maxLv === 3 ? 'rgba(197,34,31,0.9)' : maxLv === 2 ? 'rgba(194,100,1,0.9)' : 'rgba(176,96,0,0.85)';

  return (
    <div className="p26-wx" style={{ background: BG_METEO[mode](dark) }}>
      <div className="wx-fx" aria-hidden="true">
        {mode === 'giorno' && (
          <>
            <span className="p26-sun1" />
            <span className="p26-sun2" />
          </>
        )}
        {mode === 'notte' && (
          <>
            {fx.stars.map((x, i) => <span key={i} style={{ position: 'absolute', left: x.left, top: x.top, width: x.s, height: x.s, borderRadius: '50%', background: '#fff', animation: x.a }} />)}
            <span className="p26-moon" />
          </>
        )}
        {['nuvole', 'pioggia', 'temporale', 'neve', 'bufera'].includes(mode) && clouds.map((c, i) => (
          <span key={i} style={c.st}><svg width={c.w} height={c.h} viewBox="0 0 120 60" aria-hidden="true"><path d="M30 55h62a22 22 0 003-43.8A30 30 0 0039 18 20 20 0 0030 55z" fill={c.f} /></svg></span>
        ))}
        {['pioggia', 'temporale', 'bufera'].includes(mode) && fx.rain.slice(0, rainN).map((x, i) => (
          <span key={i} style={{ position: 'absolute', top: 0, left: x.left, width: 1.5, height: x.h, borderRadius: 1, background: 'linear-gradient(rgba(200,225,255,0), rgba(220,235,255,0.85))', animation: x.a }} />
        ))}
        {mode === 'neve' && fx.snow.map((x, i) => (
          <span key={i} style={{ position: 'absolute', top: 0, left: x.left, width: x.s, height: x.s, borderRadius: '50%', background: '#fff', opacity: 0.9, animation: x.a }} />
        ))}
        {mode === 'bufera' && fx.wind.map((x, i) => (
          <span key={i} style={{ position: 'absolute', left: 0, top: x.top, width: x.w, height: 1.5, borderRadius: 1, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.75), rgba(255,255,255,0))', animation: x.a }} />
        ))}
        {mode === 'temporale' && (
          <>
            <span style={{ position: 'absolute', inset: 0, background: 'rgba(235,240,255,0.9)', animation: 'wx-flash 5s linear infinite' }} />
            <svg width="40" height="80" viewBox="0 0 40 80" aria-hidden="true" style={{ position: 'absolute', left: '46%', top: 20, animation: 'wx-flash 5s linear infinite' }}><path d="M24 0L6 42h12L10 80 36 32H22z" fill="#fff6c8" /></svg>
          </>
        )}
      </div>
      <div className="p26-wtop">
        <div className="p26-wclock">
          <span className="p26-wtime">{f({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}<span>{f({ second: '2-digit' }).padStart(2, '0')}</span></span>
          <span className="p26-wdate">{d.charAt(0).toUpperCase() + d.slice(1)}</span>
        </div>
        <div className="p26-wnow">
          <span className="p26-wtemp"><Svg d={ICO_METEO[mode]} s={34} w={1.6} stroke="#ffffff" />{m ? `${m.temp}°` : '—'}</span>
          <span className="p26-wcity"><svg width="12" height="12" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true"><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z" /></svg>Roma</span>
          <span className="p26-wcond">{m ? COND[m.code] || '' : err ? 'Meteo non disponibile' : 'Caricamento…'}</span>
        </div>
      </div>
      {maxLv >= 1 && (
        <span className="p26-walert" style={{ background: alertBg }}>
          <Svg d="M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" s={16} w={2.2} />
          {alertText}
        </span>
      )}
      {m && (
        <div className="p26-wstats">
          {[`Max ${m.max}°`, `Min ${m.min}°`, `Percepita ${m.feel}°`, `Umidità ${m.hum}%`, `Vento ${m.wind} km/h`].map((x) => <span key={x}>{x}</span>)}
        </div>
      )}
      {m && (
        <div className="p26-whours">
          {m.hours.map((h) => (
            <span key={h.h}>
              <span className="p26-wh">{String(h.h).padStart(2, '0')}:00</span>
              <Svg d={hourIco(h)} s={20} w={1.7} stroke="#ffffff" />
              <b>{h.t}°</b>
            </span>
          ))}
        </div>
      )}
      <span className="p26-wupd">{m ? `Aggiornato alle ${new Date(m.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : ''}</span>
    </div>
  );
};

/* ---------------- calcolo degli avvisi per le consegne ---------------- */
const LV = [['Nessuna allerta', '#e6f4ea', '#188038'], ['Allerta gialla', '#fef7e0', '#b06000'], ['Allerta arancione', '#feefe3', '#c26401'], ['Allerta rossa', '#fce8e6', '#c5221f']] as const;
const A_WARN = 'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z';
const A_QUAKE = 'M2 12h4l2-5 3 10 3-14 3 12 2-3h3';
const A_WAVE = 'M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M7 11c0-4 3-7 7-7';
const A_TORN = 'M3 4h18M5 8h14M7 12h10M9 16h6M11 20h2';
const A_ROAD = 'M8 3L4 21M16 3l4 18M12 5v2M12 11v2M12 17v2';

export function p26Avvisi(m: Meteo | null, av: Avvisi) {
  const mode: Mode | null = m ? modeOf(m.code, m.isDay, m.gust) : null;
  const gust = m?.gust ?? 0;
  const freddo = (m?.temp ?? 10) <= 1;
  // allerta meteo: quella ufficiale se c'è, altrimenti stimata dal meteo di Roma
  const stimata: Lv = mode === 'temporale' ? 2 : mode === 'neve' || mode === 'bufera' ? 2 : mode === 'pioggia' && (m?.rain ?? 0) >= 4 ? 1 : 0;
  const meteoLv: Lv = av.ok.meteo && av.meteo ? av.meteo.lv : stimata;
  const meteoTxt = av.ok.meteo && av.meteo && av.meteo.lv
    ? av.meteo.testo
    : meteoLv
      ? (mode === 'neve' ? 'Neve e ghiaccio possibili sulle strade' : mode === 'bufera' ? 'Vento molto forte su Roma e provincia' : 'Temporali e piogge intense su Roma e provincia')
      : 'Nessuna allerta per oggi';
  const ventoLv: Lv = gust > 70 ? 3 : gust > 40 ? 2 : gust > 20 ? 1 : 0;
  const tornLv: Lv = mode === 'temporale' && gust > 50 ? 2 : mode === 'temporale' ? 1 : 0;
  const stradaLv: Lv = mode === 'neve' || (freddo && (m?.rain ?? 0) > 0) ? 2 : mode === 'temporale' ? 2 : mode === 'pioggia' || mode === 'bufera' ? 1 : 0;
  const stradaTxt = mode === 'neve' || (freddo && (m?.rain ?? 0) > 0)
    ? 'Possibile ghiaccio: gomme invernali o catene a bordo'
    : mode === 'temporale' ? 'Possibili allagamenti e sottopassi chiusi'
      : mode === 'pioggia' ? 'Asfalto bagnato e sottopassi a rischio allagamento'
        : mode === 'bufera' ? 'Rami e oggetti sulla carreggiata, guida con prudenza'
          : 'Nessun problema segnalato';
  const sis = av.sisma;
  const mk = (lv: Lv) => ({ lv, b: LV[lv][0], bg: LV[lv][1], fg: LV[lv][2] });
  const list = [
    { d: A_WARN, t: 'Allerta meteo Lazio', s: meteoTxt, ...mk(meteoLv) },
    { d: WIND, t: 'Vento e raffiche', s: m ? `Raffiche fino a ${gust} km/h${gust > 40 ? ' · attenzione ai furgoni telonati e sui viadotti' : ''}` : 'Dati non disponibili', ...mk(ventoLv) },
    { d: A_TORN, t: 'Trombe d’aria e tornado', s: tornLv ? 'Temporali in zona: possibili trombe d’aria sul litorale' : 'Nessun rischio segnalato', ...mk(tornLv) },
    { d: A_ROAD, t: 'Strade e viabilità', s: stradaTxt, ...mk(stradaLv) },
    {
      d: A_QUAKE, t: 'Terremoti',
      s: sis ? `Ultima scossa: magnitudo ${sis.mag.toFixed(1)} · ${sis.luogo}, ${sis.km} km da Roma · ${sis.quando}` : av.ok.sisma ? 'Nessuna scossa rilevante nelle ultime 48 ore' : 'Dati INGV non disponibili',
      ...mk(sis ? sis.lv : 0),
    },
    { d: A_WAVE, t: 'Maremoto', s: av.maremoto ? 'Forte scossa in mare: segui le indicazioni della Protezione Civile' : 'Nessuna allerta maremoto sulle coste del Lazio', ...mk(av.maremoto as Lv) },
  ];
  const maxLv = Math.max(...list.map((x) => x.lv)) as Lv;
  const top = list.find((x) => x.lv === maxLv);
  const tip = !mode ? 'controlla il meteo prima di partire.' : ({
    giorno: 'condizioni buone, consegne regolari.',
    notte: 'condizioni buone; con il buio usa le luci di posizione nelle soste.',
    nuvole: 'condizioni buone, porta un telo per i pacchi in caso di pioggia.',
    pioggia: 'proteggi i pacchi in cartone con il telo e allunga i tempi di consegna di 15 minuti.',
    temporale: 'rimanda le consegne fuori Roma se possibile, evita sottopassi e strade allagate.',
    neve: 'gomme invernali o catene a bordo, avvisa i clienti di possibili ritardi.',
    bufera: 'evita viadotti e strade alberate, fissa bene il carico nel furgone.',
  } as Record<Mode, string>)[mode];
  return { list, maxLv, alertText: top && maxLv ? `${top.t}: ${LV[maxLv][0].toLowerCase()}` : '', tip };
}

/* ---------------- home ---------------- */
const isLow = (p: Product) => p.stock > 0 && p.stock < ((p.lowStockThreshold ?? 0) > 0 ? (p.lowStockThreshold as number) : 20);
function parseDate(s: string): Date | null {
  if (!s) return null;
  const mm = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mm) return new Date(+mm[3], +mm[2] - 1, +mm[1]);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const clientOf = (o: Order) => o.shippingAddress?.companyName || o.shippingAddress?.recipient || 'Cliente';

const GLASS_PHOTO: React.CSSProperties = { background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.55), 0 2px 10px rgba(0,0,0,0.15)', color: '#ffffff' };

export const P26Home: React.FC<{
  go: (t: P26Tab) => void;
  onNewProduct: () => void;
  chatUnread: number;
  newRequests: number;
  noPhoto: number;
}> = ({ go, onNewProduct, chatUnread, newRequests, noPhoto }) => {
  const { ordersList, productsList } = useAdmin();
  const { m, err } = useMeteo();
  const av = useAvvisi();
  const avv = p26Avvisi(m, av);
  const vis = useVisiteSettimana();

  const d = useMemo(() => {
    const today = dayStart(new Date());
    const days = Array.from({ length: 14 }, () => 0);
    let oggi = 0, ordOggi = 0, inViaggio = 0;
    for (const o of ordersList) {
      if (o.status === 'Annullato') continue;
      if (o.status === 'Spedito') inViaggio++;
      const dt = parseDate(o.date);
      if (!dt) continue;
      const ago = Math.round((today - dayStart(dt)) / 86400000);
      if (ago >= 0 && ago < 14) days[13 - ago] += o.total || 0;
      if (ago === 0) { oggi += o.total || 0; ordOggi++; }
    }
    const recent = [...ordersList].sort((a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0)).slice(0, 4);
    const out = productsList.filter((p) => p.stock <= 0).length;
    const low = productsList.filter(isLow).length;
    const offers = productsList.filter((p) => p.isOffer || p.flashOffer?.active).length;
    return { days, tot14: days.reduce((s, x) => s + x, 0), oggi, ordOggi, inViaggio, recent, out, low, offers };
  }, [ordersList, productsList]);
  const maxDay = Math.max(1, ...d.days);
  const dayFrom = new Date(Date.now() - 13 * 86400000).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });

  const kpis: { v: string; l: string; d: string; img: string; to: P26Tab }[] = [
    { v: eur(d.oggi), l: 'Incassato', d: 'M18 6.5A7 7 0 1 0 18 17.5M4 10h10M4 14h10', img: 'incassato', to: 'orders' },
    { v: String(d.ordOggi), l: 'Ordini', d: 'M5 8h14l-1.2 12H6.2zM9 8V6a3 3 0 016 0v2', img: 'ordini', to: 'orders' },
    { v: String(chatUnread), l: 'Messaggi da leggere', d: 'M4 5h16v11H9l-5 4zM8 9h8M8 12.5h5', img: 'messaggi', to: 'chat' },
    { v: String(newRequests), l: 'Richieste packaging', d: 'M3 7.5l9-4.5 9 4.5-9 4.5zM3 7.5v9l9 4.5 9-4.5v-9M12 12v9', img: 'richieste', to: 'requests' },
    { v: vis ? vis.oggi.toLocaleString('it-IT') : '0', l: 'Visite al sito oggi', d: 'M3 17l6-6 4 4 8-8M15 7h6v6', img: 'visite', to: 'visite' },
    { v: String(d.inViaggio), l: 'Spedizioni in viaggio', d: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', img: 'spedizioni', to: 'orders' },
  ];
  const actions: { l: string; d: string; go: () => void }[] = [
    { l: 'Nuovo prodotto', d: 'M12 5v14M5 12h14', go: onNewProduct },
    { l: 'Offerta a tempo', d: 'M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l2 2M10 2h4', go: () => go('flash') },
    { l: 'Carica volantino', d: 'M4 4h7v16H4zM13 4h7v16h-7', go: () => go('flyer') },
    { l: 'Scontorna foto', d: 'M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12', go: () => go('removebg') },
    { l: 'Foto mancanti', d: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6', go: () => go('images') },
    { l: 'Backup ora', d: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3', go: () => go('backup') },
  ];
  const nb = (n: number, tone: 'bad' | 'warn' | 'blue' | 'ok') => {
    const zero = n === 0;
    const c = zero ? ['#eceff3', '#5b6676'] : ({ bad: ['#fce8e6', '#c5221f'], warn: ['#fef3e2', '#c26401'], blue: ['#e1f2fc', '#1a7fc0'], ok: ['#e6f4ea', '#188038'] } as const)[tone];
    return { background: c[0], color: c[1] };
  };
  const checks: { n: number; l: string; s: string; d: string; to: P26Tab; tone: 'bad' | 'warn' | 'blue' | 'ok' }[] = [
    { n: d.out, l: 'Prodotti esauriti', s: d.out ? 'Da riordinare' : 'Tutto disponibile', d: 'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z', to: 'magazzino', tone: 'bad' },
    { n: d.low, l: 'Poche scorte', s: d.low ? 'Prodotti sotto soglia' : 'Nessun prodotto sotto soglia', d: 'M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7', to: 'magazzino', tone: 'warn' },
    { n: noPhoto, l: 'Prodotti senza foto', s: 'Trovale in Immagini prodotti', d: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6', to: 'images', tone: 'blue' },
    { n: d.offers, l: 'Prodotti in offerta', s: 'Offerte del mese e a tempo', d: 'M20 12l-8 8-9-9V3h8zM7.5 7.5h.01', to: 'flash', tone: 'ok' },
  ];

  return (
    <div className="p26-home">
      <P26Meteo m={m} err={err} maxLv={avv.maxLv} alertText={avv.alertText} />

      <div className="p26-kpis">
        {kpis.map((k) => (
          <button key={k.l} type="button" className="p26-kpi" onClick={() => go(k.to)}>
            <img src={`${F}kpi/${k.img}.jpg`} alt="" />
            <span className="p26-kfade" />
            <span className="p26-kchip" style={GLASS_PHOTO}><Svg d={k.d} s={20} w={2.2} /></span>
            <span className="p26-kv">{k.v}</span>
            <span className="p26-kl">{k.l}</span>
          </button>
        ))}
      </div>

      <div className="p26-card">
        <p className="p26-h">Azioni rapide</p>
        <div className="p26-qa">
          {actions.map((a) => (
            <button key={a.l} type="button" onClick={a.go}>
              <span className="p26-glass p26-qchip"><Svg d={a.d} s={21} w={2} /></span>
              <span>{a.l}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p26-card">
        <div className="p26-row">
          <p className="p26-h p26-h0">Ultimi ordini</p>
          <button type="button" className="p26-pill" onClick={() => go('orders')}>Vedi tutti</button>
        </div>
        {d.recent.length ? (
          <div className="p26-orders">
            {d.recent.map((o) => (
              <button key={o.id} type="button" onClick={() => go('orders')}>
                <span className="p26-oav p26-glass">{clientOf(o).split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')}</span>
                <span className="p26-otx"><b>{clientOf(o)}</b><small>{[o.id, o.date].filter(Boolean).join(' · ')}</small></span>
                <span className="p26-orr"><b>{eur(o.total || 0)}</b><small>{o.status}</small></span>
              </button>
            ))}
          </div>
        ) : (
          <div className="p26-empty">
            <span className="p26-glass"><Svg d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" s={22} w={2} /></span>
            <b>Nessun ordine per ora</b>
            <small>I nuovi ordini compariranno qui.</small>
          </div>
        )}
      </div>

      <div className="p26-card">
        <div className="p26-row">
          <div>
            <p className="p26-h p26-h0">Vendite</p>
            <p className="p26-sub">Ultimi 14 giorni</p>
          </div>
          <span className="p26-pill p26-pillst">{eur(d.tot14)}</span>
        </div>
        <div className="p26-bars">
          {d.days.map((v, i) => (
            <span key={i}><span style={{ height: v > 0 ? `${Math.max(6, (v / maxDay) * 100)}%` : 4, background: v > 0 ? '#2c96d8' : '#c9d6ea' }} /></span>
          ))}
        </div>
        <div className="p26-bax"><span>{dayFrom}</span><span>Oggi</span></div>
        {d.tot14 === 0 && <p className="p26-note">Nessuna vendita in questi giorni.</p>}
      </div>

      <div className="p26-card p26-checks">
        <p className="p26-h">Da controllare</p>
        {checks.map((c) => (
          <button key={c.l} type="button" onClick={() => go(c.to)}>
            <span className="p26-glass p26-cchip"><Svg d={c.d} s={18} w={2} /></span>
            <span className="p26-ctx"><b>{c.l}</b><small>{c.s}</small></span>
            <span className="p26-cn" style={nb(c.n, c.tone)}>{c.n.toLocaleString('it-IT')}</span>
          </button>
        ))}
      </div>

      <div className="p26-card p26-avv">
        <div className="p26-avh">
          <span>Avvisi per le consegne</span>
          <em>In tempo reale</em>
        </div>
        {avv.list.map((x) => (
          <div key={x.t} className="p26-avr">
            <span className="p26-avic" style={{ background: x.bg, color: x.fg }}><Svg d={x.d} s={18} w={2} /></span>
            <span className="p26-avtx">
              <span><b>{x.t}</b><em style={{ background: x.bg, color: x.fg }}>{x.b}</em></span>
              <small>{x.s}</small>
            </span>
          </div>
        ))}
        <div className="p26-avtip">
          <Svg d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z" s={16} w={2} stroke="#2c96d8" />
          <span><b>Consiglio per i corrieri:</b> {avv.tip}</span>
        </div>
        <p className="p26-src">Fonti: Meteoalarm (allerte ufficiali), INGV (terremoti e maremoti) e Open-Meteo.</p>
      </div>
    </div>
  );
};
