import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAdmin } from '../../../context/AdminContext';
import { Product, Subcategory } from '../../../types';
import { hasProductImage } from '../../../utils/imageFirst';
import { eur, vib } from '../../Icona';
import { xpIco } from './icone';

/*
 * Prodotti in stile Esplora risorse: albero delle categorie a sinistra, elenco a destra.
 * Un prodotto si sposta trascinandolo dalla maniglia (mouse, dito o penna) su una cartella:
 * cambia solo categoria e sottocategoria, e il fumetto permette di annullare.
 */

const PAGE = 80;
const fmtN = (n: number) => n.toLocaleString('it-IT');
const Ico: React.FC<{ n: string; s?: number; className?: string }> = ({ n, s = 16, className }) => (
  <span className={`x-ic ${className || ''}`} style={{ width: s, height: s }} dangerouslySetInnerHTML={{ __html: xpIco(n) }} />
);
const isLow = (p: Product) => p.stock > 0 && p.stock < ((p.lowStockThreshold ?? 0) > 0 ? (p.lowStockThreshold as number) : 20);

type Drop = { cat: string; sub: string | null; nome: string };

export const ProdottiXP: React.FC<{
  q: string;
  setQ: (s: string) => void;
  onNew: () => void;
  toast: (t: string) => void;
  renderSheet: (p: Product, close: () => void, onSaved: (t: string) => void) => React.ReactNode;
}> = ({ q, setQ, onNew, toast, renderSheet }) => {
  const { productsList, categoriesList, subcategoriesList, updateProduct, isModeratore: moderatore } = useAdmin();
  const [sel, setSel] = useState<{ cat: string; sub: string | null }>({ cat: '', sub: null });
  const [aperte, setAperte] = useState<Set<string>>(new Set());
  const [f, setF] = useState('Tutti');
  const [vista, setVista] = useState<'det' | 'ico'>('det');
  const [n, setN] = useState(PAGE);
  const [edit, setEdit] = useState<Product | null>(null);
  const [annulla, setAnnulla] = useState<{ testo: string; prima: Product } | null>(null);
  const annT = useRef(0);
  useEffect(() => setN(PAGE), [q, f, sel]);

  const subs = useMemo(() => {
    const figli = new Map<string, Subcategory[]>();
    subcategoriesList.forEach((s) => {
      const k = s.parentSubcategoryId ? 's:' + s.parentSubcategoryId : 'c:' + s.categoryId;
      const a = figli.get(k) || []; a.push(s); figli.set(k, a);
    });
    figli.forEach((a) => a.sort((x, y) => (x.sortOrder ?? 0) - (y.sortOrder ?? 0) || x.name.localeCompare(y.name)));
    return figli;
  }, [subcategoriesList]);
  const conta = useMemo(() => {
    const m = new Map<string, number>();
    const add = (k: string | null | undefined) => { if (k) m.set(k, (m.get(k) || 0) + 1); };
    productsList.forEach((p) => {
      add('c:' + p.categoryId);
      add(p.subCategoryId ? 's:' + p.subCategoryId : null);
      if (p.subSubCategoryId && p.subSubCategoryId !== p.subCategoryId) add('s:' + p.subSubCategoryId);
    });
    return m;
  }, [productsList]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = productsList;
    if (sel.cat) l = l.filter((p) => p.categoryId === sel.cat);
    if (sel.sub) l = l.filter((p) => p.subcategoryId === sel.sub || p.subCategoryId === sel.sub || p.subSubCategoryId === sel.sub);
    if (s) l = l.filter((p) => [p.name, p.code, p.category, p.subCategoryName, p.subSubCategoryName].some((x) => (x || '').toLowerCase().includes(s)));
    if (f === 'In offerta') l = l.filter((p) => p.isOffer);
    if (f === 'Poche scorte') l = l.filter((p) => p.stock <= 0 || isLow(p));
    if (f === 'Senza foto') l = l.filter((p) => !hasProductImage(p));
    return l;
  }, [productsList, q, f, sel]);

  const toggleOffer = (p: Product) => {
    const on = !p.isOffer;
    updateProduct({ ...p, isOffer: on });
    vib(8);
    toast(on ? 'Messo in offerta del mese' : 'Tolto dalle offerte');
  };

  // ---- spostamento ----
  const sposta = (p: Product, d: Drop) => {
    const cat = categoriesList.find((c) => c.id === d.cat);
    if (!cat) return;
    if (p.categoryId === d.cat && (d.sub ? p.subcategoryId === d.sub : !p.subcategoryId)) { toast('Il prodotto è già lì'); return; }
    const prima = { ...p };
    const nuovo: Product = d.sub
      ? { ...p, categoryId: cat.id, category: cat.name, subcategoryId: d.sub }
      : { ...p, categoryId: cat.id, category: cat.name, subcategoryId: null, subCategoryId: null, subCategoryName: undefined, subSubCategoryId: null, subSubCategoryName: undefined };
    updateProduct(nuovo);
    vib(10);
    setAnnulla({ testo: `"${p.name}" ora è in ${d.nome}.`, prima });
    window.clearTimeout(annT.current);
    annT.current = window.setTimeout(() => setAnnulla(null), 7000);
  };
  const annullaSpost = () => {
    if (!annulla) return;
    updateProduct(annulla.prima);
    setAnnulla(null);
    toast('Spostamento annullato');
  };

  // trascinamento con Pointer Events (mouse, dito, penna): si parte solo dalla maniglia
  const root = useRef<HTMLDivElement>(null);
  const perK = useRef(new Map<string, Product>());
  perK.current = new Map(list.slice(0, n).map((p) => [p.id, p]));
  useEffect(() => {
    const box = root.current;
    if (!box || moderatore) return;
    type St = { p: Product; id: number; ghost: HTMLElement; t: HTMLElement | null; x: number; y: number; raf: number; hov: number };
    let d: St | null = null;
    const bersaglio = (x: number, y: number) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-drop]') as HTMLElement | null;
    const muovi = (x: number, y: number) => {
      if (!d) return;
      d.x = x; d.y = y; d.ghost.style.transform = `translate(${x + 12}px,${y + 12}px)`;
      const t = bersaglio(x, y);
      if (t !== d.t) {
        d.t?.classList.remove('x-drop-ok'); d.t = t; window.clearTimeout(d.hov);
        if (t) {
          t.classList.add('x-drop-ok');
          const id = t.dataset.open;
          if (id) d.hov = window.setTimeout(() => setAperte((s) => (s.has(id) ? s : new Set(s).add(id))), 650);
        }
      }
    };
    const scorri = () => {
      if (!d) return;
      const boxes = [box.closest('.xp-content') as HTMLElement | null, box.querySelector('.x-tree') as HTMLElement | null];
      boxes.forEach((c) => {
        if (!c || c.scrollHeight <= c.clientHeight) return;
        const r = c.getBoundingClientRect();
        if (d!.x < r.left || d!.x > r.right) return;
        const m = c.classList.contains('x-tree') ? 22 : 48;
        let top = r.top;
        const nav = c.querySelector(':scope > .x-nav2') as HTMLElement | null;
        if (nav && getComputedStyle(nav).position === 'sticky') top += nav.offsetHeight;
        if (d!.y < top + m && d!.y > r.top - 20) c.scrollTop -= Math.ceil((top + m - Math.max(d!.y, r.top)) / 4);
        else if (d!.y > r.bottom - m && d!.y < r.bottom + 20) c.scrollTop += Math.ceil((d!.y - (r.bottom - m)) / 4);
      });
      muovi(d.x, d.y);
      d.raf = requestAnimationFrame(scorri);
    };
    const fine = (ok: boolean) => {
      if (!d) return;
      const st = d; d = null;
      cancelAnimationFrame(st.raf); window.clearTimeout(st.hov); st.ghost.remove();
      document.body.classList.remove('x-trascino');
      st.t?.classList.remove('x-drop-ok');
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      window.removeEventListener('keydown', onKey, true);
      if (ok && st.t && st.t.dataset.cat) sposta(st.p, { cat: st.t.dataset.cat, sub: st.t.dataset.sub || null, nome: st.t.dataset.nome || '' });
    };
    const onMove = (e: PointerEvent) => { if (d && e.pointerId === d.id) { e.preventDefault(); muovi(e.clientX, e.clientY); } };
    const onUp = (e: PointerEvent) => { if (d && e.pointerId === d.id) fine(true); };
    const onCancel = (e: PointerEvent) => { if (d && e.pointerId === d.id) fine(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') fine(false); };
    const down = (e: PointerEvent) => {
      const g = (e.target as HTMLElement).closest('.x-grip') as HTMLElement | null;
      if (!g || e.button > 0 || d) return;
      const p = perK.current.get(g.dataset.k || '');
      if (!p) return;
      e.preventDefault();
      const ghost = document.createElement('div');
      ghost.className = 'x-ghost';
      const img = hasProductImage(p) ? `<img src="${p.image.replace(/"/g, '&quot;')}" alt="" referrerpolicy="no-referrer">` : `<span class="x-ic" style="width:32px;height:32px">${xpIco('package')}</span>`;
      ghost.innerHTML = `${img}<span></span>`;
      (ghost.lastChild as HTMLElement).textContent = p.name;
      document.body.appendChild(ghost);
      document.body.classList.add('x-trascino');
      d = { p, id: e.pointerId, ghost, t: null, x: e.clientX, y: e.clientY, raf: 0, hov: 0 };
      window.addEventListener('pointermove', onMove, { capture: true, passive: false });
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onCancel, true);
      window.addEventListener('keydown', onKey, true);
      muovi(e.clientX, e.clientY);
      d.raf = requestAnimationFrame(scorri);
    };
    box.addEventListener('pointerdown', down);
    return () => { box.removeEventListener('pointerdown', down); fine(false); };
    // sposta usa sempre i dati più recenti tramite le liste di useAdmin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moderatore, categoriesList, productsList]);

  const apriChiudi = (id: string) => setAperte((s) => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x; });
  const nodo = (s: Subcategory, liv: number): React.ReactNode => {
    const figli = subs.get('s:' + s.id) || [];
    const aperto = aperte.has('s:' + s.id);
    const on = sel.sub === s.id;
    return (
      <React.Fragment key={s.id}>
        <button type="button" className={`x-tn${on ? ' x-sel' : ''}`} style={{ paddingLeft: 4 + liv * 18 }}
          data-drop="s" data-cat={s.categoryId} data-sub={s.id} data-nome={s.name} data-open={figli.length ? 's:' + s.id : undefined}
          onClick={() => { setSel({ cat: s.categoryId, sub: s.id }); if (figli.length) apriChiudi('s:' + s.id); }}>
          <i className={`x-pm${figli.length ? '' : ' x-no'}`}>{figli.length ? (aperto ? '−' : '+') : ''}</i>
          <Ico n="folder" /><span className="x-n">{s.name}</span><small>{fmtN(conta.get('s:' + s.id) || 0)}</small>
        </button>
        {aperto && figli.map((c) => nodo(c, liv + 1))}
      </React.Fragment>
    );
  };

  const vis = list.slice(0, n);
  return (
    <div className="x-prod" ref={root}>
      <div className="x-split">
        <div>
          <div className="x-tree" role="tree" aria-label="Categorie">
            <button type="button" className={`x-tn${!sel.cat ? ' x-sel' : ''}`} onClick={() => setSel({ cat: '', sub: null })}>
              <i className="x-pm x-no" /><Ico n="package" /><span className="x-n">Tutto il catalogo</span><small>{fmtN(productsList.length)}</small>
            </button>
            {categoriesList.map((c) => {
              const aperto = aperte.has('c:' + c.id);
              const figli = subs.get('c:' + c.id) || [];
              return (
                <React.Fragment key={c.id}>
                  <button type="button" className={`x-tn${sel.cat === c.id && !sel.sub ? ' x-sel' : ''}`}
                    data-drop="c" data-cat={c.id} data-nome={c.name} data-open={figli.length ? 'c:' + c.id : undefined}
                    onClick={() => { setSel({ cat: c.id, sub: null }); if (figli.length) apriChiudi('c:' + c.id); }}>
                    <i className={`x-pm${figli.length ? '' : ' x-no'}`}>{figli.length ? (aperto ? '−' : '+') : ''}</i>
                    <Ico n="folder" /><span className="x-n">{c.name}</span><small>{fmtN(conta.get('c:' + c.id) || 0)}</small>
                  </button>
                  {aperto && figli.map((s) => nodo(s, 1))}
                </React.Fragment>
              );
            })}
          </div>
          {!moderatore && <p className="x-note">Per spostare un prodotto trascinalo dalla maniglia <span className="x-grip x-demo" aria-hidden="true" /> su una cartella.</p>}
        </div>
        <div>
          <div className="x-lvbar">
            <input id="a-pq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome, codice o marca" aria-label="Cerca prodotti" />
            <div className="x-lvsel">
              <select value={f} onChange={(e) => setF(e.target.value)} aria-label="Mostra">
                {['Tutti', 'In offerta', 'Poche scorte', 'Senza foto'].map((x) => <option key={x}>{x}</option>)}
              </select>
              <select value={vista} onChange={(e) => setVista(e.target.value as 'det' | 'ico')} aria-label="Visualizza">
                <option value="det">Vista: Dettagli</option><option value="ico">Vista: Icone</option>
              </select>
              <span className="x-muted">{fmtN(list.length)} prodotti</span>
              {!moderatore && <button type="button" className="x-btn x-pri" onClick={onNew}><Ico n="plus" />Nuovo prodotto</button>}
            </div>
          </div>
          {vista === 'det' ? (
            <div className="x-lv">
              <table className="x-lt">
                <thead><tr>
                  {!moderatore && <th className="x-thg" />}<th className="x-thi" /><th>Prodotto</th><th className="x-hm">Categoria</th><th className="x-hm">Sottocategoria</th><th className="x-r x-tp">Prezzo</th><th className="x-r x-hm">Giacenza</th><th className="x-hm">In offerta</th>
                </tr></thead>
                <tbody>
                  {vis.map((p) => (
                    <tr key={p.id} className="x-row" tabIndex={0} onClick={() => setEdit(p)} onKeyDown={(e) => e.key === 'Enter' && setEdit(p)}>
                      {!moderatore && <td className="x-tdg"><span className="x-grip" data-k={p.id} role="button" aria-label={`Sposta ${p.name}`} title="Trascina per spostare" onClick={(e) => e.stopPropagation()} /></td>}
                      <td className="x-th">{hasProductImage(p) ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ico n="package" s={30} />}</td>
                      <td><b>{p.name}</b>{p.code ? <small className="x-muted x-blk">{p.code}</small> : null}</td>
                      <td className="x-hm x-muted">{p.category}</td>
                      <td className="x-hm x-muted">{[p.subCategoryName, p.subSubCategoryName].filter(Boolean).join(' › ')}</td>
                      <td className="x-r">{p.originalPrice && p.originalPrice > p.price ? <s className="x-muted">{eur(p.originalPrice)}</s> : null} <b>{eur(p.price)}</b></td>
                      <td className={`x-r x-hm${p.stock <= 0 ? ' x-out' : isLow(p) ? ' x-low' : ''}`}>{p.stock <= 0 ? 'Esaurito' : `${fmtN(p.stock)} ${p.unit || 'pz'}`}</td>
                      <td className="x-hm">
                        <span className={`a-tg${p.isOffer ? ' a-on' : ''}`} role="switch" aria-checked={!!p.isOffer} aria-label="In offerta del mese" tabIndex={0}
                          onClick={(e) => { e.stopPropagation(); toggleOffer(p); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggleOffer(p); } }} />
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && <tr><td colSpan={8} className="x-empty">Nessun prodotto trovato.</td></tr>}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="x-lv"><div className="x-icons">
              {vis.map((p) => (
                <div key={p.id} className="x-icn" role="button" tabIndex={0} onClick={() => setEdit(p)} onKeyDown={(e) => e.key === 'Enter' && setEdit(p)}>
                  {!moderatore && <span className="x-grip" data-k={p.id} aria-label={`Sposta ${p.name}`} role="button" onClick={(e) => e.stopPropagation()} />}
                  {hasProductImage(p) ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ico n="package" s={72} />}
                  <span>{p.name}</span><b>{eur(p.price)}</b>
                </div>
              ))}
              {list.length === 0 && <div className="x-empty">Nessun prodotto trovato.</div>}
            </div></div>
          )}
          {list.length > n && (
            <div className="x-pager"><span>{fmtN(n)} di {fmtN(list.length)}</span><button type="button" className="x-btn" onClick={() => setN((x) => x + PAGE)}>Mostra altri prodotti</button></div>
          )}
        </div>
      </div>
      {annulla && (
        <div className="x-balloon" role="status">
          <b><Ico n="ok" />Prodotto spostato</b>{annulla.testo}
          <div className="x-bact"><button type="button" className="x-btn" onClick={annullaSpost}>Annulla</button></div>
        </div>
      )}
      {edit && renderSheet(edit, () => setEdit(null), (t) => { setEdit(null); toast(t); })}
    </div>
  );
};
