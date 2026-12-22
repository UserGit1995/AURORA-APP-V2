import { Azioni, Btn, Lista, Schede, Tiles, nf } from '../xp/kit';
import { Ico } from '../xp/ShellXP';
import React, { useMemo, useRef, useState } from 'react';
import { adminListChats, ChatConversation } from '../../../services/chat';
import { Ic, Bi, vib } from '../../Icona';
import { CLIENTE_VUOTO, Cliente, nomeCliente, numeroWa, remove, save, soloCifre, useArchivio } from './store';
import { Count, F, Group, Sel, Sheet, iniziali } from './ui';
import { fileToAvatar, salvaAvatarAdmin } from '../../../utils/avatarImage';

/* Portafoglio clienti: rubrica con salvataggio da chat, da WhatsApp (contatto condiviso) e dalla rubrica del telefono. */

const stessoNumero = (a: string, b: string) => {
  const x = soloCifre(a).slice(-9), y = soloCifre(b).slice(-9);
  return x.length >= 6 && x === y;
};

/** Legge uno o più contatti da un file .vcf (quello che WhatsApp crea con "Condividi contatto") */
export function leggiVcf(txt: string): Partial<Cliente>[] {
  const unfold = txt.replace(/\r\n[ \t]/g, '').replace(/\r/g, '');
  const out: Partial<Cliente>[] = [];
  for (const card of unfold.split(/BEGIN:VCARD/i).slice(1)) {
    const get = (k: string) => {
      const m = card.match(new RegExp(`^(?:item\\d+\\.)?${k}(?:;[^:\\n]*)?:(.*)$`, 'im'));
      return m ? m[1].trim().replace(/\\,/g, ',').replace(/\\;/g, ';') : '';
    };
    const qp = (s: string) => {
      if (!/=[0-9A-F]{2}/i.test(s)) return s;
      try {
        return decodeURIComponent(s.replace(/=\n/g, '').replace(/=([0-9A-F]{2})/gi, '%$1'));
      } catch {
        return s;
      }
    };
    const fn = qp(get('FN'));
    const n = qp(get('N')).split(';');
    const org = qp(get('ORG')).split(';')[0];
    const tels = [...card.matchAll(/^(?:item\d+\.)?TEL[^:\n]*:(.*)$/gim)].map((m) => m[1].trim());
    const waid = card.match(/waid=(\d+)/i)?.[1];
    const tel = waid ? '+' + waid : tels[0] || '';
    const email = get('EMAIL');
    const adr = qp(get('ADR')).split(';');
    const c: Partial<Cliente> = {
      ragioneSociale: org || fn || [n[1], n[0]].filter(Boolean).join(' '),
      nome: n[1] || '',
      cognome: n[0] || '',
      tipoSoggetto: org ? 'azienda' : 'privato',
      telefono: tel,
      email,
      indirizzo: adr[2] || '',
      comune: adr[3] || '',
      provincia: (adr[4] || '').slice(0, 2).toUpperCase(),
      cap: adr[5] || '',
    };
    if (c.ragioneSociale || c.telefono) out.push(c);
  }
  return out;
}

