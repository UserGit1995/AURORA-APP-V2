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

/* città: cerca su Wikidata per nome e tiene solo il risultato che si trova davvero lì (entro 35 km),
   così non escono foto sbagliate di cose con lo stesso nome */
type ImgC = Img & { nome: string };
const memC: Record<string, ImgC & { t: number }> = {};
try { Object.assign(memC, JSON.parse(localStorage.getItem(CACHE_KEY + 'c') || '{}') || {}); } catch { /* niente */ }
const inCorsoC = new Map<string, Promise<ImgC>>();
const kmTra = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r;
  return Math.sqrt(x * x + y * y) * 6371;
};
const chiaveC = (nome: string, lat: number, lon: number) => `${nome.toLowerCase()}|${lat.toFixed(1)}|${lon.toFixed(1)}`;
export const nomeItaliano = (nome: string, lat?: number | null, lon?: number | null) =>
  (lat && lon && memC[chiaveC(nome, lat, lon)]?.nome) || nome;
async function scaricaCitta(nome: string, lat: number, lon: number): Promise<ImgC> {
  const vuoto = { foto: '', stemma: '', nome: '' };
  for (const lang of ['it', 'en']) {
    const sj = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&type=item&limit=15&language=${lang}&uselang=it&search=${encodeURIComponent(nome)}`)).json();
    const ids: string[] = (sj?.search || []).map((x: any) => x.id);
    if (!ids.length) continue;
    const ej = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims|labels|sitelinks&languages=it&sitefilter=itwiki&ids=${ids.join('|')}`)).json();
    for (const id of ids) {
      const e = ej?.entities?.[id];
      const c = e?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
      if (!c || kmTra(lat, lon, c.latitude, c.longitude) > 35) continue;
      const v = (k: string) => e.claims?.[k]?.[0]?.mainsnak?.datavalue?.value as string | undefined;
      let foto = v('P18') ? filePath(v('P18')!, 800) : '';
      const wt = e.sitelinks?.itwiki?.title;
      if (!foto && wt) foto = (await pagina(wt))?.thumb || '';
      return { foto, stemma: v('P94') ? filePath(v('P94')!, 160) : '', nome: e.labels?.it?.value || '' };
    }
  }
  return vuoto;
}
function useCitta(nome: string, lat: number, lon: number): ImgC {
  const k = nome && lat && lon ? chiaveC(nome, lat, lon) : '';
  const [r, setR] = useState<ImgC>(() => (k && memC[k]) || { foto: '', stemma: '', nome: '' });
  useEffect(() => {
    if (!k) return;
    const c = memC[k];
    if (c && Date.now() - c.t < MESE) { setR(c); return; }
    let vivo = true;
    if (!inCorsoC.has(k)) {
      inCorsoC.set(k, scaricaCitta(nome, lat, lon).then((x) => {
        memC[k] = { ...x, t: Date.now() };
        try { localStorage.setItem(CACHE_KEY + 'c', JSON.stringify(memC)); } catch { /* memoria piena */ }
        return x;
      }).catch(() => ({ foto: '', stemma: '', nome: '' })));
    }
    inCorsoC.get(k)!.then((x) => vivo && setR(x));
    return () => { vivo = false; };
  }, [k, nome, lat, lon]);
  return r;
}

/* nazioni e regioni di tutto il mondo: Wikidata per codice ufficiale ISO
   (P297 = codice della nazione, P300 = codice della regione), quindi nessun errore di nome */
