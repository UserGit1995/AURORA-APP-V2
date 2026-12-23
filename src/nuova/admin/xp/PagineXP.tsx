import React, { useEffect, useMemo, useState } from 'react';
import { useAdmin } from '../../../context/AdminContext';
import { Category, Product, Subcategory } from '../../../types';
import { hasProductImage, isSupplierImage } from '../../../utils/imageFirst';
import { ProductImageUploader } from '../../../components/ProductImageUploader';
import { Flyer, fetchAllFlyers, updateFlyer, deleteFlyer, shortDate } from '../../../services/flyers';
import {
  CustomizationRequestRow, CustomizationStatus, PackagingPriceRow, PRODUCT_TYPE_LABELS, STATUS_LABELS,
  fetchPackagingPrices, listCustomizationRequests, savePackagingPrice, updateCustomizationStatus,
} from '../../../services/customization';
import { PACKAGING_CATALOG } from '../../../lib/packagingCatalog';
import { SKINS } from '../../../skin/skins';
import { getLastBackupDate, runFullDatabaseBackup, runImagesBackup } from '../../../services/backup';
import { Ico, useStrumenti } from './ShellXP';
import { Azioni, Box, Btn, Finestra, Form, Lista, Pbar, Schede, Stato, Tiles, eur, nf } from './kit';

/* Le altre pagine del pannello, come nell'artefatto. Gli strumenti più lunghi di prima
   (caricamento volantino, nuova offerta, ricerca immagini, ripristino…) si aprono in una finestra. */

type T = { toast: (t: string) => void };
const waLink = (tel?: string) => {
  let n = (tel || '').replace(/\D/g, '');
  if (!n) return '';
  if (n.startsWith('00')) n = n.slice(2);
  if (n.length <= 10) n = '39' + n;
  return `https://wa.me/${n}`;
};

/* ---------------- Categorie ---------------- */
export const CategorieXP: React.FC<T> = ({ toast }) => {
  const { categoriesList, subcategoriesList, productsList, updateCategory, addCategory, deleteCategory } = useAdmin();
  const [ed, setEd] = useState<Partial<Category> | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const nProd = useMemo(() => { const m = new Map<string, number>(); productsList.forEach((p) => m.set(p.categoryId, (m.get(p.categoryId) || 0) + 1)); return m; }, [productsList]);
  const nSub = useMemo(() => { const m = new Map<string, number>(); subcategoriesList.forEach((s) => m.set(s.categoryId, (m.get(s.categoryId) || 0) + 1)); return m; }, [subcategoriesList]);
  const salva = () => {
    if (!ed || !(ed.name || '').trim()) { toast('Scrivi il nome della categoria'); return; }
    if (ed.id) { const c = categoriesList.find((x) => x.id === ed.id); if (c) updateCategory({ ...c, name: ed.name!.trim(), description: ed.description || '', image: ed.image || c.image }); toast('Categoria salvata'); }
    else { addCategory({ name: ed.name!.trim(), description: ed.description || '', image: ed.image || '/logo-login.png', count: '0 prodotti', countNumber: 0 }); toast('Categoria creata'); }
    setEd(null);
  };
  const elimina = (c: Category) => { if (window.confirm(`Eliminare la categoria "${c.name}"?`)) { deleteCategory(c.id); setSel(null); toast('Categoria eliminata'); } };
  const cur = categoriesList.find((c) => c.id === sel);
  return (
    <>
      <Azioni>
        <Btn ic="plus" pri onClick={() => setEd({ name: '', description: '', image: '' })}>Nuova categoria</Btn>
        <Btn ic="edit" disabled={!cur} onClick={() => cur && setEd({ ...cur })}>Modifica</Btn>
        <Btn ic="del" disabled={!cur} onClick={() => cur && elimina(cur)}>Elimina</Btn>
      </Azioni>
      <Lista<Category> rows={categoriesList} k={(c) => c.id} sel={sel} onSel={(c) => setSel(c.id)} onOpen={(c) => setEd({ ...c })} cols={[
        { t: '', th: true, w: 46, h: (c) => (c.image && !/logo-login/.test(c.image) ? <img src={c.image} alt="" loading="lazy" /> : <Ico n="folder" s={30} />) },
        { t: 'Categoria', v: (c) => c.name.toLowerCase(), h: (c) => <><b>{c.name}</b>{c.description ? <><br /><span className="x-muted">{c.description}</span></> : null}</> },
        { t: 'Prodotti', r: true, w: 90, v: (c) => nProd.get(c.id) || 0, h: (c) => nf(nProd.get(c.id) || 0) },
        { t: 'Sottocategorie', r: true, hm: true, w: 120, v: (c) => nSub.get(c.id) || 0, h: (c) => nf(nSub.get(c.id) || 0) },
      ]} />
      <p className="x-note" style={{ marginTop: 8 }}>Fai doppio clic su una categoria per rinominarla o cambiarne l'immagine.</p>
      {ed && (
        <Finestra titolo={ed.id ? 'Modifica categoria' : 'Nuova categoria'} ic="folder" onClose={() => setEd(null)} piedi={<><Btn pri onClick={salva}>OK</Btn><Btn onClick={() => setEd(null)}>Annulla</Btn></>}>
          <Form w={110}>
            <label>Nome</label><input autoFocus value={ed.name || ''} onChange={(e) => setEd({ ...ed, name: e.target.value })} placeholder="es. Disinfezione ospedaliera" />
            <label>Descrizione</label><input value={ed.description || ''} onChange={(e) => setEd({ ...ed, description: e.target.value })} placeholder="Descrizione breve" />
          </Form>
          <div className="x-uploader" style={{ marginTop: 10 }}>
            <ProductImageUploader currentImage={ed.image || '/logo-login.png'} onImageChange={(img) => setEd((x) => (x ? { ...x, image: img } : x))} />
          </div>
        </Finestra>
      )}
    </>
  );
};

