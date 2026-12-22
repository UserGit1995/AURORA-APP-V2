import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { Order, Product } from '../../types';
import { hasProductImage } from '../../utils/imageFirst';
import {
  ChatConversation, ChatMessage, adminDeleteChat, adminFetchChat, adminListChats, adminSendChat, adminUnreadCount,
  formatChatTime, mergeMessages,
} from '../../services/chat';
import { listCustomizationRequests } from '../../services/customization';
import { Ic, Bi, eur, vib } from '../Icona';
import { ClientiView } from './gestione/Clienti';
import { UtentiView } from './UtentiView';
import { VisiteView, useVisiteSettimana } from './VisiteView';
import { VisiteXP } from './xp/VisiteXP';
import { FornitoreView } from './FornitoreView';
import { MagazzinoView } from './gestione/Magazzino';
import { AziendaView, DdtView, FattureView } from './gestione/Documenti';
import { CLIENTE_VUOTO, Ddt, clientiCaricati, save as gSave, load as gLoad, soloCifre } from './gestione/store';
import { PushOrdiniCard } from './PushOrdiniCard';
import { notifyChatReply } from '../../services/push';
import './nuova-admin.css';
import './admin-chiaro.css';
import './pannello-2026.css';
import { P26Header, P26Rail, P26Title, P26List, P26Home, P26_GROUPS, P26Group, P26Tab, p26GroupOf, p26ItemOf, p26Imposta, MOD_TABS } from './Pannello2026';
import { RuoliView } from './RuoliView';
import { ShellXP, XPVista } from './xp/ShellXP';
import { ProdottiXP } from './xp/ProdottiXP';
import { PanoramicaXP } from './xp/PanoramicaXP';
import { OrdiniXP } from './xp/OrdiniXP';
import { ChatXP } from './xp/ChatXP';
import { CategorieXP, SottocategorieXP, OfferteXP, VolantinoXP, ImmaginiXP, CopiaFotoXP, RichiesteXP, PackagingXP, ParametriXP, SkinXP, BackupXP } from './xp/PagineXP';

/* pagine rifatte come l'artefatto XP (le altre del gestionale sono rifatte dentro i loro file) */
const XP_NUOVE = new Set<string>(['orders', 'chat', 'categories', 'subcategories', 'flash', 'flyer', 'images', 'supplierphotos', 'requests', 'packaging', 'settings', 'skin', 'backup']);

/*
 * Pannello di gestione con la grafica del prototipo "Aurora Pannello Admin".
 * Panoramica, Prodotti, Ordini e Chat sono rifatti come nel prototipo e usano i dati veri;
 * le altre sezioni hanno l'intestazione del prototipo e sotto gli strumenti di sempre.
 */

export type AdmTab =
  | 'overview' | 'products' | 'orders' | 'categories' | 'subcategories' | 'images' | 'removebg' | 'requests'
  | 'packaging' | 'flash' | 'flyer' | 'backup' | 'supplierphotos' | 'settings' | 'chat'
  | 'clienti' | 'utenti' | 'magazzino' | 'ddt' | 'fatture' | 'azienda' | 'visite' | 'fornitore' | 'skin' | 'ruoli';

type Go = (id: AdmTab | 'more') => void;

const fmtN = (n: number) => n.toLocaleString('it-IT');

function parseDate(s: string): Date | null {
  if (!s) return null;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
}

const STATUS: Order['status'][] = ['In elaborazione', 'Spedito', 'Consegnato'];
const PILL: Record<Order['status'], string> = {
  'In elaborazione': 'a-p-new',
  Spedito: 'a-p-ship',
  Consegnato: 'a-p-done',
  Annullato: 'a-p-bad',
};
const Pill: React.FC<{ s: Order['status'] }> = ({ s }) => (
  <span className={`a-pill ${PILL[s]}`}><i />{s}</span>
);

const clientOf = (o: Order) => o.shippingAddress?.companyName || o.shippingAddress?.recipient || 'Cliente';
const zoneOf = (o: Order) => {
  const a = o.shippingAddress;
  if (!a) return '';
  if (a.deliveryOption === 'ritiro_sede') return 'Ritiro in sede';
  return [a.city, a.province].filter(Boolean).join(', ');
};

const isLow = (p: Product) => p.stock > 0 && p.stock < ((p.lowStockThreshold ?? 0) > 0 ? (p.lowStockThreshold as number) : 20);

/* ---------------- menu ---------------- */
type NavItem = { id: AdmTab; icon: string; label: string; badge?: string; hot?: boolean; desc: string; big?: string; em?: string };

export interface NuovaAdminProps {
  activeTab: AdmTab;
  onGo: (id: AdmTab) => void;
  onClose: () => void;
  chatUnread: number;
  onChatUnread: (n: number) => void;
  newRequests: number;
  onNewRequests: (n: number) => void;
  onNewProduct: () => void;
  onEditProductFull: (p: Product) => void;
  onEditOrderFull: (o: Order) => void;
  onRemoveBg: (productId: string | null) => void;
  supplierPhotos: number;
  backupDue: boolean;
  /** contenuto delle sezioni che restano quelle di sempre */
  children?: React.ReactNode;
  /** schede complete di prodotto e ordine */
  modals?: React.ReactNode;
}

