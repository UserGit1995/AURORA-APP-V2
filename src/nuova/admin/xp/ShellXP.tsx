import React, { useEffect, useRef, useState } from 'react';
import { XP_CHEV, XP_DEFS, xpIco } from './icone';
import { osservaTabelle } from './colonne';
import './pannello-xp.css';
import './xp-skin.css';
import './kit.css';
import './w7.css';

/*
 * Guscio del pannello in stile Pannello di controllo di Windows XP:
 * menu laterale a riquadri, pagina blu "Scegliere una categoria", pagine delle categorie,
 * barra Indietro / Menu / percorso e barra di stato. Le pagine vere stanno dentro.
 */

export type XPItem = { id: string; label: string; desc: string; badge?: string; hot?: boolean };
export type XPGroup = [string, XPItem[]];
export type XPVista = { k: 'home' } | { k: 'cat'; g: string } | { k: 'tab' };

export const XP_ICO: Record<string, string> = {
  overview: 'dash', visite: 'eye', products: 'package', categories: 'folder', subcategories: 'tree', fornitore: 'repeat',
  orders: 'orders', flash: 'timer', flyer: 'book', chat: 'chat', utenti: 'user', clienti: 'book2',
  magazzino: 'grid', ddt: 'truck', fatture: 'doc', azienda: 'home', requests: 'palette', packaging: 'tag',
  images: 'image', supplierphotos: 'copy', removebg: 'scissors', settings: 'sliders', skin: 'skin', backup: 'db', ruoli: 'shield',
};
const GIC: Record<string, string> = {
  'Generale': 'dash', 'Catalogo': 'package', 'Vendite e promozioni': 'orders', 'Clienti': 'users', 'Gestionale': 'doc',
  'Immagini': 'image', 'Personalizzazioni': 'palette', 'Impostazioni': 'sliders',
};
const GNOME: Record<string, string> = { 'Generale': 'Riepilogo e visite al sito' };
const GDESC: Record<string, string> = {
  'Generale': 'Panoramica e visite al sito.', 'Catalogo': 'Prodotti, categorie, sottocategorie e prezzi del fornitore.',
  'Vendite e promozioni': 'Ordini, offerte a tempo e volantino.', 'Clienti': 'Chat, utenti registrati e rubrica dei clienti.',
  'Gestionale': 'Magazzino, DDT, fatture e dati azienda.', 'Immagini': 'Foto dei prodotti, copia e scontorno.',
  'Personalizzazioni': 'Richieste e listino del packaging personalizzato.', 'Impostazioni': 'Parametri, skin, backup e permessi.',
};
const TASKS: Record<string, [string, string][]> = {
  'Generale': [['Guarda il riepilogo di oggi', 'overview'], ['Guarda chi visita il sito', 'visite']],
  'Catalogo': [['Aggiungi un nuovo prodotto', '+prodotto'], ['Cambia prezzi e disponibilità', 'products'], ['Riordina le categorie del sito', 'categories'], ['Controlla i prezzi del fornitore', 'fornitore']],
  'Vendite e promozioni': [['Vedi gli ordini da evadere', 'orders'], ["Crea un'offerta a tempo", 'flash'], ['Carica il volantino', 'flyer']],
  'Clienti': [['Rispondi ai messaggi dei clienti', 'chat'], ['Aggiungi un cliente in rubrica', 'clienti'], ['Vedi chi si è registrato', 'utenti']],
  'Gestionale': [['Prepara un documento di trasporto', 'ddt'], ['Emetti una fattura elettronica', 'fatture'], ['Registra un carico di merce', 'magazzino'], ["Modifica i dati dell'azienda", 'azienda']],
  'Immagini': [['Trova le foto mancanti', 'images'], ['Copia le foto del fornitore', 'supplierphotos'], ['Scontorna le foto dei prodotti', 'removebg']],
  'Personalizzazioni': [['Rispondi alle richieste di packaging', 'requests'], ['Aggiorna il listino della personalizzazione', 'packaging']],
  'Impostazioni': [['Fai una copia di sicurezza', 'backup'], ['Cambia ordine minimo e consegne', 'settings'], ['Accendi o spegni la skin stagionale', 'skin'], ['Scegli admin e moderatori', 'ruoli']],
};
/* collegamenti sotto ogni icona, come nella pagina di una categoria di Windows 7 */
const LINK: Record<string, string[]> = {
  overview: ['Vendite e ordini di oggi', 'Meteo e avvisi per le consegne'], visite: ['Chi è collegato adesso', 'Da dove arrivano i visitatori'],
  products: ['Cambia prezzi e giacenze', 'Sposta i prodotti di categoria'], categories: ['Crea o rinomina una categoria'], subcategories: ['Gestisci marche e tipologie'], fornitore: ['Controlla prezzi e articoli nuovi'],
  orders: ['Vedi gli ordini da evadere', 'Cambia lo stato di un ordine'], flash: ["Crea un'offerta con scadenza"], flyer: ['Carica il volantino del mese'],
  chat: ['Rispondi ai messaggi'], utenti: ['Bonus e sconti personali'], clienti: ['Aggiungi un cliente in rubrica'],
  magazzino: ['Registra un carico di merce', 'Storico dei movimenti'], ddt: ['Prepara un documento di trasporto'], fatture: ['Emetti una fattura elettronica'], azienda: ["Modifica i dati dell'azienda"],
  requests: ['Rispondi alle richieste'], packaging: ['Aggiorna il listino'], images: ['Trova le foto mancanti'], supplierphotos: ['Copia le foto collegate'], removebg: ['Scontorna una foto', 'Lavora più foto insieme'],
  settings: ['Consegne e ordine minimo'], skin: ['Accendi o spegni la skin'], backup: ['Fai una copia di sicurezza', 'Ripristina i dati'], ruoli: ['Scegli chi fa cosa'],
};
const ORDINE = ['Catalogo', 'Vendite e promozioni', 'Clienti', 'Gestionale', 'Immagini', 'Personalizzazioni', 'Impostazioni', 'Generale'];

