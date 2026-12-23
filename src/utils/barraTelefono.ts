/** L'iPhone colora la zona dell'ora/batteria con il colore dell'ultima pagina a schermo intero e, quando questa
 *  si chiude, non sempre lo aggiorna. Un velo con lo sfondo del sito, per mezzo secondo, gli fa riprendere quello giusto. */
export function ripristinaBarraTelefono() {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  const fondo = getComputedStyle(document.body).backgroundColor;
  const velo = document.createElement('div');
  velo.setAttribute('aria-hidden', 'true');
  velo.style.cssText = `position:fixed;inset:0;z-index:2147482000;background-color:${fondo};transition:opacity .25s`;
  document.body.appendChild(velo);
  const meta = document.querySelector('meta[name="theme-color"]');
  const colore = meta?.getAttribute('content') || '#07111f';
  meta?.setAttribute('content', fondo);
  const y = window.scrollY;
  requestAnimationFrame(() => { window.scrollTo(0, y + 1); requestAnimationFrame(() => window.scrollTo(0, y)); });
  window.setTimeout(() => { velo.style.opacity = '0'; }, 350);
  window.setTimeout(() => {
    velo.remove();
    if (meta?.getAttribute('content') === fondo) meta.setAttribute('content', colore);
  }, 620);
}