export const NuovaAdmin: React.FC<NuovaAdminProps> = (p) => {
  const { currentUser, productsList, categoriesList, subcategoriesList, ordersList, logout, systemSettings, isModeratore, isProprietario } = useAdmin();
  // menu in base al ruolo: il moderatore vede solo le sue sezioni, la pagina dei ruoli solo il proprietario
  p26Imposta(isModeratore, isProprietario);
  const [more, setMore] = useState(false);
  const [side, setSide] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastT = useRef(0);
  const toast = useCallback((t: string) => {
    setToastMsg(t);
    window.clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToastMsg(null), 1900);
  }, []);

  // contatori che servono anche quando la sezione non è aperta
  useEffect(() => {
    let alive = true;
    const load = () => {
      adminUnreadCount().then((n) => alive && p.onChatUnread(n)).catch(() => {});
    };
    load();
    listCustomizationRequests()
      .then((rows) => alive && p.onNewRequests(rows.filter((r) => r.status === 'new').length))
      .catch(() => {});
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(), 15000);
    return () => { alive = false; window.clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toDo = ordersList.filter((o) => o.status === 'In elaborazione').length;
  const noPhoto = useMemo(() => productsList.filter((x) => !hasProductImage(x)).length, [productsList]);

  const NAV_TUTTO: [string, NavItem[]][] = [
    ['Generale', [
      { id: 'overview', icon: 'dash', label: 'Panoramica', desc: 'Riepilogo di vendite, ordini e avvisi.' },
      { id: 'visite', icon: 'eye', label: 'Visite al sito', desc: 'Quante persone entrano nel sito e da dove arrivano.', big: 'route' },
    ]],
    ['Catalogo', [
      { id: 'products', icon: 'package', label: 'Prodotti', badge: fmtN(productsList.length), desc: 'Modifica prezzi, giacenze, schede tecniche e foto.', big: 'boxes', em: `${fmtN(productsList.length)} prodotti` },
      { id: 'categories', icon: 'folder', label: 'Categorie', badge: fmtN(categoriesList.length), desc: 'Crea, rinomina e ordina le categorie principali del catalogo.', big: 'catalog', em: `${fmtN(categoriesList.length)} categorie` },
      { id: 'subcategories', icon: 'tree', label: 'Sottocategorie', badge: fmtN(subcategoriesList.length), desc: 'Gestisci marche, tipologie e sottosezioni di ogni categoria.', em: `${fmtN(subcategoriesList.length)} sottocategorie` },
      { id: 'fornitore', icon: 'repeat', label: 'Mondo Sapone', desc: 'Prezzi +30%, prodotti tolti e nuovi dal fornitore: si aggiorna da solo ogni giorno.', big: 'boxes' },
    ]],
    ['Vendite e promozioni', [
      { id: 'orders', icon: 'orders', label: 'Ordini', badge: toDo ? String(toDo) : undefined, hot: true, desc: 'Controlla e aggiorna lo stato degli ordini.', big: 'invoice', em: toDo ? `${toDo} da evadere` : undefined },
      { id: 'flash', icon: 'timer', label: 'Offerte a tempo', desc: 'Programma prezzi in offerta con inizio e fine.', big: 'clock' },
      { id: 'flyer', icon: 'book', label: 'Volantino', desc: 'Carica il volantino sfogliabile della home.' },
    ]],
    ['Clienti', [
      { id: 'chat', icon: 'chat', label: 'Chat clienti', badge: p.chatUnread ? String(p.chatUnread) : undefined, hot: true, desc: 'Leggi e rispondi ai messaggi dei clienti.', big: 'chat', em: p.chatUnread ? `${p.chatUnread} da leggere` : undefined },
      { id: 'utenti', icon: 'user', label: 'Utenti registrati', desc: "Chi si è registrato nell'app e quando: portafoglio, bonus e sconti personali.", big: 'seal' },
      { id: 'clienti', icon: 'user', label: 'Portafoglio clienti', desc: 'Rubrica dei clienti: salvali dalla chat, da WhatsApp o dal telefono.', big: 'whats' },
    ]],
    ['Gestionale', [
      { id: 'magazzino', icon: 'grid', label: 'Magazzino', desc: 'Giacenze, carichi, scarichi e storico dei movimenti.', big: 'boxes' },
      { id: 'ddt', icon: 'truck', label: 'DDT', desc: 'Documenti di trasporto in PDF col tuo logo.', big: 'truck' },
      { id: 'fatture', icon: 'doc', label: 'Fatture elettroniche', desc: 'Fatture e note di credito: PDF col logo e file XML per lo SDI.', big: 'invoice' },
      { id: 'azienda', icon: 'home', label: 'Dati azienda', desc: 'Intestazione, partita IVA e IBAN usati nei documenti.' },
    ]],
    ['Personalizzazioni', [
      { id: 'requests', icon: 'palette', label: 'Richieste', badge: p.newRequests ? String(p.newRequests) : undefined, hot: true, desc: 'Richieste di packaging personalizzato inviate dai clienti.', big: 'palette', em: p.newRequests ? `${p.newRequests} nuove` : undefined },
      { id: 'packaging', icon: 'tag', label: 'Prezzi personalizzazione', desc: 'Listino e opzioni per il packaging personalizzato.' },
    ]],
    ['Immagini', [
      { id: 'images', icon: 'image', label: 'Immagini prodotti', desc: 'Importa, cerca e controlla le foto dei prodotti.', em: noPhoto ? `${fmtN(noPhoto)} senza foto` : undefined },
      { id: 'supplierphotos', icon: 'copy', label: 'Copia foto fornitore', badge: p.supplierPhotos ? fmtN(p.supplierPhotos) : undefined, desc: 'Salva nel tuo spazio le foto collegate al sito del fornitore.' },
      { id: 'removebg', icon: 'scissors', label: 'Rimuovi sfondo', desc: 'Scontorna le foto dei prodotti, una alla volta o in blocco.' },
    ]],
    ['Impostazioni', [
      { id: 'settings', icon: 'sliders', label: 'Parametri', desc: 'Dati aziendali, soglie commerciali e impostazioni generali.' },
      { id: 'skin', icon: 'palette', label: 'Skin stagionali', badge: systemSettings.skinAttiva ? 'attiva' : undefined, desc: 'Attiva o spegni le grafiche temporanee, come quella di Natale.' },
      { id: 'backup', icon: 'db', label: 'Backup e ripristino', badge: p.backupDue ? 'da fare' : undefined, hot: p.backupDue, desc: 'Salva una copia di sicurezza di dati e immagini.' },
      ...(isProprietario ? [{ id: 'ruoli' as AdmTab, icon: 'shield', label: 'Admin e moderatori', desc: 'Scegli chi è admin e chi è moderatore nel pannello.' }] : []),
    ]],
  ];
  const NAV: [string, NavItem[]][] = isModeratore
    ? NAV_TUTTO.map(([g, it]) => [g, it.filter((i) => MOD_TABS.includes(i.id))] as [string, NavItem[]]).filter(([, it]) => it.length > 0)
    : NAV_TUTTO;
  // il moderatore che finisce su una sezione non sua torna agli ordini
  useEffect(() => {
    if (isModeratore && !MOD_TABS.includes(p.activeTab)) p.onGo('orders');
    if (!isProprietario && p.activeTab === 'ruoli') p.onGo('overview');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModeratore, isProprietario, p.activeTab]);
  const all = NAV.flatMap(([g, it]) => it.map((i) => ({ ...i, group: g })));
  const cur = more ? null : all.find((i) => i.id === p.activeTab) || all[0];

  // pannello in stile XP: pagina blu, pagine delle categorie, pagine vere, con la storia per "Indietro"
  const [xv, setXv] = useState<XPVista>(() => (p.activeTab === 'overview' ? { k: 'home' } : { k: 'tab' }));
  const storia = useRef<{ v: XPVista; tab: AdmTab }[]>([]);
  const ricorda = () => { storia.current.push({ v: xv, tab: p.activeTab }); if (storia.current.length > 60) storia.current.shift(); };
  const vaiVista = (v: XPVista) => { vib(5); ricorda(); setXv(v); };
  const go: Go = (id) => {
    vib(6);
    setSide(false);
    setMenu(null);
    setAcct(false);
    if (id === 'more') {
      setMore(true);
      return;
    }
    setMore(false);
    if (!(xv.k === 'tab' && p.activeTab === id)) ricorda();
    setXv({ k: 'tab' });
    if (id === 'removebg') p.onRemoveBg(null);
    else p.onGo(id);
  };
  const indietro = () => {
    vib(5);
    const x = storia.current.pop();
    if (!x) { setXv(xv.k === 'home' ? xv : { k: 'home' }); return; }
    setXv(x.v);
    if (x.v.k === 'tab' && x.tab !== p.activeTab) { if (x.tab === 'removebg') p.onRemoveBg(null); else p.onGo(x.tab); }
  };

  // barra in alto (PC): voci dirette e gruppi con menu a tendina
  type TopItem = { key: string; label: string; id?: AdmTab; group?: string };
  const TOP: TopItem[] = ([
    { key: 'home', label: 'Panoramica', id: 'overview' },
    { key: 'cat', label: 'Catalogo', group: 'Catalogo' },
    { key: 'ven', label: 'Ordini e vendite', group: 'Vendite e promozioni' },
    { key: 'cli', label: 'Clienti', group: 'Clienti' },
    { key: 'ges', label: 'Gestionale', group: 'Gestionale' },
    { key: 'img', label: 'Immagini', group: 'Immagini' },
    { key: 'per', label: 'Personalizzazioni', group: 'Personalizzazioni' },
    { key: 'vis', label: 'Visite al sito', id: 'visite' },
    { key: 'imp', label: 'Impostazioni', group: 'Impostazioni' },
  ] as TopItem[]).filter((t) => !isModeratore || (t.id ? MOD_TABS.includes(t.id) : NAV.some(([n]) => n === t.group)));
  const groupItems = (g?: string) => (g ? (NAV.find(([n]) => n === g)?.[1] || []) : []);
  const [menu, setMenu] = useState<string | null>(null);
  const [acct, setAcct] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const acctRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu && !acct) return;
    const close = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (menu && navRef.current && !navRef.current.contains(t)) setMenu(null);
      if (acct && acctRef.current && !acctRef.current.contains(t)) setAcct(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); };
  }, [menu, acct]);
  // telefono: scorciatoie sotto la ricerca (la pagina aperta compare sempre)
  const CHIPS: { id: AdmTab; label: string }[] = [
    { id: 'overview' as AdmTab, label: 'Panoramica' },
    { id: 'orders' as AdmTab, label: 'Ordini' },
    { id: 'products' as AdmTab, label: 'Prodotti' },
    { id: 'chat' as AdmTab, label: 'Chat' },
    { id: 'visite' as AdmTab, label: 'Visite' },
  ].filter((c) => !isModeratore || MOD_TABS.includes(c.id));
  const chips = !more && cur && !CHIPS.some((c) => c.id === cur.id) ? [CHIPS[0], { id: cur.id, label: cur.label }, ...CHIPS.slice(1)] : CHIPS;
  const notif = toDo + p.chatUnread + p.newRequests;
  // telefono: la scorciatoia della pagina aperta resta sempre in vista
  const chipsRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = chipsRef.current;
    const b = box?.querySelector('button.a-on') as HTMLElement | null;
    if (box && b) box.scrollLeft = Math.max(0, b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2);
  }, [p.activeTab, more]);

  // Esc chiude il cassetto
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSide(false); setMenu(null); setAcct(false); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const viewRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (viewRef.current) viewRef.current.scrollTop = 0;
  }, [p.activeTab, more]);

  const [prodQ, setProdQ] = useState('');
  const searchAll = () => {
    go('products');
    window.setTimeout(() => (document.getElementById('a-pq') as HTMLInputElement | null)?.focus(), 250);
  };

  const [daDdt, setDaDdt] = useState<Ddt | null>(null);
  const userName = currentUser?.name || 'Amministratore';
  const view = more ? (
    <MoreView nav={NAV} go={go} />
  ) : p.activeTab === 'overview' ? (
    <DashView go={go} onNewProduct={p.onNewProduct} chatUnread={p.chatUnread} newRequests={p.newRequests} noPhoto={noPhoto} />
  ) : p.activeTab === 'products' ? (
    <ProdottiXP q={prodQ} setQ={setProdQ} onNew={p.onNewProduct} toast={toast}
      renderSheet={(x, close, onSaved) => (
        <ProductSheet p={x} onClose={close} onFull={() => { close(); p.onEditProductFull(x); }} onRemoveBg={() => { close(); p.onRemoveBg(x.id); }} onSaved={onSaved} />
      )} />
  ) : p.activeTab === 'orders' ? (
    <OrdersView go={go} onFull={p.onEditOrderFull} toast={toast} />
  ) : p.activeTab === 'chat' ? (
    <ChatView onUnread={p.onChatUnread} toast={toast} />
  ) : p.activeTab === 'clienti' ? (
    <ClientiView toast={toast} />
  ) : p.activeTab === 'utenti' ? (
    <UtentiView toast={toast} />
  ) : p.activeTab === 'visite' ? (
    <VisiteView toast={toast} />
  ) : p.activeTab === 'fornitore' ? (
    <FornitoreView toast={toast} />
  ) : p.activeTab === 'magazzino' ? (
    <MagazzinoView toast={toast} />
  ) : p.activeTab === 'ddt' ? (
    <DdtView toast={toast} onFattura={(d) => { setDaDdt(d); go('fatture'); }} />
  ) : p.activeTab === 'fatture' ? (
    <FattureView toast={toast} daDdt={daDdt} onDaDdtUsed={() => setDaDdt(null)} />
  ) : p.activeTab === 'azienda' ? (
    <AziendaView toast={toast} />
  ) : p.activeTab === 'ruoli' && isProprietario ? (
    <RuoliView toast={toast} />
  ) : cur ? (
    <SectionHead item={cur} />
  ) : null;
  const custom = more || ['overview', 'products', 'orders', 'chat', 'clienti', 'utenti', 'magazzino', 'ddt', 'fatture', 'azienda', 'visite', 'fornitore', 'ruoli'].includes(p.activeTab);

  const firstName = (currentUser?.name || '').trim().split(/\s+/)[0] || '';
  const crumb = more ? 'Pannello' : cur?.group === 'Generale' ? '' : cur?.group || '';
  const title = more ? 'Tutte le sezioni' : p.activeTab === 'overview' ? (firstName ? `Ciao ${firstName}, ecco com'è andata oggi` : "Ecco com'è andata oggi") : cur?.label;
  const searchBox = (cls: string) => (
    <form className={cls} role="search" onSubmit={(e) => { e.preventDefault(); searchAll(); }}>
      <span className="z-in">Cerca in <b>Prodotti</b></span>
      <input
        type="search"
        value={prodQ}
        onChange={(e) => { setProdQ(e.target.value); if (more || p.activeTab !== 'products') go('products'); }}
        placeholder="Nome prodotto, codice o marca…"
        aria-label="Cerca prodotti"
      />
      <button type="submit" aria-label="Cerca"><Ic n="search" s={19} /></button>
    </form>
  );

  /* ---- grafica 2026: barra, menu laterale a icone, home e elenchi come nella bozza approvata ---- */
  const [lista, setLista] = useState<string | null>(null);
  // campanella: elenco delle novità, ognuna porta alla sua pagina
  const [notifOpen, setNotifOpen] = useState(false);
  const notifItems = [
    { n: toDo, tab: 'orders' as AdmTab, one: 'ordine da gestire', many: 'ordini da gestire' },
    { n: p.chatUnread, tab: 'chat' as AdmTab, one: 'messaggio in chat da leggere', many: 'messaggi in chat da leggere' },
    { n: p.newRequests, tab: 'requests' as AdmTab, one: 'nuova richiesta di personalizzazione', many: 'nuove richieste di personalizzazione' },
  ].filter((x) => x.n > 0 && (!isModeratore || MOD_TABS.includes(x.tab)));
  useEffect(() => {
    if (!notifOpen) return;
    const close = (e: Event) => { if (!(e.target as HTMLElement)?.closest?.('.p26-notif, .p26-hb[aria-label="Notifiche"]')) setNotifOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setNotifOpen(false); };
    document.addEventListener('mousedown', close); document.addEventListener('touchstart', close); window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); window.removeEventListener('keydown', esc); };
  }, [notifOpen]);
  const tabGroup = p26GroupOf(p.activeTab as P26Tab);
  const railOn = lista || (p.activeTab === 'overview' ? 'home' : tabGroup?.id || 'home');
  const listGroup = lista ? P26_GROUPS.find((g) => g.id === lista) || null : null;
  const pick26 = (g: P26Group) => {
    vib(6);
    if (g.id === 'home') { setLista(null); go('overview'); return; }
    if (g.items.length === 1) { setLista(null); go(g.items[0].tab); return; }
    setLista(g.id);
    if (viewRef.current) viewRef.current.scrollTop = 0;
  };
  const open26 = (t: P26Tab) => { setLista(null); go(t); };
  const back26 = () => {
    if (tabGroup && tabGroup.items.length > 1) setLista(tabGroup.id);
    else { setLista(null); go('overview'); }
  };
  // X dell'editor immagini (a tutto schermo): torna indietro come la freccia
  const back26Ref = useRef(back26);
  back26Ref.current = back26;
  useEffect(() => {
    const esci = () => back26Ref.current();
    window.addEventListener('aurora-esci-editor', esci);
    return () => window.removeEventListener('aurora-esci-editor', esci);
  }, []);
  const isHome26 = !lista && p.activeTab === 'overview';
  const item26 = p26ItemOf(p.activeTab as P26Tab);
  const crumb26 = isHome26 || listGroup ? 'Pannello di gestione' : tabGroup && tabGroup.items.length > 1 ? tabGroup.label : 'Pannello di gestione';
  const title26 = isHome26 ? 'Panoramica' : listGroup ? listGroup.label : item26?.l || cur?.label || '';
  const full26 = !lista && p.activeTab === 'chat';
  const content26 = isHome26 ? (
    <P26Home go={(t) => go(t)} onNewProduct={p.onNewProduct} chatUnread={p.chatUnread} newRequests={p.newRequests} noPhoto={noPhoto} />
  ) : listGroup ? (
    <P26List
      group={listGroup}
      onOpen={open26}
      extra={listGroup.id === 'imp' ? [{ l: 'Esci dall’account', s: `Chiudi la sessione di ${userName}`, img: 'parametri', onClick: () => { logout(); p.onClose(); } }] : undefined}
    />
  ) : custom ? (
    <div className="a-vin p26-view" key={p.activeTab}>{view}</div>
  ) : null;

  // X dell'editor immagini e Esc: tornano indietro
  const indietroRef = useRef(indietro);
  indietroRef.current = indietro;
  useEffect(() => {
    const esci = () => indietroRef.current();
    window.addEventListener('aurora-esci-editor', esci);
    return () => window.removeEventListener('aurora-esci-editor', esci);
  }, []);
  const navXP = NAV.map(([g, it]) => [g, it.map((i) => ({ id: i.id, label: i.label, desc: i.desc, badge: i.badge, hot: i.hot }))] as [string, { id: string; label: string; desc: string; badge?: string; hot?: boolean }[]]);
  const viewXP = p.activeTab === 'overview'
    ? <PanoramicaXP go={(t) => go(t as AdmTab)} onNewProduct={p.onNewProduct} chatUnread={p.chatUnread} newRequests={p.newRequests} noPhoto={noPhoto} backupDue={p.backupDue} supplierPhotos={p.supplierPhotos} />
    : p.activeTab === 'visite' ? <VisiteXP toast={toast} key="visite" />
    : XP_NUOVE.has(p.activeTab) ? <div className="x-xv p26-view" key={p.activeTab}>{
      p.activeTab === 'orders' ? <OrdiniXP go={(t) => go(t as AdmTab)} onFull={p.onEditOrderFull} toast={toast} />
      : p.activeTab === 'chat' ? <ChatXP onUnread={p.onChatUnread} toast={toast} onEsci={() => vaiVista({ k: 'home' })} />
      : p.activeTab === 'categories' ? <CategorieXP toast={toast} />
      : p.activeTab === 'subcategories' ? <SottocategorieXP toast={toast} />
      : p.activeTab === 'flash' ? <OfferteXP toast={toast} />
      : p.activeTab === 'flyer' ? <VolantinoXP toast={toast} />
      : p.activeTab === 'images' ? <ImmaginiXP toast={toast} go={(t) => go(t as AdmTab)} />
      : p.activeTab === 'supplierphotos' ? <CopiaFotoXP toast={toast} />
      : p.activeTab === 'requests' ? <RichiesteXP toast={toast} />
      : p.activeTab === 'packaging' ? <PackagingXP toast={toast} />
      : p.activeTab === 'settings' ? <ParametriXP toast={toast} />
      : p.activeTab === 'skin' ? <SkinXP toast={toast} />
      : <BackupXP toast={toast} />
    }</div>
    : custom ? <div className="x-xv p26-view" key={p.activeTab}>{view}</div> : null;

  return (
    <div className="na p26 na-xp">
      <ShellXP
        nav={navXP}
        tab={p.activeTab}
        vista={xv}
        onVista={vaiVista}
        onTab={(id) => go(id as AdmTab)}
        onBack={indietro}
        onNewProduct={p.onNewProduct}
        onSearch={(q) => { setProdQ(q); go('products'); }}
        onSite={p.onClose}
        onLogout={() => { logout(); p.onClose(); }}
        notif={notifItems.map((x) => ({ n: x.n, tab: x.tab, testo: x.n === 1 ? x.one : x.many }))}
        userName={userName}
        ruolo={isProprietario ? 'Proprietario' : isModeratore ? 'Moderatore' : 'Amministratore'}
        full={p.activeTab === 'chat'}
        scrollRef={viewRef}
        legacy={p.children}
        legacyOn={!custom && p.activeTab !== 'overview' && !XP_NUOVE.has(p.activeTab)}
      >
        {viewXP}
      </ShellXP>
      <div className={`a-toast${toastMsg ? ' a-on' : ''}`}><i><Ic n="check" s={15} /></i><span>{toastMsg}</span></div>
      {p.modals}
    </div>
  );
};

