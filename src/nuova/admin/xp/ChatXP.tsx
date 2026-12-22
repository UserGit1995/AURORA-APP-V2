import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChatConversation, ChatMessage, adminDeleteChat, adminFetchChat, adminListChats, adminSendChat, formatChatTime, mergeMessages } from '../../../services/chat';
import { notifyChatReply } from '../../../services/push';
import { CLIENTE_VUOTO, clientiCaricati, save as gSave, load as gLoad, soloCifre } from '../gestione/store';
import { PushOrdiniCard } from '../PushOrdiniCard';
import { Azioni, Btn, Finestra, iniziali } from './kit';

/* Chat clienti come nell'artefatto: stile WhatsApp, elenco a sinistra e messaggi a destra. */

const COL = ['#25d366', '#53bdeb', '#ff8a65', '#a78bfa', '#f5a623', '#e06c9f', '#4db6ac'];
const colore = (s: string) => COL[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length];
const TPL = ['Sì, disponibile', 'Consegniamo domani', 'Le mando il preventivo'];
const I = {
  back: <svg width="22" height="22" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="#54656f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  send: <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M2 21l21-9L2 3v7l15 2-15 2z" /></svg>,
  user: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#54656f" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>,
  wa: <svg width="20" height="20" viewBox="0 0 24 24" fill="#25d366"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.8-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z" /></svg>,
  tel: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#54656f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.8 2z" /></svg>,
  bell: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#54656f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" /></svg>,
  del: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#54656f" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>,
};

