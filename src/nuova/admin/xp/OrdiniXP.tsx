import React, { useEffect, useMemo, useState } from 'react';
import { useAdmin } from '../../../context/AdminContext';
import { Order } from '../../../types';
import { hasProductImage } from '../../../utils/imageFirst';
import { PushOrdiniCard } from '../PushOrdiniCard';
import { Ico } from './ShellXP';
import { Azioni, Btn, Col, Finestra, Lista, Schede, Stato, eur, dataBreve, parseData, scaricaCsv, nf } from './kit';

/* Ordini come nell'artefatto: schede per stato, elenco a colonne, dettagli dell'ordine sotto. */

const ST: Record<Order['status'], ['g' | 'y' | 'r' | 'b' | 'x', string]> = {
  'In elaborazione': ['b', 'Da evadere'], Spedito: ['y', 'Spedito'], Consegnato: ['g', 'Consegnato'], Annullato: ['x', 'Annullato'],
};
export const clienteDi = (o: Order) => o.shippingAddress?.companyName || o.shippingAddress?.recipient || 'Cliente';
export const zonaDi = (o: Order) => {
  const a = o.shippingAddress;
  if (!a) return '';
  if (a.deliveryOption === 'ritiro_sede') return 'Ritiro in sede';
  return [a.city, a.province].filter(Boolean).join(' – ');
};
export const waLink = (tel?: string) => {
  let n = (tel || '').replace(/\D/g, '');
  if (!n) return '';
  if (n.startsWith('00')) n = n.slice(2);
  if (n.length <= 10) n = '39' + n;
  return `https://wa.me/${n}`;
};
const TABS = [['', 'Tutti'], ['In elaborazione', 'Da evadere'], ['Spedito', 'Spediti'], ['Consegnato', 'Consegnati'], ['Annullato', 'Annullati']] as const;