/* ---------------- intestazione delle altre sezioni ---------------- */
const SectionHead: React.FC<{ item: NavItem }> = ({ item }) => (
  <div className="a-card a-shead">
    {item.big ? (
      <Bi n={item.big} s={46} />
    ) : (
      <span className="a-shic"><Ic n={item.icon} s={28} /></span>
    )}
    <span><b>{item.label}</b><small>{item.desc}</small></span>
  </div>
);

/* ---------------- Altro ---------------- */
const MoreView: React.FC<{ nav: [string, NavItem[]][]; go: Go }> = ({ nav, go }) => (
  <>
    {nav.map(([g, items]) => (
      <React.Fragment key={g}>
        <h2 className="a-moreh">{g}</h2>
        <div className="a-tiles">
          {items.map((it) => (
            <button key={it.id} type="button" className="a-card a-tile" onClick={() => go(it.id)}>
              {it.big ? <Bi n={it.big} s={34} /> : <Ic n={it.icon} s={26} />}
              <b>{it.label}</b>
              <small>{it.desc}</small>
              {it.em ? <em>{it.em}</em> : null}
            </button>
          ))}
        </div>
      </React.Fragment>
    ))}
    <div style={{ height: 10 }} />
  </>
);

/* ---------------- Panoramica ---------------- */
const Spark: React.FC<{ v: number[] }> = ({ v }) => {
  const m = Math.max(1, ...v);
  const d = v.map((x, i) => `${i ? 'L' : 'M'}${((i * 100) / Math.max(1, v.length - 1)).toFixed(1)} ${(38 - (x / m) * 30).toFixed(1)}`).join(' ');
  return (
    <svg className="a-spark" viewBox="0 0 100 40" preserveAspectRatio="none">
      <path d={d} fill="none" stroke="#4cb8ef" strokeWidth="2" strokeOpacity=".55" />
    </svg>
  );
};

