import { Azioni, Box, Btn, Lista, Schede, Stato, Tiles, nf } from '../xp/kit';
import { Ico } from '../xp/ShellXP';
import React, { useMemo, useState } from 'react';
import { useAdmin } from '../../../context/AdminContext';
import { Product } from '../../../types';
import { searchProducts } from '../../../utils/productSearch';
import { hasProductImage } from '../../../utils/imageFirst';
import { Ic, Bi, vib } from '../../Icona';
import { Movimento, dataIt, oggiIso, save, useArchivio } from './store';
import { Count, F, Sheet } from './ui';

/* Magazzino: giacenze con bollino, carico/scarico/rettifica e storico dei movimenti. */

const soglia = (p: Product) => ((p.lowStockThreshold ?? 0) > 0 ? (p.lowStockThreshold as number) : 20);
const stato = (p: Product): 'out' | 'low' | 'ok' => (p.stock <= 0 ? 'out' : p.stock < soglia(p) ? 'low' : 'ok');
const ETI = { out: 'Esaurito', low: 'Sotto scorta', ok: 'Disponibile' };

/** Registra un movimento e aggiorna la giacenza del prodotto. Usato anche dai DDT. */
export async function registraMovimento(
  updateProduct: (p: Product) => void,
  p: Product,
  tipo: Movimento['tipo'],
  qty: number,
  causale: string,
  docRef = ''
) {
  const prima = p.stock ?? 0;
  const dopo = tipo === 'carico' ? prima + qty : tipo === 'scarico' ? prima - qty : qty;
  await save('movimento', {
    productId: p.id,
    productName: p.name,
    code: p.code || '',
    tipo,
    qty: tipo === 'rettifica' ? dopo - prima : qty,
    prima,
    dopo,
    causale,
    docRef,
    data: oggiIso(),
  });
  updateProduct({ ...p, stock: dopo });
  return dopo;
}