/* ---------------- Sottocategorie ---------------- */
export const SottocategorieXP: React.FC<T> = () => {
  const { categoriesList, subcategoriesList, productsList } = useAdmin();
  const apri = useStrumenti();
  const [open, setOpen] = useState<Set<string>>(() => new Set(categoriesList[0] ? [categoriesList[0].id] : []));
  const [openS, setOpenS] = useState<Set<string>>(new Set());
  const nP = useMemo(() => {
    const m = new Map<string, number>();
    productsList.forEach((p) => { [p.categoryId, p.subcategoryId, (p as Product & { subCategoryId?: string }).subCategoryId].forEach((k) => { if (k) m.set(k, (m.get(k) || 0) + 1); }); });
    return m;
  }, [productsList]);
  const figli = (cat: string, par: string | null) => subcategoriesList.filter((s) => s.categoryId === cat && (s.parentSubcategoryId || null) === par).sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name));
  const tog = (set: Set<string>, k: string, f: (s: Set<string>) => void) => { const n = new Set(set); if (n.has(k)) n.delete(k); else n.add(k); f(n); };
  const nP2 = (s: Subcategory) => nP.get(s.id) || 0;
  return (
    <>
      <Azioni><Btn ic="edit" pri onClick={() => apri('Gestisci sottocategorie e marche')}>Gestisci sottocategorie</Btn></Azioni>
      <div className="x-tree x-treebig">
        {categoriesList.map((c) => {
          const o = open.has(c.id), l1 = figli(c.id, null);
          return (
            <React.Fragment key={c.id}>
              <button type="button" className="x-tn" onClick={() => tog(open, c.id, setOpen)}>
                <i className={`x-pm${l1.length ? '' : ' x-no'}`}>{l1.length ? (o ? '−' : '+') : ''}</i><Ico n="folder" /><span className="x-n"><b>{c.name}</b></span><small>{l1.length} tipologie · {nf(nP.get(c.id) || 0)} prodotti</small>
              </button>
              {o && l1.map((s) => {
                const l2 = figli(c.id, s.id), os = openS.has(s.id);
                return (
                  <React.Fragment key={s.id}>
                    <button type="button" className="x-tn" style={{ paddingLeft: 22 }} onClick={() => tog(openS, s.id, setOpenS)}>
                      <i className={`x-pm${l2.length ? '' : ' x-no'}`}>{l2.length ? (os ? '−' : '+') : ''}</i><Ico n="folder" /><span className="x-n">{s.name}{!s.active ? <span className="x-muted"> (nascosta)</span> : null}</span><small>{l2.length ? `${l2.length} sezioni · ` : ''}{nf(nP2(s))} prodotti</small>
                    </button>
                    {os && l2.map((t) => (
                      <div key={t.id} className="x-tn" style={{ paddingLeft: 46 }}><i className="x-pm x-no" /><Ico n="folder" /><span className="x-n">{t.name}</span><small>{nf(nP2(t))} prodotti</small></div>
                    ))}
                  </React.Fragment>
                );
              })}
            </React.Fragment>
          );
        })}
      </div>
      <p className="x-note" style={{ marginTop: 8 }}>Tocca una cartella per aprirla. Per creare, rinominare, mettere il logo o eliminare usa «Gestisci sottocategorie».</p>
    </>
  );
};