const Chart: React.FC<{ v: number[] }> = ({ v }) => {
  const W = 600, H = 190, pad = 24;
  const top = Math.max(300, Math.ceil(Math.max(...v, 1) / 300) * 300);
  const step = (W - pad * 2) / Math.max(1, v.length - 1);
  const pts = v.map((x, i) => [pad + i * step, H - pad - (x / top) * (H - pad * 2)]);
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const grid = [0, top / 3, (top * 2) / 3, top];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-label="Vendite degli ultimi 14 giorni">
      <defs>
        <linearGradient id="a-ga" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4cb8ef" stopOpacity=".35" />
          <stop offset="1" stopColor="#4cb8ef" stopOpacity="0" />
        </linearGradient>
      </defs>
      {grid.map((g) => {
        const y = H - pad - (g / top) * (H - pad * 2);
        return (
          <React.Fragment key={g}>
            <line x1={pad} x2={W - pad} y1={y} y2={y} stroke="#d3dfea" />
            <text x="0" y={y + 4} fill="#565959" fontSize="10" fontFamily="Sora">{Math.round(g)}</text>
          </React.Fragment>
        );
      })}
      <path d={`${d} L${last[0]} ${H - pad} L${pad} ${H - pad}Z`} fill="url(#a-ga)" />
      <path d={d} fill="none" stroke="#4cb8ef" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="5" fill="#fff" stroke="#4cb8ef" strokeWidth="3" />
    </svg>
  );
};

const OrderRow: React.FC<{ o: Order; on?: boolean; onClick: () => void }> = ({ o, on, onClick }) => (
  <button type="button" className="a-row" style={on ? { background: 'rgba(76,184,239,.1)' } : undefined} onClick={onClick}>
    <span className="a-oav">{initials(clientOf(o))}</span>
    <span className="a-tx">
      <b>{clientOf(o)}</b>
      <small>{[o.id, zoneOf(o), o.date].filter(Boolean).join(' · ')}</small>
    </span>
    <span className="a-rt">
      <span className="a-amt">{eur(o.total || 0)}</span>
      <Pill s={o.status} />
    </span>
  </button>
);

