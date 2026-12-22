import React, { useMemo } from 'react';
import { useAdmin } from '../../../context/AdminContext';
import { Order } from '../../../types';
import { eur } from '../../Icona';
import { useVisiteSettimana } from '../VisiteView';
import { Ico } from './ShellXP';
import { WidgetXP } from './WidgetXP';
import { useMeteo, useAvvisi, p26Avvisi } from '../Pannello2026';

/* Panoramica in stile XP: riquadri con i numeri di oggi, ultimi ordini e cose da fare. Dati veri. */

const parseDate = (s: string): Date | null => {
  if (!s) return null;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
};
const PALLINO: Record<Order['status'], string> = { 'In elaborazione': 'x-b', Spedito: 'x-y', Consegnato: 'x-g', Annullato: 'x-x' };
const cliente = (o: Order) => o.shippingAddress?.companyName || o.shippingAddress?.recipient || 'Cliente';

export const PanoramicaXP: React.FC<{
  go: (t: string) => void;
  onNewProduct: () => void;
  chatUnread: number;
  newRequests: number;
  noPhoto: number;
  backupDue: boolean;
  supplierPhotos: number;
}> = ({ go, onNewProduct, chatUnread, newRequests, noPhoto, backupDue, supplierPhotos }) => {
  const { ordersList, systemSettings, productsList } = useAdmin();
  const vis = useVisiteSettimana();
  const { m, err } = useMeteo();
  const av = useAvvisi();
  const avv = p26Avvisi(m, av);
  const d = useMemo(() => {
    const ora = new Date();
    let mese = 0;
    ordersList.forEach((o) => {
      if (o.status === 'Annullato') return;
      const dt = parseDate(o.date);
      if (dt && dt.getMonth() === ora.getMonth() && dt.getFullYear() === ora.getFullYear()) mese += o.total || 0;
    });
    const recenti = [...ordersList].sort((a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0)).slice(0, 7);
    const oggi0 = new Date(ora.getFullYear(), ora.getMonth(), ora.getDate()).getTime();
    const giorni = Array.from({ length: 14 }, () => 0);
    ordersList.forEach((o) => {
      if (o.status === 'Annullato') return;
      const dt = parseDate(o.date); if (!dt) return;
      const ago = Math.round((oggi0 - new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime()) / 86400000);
      if (ago >= 0 && ago < 14) giorni[13 - ago] += o.total || 0;
    });
    const low = productsList.filter((p) => p.stock > 0 && p.stock < ((p.lowStockThreshold ?? 0) > 0 ? (p.lowStockThreshold as number) : 20)).length;
    const offerte = productsList.filter((p) => p.isOffer || p.flashOffer?.active).length;
    return { mese, recenti, giorni, tot14: giorni.reduce((a, b) => a + b, 0), low, offerte, inViaggio: ordersList.filter((o) => o.status === 'Spedito').length,
      daFare: ordersList.filter((o) => o.status === 'In elaborazione').length, esauriti: productsList.filter((p) => p.stock <= 0).length };
  }, [ordersList, productsList]);
  const maxG = Math.max(1, ...d.giorni);
  const LVN = ['Nessuna allerta', 'Allerta gialla', 'Allerta arancione', 'Allerta rossa'];
  const meseNome = new Date().toLocaleDateString('it-IT', { month: 'long' });
  const tiles: [string, string, string, string][] = [
    ['orders', 'orders', String(d.daFare), 'ordini da evadere'],
    ['orders', 'euro', eur(d.mese), `incassato a ${meseNome}`],
    ['visite', 'eye', vis ? String(vis.oggi) : '…', 'visite oggi al sito'],
    ['chat', 'chat', String(chatUnread), 'messaggi da leggere'],
    ['requests', 'palette', String(newRequests), 'richieste packaging'],
    ['images', 'image', noPhoto.toLocaleString('it-IT'), 'prodotti senza foto'],
    ['orders', 'truck', String(d.inViaggio), 'spedizioni in viaggio'],
  ];
  const avvisi: [string, string, string, string, string][] = [];
  if (backupDue) avvisi.push(['warn', 'Backup da fare', "L'ultima copia di sicurezza è vecchia o manca.", 'Fai il backup', 'backup']);
  if (supplierPhotos > 0) avvisi.push(['copy', `${supplierPhotos.toLocaleString('it-IT')} foto da copiare`, 'Sono ancora collegate a siti esterni.', 'Copia le foto', 'supplierphotos']);
  if (d.esauriti > 0) avvisi.push(['package', `${d.esauriti.toLocaleString('it-IT')} prodotti esauriti`, 'Sul sito risultano non disponibili.', 'Vedi i prodotti', 'products']);
  if (systemSettings.skinAttiva) avvisi.push(['skin', 'Skin stagionale attiva', 'Ricordati di spegnerla quando non serve più.', 'Skin stagionali', 'skin']);
  if (chatUnread > 0) avvisi.push(['chat', `${chatUnread} messaggi da leggere`, 'I clienti aspettano una risposta.', 'Apri la chat', 'chat']);
  return (
    <div className="x-ov">
      <WidgetXP m={m} err={err} maxLv={avv.maxLv} alertText={avv.alertText} />
      <div className="x-tiles">
        {tiles.map(([t, ic, v, l]) => (
          <button key={l} type="button" className="x-tile" onClick={() => go(t)}><Ico n={ic} s={36} /><span><b>{v}</b><small>{l}</small></span></button>
        ))}
      </div>
      <div className="x-grid2">
        <fieldset className="x-box"><legend>Ultimi ordini</legend>
          <div className="x-lv">
            <table className="x-lt">
              <thead><tr><th>Cliente</th><th>Stato</th><th className="x-r">Totale</th></tr></thead>
              <tbody>
                {d.recenti.map((o) => (
                  <tr key={o.id} className="x-row" tabIndex={0} onClick={() => go('orders')} onKeyDown={(e) => e.key === 'Enter' && go('orders')}>
                    <td>{cliente(o)}</td><td><span className={`x-st ${PALLINO[o.status]}`}><i />{o.status}</span></td><td className="x-r">{eur(o.total || 0)}</td>
                  </tr>
                ))}
                {d.recenti.length === 0 && <tr><td colSpan={3} className="x-empty">Ancora nessun ordine.</td></tr>}
              </tbody>
            </table>
          </div>
          <p style={{ margin: '8px 0 0' }}><a className="x-a" role="link" tabIndex={0} onClick={() => go('orders')}>Vedi tutti gli ordini</a></p>
        </fieldset>
        <div>
          <fieldset className="x-box"><legend>Da fare</legend>
            {avvisi.length === 0 && <p className="x-muted" style={{ margin: 4 }}>Tutto in ordine.</p>}
            {avvisi.map(([ic, t, s, l, tab]) => (
              <div key={t} className="x-avv"><Ico n={ic} s={24} /><div><b>{t}</b>{s} <a className="x-a" role="link" tabIndex={0} onClick={() => go(tab)}>{l}</a></div></div>
            ))}
          </fieldset>
          <fieldset className="x-box"><legend>Operazioni frequenti</legend>
            <div className="x-acts">
              <button type="button" className="x-btn" onClick={onNewProduct}><Ico n="plus" />Nuovo prodotto</button>
              <button type="button" className="x-btn" onClick={() => go('flash')}><Ico n="timer" />Offerta a tempo</button>
              <button type="button" className="x-btn" onClick={() => go('flyer')}><Ico n="book" />Carica volantino</button>
              <button type="button" className="x-btn" onClick={() => go('removebg')}><Ico n="scissors" />Scontorna foto</button>
              <button type="button" className="x-btn" onClick={() => go('images')}><Ico n="image" />Foto mancanti</button>
              <button type="button" className="x-btn" onClick={() => go('backup')}><Ico n="db" />Backup ora</button>
              <button type="button" className="x-btn" onClick={() => go('ddt')}><Ico n="truck" />Nuovo DDT</button>
              <button type="button" className="x-btn" onClick={() => go('fatture')}><Ico n="doc" />Nuova fattura</button>
            </div>
          </fieldset>
        </div>
      </div>
      <div className="x-grid2">
        <fieldset className="x-box"><legend>Vendite · ultimi 14 giorni · {eur(d.tot14)}</legend>
          <div className="x-vbars">
            {d.giorni.map((v, i) => (
              <span key={i} title={eur(v)}><i style={{ height: v > 0 ? `${Math.max(6, (v / maxG) * 100)}%` : 3, opacity: v > 0 ? 1 : 0.35 }} /></span>
            ))}
          </div>
          <div className="x-vax"><span>{new Date(Date.now() - 13 * 86400000).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}</span><span>Oggi</span></div>
          {d.tot14 === 0 && <p className="x-muted" style={{ margin: '6px 0 0' }}>Nessuna vendita in questi giorni.</p>}
        </fieldset>
        <fieldset className="x-box"><legend>Da controllare</legend>
          {([
            [d.esauriti, 'Prodotti esauriti', d.esauriti ? 'Da riordinare' : 'Tutto disponibile', 'warn', 'magazzino'],
            [d.low, 'Poche scorte', d.low ? 'Prodotti sotto soglia' : 'Nessun prodotto sotto soglia', 'grid', 'magazzino'],
            [noPhoto, 'Prodotti senza foto', 'Trovale in Immagini prodotti', 'image', 'images'],
            [d.offerte, 'Prodotti in offerta', 'Offerte del mese e a tempo', 'tag', 'flash'],
          ] as [number, string, string, string, string][]).map(([n, t, s2, ic, tab]) => (
            <button key={t} type="button" className="x-crow" onClick={() => go(tab)}>
              <Ico n={ic} s={24} /><span><b>{t}</b><small>{s2}</small></span><em className={n ? 'x-hot' : ''}>{n.toLocaleString('it-IT')}</em>
            </button>
          ))}
        </fieldset>
      </div>
      <fieldset className="x-box x-avvc"><legend>Avvisi per le consegne · in tempo reale</legend>
        {avv.list.map((x) => (
          <div key={x.t} className={`x-avr x-lv${x.lv}`}>
            <span className="x-avic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={x.d} /></svg></span>
            <span className="x-avtx"><b>{x.t}</b><small>{x.s}</small></span>
            <em className="x-lvb">{LVN[x.lv]}</em>
          </div>
        ))}
        <div className="x-tip"><Ico n="truck" s={20} /><span><b>Consiglio per i corrieri:</b> {avv.tip}</span></div>
        <p className="x-muted" style={{ margin: '6px 0 0', fontSize: 11 }}>Fonti: Meteoalarm (allerte ufficiali), INGV (terremoti e maremoti) e Open-Meteo.</p>
      </fieldset>
    </div>
  );
};