/* ---------------- Offerte a tempo ---------------- */
const statoOfferta = (o: NonNullable<Product['flashOffer']>, on: boolean): ['g' | 'y' | 'r' | 'b' | 'x', string] => {
  const now = Date.now(), s = new Date(o.startAt).getTime(), e = new Date(o.endAt).getTime();
  if (!on || !o.active) return ['x', 'Spenta'];
  if (now < s) return ['b', 'Programmata'];
  if (now > e) return ['x', 'Finita'];
  return ['g', 'In corso'];
};
const dt = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
export const OfferteXP: React.FC<T> = ({ toast }) => {
  const { baseProductsList, flashOffersEnabled, setFlashOffersEnabled } = useAdmin();
  const apri = useStrumenti();
  const [f, setF] = useState('tutte');
  const off = useMemo(() => baseProductsList.filter((p) => p.flashOffer).sort((a, b) => new Date(b.flashOffer!.startAt).getTime() - new Date(a.flashOffer!.startAt).getTime()), [baseProductsList]);
  const righe = off.filter((p) => f === 'tutte' || statoOfferta(p.flashOffer!, flashOffersEnabled)[1] === f);
  return (
    <>
      <Azioni>
        <Btn ic="plus" pri onClick={() => apri('Nuova offerta a tempo')}>Nuova offerta</Btn>
        <Btn ic="sliders" onClick={() => apri('Offerte a tempo e box «Offerte del mese»')}>Box in home</Btn>
      </Azioni>
      <Box t="Offerte a tempo">
        <label className="x-chk"><input type="checkbox" checked={flashOffersEnabled} onChange={(e) => { setFlashOffersEnabled(e.target.checked); toast(e.target.checked ? 'Offerte a tempo accese' : 'Offerte a tempo spente: i clienti non le vedono'); }} /> Mostra le offerte a tempo ai clienti</label>
      </Box>
      <Schede items={['tutte', 'In corso', 'Programmata', 'Finita', 'Spenta'].map((k) => ({ k, t: `${k === 'tutte' ? 'Tutte' : k} (${k === 'tutte' ? off.length : off.filter((p) => statoOfferta(p.flashOffer!, flashOffersEnabled)[1] === k).length})` }))} value={f} onPick={setF}>
        <Lista<Product> rows={righe} k={(p) => p.id} onOpen={() => apri('Offerte a tempo')} vuoto="Nessuna offerta: premi «Nuova offerta»." cols={[
          { t: '', th: true, w: 46, h: (p) => (hasProductImage(p) ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ico n="package" s={30} />) },
          { t: 'Prodotto', v: (p) => p.name.toLowerCase(), h: (p) => p.name },
          { t: 'Prezzo', r: true, hm: true, w: 90, h: (p) => <s className="x-muted">{eur(p.price)}</s> },
          { t: 'In offerta', r: true, w: 90, h: (p) => <><b>{eur(p.flashOffer!.price)}</b><span className="x-tel x-muted"><s>{eur(p.price)}</s></span></> },
          { t: 'Dal', hm: true, w: 120, v: (p) => p.flashOffer!.startAt, h: (p) => dt(p.flashOffer!.startAt) },
          { t: 'Al', hm: true, w: 120, v: (p) => p.flashOffer!.endAt, h: (p) => dt(p.flashOffer!.endAt) },
          { t: 'Stato', w: 120, h: (p) => { const [c, t] = statoOfferta(p.flashOffer!, flashOffersEnabled); return <Stato c={c}>{t}</Stato>; } },
        ]} />
      </Schede>
      <p className="x-note" style={{ marginTop: 8 }}>Doppio clic su un'offerta per modificarla o toglierla.</p>
    </>
  );
};