const DashView: React.FC<{ go: Go; onNewProduct: () => void; chatUnread: number; newRequests: number; noPhoto: number }> = ({
  go, onNewProduct, chatUnread, newRequests, noPhoto,
}) => {
  const { ordersList, productsList } = useAdmin();
  const d = useMemo(() => {
    const today = dayStart(new Date());
    const days = Array.from({ length: 14 }, () => ({ total: 0, count: 0 }));
    let prevWeek = 0;
    for (const o of ordersList) {
      if (o.status === 'Annullato') continue;
      const dt = parseDate(o.date);
      if (!dt) continue;
      const ago = Math.round((today - dayStart(dt)) / 86400000);
      if (ago >= 0 && ago < 14) {
        days[13 - ago].total += o.total || 0;
        days[13 - ago].count++;
      }
      if (ago >= 7 && ago < 14) prevWeek += o.total || 0;
    }
    const week = days.slice(7);
    const weekTotal = week.reduce((s, x) => s + x.total, 0);
    const weekCount = week.reduce((s, x) => s + x.count, 0);
    const pct = prevWeek > 0 ? Math.round(((weekTotal - prevWeek) / prevWeek) * 100) : null;
    const toDo = ordersList.filter((o) => o.status === 'In elaborazione').length;
    const out = productsList.filter((p) => p.stock <= 0);
    const low = productsList.filter(isLow);
    const offers = productsList.filter((p) => p.isOffer || p.flashOffer?.active).length;
    const recent = [...ordersList].sort((a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0)).slice(0, 4);
    return { days, week, weekTotal, weekCount, pct, toDo, out, low, offers, recent };
  }, [ordersList, productsList]);
  const vis = useVisiteSettimana();
  const names = (l: Product[]) => l.slice(0, 3).map((p) => p.name.split(/\s+/).slice(0, 2).join(' ')).join(', ');

  return (
    <>
      <style>{`.na .a-kpis.a-kpis5{grid-template-columns:repeat(5,1fr)}@media (max-width:1100px){.na .a-kpis.a-kpis5{grid-template-columns:repeat(3,1fr)}}@media (max-width:860px){.na .a-kpis.a-kpis5{grid-template-columns:1fr 1fr}.na .a-kpis.a-kpis5>.a-kvis{grid-column:1/-1}}.na .a-kvis{cursor:pointer;text-align:left}`}</style>
      <div className="a-kpis a-kpis5">
        <div className="a-card a-kpi">
          <Bi n="invoice" s={30} />
          {d.pct !== null && <span className={`a-d ${d.pct >= 0 ? 'a-up' : 'a-at'}`}>{d.pct >= 0 ? '+' : ''}{d.pct}%</span>}
          <p className="a-v">{eur(d.weekTotal)}</p>
          <p>Incassato questa settimana</p>
          <Spark v={d.week.map((x) => x.total)} />
        </div>
        <div className="a-card a-kpi">
          <Bi n="boxes" s={30} />
          {d.toDo > 0 && <span className="a-d a-at">{d.toDo} da evadere</span>}
          <p className="a-v">{d.weekCount}</p>
          <p>Ordini questa settimana</p>
          <Spark v={d.week.map((x) => x.count)} />
        </div>
        <div className="a-card a-kpi">
          <Bi n="chat" s={30} />
          <p className="a-v">{chatUnread}</p>
          <p>Messaggi in chat da leggere</p>
        </div>
        <div className="a-card a-kpi">
          <Bi n="palette" s={30} />
          <p className="a-v">{newRequests}</p>
          <p>Richieste di packaging nuove</p>
        </div>
        <div className="a-card a-kpi a-kvis" role="button" tabIndex={0} onClick={() => go('visite')} onKeyDown={(e) => e.key === 'Enter' && go('visite')} title="Apri Visite al sito">
          <Bi n="route" s={30} />
          {vis && vis.pct !== null && <span className={`a-d ${vis.pct >= 0 ? 'a-up' : 'a-at'}`}>{vis.pct >= 0 ? '+' : ''}{vis.pct}%</span>}
          <p className="a-v">{vis ? vis.oggi.toLocaleString('it-IT') : '—'}</p>
          <p>Visite al sito oggi</p>
          {vis && <Spark v={vis.giorni} />}
        </div>
      </div>
      <div className="a-dgrid">
        <div className="a-card">
          <div className="a-ch"><h2>Vendite, ultimi 14 giorni</h2></div>
          <div className="a-chart"><Chart v={d.days.map((x) => x.total)} /></div>
        </div>
        <div className="a-card">
          <div className="a-ch"><h2>Azioni rapide</h2></div>
          <div className="a-qa">
            <button type="button" onClick={onNewProduct}><Ic n="plus" s={20} />Nuovo prodotto</button>
            <button type="button" onClick={() => go('flash')}><Ic n="timer" s={20} />Offerta a tempo</button>
            <button type="button" onClick={() => go('flyer')}><Ic n="book" s={20} />Carica volantino</button>
            <button type="button" onClick={() => go('removebg')}><Ic n="scissors" s={20} />Scontorna foto</button>
            <button type="button" onClick={() => go('images')}><Ic n="image" s={20} />Foto mancanti</button>
            <button type="button" onClick={() => go('backup')}><Ic n="db" s={20} />Backup ora</button>
          </div>
        </div>
      </div>
      <div className="a-dgrid">
        <div className="a-card">
          <div className="a-ch"><h2>Ultimi ordini</h2><button type="button" className="a-l" onClick={() => go('orders')}>Tutti <Ic n="chev" s={14} /></button></div>
          {d.recent.length ? d.recent.map((o) => <OrderRow key={o.id} o={o} onClick={() => go('orders')} />) : <div className="a-empty">Nessun ordine per ora.</div>}
        </div>
        <div className="a-card">
          <div className="a-ch"><h2>Da controllare</h2></div>
          <button type="button" className="a-row" onClick={() => go('products')}>
            <Ic n="package" s={20} />
            <span className="a-tx"><b>{d.out.length === 1 ? '1 prodotto esaurito' : `${fmtN(d.out.length)} prodotti esauriti`}</b><small>{d.out.length ? names(d.out) : 'Nessuno'}</small></span>
            <Ic n="chev" s={16} />
          </button>
          <button type="button" className="a-row" onClick={() => go('products')}>
            <Ic n="trend" s={20} />
            <span className="a-tx"><b>{fmtN(d.low.length)} prodotti con poche scorte</b><small>{d.low.length ? names(d.low) : 'Nessuno'}</small></span>
            <Ic n="chev" s={16} />
          </button>
          <button type="button" className="a-row" onClick={() => go('images')}>
            <Ic n="image" s={20} />
            <span className="a-tx"><b>{fmtN(noPhoto)} prodotti senza foto</b><small>Usa "Immagini prodotti" per trovarle</small></span>
            <Ic n="chev" s={16} />
          </button>
          <button type="button" className="a-row" onClick={() => go('flash')}>
            <Ic n="timer" s={20} />
            <span className="a-tx"><b>{fmtN(d.offers)} prodotti in offerta</b><small>Offerte del mese e offerte a tempo</small></span>
            <Ic n="chev" s={16} />
          </button>
        </div>
      </div>
    </>
  );
};