type Ent = { nome: string; foto: string; stemma: string; bandiera: string };
const VUOTA: Ent = { nome: '', foto: '', stemma: '', bandiera: '' };
const memE: Record<string, Ent & { t: number }> = {};
try { Object.assign(memE, JSON.parse(localStorage.getItem(CACHE_KEY + 'e') || '{}') || {}); } catch { /* niente */ }
const inCorsoE = new Map<string, Promise<Ent>>();
async function scaricaEnt(prop: string, val: string): Promise<Ent> {
  const sj = await (await fetch(`https://www.wikidata.org/w/api.php?action=query&format=json&origin=*&list=search&srlimit=3&srsearch=${encodeURIComponent(`haswbstatement:${prop}=${val}`)}`)).json();
  const id: string = sj?.query?.search?.[0]?.title || '';
  if (!/^Q\d+$/.test(id)) return VUOTA;
  const ej = await (await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims|labels&languages=it|en&ids=${id}`)).json();
  const e = ej?.entities?.[id];
  if (!e) return VUOTA;
  const v = (k: string) => e.claims?.[k]?.[0]?.mainsnak?.datavalue?.value as string | undefined;
  return {
    nome: e.labels?.it?.value || e.labels?.en?.value || '',
    foto: v('P18') ? filePath(v('P18')!, 800) : '',
    stemma: v('P94') ? filePath(v('P94')!, 160) : '',
    bandiera: v('P41') ? filePath(v('P41')!, 160) : '',
  };
}
function useEnt(prop: string, val: string): Ent {
  const k = val ? `${prop}=${val}` : '';
  const [r, setR] = useState<Ent>(() => (k && memE[k]) || VUOTA);
  useEffect(() => {
    if (!k) { setR(VUOTA); return; }
    const c = memE[k];
    if (c && Date.now() - c.t < MESE) { setR(c); return; }
    let vivo = true;
    if (!inCorsoE.has(k)) {
      inCorsoE.set(k, scaricaEnt(prop, val).then((x) => {
        memE[k] = { ...x, t: Date.now() };
        try { localStorage.setItem(CACHE_KEY + 'e', JSON.stringify(memE)); } catch { /* memoria piena */ }
        return x;
      }).catch(() => VUOTA));
    }
    inCorsoE.get(k)!.then((x) => vivo && setR(x));
    return () => { vivo = false; };
  }, [k, prop, val]);
  return r;
}
const bandierina = (iso: string) => (iso ? `https://flagcdn.com/w80/${iso}.png` : '');

/* ---------------- luoghi ---------------- */
type Livello = 'nazioni' | 'regioni' | 'province' | 'citta';
const LIV: Record<Livello, string> = { nazioni: 'Nazioni', regioni: 'Regioni', province: 'Province', citta: 'Città' };
type Voce = {
  key: string; n: string; s: string; v: number;
  tipo: Livello;
  iso: string;          // codice nazione minuscolo (it, ie, us...)
  regIso: string;       // codice ufficiale della regione estera (IE-L, US-CA...)
  reg: string;          // regione come arriva (nome per l'Italia, codice per l'estero)
  paese: string;
  sig?: string;         // sigla provincia italiana
  cityKey?: string;
  geo?: { lat: number; lon: number; n: number; pn: string };
};

const RigaLuogo: React.FC<{ x: Voce; onPick: () => void }> = ({ x, onPick }) => {
  const it = x.paese === 'Italia';
  const g = x.tipo === 'citta' && x.geo && x.geo.n ? x.geo : undefined;
  // città (tutto il mondo): per nome + posizione
  const cc = useCitta(g ? x.n : '', g ? g.lat / g.n : 0, g ? g.lon / g.n : 0);
  // nazione (tutto il mondo): per codice ISO
  const naz = useEnt('P297', x.tipo === 'nazioni' && x.iso ? x.iso.toUpperCase() : '');
  // regione estera: per codice ISO della regione
  const regE = useEnt('P300', !it && x.regIso && (x.tipo === 'regioni' || x.tipo === 'citta') ? x.regIso : '');
  // regioni e province italiane: per pagina Wikipedia
  const regIt = useImmagini(it && x.reg && (x.tipo === 'regioni' || x.tipo === 'citta' || x.tipo === 'province') ? x.reg : '');
  const fotoRegIt = useImmagini(it && x.tipo === 'regioni' ? CAPOLUOGO_REG[x.reg] || x.reg : '');
  const prov = useImmagini(x.tipo === 'province' && x.sig ? provPagina(x.sig) : '');
  const fotoProv = useImmagini(x.tipo === 'province' && x.sig ? provNome(x.sig) : '');

  const stemmaReg = it ? regIt.stemma : regE.stemma || regE.bandiera;
  const nomeReg = it ? x.reg : regE.nome || (x.reg.length > 3 ? x.reg : '');
  let nome = x.n, sotto = x.s, foto = '', st1 = '', st2 = '', sfondoBandiera = false;
  if (x.tipo === 'nazioni') {
    foto = x.iso ? `https://flagcdn.com/w640/${x.iso}.png` : naz.bandiera; sfondoBandiera = true;
    st1 = naz.stemma;
  } else if (x.tipo === 'regioni') {
    nome = nomeReg || x.n; sotto = x.paese || 'Estero';
    foto = it ? fotoRegIt.foto : regE.foto || (x.iso ? `https://flagcdn.com/w640/${x.iso}.png` : '');
    sfondoBandiera = !it && !regE.foto;
    st1 = stemmaReg;
  } else if (x.tipo === 'province') {
    foto = fotoProv.foto; st1 = prov.stemma; st2 = regIt.stemma;
  } else {
    nome = cc.nome || x.n; foto = cc.foto; st1 = cc.stemma; st2 = stemmaReg;
    if (it) {
      const pn = g?.pn || '';
      sotto = pn && pn.toLowerCase() === nome.toLowerCase() ? `${nome} · ${x.reg}` : [pn ? `Provincia di ${pn}` : '', x.reg].filter(Boolean).join(' · ') || 'Italia';
    } else {
      sotto = [nomeReg, x.paese].filter(Boolean).join(' · ');
    }
  }
  const flag = x.tipo !== 'nazioni' ? bandierina(x.iso) : '';
  const [ko, setKo] = useState<Record<string, boolean>>({});
  const no = (k: string) => () => setKo((o) => ({ ...o, [k]: true }));
  return (
    <button type="button" className="p26-luogo" onClick={onPick}>
      {foto && !ko.f && <img className="p26-lfoto" src={foto} alt="" loading="lazy" onError={no('f')} />}
      <span className={sfondoBandiera ? 'p26-lsh p26-lshb' : 'p26-lsh'} />
      {(st1 && !ko.s1) || (st2 && !ko.s2) ? (
        <span className="p26-larms">
          {st1 && !ko.s1 && <img src={st1} alt={`Stemma ${nome}`} onError={no('s1')} />}
          {st2 && !ko.s2 && <img className="p26-larm2" src={st2} alt={`Stemma ${nomeReg}`} onError={no('s2')} />}
        </span>
      ) : null}
      <span className="p26-ltxt">
        <b>{nome}</b>
        <span>{flag && !ko.fl && <img className="p26-lflag" src={flag} alt={`Bandiera ${x.paese}`} onError={no('fl')} />}{sotto}</span>
      </span>
      <span className="p26-lcnt">{x.v.toLocaleString('it-IT')}</span>
    </button>
  );
};

export const P26Luoghi: React.FC<{ list: VisitaLuogo[]; onCity: (k: string) => void }> = ({ list, onCity }) => {
  const [liv, setLiv] = useState<Livello>('citta');
  const [quanti, setQuanti] = useState(10);
  const voci = useMemo<Voce[]>(() => {
    const m = new Map<string, Voce>();
    const add = (key: string, mk: () => Omit<Voce, 'v' | 'key'>, lat?: number, lon?: number) => {
      let o = m.get(key);
      if (o) o.v++;
      else { o = { key, v: 1, ...mk() }; m.set(key, o); }
      if (o.geo && lat && lon) { o.geo.lat += lat; o.geo.lon += lon; o.geo.n++; }
    };
    list.forEach((r) => {
      const paese = (r.paese || '').trim();
      const it = paese === 'Italia';
      const reg = (r.regione || '').trim();
      const sig = (r.provincia || '').trim().toUpperCase();
      const citta = (r.citta || '').trim();
      const iso = it ? 'it' : isoDi(paese);
      const regIso = !it && iso && reg ? `${iso.toUpperCase()}-${reg.toUpperCase()}` : '';
      const base = { iso, regIso, reg, paese };
      if (liv === 'nazioni') {
        if (!paese) return;
        add(paese, () => ({ ...base, tipo: 'nazioni', n: paese, s: 'Nazione' }));
      } else if (liv === 'regioni') {
        if (!reg) return;
        add(paese + '|' + reg, () => ({ ...base, tipo: 'regioni', n: reg, s: paese || 'Estero' }));
      } else if (liv === 'province') {
        if (!it || !sig || !PROV[sig]) return;
        add(sig, () => ({ ...base, tipo: 'province', sig, n: provNome(sig), s: `${provTipo(sig)} · ${reg}`, cityKey: provNome(sig).toLowerCase() }));
      } else {
        if (!citta) return;
        const key = (citta + '|' + paese).toLowerCase();
        const lat = Number(r.lat) || 0, lon = Number(r.lon) || 0;
        const pn = it && sig ? provNome(sig) : '';
        add(key, () => ({ ...base, tipo: 'citta', n: citta, s: it ? 'Italia' : paese, cityKey: key, geo: { lat: 0, lon: 0, n: 0, pn } }), lat, lon);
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

/* ---------------- mappamondo interattivo (MapLibre + OpenFreeMap, gratis e senza chiave) ---------------- */
declare global { interface Window { maplibregl?: any } }
const ML = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.19.0/dist';
const ML2 = 'https://unpkg.com/maplibre-gl@5.19.0/dist';
let mlP: Promise<any> | null = null;
function caricaMappa(): Promise<any> {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (!mlP) {
    const carica = (base: string) => new Promise<any>((ok, ko) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = `${base}/maplibre-gl.css`;
      css.onload = () => {
        if (window.maplibregl) { ok(window.maplibregl); return; }
        const s = document.createElement('script');
        s.src = `${base}/maplibre-gl.js`;
        s.onload = () => (window.maplibregl ? ok(window.maplibregl) : ko(new Error('mappa')));
        s.onerror = () => ko(new Error('mappa'));
        document.head.appendChild(s);
      };
      css.onerror = () => ko(new Error('mappa'));
      document.head.appendChild(css);
    });
    mlP = carica(ML).catch(() => carica(ML2)).catch((e) => { mlP = null; throw e; });
  }
  return mlP;
}

type Punto = { key: string; n: string; s: string; v: number; lat: number; lon: number; live: boolean };
const pin = (w: number, fill: string) => {
  const h = Math.round((w * 34) / 24);
  return `<svg width="${w}" height="${h}" viewBox="0 0 24 34" aria-hidden="true"><path d="M12 1C6 1 1.5 5.4 1.5 11.3 1.5 19 12 33 12 33s10.5-14 10.5-21.7C22.5 5.4 18 1 12 1z" fill="${fill}" stroke="#a50e0e" stroke-width="1.2"/><circle cx="12" cy="11.5" r="4" fill="#a50e0e"/></svg>`;
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const LIVE_MIN = 5;

export const P26Mappa: React.FC<{
  list: VisitaLuogo[]; periodi: string[]; per: string; onPer: (p: string) => void; perLabel: string;
  sel: string | null; onSel: (k: string | null) => void; iniziale: string; ora: number;
}> = ({ list, periodi, per, onPer, perLabel, sel, onSel, iniziale, ora }) => {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<any[]>([]);
  const [pronta, setPronta] = useState(false);
  const [errore, setErrore] = useState(false);
  const [gira, setGira] = useState(true);
  const giraRef = useRef(true);
  const tocco = useRef(0);
  const [q, setQ] = useState('');
  const [aperta, setAperta] = useState(false);

  const punti = useMemo<Punto[]>(() => {
    const limite = ora - LIVE_MIN * 60000;
    const m = new Map<string, Punto & { la: number; lo: number; c: number }>();
    list.forEach((r) => {
      const citta = (r.citta || '').trim();
      const lat = Number(r.lat), lon = Number(r.lon);
      if (!citta || !lat || !lon) return;
      const key = (citta + '|' + (r.paese || '')).toLowerCase();
      const sig = (r.provincia || '').toUpperCase();
      const live = new Date(r.created_at).getTime() >= limite;
      const o = m.get(key);
      if (o) { o.v++; o.la += lat; o.lo += lon; o.c++; o.live = o.live || live; }
      else m.set(key, { key, n: citta, s: [sig && PROV[sig] && provNome(sig).toLowerCase() !== citta.toLowerCase() ? `Provincia di ${provNome(sig)}` : '', r.regione && r.regione.length > 3 ? r.regione : '', r.paese && r.paese !== 'Italia' ? r.paese : ''].filter(Boolean).join(' · '), v: 1, lat, lon, live, la: lat, lo: lon, c: 1 });
    });
    return [...m.values()].map((p) => ({ key: p.key, n: p.n, s: p.s, v: p.v, live: p.live, lat: p.la / p.c, lon: p.lo / p.c })).sort((a, b) => b.v - a.v);
  }, [list, ora]);

  // crea il mappamondo
  useEffect(() => {
    let vivo = true;
    caricaMappa().then((ml) => {
      if (!vivo || !box.current || map.current) return;
      const largo = box.current.clientWidth > 600;
      const m = new ml.Map({
        container: box.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [12.5, 38], zoom: largo ? 1.7 : 1.15,
        attributionControl: { compact: true },
        maxPitch: 0, dragRotate: false,
      });
      map.current = m;
      m.on('load', () => {
        try { m.setProjection({ type: 'globe' }); } catch { /* versione senza globo: resta il planisfero */ }
        // nomi dei luoghi in italiano quando esistono
        for (const l of m.getStyle().layers || []) {
          if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
            try { m.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:it'], ['get', 'name']]); } catch { /* niente */ }
          }
        }
        // alone rosso sotto i segnaposto, più grande dove ci sono più visite
        m.addSource('p26v', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        m.addLayer({
          id: 'p26v-alone', type: 'circle', source: 'p26v',
          paint: {
            'circle-color': '#ea4335', 'circle-opacity': 0.28, 'circle-blur': 0.7,
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, ['+', 6, ['*', 2.2, ['sqrt', ['get', 'v']]]], 8, ['+', 16, ['*', 6, ['sqrt', ['get', 'v']]]]],
          },
        });
        setPronta(true);
      });
      m.on('error', () => { /* una piastrella che non arriva non blocca la mappa */ });
      // rotazione continua finché nessuno la tocca
      const ruota = () => {
        if (!giraRef.current || Date.now() - tocco.current < 6000 || m.getZoom() > 3.5) return;
        const c = m.getCenter();
        c.lng -= 8;
        m.easeTo({ center: c, duration: 1000, easing: (n: number) => n });
      };
      const fermo = () => { tocco.current = Date.now(); };
      m.on('mousedown', fermo); m.on('touchstart', fermo); m.on('wheel', fermo); m.on('dragstart', fermo);
      m.on('moveend', ruota);
      const giro = window.setInterval(ruota, 1100);
      const ro = new ResizeObserver(() => m.resize());
      ro.observe(box.current);
      pulizia.current = () => { window.clearInterval(giro); ro.disconnect(); };
    }).catch(() => vivo && setErrore(true));
    return () => { vivo = false; };
  }, []);
  const pulizia = useRef<() => void>(() => {});
  useEffect(() => () => { pulizia.current(); markers.current.forEach((x) => x.remove()); map.current?.remove(); map.current = null; }, []);
  useEffect(() => { giraRef.current = gira; if (gira) tocco.current = 0; }, [gira]);

  // segnaposto e aloni
  useEffect(() => {
    const ml = window.maplibregl;
    const m = map.current;
    if (!pronta || !ml || !m) return;
    m.getSource('p26v')?.setData({
      type: 'FeatureCollection',
      features: punti.map((p) => ({ type: 'Feature', properties: { v: p.v }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } })),
    });
    markers.current.forEach((x) => x.remove());
    markers.current = punti.slice(0, 400).map((p) => {
      const on = sel === p.key, big = on || p.v > 3 || p.live;
      const w = on ? 30 : big ? 24 : 18;
      const el = document.createElement('div');
      el.className = 'p26-pin' + (p.live ? ' p26-pinlive' : '') + (big ? ' p26-pinbig' : '');
      el.title = `${p.n}: ${p.v} ${p.v === 1 ? 'visita' : 'visite'}`;
      el.innerHTML = (p.live ? '<span class="p26-pinpulse"></span>' : '') + pin(w, on ? '#c5221f' : '#ea4335')
        + `<span class="p26-pinl">${esc(nomeItaliano(p.n, p.lat, p.lon))}<i>${p.v}</i></span>`;
      el.addEventListener('click', (e) => { e.stopPropagation(); onSel(p.key); });
      return new ml.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lon, p.lat]).addTo(m);
    });
  }, [pronta, punti, sel, onSel]);

  // città scelta da fuori (dalla lista dei luoghi o dalla ricerca)
  useEffect(() => {
    if (!pronta || !sel) return;
    const p = punti.find((x) => x.key === sel || x.key.startsWith(sel + '|') || x.n.toLowerCase() === sel);
    if (p) { setGira(false); map.current.flyTo({ center: [p.lon, p.lat], zoom: Math.max(map.current.getZoom(), 9), duration: 1600 }); }
  }, [pronta, sel, punti]);

  const ora5 = useMemo(() => {
    const limite = ora - LIVE_MIN * 60000;
    return new Set(list.filter((r) => new Date(r.created_at).getTime() >= limite).map((r) => r.visitatore || r.ip || r.id)).size;
  }, [list, ora]);

  const scelta = sel ? punti.find((x) => x.key === sel || x.key.startsWith(sel + '|') || x.n.toLowerCase() === sel) : null;
  const trovate = q.trim() ? punti.filter((p) => `${p.n} ${nomeItaliano(p.n, p.lat, p.lon)}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];

  return (
    <div className="p26-map p26-globo">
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
                <b>{nomeItaliano(p.n, p.lat, p.lon)}</b><span>{p.v} {p.v === 1 ? 'visita' : 'visite'}</span>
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
        <button type="button" aria-label="Avvicina" onClick={() => { setGira(false); map.current?.zoomIn(); }}>+</button>
        <button type="button" aria-label="Allontana" onClick={() => map.current?.zoomOut()}>−</button>
        <button type="button" aria-label="Mondo intero" title="Mondo intero, gira da solo" className={gira ? 'p26-on' : ''}
          onClick={() => { onSel(null); setGira(true); map.current?.flyTo({ zoom: (box.current?.clientWidth || 0) > 600 ? 1.7 : 1.15, duration: 1500 }); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9M12 3C9.5 5.7 8.2 8.7 8.2 12s1.3 6.3 3.8 9" /></svg>
        </button>
      </div>
      <div className="p26-mlive" title="Persone sul sito negli ultimi 5 minuti">
        <span className="p26-mlived" />LIVE · {ora5} {ora5 === 1 ? 'persona' : 'persone'} adesso
      </div>
      {scelta && (
        <div className="p26-msel">
          <b>{nomeItaliano(scelta.n, scelta.lat, scelta.lon)}</b>
          {scelta.s && <span>{scelta.s}</span>}
          <em>{scelta.v} {scelta.v === 1 ? 'visita' : 'visite'} · {perLabel}</em>
          <button type="button" aria-label="Chiudi" onClick={() => onSel(null)}>×</button>
        </div>
      )}
    </div>
  );
};