export const ClientiView: React.FC<{ toast: (t: string) => void; nuovoDaChat?: { name: string; phone: string } | null }> = ({ toast }) => {
  const { rows, ready, error } = useArchivio('cliente');
  const [q, setQ] = useState('');
  const [f, setF] = useState<'Tutti' | 'Aziende' | 'Privati'>('Tutti');
  const [edit, setEdit] = useState<Partial<Cliente> | null>(null);
  const [chats, setChats] = useState<ChatConversation[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasContacts = typeof navigator !== 'undefined' && 'contacts' in navigator && 'ContactsManager' in window;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = s ? rows.filter((c) => [nomeCliente(c), c.piva, c.cf, c.comune, c.telefono, c.email].some((x) => (x || '').toLowerCase().includes(s))) : rows;
    if (f === 'Aziende') l = l.filter((c) => c.tipoSoggetto !== 'privato');
    if (f === 'Privati') l = l.filter((c) => c.tipoSoggetto === 'privato');
    return l;
  }, [rows, q, f]);

  const giaPresente = (tel: string) => !!tel && rows.find((c) => stessoNumero(c.telefono, tel));

  const importa = async (items: Partial<Cliente>[], fonte: Cliente['fonte']) => {
    let n = 0, doppi = 0;
    for (const it of items) {
      if (it.telefono && giaPresente(it.telefono)) {
        doppi++;
        continue;
      }
      try {
        await save('cliente', { ...CLIENTE_VUOTO, ...it, fonte });
        n++;
      } catch (e) {
        toast((e as Error).message);
        return;
      }
    }
    vib(10);
    toast(n ? `${n === 1 ? '1 cliente salvato' : `${n} clienti salvati`}${doppi ? `, ${doppi} già in rubrica` : ''}` : 'Già in rubrica');
  };

  const daVcf = async (file: File) => {
    const items = leggiVcf(await file.text());
    if (!items.length) return toast('Nel file non ho trovato contatti');
    if (items.length === 1 && !giaPresente(items[0].telefono || '')) setEdit({ ...CLIENTE_VUOTO, ...items[0], fonte: 'whatsapp' });
    else importa(items, 'whatsapp');
  };

  const daRubrica = async () => {
    try {
      const sel = await (navigator as any).contacts.select(['name', 'tel', 'email'], { multiple: true });
      const items: Partial<Cliente>[] = (sel || []).map((c: any) => ({
        ragioneSociale: c.name?.[0] || '',
        tipoSoggetto: 'privato',
        nome: c.name?.[0] || '',
        telefono: c.tel?.[0] || '',
        email: c.email?.[0] || '',
      }));
      if (items.length === 1) setEdit({ ...CLIENTE_VUOTO, ...items[0], fonte: 'rubrica' });
      else if (items.length) importa(items, 'rubrica');
    } catch {
      /* annullato */
    }
  };

  const apriChat = async () => {
    setChats([]);
    try {
      setChats(await adminListChats());
    } catch (e) {
      toast((e as Error).message);
      setChats(null);
    }
  };

  const fonteDi = (c: Cliente) => (c.fonte === 'chat' ? 'Chat' : c.fonte === 'whatsapp' ? 'WhatsApp' : c.fonte === 'app' ? 'App' : c.fonte === 'rubrica' ? 'Rubrica' : '');
  return (
    <>
      <Azioni>
        <Btn ic="plus" pri onClick={() => setEdit({ ...CLIENTE_VUOTO })}>Nuovo cliente</Btn>
        <Btn wa onClick={() => fileRef.current?.click()}>Importa da WhatsApp</Btn>
        <Btn ic="chat" onClick={apriChat}>Dalla chat</Btn>
        {hasContacts && <Btn ic="user" onClick={daRubrica}>Dalla rubrica</Btn>}
      </Azioni>
      <input ref={fileRef} type="file" accept=".vcf,text/vcard,text/x-vcard" hidden
        onChange={(e) => { const fl = e.target.files?.[0]; if (fl) daVcf(fl); e.target.value = ''; }} />
      <Tiles items={[
        { ic: 'book2', v: nf(rows.length), l: 'clienti in rubrica' },
        { ic: 'chat', v: nf(rows.filter((c) => c.fonte === 'whatsapp' || c.fonte === 'chat').length), l: 'arrivati da chat e WhatsApp' },
        { ic: 'doc', v: nf(rows.filter((c) => c.piva || c.cf).length), l: 'con dati per fattura' },
      ]} />
      {error && <div className="x-note x-warnbox">{error}</div>}
      <div className="x-lvbar"><input type="search" className="x-in" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome, P.IVA, città o telefono" /></div>
      <Schede items={(['Tutti', 'Aziende', 'Privati'] as const).map((x) => ({ k: x, t: `${x} (${x === 'Tutti' ? rows.length : rows.filter((c) => (x === 'Privati') === (c.tipoSoggetto === 'privato')).length})` }))} value={f} onPick={(k) => setF(k as typeof f)}>
        <Lista<Cliente> rows={list} k={(c) => c.id} onSel={(c) => setEdit(c)} onOpen={(c) => setEdit(c)} vuoto={!ready ? 'Caricamento…' : rows.length ? 'Nessun cliente trovato.' : 'La rubrica è vuota: aggiungi il primo cliente.'} cols={[
          { t: '', th: true, w: 46, h: (c) => (c.logo ? <img src={c.logo} alt="" loading="lazy" /> : <Ico n="book2" s={30} />) },
          { t: 'Cliente', v: (c) => nomeCliente(c).toLowerCase(), h: (c) => <b>{nomeCliente(c)}</b> },
          { t: 'Attività', hm: true, v: (c) => c.tipoSoggetto, h: (c) => (c.tipoSoggetto === 'privato' ? 'Privato' : 'Azienda') + (c.piva ? ` · P.IVA ${c.piva}` : '') },
          { t: 'Zona', hm: true, v: (c) => c.comune || '', h: (c) => [c.comune, c.provincia && `(${c.provincia})`].filter(Boolean).join(' ') || <span className="x-muted">—</span> },
          { t: 'Telefono', v: (c) => c.telefono || '', h: (c) => c.telefono || <span className="x-muted">—</span> },
          { t: 'Arrivato da', hm: true, v: (c) => fonteDi(c), h: (c) => <span className="x-muted">{fonteDi(c) || 'A mano'}</span> },
          { t: '', w: 110, h: (c) => (c.telefono ? <a className="x-btn x-wa" href={`https://wa.me/${numeroWa(c.telefono)}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}><img src="/nuova/pannello/social/whatsapp.png" alt="" />Scrivi</a> : null) },
        ]} />
      </Schede>
      <p className="x-note" style={{ marginTop: 8 }}>Tocca un cliente per vedere e modificare i suoi dati.</p>

      {chats && (
        <Sheet title="Salva dalla chat" onClose={() => setChats(null)}>
          {chats.length === 0 && <div className="a-empty">Nessuna conversazione.</div>}
          {chats.map((c) => {
            const in_ = giaPresente(c.phone);
            return (
              <button
                key={c.id}
                type="button"
                className="a-row"
                disabled={!!in_}
                onClick={() => {
                  setChats(null);
                  setEdit({ ...CLIENTE_VUOTO, ragioneSociale: c.name, telefono: c.phone, fonte: 'chat' });
                }}
              >
                <span className="a-oav">{iniziali(c.name)}</span>
                <span className="a-tx"><b>{c.name}</b><small>{c.phone}</small></span>
                {in_ ? <span className="a-src">In rubrica</span> : <Ic n="plus" s={16} />}
              </button>
            );
          })}
        </Sheet>
      )}

      {edit && <ClienteSheet c={edit} onClose={() => setEdit(null)} toast={toast} />}
    </>
  );
};

export const ClienteSheet: React.FC<{ c: Partial<Cliente>; onClose: () => void; toast: (t: string) => void; onSaved?: (c: Cliente) => void }> = ({
  c: start, onClose, toast, onSaved,
}) => {
  const [c, setC] = useState<Partial<Cliente>>({ ...CLIENTE_VUOTO, ...start });
  const [busy, setBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof Cliente) => (v: string) => setC((x) => ({ ...x, [k]: v }));
  const az = c.tipoSoggetto !== 'privato';

  const scegliLogo = async (f: File | undefined) => {
    if (!f) return;
    setLogoBusy(true);
    try {
      const img = await fileToAvatar(f, 320);
      const url = await salvaAvatarAdmin(img, 'clienti', start.id || nomeCliente(c as Cliente) || 'cliente');
      setC((x) => ({ ...x, logo: url }));
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setLogoBusy(false);
    }
  };

  const salva = async () => {
    if (!nomeCliente(c as Cliente).trim()) return toast(az ? 'Scrivi la ragione sociale' : 'Scrivi nome e cognome');
    setBusy(true);
    try {
      const r = await save('cliente', c as Cliente);
      vib(10);
      toast(start.id ? 'Cliente aggiornato' : 'Cliente salvato in rubrica');
      onSaved?.(r);
      onClose();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const elimina = async () => {
    if (!start.id || !window.confirm(`Eliminare ${nomeCliente(c as Cliente)} dalla rubrica? DDT e fatture già fatti restano.`)) return;
    try {
      await remove('cliente', start.id);
      toast('Cliente eliminato');
      onClose();
    } catch (e) {
      toast((e as Error).message);
    }
  };

  return (
    <Sheet
      title={start.id ? 'Scheda cliente' : 'Nuovo cliente'}
      onClose={onClose}
      className="a-pd"
      footer={
        <>
          {start.id ? <button type="button" className="a-btn a-gh a-del" onClick={elimina} aria-label="Elimina"><Ic n="x" s={16} /></button> : null}
          <button type="button" className="a-btn a-gh" onClick={onClose}>Annulla</button>
          <button type="button" className="a-btn a-prim" disabled={busy} onClick={salva}>{busy ? 'Salvo…' : 'Salva cliente'}</button>
        </>
      }
    >
      {c.telefono ? (
        <div className="a-qbtns">
          <a className="a-btn a-gh a-sm" href={`https://wa.me/${numeroWa(c.telefono)}`} target="_blank" rel="noreferrer"><Ic n="whats" s={15} /> WhatsApp</a>
          <a className="a-btn a-gh a-sm" href={`tel:${soloCifre(c.telefono)}`}><Ic n="phone" s={15} /> Chiama</a>
          {c.email ? <a className="a-btn a-gh a-sm" href={`mailto:${c.email}`}><Ic n="arrow" s={15} /> Email</a> : null}
        </div>
      ) : null}
      <div className="a-seg2 a-segfull">
        <button type="button" className={az ? 'a-on' : ''} onClick={() => setC((x) => ({ ...x, tipoSoggetto: 'azienda' }))}>Azienda</button>
        <button type="button" className={!az ? 'a-on' : ''} onClick={() => setC((x) => ({ ...x, tipoSoggetto: 'privato' }))}>Privato</button>
      </div>
      <div className="a-logo-ed">
        <button type="button" className="a-logo-av" onClick={() => logoRef.current?.click()} aria-label="Scegli logo o foto insegna">
          {c.logo ? <img src={c.logo} alt="" /> : <span>{iniziali(nomeCliente(c as Cliente) || '?')}</span>}
        </button>
        <div className="a-logo-tx">
          <b>Logo o insegna</b>
          <small>{logoBusy ? 'Preparo l’immagine…' : 'Diventa l’avatar del cliente nella rubrica.'}</small>
          <div className="a-logo-btns">
            <button type="button" className="a-btn a-gh a-sm" disabled={logoBusy} onClick={() => logoRef.current?.click()}>{c.logo ? 'Cambia immagine' : 'Carica immagine'}</button>
            {c.logo ? <button type="button" className="a-btn a-gh a-sm" onClick={() => setC((x) => ({ ...x, logo: '' }))}>Togli</button> : null}
          </div>
        </div>
        <input ref={logoRef} type="file" accept="image/*" hidden onChange={(e) => { scegliLogo(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <Group title="Anagrafica">
        {az ? <F label="Ragione sociale" value={c.ragioneSociale || ''} onChange={set('ragioneSociale')} /> : null}
        <div className="a-two">
          <F label={az ? 'Referente: nome' : 'Nome'} value={c.nome || ''} onChange={set('nome')} />
          <F label={az ? 'Referente: cognome' : 'Cognome'} value={c.cognome || ''} onChange={set('cognome')} />
        </div>
        <div className="a-two">
          <F label="Telefono / WhatsApp" value={c.telefono || ''} onChange={set('telefono')} type="tel" inputMode="tel" />
          <F label="Email" value={c.email || ''} onChange={set('email')} type="email" />
        </div>
      </Group>
      <Group title="Dati per la fattura">
        <div className="a-two">
          <F label="Partita IVA" value={c.piva || ''} onChange={set('piva')} inputMode="numeric" />
          <F label="Codice fiscale" value={c.cf || ''} onChange={set('cf')} upper />
        </div>
        <div className="a-two">
          <F label="Codice destinatario SDI" value={c.sdi || ''} onChange={set('sdi')} upper placeholder={az ? '7 caratteri' : '0000000'} />
          <F label="PEC" value={c.pec || ''} onChange={set('pec')} type="email" />
        </div>
      </Group>
      <Group title="Indirizzo dell'attività">
        <F label="Zona / Quartiere" value={c.zona || ''} onChange={set('zona')} placeholder="Es. Prati, Tuscolano, centro commerciale…" />
        <div className="a-two a-two-wide">
          <F label="Via / Piazza" value={c.indirizzo || ''} onChange={set('indirizzo')} />
          <F label="Civico" value={c.civico || ''} onChange={set('civico')} />
        </div>
        <div className="a-three">
          <F label="CAP" value={c.cap || ''} onChange={set('cap')} inputMode="numeric" />
          <F label="Comune" value={c.comune || ''} onChange={set('comune')} />
          <F label="Prov." value={c.provincia || ''} onChange={(v) => set('provincia')(v.toUpperCase().slice(0, 2))} />
        </div>
        <Sel label="Nazione" value={c.nazione || 'IT'} onChange={set('nazione')} options={[['IT', 'Italia'], ['SM', 'San Marino'], ['VA', 'Città del Vaticano'], ['DE', 'Germania'], ['FR', 'Francia'], ['ES', 'Spagna'], ['CH', 'Svizzera']]} />
      </Group>
      <Group title="Note">
        <label className="a-fld"><textarea rows={3} value={c.note || ''} onChange={(e) => set('note')(e.target.value)} placeholder="Orari di consegna, preferenze, accordi…" /></label>
      </Group>
    </Sheet>
  );
};
