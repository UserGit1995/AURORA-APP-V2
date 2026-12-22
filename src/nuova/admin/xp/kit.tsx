import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ico, usePacts } from './ShellXP';
import './kit.css';

/* Pezzi comuni delle pagine XP, uguali all'artefatto: elenco a colonne, schede, finestre, riquadri. */

export const nf = (n: number) => Number(n || 0).toLocaleString('it-IT');
export const eur = (n: number) => '€ ' + Number(n || 0).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MESI3 = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export function parseData(s?: string | null): Date | null {
  if (!s) return null;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
export const dataBreve = (s?: string | null, ora = true) => {
  const d = parseData(s);
  if (!d) return s || '';
  const t = `${d.getDate()} ${MESI3[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
  return ora && (d.getHours() || d.getMinutes()) ? `${t} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : t;
};

/* pulsante XP */
export const Btn: React.FC<{ ic?: string; children?: React.ReactNode; onClick?: () => void; pri?: boolean; wa?: boolean; disabled?: boolean; title?: string; type?: 'button' | 'submit'; className?: string }> = (p) => (
  <button type={p.type || 'button'} className={`x-btn${p.pri ? ' x-pri' : ''}${p.wa ? ' x-wa' : ''}${p.className ? ' ' + p.className : ''}`} onClick={p.onClick} disabled={p.disabled} title={p.title}>
    {p.wa ? <img src="/nuova/pannello/social/whatsapp.png" alt="" /> : p.ic ? <Ico n={p.ic} /> : null}
    {p.children}
  </button>
);

/* pulsanti in alto a destra dell'intestazione della pagina */
export const Azioni: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const el = usePacts();
  return el ? createPortal(children, el) : <div className="x-acts" style={{ marginBottom: 12 }}>{children}</div>;
};

/* pallino di stato */
export const Stato: React.FC<{ c: 'g' | 'y' | 'r' | 'b' | 'x'; children: React.ReactNode }> = ({ c, children }) => <span className={`x-st x-${c}`}><i />{children}</span>;

/* riquadri numerici in alto */
export type Tile = { ic: string; v: React.ReactNode; l: string; onClick?: () => void };
export const Tiles: React.FC<{ items: Tile[] }> = ({ items }) => (
  <div className="x-tiles">
    {items.map((t) => (
      <button key={t.l} type="button" className="x-tile" onClick={t.onClick} style={t.onClick ? undefined : { cursor: 'default' }}>
        <Ico n={t.ic} s={36} /><span><b>{t.v}</b><small>{t.l}</small></span>
      </button>
    ))}
  </div>
);

/* riquadro con titolo */
export const Box: React.FC<{ t: React.ReactNode; children: React.ReactNode; className?: string; style?: React.CSSProperties }> = ({ t, children, className, style }) => (
  <fieldset className={`x-box${className ? ' ' + className : ''}`} style={style}><legend>{t}</legend>{children}</fieldset>
);

/* barra di avanzamento verde XP */
export const Pbar: React.FC<{ pct: number }> = ({ pct }) => <div className="x-pbar"><i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>;

/* schede */
export const Schede: React.FC<{ items: { k: string; t: React.ReactNode }[]; value: string; onPick: (k: string) => void; children?: React.ReactNode; pad?: boolean }> = ({ items, value, onPick, children, pad = true }) => (
  <div className="x-schede">
    <div className="x-tabs" role="tablist">
      {items.map((x) => (
        <button key={x.k} type="button" role="tab" aria-selected={x.k === value} className={`x-tab${x.k === value ? ' x-on' : ''}`} onClick={() => onPick(x.k)}>{x.t}</button>
      ))}
    </div>
    <div className="x-tabbody" style={pad ? undefined : { padding: 0 }}>{children}</div>
  </div>
);

