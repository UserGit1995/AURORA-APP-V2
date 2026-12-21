/**
 * Conta una visita al sito: una sola volta per sessione (finché la scheda resta aperta).
 * I dispositivi dell'amministratore non vengono contati (vedi segnaNonContare).
 */
const NO_TRACK = 'aurora_no_track';
const SESSION = 'aurora_visita_contata';
const VISITOR = 'aurora_visitatore';

export function segnaNonContare() {
  try { localStorage.setItem(NO_TRACK, '1'); } catch { /* niente */ }
}

export function installVisitTracker() {
  try {
    if (typeof window === 'undefined') return;
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;
    if (localStorage.getItem(NO_TRACK) === '1') return;
    if (sessionStorage.getItem(SESSION)) return;
    sessionStorage.setItem(SESSION, '1');
    let id = localStorage.getItem(VISITOR);
    if (!id) {
      id = (crypto as any).randomUUID ? (crypto as any).randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      localStorage.setItem(VISITOR, id as string);
    }
    let prov = '';
    try {
      if (document.referrer && new URL(document.referrer).host !== location.host) prov = document.referrer;
    } catch { /* niente */ }
    const send = () =>
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitatore: id, pagina: location.pathname, provenienza: prov, parametri: location.search.slice(0, 300) }),
        keepalive: true,
      }).catch(() => {});
    setTimeout(send, 1500);
  } catch {
    // il conteggio non deve mai disturbare il sito
  }
}

/**
 * Registra cosa guarda il visitatore: pagine, categorie, marche, prodotti e ricerche.
 * Stesse regole del conteggio visite (niente admin, niente prove in locale).
 */
export type Vista = { tipo: 'pagina' | 'categoria' | 'marca' | 'prodotto' | 'ricerca'; titolo: string; prodottoId?: string; codice?: string };
let ultimaVista = '';
export function registraVista(v: Vista) {
  try {
    if (typeof window === 'undefined') return;
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;
    if (localStorage.getItem(NO_TRACK) === '1') return;
    const titolo = String(v.titolo || '').trim().slice(0, 200);
    if (!titolo) return;
    const chiave = v.tipo + '|' + titolo;
    if (chiave === ultimaVista) return;
    ultimaVista = chiave;
    let id = localStorage.getItem(VISITOR);
    if (!id) {
      id = (crypto as any).randomUUID ? (crypto as any).randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      localStorage.setItem(VISITOR, id as string);
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evento: 'vista', visitatore: id, tipo: v.tipo, titolo, prodotto_id: v.prodottoId || '', codice: v.codice || '', percorso: location.pathname + location.search }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // il conteggio non deve mai disturbare il sito
  }
}