/* ---------------- Volantino ---------------- */
export const VolantinoXP: React.FC<T> = ({ toast }) => {
  const apri = useStrumenti();
  const [l, setL] = useState<Flyer[] | null>(null);
  const [err, setErr] = useState('');
  const carica = async () => { const r = await fetchAllFlyers(); setL(r.flyers); setErr(r.error || ''); };
  useEffect(() => { carica(); }, []);
  const cambia = async (f: Flyer) => { try { await updateFlyer(f.id, { active: !f.active }); toast(f.active ? 'Volantino nascosto' : 'Volantino visibile nel sito'); carica(); } catch (e) { toast((e as Error).message); } };
  const elimina = async (f: Flyer) => { if (!window.confirm(`Eliminare il volantino "${f.title}" e le sue pagine?`)) return; try { await deleteFlyer(f); toast('Volantino eliminato'); carica(); } catch (e) { toast((e as Error).message); } };
  const visibile = (l || []).filter((x) => x.active).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.id;
  return (
    <>
      <Azioni>
        <Btn ic="plus" pri onClick={() => apri('Carica un nuovo volantino')}>Carica volantino</Btn>
        <Btn ic="refresh" onClick={carica}>Aggiorna</Btn>
      </Azioni>
      {err && <div className="x-note x-warnbox">{err}</div>}
      {!l && <p className="x-note">Caricamento…</p>}
      {l && !l.length && <p className="x-note">Nessun volantino caricato: premi «Carica volantino».</p>}
      <div className="x-flyers">
        {(l || []).map((f) => (
          <div key={f.id} className="x-flyer">
            {f.pages[0] ? <img src={f.pages[0]} alt="" loading="lazy" /> : <Ico n="book" s={72} />}
            <b>{f.title}</b>
            <small>{f.pages.length} pagine{f.validFrom || f.validTo ? ` · ${shortDate(f.validFrom)} – ${shortDate(f.validTo)}` : ''}</small>
            <span>{f.id === visibile ? <Stato c="g">Visibile nel sito</Stato> : f.active ? <Stato c="y">Attivo, non in home</Stato> : <Stato c="x">Nascosto</Stato>}</span>
            <span className="x-acts" style={{ justifyContent: 'center' }}>
              <Btn onClick={() => cambia(f)}>{f.active ? 'Nascondi' : 'Mostra'}</Btn>
              <Btn ic="del" onClick={() => elimina(f)}>Elimina</Btn>
            </span>
          </div>
        ))}
      </div>
      <p className="x-note">In home viene mostrato il volantino più recente tra quelli visibili.</p>
    </>
  );
};

/* ---------------- Immagini prodotti ---------------- */
const esterna = (u?: string) => !!u && /^https?:\/\//i.test(u) && !/\.supabase\.co\/storage\//i.test(u);
export const ImmaginiXP: React.FC<T & { go: (t: string) => void }> = ({ go }) => {
  const { productsList } = useAdmin();
  const apri = useStrumenti();
  const [f, setF] = useState('con');
  const con = productsList.filter(hasProductImage);
  const senza = productsList.filter((p) => !hasProductImage(p));
  const fuori = productsList.filter((p) => isSupplierImage(p.image) || esterna(p.image));
  const [n, setN] = useState(80);
  const l = f === 'con' ? con : senza;
  return (
    <>
      <Azioni>
        <Btn ic="search" pri onClick={() => apri('Trova, controlla e importa immagini')}>Trova immagini mancanti</Btn>
      </Azioni>
      <Tiles items={[
        { ic: 'ok', v: nf(con.length), l: 'prodotti con foto', onClick: () => setF('con') },
        { ic: 'warn', v: nf(senza.length), l: 'prodotti senza foto', onClick: () => setF('senza') },
        { ic: 'copy', v: nf(fuori.length), l: 'foto su siti esterni', onClick: () => go('supplierphotos') },
      ]} />
      <Schede items={[{ k: 'con', t: `Foto dei prodotti (${nf(con.length)})` }, { k: 'senza', t: `Senza foto (${nf(senza.length)})` }]} value={f} onPick={(k) => { setF(k); setN(80); }} pad={false}>
        <div className="x-icons">
          {l.slice(0, n).map((p) => (
            <div key={p.id} className="x-icn" title={p.name}>
              {hasProductImage(p) ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ico n="package" s={72} />}
              <span>{p.name}</span>
            </div>
          ))}
          {!l.length && <p className="x-note" style={{ gridColumn: '1/-1', textAlign: 'center' }}>Nessun prodotto.</p>}
        </div>
        {l.length > n && <p style={{ textAlign: 'center', margin: '0 0 10px' }}><Btn onClick={() => setN(n + 120)}>Mostra altri ({nf(n)} di {nf(l.length)})</Btn></p>}
      </Schede>
    </>
  );
};