export const ChatXP: React.FC<{ onUnread: (n: number) => void; toast: (t: string) => void; onEsci: () => void }> = ({ onUnread, toast, onEsci }) => {
  const [list, setList] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [aperta, setAperta] = useState(false);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [avviso, setAvviso] = useState<Record<string, { stato: 'invio' | 'ok' | 'no'; testo: string }>>({});
  const [notif, setNotif] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const loadList = useCallback(async () => {
    try {
      const rows = await adminListChats();
      setList(rows); setErr(null);
      setOpenId((cur) => cur || (window.innerWidth > 860 ? rows[0]?.id || null : null));
    } catch (e) { setErr((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { onUnread(list.reduce((s, r) => s + (r.unread_admin || 0), 0)); }, [list, onUnread]);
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
      } catch { /* riprova */ }
    };
    load(true);
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(false), 4000);
    return () => { alive = false; window.clearInterval(t); };
  }, [openId]);
  useLayoutEffect(() => { const b = boxRef.current; if (b) b.scrollTop = b.scrollHeight; }, [msgs.length, openId]);

  const open = list.find((c) => c.id === openId) || null;
  const waLink = (c: ChatConversation) => {
    let n = soloCifre(c.phone);
    if (n.startsWith('00')) n = n.slice(2);
    if (n.length === 10 && n.startsWith('3')) n = '39' + n;
    const ultima = [...msgs].reverse().find((m) => m.sender === 'admin')?.body || '';
    const sito = window.location.origin;
    const testo = ultima
      ? `Ciao ${c.name}, ti abbiamo risposto nella chat di Aurora:\n"${ultima.length > 300 ? ultima.slice(0, 299) + '…' : ultima}"\n\nPer continuare apri: ${sito}/chat`
      : `Ciao ${c.name}, ti abbiamo risposto nella chat di Aurora. Per leggere apri: ${sito}/chat`;
    return `https://wa.me/${n}?text=${encodeURIComponent(testo)}`;
  };
  const send = async (t: string) => {
    const body = t.trim();
    if (!body || !openId) return;
    try {
      const m = await adminSendChat(openId, body);
      setMsgs((prev) => mergeMessages(prev, [m]));
      setList((prev) => prev.map((c) => (c.id === openId ? { ...c, last_message: body, last_message_at: m.created_at } : c)));
      setText('');
      const id = openId;
      setAvviso((a) => ({ ...a, [id]: { stato: 'invio', testo: 'Avviso il cliente…' } }));
      notifyChatReply(id).then((r) => {
        const parti: string[] = [];
        if (r && r.sent > 0) parti.push(r.sent === 1 ? 'notifica sul suo telefono' : `notifica su ${r.sent} dispositivi`);
        if (r && r.emailed) parti.push('email');
        setAvviso((a) => ({ ...a, [id]: parti.length ? { stato: 'ok', testo: `Cliente avvisato: ${parti.join(' + ')}.` }
          : { stato: 'no', testo: r && r.hasEmail ? 'Email già inviata pochi minuti fa e nessuna notifica attiva: se serve, avvisalo su WhatsApp.' : 'Il cliente non ha attivato gli avvisi: vedrà la risposta quando riapre il sito. Puoi avvisarlo su WhatsApp.' } }));
      });
    } catch (e) { toast((e as Error).message || 'Messaggio non inviato'); }
  };
  const salvaRubrica = async () => {
    if (!open) return;
    try {
      await gLoad('cliente');
      const tel = soloCifre(open.phone).slice(-9);
      if (clientiCaricati().some((c) => soloCifre(c.telefono).slice(-9) === tel)) return toast('Già nel portafoglio clienti');
      await gSave('cliente', { ...CLIENTE_VUOTO, ragioneSociale: open.name, telefono: open.phone, fonte: 'chat' });
      toast('Salvato nel portafoglio clienti');
    } catch (e) { toast((e as Error).message); }
  };
  const del = async () => {
    if (!open) return;
    if (!window.confirm(`Eliminare definitivamente la chat con ${open.name}? I messaggi spariranno anche dal telefono del cliente.`)) return;
    try {
      await adminDeleteChat(open.id);
      setList((prev) => prev.filter((c) => c.id !== open.id));
      setOpenId(null); setAperta(false);
      toast('Chat eliminata');
    } catch (e) { toast((e as Error).message); }
  };

  return (
    <>
      <div className={`x-wac x-wafull${aperta ? ' x-aperta' : ''}`}>
        <div className="x-wa-list">
          <div className="x-wa-lhead">
            <button className="x-wa-ib" type="button" aria-label="Torna al pannello di gestione" title="Torna al pannello di gestione" onClick={onEsci}>{I.back}</button>
            <b>Chat clienti</b>
            <button className="x-wa-ib" type="button" aria-label="Notifiche sul telefono" title="Notifiche sul telefono" onClick={() => setNotif(true)}>{I.bell}</button>
            <button className="x-wa-pan" type="button" onClick={onEsci}>Pannello</button>
          </div>
          {loading && <div className="x-wa-vuoto">Caricamento…</div>}
          {!loading && !list.length && <div className="x-wa-vuoto">{err ? 'Connessione assente, riprovo…' : 'Ancora nessun messaggio dai clienti.'}</div>}
          {list.map((c) => (
            <div key={c.id} className={`x-wa-it${c.id === openId ? ' x-on' : ''}`} role="button" tabIndex={0}
              onClick={() => { setOpenId(c.id); setAperta(true); }} onKeyDown={(e) => { if (e.key === 'Enter') { setOpenId(c.id); setAperta(true); } }}>
              <span className="x-wa-av" style={{ background: colore(c.name) }}>{iniziali(c.name).slice(0, 1)}</span>
              <span style={{ minWidth: 0, flex: 1 }}><b>{c.name}</b><small>{c.last_message || c.phone}</small></span>
              {c.unread_admin ? <span className="x-wa-n">{c.unread_admin}</span> : null}
            </div>
          ))}
        </div>
        <div className="x-wa-main">
          {open ? (
            <>
              <div className="x-wa-head">
                <button className="x-wa-back" type="button" aria-label="Torna ai contatti" title="Torna ai contatti" onClick={() => setAperta(false)}>{I.back}</button>
                <span className="x-wa-av" style={{ background: colore(open.name) }}>{iniziali(open.name).slice(0, 1)}</span>
                <span style={{ minWidth: 0, flex: 1 }}><b style={{ fontWeight: 600, display: 'block' }}>{open.name}</b><small style={{ color: '#667781' }}>{open.phone}</small></span>
                <button className="x-wa-ib" type="button" title="Salva nel portafoglio clienti" aria-label="Salva nel portafoglio clienti" onClick={salvaRubrica}>{I.user}</button>
                <a className="x-wa-ib" href={waLink(open)} target="_blank" rel="noopener noreferrer" title="Avvisa su WhatsApp" aria-label="Avvisa su WhatsApp">{I.wa}</a>
                <a className="x-wa-ib" href={`tel:${open.phone}`} title="Chiama" aria-label="Chiama">{I.tel}</a>
                <button className="x-wa-ib" type="button" title="Elimina la chat" aria-label="Elimina la chat" onClick={del}>{I.del}</button>
                <button className="x-wa-pan" type="button" onClick={onEsci}>Pannello</button>
              </div>
              <div className="x-wa-msgs" ref={boxRef}>
                {msgs.map((m) => <div key={m.id} className={`x-wa-m${m.sender === 'admin' ? ' x-me' : ''}`}>{m.body}<small>{formatChatTime(m.created_at)}</small></div>)}
              </div>
              {avviso[open.id] && (
                <div className={`x-wa-avv x-${avviso[open.id].stato}`}>
                  <span>{avviso[open.id].testo}</span>
                  {avviso[open.id].stato === 'no' && <a href={waLink(open)} target="_blank" rel="noopener noreferrer">Avvisa su WhatsApp</a>}
                </div>
              )}
              <div className="x-wa-tpl">{TPL.map((t) => <button key={t} type="button" onClick={() => send(t)}>{t}</button>)}</div>
              <form className="x-wa-in" onSubmit={(e) => { e.preventDefault(); send(text); }}>
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Scrivi un messaggio" autoComplete="off" />
                <button type="submit" aria-label="Invia">{I.send}</button>
              </form>
            </>
          ) : <div className="x-wa-vuoto" style={{ margin: 'auto' }}>Scegli una chat dall'elenco.</div>}
        </div>
      </div>
      {notif && <Finestra titolo="Notifiche ordini e chat sul telefono" ic="bell" onClose={() => setNotif(false)} piedi={<Btn pri onClick={() => setNotif(false)}>OK</Btn>}><PushOrdiniCard toast={toast} /></Finestra>}
    </>
  );
};