export const MagazzinoView: React.FC<{ toast: (t: string) => void }> = ({ toast }) => {
  const { productsList, updateProduct } = useAdmin();
  const { rows: movimenti, error } = useArchivio('movimento');
  const [q, setQ] = useState('');
  const [f, setF] = useState<'Tutti' | 'Sotto scorta' | 'Esauriti'>('Tutti');
  const [n, setN] = useState(60);
  const [mov, setMov] = useState<{ p: Product; tipo: Movimento['tipo'] } | null>(null);

  const k = useMemo(() => {
    let valore = 0, out = 0, low = 0;
    for (const p of productsList) {
      valore += Math.max(0, p.stock || 0) * (p.price || 0);
      const s = stato(p);
      if (s === 'out') out++;
      else if (s === 'low') low++;
    }
    return { valore, out, low };
  }, [productsList]);

  const list = useMemo(() => {
    let l = q.trim() ? searchProducts(productsList, q) : productsList;
    if (f === 'Sotto scorta') l = l.filter((p) => stato(p) === 'low');
    if (f === 'Esauriti') l = l.filter((p) => stato(p) === 'out');
    return l;
  }, [productsList, q, f]);

  const [sel, setSel] = useState<Product | null>(null);
  const scorta = (p: Product) => ((p.lowStockThreshold ?? 0) > 0 ? (p.lowStockThreshold as number) : 20);
  const muovi = (tipo: Movimento['tipo']) => { if (sel) setMov({ p: sel, tipo }); else toast("Seleziona prima un articolo dall'elenco"); };
  void n; void setN;
  return (
    <>
      <Azioni>
        <Btn ic="arrowdn" pri onClick={() => muovi('carico')}>Carico</Btn>
        <Btn ic="arrowup" onClick={() => muovi('scarico')}>Scarico</Btn>
      </Azioni>
      <Tiles items={[
        { ic: 'grid', v: nf(productsList.length), l: 'articoli a magazzino', onClick: () => setF('Tutti') },
        { ic: 'euro', v: '€ ' + Math.round(k.valore).toLocaleString('it-IT'), l: 'valore della merce a listino' },
        { ic: 'warn', v: nf(k.low), l: 'sotto la scorta minima', onClick: () => setF('Sotto scorta') },
        { ic: 'del', v: nf(k.out), l: 'esauriti', onClick: () => setF('Esauriti') },
      ]} />
      {error && <div className="x-note x-warnbox">{error}</div>}
      <div className="x-lvbar"><input type="search" className="x-in" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca articolo per nome o codice" /></div>
      <Schede items={(['Tutti', 'Sotto scorta', 'Esauriti'] as const).map((x) => ({ k: x, t: x }))} value={f} onPick={(x) => setF(x as typeof f)}>
        <Lista<Product> rows={list} k={(p) => p.id} per={25} sel={sel?.id} onSel={setSel} onOpen={(p) => setMov({ p, tipo: 'carico' })} vuoto="Nessun articolo." cols={[
          { t: '', th: true, w: 46, h: (p) => (hasProductImage(p) ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ico n="package" s={30} />) },
          { t: 'Articolo', v: (p) => p.name.toLowerCase(), h: (p) => <>{p.name}{p.code ? <span className="x-muted"> · {p.code}</span> : null}</> },
          { t: 'Giacenza', r: true, w: 100, v: (p) => p.stock ?? 0, h: (p) => { const s = stato(p); return <b style={{ color: s === 'out' ? '#c0281a' : s === 'low' ? '#b06000' : undefined }}>{(p.stock ?? 0).toLocaleString('it-IT')} {p.unit || 'pz'}</b>; } },
          { t: 'Scorta min.', r: true, hm: true, w: 90, v: (p) => scorta(p), h: (p) => scorta(p) },
          { t: '', w: 130, hm: true, v: (p) => (p.stock ?? 0) - scorta(p), h: (p) => { const s = stato(p); return <Stato c={s === 'out' ? 'r' : s === 'low' ? 'y' : 'g'}>{s === 'out' ? 'esaurito' : s === 'low' ? 'da riordinare' : 'ok'}</Stato>; } },
        ]} />
      </Schede>
      <p className="x-note" style={{ marginTop: 8 }}>Seleziona un articolo e premi Carico o Scarico (doppio clic per il carico).</p>
      <Box t="Ultimi movimenti">
        <Lista<Movimento> rows={movimenti.slice(0, 200)} k={(m) => m.id} per={20} vuoto="Ancora nessun movimento. Carichi, scarichi e DDT compaiono qui." cols={[
          { t: 'Data', w: 100, h: (m) => dataIt(m.data) },
          { t: 'Articolo', h: (m) => m.productName },
          { t: 'Causale', hm: true, h: (m) => <span className="x-muted">{[m.causale, m.docRef].filter(Boolean).join(' · ')}</span> },
          { t: 'Quantità', r: true, w: 90, h: (m) => <b style={{ color: m.tipo === 'scarico' ? '#c0281a' : '#1a7a14' }}>{m.tipo === 'scarico' ? '−' : m.qty >= 0 ? '+' : '−'}{Math.abs(m.qty).toLocaleString('it-IT')}</b> },
        ]} />
      </Box>
      {mov && (
        <MovimentoSheet
          p={mov.p}
          tipo={mov.tipo}
          storico={movimenti.filter((m) => m.productId === mov.p.id)}
          onClose={() => setMov(null)}
          onDone={async (tipo, qty, causale, rif) => {
            try {
              const dopo = await registraMovimento(updateProduct, mov.p, tipo, qty, causale, rif);
              vib(10);
              toast(`Giacenza aggiornata: ${dopo.toLocaleString('it-IT')} ${mov.p.unit || 'pz'}`);
              setMov(null);
            } catch (e) {
              toast((e as Error).message);
            }
          }}
        />
      )}
    </>
  );
};