export const OrdiniXP: React.FC<{ go: (t: string) => void; onFull: (o: Order) => void; toast: (t: string) => void }> = ({ go, onFull, toast }) => {
  const { ordersList, updateOrder, productsList } = useAdmin();
  const [f, setF] = useState('');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [notif, setNotif] = useState(false);
  const tutti = useMemo(() => [...ordersList].sort((a, b) => (parseData(b.date)?.getTime() || 0) - (parseData(a.date)?.getTime() || 0)), [ordersList]);
  const righe = useMemo(() => {
    const s = q.trim().toLowerCase();
    return tutti.filter((o) => (!f || o.status === f) && (!s || o.id.toLowerCase().includes(s) || clienteDi(o).toLowerCase().includes(s) || zonaDi(o).toLowerCase().includes(s)));
  }, [tutti, f, q]);
  const o = sel ? ordersList.find((x) => x.id === sel) || null : null;
  const [track, setTrack] = useState('');
  useEffect(() => { setTrack(o ? [o.courier, o.trackingNumber].filter((x) => x && x !== 'RITIRO-SEDE').join(' · ') : ''); }, [o?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const cols: Col<Order>[] = [
    { t: 'N.', w: typeof window !== 'undefined' && window.innerWidth <= 860 ? undefined : 110, v: (x) => x.id, h: (x) => <><b>{x.id}</b><span className="x-tel x-muted">{clienteDi(x)}</span></> },
    { t: 'Data', hm: true, w: 120, v: (x) => parseData(x.date)?.getTime() || 0, h: (x) => dataBreve(x.date) },
    { t: 'Cliente', hm: true, v: (x) => clienteDi(x).toLowerCase(), h: (x) => clienteDi(x) },
    { t: 'Zona', hm: true, v: (x) => zonaDi(x), h: (x) => <span className="x-muted">{zonaDi(x)}</span> },
    { t: 'Articoli', r: true, hm: true, w: 70, v: (x) => x.items.length, h: (x) => x.items.length },
    { t: 'Totale', r: true, w: 100, v: (x) => x.total, h: (x) => eur(x.total) },
    { t: 'Stato', w: 130, v: (x) => x.status, h: (x) => <Stato c={ST[x.status][0]}>{ST[x.status][1]}</Stato> },
  ];
  const cambia = (s: Order['status']) => { if (!o || o.status === s) return; updateOrder({ ...o, status: s }); toast(`Ordine ${o.id}: ${ST[s][1]}`); };
  const salvaTrack = () => {
    if (!o) return;
    const [courier, ...rest] = track.split('·').map((x) => x.trim());
    const tn = rest.join(' ').trim();
    if ((courier || '') === (o.courier || '') && (tn || '') === (o.trackingNumber || '')) return;
    updateOrder({ ...o, courier: courier || o.courier, trackingNumber: tn || o.trackingNumber });
    toast('Tracciamento salvato');
  };
  const esporta = () => {
    scaricaCsv('ordini.csv', ['Numero', 'Data', 'Cliente', 'Zona', 'Telefono', 'Articoli', 'Totale', 'Stato'],
      righe.map((x) => [x.id, x.date, clienteDi(x), zonaDi(x), x.shippingAddress?.phone || '', x.items.length, x.total.toFixed(2).replace('.', ','), x.status]));
    toast('Elenco ordini scaricato');
  };
  const stampa = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Ordini</title><style>body{font:12px Tahoma,sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 6px;text-align:left}td.r{text-align:right}</style></head><body><h2>Ordini (${righe.length})</h2><table><tr><th>N.</th><th>Data</th><th>Cliente</th><th>Zona</th><th>Articoli</th><th>Totale</th><th>Stato</th></tr>${righe.map((x) => `<tr><td>${x.id}</td><td>${x.date}</td><td>${clienteDi(x).replace(/</g, '&lt;')}</td><td>${zonaDi(x).replace(/</g, '&lt;')}</td><td class="r">${x.items.length}</td><td class="r">${eur(x.total)}</td><td>${x.status}</td></tr>`).join('')}</table></body></html>`);
    w.document.close(); w.focus(); w.print();
  };
  const a = o?.shippingAddress;
  const wa = waLink(a?.phone);

  return (
    <>
      <Azioni>
        <Btn ic="print" onClick={stampa}>Stampa elenco</Btn>
        <Btn ic="excel" onClick={esporta}>Esporta Excel</Btn>
        <Btn ic="bell" onClick={() => setNotif(true)}>Notifiche</Btn>
      </Azioni>
      <div className="x-lvbar"><input type="search" className="x-in" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per cliente, numero ordine o zona" /></div>
      <Schede items={TABS.map(([k, t]) => ({ k, t: `${t} (${k ? tutti.filter((x) => x.status === k).length : tutti.length})` }))} value={f} onPick={(k) => { setF(k); setSel(null); }}>
        <Lista cols={cols} rows={righe} k={(x) => x.id} per={20} sel={sel} onSel={(x) => setSel(x.id)} onOpen={(x) => setSel(x.id)} fixed vuoto="Nessun ordine." />
      </Schede>
      {o && (
        <div className="x-det" id="x-odet">
          <h3>Ordine n. {o.id} – {clienteDi(o)}</h3>
          <div className="x-kv" style={{ marginBottom: 10 }}>
            <div><small>Data</small>{dataBreve(o.date)}</div>
            <div><small>Cliente</small>{a?.customerType === 'azienda' || a?.companyName ? 'Attività' : 'Privato'}{a?.vatNumber ? ` · P.IVA ${a.vatNumber}` : ''}</div>
            <div><small>Consegna</small>{a?.deliveryOption === 'ritiro_sede' ? 'Ritiro in sede' : [a?.street, [a?.postalCode, a?.city, a?.province ? `(${a.province})` : ''].filter(Boolean).join(' ')].filter(Boolean).join(', ') || '—'}</div>
            <div><small>Pagamento</small>{o.paymentMethod || '—'}</div>
            <div><small>Telefono</small>{a?.phone || '—'}</div>
            <div><small>Stato</small><Stato c={ST[o.status][0]}>{ST[o.status][1]}</Stato></div>
            {a?.deliveryNotes ? <div><small>Note</small>{a.deliveryNotes}</div> : null}
          </div>
          <Lista<Order['items'][number] & { i: number }> rows={o.items.map((x, i) => ({ ...x, i }))} k={(x) => String(x.i)} cols={[
            { t: '', th: true, w: 46, h: (r) => { const pr = r.productId ? productsList.find((x) => x.id === r.productId) : undefined; return pr && hasProductImage(pr) ? <img src={pr.image} alt="" referrerPolicy="no-referrer" /> : <Ico n="package" s={30} />; } },
            { t: 'Prodotto', h: (r) => r.productName },
            { t: 'Q.tà', r: true, w: 60, h: (r) => r.qty },
            { t: 'Prezzo', r: true, hm: true, w: 90, h: (r) => eur(r.price) },
            { t: 'Importo', r: true, w: 100, h: (r) => eur(r.qty * r.price) },
          ]} />
          {o.status !== 'In elaborazione' && o.status !== 'Annullato' && (
            <div className="x-form" style={{ marginTop: 10, gridTemplateColumns: '200px minmax(0,1fr)' }}>
              <label>Corriere e codice di tracciamento</label>
              <input value={track} onChange={(e) => setTrack(e.target.value)} onBlur={salvaTrack} placeholder="es. BRT · 0582 3391 2207" />
            </div>
          )}
          <div className="x-acts" style={{ marginTop: 10 }}>
            <b style={{ marginRight: 'auto', fontSize: 15 }}>Totale {eur(o.total)}{o.subtotal != null && o.subtotal !== o.total ? <small className="x-muted" style={{ fontWeight: 'normal' }}> (IVA esclusa {eur(o.subtotal)})</small> : null}</b>
            <label className="x-acts">Cambia stato <select value={o.status} onChange={(e) => cambia(e.target.value as Order['status'])}>{(Object.keys(ST) as Order['status'][]).map((s) => <option key={s} value={s}>{ST[s][1]}</option>)}</select></label>
            <Btn ic="truck" onClick={() => go('ddt')}>Crea DDT</Btn>
            <Btn ic="doc" onClick={() => go('fatture')}>Crea fattura</Btn>
            <Btn ic="print" onClick={() => onFull(o)}>Stampa / PDF</Btn>
            {wa ? <Btn wa onClick={() => window.open(wa, '_blank', 'noopener')}>Scrivi su WhatsApp</Btn> : <Btn ic="chat" onClick={() => go('chat')}>Scrivi</Btn>}
          </div>
        </div>
      )}
      {!o && righe.length > 0 && <p className="x-note" style={{ marginTop: 8 }}>Tocca un ordine per vedere i dettagli. {nf(righe.length)} ordini.</p>}
      {notif && <Finestra titolo="Notifiche ordini e chat sul telefono" ic="bell" onClose={() => setNotif(false)} piedi={<Btn pri onClick={() => setNotif(false)}>OK</Btn>}><PushOrdiniCard toast={toast} /></Finestra>}
    </>
  );
};