/* ---------------- Copia foto fornitore ---------------- */
export const CopiaFotoXP: React.FC<T> = () => {
  const { baseProductsList } = useAdmin();
  const apri = useStrumenti();
  const n = baseProductsList.filter((p) => isSupplierImage(p.image) || esterna(p.image)).length;
  return (
    <>
      <Azioni><Btn ic="copy" pri disabled={!n} onClick={() => apri('Copia foto fornitore')}>Avvia la copia</Btn></Azioni>
      <Box t="Copia delle foto">
        <p style={{ marginTop: 0 }}>{n ? <>Ci sono <b>{nf(n)} foto</b> ancora collegate al sito del fornitore o ad altri siti. La copia le salva nel tuo spazio, così non spariscono se il sito cambia.</> : 'Tutte le foto sono già nel tuo spazio.'}</p>
        <Pbar pct={n ? 0 : 100} />
        <p className="x-muted" style={{ marginBottom: 0 }}>{n ? 'In attesa: premi «Avvia la copia». La copia lavora una foto alla volta: lascia la finestra aperta (meglio dal computer).' : 'Niente da copiare.'}</p>
      </Box>
    </>
  );
};

/* ---------------- Richieste di personalizzazione ---------------- */
const ST_RIC: Record<string, ['g' | 'y' | 'r' | 'b' | 'x', string]> = { new: ['b', 'Nuova'], processing: ['y', 'In lavorazione'], delivered: ['g', 'Consegnata'], cancelled: ['x', 'Annullata'] };
export const RichiesteXP: React.FC<T & { onNuove?: (n: number) => void }> = ({ toast }) => {
  const apri = useStrumenti();
  const [l, setL] = useState<CustomizationRequestRow[] | null>(null);
  const [err, setErr] = useState('');
  const [f, setF] = useState('tutte');
  const carica = async () => { try { setL(await listCustomizationRequests()); setErr(''); } catch (e) { setErr((e as Error).message); setL([]); } };
  useEffect(() => { carica(); }, []);
  const cambia = async (r: CustomizationRequestRow, s: CustomizationStatus) => {
    try { await updateCustomizationStatus(r.id, s); setL((x) => (x || []).map((y) => (y.id === r.id ? { ...y, status: s } : y))); toast(`Richiesta: ${STATUS_LABELS[s]}`); }
    catch (e) { toast((e as Error).message); }
  };
  const righe = (l || []).filter((r) => f === 'tutte' || r.status === f);
  return (
    <>
      <Azioni>
        <Btn ic="refresh" onClick={carica}>Aggiorna</Btn>
        <Btn ic="sliders" onClick={() => apri('Richieste di personalizzazione (dettagli e logo)')}>Dettagli e loghi</Btn>
      </Azioni>
      {err && <div className="x-note x-warnbox">{err}</div>}
      <Schede items={['tutte', 'new', 'processing', 'delivered', 'cancelled'].map((k) => ({ k, t: `${k === 'tutte' ? 'Tutte' : STATUS_LABELS[k]} (${k === 'tutte' ? (l || []).length : (l || []).filter((r) => r.status === k).length})` }))} value={f} onPick={setF}>
        <Lista<CustomizationRequestRow> rows={righe} k={(r) => r.id} onOpen={() => apri('Richieste di personalizzazione (dettagli e logo)')} vuoto={!l ? 'Caricamento…' : 'Nessuna richiesta di personalizzazione.'} cols={[
          { t: '', th: true, w: 46, h: (r) => (r.logo_url ? <img src={r.logo_url} alt="" loading="lazy" /> : <Ico n="palette" s={30} />) },
          { t: 'Cliente', h: (r) => <><b>{r.customer_company || r.customer_name}</b><br /><span className="x-muted">{new Date(r.created_at).toLocaleDateString('it-IT')}</span><span className="x-tel x-muted">{nf(r.quantity)} pz</span></> },
          { t: 'Richiesta', hm: true, h: (r) => <>{PRODUCT_TYPE_LABELS[r.product_type] || r.product_type} · stampa {r.print_colors === 1 ? '1 colore' : `${r.print_colors} colori`}{r.notes ? <><br /><span className="x-muted">{r.notes}</span></> : null}</> },
          { t: 'Quantità', r: true, hm: true, w: 90, h: (r) => `${nf(r.quantity)} pz` },
          { t: 'Stato', w: 122, h: (r) => (
            <select value={r.status} onChange={(e) => cambia(r, e.target.value as CustomizationStatus)} onClick={(e) => e.stopPropagation()} aria-label="Stato della richiesta">
              {Object.keys(ST_RIC).map((k) => <option key={k} value={k}>{STATUS_LABELS[k]}</option>)}
            </select>) },
          { t: '', w: 108, h: (r) => { const w = waLink(r.customer_phone); return w ? <a className="x-btn x-wa" href={w} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}><img src="/nuova/pannello/social/whatsapp.png" alt="" />Rispondi</a> : <a className="x-btn" href={`mailto:${r.customer_email}`}>Email</a>; } },
        ]} />
      </Schede>
    </>
  );
};