const CAUSALI: Record<Movimento['tipo'], string[]> = {
  carico: ['Acquisto da fornitore', 'Reso da cliente', 'Inventario'],
  scarico: ['Vendita', 'Merce danneggiata', 'Uso interno', 'Omaggio'],
  rettifica: ['Inventario'],
};

const MovimentoSheet: React.FC<{
  p: Product;
  tipo: Movimento['tipo'];
  storico: Movimento[];
  onClose: () => void;
  onDone: (tipo: Movimento['tipo'], qty: number, causale: string, rif: string) => void;
}> = ({ p, tipo: t0, storico, onClose, onDone }) => {
  const [tipo, setTipo] = useState(t0);
  const [qty, setQty] = useState('');
  const [causale, setCausale] = useState(CAUSALI[t0][0]);
  const [rif, setRif] = useState('');
  const [busy, setBusy] = useState(false);
  const v = parseFloat(qty.replace(',', '.'));
  const prima = p.stock ?? 0;
  const dopo = isNaN(v) ? prima : tipo === 'carico' ? prima + v : tipo === 'scarico' ? prima - v : v;
  const ok = !isNaN(v) && (tipo === 'rettifica' ? v >= 0 : v > 0);
  return (
    <Sheet
      title="Movimento di magazzino"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="a-btn a-gh" onClick={onClose}>Annulla</button>
          <button
            type="button"
            className="a-btn a-prim"
            disabled={!ok || busy}
            onClick={async () => {
              setBusy(true);
              await onDone(tipo, v, causale, rif);
              setBusy(false);
            }}
          >
            {busy ? 'Salvo…' : tipo === 'carico' ? 'Registra carico' : tipo === 'scarico' ? 'Registra scarico' : 'Correggi giacenza'}
          </button>
        </>
      }
    >
      <div className="a-mhead">
        <span className="a-mth a-mth-l">{hasProductImage(p) ? <img src={p.image} alt="" referrerPolicy="no-referrer" /> : <Ic n="package" s={22} />}</span>
        <span><b>{p.name}</b><small>{[p.code, `giacenza attuale ${prima.toLocaleString('it-IT')} ${p.unit || 'pz'}`].filter(Boolean).join(' · ')}</small></span>
      </div>
      <div className="a-seg2 a-segfull">
        {(['carico', 'scarico', 'rettifica'] as const).map((x) => (
          <button key={x} type="button" className={tipo === x ? 'a-on' : ''} onClick={() => { setTipo(x); setCausale(CAUSALI[x][0]); vib(5); }}>
            {x === 'carico' ? 'Carico' : x === 'scarico' ? 'Scarico' : 'Inventario'}
          </button>
        ))}
      </div>
      <div className="a-two">
        <F label={tipo === 'rettifica' ? 'Giacenza contata' : 'Quantità'} value={qty} onChange={setQty} inputMode="decimal" placeholder="0" />
        <label className="a-fld">
          <span>Dopo il movimento</span>
          <input readOnly value={`${dopo.toLocaleString('it-IT')} ${p.unit || 'pz'}`} className={dopo < 0 ? 'a-neg' : ''} />
        </label>
      </div>
      <label className="a-fld">
        <span>Causale</span>
        <select value={causale} onChange={(e) => setCausale(e.target.value)}>
          {CAUSALI[tipo].map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <F label="Documento di riferimento (facoltativo)" value={rif} onChange={setRif} placeholder="es. fattura fornitore n. 128" />
      {storico.length > 0 && (
        <div className="a-grp">
          <div className="a-grph"><b>Storico di questo articolo</b></div>
          {storico.slice(0, 12).map((m) => (
            <div key={m.id} className="a-row a-row-s">
              <span className="a-tx"><b>{m.causale}</b><small>{[dataIt(m.data), m.docRef].filter(Boolean).join(' · ')}</small></span>
              <span className={`a-amt a-mq-${m.tipo}`}>{m.prima} → {m.dopo}</span>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
};
