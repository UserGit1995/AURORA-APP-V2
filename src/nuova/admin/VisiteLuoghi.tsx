import React, { useEffect, useMemo, useRef, useState } from 'react';

/* Parti grafiche della pagina "Visite al sito":
   mappa stile Google Maps (Leaflet + OpenStreetMap/CARTO, gratis), sorgenti con i loghi social,
   grafico a colori per sorgente e luoghi con foto, bandiere e stemmi presi da Wikipedia / Wikimedia Commons. */

export type VisitaLuogo = {
  id: number;
  created_at: string;
  visitatore: string | null;
  ip: string | null;
  paese: string | null;
  regione: string | null;
  provincia: string | null;
  citta: string | null;
  provenienza: string | null;
  lat?: number | null;
  lon?: number | null;
};

const F = '/nuova/pannello/';
const GIORNO = 24 * 3600 * 1000;

/* ---------------- sorgenti ---------------- */
export type SrcK = 'fb' | 'ig' | 'go' | 'tt' | 'wa' | 'di' | 'al';
export const SORGENTI: { k: SrcK; n: string; c: string; img?: string }[] = [
  { k: 'fb', n: 'Facebook', c: '#1877f2', img: F + 'social/facebook.png' },
  { k: 'ig', n: 'Instagram', c: '#e1306c', img: F + 'social/instagram.png' },
  { k: 'go', n: 'Google', c: '#fbbc05', img: F + 'social/google.png' },
  { k: 'tt', n: 'TikTok', c: '#111111', img: F + 'social/tiktok.png' },
  { k: 'wa', n: 'WhatsApp', c: '#25d366', img: F + 'social/whatsapp.png' },
  { k: 'di', n: 'Accesso diretto', c: '#8a8a8a' },
  { k: 'al', n: 'Altri siti', c: '#b9c4cf' },
];
export function sorgente(u: string | null): SrcK {
  const s = (u || '').toLowerCase();
  if (!s) return 'di';
  if (/facebook|fb\.me|fb\.com|fbclid/.test(s)) return 'fb';
  if (/instagram/.test(s)) return 'ig';
  if (/google\./.test(s)) return 'go';
  if (/tiktok/.test(s)) return 'tt';
  if (/whatsapp|wa\.me/.test(s)) return 'wa';
  return 'al';
}
const PATH_DIRETTO = 'M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1';
const PATH_ALTRO = 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9M12 3C9.5 5.7 8.2 8.7 8.2 12s1.3 6.3 3.8 9';