/* ---------------- Prodotti ---------------- */
const Seg: React.FC<{ items: string[]; value: string; onPick: (v: string) => void }> = ({ items, value, onPick }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 4, width: 0 });
  useLayoutEffect(() => {
    const place = () => {
      const b = ref.current?.querySelector('button.a-on') as HTMLElement | null;
      if (b) setPos({ left: b.offsetLeft, width: b.offsetWidth });
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [value]);
  return (
    <div className="a-seg" ref={ref}>
      <span className="a-sp" style={pos} />
      {items.map((i) => (
        <button key={i} type="button" className={i === value ? 'a-on' : ''} onClick={() => { onPick(i); vib(5); }}>{i}</button>
      ))}
    </div>
  );
};

const PAGE = 80;

const ProductsView: React.FC<{
  q: string;
  setQ: (s: string) => void;
  onNew: () => void;
  onFull: (p: Product) => void;
  onRemoveBg: (id: string) => void;
  toast: (t: string) => void;
}> = ({ q, setQ, onNew, onFull, onRemoveBg, toast }) => {
  const { productsList, updateProduct, isModeratore: moderatore } = useAdmin();
  const [f, setF] = useState('Tutti');
  const [n, setN] = useState(PAGE);
  const [edit, setEdit] = useState<Product | null>(null);
  useEffect(() => setN(PAGE), [q, f]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = s
      ? productsList.filter((p) =>
          [p.name, p.code, p.category, p.subCategoryName, p.subSubCategoryName].some((x) => (x || '').toLowerCase().includes(s))
        )
      : productsList;
    if (f === 'In offerta') l = l.filter((p) => p.isOffer);
    if (f === 'Poche scorte') l = l.filter((p) => p.stock <= 0 || isLow(p));
    if (f === 'Senza foto') l = l.filter((p) => !hasProductImage(p));
    return l;
  }, [productsList, q, f]);

  const toggleOffer = (p: Product) => {
    const on = !p.isOffer;
    updateProduct({ ...p, isOffer: on });
    vib(8);
    toast(on ? 'Messo in offerta del mese' : 'Tolto dalle offerte');
  };

  return (
    <>
      <div className="a-tool">
        <label className="a-fin">
          <Ic n="search" s={18} />
          <input id="a-pq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome, codice o marca" />
        </label>
        <Seg items={['Tutti', 'In offerta', 'Poche scorte', 'Senza foto']} value={f} onPick={setF} />
        {!moderatore && <button type="button" className="a-btn a-prim a-sm" onClick={onNew}><Ic n="plus" s={15} /> Nuovo</button>}
      </div>
      <div className="a-card a-ptable">
        <div className="a-pr a-hd"><span /><span>Prodotto</span><span>Categoria</span><span>Prezzo</span><span>Giacenza</span><span>In offerta</span></div>
        {list.slice(0, n).map((p) => (
          <div key={p.id} role="button" tabIndex={0} className="a-pr" onClick={() => setEdit(p)} onKeyDown={(e) => e.key === 'Enter' && setEdit(p)}>
            <span className="a-th">{hasProductImage(p) ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ic n="image" s={20} />}</span>
            <span className="a-nm"><b>{p.name}</b><small>{eur(p.price)}/{p.unit || 'pz'}{p.isOffer ? ' · in offerta' : ''}</small></span>
            <span className="a-c">{p.category}</span>
            <span className="a-pz">{eur(p.price)}{p.originalPrice && p.originalPrice > p.price ? <s>{eur(p.originalPrice)}</s> : null}</span>
            <span className={`a-stk${p.stock <= 0 ? ' a-out' : isLow(p) ? ' a-low' : ''}`}>{p.stock <= 0 ? 'Esaurito' : `${fmtN(p.stock)} ${p.unit || 'pz'}`}</span>
            <span className="a-tgw">
              <span className="a-tgl">In offerta del mese</span>
              <span
                className={`a-tg${p.isOffer ? ' a-on' : ''}`}
                role="switch"
                aria-checked={!!p.isOffer}
                onClick={(e) => { e.stopPropagation(); toggleOffer(p); }}
              />
            </span>
          </div>
        ))}
        {list.length === 0 && <div className="a-empty">Nessun prodotto trovato.</div>}
        {list.length > n && (
          <button type="button" className="a-row a-moreb" onClick={() => setN((x) => x + PAGE)}>
            <span className="a-tx"><b>Mostra altri prodotti</b><small>{fmtN(n)} di {fmtN(list.length)}</small></span>
            <Ic n="chev" s={16} />
          </button>
        )}
      </div>
      {edit && (
        <ProductSheet
          p={edit}
          onClose={() => setEdit(null)}
          onFull={() => { const x = edit; setEdit(null); onFull(x); }}
          onRemoveBg={() => { const x = edit; setEdit(null); onRemoveBg(x.id); }}
          onSaved={(t) => { setEdit(null); toast(t); }}
        />
      )}
    </>
  );
};

const num = (s: string) => {
  const v = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  return isNaN(v) ? NaN : v;
};
const money = (v?: number) => (v || v === 0 ? v.toFixed(2).replace('.', ',') : '');

const ProductSheet: React.FC<{
  p: Product;
  onClose: () => void;
  onFull: () => void;
  onRemoveBg: () => void;
  onSaved: (t: string) => void;
}> = ({ p, onClose, onFull, onRemoveBg, onSaved }) => {
  const { updateProduct, categoriesList, isModeratore } = useAdmin();
  const [name, setName] = useState(p.name);
  const [price, setPrice] = useState(money(p.price));
  const [old, setOld] = useState(p.originalPrice ? money(p.originalPrice) : '');
  const [stock, setStock] = useState(String(p.stock ?? 0));
  const [unit, setUnit] = useState(p.unit || 'pz');
  const [catId, setCatId] = useState(p.categoryId);
  const [offer, setOffer] = useState(!!p.isOffer);
  const [err, setErr] = useState<string | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(true));
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => { cancelAnimationFrame(t); window.removeEventListener('keydown', k); };
  }, [onClose]);

  const save = () => {
    const pr = num(price);
    if (!name.trim()) return setErr('Scrivi il nome');
    if (isNaN(pr)) return setErr('Scrivi il prezzo');
    const o = num(old);
    const cat = categoriesList.find((c) => c.id === catId);
    updateProduct({
      ...p,
      name: name.trim(),
      // il moderatore non cambia i prezzi né le offerte
      price: isModeratore ? p.price : pr,
      originalPrice: isModeratore ? p.originalPrice : isNaN(o) || !old.trim() ? undefined : o,
      stock: parseInt(stock, 10) || 0,
      unit: unit.trim() || 'pz',
      categoryId: cat ? cat.id : p.categoryId,
      category: cat ? cat.name : p.category,
      isOffer: isModeratore ? p.isOffer : offer,
    });
    vib(8);
    onSaved('Modifiche salvate');
  };

  return (
    <>
      <div className={`a-scrim${on ? ' a-on' : ''}`} onClick={onClose} />
      <section className={`a-sheet${on ? ' a-on' : ''}`} aria-label="Modifica prodotto">
        <div className="a-sh">
          <h3>Modifica prodotto</h3>
          <button type="button" className="a-ib" aria-label="Chiudi" onClick={onClose}><Ic n="x" s={18} /></button>
        </div>
        <div className="a-sb">
          <div className="a-ph">
            {hasProductImage(p) ? <img src={p.image} alt="" referrerPolicy="no-referrer" /> : <span className="a-phn"><Ic n="image" s={34} />Nessuna foto</span>}
            <div className="a-ibs">
              <button type="button" onClick={onFull}><Ic n="image" s={14} /> Cambia foto</button>
              <button type="button" onClick={onRemoveBg}><Ic n="scissors" s={14} /> Scontorna</button>
            </div>
          </div>
          <label className="a-fld"><span>Nome prodotto</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <div className="a-two">
            <label className="a-fld"><span>Prezzo (€, IVA esclusa){isModeratore ? ' · solo admin' : ''}</span><input inputMode="decimal" value={price} readOnly={isModeratore} disabled={isModeratore} onChange={(e) => setPrice(e.target.value)} /></label>
            <label className="a-fld"><span>Prezzo prima dell'offerta</span><input inputMode="decimal" placeholder="Facoltativo" value={old} readOnly={isModeratore} disabled={isModeratore} onChange={(e) => setOld(e.target.value)} /></label>
          </div>
          <div className="a-two">
            <label className="a-fld"><span>Giacenza</span><input inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} /></label>
            <label className="a-fld"><span>Unità di vendita</span><input value={unit} onChange={(e) => setUnit(e.target.value)} /></label>
          </div>
          <label className="a-fld">
            <span>Categoria</span>
            <select value={catId} onChange={(e) => setCatId(e.target.value)}>
              {categoriesList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <div className="a-optrow">
            <span>In offerta del mese<small>Compare nella sezione Offerte</small></span>
            <button type="button" className={`a-tg${offer ? ' a-on' : ''}`} role="switch" aria-checked={offer} aria-label="In offerta" disabled={isModeratore} onClick={() => { if (isModeratore) return; setOffer((x) => !x); vib(8); }} />
          </div>
          <button type="button" className="a-full" onClick={onFull}>Apri la scheda completa (codice, descrizione, marca, foto…) <Ic n="chev" s={14} /></button>
        </div>
        <div className="a-sf">
          <button type="button" className="a-btn a-gh" onClick={onClose}>Annulla</button>
          <button type="button" className="a-btn a-prim" onClick={save}>{err || 'Salva modifiche'}</button>
        </div>
      </section>
    </>
  );
};