/* pulsanti in alto a destra nell'intestazione della pagina, come nell'artefatto */
/* apre gli strumenti completi della pagina (quelli di prima) in una finestra XP */
export const XPStrumenti = React.createContext<(titolo: string | null) => void>(() => undefined);
export const useStrumenti = () => React.useContext(XPStrumenti);

export function usePacts() {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => { setEl(document.getElementById('x-pacts')); }, []);
  return el;
}

export const Ico: React.FC<{ n: string; s?: number; className?: string }> = ({ n, s = 16, className }) => (
  <span className={`x-ic ${className || ''}`} style={{ width: s, height: s, minWidth: s, maxWidth: s, maxHeight: s, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: xpIco(n).replace('<svg ', `<svg width="${s}" height="${s}" `) }} />
);

const leggiTema = () => { try { return localStorage.getItem('aurora-xp-tema') || 'blu'; } catch { return 'blu'; } };

export const ShellXP: React.FC<{
  nav: XPGroup[];
  tab: string;
  vista: XPVista;
  onVista: (v: XPVista) => void;
  onTab: (id: string) => void;
  onBack: () => void;
  onNewProduct: () => void;
  onSearch: (q: string) => void;
  onSite: () => void;
  onLogout: () => void;
  notif: { n: number; tab: string; testo: string }[];
  userName: string;
  ruolo: string;
  full: boolean;
  scrollRef: React.RefObject<HTMLElement>;
  children: React.ReactNode;
  /** sezioni di sempre: restano montate (es. Rimuovi sfondo non perde il lavoro) */
  legacy: React.ReactNode;
  legacyOn: boolean;
}> = (p) => {
  const [tema, setTema] = useState(leggiTema);
  const [chiusi, setChiusi] = useState<Set<string>>(new Set(['Immagini', 'Personalizzazioni']));
  const [lwin, setLwin] = useState<string | null>(null);
  useEffect(() => { setLwin(null); }, [p.tab, p.vista.k]);
  const [paneOff, setPaneOff] = useState(false);
  const [paneMob, setPaneMob] = useState(false);
  const [notifOn, setNotifOn] = useState(false);
  const [temaOn, setTemaOn] = useState(false);
  const [q, setQ] = useState('');
  const [vis, setVis] = useState<'cat' | 'gr' | 'pi'>(() => { try { return (localStorage.getItem('aurora-w7-vista') as 'cat') || 'cat'; } catch { return 'cat'; } });
  useEffect(() => { try { localStorage.setItem('aurora-w7-vista', vis); } catch { /* niente */ } }, [vis]);
  const [ora, setOra] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setOra(new Date()), 20000); return () => window.clearInterval(t); }, []);
  useEffect(() => { try { localStorage.setItem('aurora-xp-tema', tema); } catch { /* niente */ } }, [tema]);
  const mobile = () => window.matchMedia('(max-width:860px)').matches;
  const menu = () => { if (mobile()) setPaneMob((v) => !v); else setPaneOff((v) => !v); };
  const chiudiMenu = () => { if (mobile()) setPaneMob(false); else setPaneOff(true); };
  // le tabelle diventano allargabili
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => (boxRef.current ? osservaTabelle(boxRef.current) : undefined), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPaneMob(false); setNotifOn(false); setTemaOn(false); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { setPaneMob(false); setNotifOn(false); }, [p.tab, p.vista]);

  const all = p.nav.flatMap(([g, it]) => it.map((i) => ({ ...i, g })));
  const cur = all.find((i) => i.id === p.tab);
  const apri = (id: string) => { if (id === '+prodotto') p.onNewProduct(); else p.onTab(id); };
  const blu = p.vista.k !== 'tab';
  const nGruppo = (g: string) => GNOME[g] || g;
  const totNotif = p.notif.reduce((a, b) => a + b.n, 0);

  // barra in vetro di Windows 7: Indietro, percorso, ricerca, e sotto la barra dei comandi
  const cerca = (cls: string) => (
    <form className={`x-wsearch ${cls}`} role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) p.onSearch(q.trim()); }}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca nei prodotti" aria-label="Cerca prodotti" />
      <button type="submit" aria-label="Cerca"><Ico n="search" /></button>
    </form>
  );
  const nav2 = (crumbs: { l: string; v?: XPVista }[]) => (
    <>
      <div className="x-nav2">
        <button type="button" className="x-tbb x-wback" onClick={p.onBack} title="Indietro"><Ico n="back" s={30} /><span>Indietro</span></button>
        <span className="x-crumb">
          <Ico n={cur && p.vista.k === 'tab' ? XP_ICO[cur.id] || 'folder' : p.vista.k === 'cat' ? GIC[p.vista.g] || 'folder' : 'dash'} />
          {crumbs.map((c, i) => (
            <React.Fragment key={i}>
              <span className="x-gt" aria-hidden="true" />
              {c.v ? <a role="link" tabIndex={0} onClick={() => p.onVista(c.v!)} onKeyDown={(e) => e.key === 'Enter' && p.onVista(c.v!)}>{c.l}</a> : <b>{c.l}</b>}
            </React.Fragment>
          ))}
        </span>
        {cerca('x-hm')}
      </div>
      <div className="x-wcmd">
        <button type="button" className="x-tbb" onClick={menu} aria-controls="x-pane"><Ico n="list" /><span>Menu</span></button>
        <button type="button" className="x-tbb" onClick={() => p.onVista({ k: 'home' })}><Ico n="dash" /><span>Tutte le categorie</span></button>
        <button type="button" className="x-tbb x-hm" onClick={p.onSite}><Ico n="eye" /><span>Vai al sito</span></button>
        <button type="button" className="x-tbb x-wr" onClick={() => setNotifOn((v) => !v)} aria-label="Notifiche"><Ico n="bell" />{totNotif > 0 && <span className="x-bdg x-hot">{totNotif}</span>}</button>
        <button type="button" className="x-tbb x-hm" onClick={() => setTemaOn(true)} aria-label="Aspetto e temi"><Ico n="skin" /></button>
      </div>
    </>
  );

  let corpo: React.ReactNode;
  if (p.vista.k === 'home') {
    const gruppi = ORDINE.filter((g) => p.nav.some(([n]) => n === g));
    const voci = gruppi.flatMap((g) => p.nav.find(([n]) => n === g)?.[1] || []);
    corpo = (
      <>
        {nav2([{ l: 'Pannello di gestione', v: { k: 'home' } }, ...(vis === 'cat' ? [] : [{ l: 'Tutti gli elementi' }])])}
        <img className="x-wm" src="/nuova/logo-blu.svg" alt="" aria-hidden="true" />
        <div className="x-pbody x-cp">
          <div className="x-whead">
            <h2 className="x-cph x-big">Modifica le impostazioni del negozio</h2>
            <label className="x-wvis">Visualizza per: <select value={vis} onChange={(e) => setVis(e.target.value as 'cat')}><option value="cat">Categoria</option><option value="gr">Icone grandi</option><option value="pi">Icone piccole</option></select></label>
          </div>
          {cerca('x-wsearchm')}
          {vis === 'cat' ? (
            <div className="x-cpcats">
              {gruppi.map((g) => {
                const items = p.nav.find(([n]) => n === g)?.[1] || [];
                const caldo = items.find((i) => i.hot && i.badge);
                const tk = (TASKS[g] || []).filter(([, id]) => items.some((i) => i.id === (id === '+prodotto' ? 'products' : id))).slice(0, 4);
                return (
                  <div key={g} className="x-cpc">
                    <button type="button" className="x-wic" tabIndex={-1} aria-hidden="true" onClick={() => p.onVista({ k: 'cat', g })}><Ico n={GIC[g] || 'folder'} s={48} /></button>
                    <div>
                      <button type="button" className="x-wt" onClick={() => p.onVista({ k: 'cat', g })}>{nGruppo(g)}</button>
                      {caldo && <button type="button" className="x-bdg x-hot x-wn" onClick={() => apri(caldo.id)}>{caldo.label}: {caldo.badge}</button>}
                      {tk.map(([t, id]) => <button key={t} type="button" className="x-wl" onClick={() => apri(id)}>{t}</button>)}
                    </div>
                  </div>
                );
              })}
              <div className="x-cpc">
                <button type="button" className="x-wic" tabIndex={-1} aria-hidden="true" onClick={() => setTemaOn(true)}><Ico n="skin" s={48} /></button>
                <div><button type="button" className="x-wt" onClick={() => setTemaOn(true)}>Aspetto e temi</button><button type="button" className="x-wl" onClick={() => setTemaOn(true)}>Cambia il colore del vetro</button></div>
              </div>
            </div>
          ) : (
            <div className={`x-wall${vis === 'pi' ? ' x-wsm' : ''}`}>
              {voci.map((i) => (
                <button key={i.id} type="button" onClick={() => apri(i.id)}><Ico n={XP_ICO[i.id] || 'folder'} s={vis === 'pi' ? 16 : 32} /><span>{i.label}{i.badge && i.hot ? <span className="x-bdg x-hot">{i.badge}</span> : null}</span></button>
              ))}
              <button type="button" onClick={() => setTemaOn(true)}><Ico n="skin" s={vis === 'pi' ? 16 : 32} /><span>Aspetto e temi</span></button>
            </div>
          )}
        </div>
      </>
    );
  } else if (p.vista.k === 'cat') {
    const g = p.vista.g;
    const items = p.nav.find(([n]) => n === g)?.[1] || [];
    corpo = (
      <>
        {nav2([{ l: 'Pannello di gestione', v: { k: 'home' } }, { l: nGruppo(g) }])}
        <img className="x-wm" src="/nuova/logo-blu.svg" alt="" aria-hidden="true" />
        <div className="x-wcat">
          <nav className="x-wside" aria-label="Categorie">
            <button type="button" className="x-wh" onClick={() => p.onVista({ k: 'home' })}>Pagina iniziale pannello di gestione</button>
            {ORDINE.filter((x) => p.nav.some(([n]) => n === x)).map((x) => <button key={x} type="button" aria-current={x === g ? 'page' : undefined} className={x === g ? 'x-on' : ''} onClick={() => p.onVista({ k: 'cat', g: x })}>{nGruppo(x)}</button>)}
          </nav>
          <div className="x-pbody">
            <h1 className="x-wcath">{nGruppo(g)}</h1>
            <p className="x-wcatd">{GDESC[g]}</p>
            {items.map((i) => (
              <div key={i.id} className="x-wrow">
                <button type="button" className="x-wic" tabIndex={-1} aria-hidden="true" onClick={() => apri(i.id)}><Ico n={XP_ICO[i.id] || 'folder'} s={36} /></button>
                <div>
                  <button type="button" className="x-wt" onClick={() => apri(i.id)}>{i.label}</button>{i.badge ? <span className={`x-bdg${i.hot ? ' x-hot' : ''}`}>{i.badge}</span> : null}
                  <div className="x-wlinks">{i.id === 'products' && <button type="button" className="x-wl" onClick={() => apri('+prodotto')}>Aggiungi un nuovo prodotto</button>}{(LINK[i.id] || []).map((t) => <button key={t} type="button" className="x-wl" onClick={() => apri(i.id)}>{t}</button>)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  } else {
    corpo = (
      <>
        {nav2([{ l: 'Pannello di gestione', v: { k: 'home' } }, ...(cur ? [{ l: nGruppo(cur.g), v: { k: 'cat', g: cur.g } as XPVista }] : []), { l: cur?.label || '' }])}
        {cur && (
          <div className="x-phead"><Ico n={XP_ICO[cur.id] || 'folder'} s={48} /><div><h1>{cur.label}</h1><p>{cur.desc}</p></div><div className="x-pacts" id="x-pacts" /></div>
        )}
        {p.children ? <div className="x-pbody x-page">{p.children}</div> : null}
      </>
    );
  }

  return (
    <div className={`xp w7 t-${tema}${paneOff ? ' x-nopane' : ''}`}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs dangerouslySetInnerHTML={{ __html: XP_DEFS }} /></svg>
      <div className="x-body">
        <aside id="x-pane" className={`x-pane${paneMob ? ' x-open' : ''}`}>
          <div className="x-who">
            <button type="button" className="x-pclose" onClick={chiudiMenu} aria-label="Chiudi il menu" title="Chiudi il menu">
              <svg width="10" height="10" viewBox="0 0 32 32" style={{ transform: 'rotate(-90deg)' }} dangerouslySetInnerHTML={{ __html: XP_CHEV }} />
            </button>
            <img src="/nuova/logo-blu.svg" alt="Aurora" />
            <p>Pannello di gestione</p>
            <p className="x-ciao">Bentornato, {p.userName.split(/\s+/)[0]}</p>
          </div>
          <div className="x-grp x-prima">
            <div className="x-gh x-sp1"><Ico n="dash" s={16} /><span>Pannello di gestione</span></div>
            <div className="x-gb">
              <button type="button" className={`x-li${p.vista.k === 'home' ? ' x-on' : ''}`} onClick={() => p.onVista({ k: 'home' })}><Ico n="view" /><span className="x-n">Tutte le categorie</span></button>
            </div>
          </div>
          <div className="x-grp">
            <div className="x-gh"><span>Vedi anche</span></div>
            <div className="x-gb">
              <button type="button" className="x-li" onClick={p.onSite}><Ico n="eye" /><span className="x-n">Vai al sito aurora-srls.it</span></button>
              <button type="button" className="x-li" onClick={() => setNotifOn(true)}><Ico n="bell" /><span className="x-n">Notifiche</span>{totNotif > 0 && <span className="x-bdg x-hot">{totNotif}</span>}</button>
              <button type="button" className="x-li" onClick={p.onLogout}><Ico n="user" /><span className="x-n">Esci dall&apos;account</span></button>
            </div>
          </div>
          {p.nav.map(([g, items]) => {
            const chiuso = chiusi.has(g);
            return (
              <div key={g} className={`x-grp${chiuso ? ' x-closed' : ''}`}>
                <div className="x-gh" role="button" tabIndex={0} aria-expanded={!chiuso}
                  onClick={(e) => { if ((e.target as HTMLElement).closest('a')) return; setChiusi((s) => { const x = new Set(s); if (x.has(g)) x.delete(g); else x.add(g); return x; }); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') setChiusi((s) => { const x = new Set(s); if (x.has(g)) x.delete(g); else x.add(g); return x; }); }}>
                  <span><a onClick={() => p.onVista({ k: 'cat', g })}>{g}</a></span>
                  <i className="x-chev"><svg width="10" height="10" viewBox="0 0 32 32" dangerouslySetInnerHTML={{ __html: XP_CHEV }} /></i>
                </div>
                <div className="x-gb">
                  {items.map((i) => (
                    <button key={i.id} type="button" className={`x-li${p.vista.k === 'tab' && p.tab === i.id ? ' x-on' : ''}`} onClick={() => apri(i.id)}>
                      <Ico n={XP_ICO[i.id] || 'folder'} /><span className="x-n">{i.label}</span>
                      {i.badge && <span className={`x-bdg${i.hot ? ' x-hot' : ''}`}>{i.badge}</span>}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </aside>
        {paneMob && <div className="x-velo" onClick={() => setPaneMob(false)} />}
        <main ref={p.scrollRef as React.RefObject<HTMLElement>} className={`xp-content${blu ? ' x-cpblue' : ''}${p.full && !blu ? ' x-pfull' : ''}`}>
          <div ref={boxRef} className="x-box">
            <XPStrumenti.Provider value={setLwin}>{corpo}</XPStrumenti.Provider>
            <div className={`x-lwrap${lwin ? ' x-lwin' : ''}`} style={(p.legacyOn && p.vista.k === 'tab') || lwin ? undefined : { display: 'none' }} onMouseDown={(e) => { if (lwin && e.target === e.currentTarget) setLwin(null); }}>
              <div className="x-lpan" role={lwin ? 'dialog' : undefined} aria-label={lwin || undefined}>
                <div className="x-title"><Ico n={XP_ICO[p.tab] || 'sliders'} /><span>{lwin}</span><button type="button" className="x-tbx" onClick={() => setLwin(null)} aria-label="Chiudi" /></div>
                <div className={`x-pbody x-page x-legacy a-legacy p26-view${p.tab === 'removebg' ? ' x-noskin' : ''}`}>{p.legacy}</div>
              </div>
            </div>
          </div>
        </main>
      </div>
      <div className="x-status">
        <span className="x-sp x-grow"><Ico n={cur && !blu ? XP_ICO[cur.id] || 'folder' : 'dash'} s={24} /><span>{cur && !blu ? cur.label : p.vista.k === 'cat' ? nGruppo(p.vista.g) : 'Pannello di gestione'}</span></span>
        <button type="button" className="x-sp x-spb" onClick={() => setNotifOn((v) => !v)} aria-label="Notifiche"><Ico n="bell" />{totNotif > 0 ? `${totNotif} novità` : 'Nessuna novità'}</button>
        <span className="x-sp x-hm">{p.userName} · {p.ruolo}</span>
        <span className="x-sp x-hm">{ora.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</span>
        
      </div>
      {notifOn && (
        <div className="x-balloon x-notif" role="dialog" aria-label="Notifiche">
          <b><Ico n="bell" />Notifiche</b>
          {p.notif.length === 0 ? <span>Nessuna novità: è tutto in ordine.</span> : p.notif.map((x) => (
            <button key={x.tab} type="button" className="x-nrow" onClick={() => { setNotifOn(false); p.onTab(x.tab); }}><b>{x.n}</b><span>{x.testo}</span></button>
          ))}
          <div className="x-bact"><button type="button" className="x-btn" onClick={() => setNotifOn(false)}>Chiudi</button></div>
        </div>
      )}
      {temaOn && (
        <div className="x-modal" onClick={(e) => { if (e.target === e.currentTarget) setTemaOn(false); }}>
          <div className="x-dlg" role="dialog" aria-modal="true" aria-label="Aspetto e temi">
            <div className="x-title"><Ico n="skin" /><span>Aspetto e temi</span><button type="button" className="x-tbx" onClick={() => setTemaOn(false)} aria-label="Chiudi" /></div>
            <div className="x-dbody">
              <p style={{ marginTop: 0 }}>Scegli il colore del vetro delle finestre:</p>
              {[['blu', 'Cielo'], ['oliva', 'Foglia'], ['argento', 'Ardesia'], ['rosso', 'Rubino']].map(([v, t]) => (
                <label key={v} className={`x-chk x-wtema t-${v}`}><i /><input type="radio" name="x-tema" checked={tema === v} onChange={() => setTema(v)} /> {t}</label>
              ))}
            </div>
            <div className="x-dfoot"><button type="button" className="x-btn x-pri" onClick={() => setTemaOn(false)}>OK</button></div>
          </div>
        </div>
      )}
    </div>
  );
};