/* ---------------- Prezzi personalizzazione ---------------- */
export const PackagingXP: React.FC<T> = ({ toast }) => {
  const [live, setLive] = useState<PackagingPriceRow[]>([]);
  const [ed, setEd] = useState<Record<string, { p: string; m: string }>>({});
  const [busy, setBusy] = useState(false);
  const carica = async () => setLive(await fetchPackagingPrices());
  useEffect(() => { carica(); }, []);
  const righe = PACKAGING_CATALOG.flatMap((c) => c.sizes.map((s) => {
    const l = live.find((x) => x.category_id === c.id && x.size_key === s.key);
    return { k: `${c.id}|${s.key}`, cat: c.id, size: s.key, nome: c.name, mis: s.label, dims: s.dims, p: l ? l.base_price_per_unit : s.basePricePerUnit, m: l ? l.moq : s.moq, mio: !!l };
  }));
  const val = (r: typeof righe[number]) => ed[r.k] || { p: String(r.p), m: String(r.m) };
  const salva = async () => {
    const cambiate = righe.filter((r) => ed[r.k] && (parseFloat(ed[r.k].p.replace(',', '.')) !== r.p || parseInt(ed[r.k].m, 10) !== r.m));
    if (!cambiate.length) { toast('Nessun prezzo cambiato'); return; }
    setBusy(true);
    for (const r of cambiate) {
      const res = await savePackagingPrice(r.cat, r.size, parseFloat(ed[r.k].p.replace(',', '.')), parseInt(ed[r.k].m, 10));
      if (!res.ok) { toast(`${r.nome} ${r.mis}: ${res.error}`); setBusy(false); return; }
    }
    setBusy(false); setEd({}); await carica();
    toast(cambiate.length === 1 ? 'Prezzo salvato' : `${cambiate.length} prezzi salvati`);
  };
  return (
    <>
      <Azioni><Btn ic="save" pri disabled={busy} onClick={salva}>{busy ? 'Salvo…' : 'Salva'}</Btn></Azioni>
      <p className="x-note">Il prezzo base di ogni misura, per unità, lo decidi tu. Sconti quantità e supplemento colori di stampa restano calcolati in automatico sopra questo prezzo nella pagina «Personalizza».</p>
      <Lista<typeof righe[number]> rows={righe} k={(r) => r.k} per={100} cols={[
        { t: 'Prodotto', h: (r) => <><b>{r.nome}</b> · {r.mis}<br /><span className="x-muted">{r.dims}{r.mio ? ' · prezzo tuo' : ''}</span></> },
        { t: 'Da (pz)', r: true, w: 110, h: (r) => <input className="x-in x-sm" inputMode="numeric" value={val(r).m} onChange={(e) => setEd({ ...ed, [r.k]: { ...val(r), m: e.target.value } })} /> },
        { t: '€ / unità', r: true, w: 110, h: (r) => <input className="x-in x-sm" inputMode="decimal" value={val(r).p} onChange={(e) => setEd({ ...ed, [r.k]: { ...val(r), p: e.target.value } })} /> },
      ]} />
    </>
  );
};

