import { Azioni, Box, Btn, Lista, Pbar, Schede, Stato, Tiles, nf, scaricaCsv } from './xp/kit';
import { Ico } from './xp/ShellXP';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { Product } from '../../types';
import { hasProductImage } from '../../utils/imageFirst';
import { Ic, Bi, eur, vib } from '../Icona';
import { Count, F } from './gestione/ui';
import { MsChange, MsNuovo, MsStato, loginYollgo, msApi, prezzoSito } from '../../services/mondoSapone';

/* Mondo Sapone: collegamento al portale Yollgo, aggiornamento prezzi (+30%),
   prodotti non più disponibili, nuovi prodotti da approvare, prodotti da controllare. */

type Tab = 'nuovi' | 'controllo' | 'verifica' | 'ultimo';
const PAGE = 60;
const quando = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' alle') : '—';
const cerca = (s: string, q: string) => {
  const parole = q.toLowerCase().split(/\s+/).filter(Boolean);
  const t = s.toLowerCase();
  return parole.every((w) => t.includes(w));
};

export const FornitoreView: React.FC<{ toast: (t: string) => void }> = ({ toast }) => {
  const { productsList, categoriesList, subcategoriesList, refreshFromCloud } = useAdmin();
  const [st, setSt] = useState<MsStato | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('nuovi');
  const [q, setQ] = useState('');
  const [n, setN] = useState(PAGE);
  const [vedi, setVedi] = useState<'da fare' | 'scartati' | 'ignorati'>('da fare');
  const [catScelta, setCatScelta] = useState<Record<string, string>>({});
  // accesso
  const [pref, setPref] = useState('+39');
  const [tel, setTel] = useState('');
  const [pwd, setPwd] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      setSt(await msApi<MsStato>('stato'));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const byId = useMemo(() => new Map(productsList.map((p) => [p.id, p])), [productsList]);
  const catName = useMemo(() => new Map(categoriesList.map((c) => [c.id, c.name])), [categoriesList]);
  const subName = useMemo(() => new Map(subcategoriesList.map((s) => [s.id, s.name])), [subcategoriesList]);
  const r = st?.risultato || {};
  const nonDisp = useMemo(() => productsList.filter((p) => p.supplierMissing).length, [productsList]);

  const accedi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tel.trim() || !pwd) {
      toast('Scrivi telefono e password di Yollgo');
      return;
    }
    setBusy('login');
    setError(null);
    try {
      const pass = await loginYollgo(pref, tel, pwd);
      setPwd('');
      await msApi('collega', pass);
      toast('Collegato a Mondo Sapone');
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPwd('');
      setBusy(null);
    }
  };

  const aggiorna = async () => {
    setBusy('sync');
    setError(null);
    try {
      const out = await msApi<MsStato & { risultato: MsStato['risultato'] }>('aggiorna');
      setSt((prev) => (prev ? { ...prev, ...out, nuovi: prev.nuovi } : prev));
      await load();
      refreshFromCloud(); // ricarica i prezzi nuovi nel pannello, senza far aspettare
      const x = out.risultato || {};
      toast(`Fatto: ${x.prezzi || 0} prezzi, ${x.assenti || 0} non disponibili, ${x.nuoviOggi || 0} nuovi`);
      setTab('ultimo');
    } catch (err) {
      setError((err as Error).message);
      load();
    } finally {
      setBusy(null);
    }
  };

  const esci = async () => {
    setBusy('esci');
    try {
      await msApi('scollega');
      await load();
      toast('Scollegato da Yollgo');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  // ---------- nuovi dal fornitore ----------
  const nuovi = useMemo(() => {
    let l = (st?.nuovi || []).filter((x) => (vedi === 'scartati' ? x.stato === 'scartato' : x.stato === 'nuovo'));
    if (q.trim()) l = l.filter((x) => cerca(`${x.nome} ${x.ean || ''} ${x.categoria_fornitore || ''}`, q));
    return l;
  }, [st, q, vedi]);
  const contaNuovi = (st?.nuovi || []).filter((x) => x.stato === 'nuovo').length;
  const contaScartati = (st?.nuovi || []).filter((x) => x.stato === 'scartato').length;

  const catDi = (x: MsNuovo) => catScelta[x.art_id] ?? `${x.category_id || ''}|${x.subcategory_id || ''}`;
  const opzioniCat = useMemo(() => {
    const out: [string, string][] = [['|', '— scegli la categoria —']];
    for (const c of categoriesList) {
      out.push([`${c.id}|`, c.name]);
      const subs = subcategoriesList.filter((s) => s.categoryId === c.id);
      for (const s of subs.filter((x) => !x.parentSubcategoryId)) {
        out.push([`${c.id}|${s.id}`, `${c.name} › ${s.name}`]);
        for (const t of subs.filter((x) => x.parentSubcategoryId === s.id)) out.push([`${c.id}|${t.id}`, `${c.name} › ${s.name} › ${t.name}`]);
      }
    }
    return out;
  }, [categoriesList, subcategoriesList]);

  const aggiungi = async (x: MsNuovo) => {
    const [cat, sub] = catDi(x).split('|');
    if (!cat) {
      toast('Scegli prima la categoria');
      return;
    }
    vib(8);
    setBusy('add-' + x.art_id);
    try {
      await msApi('aggiungi', { artIds: [x.art_id], categorie: { [x.art_id]: { category_id: cat, subcategory_id: sub || null } } });
      setSt((prev) => (prev ? { ...prev, nuovi: prev.nuovi.filter((y) => y.art_id !== x.art_id) } : prev));
      toast('Aggiunto al catalogo: ' + x.nome);
      refreshFromCloud();
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const scarta = async (x: MsNuovo, rimetti = false) => {
    vib(5);
    setBusy('sc-' + x.art_id);
    try {
      await msApi(rimetti ? 'rimetti' : 'scarta', { artIds: [x.art_id] });
      setSt((prev) => (prev ? { ...prev, nuovi: prev.nuovi.map((y) => (y.art_id === x.art_id ? { ...y, stato: rimetti ? 'nuovo' : 'scartato' } : y)) } : prev));
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  // ---------- da controllare ----------
  const ignorati = useMemo(() => new Set(st?.ignorati || []), [st]);
  const daControllare = useMemo(() => {
    const ids = vedi === 'ignorati' ? [...ignorati] : (st?.daControllare || []).filter((id) => !ignorati.has(id));
    let l = ids.map((id) => byId.get(id)).filter(Boolean) as Product[];
    if (q.trim()) l = l.filter((p) => cerca(`${p.name} ${p.code} ${p.category}`, q));
    return l;
  }, [st, ignorati, byId, q, vedi]);
  const contaControllo = (st?.daControllare || []).filter((id) => !ignorati.has(id) && byId.has(id)).length;

  const controllo = async (p: Product, scelta: 'assente' | 'torna' | 'ignora' | 'riprendi') => {
    vib(5);
    setBusy('ck-' + p.id);
    try {
      await msApi('controllo', { productIds: [p.id], scelta });
      if (scelta === 'ignora' || scelta === 'riprendi') {
        setSt((prev) => {
          if (!prev) return prev;
          const s = new Set(prev.ignorati);
          if (scelta === 'ignora') s.add(p.id);
          else s.delete(p.id);
          return { ...prev, ignorati: [...s] };
        });
      } else {
        await refreshFromCloud();
        toast(scelta === 'assente' ? 'Ora risulta Non disponibile' : 'Di nuovo disponibile');
      }
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  // ---------- prezzi da verificare ----------
  const sospetti: MsChange[] = r.listaSospetti || [];
  const decidiPrezzo = async (c: MsChange, tieni: boolean) => {
    vib(6);
    setBusy('pz-' + c.id);
    try {
      await msApi('prezzo', { productId: c.id, price: tieni ? c.prima : c.dopo, tieni });
      setSt((prev) => {
        if (!prev) return prev;
        const l = (prev.risultato.listaSospetti || []).filter((x) => x.id !== c.id);
        return { ...prev, risultato: { ...prev.risultato, listaSospetti: l, sospetti: l.length } };
      });
      if (!tieni) refreshFromCloud();
      toast(tieni ? 'Tieni il tuo prezzo: non verrà più cambiato' : `Nuovo prezzo ${eur(c.dopo || 0)}`);
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const collegato = !!st?.collegato && st.stato !== 'scaduto';
  const tabs: [Tab, string, number?][] = [
    ['nuovi', 'Nuovi dal fornitore', contaNuovi],
    ['controllo', 'Da controllare', contaControllo],
    ['verifica', 'Prezzi da verificare', sospetti.length],
    ['ultimo', 'Ultimo aggiornamento'],
  ];

  const esportaControllo = () => {
    const righe: unknown[][] = [];
    (r.listaPrezzi || []).forEach((c: MsChange) => righe.push(['Prezzo cambiato', c.nome, (c.prima || 0).toFixed(2).replace('.', ','), (c.dopo || 0).toFixed(2).replace('.', ',')]));
    (r.listaAssenti || []).forEach((c: MsChange) => righe.push(['Non più disponibile', c.nome, '', '']));
    (r.listaTornati || []).forEach((c: MsChange) => righe.push(['Tornato disponibile', c.nome, '', '']));
    sospetti.forEach((c) => righe.push(['Prezzo da verificare', c.nome, (c.prima || 0).toFixed(2).replace('.', ','), (c.dopo || 0).toFixed(2).replace('.', ',')]));
    if (!righe.length) { toast('Nessun controllo da scaricare'); return; }
    scaricaCsv('controllo-fornitore.csv', ['Esito', 'Prodotto', 'Prima', 'Adesso'], righe);
    toast('Controllo scaricato');
  };
  const prezzi: MsChange[] = r.listaPrezzi || [];
  const thumbP = (p: Product) => (hasProductImage(p) ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ico n="package" s={30} />);
  return (
    <>
      <Azioni>
        {collegato && <Btn ic="refresh" pri disabled={!!busy} onClick={aggiorna}>{busy === 'sync' ? 'Controllo… (circa 20 s)' : 'Controlla adesso'}</Btn>}
        <Btn ic="excel" onClick={esportaControllo}>Scarica il controllo</Btn>
        {collegato && <Btn disabled={!!busy} onClick={esci}>Esci da Yollgo</Btn>}
      </Azioni>
      <Tiles items={[
        { ic: 'list', v: nf(r.collegati || 0), l: 'prodotti collegati al fornitore' },
        { ic: 'plus', v: nf(contaNuovi), l: 'nuovi da approvare', onClick: () => { setTab('nuovi'); setVedi('da fare'); } },
        { ic: 'euro', v: nf(r.prezzi || 0), l: 'prezzi corretti', onClick: () => setTab('ultimo') },
        { ic: 'warn', v: nf(contaControllo), l: 'non trovati dal fornitore', onClick: () => { setTab('controllo'); setVedi('da fare'); } },
        { ic: 'del', v: nf(nonDisp), l: 'non disponibili sul sito' },
      ]} />
      {error && <div className="x-note x-warnbox">{error}</div>}
      <Box t="Collegamento e ricarico">
        {!st && !error && <p style={{ margin: 0 }}>Caricamento…</p>}
        {st && collegato && (
          <div className="x-form">
            <label>Stato</label><span><Stato c="g">Collegato</Stato>{r.totaleFornitore ? <span className="x-muted"> · {nf(r.totaleFornitore)} articoli letti dal fornitore</span> : null}</span>
            <label>Ricarico sul prezzo del fornitore</label><span><b>30%</b> <span className="x-muted">(il tuo guadagno)</span></span>
            <label>Aggiornamento automatico</label><span>Ogni mattina, con riepilogo su WhatsApp ed email</span>
          </div>
        )}
        {st && !collegato && (
          <form onSubmit={accedi}>
            <p style={{ marginTop: 0 }}><b>{st.stato === 'scaduto' ? 'Yollgo ti ha fatto uscire: accedi di nuovo.' : 'Accedi al portale Yollgo.'}</b> Stesso telefono e password che usi su Yollgo. La password non viene salvata: serve solo per entrare adesso.</p>
            <div className="x-form">
              <label>Prefisso</label>
              <select value={pref} onChange={(e) => setPref(e.target.value)}><option value="+39">+39 Italia</option><option value="+34">+34 Spagna</option></select>
              <label>Telefono</label><input type="tel" inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="es. 345 600 0865" />
              <label>Password</label><input type="password" autoComplete="current-password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
              <span /><span><Btn type="submit" pri disabled={!!busy}>{busy === 'login' ? 'Accesso…' : 'Accedi'}</Btn></span>
            </div>
          </form>
        )}
      </Box>
      <Box t="Ultimo controllo">
        <p style={{ margin: '0 0 6px' }}>{busy === 'sync' ? 'Controllo in corso…' : r.quando ? `Completato il ${quando(r.quando)}.` : 'Non ancora fatto.'}</p>
        <Pbar pct={busy === 'sync' ? 60 : r.quando ? 100 : 0} />
        {r.bloccati ? <p className="x-note x-warnbox" style={{ marginTop: 8 }}>{r.bloccati} prodotti NON messi "Non disponibile" per sicurezza: {r.motivoBlocco}. Riprova più tardi.</p> : null}
      </Box>
      {st && (
        <Schede items={tabs.map(([id, label, c]) => ({ k: id, t: `${id === 'ultimo' ? 'Prezzi cambiati' : label}${c ? ` (${nf(c)})` : ''}` }))} value={tab} onPick={(k) => { setTab(k as Tab); setVedi('da fare'); }}>
          {(tab === 'nuovi' || tab === 'controllo') && (
            <div className="x-lvbar">
              <input type="search" className="x-in" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome, codice o categoria" />
              <select value={vedi} onChange={(e) => setVedi(e.target.value as typeof vedi)} aria-label="Mostra">
                <option value="da fare">{tab === 'nuovi' ? 'Da approvare' : 'Da controllare'}</option>
                {tab === 'nuovi' ? <option value="scartati">Scartati ({contaScartati})</option> : <option value="ignorati">Va bene così ({ignorati.size})</option>}
              </select>
            </div>
          )}
          {tab === 'nuovi' && (
            <>
              <p className="x-note">Prodotti del fornitore che non sono sul sito. Il prezzo è già con il tuo 30%.</p>
              <Lista<MsNuovo> rows={nuovi} k={(x) => x.art_id} per={40} vuoto={(st.nuovi || []).length || r.quando ? 'Nessun prodotto qui.' : 'Premi "Controlla adesso" per vedere i prodotti nuovi.'} cols={[
                { t: '', th: true, w: 46, h: (x) => (x.immagine ? <img src={x.immagine} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Ico n="package" s={30} />) },
                { t: 'Prodotto', h: (x) => <>{x.nome}<br /><span className="x-muted">{[x.confezione ? `conf. ${x.confezione} pz` : '', x.ean, x.categoria_fornitore].filter(Boolean).join(' · ')}</span></> },
                { t: 'Categoria sul sito', hm: true, w: 230, h: (x) => (vedi === 'scartati' ? <span className="x-muted">—</span> : (
                  <select value={catDi(x)} style={{ width: '100%' }} onChange={(e) => setCatScelta((m) => ({ ...m, [x.art_id]: e.target.value }))} aria-label="Categoria sul sito">
                    {opzioniCat.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    {(() => { const [cat, sub] = catDi(x).split('|'); return cat && !opzioniCat.some(([v]) => v === catDi(x)) ? <option value={catDi(x)}>{[catName.get(cat), subName.get(sub)].filter(Boolean).join(' › ') || 'Categoria'}</option> : null; })()}
                  </select>)) },
                { t: 'Fornitore', r: true, hm: true, w: 90, h: (x) => <span className="x-muted">{eur(x.prezzo_fornitore)}</span> },
                { t: 'Tuo prezzo', r: true, w: 90, h: (x) => <b>{eur(prezzoSito(x.prezzo_fornitore))}</b> },
                { t: '', w: 170, h: (x) => (vedi === 'scartati'
                  ? <Btn disabled={busy === 'sc-' + x.art_id} onClick={() => scarta(x, true)}>Rimetti</Btn>
                  : <span className="x-acts" style={{ flexWrap: 'nowrap' }}><Btn disabled={!!busy && busy.endsWith(x.art_id)} onClick={() => scarta(x)}>Scarta</Btn><Btn ic="plus" pri disabled={!!busy && busy.endsWith(x.art_id)} onClick={() => aggiungi(x)}>{busy === 'add-' + x.art_id ? 'Aggiungo…' : 'Aggiungi'}</Btn></span>) },
              ]} />
            </>
          )}
          {tab === 'controllo' && (
            <>
              <p className="x-note">Prodotti del sito che non trovo uguali dal fornitore (esclusi Ho.Re.Ca). Non li tocco: decidi tu.</p>
              <Lista<Product> rows={daControllare} k={(p) => p.id} per={40} vuoto={r.quando ? 'Nessun prodotto da controllare.' : 'Premi "Controlla adesso" per il primo controllo.'} cols={[
                { t: '', th: true, w: 46, h: thumbP },
                { t: 'Prodotto', h: (p) => <>{p.name}<br /><span className="x-muted">{[p.code, p.category].filter(Boolean).join(' · ')}</span></> },
                { t: 'Prezzo', r: true, w: 90, h: (p) => eur(p.price) },
                { t: 'Stato', hm: true, w: 130, h: (p) => (p.supplierMissing ? <Stato c="r">Non disponibile</Stato> : <Stato c="g">Disponibile</Stato>) },
                { t: '', w: 250, h: (p) => (vedi === 'ignorati'
                  ? <Btn disabled={!!busy} onClick={() => controllo(p, 'riprendi')}>Rimetti in lista</Btn>
                  : <span className="x-acts" style={{ flexWrap: 'nowrap' }}>{p.supplierMissing ? <Btn disabled={!!busy} onClick={() => controllo(p, 'torna')}>Rimetti disponibile</Btn> : <Btn disabled={!!busy} onClick={() => controllo(p, 'assente')}>Non disponibile</Btn>}<Btn disabled={!!busy} onClick={() => controllo(p, 'ignora')}>Va bene così</Btn></span>) },
              ]} />
            </>
          )}
          {tab === 'verifica' && (
            <>
              <p className="x-note">Prezzi cambiati di più del 50% in su o in giù: non li ho cambiati da solo. Scegli tu.</p>
              <Lista<MsChange> rows={sospetti} k={(c) => String(c.id)} vuoto="Nessun prezzo da verificare." cols={[
                { t: 'Prodotto', h: (c) => c.nome },
                { t: 'Adesso', r: true, w: 90, h: (c) => eur(c.prima || 0) },
                { t: 'Con +30%', r: true, w: 90, h: (c) => <b>{eur(c.dopo || 0)}</b> },
                { t: '', w: 230, h: (c) => <span className="x-acts" style={{ flexWrap: 'nowrap' }}><Btn disabled={!!busy} onClick={() => decidiPrezzo(c, true)}>Tieni {eur(c.prima || 0)}</Btn><Btn pri disabled={!!busy} onClick={() => decidiPrezzo(c, false)}>Usa {eur(c.dopo || 0)}</Btn></span> },
              ]} />
            </>
          )}
          {tab === 'ultimo' && (
            <>
              {r.quando ? (
                <p className="x-note">{r.prezzi || 0} prezzi cambiati · {r.assenti || 0} non più disponibili · {r.tornati || 0} tornati disponibili · {r.nuoviOggi || 0} nuovi oggi · {r.inOfferta || 0} in volantino (non toccati)</p>
              ) : null}
              <Lista<MsChange & { tipo: string }> per={30} rows={[
                ...prezzi.map((c) => ({ ...c, tipo: (c.dopo || 0) > (c.prima || 0) ? 'su' : 'giu' })),
                ...(r.listaAssenti || []).map((c: MsChange) => ({ ...c, tipo: 'assente' })),
                ...(r.listaTornati || []).map((c: MsChange) => ({ ...c, tipo: 'tornato' })),
              ]} k={(c) => c.tipo + c.id} vuoto={r.quando ? 'Nessun cambiamento nell\'ultimo controllo.' : 'Premi "Controlla adesso" per il primo controllo.'} cols={[
                { t: 'Prodotto', v: (c) => c.nome, h: (c) => c.nome },
                { t: 'Prima', r: true, w: 90, h: (c) => (c.prima != null ? <span className="x-muted">{eur(c.prima)}</span> : '') },
                { t: 'Adesso', r: true, w: 90, h: (c) => (c.dopo != null ? <b>{eur(c.dopo)}</b> : '') },
                { t: '', w: 150, v: (c) => c.tipo, h: (c) => (c.tipo === 'su' ? <Stato c="r">aumentato</Stato> : c.tipo === 'giu' ? <Stato c="g">diminuito</Stato> : c.tipo === 'assente' ? <Stato c="x">non disponibile</Stato> : <Stato c="b">di nuovo disponibile</Stato>) },
              ]} />
            </>
          )}
        </Schede>
      )}
      <p className="x-note" style={{ marginTop: 10 }}>Ogni mattina il sito controlla il fornitore da solo: prezzi al +30%, prodotti tolti in "Non disponibile" (non vengono cancellati) e ti arriva il riepilogo su WhatsApp ed email. I prodotti in volantino e quelli con "Tieni il mio prezzo" non vengono toccati.</p>
    </>
  );
};