export const P26Sorgenti: React.FC<{ list: VisitaLuogo[]; sel: SrcK | null; onSel: (k: SrcK | null) => void }> = ({ list, sel, onSel }) => {
  const cnt = useMemo(() => {
    const m: Record<string, number> = {};
    list.forEach((v) => { const k = sorgente(v.provenienza); m[k] = (m[k] || 0) + 1; });
    return m;
  }, [list]);
  const tot = Math.max(1, list.length);
  const voci = SORGENTI.filter((x) => x.k !== 'al' || cnt.al);
  return (
    <div className="p26-card p26-vc">
      <div className="p26-ch">Da dove arrivano</div>
      <div className="p26-srcs">
        {voci.map((x) => (
          <button key={x.k} type="button" className="p26-src" style={{ border: sel === x.k ? `2px solid ${x.c}` : undefined }} onClick={() => onSel(sel === x.k ? null : x.k)}>
            <span className="p26-srct" style={{ background: x.img ? '#fff' : '#e4f2fb' }}>
              {x.img ? <img src={x.img} alt={x.n} /> : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5b6676" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={x.k === 'di' ? PATH_DIRETTO : PATH_ALTRO} /></svg>
              )}
            </span>
            <span className="p26-srcx">
              <span><b>{x.n}</b><b>{(cnt[x.k] || 0).toLocaleString('it-IT')}</b></span>
              <span className="p26-srcb"><i style={{ width: `${Math.round(((cnt[x.k] || 0) / tot) * 100)}%`, background: x.c }} /></span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* grafico a barre colorate: visite al giorno negli ultimi 30 giorni, divise per sorgente */
export const P26BarreSorgenti: React.FC<{ all: VisitaLuogo[]; sel: SrcK | null }> = ({ all, sel }) => {
  const giorni = useMemo(() => {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const base = t0.getTime() - 29 * GIORNO;
    const out = Array.from({ length: 30 }, (_, i) => ({ t: base + i * GIORNO, m: {} as Record<string, number>, n: 0 }));
    all.forEach((v) => {
      const i = Math.floor((new Date(v.created_at).getTime() - base) / GIORNO);
      if (i < 0 || i > 29) return;
      const k = sorgente(v.provenienza);
      out[i].m[k] = (out[i].m[k] || 0) + 1;
      out[i].n++;
    });
    return out;
  }, [all]);
  const max = Math.max(1, ...giorni.map((g) => g.n));
  const presenti = SORGENTI.filter((x) => x.k !== 'al' || giorni.some((g) => g.m.al));
  const nome = sel ? SORGENTI.find((x) => x.k === sel)?.n : '';
  return (
    <div className="p26-card p26-vc">
      <div className="p26-ch">Visite al giorno · ultimi 30 giorni{nome ? ` · ${nome}` : ''}</div>
      <div className="p26-sbars">
        {giorni.map((g) => (
          <div key={g.t} className="p26-sbar" style={{ height: `${Math.round((g.n / max) * 100)}%` }} title={`${new Date(g.t).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })}: ${g.n} visite`}>
            {presenti.filter((x) => g.m[x.k]).map((x) => (
              <span key={x.k} style={{ flex: `${g.m[x.k]} 0 0`, background: x.c, opacity: !sel || sel === x.k ? 1 : 0.18 }} />
            ))}
          </div>
        ))}
      </div>
      <div className="p26-sleg">
        {presenti.map((x) => (
          <span key={x.k}><i style={{ background: x.c, opacity: !sel || sel === x.k ? 1 : 0.3 }} />{x.n}</span>
        ))}
      </div>
    </div>
  );
};

/* ---------------- KPI con foto ---------------- */
export const P26KpiFoto: React.FC<{ items: { v: string; l: string; img: string }[] }> = ({ items }) => (
  <div className="p26-pkpis">
    {items.map((x) => (
      <div key={x.l} className="p26-pkpi">
        <img src={x.img} alt="" />
        <span className="p26-pkf" />
        <b>{x.v}</b>
        <span>{x.l}</span>
      </div>
    ))}
  </div>
);

/* ---------------- dati geografici ---------------- */
const METRO: Record<string, string> = { RM: 'Roma Capitale', MI: 'Milano', NA: 'Napoli', TO: 'Torino', GE: 'Genova', BO: 'Bologna', FI: 'Firenze', BA: 'Bari', VE: 'Venezia', RC: 'Reggio Calabria', PA: 'Palermo', CT: 'Catania', ME: 'Messina', CA: 'Cagliari' };
// sigla -> [capoluogo, pagina Wikipedia della provincia]
const PROV: Record<string, [string, string]> = {
  AG: ['Agrigento', ''], AL: ['Alessandria', ''], AN: ['Ancona', ''], AO: ['Aosta', "Valle d'Aosta"], AP: ['Ascoli Piceno', ''], AQ: ["L'Aquila", "Provincia dell'Aquila"], AR: ['Arezzo', ''], AT: ['Asti', ''], AV: ['Avellino', ''],
  BA: ['Bari', ''], BG: ['Bergamo', ''], BI: ['Biella', ''], BL: ['Belluno', ''], BN: ['Benevento', ''], BO: ['Bologna', ''], BR: ['Brindisi', ''], BS: ['Brescia', ''], BT: ['Barletta', 'Provincia di Barletta-Andria-Trani'], BZ: ['Bolzano', 'Provincia autonoma di Bolzano'],
  CA: ['Cagliari', ''], CB: ['Campobasso', ''], CE: ['Caserta', ''], CH: ['Chieti', ''], CL: ['Caltanissetta', ''], CN: ['Cuneo', ''], CO: ['Como', ''], CR: ['Cremona', ''], CS: ['Cosenza', ''], CT: ['Catania', ''], CZ: ['Catanzaro', ''],
  EN: ['Enna', ''], FC: ['Forlì', 'Provincia di Forlì-Cesena'], FE: ['Ferrara', ''], FG: ['Foggia', ''], FI: ['Firenze', ''], FM: ['Fermo', ''], FR: ['Frosinone', ''], GE: ['Genova', ''], GO: ['Gorizia', ''], GR: ['Grosseto', ''],
  IM: ['Imperia', ''], IS: ['Isernia', ''], KR: ['Crotone', ''], LC: ['Lecco', ''], LE: ['Lecce', ''], LI: ['Livorno', ''], LO: ['Lodi', ''], LT: ['Latina', ''], LU: ['Lucca', ''],
  MB: ['Monza', 'Provincia di Monza e della Brianza'], MC: ['Macerata', ''], ME: ['Messina', ''], MI: ['Milano', ''], MN: ['Mantova', ''], MO: ['Modena', ''], MS: ['Massa', 'Provincia di Massa-Carrara'], MT: ['Matera', ''],
  NA: ['Napoli', ''], NO: ['Novara', ''], NU: ['Nuoro', ''], OR: ['Oristano', ''], PA: ['Palermo', ''], PC: ['Piacenza', ''], PD: ['Padova', ''], PE: ['Pescara', ''], PG: ['Perugia', ''], PI: ['Pisa', ''], PN: ['Pordenone', ''], PO: ['Prato', ''], PR: ['Parma', ''], PT: ['Pistoia', ''], PU: ['Pesaro', 'Provincia di Pesaro e Urbino'], PV: ['Pavia', ''], PZ: ['Potenza', ''],
  RA: ['Ravenna', ''], RC: ['Reggio Calabria', ''], RE: ['Reggio Emilia', "Provincia di Reggio Emilia"], RG: ['Ragusa', ''], RI: ['Rieti', ''], RM: ['Roma', ''], RN: ['Rimini', ''], RO: ['Rovigo', ''],
  SA: ['Salerno', ''], SI: ['Siena', ''], SO: ['Sondrio', ''], SP: ['La Spezia', 'Provincia della Spezia'], SR: ['Siracusa', ''], SS: ['Sassari', ''], SU: ['Carbonia', 'Provincia del Sud Sardegna'], SV: ['Savona', ''],
  TA: ['Taranto', ''], TE: ['Teramo', ''], TN: ['Trento', 'Provincia autonoma di Trento'], TO: ['Torino', ''], TP: ['Trapani', ''], TR: ['Terni', ''], TS: ['Trieste', ''], TV: ['Treviso', ''], UD: ['Udine', ''],
  VA: ['Varese', ''], VB: ['Verbania', 'Provincia del Verbano-Cusio-Ossola'], VC: ['Vercelli', ''], VE: ['Venezia', ''], VI: ['Vicenza', ''], VR: ['Verona', ''], VT: ['Viterbo', ''], VV: ['Vibo Valentia', ''],
};
const CAPOLUOGO_REG: Record<string, string> = {
  Lazio: 'Roma', Lombardia: 'Milano', Campania: 'Napoli', Toscana: 'Firenze', Piemonte: 'Torino', "Valle d'Aosta": 'Aosta', 'Trentino-Alto Adige': 'Trento', Veneto: 'Venezia',
  'Friuli-Venezia Giulia': 'Trieste', Liguria: 'Genova', 'Emilia-Romagna': 'Bologna', Umbria: 'Perugia', Marche: 'Ancona', Abruzzo: "L'Aquila", Molise: 'Campobasso', Puglia: 'Bari',
  Basilicata: 'Potenza', Calabria: 'Catanzaro', Sicilia: 'Palermo', Sardegna: 'Cagliari',
};
const provNome = (sigla: string) => PROV[sigla]?.[0] || sigla;
const provPagina = (sigla: string) => {
  if (METRO[sigla]) return `Città metropolitana di ${METRO[sigla]}`;
  const p = PROV[sigla];
  return p ? p[1] || `Provincia di ${p[0]}` : '';
};
const provTipo = (sigla: string) => (METRO[sigla] ? 'Città metropolitana' : sigla === 'BZ' || sigla === 'TN' ? 'Provincia autonoma' : 'Provincia');

// nome del paese in italiano -> codice ISO (per la bandiera)
let ISO: Record<string, string> | null = null;
function isoDi(nome: string): string {
  if (!ISO) {
    ISO = {};
    try {
      const dn = new Intl.DisplayNames(['it'], { type: 'region' });
      for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
        const c = String.fromCharCode(a, b);
        try { const n = dn.of(c); if (n && n !== c) ISO[n.toLowerCase()] = c.toLowerCase(); } catch { /* codice non valido */ }
      }
    } catch { /* niente */ }
  }
  return ISO[(nome || '').toLowerCase()] || '';
}

/* ---------------- foto e stemmi da Wikipedia / Wikidata (gratis, con memoria nel browser) ---------------- */
type Img = { foto: string; stemma: string };
const CACHE_KEY = 'p26-luoghi-v1';
const MESE = 30 * GIORNO;
let mem: Record<string, Img & { t: number }> = {};
try { mem = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch { mem = {}; }
const inCorso = new Map<string, Promise<Img>>();
const filePath = (f: string, w: number) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f.replace(/ /g, '_'))}?width=${w}`;
const salva = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(mem)); } catch { /* memoria piena */ } };

async function pagina(titolo: string): Promise<{ thumb: string; qid: string; disamb: boolean } | null> {
  const u = `https://it.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|pageprops&piprop=thumbnail&pithumbsize=800&ppprop=wikibase_item|disambiguation&titles=${encodeURIComponent(titolo)}`;
  const j = await (await fetch(u)).json();
  const p: any = Object.values(j?.query?.pages || {})[0];
  if (!p || p.missing !== undefined) return null;
  return { thumb: p.thumbnail?.source || '', qid: p.pageprops?.wikibase_item || '', disamb: p.pageprops?.disambiguation !== undefined };
}
async function cerca(testo: string): Promise<string> {
  const u = `https://it.wikipedia.org/w/api.php?action=query&format=json&origin=*&list=search&srlimit=1&srsearch=${encodeURIComponent(testo)}`;
  const j = await (await fetch(u)).json();
  return j?.query?.search?.[0]?.title || '';
}
async function scarica(titolo: string, riserva: string): Promise<Img> {
  let p = await pagina(titolo);
  if ((!p || p.disamb) && riserva) {
    const t = await cerca(riserva);
    if (t) p = await pagina(t);
  }
  if (!p) return { foto: '', stemma: '' };
  let foto = p.thumb, stemma = '';
  if (p.qid) {
    const j = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims&ids=${p.qid}`)).json();
    const cl = j?.entities?.[p.qid]?.claims || {};
    const v = (k: string) => cl[k]?.[0]?.mainsnak?.datavalue?.value as string | undefined;
    const arm = v('P94');
    if (arm) stemma = filePath(arm, 160);
    const img = v('P18');
    if (img) foto = filePath(img, 800);
  }
  return { foto, stemma };
}
function immagini(titolo: string, riserva = ''): Promise<Img> {
  const k = titolo.toLowerCase();
  const c = mem[k];
  if (c && Date.now() - c.t < MESE) return Promise.resolve(c);
  if (!inCorso.has(k)) {
    inCorso.set(k, scarica(titolo, riserva).then((r) => { mem[k] = { ...r, t: Date.now() }; salva(); return r; }).catch(() => ({ foto: '', stemma: '' })));
  }
  return inCorso.get(k)!;
}
function useImmagini(titolo: string, riserva = ''): Img {
  const k = titolo.toLowerCase();
  const [r, setR] = useState<Img>(() => (titolo && mem[k]) || { foto: '', stemma: '' });
  useEffect(() => {
    if (!titolo) return;
    let vivo = true;
    immagini(titolo, riserva).then((x) => vivo && setR(x));
    return () => { vivo = false; };
  }, [titolo, riserva]);
  return r;
}

/* ---------------- luoghi ---------------- */
type Livello = 'nazioni' | 'regioni' | 'province' | 'citta';
const LIV: Record<Livello, string> = { nazioni: 'Nazioni', regioni: 'Regioni', province: 'Province', citta: 'Città' };
type Voce = {
  key: string; n: string; s: string; v: number;
  foto: { t: string; r?: string } | { flag: string };
  stemma: { t: string; r?: string } | null;
  stemma2: { t: string; r?: string } | null;
  bandiera?: boolean; cityKey?: string;
};

const RigaLuogo: React.FC<{ x: Voce; onPick: () => void }> = ({ x, onPick }) => {
  const fotoT = 'flag' in x.foto ? '' : x.foto.t;
  const fotoR = 'flag' in x.foto ? '' : x.foto.r || '';
  const f = useImmagini(fotoT, fotoR);
  const s1 = useImmagini(x.stemma?.t || '', x.stemma?.r || '');
  const s2 = useImmagini(x.stemma2?.t || '', x.stemma2?.r || '');
  const foto = 'flag' in x.foto ? x.foto.flag : f.foto;
  const [ko, setKo] = useState<Record<string, boolean>>({});
  const no = (k: string) => () => setKo((o) => ({ ...o, [k]: true }));
  return (
    <button type="button" className="p26-luogo" onClick={onPick}>
      {foto && !ko.f && <img className="p26-lfoto" src={foto} alt="" loading="lazy" onError={no('f')} />}
      <span className={x.bandiera ? 'p26-lsh p26-lshb' : 'p26-lsh'} />
      {(s1.stemma && !ko.s1) || (s2.stemma && !ko.s2) ? (
        <span className="p26-larms">
          {s1.stemma && !ko.s1 && <img src={s1.stemma} alt={`Stemma ${x.n}`} onError={no('s1')} />}
          {s2.stemma && !ko.s2 && <img className="p26-larm2" src={s2.stemma} alt="Stemma della regione" onError={no('s2')} />}
        </span>
      ) : null}
      <span className="p26-ltxt"><b>{x.n}</b><span>{x.s}</span></span>
      <span className="p26-lcnt">{x.v.toLocaleString('it-IT')}</span>
    </button>
  );
};

export const P26Luoghi: React.FC<{ list: VisitaLuogo[]; onCity: (k: string) => void }> = ({ list, onCity }) => {
  const [liv, setLiv] = useState<Livello>('citta');
  const [quanti, setQuanti] = useState(10);
  const voci = useMemo<Voce[]>(() => {
    const m = new Map<string, Voce>();
    const add = (key: string, mk: () => Omit<Voce, 'v' | 'key'>) => {
      const o = m.get(key);
      if (o) o.v++;
      else m.set(key, { key, v: 1, ...mk() });
    };
    list.forEach((r) => {
      const paese = (r.paese || '').trim();
      const it = paese === 'Italia';
      const reg = (r.regione || '').trim();
      const sig = (r.provincia || '').trim().toUpperCase();
      const citta = (r.citta || '').trim();
      if (liv === 'nazioni') {
        if (!paese) return;
        const iso = isoDi(paese);
        add(paese, () => ({ n: paese, s: 'Nazione', foto: iso ? { flag: `https://flagcdn.com/w640/${iso}.png` } : { t: paese }, stemma: { t: paese }, stemma2: null, bandiera: true }));
      } else if (liv === 'regioni') {
        if (!reg) return;
        if (it) add('IT|' + reg, () => ({ n: reg, s: 'Italia', foto: { t: CAPOLUOGO_REG[reg] || reg }, stemma: { t: reg }, stemma2: null }));
        else {
          const iso = isoDi(paese);
          add(paese + '|' + reg, () => ({ n: reg, s: paese || 'Estero', foto: iso ? { flag: `https://flagcdn.com/w640/${iso}.png` } : { t: paese }, stemma: null, stemma2: null, bandiera: true }));
        }
      } else if (liv === 'province') {
        if (!it || !sig || !PROV[sig]) return;
        add(sig, () => ({ n: provNome(sig), s: `${provTipo(sig)} · ${reg}`, foto: { t: provNome(sig) }, stemma: { t: provPagina(sig) }, stemma2: reg ? { t: reg } : null, cityKey: provNome(sig).toLowerCase() }));
      } else {
        if (!citta) return;
        const key = (citta + '|' + paese).toLowerCase();
        if (it) {
          const pn = sig ? provNome(sig) : '';
          const sub = pn && pn.toLowerCase() === citta.toLowerCase() ? `${citta} · ${reg}` : [pn ? `Provincia di ${pn}` : '', reg].filter(Boolean).join(' · ');
          const ris = `${citta} comune ${pn || reg}`;
          add(key, () => ({ n: citta, s: sub || 'Italia', foto: { t: citta, r: ris }, stemma: { t: citta, r: ris }, stemma2: reg ? { t: reg } : null, cityKey: key }));
        } else {
          const ris = `${citta} ${paese}`;
          add(key, () => ({ n: citta, s: [reg, paese].filter(Boolean).join(' · '), foto: { t: citta, r: ris }, stemma: { t: citta, r: ris }, stemma2: null, cityKey: key }));
        }
      }
    });
    return [...m.values()].sort((a, b) => b.v - a.v);
  }, [list, liv]);

  return (
    <div className="p26-card p26-vc">
      <div className="p26-ch">Da dove ti visitano</div>
      <div className="p26-chips">
        {(Object.keys(LIV) as Livello[]).map((k) => (
          <button key={k} type="button" className={liv === k ? 'p26-chip p26-chon' : 'p26-chip'} onClick={() => { setLiv(k); setQuanti(10); }}>{LIV[k]}</button>
        ))}
      </div>
      <div className="p26-luoghi">
        {voci.length === 0 && <div className="p26-empty">Nessuna visita in questo periodo.</div>}
        {voci.slice(0, quanti).map((x) => (
          <RigaLuogo key={liv + x.key} x={x} onPick={() => x.cityKey && onCity(x.cityKey)} />
        ))}
        {voci.length > quanti && (
          <button type="button" className="p26-more" onClick={() => setQuanti((n) => n + 10)}>Mostra altri</button>
        )}
        <p className="p26-lsrc">Foto e stemmi: Wikimedia Commons · Bandiere: flagcdn</p>
      </div>
    </div>
  );
};