/* ---------------- Ordini ---------------- */
const OrdersView: React.FC<{ go: Go; onFull: (o: Order) => void; toast: (t: string) => void }> = ({ go, onFull, toast }) => {
  const { ordersList, updateOrder, productsList } = useAdmin();
  const [f, setF] = useState('Tutti');
  const [q, setQ] = useState('');
  const sorted = useMemo(
    () => [...ordersList].sort((a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0)),
    [ordersList]
  );
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = s ? sorted.filter((o) => o.id.toLowerCase().includes(s) || clientOf(o).toLowerCase().includes(s)) : sorted;
    if (f === 'Da evadere') l = l.filter((o) => o.status === 'In elaborazione');
    if (f === 'Spediti') l = l.filter((o) => o.status === 'Spedito');
    if (f === 'Consegnati') l = l.filter((o) => o.status === 'Consegnato');
    return l;
  }, [sorted, q, f]);
  const [sel, setSel] = useState<string | null>(sorted[0]?.id || null);
  const o = ordersList.find((x) => x.id === sel) || list[0] || null;
  const detRef = useRef<HTMLDivElement>(null);
  const [track, setTrack] = useState('');
  useEffect(() => {
    setTrack(o ? [o.courier, o.trackingNumber].filter((x) => x && x !== 'RITIRO-SEDE').join(' · ') : '');
  }, [o?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (id: string) => {
    setSel(id);
    vib(6);
    if (window.innerWidth <= 860) window.setTimeout(() => detRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };
  const setStatus = (s: Order['status']) => {
    if (!o || o.status === s) return;
    updateOrder({ ...o, status: s });
    toast('Stato aggiornato: ' + s);
    vib(8);
  };
  const saveTrack = () => {
    if (!o) return;
    const [courier, ...rest] = track.split('·').map((x) => x.trim());
    const tn = rest.join(' ').trim();
    if ((courier || '') === (o.courier || '') && (tn || '') === (o.trackingNumber || '')) return;
    updateOrder({ ...o, courier: courier || o.courier, trackingNumber: tn || o.trackingNumber });
    toast('Tracciamento salvato');
  };
  const stepIdx = o ? STATUS.indexOf(o.status) : -1;

  return (
    <>
      <PushOrdiniCard toast={toast} />
      <div className="a-tool">
        <label className="a-fin">
          <Ic n="search" s={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per cliente o numero ordine" />
        </label>
        <Seg items={['Tutti', 'Da evadere', 'Spediti', 'Consegnati']} value={f} onPick={setF} />
      </div>
      <div className="a-split">
        <div className="a-card a-olist">
          <div className="a-ch"><h2>{list.length} ordini</h2></div>
          {list.map((x) => <OrderRow key={x.id} o={x} on={o?.id === x.id} onClick={() => pick(x.id)} />)}
          {list.length === 0 && <div className="a-empty">Nessun ordine.</div>}
        </div>
        <div className="a-card" ref={detRef}>
          {o ? (
            <>
              <div className="a-ch"><h2>Ordine {o.id}</h2><Pill s={o.status} /></div>
              <div className="a-row" style={{ borderTop: 0 }}>
                <span className="a-oav">{initials(clientOf(o))}</span>
                <span className="a-tx"><b>{clientOf(o)}</b><small>{[zoneOf(o), o.date].filter(Boolean).join(' · ')}</small></span>
                <button type="button" className="a-btn a-gh a-sm" onClick={() => go('chat')}><Ic n="chat" s={15} /> Scrivi</button>
              </div>
              <div className="a-ch" style={{ paddingTop: 6 }}><h2 style={{ fontSize: 14, color: 'var(--mu)' }}>Stato</h2></div>
              <div className="a-steps">
                {STATUS.map((s, i) => (
                  <button key={s} type="button" className={`${i <= stepIdx ? 'a-done' : ''}${i === stepIdx ? ' a-cur' : ''}`} onClick={() => setStatus(s)}>
                    <i>{i <= stepIdx ? <Ic n="check" s={13} /> : null}</i>
                    {s}
                  </button>
                ))}
              </div>
              {stepIdx >= 1 && (
                <label className="a-fld">
                  <span>Corriere e codice di tracciamento</span>
                  <input value={track} onChange={(e) => setTrack(e.target.value)} onBlur={saveTrack} placeholder="es. BRT · 0582 3391 2207" />
                </label>
              )}
              <div className="a-oitems">
                {o.items.map((it, i) => {
                  const pr = it.productId ? productsList.find((x) => x.id === it.productId) : undefined;
                  return (
                    <div className="a-row" key={i}>
                      {pr && hasProductImage(pr) ? <img src={pr.image} alt="" referrerPolicy="no-referrer" /> : <span className="a-noimg"><Ic n="package" s={18} /></span>}
                      <span className="a-tx"><b>{it.productName}</b><small>{it.qty} × {eur(it.price)}{pr?.unit ? `/${pr.unit}` : ''}</small></span>
                      <span className="a-amt">{eur(it.qty * it.price)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="a-row" style={{ justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--mu)', fontSize: 13 }}>Totale IVA esclusa</span>
                <span className="a-amt" style={{ fontSize: 18 }}>{eur(o.subtotal ?? o.total)}</span>
              </div>
              <button type="button" className="a-full" onClick={() => onFull(o)}>Apri l'ordine completo (dati cliente, PDF, annulla…) <Ic n="chev" s={14} /></button>
            </>
          ) : (
            <div className="a-empty">Seleziona un ordine.</div>
          )}
        </div>
      </div>
    </>
  );
};

/* ---------------- Chat ---------------- */
const TPL = ['Sì, disponibile', 'Consegniamo domani', 'Le mando il preventivo'];

const ChatView: React.FC<{ onUnread: (n: number) => void; toast: (t: string) => void }> = ({ onUnread, toast }) => {
  const [list, setList] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  // esito dell'avviso al cliente dopo la tua risposta (per chat)
  const [avviso, setAvviso] = useState<Record<string, { stato: 'invio' | 'ok' | 'no'; testo: string }>>({});
  const boxRef = useRef<HTMLDivElement>(null);

  const loadList = useCallback(async () => {
    try {
      const rows = await adminListChats();
      setList(rows);
      setErr(null);
      setOpenId((cur) => cur || (window.innerWidth > 860 ? rows[0]?.id || null : null));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onUnread]);
  useEffect(() => {
    onUnread(list.reduce((s, r) => s + (r.unread_admin || 0), 0));
  }, [list, onUnread]);
  useEffect(() => {
    loadList();
    const t = window.setInterval(() => document.visibilityState === 'visible' && loadList(), 6000);
    return () => window.clearInterval(t);
  }, [loadList]);

  const lastAt = useRef<string | null>(null);
  lastAt.current = msgs.length ? msgs[msgs.length - 1].created_at : null;
  useEffect(() => {
    if (!openId) return;
    let alive = true;
    setMsgs([]);
    const load = async (full: boolean) => {
      try {
        const add = await adminFetchChat(openId, full ? null : lastAt.current);
        if (!alive) return;
        setMsgs((prev) => (full ? add : mergeMessages(prev, add)));
        setList((prev) => prev.map((c) => (c.id === openId ? { ...c, unread_admin: 0 } : c)));
      } catch { /* riprova al prossimo giro */ }
    };
    load(true);
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(false), 4000);
    return () => { alive = false; window.clearInterval(t); };
  }, [openId]);
  useLayoutEffect(() => {
    const b = boxRef.current;
    if (b) b.scrollTop = b.scrollHeight;
  }, [msgs.length]);

  const open = list.find((c) => c.id === openId) || null;
  const send = async (t: string) => {
    const body = t.trim();
    if (!body || !openId) return;
    try {
      const m = await adminSendChat(openId, body);
      setMsgs((prev) => mergeMessages(prev, [m]));
      setList((prev) => prev.map((c) => (c.id === openId ? { ...c, last_message: body, last_message_at: m.created_at } : c)));
      setText('');
      vib(8);
      // avvisa il cliente: notifica sul suo telefono/computer e, se l'ha lasciata, email
      const id = openId;
      setAvviso((a) => ({ ...a, [id]: { stato: 'invio', testo: 'Avviso il cliente…' } }));
      notifyChatReply(id).then((r) => {
        const parti: string[] = [];
        if (r && r.sent > 0) parti.push(r.sent === 1 ? 'notifica sul suo telefono' : `notifica su ${r.sent} dispositivi`);
        if (r && r.emailed) parti.push('email');
        setAvviso((a) => ({
          ...a,
          [id]: parti.length
            ? { stato: 'ok', testo: `Cliente avvisato: ${parti.join(' + ')}.` }
            : {
                stato: 'no',
                testo: r && r.hasEmail
                  ? "Email già inviata pochi minuti fa e nessuna notifica attiva: se serve, avvisalo su WhatsApp."
                  : 'Il cliente non ha attivato gli avvisi: vedrà la risposta quando riapre il sito. Puoi avvisarlo su WhatsApp.',
              },
        }));
      });
    } catch (e) {
      toast((e as Error).message || 'Messaggio non inviato');
    }
  };
  // WhatsApp con il messaggio già pronto (lo invii tu con un tocco, gratis)
  const waLink = (c: ChatConversation) => {
    let n = soloCifre(c.phone);
    if (n.startsWith('00')) n = n.slice(2);
    if (n.length === 10 && n.startsWith('3')) n = '39' + n;
    const ultima = [...msgs].reverse().find((m) => m.sender === 'admin')?.body || '';
    const sito = typeof window !== 'undefined' ? window.location.origin : '';
    const testo = ultima
      ? `Ciao ${c.name}, ti abbiamo risposto nella chat di Aurora:\n"${ultima.length > 300 ? ultima.slice(0, 299) + '…' : ultima}"\n\nPer continuare apri: ${sito}/chat`
      : `Ciao ${c.name}, ti abbiamo risposto nella chat di Aurora. Per leggere apri: ${sito}/chat`;
    return `https://wa.me/${n}?text=${encodeURIComponent(testo)}`;
  };
  const salvaRubrica = async () => {
    if (!open) return;
    try {
      await gLoad('cliente');
      const rows = clientiCaricati();
      const tel = soloCifre(open.phone).slice(-9);
      if (rows.some((c) => soloCifre(c.telefono).slice(-9) === tel)) return toast('Già nel portafoglio clienti');
      await gSave('cliente', { ...CLIENTE_VUOTO, ragioneSociale: open.name, telefono: open.phone, fonte: 'chat' });
      vib(10);
      toast('Salvato nel portafoglio clienti');
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const del = async () => {
    if (!open) return;
    if (!window.confirm(`Eliminare definitivamente la chat con ${open.name}? I messaggi spariranno anche dal telefono del cliente.`)) return;
    try {
      await adminDeleteChat(open.id);
      setList((prev) => prev.filter((c) => c.id !== open.id));
      setOpenId(null);
      setMobileOpen(false);
      toast('Chat eliminata');
    } catch (e) {
      toast((e as Error).message);
    }
  };

  return (
    <>
    <PushOrdiniCard toast={toast} />
    <div className={`a-card a-chatw${mobileOpen ? ' a-open' : ''}`}>
      <div className="a-clist">
        {loading && <div className="a-empty">Caricamento…</div>}
        {!loading && list.length === 0 && <div className="a-empty">{err ? 'Connessione assente, riprovo…' : 'Ancora nessun messaggio dai clienti.'}</div>}
        {list.map((c) => (
          <button key={c.id} type="button" className={`a-row${c.id === openId ? ' a-on' : ''}`} onClick={() => { setOpenId(c.id); setMobileOpen(true); vib(6); }}>
            <span className="a-oav">{initials(c.name)}</span>
            <span className="a-tx"><b>{c.name}</b><small>{c.last_message || c.phone}</small></span>
            {c.unread_admin ? <span className="a-un">{c.unread_admin}</span> : null}
          </button>
        ))}
      </div>
      <div className="a-thread">
        {open ? (
          <>
            <div className="a-thh">
              <button type="button" className="a-ib a-mb a-cback" aria-label="Indietro" onClick={() => setMobileOpen(false)}><Ic n="chevl" s={18} /></button>
              <span className="a-oav">{initials(open.name)}</span>
              <span className="a-tx"><b style={{ font: '600 14.5px var(--display)' }}>{open.name}</b><small style={{ display: 'block', color: 'var(--mu)', fontSize: 12 }}>{open.phone}</small></span>
              <button type="button" className="a-ib a-sib" title="Salva in rubrica" aria-label="Salva in rubrica" onClick={salvaRubrica}><Ic n="user" s={17} /></button>
              <a className="a-ib a-sib a-wa" href={waLink(open)} target="_blank" rel="noopener noreferrer" title="Avvisa su WhatsApp" aria-label="Avvisa su WhatsApp"><Ic n="whats" s={17} /></a>
              <a className="a-ib a-sib" href={`tel:${open.phone}`} title="Chiama" aria-label="Chiama"><Ic n="phone" s={17} /></a>
              <button type="button" className="a-ib a-sib" title="Elimina la chat" aria-label="Elimina la chat" onClick={del}><Ic n="x" s={17} /></button>
            </div>
            <div className="a-msgs" ref={boxRef}>
              {msgs.map((m) => (
                <div key={m.id} className={`a-msg${m.sender === 'admin' ? ' a-me' : ''}`}>
                  {m.body}
                  <small>{formatChatTime(m.created_at)}</small>
                </div>
              ))}
            </div>
            {avviso[open.id] && (
              <div className={`a-avv a-avv-${avviso[open.id].stato}`}>
                <Ic n={avviso[open.id].stato === 'ok' ? 'check' : 'bell'} s={15} />
                <span>{avviso[open.id].testo}</span>
                {avviso[open.id].stato === 'no' && (
                  <a href={waLink(open)} target="_blank" rel="noopener noreferrer"><Ic n="whats" s={15} /> Avvisa su WhatsApp</a>
                )}
              </div>
            )}
            <div className="a-tpl">{TPL.map((t) => <button key={t} type="button" onClick={() => send(t)}>{t}</button>)}</div>
            <form className="a-cin" onSubmit={(e) => { e.preventDefault(); send(text); }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Scrivi una risposta" autoComplete="off" />
              <button className="a-send" aria-label="Invia"><Ic n="arrow" s={19} /></button>
            </form>
          </>
        ) : (
          <div className="a-empty" style={{ margin: 'auto' }}>Scegli una conversazione.</div>
        )}
      </div>
    </div>
    </>
  );
};