/* ---------------- Parametri ---------------- */
export const ParametriXP: React.FC<T> = ({ toast }) => {
  const { systemSettings, updateSystemSettings } = useAdmin();
  const [s, setS] = useState(systemSettings);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setS(systemSettings); }, [systemSettings]);
  const num = (k: keyof typeof s) => (
    <input type="number" step="0.01" min="0" value={String(s[k] ?? '')} style={{ maxWidth: 110 }} onChange={(e) => setS({ ...s, [k]: e.target.value === '' ? 0 : parseFloat(e.target.value) })} />
  );
  const txt = (k: keyof typeof s, ph = '') => <input value={String(s[k] ?? '')} placeholder={ph} onChange={(e) => setS({ ...s, [k]: e.target.value })} />;
  const salva = async () => {
    setBusy(true);
    const ok = await updateSystemSettings({
      minimumOrderEur: s.minimumOrderEur, freeShippingThresholdEur: s.freeShippingThresholdEur, standardShippingEur: s.standardShippingEur, vatPercent: s.vatPercent ?? 0,
      companyName: s.companyName, contactEmail: s.contactEmail, vatNumber: s.vatNumber, sdiCode: s.sdiCode, brandTitle: s.brandTitle,
      enableAnnouncementBanner: s.enableAnnouncementBanner, announcementBannerText: s.announcementBannerText,
    });
    setBusy(false);
    toast(ok ? 'Parametri salvati' : 'Non sono riuscito a salvare: controlla la connessione e riprova');
  };
  return (
    <>
      <Azioni><Btn ic="save" pri disabled={busy} onClick={salva}>{busy ? 'Salvo…' : 'Salva'}</Btn></Azioni>
      <Box t="Ordini e consegne">
        <Form>
          <label>Ordine minimo</label><span className="x-acts">{num('minimumOrderEur')} €</span>
          <label>Spedizione gratis da</label><span className="x-acts">{num('freeShippingThresholdEur')} €</span>
          <label>Costo spedizione standard</label><span className="x-acts">{num('standardShippingEur')} €</span>
          <label>IVA applicata ai prezzi</label><span className="x-acts">{num('vatPercent')} % <span className="x-muted">0 = nessuna IVA aggiunta</span></span>
        </Form>
      </Box>
      <Box t="Azienda">
        <Form>
          <label>Ragione sociale</label>{txt('companyName')}
          <label>Partita IVA</label>{txt('vatNumber')}
          <label>Codice univoco SDI</label>{txt('sdiCode', 'da inserire')}
          <label>Email di contatto / ordini</label>{txt('contactEmail')}
        </Form>
      </Box>
      <Box t="Sito">
        <Form>
          <label>Titolo</label>{txt('brandTitle')}
          <label>Striscia in alto</label><label className="x-chk"><input type="checkbox" checked={!!s.enableAnnouncementBanner} onChange={(e) => setS({ ...s, enableAnnouncementBanner: e.target.checked })} /> Mostra</label>
          <label>Testo della striscia</label>{txt('announcementBannerText')}
        </Form>
      </Box>
    </>
  );
};

