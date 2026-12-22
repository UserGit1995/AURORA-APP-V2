/*
 * Colonne allargabili per qualsiasi tabella del pannello: si trascina il bordo destro
 * dell'intestazione (mouse, dito o penna). Doppio clic / doppio tocco sul bordo:
 * la colonna diventa larga quanto il testo più lungo.
 */
const MIN = 36;
const memo = new WeakMap<HTMLTableElement, number[]>();

function misura(t: HTMLTableElement) {
  return [...t.tHead!.rows[0].cells].map((th) => (getComputedStyle(th).display === 'none' ? 0 : th.getBoundingClientRect().width));
}
function applica(t: HTMLTableElement, w: number[]) {
  const ths = [...t.tHead!.rows[0].cells];
  let cg = t.querySelector(':scope > colgroup') as HTMLTableColElement | null;
  if (!cg || cg.children.length !== ths.length) {
    cg?.remove();
    cg = document.createElement('colgroup');
    ths.forEach(() => cg!.appendChild(document.createElement('col')));
    t.insertBefore(cg, t.firstChild);
  }
  [...cg.children].forEach((c, i) => { (c as HTMLElement).style.width = (getComputedStyle(ths[i]).display === 'none' ? 0 : Math.round(w[i] || MIN)) + 'px'; });
  t.style.tableLayout = 'fixed';
  t.style.width = Math.max(w.reduce((a, b) => a + b, 0), t.parentElement?.clientWidth || 0) + 'px';
  t.classList.add('x-cw');
  memo.set(t, w);
}
function adatta(t: HTMLTableElement, i: number) {
  let max = MIN;
  [...t.rows].forEach((r) => {
    const c = r.cells[i];
    if (!c || c.colSpan > 1) return;
    const k = c.cloneNode(true) as HTMLElement;
    k.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;width:auto;max-width:none;overflow:visible';
    document.body.appendChild(k);
    max = Math.max(max, k.getBoundingClientRect().width + 18);
    k.remove();
  });
  return Math.min(max, 700);
}

export function colonneAllargabili(t: HTMLTableElement) {
  if (!t.tHead || !t.tHead.rows[0] || t.dataset.cw) return;
  t.dataset.cw = '1';
  const ths = [...t.tHead.rows[0].cells];
  ths.forEach((th, i) => {
    if (th.querySelector('.x-rsz')) return;
    if (getComputedStyle(th).position === 'static') th.style.position = 'relative';
    const h = document.createElement('span');
    h.className = 'x-rsz';
    h.setAttribute('aria-hidden', 'true');
    h.title = 'Trascina per allargare o stringere';
    th.appendChild(h);
    let start: { x: number; w: number[]; id: number } | null = null;
    let ultimo = 0;
    h.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); });
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const ora = Date.now();
      const w = (memo.get(t) || misura(t)).slice();
      if (ora - ultimo < 350) { w[i] = adatta(t, i); applica(t, w); ultimo = 0; return; }
      ultimo = ora;
      start = { x: e.clientX, w, id: e.pointerId };
      try { h.setPointerCapture(e.pointerId); } catch { /* niente */ }
      document.body.classList.add('x-rsz-on'); h.classList.add('x-on');
    });
    h.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const w = start.w.slice();
      w[i] = Math.max(MIN, start.w[i] + (e.clientX - start.x));
      applica(t, w);
    });
    const fine = () => { start = null; document.body.classList.remove('x-rsz-on'); h.classList.remove('x-on'); };
    h.addEventListener('pointerup', fine);
    h.addEventListener('pointercancel', fine);
  });
}

/** Rende allargabili tutte le tabelle con intestazione dentro un contenitore, anche quelle che compaiono dopo. */
export function osservaTabelle(box: HTMLElement) {
  const fai = () => box.querySelectorAll('table').forEach((t) => colonneAllargabili(t as HTMLTableElement));
  fai();
  let raf = 0;
  const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fai); });
  mo.observe(box, { childList: true, subtree: true });
  return () => { mo.disconnect(); cancelAnimationFrame(raf); };
}