/* ---------------- mappa stile Google Maps ---------------- */
declare global { interface Window { L?: any } }
let leafletP: Promise<any> | null = null;
function caricaLeaflet(): Promise<any> {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletP) {
    leafletP = new Promise((ok, ko) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(css);
      const s = document.createElement('script');
      s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      s.onload = () => (window.L ? ok(window.L) : ko(new Error('leaflet')));
      s.onerror = () => { leafletP = null; ko(new Error('leaflet')); };
      document.head.appendChild(s);
    });
  }
  return leafletP;
}

type Punto = { key: string; n: string; s: string; v: number; lat: number; lon: number };
const pin = (w: number, fill: string) => {
  const h = Math.round((w * 34) / 24);
  return `<svg width="${w}" height="${h}" viewBox="0 0 24 34" aria-hidden="true"><path d="M12 1C6 1 1.5 5.4 1.5 11.3 1.5 19 12 33 12 33s10.5-14 10.5-21.7C22.5 5.4 18 1 12 1z" fill="${fill}" stroke="#a50e0e" stroke-width="1.2"/><circle cx="12" cy="11.5" r="4" fill="#a50e0e"/></svg>`;
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

export const P26Mappa: React.FC<{
  list: VisitaLuogo[]; periodi: string[]; per: string; onPer: (p: string) => void; perLabel: string;
  sel: string | null; onSel: (k: string | null) => void; iniziale: string;
}> = ({ list, periodi, per, onPer, perLabel, sel, onSel, iniziale }) => {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<any>(null);
  const [pronta, setPronta] = useState(false);
  const [errore, setErrore] = useState(false);
  const [q, setQ] = useState('');
  const [aperta, setAperta] = useState(false);

  const punti = useMemo<Punto[]>(() => {
    const m = new Map<string, Punto & { la: number; lo: number; c: number }>();
    list.forEach((r) => {
      const citta = (r.citta || '').trim();
      const lat = Number(r.lat), lon = Number(r.lon);
      if (!citta || !lat || !lon) return;
      const key = (citta + '|' + (r.paese || '')).toLowerCase();
      const sig = (r.provincia || '').toUpperCase();
      const o = m.get(key);
      if (o) { o.v++; o.la += lat; o.lo += lon; o.c++; }
      else m.set(key, { key, n: citta, s: [sig && PROV[sig] && provNome(sig).toLowerCase() !== citta.toLowerCase() ? `Provincia di ${provNome(sig)}` : '', r.regione || '', r.paese && r.paese !== 'Italia' ? r.paese : ''].filter(Boolean).join(' · '), v: 1, lat, lon, la: lat, lo: lon, c: 1 });
    });
    return [...m.values()].map((p) => ({ key: p.key, n: p.n, s: p.s, v: p.v, lat: p.la / p.c, lon: p.lo / p.c })).sort((a, b) => b.v - a.v);
  }, [list]);

  useEffect(() => {
    let vivo = true;
    caricaLeaflet().then((L) => {
      if (!vivo || !box.current || map.current) return;
      const m = L.map(box.current, { zoomControl: false, attributionControl: true, worldCopyJump: true }).setView([42.1, 12.6], 5);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd', maxZoom: 19, attribution: '© OpenStreetMap © CARTO',
      }).addTo(m);
      m.attributionControl.setPrefix(false);
      layer.current = L.layerGroup().addTo(m);
      map.current = m;
      setPronta(true);
    }).catch(() => vivo && setErrore(true));
    return () => { vivo = false; };
  }, []);
  useEffect(() => () => { map.current?.remove(); map.current = null; }, []);

  // disegna macchie e segnaposto
  const primaVolta = useRef(true);
  useEffect(() => {
    const L = window.L;
    if (!pronta || !L || !layer.current) return;
    layer.current.clearLayers();
    const z = map.current.getZoom();
    punti.forEach((p) => {
      const r = Math.round(10 + Math.sqrt(p.v) * (z < 7 ? 7 : 12));
      layer.current.addLayer(L.marker([p.lat, p.lon], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'p26-heat', html: '', iconSize: [r * 2, r * 2], iconAnchor: [r, r] }),
      }));
    });
    punti.forEach((p) => {
      const on = sel === p.key, big = on || p.v > 3;
      const w = on ? 30 : big ? 24 : 18, h = Math.round((w * 34) / 24);
      const label = on || big || z >= 8 ? `<span class="p26-pinl">${esc(p.n)}</span>` : '';
      const mk = L.marker([p.lat, p.lon], {
        zIndexOffset: on ? 1000 : big ? 100 : 0, title: p.n,
        icon: L.divIcon({ className: 'p26-pin', html: pin(w, on ? '#c5221f' : '#ea4335') + label, iconSize: [w, h], iconAnchor: [w / 2, h] }),
      });
      mk.on('click', () => onSel(p.key));
      layer.current.addLayer(mk);
    });
    if (primaVolta.current && punti.length) {
      primaVolta.current = false;
      const b = L.latLngBounds(punti.map((p) => [p.lat, p.lon]));
      map.current.fitBounds(b.pad(0.25), { maxZoom: 9 });
    }
  }, [pronta, punti, sel, onSel]);

  // ridisegna le macchie quando cambia lo zoom
  const [, setZ] = useState(0);
  useEffect(() => {
    if (!pronta) return;
    const f = () => setZ((n) => n + 1);
    map.current.on('zoomend', f);
    return () => map.current?.off('zoomend', f);
  }, [pronta]);

  // città scelta da fuori (dalla lista dei luoghi o dalla ricerca)
  useEffect(() => {
    if (!pronta || !sel) return;
    const p = punti.find((x) => x.key === sel || x.key.startsWith(sel + '|') || x.n.toLowerCase() === sel);
    if (p) map.current.flyTo([p.lat, p.lon], Math.max(map.current.getZoom(), 10), { duration: 0.8 });
  }, [pronta, sel, punti]);

  const scelta = sel ? punti.find((x) => x.key === sel || x.key.startsWith(sel + '|') || x.n.toLowerCase() === sel) : null;
  const trovate = q.trim() ? punti.filter((p) => p.n.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];

  return (
    <div className="p26-map">
      <div ref={box} className="p26-mapc" />
      {errore && <div className="p26-maperr">Mappa non disponibile: controlla la connessione.</div>}
      <div className="p26-msearch">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f6368" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <input value={q} onChange={(e) => { setQ(e.target.value); setAperta(true); }} onFocus={() => setAperta(true)} placeholder="Cerca una città"
          onKeyDown={(e) => { if (e.key === 'Enter' && trovate[0]) { onSel(trovate[0].key); setQ(trovate[0].n); setAperta(false); } }} />
        <span className="p26-mav">{iniziale}</span>
        {aperta && trovate.length > 0 && (
          <div className="p26-msug">
            {trovate.map((p) => (
              <button key={p.key} type="button" onClick={() => { onSel(p.key); setQ(p.n); setAperta(false); }}>
                <b>{p.n}</b><span>{p.v} {p.v === 1 ? 'visita' : 'visite'}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="p26-mper">
        {periodi.map((l) => (
          <button key={l} type="button" className={per === l ? 'p26-on' : ''} onClick={() => onPer(l)}>{l}</button>
        ))}
      </div>
      <div className="p26-mzoom">
        <button type="button" aria-label="Avvicina" onClick={() => map.current?.zoomIn()}>+</button>
        <button type="button" aria-label="Allontana" onClick={() => map.current?.zoomOut()}>−</button>
      </div>
      {scelta && (
        <div className="p26-msel">
          <b>{scelta.n}</b>
          {scelta.s && <span>{scelta.s}</span>}
          <em>{scelta.v} {scelta.v === 1 ? 'visita' : 'visite'} · {perLabel}</em>
          <button type="button" aria-label="Chiudi" onClick={() => onSel(null)}>×</button>
        </div>
      )}
    </div>
  );
};