/* ---------------- Skin stagionali ---------------- */
export const SkinXP: React.FC<T> = ({ toast }) => {
  const { systemSettings, updateSystemSettings } = useAdmin();
  const attiva = (systemSettings.skinAttiva || '').trim();
  const [scelta, setScelta] = useState(attiva);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setScelta(attiva); }, [attiva]);
  const applica = async () => {
    if (scelta === attiva) { toast('Nessun cambiamento'); return; }
    setBusy(true);
    const salvataggio = updateSystemSettings({ skinAttiva: scelta }).then((ok) => { try { localStorage.setItem('aurora-skin', scelta); } catch { /* niente */ } return ok; });
    (window as unknown as { __skinSalvataggio?: Promise<boolean> }).__skinSalvataggio = salvataggio;
    const ok = await salvataggio;
    setBusy(false);
    toast(!ok ? 'Non sono riuscito a salvare la skin: riprova' : scelta ? 'Skin attivata: la vedono tutti i clienti dal prossimo caricamento' : 'Skin spenta: il sito è tornato alla grafica originale');
  };
  return (
    <>
      <p className="x-note">Le skin sono grafiche temporanee (per esempio quella di Natale) che si appoggiano sopra il sito. La grafica originale non viene toccata: quando spegni la skin il sito torna esattamente com'era.</p>
      <Box t="Grafica del sito">
        <label className="x-radio"><input type="radio" name="x-skin" checked={!scelta} onChange={() => setScelta('')} /> Nessuna (grafica normale){!attiva ? <b> · in uso</b> : null}</label>
        {SKINS.map((k) => (
          <label key={k.id} className="x-radio" style={{ alignItems: 'flex-start' }}>
            <input type="radio" name="x-skin" checked={scelta === k.id} onChange={() => setScelta(k.id)} style={{ marginTop: 3 }} />
            <span><b>{k.nome}</b>{attiva === k.id ? <b style={{ color: '#b0200c' }}> · attiva</b> : null}<br /><span className="x-muted">{k.descrizione}</span><br />
              <span style={{ display: 'inline-flex', gap: 4, marginTop: 4 }}>{k.colori.map((c) => <i key={c} style={{ width: 14, height: 14, display: 'inline-block', background: c, border: '1px solid #888' }} />)}</span>
            </span>
          </label>
        ))}
        <div className="x-acts" style={{ marginTop: 8 }}><Btn ic="save" pri disabled={busy} onClick={applica}>{busy ? 'Applico…' : 'Applica'}</Btn></div>
      </Box>
    </>
  );
};

/* ---------------- Backup e ripristino ---------------- */
export const BackupXP: React.FC<T> = ({ toast }) => {
  const apri = useStrumenti();
  const [img, setImg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [pct, setPct] = useState(0);
  const [ultimo, setUltimo] = useState<Date | null>(() => getLastBackupDate());
  const fai = async () => {
    setBusy(true); setPct(5); setMsg('Preparo il backup…');
    try {
      let passi = 0;
      const r = await runFullDatabaseBackup((m) => { setMsg(m); passi++; setPct(Math.min(img ? 45 : 90, 5 + passi * 6)); });
      const tot = Object.values(r.backup.counts).reduce((a, b) => a + b, 0);
      let testo = r.cloudError ? `Backup scaricato (${tot} elementi), ma la copia nel cloud non è riuscita: ${r.cloudError}` : `Backup completato: ${tot} elementi. File scaricato e copia nel cloud.`;
      if (img) {
        setPct(50);
        const ri = await runImagesBackup((m) => { setMsg(m); setPct((x) => Math.min(95, x + 2)); });
        testo += ri.files ? ` Immagini: ${ri.files} in ${ri.parts} file zip${ri.failed ? ` (${ri.failed} non scaricabili)` : ''}.` : ' Nessuna immagine da salvare.';
      }
      setPct(100); setMsg(testo); setUltimo(getLastBackupDate()); toast('Backup completato');
    } catch (e) { setMsg((e as Error).message); setPct(0); toast('Backup non riuscito'); } finally { setBusy(false); }
  };
  return (
    <div className="x-grid2">
      <Box t="Crea una copia">
        <p style={{ marginTop: 0 }}>Salva prodotti, prezzi e giacenze, categorie, ordini, clienti, offerte, volantini e impostazioni in un file sul tuo dispositivo, con una copia nel cloud.</p>
        <label className="x-chk"><input type="checkbox" checked={img} onChange={(e) => setImg(e.target.checked)} /> Includi le immagini (file .zip, più lento)</label>
        <div style={{ margin: '12px 0 6px' }}><Pbar pct={pct} /></div>
        <p className="x-muted">{msg || (ultimo ? `Ultimo backup: ${ultimo.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Non hai ancora fatto nessun backup.')}</p>
        <Btn ic="db" pri disabled={busy} onClick={fai}>{busy ? 'Backup in corso…' : 'Fai il backup adesso'}</Btn>
      </Box>
      <Box t="Ripristina">
        <p style={{ marginTop: 0 }}>Riporta il sito com'era al momento di un backup (database o immagini). Prima del ripristino viene fatta in automatico una copia dello stato attuale.</p>
        <div className="x-acts">
          <Btn ic="refresh" onClick={() => apri('Ripristino e backup nel cloud')}>Scegli un file di backup…</Btn>
          <Btn ic="db" onClick={() => apri('Ripristino e backup nel cloud')}>Backup salvati nel cloud</Btn>
        </div>
      </Box>
    </div>
  );
};