/* elenco a colonne con ordinamento, pagine e selezione (come "Dettagli" di Esplora risorse) */
export type Col<T> = { t: string; w?: number | string; r?: boolean; hm?: boolean; th?: boolean; v?: (x: T) => string | number; h: (x: T) => React.ReactNode };
export function Lista<T>(p: {
  cols: Col<T>[]; rows: T[]; k: (x: T) => string; per?: number; onSel?: (x: T) => void; onOpen?: (x: T) => void; sel?: string | null;
  vuoto?: string; maxH?: string; fixed?: boolean; rowClass?: (x: T) => string;
}) {
  const [sort, setSort] = useState<{ c: number; d: number } | null>(null);
  const [pg, setPg] = useState(0);
  const per = p.per || 60;
  const rows = useMemo(() => {
    if (!sort) return p.rows;
    const f = p.cols[sort.c].v!;
    return [...p.rows].sort((a, b) => { const x = f(a), y = f(b); return (x > y ? 1 : x < y ? -1 : 0) * sort.d; });
  }, [p.rows, sort, p.cols]);
  const pagine = Math.max(1, Math.ceil(rows.length / per));
  const cur = Math.min(pg, pagine - 1);
  useEffect(() => { setPg(0); }, [p.rows.length]);
  const vis = rows.slice(cur * per, cur * per + per);
  return (
    <>
      <div className="x-lv" style={p.maxH ? { maxHeight: p.maxH } : undefined}>
        <table className={`x-lt${p.fixed ? ' x-fix' : ''}`}>
          {p.fixed && <colgroup>{p.cols.map((c, i) => <col key={i} className={c.hm ? 'x-hm' : ''} style={{ width: c.w ?? 'auto' }} />)}</colgroup>}
          <thead>
            <tr>
              {p.cols.map((c, i) => (
                <th key={i} className={`${c.r ? 'x-r' : ''} ${c.hm ? 'x-hm' : ''} ${c.th ? 'x-thi' : ''} ${c.v ? 'x-s' : ''}`} style={!p.fixed && c.w ? { width: c.w } : undefined}
                  onClick={c.v ? () => setSort((s) => ({ c: i, d: s && s.c === i ? -s.d : 1 })) : undefined}>
                  {c.t}{sort && sort.c === i ? (sort.d > 0 ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vis.map((x) => {
              const key = p.k(x);
              return (
                <tr key={key} className={`x-row${p.sel === key ? ' x-sel' : ''}${p.rowClass ? ' ' + p.rowClass(x) : ''}`} tabIndex={0}
                  onClick={() => p.onSel?.(x)} onDoubleClick={() => p.onOpen?.(x)} onKeyDown={(e) => { if (e.key === 'Enter') (p.onOpen || p.onSel)?.(x); }}>
                  {p.cols.map((c, i) => <td key={i} className={`${c.r ? 'x-r' : ''} ${c.hm ? 'x-hm' : ''} ${c.th ? 'x-th' : ''}`}>{c.h(x)}</td>)}
                </tr>
              );
            })}
            {!vis.length && <tr><td colSpan={p.cols.length} className="x-empty">{p.vuoto || 'Nessun elemento.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {pagine > 1 && (
        <div className="x-pager">{nf(rows.length)} elementi · pagina {cur + 1} di {pagine}
          <Btn disabled={!cur} onClick={() => setPg(cur - 1)}>‹ Precedente</Btn>
          <Btn disabled={cur >= pagine - 1} onClick={() => setPg(cur + 1)}>Successiva ›</Btn>
        </div>
      )}
    </>
  );
}

/* finestra XP (finestra di dialogo con barra blu) */
export const Finestra: React.FC<{ titolo: string; ic?: string; onClose: () => void; children: React.ReactNode; piedi?: React.ReactNode; largo?: boolean | number }> = ({ titolo, ic = 'info', onClose, children, piedi, largo }) => {
  const root = typeof document !== 'undefined' ? (document.querySelector('.xp') as HTMLElement | null) : null;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const w = largo === true ? 980 : typeof largo === 'number' ? largo : 560;
  const el = (
    <div className="x-modal" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="x-dlg x-win" role="dialog" aria-modal="true" aria-label={titolo} style={{ width: `min(${w}px, 100%)` }}>
        <div className="x-title"><Ico n={ic} s={16} /><span>{titolo}</span><button type="button" className="x-tbx" aria-label="Chiudi" onClick={onClose} /></div>
        <div className="x-dbody x-winbody">{children}</div>
        {piedi && <div className="x-dfoot">{piedi}</div>}
      </div>
    </div>
  );
  return root ? createPortal(el, root) : el;
};

/* modulo etichetta / campo */
export const Form: React.FC<{ children: React.ReactNode; w?: number }> = ({ children, w }) => <div className="x-form" style={w ? { gridTemplateColumns: `${w}px minmax(0,1fr)` } : undefined}>{children}</div>;

/* elenco "Da fare" con icona */
export const Avviso: React.FC<{ ic: string; t: React.ReactNode; children?: React.ReactNode }> = ({ ic, t, children }) => (
  <div className="x-avv"><Ico n={ic} s={24} /><div><b>{t}</b>{children}</div></div>
);

/* iniziali per avatar */
export const iniziali = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

/* scarica un CSV apribile con Excel */
export function scaricaCsv(nome: string, head: string[], righe: unknown[][]) {
  const cell = (x: unknown) => `"${String(x ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob(['\ufeff' + [head.map(cell).join(';'), ...righe.map((r) => r.map(cell).join(';'))].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
