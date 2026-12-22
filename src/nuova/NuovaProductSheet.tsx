import React, { useEffect, useRef, useState } from 'react';
import { Product } from '../types';
import { useAdmin } from '../context/AdminContext';
import { useCloseOnBack } from '../utils/useCloseOnBack';
import { AdminImageFinderButton } from '../components/AdminImageFinderButton';
import { AdminRemoveBgButton } from '../components/AdminRemoveBgButton';
import { ShareProductButton } from '../components/ShareProductButton';
import { PLACEHOLDER_IMAGE } from '../utils/imageRepair';
import { Ic, Bi, vib, eur } from './Icona';
import { flyToCart, toast, burst } from './fx';

/** d descrizione, p caratteristiche, c confezione, m composizione (alimenti animali), i ingredienti, w avvertenze */
type Scheda = {
  d: string;
  p: [string, string][];
  c: [string, string][];
  m?: [string, string][];
  i?: string;
  w?: string;
};
const schedeCache: Record<string, Promise<Record<string, Scheda>>> = {};
/** Descrizione e specifiche già pronte per gli articoli che non le hanno salvate nel database
 *  (file in /nuova/schede/, divisi per le prime due lettere dell'id). */
function caricaScheda(id: string): Promise<Scheda | null> {
  const k = (id || '').slice(0, 2).toLowerCase();
  if (!/^[0-9a-f]{2}$/.test(k)) return Promise.resolve(null);
  if (!schedeCache[k]) {
    schedeCache[k] = fetch(`/nuova/schede/${k}.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => {
        delete schedeCache[k];
        return {};
      });
  }
  return schedeCache[k].then((m) => m[id] || null);
}

export interface NuovaProductSheetProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  isCompared?: boolean;
  onToggleCompare?: (productId: string) => void;
  onOpenRestockAnalysis?: (focusProductId?: string) => void;
  onEditProduct?: (product: Product) => void;
}

/**
 * Scheda prodotto della grafica nuova: sul telefono sale dal basso (si chiude
 * anche trascinandola giù), sul computer è una finestra a due colonne.
 * Stesse funzioni della scheda classica: preferiti, confronto, riordino,
 * condividi, modifica (admin), quantità e aggiunta al carrello.
 */
export const NuovaProductSheet: React.FC<NuovaProductSheetProps> = ({
  product,
  onClose,
  onAddToCart,
  isFavorite,
  onToggleFavorite,
  isCompared = false,
  onToggleCompare,
  onOpenRestockAnalysis,
  onEditProduct,
}) => {
  const { isBusinessCustomer, vatFactor, vatPercent, minimumOrderEur } = useAdmin();
  const open = !!product;
  useCloseOnBack(open, onClose);
  // tengo l'ultimo prodotto mentre la scheda scende, così non sparisce di colpo
  const [shown, setShown] = useState<Product | null>(product);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [drag, setDrag] = useState(0);
  const y0 = useRef<number | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const heartRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [extra, setExtra] = useState<Scheda | null>(null);

  useEffect(() => {
    if (product) {
      setShown(product);
      setQty(1);
      setAdded(false);
      bodyRef.current?.scrollTo({ top: 0 });
    }
  }, [product]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const p = product || shown;
  const pid = p?.id || '';
  const haDati = !!(p?.description?.trim() || p?.specs?.prod?.length || p?.specs?.conf?.length);
  useEffect(() => {
    setExtra(null);
    if (!pid || haDati) return;
    let vivo = true;
    caricaScheda(pid).then((x) => {
      if (vivo) setExtra(x);
    });
    return () => {
      vivo = false;
    };
  }, [pid, haDati]);
  if (!p) return null;
  // packageQty: testo (es. "Confezione da 50 pezzi", "Al kg") oppure un numero = pezzi per cartone del fornitore
  const pq = String(p.packageQty || '').trim();
  const u = p.unit || 'pz';
  const prezzoPer = pq && !/^\d+$/.test(pq) ? pq : u === 'pz' ? '1 pezzo' : u === 'kg' ? '1 kg' : `1 ${u}`;
  const descrizione = p.description?.trim() || extra?.d || '';
  const caratt = p.specs?.prod?.length ? p.specs.prod : extra?.p || [];
  const cartone = p.specs?.conf?.length ? p.specs.conf : extra?.c || [];

  const f = isBusinessCustomer ? vatFactor : 1;
  const unit = p.price * f;
  const total = unit * qty;
  const old = p.originalPrice && p.originalPrice > p.price ? p.originalPrice * f : 0;
  const img = p.image || PLACEHOLDER_IMAGE;
  const tag = p.isOffer || p.discountPercent || old ? 'Offerta' : p.isEco ? 'Eco e bio' : '';

  const add = () => {
    if (p.supplierMissing) return;
    vib(12);
    flyToCart(imgRef.current);
    onAddToCart(p, qty);
    toast(qty > 1 ? `${qty} pezzi aggiunti al carrello` : 'Aggiunto al carrello', img);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className={`n-ov n-pd-wrap${open ? ' on' : ''}`} aria-hidden={!open}>
      <div className="n-pd-scrim" onClick={onClose} />
      <section
        className="n-pd"
        role="dialog"
        aria-modal="true"
        aria-label={p.name}
        style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
      >
        <div
          className="n-pd-grab"
          onTouchStart={(e) => (y0.current = e.touches[0].clientY)}
          onTouchMove={(e) => y0.current != null && setDrag(Math.max(0, e.touches[0].clientY - y0.current))}
          onTouchEnd={() => {
            if (drag > 90) onClose();
            setDrag(0);
            y0.current = null;
          }}
        >
          <i />
          <div className="n-pd-head">
            <h3>Scheda prodotto</h3>
            <button type="button" className="n-pd-x" onClick={onClose} aria-label="Chiudi">
              <Ic n="x" s={18} />
            </button>
          </div>
        </div>

        <div className="n-pd-body" ref={bodyRef}>
          <div className="n-pd-cols">
            <div className="n-pd-stage">
              <img ref={imgRef} data-autozoom src={img} alt={p.name} referrerPolicy="no-referrer" />
              {p.discountPercent ? <span className="n-tag sale">-{p.discountPercent}%</span> : old ? <span className="n-tag">Offerta</span> : null}
              <AdminImageFinderButton product={p} className="bottom-3 left-3" />
              <AdminRemoveBgButton product={p} className="bottom-3 right-3" />
            </div>

            <div className="n-pd-info">
              <p className="n-pd-cat">{p.category}{tag ? ` · ${tag}` : ''}</p>
              <h2>{p.name}</h2>
              <div className="n-pd-price">
                <p className="big">
                  {eur(unit)}<span>/{p.unit || 'pz'}</span>
                </p>
                {p.supplierMissing ? (
                  <p className="n-pd-stock n-pd-na">
                    <i />
                    Non disponibile
                  </p>
                ) : (
                  <p className="n-pd-stock">
                    <i />
                    Disponibile
                  </p>
                )}
              </div>

              {onEditProduct && (
                <button type="button" className="n-pd-edit" onClick={() => { onEditProduct(p); onClose(); }}>
                  <Ic n="edit" s={16} /> Modifica prodotto (solo admin)
                </button>
              )}

              <div className="n-specs">
                {p.specs?.format ? <div><small>Formato</small><b>{p.specs.format}</b></div> : null}
                <div><small>Prezzo per</small><b>{prezzoPer}</b></div>
                <div><small>Disponibilità</small><b>{p.supplierMissing ? 'Non disponibile' : 'In magazzino'}</b></div>
              </div>

              {descrizione ? (
                <>
                  <h4 className="n-pd-sec"><Ic n="doc" s={18} /> Descrizione</h4>
                  <p className="n-pd-desc">{descrizione}</p>
                </>
              ) : null}
              {caratt.length ? (
                <>
                  <h4 className="n-pd-sec"><Ic n="sliders" s={18} /> Caratteristiche del prodotto</h4>
                  <div className="n-specs wide">
                    {caratt.map(([k, v], i) => (
                      <div key={i}><small>{k}</small><b>{v}</b></div>
                    ))}
                  </div>
                </>
              ) : null}
              {cartone.length ? (
                <>
                  <h4 className="n-pd-sec"><Ic n="package" s={18} /> Confezione e cartone</h4>
                  <div className="n-specs wide tre">
                    {cartone.map(([k, v], i) => (
                      <div key={i}><small>{k}</small><b>{v}</b></div>
                    ))}
                  </div>
                </>
              ) : null}

              {extra && (extra.i || extra.m?.length || extra.w) ? (
                <div className="n-pd-more">
                  {extra.m?.length ? (
                    <details>
                      <summary>Composizione <Ic n="chev" s={16} /></summary>
                      {extra.m.map(([k, v], i) => <p key={i}><b>{k}</b> {v}</p>)}
                    </details>
                  ) : null}
                  {extra.i ? (
                    <details>
                      <summary>Ingredienti <Ic n="chev" s={16} /></summary>
                      <p>{extra.i}</p>
                    </details>
                  ) : null}
                  {extra.w ? (
                    <details>
                      <summary>Avvertenze <Ic n="chev" s={16} /></summary>
                      <p>{extra.w}</p>
                    </details>
                  ) : null}
                  <small>Il produttore può aggiornare la formula: fa sempre fede l'etichetta sulla confezione.</small>
                </div>
              ) : null}

              <div className="n-dlv">
                <Bi n="truck" s={30} />
                <span>
                  <b>Consegna gratuita a Roma</b>
                  <small>Con i nostri furgoni, in 24/48 ore</small>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="n-pd-foot">
          {!p.supplierMissing && (
            <div className="n-qty">
              <button type="button" onClick={() => { setQty((q) => Math.max(1, q - 1)); vib(5); }} aria-label="Meno">
                <Ic n="minus" s={18} />
              </button>
              <b>{qty}</b>
              <button type="button" onClick={() => { setQty((q) => q + 1); vib(5); }} aria-label="Più">
                <Ic n="plus" s={18} />
              </button>
            </div>
          )}
          <button type="button" className={`n-btn ${added ? 'ok' : 'dark'} n-pd-add`} onClick={add} disabled={!!p.supplierMissing}>
            {p.supplierMissing ? (
              <>Non disponibile al momento</>
            ) : added ? (
              <>
                <Ic n="check" s={18} /> Aggiunto
              </>
            ) : (
              <>
                <Ic n="bag" s={18} /> Aggiungi · {eur(total)}
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
};
