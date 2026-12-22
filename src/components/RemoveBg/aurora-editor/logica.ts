// @ts-nocheck
/* Aurora Image Editor: editor stile Photoshop CS5 (livelli, pennelli, selezioni, filtri, regolazioni, scontorno automatico).
   Lo scontorno usa lo stesso codice di prima: performAIBackgroundRemoval. */
import React from 'react';
import { performAIBackgroundRemoval } from '../../../utils/bgRemoval/aiBackgroundRemoval';
import { loadImage } from '../../../utils/bgRemoval/canvasHelpers';
import { canvasToStoredImage } from '../../../utils/bgRemoval/saveImage';

// ================= costanti =================
const COLORI = [['Bianco', '#ffffff'], ['Grigio chiaro', '#eceff3'], ['Azzurro', '#dceefb'], ['Crema', '#f6efe2'], ['Blu notte', '#10243d'], ['Nero', '#000000']];
const FIX_OPTS = [['buchi', 'Ricostruisci parti mancanti'], ['macchie', 'Togli macchie e puntini'], ['luce', 'Luce e colori'], ['rumore', 'Togli la grana'], ['pixel', 'Più pixel (AI ×2)'], ['nitid', 'Nitidezza'], ['ricon', 'Riconosci prodotto']];
const CATALOGO_PROVA = {};
const SFUM = [['#e6f3fd', '#9fd0f3', 135], ['#ffffff', '#d9dee5', 180], ['#1b3a63', '#0d1b2e', 135], ['#fff1e4', '#f6c9a4', 135]];
const FONTS = ['Arial', 'Arial Black', 'Helvetica', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Segoe UI', 'Georgia', 'Times New Roman', 'Palatino Linotype', 'Garamond', 'Courier New', 'Impact', 'Comic Sans MS', 'Brush Script MT'];
const BLENDS = [['source-over', 'Normale'], ['darken', 'Scurisci'], ['multiply', 'Moltiplica'], ['color-burn', 'Brucia colore'], ['lighten', 'Schiarisci'], ['screen', 'Scolora'], ['color-dodge', 'Scherma colore'], ['overlay', 'Sovrapponi'], ['soft-light', 'Luce soffusa'], ['hard-light', 'Luce intensa'], ['difference', 'Differenza'], ['exclusion', 'Esclusione'], ['hue', 'Tonalità'], ['saturation', 'Saturazione'], ['color', 'Colore'], ['luminosity', 'Luminosità']];
const STILI = [
  ['ombra', 'Ombra esterna', { on: false, col: '#000000', op: 75, ang: 120, dist: 10, dim: 10 }, [['col', 'Colore', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['ang', 'Angolo', 'num', 0, 360, '°'], ['dist', 'Distanza', 'num', 0, 200, ' px'], ['dim', 'Dimensione', 'num', 0, 150, ' px']]],
  ['ombraInt', 'Ombra interna', { on: false, col: '#000000', op: 75, ang: 120, dist: 5, dim: 5 }, [['col', 'Colore', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['ang', 'Angolo', 'num', 0, 360, '°'], ['dist', 'Distanza', 'num', 0, 200, ' px'], ['dim', 'Dimensione', 'num', 0, 150, ' px']]],
  ['bagliore', 'Bagliore esterno', { on: false, col: '#ffffbe', op: 75, dim: 15, est: 0 }, [['col', 'Colore', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['est', 'Estensione', 'num', 0, 100, '%'], ['dim', 'Dimensione', 'num', 0, 150, ' px']]],
  ['baglInt', 'Bagliore interno', { on: false, col: '#ffffbe', op: 75, dim: 10 }, [['col', 'Colore', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['dim', 'Dimensione', 'num', 0, 150, ' px']]],
  ['smusso', 'Smusso ed effetto rilievo', { on: false, prof: 100, dim: 5, ang: 120, luce: '#ffffff', ombra: '#000000', opL: 75, opO: 75 }, [['prof', 'Profondità', 'num', 1, 500, '%'], ['dim', 'Dimensione', 'num', 1, 100, ' px'], ['ang', 'Angolo luce', 'num', 0, 360, '°'], ['luce', 'Luce', 'col'], ['opL', 'Opacità luce', 'num', 0, 100, '%'], ['ombra', 'Ombra', 'col'], ['opO', 'Opacità ombra', 'num', 0, 100, '%']]],
  ['raso', 'Raso', { on: false, col: '#000000', op: 50, ang: 19, dist: 11, dim: 14 }, [['col', 'Colore', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['ang', 'Angolo', 'num', 0, 360, '°'], ['dist', 'Distanza', 'num', 1, 250, ' px'], ['dim', 'Dimensione', 'num', 0, 250, ' px']]],
  ['colore', 'Sovrapposizione colore', { on: false, col: '#ff0000', op: 100, fus: 'source-over' }, [['col', 'Colore', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['fus', 'Metodo', 'sel', [['source-over', 'Normale'], ['multiply', 'Moltiplica'], ['screen', 'Scolora'], ['overlay', 'Sovrapponi']]]]],
  ['sfum', 'Sovrapposizione sfumatura', { on: false, a: '#000000', b: '#ffffff', op: 100, ang: 90, fus: 'source-over' }, [['a', 'Colore inizio', 'col'], ['b', 'Colore fine', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['ang', 'Angolo', 'num', 0, 360, '°'], ['fus', 'Metodo', 'sel', [['source-over', 'Normale'], ['multiply', 'Moltiplica'], ['screen', 'Scolora'], ['overlay', 'Sovrapponi']]]]],
  ['traccia', 'Traccia', { on: false, col: '#ff0000', op: 100, dim: 3, pos: 'est' }, [['col', 'Colore', 'col'], ['op', 'Opacità', 'num', 0, 100, '%'], ['dim', 'Dimensione', 'num', 1, 100, ' px'], ['pos', 'Posizione', 'sel', [['est', 'Esterna'], ['int', 'Interna'], ['cen', 'Centro']]]]],
];
const nuoviStili = () => { const o = {}; for (const [k, , d] of STILI) o[k] = { ...d }; return o; };

// ================= aiuti generali =================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const nuovaTela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const copiaTela = (s) => { const c = nuovaTela(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); return c; };
const hex2rgb = (h) => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const lumi = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const dati = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height);
const daDati = (id) => { const c = nuovaTela(id.width, id.height); c.getContext('2d').putImageData(id, 0, 0); return c; };
const FILTRO_OK = (() => { try { const g = document.createElement('canvas').getContext('2d'); if (!('filter' in g)) return false; g.filter = 'blur(2px)'; return g.filter === 'blur(2px)'; } catch (e) { return false; } })();
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
const hue2 = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
function hsl2rgb(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360;
  if (!s) { const v = l * 255; return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [hue2(p, q, h + 1 / 3) * 255, hue2(p, q, h) * 255, hue2(p, q, h - 1 / 3) * 255];
}
const LUTfn = (f) => { const l = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) l[i] = f(i); return l; };
const LUT_ID = LUTfn((v) => v);
function applicaLut(d, lr, lg, lb) { lg = lg || lr; lb = lb || lr; for (let i = 0; i < d.length; i += 4) { d[i] = lr[d[i]]; d[i + 1] = lg[d[i + 1]]; d[i + 2] = lb[d[i + 2]]; } }
function istogramma(d, ch) {
  const h = new Float64Array(256); let n = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const v = ch == null ? Math.round(lumi(d[i], d[i + 1], d[i + 2])) : d[i + ch]; h[v]++; n++; }
  return { h, n };
}
function limitiIsto(h, n, clip) {
  const c = n * clip; let lo = 0, hi = 255, s = 0;
  for (lo = 0; lo < 254; lo++) { s += h[lo]; if (s > c) break; }
  s = 0; for (hi = 255; hi > lo + 1; hi--) { s += h[hi]; if (s > c) break; }
  return [lo, hi];
}
function lutCurva(pts) {
  const P = pts.slice().sort((a, b) => a[0] - b[0]), n = P.length, l = new Uint8ClampedArray(256);
  if (n < 2) return LUTfn((v) => v);
  const x = P.map((p) => p[0]), y = P.map((p) => p[1]), dx = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = x[i + 1] - x[i] || 1e-6; m[i] = (y[i + 1] - y[i]) / dx[i]; }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  t[n - 1] = m[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  for (let v = 0; v < 256; v++) {
    if (v <= x[0]) { l[v] = y[0]; continue; }
    if (v >= x[n - 1]) { l[v] = y[n - 1]; continue; }
    let i = 0; while (v > x[i + 1]) i++;
    const h = dx[i], s = (v - x[i]) / h, s2 = s * s, s3 = s2 * s;
    l[v] = (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * t[i] + (-2 * s3 + 3 * s2) * y[i + 1] + (s3 - s2) * h * t[i + 1];
  }
  return l;
}

// ---- sfocatura che funziona su tutti i browser (anche Safari)
function boxH(s, t, w, h, r) { const k = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { const o = y * w; let acc = 0; for (let j = -r; j <= r; j++) acc += s[o + clamp(j, 0, w - 1)]; for (let x = 0; x < w; x++) { t[o + x] = acc * k; acc += s[o + Math.min(x + r + 1, w - 1)] - s[o + Math.max(x - r, 0)]; } } }
function boxV(s, t, w, h, r) { const k = 1 / (2 * r + 1); for (let x = 0; x < w; x++) { let acc = 0; for (let j = -r; j <= r; j++) acc += s[clamp(j, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { t[y * w + x] = acc * k; acc += s[Math.min(y + r + 1, h - 1) * w + x] - s[Math.max(y - r, 0) * w + x]; } } }
function scatole(sig, n) { const wI = Math.floor(Math.sqrt((12 * sig * sig) / n + 1)); const wl = wI % 2 === 0 ? wI - 1 : wI, wu = wl + 2; const m = Math.round((12 * sig * sig - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4)); const r = []; for (let i = 0; i < n; i++) r.push(i < m ? wl : wu); return r; }
function sfocaDati(id, sig) {
  if (sig < 0.4) return id;
  const w = id.width, h = id.height, d = id.data, n = w * h, ch = [0, 1, 2, 3].map(() => new Float32Array(n)), tmp = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = d[i * 4 + 3]; ch[3][i] = a; ch[0][i] = d[i * 4] * a; ch[1][i] = d[i * 4 + 1] * a; ch[2][i] = d[i * 4 + 2] * a; }
  for (const b of scatole(sig, 3)) { const r = Math.max(0, (b - 1) >> 1); if (!r) continue; for (const c of ch) { boxH(c, tmp, w, h, r); boxV(tmp, c, w, h, r); } }
  for (let i = 0; i < n; i++) { const a = ch[3][i]; d[i * 4 + 3] = a; if (a > 0.01) { d[i * 4] = ch[0][i] / a; d[i * 4 + 1] = ch[1][i] / a; d[i * 4 + 2] = ch[2][i] / a; } }
  return id;
}
// copia con i bordi allungati (così sfocando i bordi non diventano trasparenti)
function conBordi(c, p) {
  const w = c.width, h = c.height, t = nuovaTela(w + 2 * p, h + 2 * p), g = t.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(c, p, p);
  g.drawImage(c, 0, 0, w, 1, p, 0, w, p); g.drawImage(c, 0, h - 1, w, 1, p, h + p, w, p);
  g.drawImage(c, 0, 0, 1, h, 0, p, p, h); g.drawImage(c, w - 1, 0, 1, h, w + p, p, p, h);
  g.drawImage(c, 0, 0, 1, 1, 0, 0, p, p); g.drawImage(c, w - 1, 0, 1, 1, w + p, 0, p, p);
  g.drawImage(c, 0, h - 1, 1, 1, 0, h + p, p, p); g.drawImage(c, w - 1, h - 1, 1, 1, w + p, h + p, p, p);
  return t;
}
function sfoca(c, r) {
  if (!(r > 0.2)) return copiaTela(c);
  const p = Math.ceil(r * 3) + 2, t = conBordi(c, p), o = nuovaTela(c.width, c.height), g = o.getContext('2d');
  if (FILTRO_OK) { g.filter = 'blur(' + r + 'px)'; g.drawImage(t, -p, -p); return o; }
  const id = sfocaDati(dati(t), r); t.getContext('2d').putImageData(id, 0, 0); g.drawImage(t, -p, -p); return o;
}
// sfocatura libera: allarga la tela (per ombre e bagliori)
function sfocaLibera(c, r) {
  const p = Math.ceil(r * 3) + 1, t = nuovaTela(c.width + 2 * p, c.height + 2 * p), g = t.getContext('2d');
  if (!(r > 0.2)) { g.drawImage(c, p, p); return { c: t, p }; }
  if (FILTRO_OK) { g.filter = 'blur(' + r + 'px)'; g.drawImage(c, p, p); return { c: t, p }; }
  g.drawImage(c, p, p); g.putImageData(sfocaDati(dati(t), r), 0, 0); return { c: t, p };
}
function campiona(s, w, h, x, y, d, o) {
  x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1);
  const x0 = x | 0, y0 = y | 0, x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1), fx = x - x0, fy = y - y0;
  const a = (y0 * w + x0) * 4, b = (y0 * w + x1) * 4, c = (y1 * w + x0) * 4, e = (y1 * w + x1) * 4;
  for (let k = 0; k < 4; k++) d[o + k] = (s[a + k] * (1 - fx) + s[b + k] * fx) * (1 - fy) + (s[c + k] * (1 - fx) + s[e + k] * fx) * fy;
}
function distorci(d, w, h, fn) {
  const s = new Uint8ClampedArray(d), q = [0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { fn(x, y, q); campiona(s, w, h, q[0], q[1], d, (y * w + x) * 4); }
}
function mediana(d, w, h, r) {
  const s = new Uint8ClampedArray(d), hist = new Int32Array(256), N = (2 * r + 1) * (2 * r + 1), half = N >> 1;
  for (let c = 0; c < 3; c++) for (let y = 0; y < h; y++) {
    hist.fill(0);
    for (let dy = -r; dy <= r; dy++) { const yy = clamp(y + dy, 0, h - 1); for (let dx = -r; dx <= r; dx++) hist[s[(yy * w + clamp(dx, 0, w - 1)) * 4 + c]]++; }
    let m = 0, lt = 0; while (lt + hist[m] <= half) { lt += hist[m]; m++; }
    d[(y * w) * 4 + c] = m;
    for (let x = 1; x < w; x++) {
      const xo = clamp(x - r - 1, 0, w - 1), xn = clamp(x + r, 0, w - 1);
      for (let dy = -r; dy <= r; dy++) {
        const yy = clamp(y + dy, 0, h - 1), vo = s[(yy * w + xo) * 4 + c], vn = s[(yy * w + xn) * 4 + c];
        hist[vo]--; if (vo < m) lt--; hist[vn]++; if (vn < m) lt++;
      }
      while (lt > half) { m--; lt -= hist[m]; }
      while (lt + hist[m] <= half) { lt += hist[m]; m++; }
      d[(y * w + x) * 4 + c] = m;
    }
  }
}
function minMax(d, w, h, r, max) {
  const t = new Uint8ClampedArray(d);
  const pass = (src, dst, oriz) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        let v = max ? 0 : 255;
        for (let k = -r; k <= r; k++) { const i = oriz ? (y * w + clamp(x + k, 0, w - 1)) * 4 : (clamp(y + k, 0, h - 1) * w + x) * 4; const q = src[i + c]; if (max ? q > v : q < v) v = q; }
        dst[o + c] = v;
      }
    }
  };
  pass(d, t, true); pass(t, d, false);
}
const hash3 = (i, j, k) => { let n = (i * 374761393 + j * 668265263 + k * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
function rumoreValore(seed) {
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash3(xi, yi, seed), b = hash3(xi + 1, yi, seed), c = hash3(xi, yi + 1, seed), e = hash3(xi + 1, yi + 1, seed);
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + e * sx) * sy;
  };
}
// maschera di contrasto su due tele (base e sfocata)
function contrastaTela(c, r, q, soglia) {
  const b = dati(sfoca(c, r)).data, id = dati(c), d = id.data, k = q / 100;
  for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) { const df = d[i + j] - b[i + j]; if (Math.abs(df) >= soglia) d[i + j] = d[i + j] + df * k; }
  return daDati(id);
}
// ----- riempimento a tolleranza (bacchetta, secchiello, gomma magica)
function allagamento(d, w, h, x, y, tol, contig) {
  const m = new Uint8Array(w * h);
  if (x < 0 || y < 0 || x >= w || y >= h) return m;
  const i0 = (y * w + x) * 4, r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2], a0 = d[i0 + 3];
  const ok = (k) => { const i = k * 4; if (a0 < 10 && d[i + 3] < 10) return true; return Math.abs(d[i] - r0) <= tol && Math.abs(d[i + 1] - g0) <= tol && Math.abs(d[i + 2] - b0) <= tol && Math.abs(d[i + 3] - a0) <= tol; };
  if (!contig) { for (let k = 0; k < w * h; k++) if (ok(k)) m[k] = 1; return m; }
  const st = [x, y];
  while (st.length) {
    const yy = st.pop(), xx = st.pop(), k = yy * w + xx;
    if (m[k] || !ok(k)) continue;
    let xl = xx, xr = xx;
    while (xl > 0 && !m[yy * w + xl - 1] && ok(yy * w + xl - 1)) xl--;
    while (xr < w - 1 && !m[yy * w + xr + 1] && ok(yy * w + xr + 1)) xr++;
    for (let i = xl; i <= xr; i++) {
      m[yy * w + i] = 1;
      if (yy > 0) { const kk = (yy - 1) * w + i; if (!m[kk] && ok(kk)) st.push(i, yy - 1); }
      if (yy < h - 1) { const kk = (yy + 1) * w + i; if (!m[kk] && ok(kk)) st.push(i, yy + 1); }
    }
  }
  return m;
}
function maschera(m, w, h) { const c = nuovaTela(w, h), g = c.getContext('2d'), id = g.createImageData(w, h); for (let k = 0; k < m.length; k++) if (m[k]) { const i = k * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); return c; }
// fonde base e risultato solo dentro la maschera
function mescolaSel(base, res, m) {
  const o = copiaTela(base), g = o.getContext('2d'), t = copiaTela(res), tg = t.getContext('2d');
  tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(m, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.drawImage(t, 0, 0);
  return o;
}
function allargaMaschera(c, r) {
  const o = nuovaTela(c.width, c.height), g = o.getContext('2d'), n = Math.max(16, Math.min(64, Math.round(r * 3)));
  g.drawImage(c, 0, 0);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; for (const f of [1, 0.5]) g.drawImage(c, Math.cos(a) * r * f, Math.sin(a) * r * f); }
  return o;
}
function invertiMaschera(c) { const o = nuovaTela(c.width, c.height), g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(c, 0, 0); return o; }
function restringiMaschera(c, r) { return invertiMaschera(allargaMaschera(invertiMaschera(c), r)); }

// ================= SCONTORNO AUTOMATICO =================
// stesso codice del sito: @imgly/background-removal 1.7.0 + modello isnet_fp16 + onnxruntime-web 1.21.0, file ospitati qui
const IMGLY = { bundle: 'd4614fb2e9757cdb54b71442a57c5a31', mjs: '577738b9922e2d7ffa1a98da101aa228', wasm: 'f12e66a3f939acbad59782f9ba250338', mjsSize: 26583, wasmSize: 12666427, size: 88188479, parts: [['ba9d45ffe98fc1441c3bc7b35db72566', 0, 15728640], ['f3e4ee3e8b11df44d4022523242f35eb', 15728640, 31457280], ['6ed1b8d0051824da5f20034129e26ab3', 31457280, 47185920], ['b5f69e1e7489d0f7e430097c001a96ae', 47185920, 62914560], ['74208243f1b10e5f178795e6e685ec2c', 62914560, 78643200], ['a7ea581d967125de9c9b079e4f7fb972', 78643200, 88188479]] };
const IMGLY_BASE = 'https://modelli-aurora.invalid/';
// metodo semplice: lo stesso che il sito usa quando la rete neurale non parte
function scontornoSemplice(src, sens) {
  sens = sens || 30;
  const w = src.width, h = src.height, out = copiaTela(src), g = out.getContext('2d'), id = g.getImageData(0, 0, w, h), d = id.data;
  const pts = [], sx = Math.max(1, Math.floor(w / 20)), sy = Math.max(1, Math.floor(h / 20));
  for (let x = 0; x < w; x += sx) { pts.push([x, 0], [x, h - 1]); }
  for (let y = 0; y < h; y += sy) { pts.push([0, y], [w - 1, y]); }
  const bg = pts.map(([x, y]) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; });
  const m = new Uint8Array(w * h), cx = w / 2, cy = h / 2, R = Math.hypot(cx, cy);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; let mn = 1e9;
    for (const [r, gg, b] of bg) { const dr = d[i] - r, dg = d[i + 1] - gg, db = d[i + 2] - b, ds = Math.sqrt(dr * dr * 2 + dg * dg * 4 + db * db * 3); if (ds < mn) mn = ds; }
    const th = sens * (1 - (Math.hypot(x - cx, y - cy) / R) * 0.45);
    m[y * w + x] = mn < th * 0.8 ? 0 : mn > th * 1.4 ? 255 : Math.round(clamp((mn - th * 0.8) / (th * 0.6), 0, 1) * 255);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += m[yy * w + xx]; n++; } }
    d[(y * w + x) * 4 + 3] = Math.round(s / n) * d[(y * w + x) * 4 + 3] / 255;
  }
  g.putImageData(id, 0, 0); return out;
}

// ================= REGOLAZIONI (Immagine › Regolazioni) =================
const SEL_CAN = [['rgb', 'RGB'], ['r', 'Rosso'], ['g', 'Verde'], ['b', 'Blu']];
const REG = {
  lumcon: { n: 'Luminosità/contrasto...', def: { lum: 0, con: 0 }, campi: [{ k: 'lum', n: 'Luminosità', t: 'num', min: -150, max: 150 }, { k: 'con', n: 'Contrasto', t: 'num', min: -50, max: 100 }],
    px(d, w, h, p) { const c = p.con * 1.6, f = (259 * (c + 255)) / (255 * (259 - c)); applicaLut(d, LUTfn((v) => { const x = v + (p.lum > 0 ? (p.lum * (255 - v)) / 255 : (p.lum * v) / 255) * 0.85; return f * (x - 128) + 128; })); } },
  livelli: { n: 'Livelli...', k: 'Ctrl+L', def: { can: 'rgb', in0: 0, gam: 100, in1: 255, out0: 0, out1: 255 }, campi: [{ k: 'can', n: 'Canale', t: 'sel', opts: SEL_CAN }, { k: 'in0', n: 'Input: neri', t: 'num', min: 0, max: 253 }, { k: 'gam', n: 'Input: mezzitoni', t: 'num', min: 10, max: 999, div: 100 }, { k: 'in1', n: 'Input: bianchi', t: 'num', min: 2, max: 255 }, { k: 'out0', n: 'Output: neri', t: 'num', min: 0, max: 255 }, { k: 'out1', n: 'Output: bianchi', t: 'num', min: 0, max: 255 }],
    px(d, w, h, p) { const g = p.gam / 100, L = LUTfn((v) => p.out0 + Math.pow(clamp((v - p.in0) / Math.max(1, p.in1 - p.in0), 0, 1), 1 / g) * (p.out1 - p.out0)); const sc = (c) => (p.can === 'rgb' || p.can === c ? L : LUT_ID); applicaLut(d, sc('r'), sc('g'), sc('b')); } },
  curve: { n: 'Curve...', k: 'Ctrl+M', def: { can: 'rgb', pts: { rgb: [[0, 0], [255, 255]], r: [[0, 0], [255, 255]], g: [[0, 0], [255, 255]], b: [[0, 0], [255, 255]] } }, campi: [{ k: 'can', n: 'Canale', t: 'sel', opts: SEL_CAN }, { k: 'pts', n: 'Curva', t: 'curva' }],
    px(d, w, h, p) { const L = lutCurva(p.pts.rgb), f = (c) => { const C = lutCurva(p.pts[c]); return LUTfn((v) => L[C[v]]); }; applicaLut(d, f('r'), f('g'), f('b')); } },
  esposiz: { n: 'Esposizione...', def: { esp: 0, off: 0, gam: 100 }, campi: [{ k: 'esp', n: 'Esposizione', t: 'num', min: -500, max: 500, div: 100 }, { k: 'off', n: 'Scostamento', t: 'num', min: -50, max: 50, div: 100 }, { k: 'gam', n: 'Correzione gamma', t: 'num', min: 10, max: 999, div: 100 }],
    px(d, w, h, p) { const e = Math.pow(2, p.esp / 100), g = p.gam / 100; applicaLut(d, LUTfn((v) => 255 * Math.pow(clamp(Math.pow(Math.pow(v / 255, 2.2) * e + p.off / 100, 1 / 2.2), 0, 1), 1 / g))); } },
  vivid: { n: 'Vividezza...', def: { viv: 0, sat: 0 }, campi: [{ k: 'viv', n: 'Vividezza', t: 'num', min: -100, max: 100 }, { k: 'sat', n: 'Saturazione', t: 'num', min: -100, max: 100 }],
    px(d, w, h, p) { const a = p.viv / 100, b = p.sat / 100; for (let i = 0; i < d.length; i += 4) { let [hh, s, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); s = a > 0 ? s + a * (1 - s) * (1 - s) : s * (1 + a * (1 - s)); s = b > 0 ? s + (1 - s) * b : s * (1 + b); const c = hsl2rgb(hh, clamp(s, 0, 1), l); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } } },
  tonsat: { n: 'Tonalità/saturazione...', k: 'Ctrl+U', def: { ton: 0, sat: 0, lum: 0, colora: false }, campi: [{ k: 'ton', n: 'Tonalità', t: 'num', min: -180, max: 180 }, { k: 'sat', n: 'Saturazione', t: 'num', min: -100, max: 100 }, { k: 'lum', n: 'Luminosità', t: 'num', min: -100, max: 100 }, { k: 'colora', n: 'Colora', t: 'chk' }],
    px(d, w, h, p) {
      const S = p.sat / 100, L = p.lum / 100;
      for (let i = 0; i < d.length; i += 4) {
        let [hh, s, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]);
        if (p.colora) { hh = (p.ton + 360) % 360; s = clamp(0.25 + S * 0.75, 0, 1); } else { hh += p.ton; s = S > 0 ? s + (1 - s) * S : s * (1 + S); }
        l = L > 0 ? l + (1 - l) * L : l * (1 + L);
        const c = hsl2rgb(hh, clamp(s, 0, 1), clamp(l, 0, 1)); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
      }
    } },
  bilcol: { n: 'Bilanciamento colore...', k: 'Ctrl+B', def: { tono: 'm', s_cr: 0, s_mg: 0, s_gb: 0, m_cr: 0, m_mg: 0, m_gb: 0, h_cr: 0, h_mg: 0, h_gb: 0, lum: true },
    campi: (p) => [{ k: 'tono', n: 'Tono', t: 'sel', opts: [['s', 'Ombre'], ['m', 'Mezzitoni'], ['h', 'Luci']] }, { k: p.tono + '_cr', n: 'Ciano ↔ Rosso', t: 'num', min: -100, max: 100 }, { k: p.tono + '_mg', n: 'Magenta ↔ Verde', t: 'num', min: -100, max: 100 }, { k: p.tono + '_gb', n: 'Giallo ↔ Blu', t: 'num', min: -100, max: 100 }, { k: 'lum', n: 'Mantieni luminosità', t: 'chk' }],
    px(d, w, h, p) {
      const pes = (v) => { v /= 255; const a = 0.25, b = 0.333, sc = 0.7; return [clamp((v - b) / -a + 0.5, 0, 1) * sc, clamp((v - b) / a + 0.5, 0, 1) * clamp((v + b - 1) / -a + 0.5, 0, 1) * sc, clamp((v + b - 1) / a + 0.5, 0, 1) * sc]; };
      const W = []; for (let v = 0; v < 256; v++) W.push(pes(v));
      const add = (v, k) => { const q = W[v]; return v + (p['s_' + k] * q[0] + p['m_' + k] * q[1] + p['h_' + k] * q[2]) * 1.28; };
      for (let i = 0; i < d.length; i += 4) {
        const r0 = d[i], g0 = d[i + 1], b0 = d[i + 2];
        let r = clamp(add(r0, 'cr'), 0, 255), g = clamp(add(g0, 'mg'), 0, 255), b = clamp(add(b0, 'gb'), 0, 255);
        if (p.lum) { const l0 = rgb2hsl(r0, g0, b0)[2], hs = rgb2hsl(r, g, b); [r, g, b] = hsl2rgb(hs[0], hs[1], l0); }
        d[i] = r; d[i + 1] = g; d[i + 2] = b;
      }
    } },
  bn: { n: 'Bianco e nero...', k: 'Alt+Maiusc+Ctrl+B', def: { r: 40, y: 60, g: 40, c: 60, b: 20, m: 80, tinta: false, col: '#e1d3b3' }, campi: [{ k: 'r', n: 'Rossi', t: 'num', min: -200, max: 300, u: '%' }, { k: 'y', n: 'Gialli', t: 'num', min: -200, max: 300, u: '%' }, { k: 'g', n: 'Verdi', t: 'num', min: -200, max: 300, u: '%' }, { k: 'c', n: 'Ciani', t: 'num', min: -200, max: 300, u: '%' }, { k: 'b', n: 'Blu', t: 'num', min: -200, max: 300, u: '%' }, { k: 'm', n: 'Magenta', t: 'num', min: -200, max: 300, u: '%' }, { k: 'tinta', n: 'Tinta', t: 'chk' }, { k: 'col', n: 'Colore tinta', t: 'col' }],
    px(d, w, h, p) {
      const W = { r: p.r / 100, g: p.g / 100, b: p.b / 100, gr: p.y / 100, bg: p.c / 100, br: p.m / 100 }, th = rgb2hsl(...hex2rgb(p.col));
      for (let i = 0; i < d.length; i += 4) {
        const v = [[d[i], 'r'], [d[i + 1], 'g'], [d[i + 2], 'b']].sort((a, b) => b[0] - a[0]);
        const sec = [v[0][1], v[1][1]].sort().join('');
        let gr = clamp(v[2][0] + (v[1][0] - v[2][0]) * W[sec] + (v[0][0] - v[1][0]) * W[v[0][1]], 0, 255);
        if (p.tinta) { const c = hsl2rgb(th[0], th[1], gr / 255); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } else d[i] = d[i + 1] = d[i + 2] = gr;
      }
    } },
  fotofil: { n: 'Filtro fotografico...', def: { col: '#ec8a00', den: 25, lum: true }, campi: [{ k: 'col', n: 'Colore filtro', t: 'col' }, { k: 'den', n: 'Densità', t: 'num', min: 1, max: 100, u: '%' }, { k: 'lum', n: 'Mantieni luminosità', t: 'chk' }],
    px(d, w, h, p) { const c = hex2rgb(p.col), k = p.den / 100; for (let i = 0; i < d.length; i += 4) { const l0 = lumi(d[i], d[i + 1], d[i + 2]); let r = d[i] * (1 - k + (k * c[0]) / 255), g = d[i + 1] * (1 - k + (k * c[1]) / 255), b = d[i + 2] * (1 - k + (k * c[2]) / 255); if (p.lum) { const l1 = lumi(r, g, b) || 1, f = l0 / l1; r *= f; g *= f; b *= f; } d[i] = r; d[i + 1] = g; d[i + 2] = b; } } },
  mixcan: { n: 'Miscelatore canale...', def: { out: 'r', r_r: 100, r_g: 0, r_b: 0, g_r: 0, g_g: 100, g_b: 0, b_r: 0, b_g: 0, b_b: 100, mono: false },
    campi: (p) => [{ k: 'out', n: 'Canale di output', t: 'sel', opts: [['r', 'Rosso'], ['g', 'Verde'], ['b', 'Blu']] }, { k: p.out + '_r', n: 'Rosso', t: 'num', min: -200, max: 200, u: '%' }, { k: p.out + '_g', n: 'Verde', t: 'num', min: -200, max: 200, u: '%' }, { k: p.out + '_b', n: 'Blu', t: 'num', min: -200, max: 200, u: '%' }, { k: 'mono', n: 'Monocromatico', t: 'chk' }],
    px(d, w, h, p) { for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], m = (c) => (r * p[c + '_r'] + g * p[c + '_g'] + b * p[c + '_b']) / 100; if (p.mono) { d[i] = d[i + 1] = d[i + 2] = m('r'); } else { d[i] = m('r'); d[i + 1] = m('g'); d[i + 2] = m('b'); } } } },
  inverti: { n: 'Inverti', k: 'Ctrl+I', px(d) { for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; } } },
  posterizza: { n: 'Posterizza...', def: { liv: 4 }, campi: [{ k: 'liv', n: 'Livelli', t: 'num', min: 2, max: 255 }], px(d, w, h, p) { const n = p.liv - 1; applicaLut(d, LUTfn((v) => (Math.round((v / 255) * n) * 255) / n)); } },
  soglia: { n: 'Soglia...', def: { s: 128 }, campi: [{ k: 's', n: 'Livello soglia', t: 'num', min: 1, max: 255 }], px(d, w, h, p) { for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = lumi(d[i], d[i + 1], d[i + 2]) >= p.s ? 255 : 0; } },
  mappasf: { n: 'Mappa sfumatura...', def: { a: '#000000', b: '#ffffff', inv: false }, campi: [{ k: 'a', n: 'Colore scuri', t: 'col' }, { k: 'b', n: 'Colore chiari', t: 'col' }, { k: 'inv', n: 'Inverti', t: 'chk' }],
    px(d, w, h, p) { let a = hex2rgb(p.a), b = hex2rgb(p.b); if (p.inv) [a, b] = [b, a]; for (let i = 0; i < d.length; i += 4) { const t = lumi(d[i], d[i + 1], d[i + 2]) / 255; d[i] = a[0] + (b[0] - a[0]) * t; d[i + 1] = a[1] + (b[1] - a[1]) * t; d[i + 2] = a[2] + (b[2] - a[2]) * t; } } },
  colsel: { n: 'Colore selettivo...', def: { gr: 'r', r_c: 0, r_m: 0, r_y: 0, r_k: 0, y_c: 0, y_m: 0, y_y: 0, y_k: 0, g_c: 0, g_m: 0, g_y: 0, g_k: 0, c_c: 0, c_m: 0, c_y: 0, c_k: 0, b_c: 0, b_m: 0, b_y: 0, b_k: 0, m_c: 0, m_m: 0, m_y: 0, m_k: 0, n_c: 0, n_m: 0, n_y: 0, n_k: 0 },
    campi: (p) => [{ k: 'gr', n: 'Colori', t: 'sel', opts: [['r', 'Rossi'], ['y', 'Gialli'], ['g', 'Verdi'], ['c', 'Ciani'], ['b', 'Blu'], ['m', 'Magenta'], ['n', 'Neutri']] }, { k: p.gr + '_c', n: 'Ciano', t: 'num', min: -100, max: 100, u: '%' }, { k: p.gr + '_m', n: 'Magenta', t: 'num', min: -100, max: 100, u: '%' }, { k: p.gr + '_y', n: 'Giallo', t: 'num', min: -100, max: 100, u: '%' }, { k: p.gr + '_k', n: 'Nero', t: 'num', min: -100, max: 100, u: '%' }],
    px(d, w, h, p) {
      const centri = { r: 0, y: 60, g: 120, c: 180, b: 240, m: 300 };
      for (let i = 0; i < d.length; i += 4) {
        const [hh, s, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); let C = 255 - d[i], M = 255 - d[i + 1], Y = 255 - d[i + 2];
        const mix = []; for (const k in centri) { let dd = Math.abs(hh - centri[k]); if (dd > 180) dd = 360 - dd; const wgt = clamp(1 - dd / 60, 0, 1) * s; if (wgt > 0) mix.push([k, wgt]); }
        mix.push(['n', (1 - s) * (1 - Math.abs(l - 0.5) * 2)]);
        for (const [k, wgt] of mix) { C += (p[k + '_c'] / 100) * wgt * 255 + (p[k + '_k'] / 100) * wgt * 128; M += (p[k + '_m'] / 100) * wgt * 255 + (p[k + '_k'] / 100) * wgt * 128; Y += (p[k + '_y'] / 100) * wgt * 255 + (p[k + '_k'] / 100) * wgt * 128; }
        d[i] = 255 - C; d[i + 1] = 255 - M; d[i + 2] = 255 - Y;
      }
    } },
  ombreluci: { n: 'Ombre/luci...', def: { omb: 35, luc: 0 }, campi: [{ k: 'omb', n: 'Ombre: quantità', t: 'num', min: 0, max: 100, u: '%' }, { k: 'luc', n: 'Luci: quantità', t: 'num', min: 0, max: 100, u: '%' }],
    cv(c, p) {
      const lb = dati(sfoca(c, Math.max(2, Math.min(c.width, c.height) / 60))).data, id = dati(c), d = id.data, so = p.omb / 100, lu = p.luc / 100;
      for (let i = 0; i < d.length; i += 4) { const l = lumi(lb[i], lb[i + 1], lb[i + 2]) / 255, gs = 1 + so * 1.6 * Math.pow(1 - l, 2), gl = lu * 0.8 * Math.pow(l, 2); for (let k = 0; k < 3; k++) { let v = d[i + k] / 255; v = 1 - Math.pow(1 - v, gs); v = v * (1 - gl) + Math.pow(v, 1 + gl * 2) * gl; d[i + k] = v * 255; } }
      return daDati(id);
    } },
  desatura: { n: 'Desatura', k: 'Maiusc+Ctrl+U', px(d) { for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = (Math.max(d[i], d[i + 1], d[i + 2]) + Math.min(d[i], d[i + 1], d[i + 2])) / 2; } },
  equalizza: { n: 'Equalizza', prep(ref) { const { h, n } = istogramma(ref.data); let s = 0; const l = new Uint8ClampedArray(256); for (let v = 0; v < 256; v++) { s += h[v]; l[v] = (s / Math.max(1, n)) * 255; } return l; }, px(d, w, h, p, l) { applicaLut(d, l); } },
  autotono: { n: 'Tono automatico', k: 'Maiusc+Ctrl+L', prep(ref) { return [0, 1, 2].map((c) => { const { h, n } = istogramma(ref.data, c), [lo, hi] = limitiIsto(h, n, 0.001); return LUTfn((v) => ((v - lo) * 255) / (hi - lo)); }); }, px(d, w, h, p, l) { applicaLut(d, l[0], l[1], l[2]); } },
  autocontr: { n: 'Contrasto automatico', k: 'Alt+Maiusc+Ctrl+L', prep(ref) { const { h, n } = istogramma(ref.data), [lo, hi] = limitiIsto(h, n, 0.001); return LUTfn((v) => ((v - lo) * 255) / (hi - lo)); }, px(d, w, h, p, l) { applicaLut(d, l); } },
  autocol: { n: 'Colore automatico', k: 'Maiusc+Ctrl+B', prep(ref) { const L = [0, 1, 2].map((c) => { const { h, n } = istogramma(ref.data, c), [lo, hi] = limitiIsto(h, n, 0.005); return LUTfn((v) => ((v - lo) * 255) / (hi - lo)); }); let s = [0, 0, 0], n = 0; const d = ref.data; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 8) { for (let c = 0; c < 3; c++) s[c] += L[c][d[i + c]]; n++; } const m = s.map((v) => v / Math.max(1, n)), avg = (m[0] + m[1] + m[2]) / 3; return L.map((l, c) => { const g = Math.log(clamp(avg, 1, 254) / 255) / Math.log(clamp(m[c], 1, 254) / 255); return LUTfn((v) => 255 * Math.pow(l[v] / 255, clamp(g, 0.5, 2))); }); }, px(d, w, h, p, l) { applicaLut(d, l[0], l[1], l[2]); } },
};

// ================= FILTRI =================
const DIST = (sx, sy) => [sx, sy];
const FIL = {
  sfgauss: { n: 'Controllo sfocatura...', def: { r: 40 }, campi: [{ k: 'r', n: 'Raggio', t: 'num', min: 1, max: 1000, div: 10, u: ' pixel' }], cv(c, p) { return sfoca(c, p.r / 10); } },
  sfoca: { n: 'Sfoca', cv(c) { return sfoca(c, 1); } },
  sfocaPiu: { n: 'Sfoca maggiormente', cv(c) { return sfoca(c, 2.5); } },
  sfmov: { n: 'Effetto movimento...', def: { ang: 0, dist: 20 }, campi: [{ k: 'ang', n: 'Angolo', t: 'num', min: -90, max: 90, u: '°' }, { k: 'dist', n: 'Distanza', t: 'num', min: 1, max: 400, u: ' pixel' }],
    cv(c, p) { const P = Math.ceil(p.dist) + 2, t = conBordi(c, P), o = nuovaTela(c.width, c.height), g = o.getContext('2d'), n = clamp(Math.ceil(p.dist), 2, 64), a = (-p.ang * Math.PI) / 180; for (let i = 0; i < n; i++) { const k = (i / (n - 1) - 0.5) * p.dist; g.globalAlpha = 1 / (i + 1); g.drawImage(t, -P + Math.cos(a) * k, -P + Math.sin(a) * k); } return o; } },
  sfrad: { n: 'Sfocatura radiale...', def: { q: 15, met: 'zoom' }, campi: [{ k: 'q', n: 'Quantità', t: 'num', min: 1, max: 100 }, { k: 'met', n: 'Metodo', t: 'sel', opts: [['rot', 'Rotazione'], ['zoom', 'Zoom']] }],
    cv(c, p) { const w = c.width, h = c.height, P = Math.round(Math.max(w, h) / 2), t = conBordi(c, P), o = nuovaTela(w, h), g = o.getContext('2d'), n = 28; for (let i = 0; i < n; i++) { const f = i / (n - 1); g.save(); g.translate(w / 2, h / 2); if (p.met === 'zoom') { const s = 1 + (f * p.q) / 200; g.scale(s, s); } else g.rotate((f - 0.5) * (p.q / 100) * 0.7); g.globalAlpha = 1 / (i + 1); g.drawImage(t, -w / 2 - P, -h / 2 - P); g.restore(); } return o; } },
  riduciDist: { n: 'Riduci disturbo...', def: { f: 6, det: 30 }, campi: [{ k: 'f', n: 'Intensità', t: 'num', min: 0, max: 10 }, { k: 'det', n: 'Mantieni dettagli', t: 'num', min: 0, max: 100, u: '%' }],
    cv(c, p) { const b = dati(sfoca(c, 0.6 + p.f * 0.25)).data, id = dati(c), d = id.data, s = 6 + p.det * 0.6; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) { const df = b[i + k] - d[i + k]; d[i + k] = d[i + k] + df * (p.f / 10) * Math.exp(-Math.abs(df) / s); } return daDati(id); } },
  mediana: { n: 'Mediana...', def: { r: 2 }, campi: [{ k: 'r', n: 'Raggio', t: 'num', min: 1, max: 10, u: ' pixel' }], px(d, w, h, p) { mediana(d, w, h, p.r); } },
  polvere: { n: 'Polvere e graffi...', def: { r: 2, s: 10 }, campi: [{ k: 'r', n: 'Raggio', t: 'num', min: 1, max: 10, u: ' pixel' }, { k: 's', n: 'Soglia', t: 'num', min: 0, max: 255 }], px(d, w, h, p) { const o = new Uint8ClampedArray(d); mediana(d, w, h, p.r); for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) if (Math.abs(o[i + k] - d[i + k]) <= p.s) d[i + k] = o[i + k]; } },
  disturbo: { n: 'Aggiungi disturbo...', def: { q: 12, dist: 'uni', mono: false }, campi: [{ k: 'q', n: 'Quantità', t: 'num', min: 1, max: 400, div: 1, u: '%' }, { k: 'dist', n: 'Distribuzione', t: 'sel', opts: [['uni', 'Uniforme'], ['gau', 'Gaussiana']] }, { k: 'mono', n: 'Monocromatico', t: 'chk' }],
    px(d, w, h, p) { const a = p.q * 1.28, R = () => (p.dist === 'uni' ? Math.random() * 2 - 1 : (Math.random() + Math.random() + Math.random() - 1.5) * 1.15); for (let i = 0; i < d.length; i += 4) { const m = R() * a; for (let k = 0; k < 3; k++) d[i + k] += p.mono ? m : R() * a; } } },
  maschera: { n: 'Maschera di contrasto...', def: { q: 100, r: 10, s: 0 }, campi: [{ k: 'q', n: 'Fattore', t: 'num', min: 1, max: 500, u: '%' }, { k: 'r', n: 'Raggio', t: 'num', min: 1, max: 2500, div: 10, u: ' pixel' }, { k: 's', n: 'Soglia', t: 'num', min: 0, max: 255, u: ' livelli' }], cv(c, p) { return contrastaTela(c, p.r / 10, p.q, p.s); } },
  contrasta: { n: 'Contrasta', cv(c) { return contrastaTela(c, 0.8, 60, 0); } },
  contrastaPiu: { n: 'Contrasta maggiormente', cv(c) { return contrastaTela(c, 0.8, 160, 0); } },
  contrastaMigl: { n: 'Contrasta migliore...', def: { q: 120, r: 12, det: 20 }, campi: [{ k: 'q', n: 'Fattore', t: 'num', min: 1, max: 500, u: '%' }, { k: 'r', n: 'Raggio', t: 'num', min: 1, max: 640, div: 10, u: ' pixel' }, { k: 'det', n: 'Riduci disturbo', t: 'num', min: 0, max: 100, u: '%' }], cv(c, p) { const base = p.det ? FIL.riduciDist.cv(c, { f: p.det / 10, det: 40 }) : c; return contrastaTela(base, p.r / 10, p.q, 2); } },
  mosaico: { n: 'Mosaico...', def: { c: 10 }, campi: [{ k: 'c', n: 'Dimensione cella', t: 'num', min: 2, max: 200, u: ' quadrati' }],
    px(d, w, h, p) { const s = p.c; for (let y0 = 0; y0 < h; y0 += s) for (let x0 = 0; x0 < w; x0 += s) { const x1 = Math.min(w, x0 + s), y1 = Math.min(h, y0 + s), t = [0, 0, 0, 0]; let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; for (let k = 0; k < 4; k++) t[k] += d[i + k]; n++; } for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; for (let k = 0; k < 4; k++) d[i + k] = t[k] / n; } } } },
  cristallizza: { n: 'Cristallizza...', def: { c: 12 }, campi: [{ k: 'c', n: 'Dimensione cella', t: 'num', min: 3, max: 300 }],
    px(d, w, h, p) { const s = new Uint8ClampedArray(d), S = p.c; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ci = Math.floor(x / S), cj = Math.floor(y / S); let best = 1e18, bx = 0, by = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = ci + di, b = cj + dj, sx = (a + hash3(a, b, 1)) * S, sy = (b + hash3(a, b, 2)) * S, dd = (sx - x) * (sx - x) + (sy - y) * (sy - y); if (dd < best) { best = dd; bx = sx; by = sy; } } const j = (clamp(Math.round(by), 0, h - 1) * w + clamp(Math.round(bx), 0, w - 1)) * 4, i = (y * w + x) * 4; for (let k = 0; k < 4; k++) d[i + k] = s[j + k]; } } },
  mezzatinta: { n: 'Mezzatinta colore...', def: { r: 8 }, campi: [{ k: 'r', n: 'Raggio massimo', t: 'num', min: 4, max: 127, u: ' pixel' }],
    px(d, w, h, p) { const s = new Uint8ClampedArray(d), R = p.r, S = R * 2, ang = [108, 162, 90].map((a) => (a * Math.PI) / 180); for (let k = 0; k < 3; k++) { const ca = Math.cos(ang[k]), sa = Math.sin(ang[k]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x * ca + y * sa, v = -x * sa + y * ca, cu = (Math.floor(u / S) + 0.5) * S, cv = (Math.floor(v / S) + 0.5) * S, cx = cu * ca - cv * sa, cy = cu * sa + cv * ca, j = (clamp(Math.round(cy), 0, h - 1) * w + clamp(Math.round(cx), 0, w - 1)) * 4, val = s[j + k], rad = R * 1.42 * Math.sqrt(1 - val / 255), dd = Math.hypot(u - cu, v - cv); d[(y * w + x) * 4 + k] = dd < rad ? 0 : 255; } } } },
  rilievo: { n: 'Rilievo...', def: { ang: 135, alt: 3, q: 100 }, campi: [{ k: 'ang', n: 'Angolo', t: 'num', min: -180, max: 180, u: '°' }, { k: 'alt', n: 'Altezza', t: 'num', min: 1, max: 10, u: ' pixel' }, { k: 'q', n: 'Quantità', t: 'num', min: 1, max: 500, u: '%' }],
    px(d, w, h, p) { const s = new Uint8ClampedArray(d), a = (p.ang * Math.PI) / 180, dx = Math.round(Math.cos(a) * p.alt), dy = Math.round(-Math.sin(a) * p.alt), L = (x, y) => { const i = (clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4; return lumi(s[i], s[i + 1], s[i + 2]); }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = 128 + (L(x + dx, y + dy) - L(x - dx, y - dy)) * (p.q / 100); d[i] = d[i + 1] = d[i + 2] = v; } } },
  bordi: { n: 'Trova bordi', px(d, w, h) { const s = new Uint8ClampedArray(d); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, P = (xx, yy, k) => s[(clamp(yy, 0, h - 1) * w + clamp(xx, 0, w - 1)) * 4 + k]; for (let k = 0; k < 3; k++) { const gx = P(x + 1, y - 1, k) + 2 * P(x + 1, y, k) + P(x + 1, y + 1, k) - P(x - 1, y - 1, k) - 2 * P(x - 1, y, k) - P(x - 1, y + 1, k), gy = P(x - 1, y + 1, k) + 2 * P(x, y + 1, k) + P(x + 1, y + 1, k) - P(x - 1, y - 1, k) - 2 * P(x, y - 1, k) - P(x + 1, y - 1, k); d[i + k] = 255 - Math.min(255, Math.hypot(gx, gy) * 0.5); } } } },
  solarizza: { n: 'Solarizza', px(d) { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) if (d[i + k] > 127) d[i + k] = 255 - d[i + k]; } },
  diffusione: { n: 'Diffusione...', def: { r: 2 }, campi: [{ k: 'r', n: 'Distanza', t: 'num', min: 1, max: 10, u: ' pixel' }], px(d, w, h, p) { const s = new Uint8ClampedArray(d); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (clamp(y + Math.round((Math.random() * 2 - 1) * p.r), 0, h - 1) * w + clamp(x + Math.round((Math.random() * 2 - 1) * p.r), 0, w - 1)) * 4, i = (y * w + x) * 4; for (let k = 0; k < 4; k++) d[i + k] = s[j + k]; } } },
  vento: { n: 'Vento...', def: { dir: 'dx', f: 30 }, campi: [{ k: 'dir', n: 'Direzione', t: 'sel', opts: [['sx', 'Da sinistra'], ['dx', 'Da destra']] }, { k: 'f', n: 'Intensità', t: 'num', min: 5, max: 100 }],
    px(d, w, h, p) { const s = new Uint8ClampedArray(d), st = p.dir === 'dx' ? -1 : 1; for (let y = 0; y < h; y++) { let x = st > 0 ? 0 : w - 1; while (x >= 0 && x < w) { const i = (y * w + x) * 4; if (Math.random() < 0.04) { const len = Math.round(Math.random() * p.f), v = [s[i], s[i + 1], s[i + 2]]; for (let k = 1; k <= len; k++) { const xx = x + st * k; if (xx < 0 || xx >= w) break; const j = (y * w + xx) * 4, f = 1 - k / (len + 1); for (let c = 0; c < 3; c++) d[j + c] = Math.max(d[j + c], v[c] * f + s[j + c] * (1 - f)); } } x += st; } } } },
  onda: { n: 'Onda...', def: { amp: 10, lung: 80, dir: 'ent' }, campi: [{ k: 'amp', n: 'Ampiezza', t: 'num', min: 1, max: 200 }, { k: 'lung', n: 'Lunghezza d\'onda', t: 'num', min: 4, max: 600 }, { k: 'dir', n: 'Direzione', t: 'sel', opts: [['o', 'Orizzontale'], ['v', 'Verticale'], ['ent', 'Entrambe']] }],
    px(d, w, h, p) { const k = (2 * Math.PI) / p.lung; distorci(d, w, h, (x, y, q) => { q[0] = x + (p.dir !== 'v' ? p.amp * Math.sin(y * k) : 0); q[1] = y + (p.dir !== 'o' ? p.amp * Math.sin(x * k) : 0); }); } },
  increspa: { n: 'Increspatura...', def: { q: 100, dim: 'm' }, campi: [{ k: 'q', n: 'Quantità', t: 'num', min: -999, max: 999, u: '%' }, { k: 'dim', n: 'Dimensione', t: 'sel', opts: [['p', 'Piccola'], ['m', 'Media'], ['g', 'Grande']] }],
    px(d, w, h, p) { const L = { p: 8, m: 18, g: 40 }[p.dim], A = (p.q / 100) * 3; distorci(d, w, h, (x, y, q) => { q[0] = x + A * Math.sin(((y + x * 0.3) * 2 * Math.PI) / L); q[1] = y + A * Math.sin(((x - y * 0.3) * 2 * Math.PI) / L); }); } },
  mulinello: { n: 'Mulinello...', def: { ang: 50 }, campi: [{ k: 'ang', n: 'Angolo', t: 'num', min: -999, max: 999, u: '°' }],
    px(d, w, h, p) { const cx = w / 2, cy = h / 2, R = Math.min(cx, cy), A = (p.ang * Math.PI) / 180; distorci(d, w, h, (x, y, q) => { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); if (r >= R) { q[0] = x; q[1] = y; return; } const a = A * (1 - r / R) * (1 - r / R), c = Math.cos(a), s = Math.sin(a); q[0] = cx + dx * c - dy * s; q[1] = cy + dx * s + dy * c; }); } },
  pizzica: { n: 'Pizzica...', def: { q: 50 }, campi: [{ k: 'q', n: 'Quantità', t: 'num', min: -100, max: 100, u: '%' }],
    px(d, w, h, p) { const cx = w / 2, cy = h / 2, R = Math.min(cx, cy), e = Math.pow(2, -p.q / 100); distorci(d, w, h, (x, y, q) => { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); if (r >= R || !r) { q[0] = x; q[1] = y; return; } const f = Math.pow(r / R, e) * R / r; q[0] = cx + dx * f; q[1] = cy + dy * f; }); } },
  sferizza: { n: 'Sferizza...', def: { q: 100 }, campi: [{ k: 'q', n: 'Quantità', t: 'num', min: -100, max: 100, u: '%' }],
    px(d, w, h, p) { const cx = w / 2, cy = h / 2, k = p.q / 100; distorci(d, w, h, (x, y, q) => { const nx = (x - cx) / cx, ny = (y - cy) / cy, r = Math.hypot(nx, ny); if (r >= 1 || !r) { q[0] = x; q[1] = y; return; } const t = k > 0 ? r + (1 - Math.cos((r * Math.PI) / 2) - r) * k : r + (Math.sin((r * Math.PI) / 2) - r) * -k, f = t / r; q[0] = cx + nx * f * cx; q[1] = cy + ny * f * cy; }); } },
  polari: { n: 'Coordinate polari...', def: { m: 'r2p' }, campi: [{ k: 'm', n: 'Tipo', t: 'sel', opts: [['r2p', 'Da rettangolari a polari'], ['p2r', 'Da polari a rettangolari']] }],
    px(d, w, h, p) { const cx = w / 2, cy = h / 2; distorci(d, w, h, (x, y, q) => { if (p.m === 'r2p') { const nx = (x - cx) / cx, ny = (y - cy) / cy; let a = Math.atan2(nx, -ny); if (a < 0) a += 2 * Math.PI; q[0] = (a / (2 * Math.PI)) * (w - 1); q[1] = Math.hypot(nx, ny) * (h - 1); } else { const a = (x / w) * 2 * Math.PI, r = y / h; q[0] = cx + Math.sin(a) * r * cx; q[1] = cy - Math.cos(a) * r * cy; } }); } },
  nuvole: { n: 'Nuvole', def: { sc: 100 }, px(d, w, h, p) { const seed = (Math.random() * 1e6) | 0, N = rumoreValore(seed), a = hex2rgb(p._fg), b = hex2rgb(p._bg), base = Math.max(w, h) / 3, v = new Float32Array(w * h); let mn = 1e9, mx = -1e9; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, amp = 1, f = 1 / base; for (let o = 0; o < 7; o++) { s += N(x * f + o * 17.3, y * f + o * 9.1) * amp; amp *= 0.5; f *= 2; } v[y * w + x] = s; if (s < mn) mn = s; if (s > mx) mx = s; } for (let k = 0; k < w * h; k++) { const t = (v[k] - mn) / (mx - mn || 1), i = k * 4; d[i] = a[0] + (b[0] - a[0]) * t; d[i + 1] = a[1] + (b[1] - a[1]) * t; d[i + 2] = a[2] + (b[2] - a[2]) * t; d[i + 3] = 255; } } },
  flare: { n: 'Effetto lente...', def: { lum: 100, cx: 28, cy: 28 }, campi: [{ k: 'lum', n: 'Luminosità', t: 'num', min: 10, max: 300, u: '%' }, { k: 'cx', n: 'Centro: orizzontale', t: 'num', min: 0, max: 100, u: '%' }, { k: 'cy', n: 'Centro: verticale', t: 'num', min: 0, max: 100, u: '%' }],
    cv(c, p) {
      const w = c.width, h = c.height, o = copiaTela(c), g = o.getContext('2d'), x = (p.cx / 100) * w, y = (p.cy / 100) * h, R = Math.min(w, h) * 0.1 * (p.lum / 100), k = Math.min(1, p.lum / 100);
      const glow = (gx, gy, r, stops) => { const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r); for (const [t, col] of stops) gr.addColorStop(t, col); g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, r, 0, Math.PI * 2); g.fill(); };
      g.globalCompositeOperation = 'lighter';
      glow(x, y, R * 3, [[0, `rgba(255,255,255,${k})`], [0.08, `rgba(255,250,230,${0.9 * k})`], [0.25, `rgba(255,200,120,${0.35 * k})`], [1, 'rgba(255,160,60,0)']]);
      glow(x, y, R * 4.2, [[0, 'rgba(0,0,0,0)'], [0.82, 'rgba(0,0,0,0)'], [0.9, `rgba(140,200,255,${0.18 * k})`], [0.96, `rgba(255,170,90,${0.14 * k})`], [1, 'rgba(0,0,0,0)']]);
      const cx = w / 2, cy = h / 2;
      for (const [t, r, col] of [[0.55, 0.35, '255,200,120'], [0.8, 0.18, '120,200,255'], [1.25, 0.5, '160,255,180'], [1.6, 0.9, '255,140,200'], [1.9, 0.3, '200,220,255']]) glow(x + (cx - x) * t * 2, y + (cy - y) * t * 2, R * r, [[0, `rgba(${col},${0.22 * k})`], [0.7, `rgba(${col},${0.12 * k})`], [1, `rgba(${col},0)`]]);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0);
      return o;
    } },
  vignetta: { n: 'Vignettatura...', def: { q: -60, mid: 50 }, campi: [{ k: 'q', n: 'Quantità', t: 'num', min: -100, max: 100 }, { k: 'mid', n: 'Punto medio', t: 'num', min: 0, max: 100 }],
    px(d, w, h, p) { const cx = w / 2, cy = h / 2, M = Math.hypot(cx, cy), a = (p.mid / 100) * 0.8; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = clamp((Math.hypot(x - cx, y - cy) / M - a) / (1 - a), 0, 1), f = t * t * (3 - 2 * t) * Math.abs(p.q) / 100, i = (y * w + x) * 4; for (let k = 0; k < 3; k++) d[i + k] = p.q < 0 ? d[i + k] * (1 - f) : d[i + k] + (255 - d[i + k]) * f; } } },
  accentua: { n: 'Accentua passaggio...', def: { r: 100 }, campi: [{ k: 'r', n: 'Raggio', t: 'num', min: 1, max: 2500, div: 10, u: ' pixel' }], cv(c, p) { const b = dati(sfoca(c, p.r / 10)).data, id = dati(c), d = id.data; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = 128 + d[i + k] - b[i + k]; return daDati(id); } },
  minimo: { n: 'Minimo...', def: { r: 1 }, campi: [{ k: 'r', n: 'Raggio', t: 'num', min: 1, max: 30, u: ' pixel' }], px(d, w, h, p) { minMax(d, w, h, p.r, false); } },
  massimo: { n: 'Massimo...', def: { r: 1 }, campi: [{ k: 'r', n: 'Raggio', t: 'num', min: 1, max: 30, u: ' pixel' }], px(d, w, h, p) { minMax(d, w, h, p.r, true); } },
  sposta: { n: 'Sposta...', def: { dx: 0, dy: 0, b: 'avv' }, campi: [{ k: 'dx', n: 'Orizzontale', t: 'num', min: -1000, max: 1000, u: ' px' }, { k: 'dy', n: 'Verticale', t: 'num', min: -1000, max: 1000, u: ' px' }, { k: 'b', n: 'Aree non definite', t: 'sel', opts: [['tra', 'Trasparenti'], ['rip', 'Ripeti bordi'], ['avv', 'Avvolgi']] }],
    px(d, w, h, p) { const s = new Uint8ClampedArray(d); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let sx = x - p.dx, sy = y - p.dy; const i = (y * w + x) * 4; if (p.b === 'avv') { sx = ((sx % w) + w) % w; sy = ((sy % h) + h) % h; } else if (p.b === 'rip') { sx = clamp(sx, 0, w - 1); sy = clamp(sy, 0, h - 1); } else if (sx < 0 || sy < 0 || sx >= w || sy >= h) { d[i + 3] = 0; continue; } const j = (sy * w + sx) * 4; for (let k = 0; k < 4; k++) d[i + k] = s[j + k]; } } },
  olio: { n: 'Pittura a olio...', def: { r: 4, liv: 20 }, campi: [{ k: 'r', n: 'Pennellata', t: 'num', min: 1, max: 10 }, { k: 'liv', n: 'Pulizia', t: 'num', min: 5, max: 40 }],
    px(d, w, h, p) {
      // pittura a olio a livelli di intensità: in ogni zona vince il colore più presente (effetto pennellata)
      const s = new Uint8ClampedArray(d), R = p.r, L = p.liv, lv = new Uint8Array(w * h), off = [];
      for (let k = 0; k < w * h; k++) lv[k] = Math.min(L - 1, ((s[k * 4] + s[k * 4 + 1] + s[k * 4 + 2]) / 3 * L / 256) | 0);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R + R) off.push(dx, dy);
      const cnt = new Int32Array(L), sr = new Float64Array(L), sg = new Float64Array(L), sb = new Float64Array(L);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        cnt.fill(0); sr.fill(0); sg.fill(0); sb.fill(0);
        for (let j = 0; j < off.length; j += 2) { const xx = x + off[j], yy = y + off[j + 1]; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const k = yy * w + xx, l = lv[k], i = k * 4; cnt[l]++; sr[l] += s[i]; sg[l] += s[i + 1]; sb[l] += s[i + 2]; }
        let m = 0; for (let l = 1; l < L; l++) if (cnt[l] > cnt[m]) m = l;
        const i = (y * w + x) * 4; d[i] = sr[m] / cnt[m]; d[i + 1] = sg[m] / cnt[m]; d[i + 2] = sb[m] / cnt[m];
      }
    } },
  schizzo: { n: 'Schizzo a matita...', def: { r: 8 }, campi: [{ k: 'r', n: 'Tratto', t: 'num', min: 1, max: 40 }],
    cv(c, p) { const id = dati(c), d = id.data, inv = new ImageData(new Uint8ClampedArray(d), c.width, c.height); for (let i = 0; i < d.length; i += 4) { const g = lumi(d[i], d[i + 1], d[i + 2]); d[i] = d[i + 1] = d[i + 2] = g; inv.data[i] = inv.data[i + 1] = inv.data[i + 2] = 255 - g; } const b = dati(sfoca(daDati(inv), p.r)).data; for (let i = 0; i < d.length; i += 4) { const v = Math.min(255, (d[i] * 255) / Math.max(1, 255 - b[i])); d[i] = d[i + 1] = d[i + 2] = v; } return daDati(id); } },
  fumetto: { n: 'Fumetto...', def: { liv: 6, bordi: 50 }, campi: [{ k: 'liv', n: 'Livelli di colore', t: 'num', min: 2, max: 12 }, { k: 'bordi', n: 'Bordi', t: 'num', min: 0, max: 100 }],
    cv(c, p) { const w = c.width, h = c.height, id = dati(sfoca(c, 1.4)), d = id.data, s = new Uint8ClampedArray(d), n = p.liv - 1, th = 260 - p.bordi * 2.2, L = (x, y) => { const i = (clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4; return lumi(s[i], s[i + 1], s[i + 2]); }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, gx = L(x + 1, y) - L(x - 1, y), gy = L(x, y + 1) - L(x, y - 1), e = Math.hypot(gx, gy) * 2; for (let k = 0; k < 3; k++) d[i + k] = e > th ? 20 : (Math.round((s[i + k] / 255) * n) * 255) / n; } return daDati(id); } },
};
const MENU_FILTRI = [
  ['Sfocatura', ['sfgauss', 'sfmov', 'sfrad', 'sfoca', 'sfocaPiu']],
  ['Contrasta', ['maschera', 'contrastaMigl', 'contrasta', 'contrastaPiu']],
  ['Disturbo', ['disturbo', 'riduciDist', 'mediana', 'polvere']],
  ['Effetto pixel', ['mosaico', 'cristallizza', 'mezzatinta']],
  ['Stilizzazione', ['rilievo', 'bordi', 'solarizza', 'diffusione', 'vento']],
  ['Distorsione', ['onda', 'increspa', 'mulinello', 'pizzica', 'sferizza', 'polari']],
  ['Rendering', ['nuvole', 'flare', 'vignetta']],
  ['Artistico', ['olio', 'schizzo', 'fumetto']],
  ['Altro', ['accentua', 'minimo', 'massimo', 'sposta']],
];
const MENU_REG = [['lumcon', 'livelli', 'curve', 'esposiz'], ['vivid', 'tonsat', 'bilcol', 'bn', 'fotofil', 'mixcan'], ['inverti', 'posterizza', 'soglia', 'mappasf', 'colsel'], ['ombreluci', 'desatura', 'equalizza']];

// ================= icone degli strumenti (24×24) =================
function tratteggio(pts, chiuso, on, off) {
  const P = chiuso ? pts.concat([pts[0]]) : pts; let s = '', acc = 0, disegna = true;
  for (let i = 0; i < P.length - 1; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], L = Math.hypot(x1 - x0, y1 - y0); let t = 0;
    while (t < L) { const lim = (disegna ? on : off) - acc, st = Math.min(lim, L - t), a = t / L, b = (t + st) / L; if (disegna) s += 'M' + (x0 + (x1 - x0) * a).toFixed(2) + ' ' + (y0 + (y1 - y0) * a).toFixed(2) + 'L' + (x0 + (x1 - x0) * b).toFixed(2) + ' ' + (y0 + (y1 - y0) * b).toFixed(2); t += st; acc += st; if (acc >= (disegna ? on : off) - 1e-6) { acc = 0; disegna = !disegna; } }
  }
  return s;
}
const ellissePts = (cx, cy, rx, ry, n) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
const TRI = 'M22.5 19.5v3h-3z';
const ICONE = {
  move: ['Sposta', 'V', 'M3 1.8l9.6 9.4-4.2.4 2.6 5.8-2 .9-2.6-5.9L3 15.4zM17.5 10.5l2 2h-1.3v2.6h2.6v-1.3l2 2-2 2v-1.3h-2.6v2.6h1.3l-2 2-2-2h1.3v-2.6h-2.6v1.3l-2-2 2-2v1.3h2.6v-2.6h-1.3z', ''],
  auto: ['Scontorno automatico', '', 'M15.6 2.6l2.8 2.8-6.6 6.9-2.9-2.8zM8.1 10.4l2.6 2.6c-.3 2-1.8 3.3-4 3.5-.9.1-1.8-.1-2.5-.4 1-.6 1.4-1.4 1.6-2.4.3-1.9 1-3.1 2.3-3.3z', 'M14.5 13.5c3.6.4 6.5 2.1 6.5 4.3 0 2.4-4 4.3-9 4.3s-9-1.9-9-4.3c0-.9.6-1.8 1.7-2.5'],
  mrect: ['Selezione rettangolare', 'M', '', tratteggio([[3, 5], [21, 5], [21, 19], [3, 19]], true, 2.6, 1.8)],
  mell: ['Selezione ellittica', 'M', '', tratteggio(ellissePts(12, 12, 9, 7, 48), true, 2.4, 1.8)],
  lasso: ['Lazo', 'L', 'M7.7 11.6a1.5 1.5 0 1 1-.01 0z', 'M12 3.5c4.6 0 8.3 2.3 8.3 5.2S16.6 13.9 12 13.9c-1.6 0-3.1-.3-4.3-.8C4.7 12 3.7 10.4 3.7 8.7c0-2.9 3.7-5.2 8.3-5.2zM7.6 13.3c-.8 1.6-.4 3.2 1 3.9.9.5 1 1.5.2 2.2-.7.6-1.8.8-3 .5'],
  lassoP: ['Lazo poligonale', 'L', 'M7.4 13.6a1.4 1.4 0 1 1-.01 0z', 'M4 9.5L10 3l10.5 4.5-3 7.5L8 15zM7.4 15c-.6 1.8 0 3 1.3 3.6.9.5.8 1.6-.3 2'],
  wand: ['Bacchetta magica', 'W', 'M2.6 19.8l11-11 1.8 1.8-11 11zM16 1.8l.9 2.6 2.6.9-2.6.9L16 8.8l-.9-2.6-2.6-.9 2.6-.9zM20.6 8.4l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5zM10.4 1.6l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z', ''],
  crop: ['Taglierina', 'C', 'M6 1.5h2.2v14.3h14.3V18H6zM1.5 6h14.3v14.3h-2.2V8.2H1.5z', ''],
  eyedrop: ['Contagocce', 'I', 'M16.6 2.6a2.6 2.6 0 013.7 3.7l-2.9 2.9 1 1-1.4 1.4-1-1-7.3 7.3c-.5.5-1.1.8-1.8.9l-1.6.2-1.3 1.3-1.5-1.5 1.3-1.3.2-1.6c.1-.7.4-1.3.9-1.8l7.3-7.3-1-1 1.4-1.4 1 1zM7.4 15.2l-.4 1.6 1.6-.4 6.9-6.9-1.2-1.2z', ''],
  fix: ['Ripristina', 'J', 'M3.2 14.8l11.6-11.6a2.5 2.5 0 013.5 0l2.5 2.5a2.5 2.5 0 010 3.5L9.2 20.8a2.5 2.5 0 01-3.5 0l-2.5-2.5a2.5 2.5 0 010-3.5zM9.6 9.9a.9.9 0 100 1.8.9.9 0 000-1.8zm2.6 2.6a.9.9 0 100 1.8.9.9 0 000-1.8zm-2.6 2.6a.9.9 0 100-1.8.9.9 0 000 1.8zm2.6-7.8a.9.9 0 100 1.8.9.9 0 000-1.8zM14.8 10a.9.9 0 100 1.8.9.9 0 000-1.8z', ''],
  brush: ['Pennello', 'B', 'M20.3 2.3l1.4 1.4-8.6 9.1-1.9-1.9zM10.6 11.4l2 2-1.3 1.3-2-2zM8.6 13.3l2.1 2.1c-.2 2.6-2.2 4.7-5.2 5.1-1.2.2-2.5.1-3.5-.3 1.3-.7 1.9-1.8 2.1-3.1.4-2.4 2.1-3.8 4.5-3.8z', ''],
  pencil: ['Matita', 'B', 'M17 2.2l4.8 4.8L8.3 20.5 2.5 21.5l1-5.8zM5.2 16.3l-.6 3.1 3.1-.6z', ''],
  clone: ['Timbro clone', 'S', 'M9.5 2h5v3.2c0 .9-.5 1.6-1.2 2V11h5.2c1.1 0 2 .9 2 2v2.5H3.5V13c0-1.1.9-2 2-2h5.2V7.2c-.7-.4-1.2-1.1-1.2-2zM3.5 17h17v2.5h-17z', ''],
  sbr: ['Pennello scontorno', 'K', 'M20.3 2.3l1.4 1.4-8.6 9.1-1.9-1.9zM10.6 11.4l2 2-1.3 1.3-2-2zM8.6 13.3l2.1 2.1c-.2 2.6-2.2 4.2-4.6 4.4-1.1.1-2.2-.1-3.1-.5 1.2-.7 1.7-1.7 1.9-2.9.3-2.2 1.3-3.3 3.7-3.1z', 'M14 17h7M17.5 13.5v7'],
  histb: ['Pennello storia', 'Y', 'M15.8 8.2l2.2 2.2-6.5 6.6-3 .8.8-3zM2.2 5.6l4.5-.3-1.4 4.2z', 'M5.2 7.6A8.3 8.3 0 1 1 6 17.6'],
  eraser: ['Gomma', 'E', 'M14.2 2.8l7 7-9.6 9.6H6.8l-4-4zM6.4 12.6l5 5 1-1-5-5z', 'M12.5 20.5h9'],
  magic: ['Gomma magica', 'E', 'M13.2 6.8l6 6-6.6 6.6H8.2l-3.4-3.4z', 'M15 1.5v4M13 3.5h4M20.2 4.5v3M18.7 6h3'],
  bgera: ['Gomma per sfondo', 'E', 'M13.2 6.8l6 6-6.6 6.6H8.2l-3.4-3.4z', 'M3.5 2.5a1.5 1.5 0 1 0 .01 0M3.5 7.5a1.5 1.5 0 1 0 .01 0M4.8 3.6L10 6.8M4.8 6.4L10 3.2'],
  grad: ['Sfumatura', 'G', 'M3 5h5v14H3zM8.6 5h3.6v14H8.6zM12.8 5h2.6v14h-2.6zM16 5h1.8v14H16zM18.4 5h1v14h-1zM20 5h.5v14H20z', 'M3 5h18v14H3z'],
  bucket: ['Secchiello', 'G', 'M9.6 2.6l9 9-7.4 7.4a2 2 0 01-2.8 0L3 13.6a2 2 0 010-2.8L9.3 4.5 7.8 3l1-1zM20.2 14c1.1 1.7 1.7 2.8 1.7 3.6a1.7 1.7 0 01-3.4 0c0-.8.6-1.9 1.7-3.6z', ''],
  blurT: ['Sfoca', 'R', 'M12 2.5c3.8 5 6 8.4 6 11.2a6 6 0 01-12 0c0-2.8 2.2-6.2 6-11.2z', ''],
  sharpT: ['Nitidezza', 'R', 'M12 2.5l8 18.5H4z', ''],
  smudge: ['Sfumino', 'R', '', 'M9 21v-6.5l-2.7-3.2c-.8-1 .5-2.4 1.6-1.5L9 10.8V4.5a1.3 1.3 0 012.6 0v5M11.6 9.6V8a1.3 1.3 0 012.6 0v2M14.2 9.6a1.3 1.3 0 012.6 0v1M16.8 10.5a1.3 1.3 0 012.6 0v4.4c0 3.4-1.8 6.1-5 6.1'],
  dodge: ['Scherma', 'O', 'M9.5 2.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12z', 'M13.6 13.4l7.4 8'],
  burn: ['Brucia', 'O', '', 'M8 21c-2.4-1.9-3.7-4.2-3.7-7.2V9.2a1.4 1.4 0 012.8 0V12M7.1 11.5V5.4a1.4 1.4 0 012.8 0V11M9.9 10.5V4a1.4 1.4 0 012.8 0v7M12.7 10.6a1.4 1.4 0 012.8 0v2.2M15.5 13.4c1.8-1.4 4.2-.6 4.8.9-2.1 1.1-3.6 2.9-4.6 5L14.4 21'],
  sponge: ['Spugna', 'O', 'M5.4 5.6c2.2-1.7 4.6-.6 6.8-1.4 2.6-.9 5.8-.9 7.1 1.4 1.2 2-.3 4.1.6 6.3.9 2.3.3 5.8-2 7-2.4 1.2-4.9.1-7.1.9-2.4.9-5.4.6-6.4-1.6-.9-2.1.4-4.2-.2-6.3-.6-2.2-.6-4.7 1.2-6.3zM9 8.5a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4zm6 1a1 1 0 100 2 1 1 0 000-2zm-3.5 4.6a1.3 1.3 0 100 2.6 1.3 1.3 0 000-2.6z', ''],
  pen: ['Penna', 'P', 'M12 2l6 9.5-2.2 7H8.2L6 11.5zM11.2 4.6v6a1.6 1.6 0 101.6 0v-6z', 'M7.5 21.5h9'],
  text: ['Testo orizzontale', 'T', 'M4 3h16v4.5h-1.8L17.5 5H13v14h2.5v2h-7v-2H11V5H6.5L5.8 7.5H4z', ''],
  shape: ['Forme', 'U', 'M3 5.5h18v13H3z', ''],
  hand: ['Mano', 'H', '', 'M8 12.5V5.4a1.4 1.4 0 012.8 0V11M10.8 10.5V3.9a1.4 1.4 0 012.8 0V11M13.6 10.6V5a1.4 1.4 0 012.8 0v6.3M16.4 11.1V8a1.4 1.4 0 012.8 0v6c0 4-2.6 7-6.6 7-2.7 0-4.4-1-5.8-3.1L3.9 13.5c-.7-1.1.8-2.5 1.9-1.6L8 13.9'],
  zoom: ['Zoom', 'Z', 'M14.1 16.4l2.3-2.3 6 6-2.3 2.3z', 'M10 3a6.6 6.6 0 1 0 0 13.2A6.6 6.6 0 1 0 10 3z'],
};
// gruppi come nella casella strumenti di Photoshop CS5 (due colonne)
const GRUPPI = [['move'], ['mrect', 'mell'], ['lasso', 'lassoP'], ['wand'], ['auto'], ['sbr'], ['crop'], ['eyedrop'], ['fix'], ['brush', 'pencil'], ['clone'], ['histb'], ['eraser', 'bgera', 'magic'], ['grad', 'bucket'], ['blurT', 'sharpT', 'smudge'], ['dodge', 'burn', 'sponge'], ['pen'], ['text'], ['shape'], ['hand', 'zoom']];
const PUNTE = [['tondo', 'Rotondo'], ['quadro', 'Quadrato'], ['calli', 'Calligrafico'], ['gesso', 'Gesso'], ['spray', 'Spruzzo'], ['erba', 'Erba']];
const PRESET_SF = [['pp-sf', 'Primo piano → sfondo'], ['pp-tr', 'Primo piano → trasparente'], ['nb', 'Nero → bianco'], ['spettro', 'Spettro'], ['arancio', 'Arancio, giallo, arancio'], ['cromo', 'Cromo']];
const TIPI_SF = [['lin', 'Lineare'], ['rad', 'Radiale'], ['ang', 'Angolare'], ['rif', 'Riflessa'], ['rombo', 'Rombo']];

let _id = 1;

export class LogicaEditor extends React.Component {
  constructor(p) {
    super(p);
    this.state = {
      tab: 'livelli', bd: 'none', color: 0, grad: 0, blur: 12, tool: 'move', size: 30, shadow: false, sticker: false, stroke: 8, zoom: 100, lavoro: false,
      fx: { buchi: true, macchie: true, luce: true, rumore: true, pixel: true, nitid: true, ricon: true },
      iw: 0, ih: 0, fit: 1, titolo: (p && p.product && p.product.name) || 'Senza titolo', codice: (p && p.product && p.product.code) || '', msg: '', hv: 0, sel: 'prod',
      forma: 'rett', fFill: '#3875d7', fNoFill: false, fStr: '#000000', fSw: 0, fRad: 12, fLati: 5,
      dlgStili: false, styK: 'ombra', dlg: false, ren: '', menu: '', fly: -1,
      fg: '#000000', bg: '#ffffff', scelti: {},
      sbrModo: 'ripr', punta: 'tondo', bSize: 30, bHard: 80, bOp: 100, bFlow: 100, fz: 50, gomma: 'pennello',
      tol: 32, contig: true, campTutti: false, antiAlias: true, selMode: 'new', sfuma: 0, bgTol: 25,
      gTipo: 'lin', gPreset: 'pp-sf', gInv: false, gOp: 100, gFus: 'source-over',
      bkOp: 100, bkFus: 'source-over', cloneAll: true, cloneSet: false,
      intervallo: 'mid', spugna: 'des', scont: null, boot: true, bootMsg: 'Inizializzazione...', bootPct: 0, bootFade: false, contaPP: true, cropRatio: 'lib', zoomOut: false, bgCamp: 'cont',
    };
    this.livelli = []; this.doc = { w: 1, h: 1 };
    this.hist = []; this.hi = -1;
    this.sel = null; this.selV = 0; this.fase = 0; this.ultimi = {};
  }
  // ---------- accesso al livello attivo
  get L() { return this.livelli.find((l) => l.id === this.state.sel) || null; }
  prod() { return this.livelli.find((l) => l.id === 'prod') || this.livelli.find((l) => l.tipo === 'img') || null; }
  get imgL() { const l = this.L; return l && l.tipo === 'img' ? l : null; }
  get pixL() { return this.imgL || this.prod(); }
  get cut() { const l = this.pixL; return l ? l.cut : null; }
  set cut(v) { const l = this.pixL; if (l) { l.cut = v; l.lw = v.width; l.lh = v.height; this.tocca(l); } }
  get orig() { const l = this.pixL; return l ? l.orig : null; }
  set orig(v) { const l = this.pixL; if (l) { l.orig = v; this.tocca(l); } }
  tocca(l) { l = l || this.pixL; if (l) { l.sporco = true; l.ver = (l.ver || 0) + 1; } }
  nuovoLivello(o) {
    return Object.assign({ id: 'L' + (_id++), nome: 'Livello', vis: true, lock: false, op: 100, fill: 100, fus: 'source-over', x: this.doc.w / 2, y: this.doc.h / 2, sx: 1, sy: 1, rot: 0, st: nuoviStili(), ver: 1 }, o);
  }
  componentDidMount() {
    // schermata di avvio come quella di Photoshop CS5
    const passi = [['Inizializzazione...', 4], ['Lettura delle preferenze...', 9], ['Caricamento dell’interfaccia...', 15], ['Caricamento strumenti: Sposta, Selezione, Lazo...', 22], ['Caricamento strumenti: Bacchetta magica, Taglierina...', 28], ['Caricamento pennelli e punte...', 35], ['Caricamento gomme e Pennello storia...', 41], ['Caricamento Timbro clone e Ripristina...', 47], ['Caricamento sfumature e Secchiello...', 52], ['Caricamento Sfoca, Nitidezza, Scherma e Brucia...', 58], ['Caricamento Penna, Testo e Forme...', 63], ['Caricamento livelli e stili livello...', 69], ['Caricamento regolazioni...', 75], ['Caricamento filtri...', 81], ['Preparazione dello scontorno automatico...', 88], ['Apertura dell’immagine...', 94]];
    passi.forEach(([m, p], i) => setTimeout(() => { if (this.state.boot && !this.state.bootFade) this.setState({ bootMsg: m, bootPct: p }); }, 120 + i * 210));
    this._bootT = Date.now(); this._bootDur = 120 + passi.length * 210;
    // prepara davvero la libreria dello scontorno mentre carica (il modello si scarica solo al primo scontorno)
    this._bootLib = Promise.race([import('@imgly/background-removal').catch(() => null), new Promise((r) => setTimeout(r, 6000))]);
    this.lega();
    const rq = this.props.request;
    if (rq && rq.url) { this._nonce = rq.nonce; this.carica(rq.url, rq.name, (this.props.product && this.props.product.code) || ''); } else this.chiudiAvvio();
    this._rs = () => this.adatta();
    window.addEventListener('resize', this._rs);
    // quando l'editor torna visibile (era nascosto) rifà le misure e ridisegna la foto giusta
    const area = this.$id('psArea');
    if (area && typeof ResizeObserver !== 'undefined') { this._ro = new ResizeObserver(() => { if (area.clientWidth && this.livelli.length) { this.adatta(); this.disegna(); } }); this._ro.observe(area); }
    this._kb = (e) => this.tasti(e);
    window.addEventListener('keydown', this._kb);
    this._ant = setInterval(() => { if (this.sel && !this.attivo) { this.fase ^= 1; this.ridisegnaOv(); } }, 420);
  }
  componentWillUnmount() { if (this._ro) this._ro.disconnect(); window.removeEventListener('resize', this._rs); window.removeEventListener('keydown', this._kb); clearInterval(this._ant); }
  componentDidUpdate() {
    const rq = this.props.request;
    if (rq && rq.url && rq.nonce !== this._nonce) { this._nonce = rq.nonce; this.carica(rq.url, rq.name, (this.props.product && this.props.product.code) || ''); }
    this.lega();
    const s = this.state, ps = this._ps || {};
    this._ps = { ...s };
    if (['bd', 'color', 'grad', 'blur', 'shadow', 'sticker', 'stroke', 'sel'].some((k) => ps[k] !== s[k])) this.disegna();
    if (['tool', 'sel', 'zoom', 'fit', 'cropRatio'].some((k) => ps[k] !== s[k])) { if (ps.tool !== s.tool) this.cambiaStrumento(ps.tool); this.ridisegnaOv(); }
    const l = this.L;
    const b = this.$id('psBlend'); if (b && l && b.value !== l.fus) b.value = l.fus;
    const f = this.$id('psFont'); if (f && l && l.tipo === 'testo' && f.value !== l.font) f.value = l.font;
    const t = this.$id('psTxt');
    if (t && document.activeElement !== t) { const v = l && l.tipo === 'testo' ? l.testo : ''; if (t.value !== v) t.value = v; }
    if (s.ren && ps.ren !== s.ren) { const r = this.$id('psRen'); if (r) { r.focus(); r.select(); } }
    for (const id of ['psFg', 'psBg']) { const e = this.$id(id), v = id === 'psFg' ? s.fg : s.bg; if (e && e.value !== v && document.activeElement !== e) e.value = v; }
    for (const e of (this._root || document).querySelectorAll('[data-ps-sel]')) { const v = e.getAttribute('data-ps-sel'); if (e.value !== v) e.value = v; }
    if (this.dlgO && this.dlgO.curva) this.legaCurva();
  }
  cambiaStrumento(da) {
    if (da === 'crop' && this.cropR) this.cropR = null;
    if (da === 'lassoP' && this.poly) this.poly = null;
    this.pulisciOv();
  }
  /** elemento di QUESTO editor (se ci sono due editor aperti gli id si ripetono) */
  $id(i) { const r = this._root; return r ? r.querySelector('#' + i) : document.getElementById(i); }
  visibile() { const r = this._root; return !r || r.getClientRects().length > 0; }
  tasti(e) {
    if (!this.visibile()) return;
    const tg = e.target && e.target.tagName;
    if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
    const k = e.key.toLowerCase(), C = e.ctrlKey || e.metaKey;
    if (this.state.dlg || this.state.dlgStili) { if (k === 'escape') this.chiudiDialogo(false); if (k === 'enter') this.chiudiDialogo(true); return; }
    if (this.state.menu && k === 'escape') { this.setState({ menu: '' }); return; }
    // scorciatoie dei menu (Ctrl+...)
    if (C) {
      const S = e.shiftKey, A = e.altKey, mappa = {
        z: () => (S ? this.ripeti() : this.annulla()), y: () => this.ripeti(), j: () => (S ? this.copiaSuLivello(true) : this.copiaSuLivello(false)),
        a: () => this.selTutto(), d: () => this.selNessuna(), i: () => (S ? this.selInverti() : this.apriReg('inverti')), e: () => (S ? this.unisciVisibili() : this.unisciSotto()),
        l: () => (S && A ? this.apriReg('autocontr') : S ? this.apriReg('autotono') : this.apriReg('livelli')), m: () => this.apriReg('curve'), u: () => (S ? this.apriReg('desatura') : this.apriReg('tonsat')),
        b: () => (S && A ? this.apriReg('bn') : S ? this.apriReg('autocol') : this.apriReg('bilcol')), s: () => this.salva(), o: () => this.apri(), t: () => this.setState({ tool: 'move' }),
        backspace: () => this.riempiCon(this.state.bg), f: () => this.ripetiFiltro(), '0': () => this.setState({ zoom: 100 }), '1': () => this.pixelReali(), '+': () => this.zoomDi(1), '=': () => this.zoomDi(1), '-': () => this.zoomDi(-1),
      };
      if (mappa[k]) { e.preventDefault(); mappa[k](); }
      return;
    }
    if (k === 'enter') { if (this.cropR) { e.preventDefault(); this.applicaTaglio(); return; } if (this.poly) { this.chiudiPoly(); return; } }
    if (k === 'escape') { if (this.cropR) { this.cropR = null; this.ridisegnaOv(); return; } if (this.poly) { this.poly = null; this.ridisegnaOv(); return; } }
    if (e.altKey && k === 'backspace') { e.preventDefault(); this.riempiCon(this.state.fg); return; }
    const tasto = {};
    GRUPPI.forEach((g, i) => { const l = ICONE[g[0]][1].toLowerCase(); (tasto[l] = tasto[l] || []).push(i); });
    if (tasto[k] && !e.altKey) {
      e.preventDefault();
      const gi = tasto[k][0], g = GRUPPI[gi], cur = this.state.tool;
      let nuovo = this.state.scelti[gi] || g[0];
      if (e.shiftKey && g.length > 1) nuovo = g[(g.indexOf(g.includes(cur) ? cur : nuovo) + 1) % g.length];
      this.scegliStrumento(nuovo);
      return;
    }
    if (k === 'd') { this.setState({ fg: '#000000', bg: '#ffffff' }); return; }
    if (k === 'x') { this.setState({ fg: this.state.bg, bg: this.state.fg }); return; }
    if (k === '[' || k === ']') { const v = this.state.bSize, d = v < 10 ? 1 : v < 50 ? 5 : v < 100 ? 10 : 25; this.setState({ bSize: clamp(v + (k === ']' ? d : -d), 1, 2500) }); return; }
    if (k === 'delete' || k === 'backspace') {
      e.preventDefault();
      if (this.sel) this.selElimina();
      else if (this.L && this.L.id !== 'prod') this.elimina();
      return;
    }
    const l = this.L;
    if (l && !l.lock && this.state.tool === 'move' && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
      e.preventDefault(); const d = e.shiftKey ? 10 : 1;
      if (k === 'arrowleft') l.x -= d; if (k === 'arrowright') l.x += d; if (k === 'arrowup') l.y -= d; if (k === 'arrowdown') l.y += d;
      this.disegna(); this.ridisegnaOv(); clearTimeout(this._kt); this._kt = setTimeout(() => this.salvaStoria('Spostamento'), 400);
    }
  }
  scegliStrumento(id) {
    const gi = GRUPPI.findIndex((g) => g.includes(id));
    this.setState({ tool: id, fly: -1, scelti: { ...this.state.scelti, [gi]: id } });
  }
  lega() {
    const c = this.$id('psCanvas');
    if (!c || c === this.cv) return;
    this.cv = c; this.ov = this.$id('psOverlay');
    c.addEventListener('pointerdown', (e) => this.giu(e));
    c.addEventListener('pointermove', (e) => this.muovi(e));
    c.addEventListener('pointerup', (e) => this.su(e));
    c.addEventListener('pointercancel', (e) => this.su(e));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerleave', () => { if (!this.attivo) this.ridisegnaOv(); });
    c.addEventListener('dblclick', (e) => this.doppio(e));
    this.legaArea();
    if (this.livelli.length) { this.dimensiona(); this.disegna(); }
  }
  // lineetta per abbassare/alzare le finestre: tocco = apri/chiudi, trascina giù = chiudi, su = apri
  maniglia(k) {
    if (!this._man) this._man = {};
    if (this._man[k]) return this._man[k];
    const imposta = (v) => { if (!!this.state[k] === v) return; this.setState({ [k]: v }, () => setTimeout(() => { this.adatta(); this.disegna(); }, 30)); };
    this._man[k] = {
      down: (e) => { this._manY = e.clientY; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {} },
      up: (e) => { const dy = e.clientY - (this._manY ?? e.clientY); this._manY = null; if (dy > 12) imposta(true); else if (dy < -12) imposta(false); else imposta(!this.state[k]); },
    };
    return this._man[k];
  }
  // zoom con due dita (pizzico) e spostamento; tocco fuori dalla foto = deseleziona
  legaArea() {
    const a = this.$id('psArea');
    if (!a || a === this._area) return;
    this._area = a; a.style.touchAction = 'none';
    const dita = new Map();
    const dist = () => { const [p, q] = [...dita.values()]; return Math.hypot(p.x - q.x, p.y - q.y); };
    const mezzo = () => { const [p, q] = [...dita.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; };
    a.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dita.size === 2 && this.livelli.length) {
        e.stopPropagation(); e.preventDefault();
        if (this.attivo || this.tr) { this.attivo = false; this.drag = null; this.tr = null; if (this.hist[this.hi]) this.applica(this.hist[this.hi]); }
        const r = a.getBoundingClientRect(), m = mezzo();
        this._pz = { d0: dist() || 1, z0: this.state.zoom, mx: m.x - r.left, my: m.y - r.top, sl: a.scrollLeft, st: a.scrollTop };
      }
    }, true);
    a.addEventListener('pointermove', (e) => {
      if (!dita.has(e.pointerId)) return;
      dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const P = this._pz; if (!P || dita.size < 2) return;
      e.stopPropagation(); e.preventDefault();
      const r = a.getBoundingClientRect(), m = mezzo(), z = clamp(Math.round(P.z0 * dist() / P.d0), 10, 1600), k = z / P.z0;
      const mx = m.x - r.left, my = m.y - r.top;
      this.setState({ zoom: z }, () => { a.scrollLeft = (P.sl + P.mx) * k - mx; a.scrollTop = (P.st + P.my) * k - my; });
    }, true);
    const fine = (e) => {
      if (!dita.has(e.pointerId)) return;
      dita.delete(e.pointerId);
      if (this._pz) { e.stopPropagation(); if (dita.size === 0) this._pz = null; }
    };
    a.addEventListener('pointerup', fine, true);
    a.addEventListener('pointercancel', fine, true);
    // tocco sullo sfondo grigio (fuori dalla foto) con selezione o bacchetta: deseleziona
    a.addEventListener('pointerdown', (e) => {
      if (this._pz || e.target === this.cv || e.target === this.ov) return;
      if (['mrect', 'mell', 'lasso', 'lassoP', 'wand'].includes(this.state.tool) && this.sel) this.selNessuna();
    });
  }
  carica(url, nome, codice) {
    // ogni apertura ha il suo numero: una foto (o uno scontorno) di prima che arriva in ritardo viene ignorata
    const gen = (this._gen = (this._gen || 0) + 1);
    if (this.livelli && this.livelli.length) {
      this.livelli = []; this.hist = []; this.hi = -1; this.sel = null;
      if (this.cv) { const g = this.cv.getContext('2d'); g.clearRect(0, 0, this.cv.width, this.cv.height); }
      if (this.ov) { const g = this.ov.getContext('2d'); g.clearRect(0, 0, this.ov.width, this.ov.height); }
    }
    this.setState({ titolo: nome, codice: codice || '', scont: null, msg: 'Apro la foto…' });
    loadImage(url).then((img) => {
      if (gen !== this._gen) return;
      this.setState({ msg: '' });
      let w = img.naturalWidth, h = img.naturalHeight;
      const k = Math.min(1, 1400 / Math.max(w, h));
      w = Math.round(w * k); h = Math.round(h * k);
      const o = nuovaTela(w, h); o.getContext('2d').drawImage(img, 0, 0, w, h);
      this.doc = { w, h };
      this.livelli = [this.nuovoLivello({ id: 'prod', nome: nome || 'Prodotto', tipo: 'img', orig: o, cut: copiaTela(o), lw: w, lh: h })];
      this.hist = []; this.hi = -1; this.lim = null; this.sel = null; this.cropR = null; this.trac = null; this.cloneSrc = null;
      this.state.sel = 'prod';
      this.setState({ iw: w, ih: h, titolo: nome, codice: codice || '', zoom: 100, sel: 'prod' });
      const resto = this.state.boot ? Math.max(0, (this._bootDur || 0) - (Date.now() - (this._bootT || 0))) : 0;
      const avvia = () => { this.dimensiona(); this.adatta(); this.disegna(); this.scontornaAuto(this.livelli[0], 'Apri e scontorna'); };
      if (this.props.onUnsavedChange) this.props.onUnsavedChange(false);
      if (!this.state.boot) { setTimeout(avvia, 30); return; }
      this.chiudiAvvio(avvia);
    }).catch((e) => { if (gen !== this._gen) return; this.avviso((e && e.message) || 'Non riesco ad aprire questa immagine.', 7000); if (this.state.boot) this.chiudiAvvio(); });
  }
  // chiude la schermata di avvio quando la barra ha finito
  chiudiAvvio(dopo) {
    const resto = Math.max(0, (this._bootDur || 0) - (Date.now() - (this._bootT || 0)));
    setTimeout(() => (this._bootLib || Promise.resolve()).then(() => {
      this.setState({ bootMsg: 'Pronto', bootPct: 100 });
      setTimeout(() => { this.setState({ bootFade: true }); setTimeout(() => { this.setState({ boot: false }); if (dopo) dopo(); }, 480); }, 380);
    }), resto + 30);
  }
  // salva: sul prodotto (come prima) oppure scarica il PNG
  async salva() {
    const p = this.props;
    if (!this.livelli.length) return;
    if (!p.onSave) { this.salvaPng(); return; }
    if (this._salvo) return;
    this._salvo = true; this.setState({ msg: 'Salvataggio in corso...', menu: '' });
    try {
      const out = this.esporta();
      const st = await canvasToStoredImage(out, { transparent: this.state.bd === 'none', key: (p.product && p.product.id) || 'nuovo' });
      await p.onSave(st.url);
      if (p.onUnsavedChange) p.onUnsavedChange(false);
      const t = st.storage === 'cloud' ? 'Immagine salvata sul prodotto.' : 'Immagine salvata sul prodotto (incorporata nella scheda).';
      this.avviso(t); if (p.notify) p.notify('ok', t);
    } catch (e) {
      const t = (e && e.message) || 'Salvataggio non riuscito.';
      this.avviso(t, 6000); if (p.notify) p.notify('err', t);
    } finally { this._salvo = false; }
  }
  dimensiona() {
    for (const c of [this.cv, this.ov]) if (c && (c.width !== this.doc.w || c.height !== this.doc.h)) { c.width = this.doc.w; c.height = this.doc.h; }
  }
  adatta() {
    const a = this.$id('psArea');
    if (!a || !this.livelli.length || !a.clientWidth || !a.clientHeight) return;
    const fit = Math.min((a.clientWidth - 38) / this.doc.w, (a.clientHeight - 38) / this.doc.h, 2);
    this.setState({ fit: Math.max(0.03, fit) });
  }
  zoomDi(v) { const Z = [25, 33, 50, 67, 100, 150, 200, 300, 400, 600, 800], z = this.state.zoom; let n = v > 0 ? Z.find((q) => q > z) : Z.slice().reverse().find((q) => q < z); this.setState({ zoom: n || z }); }
  pixelReali() { this.setState({ zoom: Math.round(100 / this.state.fit) }); }
  avviso(t, ms) { this.setState({ msg: t }); clearTimeout(this._mt); this._mt = setTimeout(() => this.setState({ msg: '' }), ms || 3500); }

  // ---------- cronologia (pannello Storia)
  salvaStoria(nome, pix) {
    if (typeof nome === 'boolean' || nome === undefined) { pix = nome; nome = 'Modifica'; }
    if (pix) this.tocca();
    const prima = this.hist[this.hi];
    const voce = { nome, doc: { ...this.doc }, sel: this.state.sel, livelli: this.livelli.map((l) => {
      const o = { ...l, st: JSON.parse(JSON.stringify(l.st)), _c: null };
      if (l.pts) o.pts = JSON.parse(JSON.stringify(l.pts));
      if (l.tipo === 'img') {
        const p = prima && prima.livelli.find((q) => q.id === l.id && q.ver === l.ver && q.cut);
        if (p && !l.sporco) { o.cut = p.cut; o.orig = p.orig; } else { o.cut = copiaTela(l.cut); o.orig = copiaTela(l.orig); }
        l.sporco = false; o.sporco = false;
      }
      return o;
    }) };
    this.hist = this.hist.slice(0, this.hi + 1); this.hist.push(voce);
    while (this.hist.length > 20) this.hist.shift();
    this.hi = this.hist.length - 1; this.lim = null;
    if (this.hist.length > 1 && this.props.onUnsavedChange) this.props.onUnsavedChange(true);
    this.miniature();
    this.setState({ hv: this.state.hv + 1 });
  }
  applica(v) {
    this.doc = { ...v.doc };
    this.livelli = v.livelli.map((l) => { const o = { ...l, st: JSON.parse(JSON.stringify(l.st)), _c: null }; if (l.pts) o.pts = JSON.parse(JSON.stringify(l.pts)); if (l.tipo === 'img') { o.cut = copiaTela(l.cut); o.orig = copiaTela(l.orig); } return o; });
    this.lim = null;
    if (this.sel && (this.sel.width !== this.doc.w || this.sel.height !== this.doc.h)) this.sel = null;
    const sel = this.livelli.find((l) => l.id === this.state.sel) ? this.state.sel : v.sel;
    this.miniature();
    this.setState({ iw: this.doc.w, ih: this.doc.h, hv: this.state.hv + 1, sel });
    setTimeout(() => { this.dimensiona(); this.adatta(); this.disegna(); this.ridisegnaOv(); }, 30);
  }
  annulla() { if (this.hi > 0) { this.hi--; this.applica(this.hist[this.hi]); } }
  ripeti() { if (this.hi < this.hist.length - 1) { this.hi++; this.applica(this.hist[this.hi]); } }
  vaiStoria(i) { if (i >= 0 && i < this.hist.length && i !== this.hi) { this.hi = i; this.applica(this.hist[i]); } }
  miniature() {
    for (const l of this.livelli) {
      const key = l.ver + '|' + l.tipo + '|' + JSON.stringify(l.tipo === 'testo' ? [l.testo, l.col, l.font] : l.tipo === 'forma' ? [l.forma, l.fcol, l.str, l.lati] : 0);
      if (l._tk === key) continue;
      const b = this.contenuto(l); if (!b) continue;
      const t = nuovaTela(68, 52), g = t.getContext('2d'), k = Math.min(68 / b.width, 52 / b.height);
      g.drawImage(b, (68 - b.width * k) / 2, (52 - b.height * k) / 2, b.width * k, b.height * k);
      try { l._thumb = t.toDataURL(); } catch (e) { l._thumb = ''; }
      l._tk = key;
    }
  }

  // ---------- geometria dei livelli
  matrice(l) { const r = l.rot * Math.PI / 180; return { c: Math.cos(r), s: Math.sin(r) }; }
  aLocale(l, p) {
    const { c, s } = this.matrice(l), dx = p.x - l.x, dy = p.y - l.y;
    const rx = dx * c + dy * s, ry = -dx * s + dy * c;
    return { x: rx / l.sx + l.lw / 2, y: ry / l.sy + l.lh / 2 };
  }
  aDoc(l, x, y) {
    const { c, s } = this.matrice(l), lx = (x - l.lw / 2) * l.sx, ly = (y - l.lh / 2) * l.sy;
    return { x: l.x + lx * c - ly * s, y: l.y + lx * s + ly * c };
  }
  angoli(l) { return [this.aDoc(l, 0, 0), this.aDoc(l, l.lw, 0), this.aDoc(l, l.lw, l.lh), this.aDoc(l, 0, l.lh)]; }
  // disegna i soli pixel del livello (senza stili) nello spazio del documento
  livelloInDoc(l, conEffetti) {
    const t = nuovaTela(this.doc.w, this.doc.h), g = t.getContext('2d');
    if (conEffetti) { this.disegnaLivello(g, l); return t; }
    g.translate(l.x, l.y); g.rotate(l.rot * Math.PI / 180); g.scale(l.sx, l.sy); g.drawImage(this.contenuto(l), -l.lw / 2, -l.lh / 2);
    return t;
  }
  // porta una maschera del documento dentro un livello
  mascheraLocale(l, m) {
    const c = nuovaTela(l.lw, l.lh), g = c.getContext('2d');
    g.translate(l.lw / 2, l.lh / 2); g.scale(1 / l.sx, 1 / l.sy); g.rotate(-l.rot * Math.PI / 180); g.translate(-l.x, -l.y);
    g.drawImage(m, 0, 0); return c;
  }
  selLocale(l) { return this.sel ? this.mascheraLocale(l, this.sel) : null; }
  colpito(p) {
    for (let i = this.livelli.length - 1; i >= 0; i--) {
      const l = this.livelli[i]; if (!l.vis) continue;
      const q = this.aLocale(l, p);
      if (q.x < 0 || q.y < 0 || q.x > l.lw || q.y > l.lh) continue;
      if (l.tipo === 'img') { const d = l.cut.getContext('2d').getImageData(Math.min(l.lw - 1, Math.floor(q.x)), Math.min(l.lh - 1, Math.floor(q.y)), 1, 1).data; if (d[3] < 10 && this.livelli.length > 1) continue; }
      return l;
    }
    return null;
  }

  // ---------- contenuto di ogni livello (prima degli stili)
  misuraTesto(l) {
    const g = nuovaTela(1, 1).getContext('2d');
    g.font = this.fontDi(l);
    const righe = (l.caps ? l.testo.toUpperCase() : l.testo).split('\n');
    const larg = (t) => g.measureText(t).width + Math.max(0, t.length - 1) * l.sp * l.size / 1000;
    const w = Math.max(10, ...righe.map(larg));
    return { righe, w: Math.ceil(w + l.size * 0.2), h: Math.ceil(righe.length * l.size * l.inter + l.size * 0.3), larg };
  }
  fontDi(l) { return (l.it ? 'italic ' : '') + (l.bold ? 'bold ' : '') + l.size + 'px "' + l.font + '", sans-serif'; }
  aggiornaTesto(l) { const m = this.misuraTesto(l); l.lw = m.w; l.lh = m.h; }
  percorsoForma(g, l) {
    const sw = l.sw || 0, w = l.lw, h = l.lh, m = sw / 2, cx = w / 2, cy = h / 2, rx = Math.max(1, w / 2 - m), ry = Math.max(1, h / 2 - m);
    g.beginPath();
    if (l.forma === 'ellisse') g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    else if (l.forma === 'linea') g.rect(0, 0, w, h);
    else if (l.forma === 'poli' || l.forma === 'stella') {
      const n = Math.max(3, l.lati || 5), tot = l.forma === 'stella' ? n * 2 : n;
      for (let i = 0; i < tot; i++) { const a = -Math.PI / 2 + (i / tot) * Math.PI * 2, f = l.forma === 'stella' && i % 2 ? 0.45 : 1; const x = cx + Math.cos(a) * rx * f, y = cy + Math.sin(a) * ry * f; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath();
    } else if (l.forma === 'freccia') {
      const P = [[m, h * 0.32], [w * 0.6, h * 0.32], [w * 0.6, m], [w - m, h / 2], [w * 0.6, h - m], [w * 0.6, h * 0.68], [m, h * 0.68]];
      P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    } else if (l.forma === 'cuore') {
      g.moveTo(cx, h - m); g.bezierCurveTo(cx - w * 0.55, h * 0.62, m, h * 0.3, m + w * 0.02, h * 0.28); g.bezierCurveTo(m + w * 0.04, h * 0.02, cx - w * 0.02, -h * 0.02, cx, h * 0.24);
      g.bezierCurveTo(cx + w * 0.02, -h * 0.02, w - m - w * 0.04, h * 0.02, w - m - w * 0.02, h * 0.28); g.bezierCurveTo(w - m, h * 0.3, cx + w * 0.55, h * 0.62, cx, h - m); g.closePath();
    } else if (l.forma === 'trac' && l.pts) {
      const X = (v) => m + v * (w - sw), Y = (v) => m + v * (h - sw), P = l.pts;
      g.moveTo(X(P[0].x), Y(P[0].y));
      for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; if (i === P.length && !l.chiuso) break; g.bezierCurveTo(X(a.ox), Y(a.oy), X(b.ix), Y(b.iy), X(b.x), Y(b.y)); }
      if (l.chiuso) g.closePath();
    } else { const r = l.forma === 'arrot' ? Math.min(l.rad || 0, w / 2, h / 2) : 0; if (g.roundRect) g.roundRect(m, m, w - sw, h - sw, r); else g.rect(m, m, w - sw, h - sw); }
  }
  contenuto(l) {
    if (l.tipo === 'img') return l.cut;
    if (l.tipo === 'testo') {
      const m = this.misuraTesto(l), c = nuovaTela(m.w, m.h), g = c.getContext('2d');
      g.font = this.fontDi(l); g.fillStyle = l.col; g.textBaseline = 'alphabetic';
      m.righe.forEach((t, i) => {
        const w = m.larg(t), y = (i + 0.85) * l.size * l.inter + l.size * 0.1;
        const x0 = l.al === 'c' ? (m.w - w) / 2 : l.al === 'r' ? m.w - w - l.size * 0.1 : l.size * 0.1;
        let x = x0;
        if (!l.sp) g.fillText(t, x, y);
        else for (const ch of t) { g.fillText(ch, x, y); x += g.measureText(ch).width + l.sp * l.size / 1000; }
        if (l.und) g.fillRect(x0, y + l.size * 0.1, w, Math.max(1, l.size / 14));
      });
      return c;
    }
    if (l.tipo === 'forma') {
      const c = nuovaTela(l.lw, l.lh), g = c.getContext('2d');
      this.percorsoForma(g, l);
      if (l.forma === 'linea') { g.fillStyle = l.str; g.fill(); return c; }
      if (!l.noFill) { g.fillStyle = l.fcol; g.fill(); }
      if (l.sw) { g.lineWidth = l.sw; g.lineJoin = 'round'; g.strokeStyle = l.str; g.stroke(); }
      return c;
    }
    return null;
  }
  sagoma(b, col) { const c = nuovaTela(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
  inversa(b, pad) { const c = nuovaTela(b.width + pad * 2, b.height + pad * 2), g = c.getContext('2d'); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(b, pad, pad); return c; }
  dilata(b, r) {
    const c = nuovaTela(b.width + r * 2, b.height + r * 2), g = c.getContext('2d'), n = Math.max(12, Math.min(48, Math.round(r * 2)));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.drawImage(b, r + Math.cos(a) * r, r + Math.sin(a) * r); }
    g.drawImage(b, r, r); return c;
  }
  // livello con i suoi stili, con margine intorno
  stilizzato(l) {
    let base = this.contenuto(l);
    if (l.id === 'prod' && (this.state.shadow || this.state.sticker)) base = this.effettiProdotto(base);
    const st = l.st, on = (k) => st[k] && st[k].on;
    let pad = 2;
    if (on('ombra')) pad = Math.max(pad, st.ombra.dist + st.ombra.dim * 2);
    if (on('bagliore')) pad = Math.max(pad, st.bagliore.dim * 2 + 2);
    if (on('traccia')) pad = Math.max(pad, st.traccia.dim + 2);
    pad = Math.ceil(pad);
    const w = base.width, h = base.height, c = nuovaTela(w + pad * 2, h + pad * 2), g = c.getContext('2d');
    const rad = (a) => a * Math.PI / 180;
    const sotto = (img, x, y, op, blur) => { g.save(); g.globalAlpha = op / 100; if (blur > 0.2) { const b = sfocaLibera(img, blur); g.drawImage(b.c, x - b.p, y - b.p); } else g.drawImage(img, x, y); g.restore(); };
    if (on('ombra')) { const o = st.ombra, a = rad(o.ang); sotto(this.sagoma(base, o.col), pad - Math.cos(a) * o.dist, pad + Math.sin(a) * o.dist, o.op, o.dim / 2); }
    if (on('bagliore')) {
      const o = st.bagliore, s = o.est ? this.dilata(this.sagoma(base, o.col), Math.round(o.dim * o.est / 100)) : this.sagoma(base, o.col), off = (s.width - w) / 2;
      sotto(s, pad - off, pad - off, o.op, o.dim / 2 * (1 - o.est / 100) + 0.5);
    }
    if (on('traccia') && st.traccia.pos !== 'int') {
      const o = st.traccia, r = Math.round(st.traccia.pos === 'cen' ? o.dim / 2 : o.dim), d = this.dilata(this.sagoma(base, o.col), r);
      sotto(d, pad - r, pad - r, o.op, 0);
    }
    const k = nuovaTela(w, h), kg = k.getContext('2d');
    kg.globalAlpha = (l.fill == null ? 100 : l.fill) / 100; kg.drawImage(base, 0, 0); kg.globalAlpha = 1;
    const dentro = (img, x, y, op, blur) => { kg.save(); kg.globalAlpha = op / 100; kg.globalCompositeOperation = 'source-atop'; if (blur > 0.2) { const b = sfocaLibera(img, blur); kg.drawImage(b.c, x - b.p, y - b.p); } else kg.drawImage(img, x, y); kg.restore(); };
    const maschera = (img) => { const t = nuovaTela(w, h), tg = t.getContext('2d'); tg.drawImage(img, 0, 0); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(base, 0, 0); return t; };
    if (on('colore')) { const o = st.colore, t = nuovaTela(w, h), tg = t.getContext('2d'); tg.fillStyle = o.col; tg.fillRect(0, 0, w, h); kg.save(); kg.globalAlpha = o.op / 100; kg.globalCompositeOperation = o.fus === 'source-over' ? 'source-atop' : o.fus; kg.drawImage(maschera(t), 0, 0); kg.restore(); }
    if (on('sfum')) {
      const o = st.sfum, a = rad(o.ang), cx = w / 2, cy = h / 2, L = Math.abs(w * Math.cos(a)) / 2 + Math.abs(h * Math.sin(a)) / 2;
      const t = nuovaTela(w, h), tg = t.getContext('2d'), gr = tg.createLinearGradient(cx - Math.cos(a) * L, cy + Math.sin(a) * L, cx + Math.cos(a) * L, cy - Math.sin(a) * L);
      gr.addColorStop(0, o.a); gr.addColorStop(1, o.b); tg.fillStyle = gr; tg.fillRect(0, 0, w, h);
      kg.save(); kg.globalAlpha = o.op / 100; kg.globalCompositeOperation = o.fus === 'source-over' ? 'source-atop' : o.fus; kg.drawImage(maschera(t), 0, 0); kg.restore();
    }
    if (on('raso')) {
      const o = st.raso, a = rad(o.ang), s = this.sagoma(base, o.col), t = nuovaTela(w, h), tg = t.getContext('2d');
      tg.drawImage(s, Math.cos(a) * o.dist, -Math.sin(a) * o.dist); tg.globalCompositeOperation = 'xor'; tg.drawImage(s, -Math.cos(a) * o.dist, Math.sin(a) * o.dist);
      dentro(maschera(sfoca(t, o.dim / 2)), 0, 0, o.op, 0);
    }
    if (on('ombraInt')) { const o = st.ombraInt, a = rad(o.ang), P = Math.ceil(o.dist + o.dim * 2 + 2), inv = this.sagoma(this.inversa(base, P), o.col); dentro(inv, -P - Math.cos(a) * o.dist, -P + Math.sin(a) * o.dist, o.op, o.dim / 2); }
    if (on('baglInt')) { const o = st.baglInt, P = Math.ceil(o.dim * 2 + 2), inv = this.sagoma(this.inversa(base, P), o.col); dentro(inv, -P, -P, o.op, o.dim / 2); }
    if (on('smusso')) {
      const o = st.smusso, a = rad(o.ang), d = Math.max(1, o.dim * o.prof / 100 / 2), P = Math.ceil(o.dim * 2 + d + 2);
      const inv = this.inversa(base, P);
      dentro(this.sagoma(inv, o.ombra), -P - Math.cos(a) * d, -P + Math.sin(a) * d, o.opO, o.dim / 2);
      dentro(this.sagoma(inv, o.luce), -P + Math.cos(a) * d, -P - Math.sin(a) * d, o.opL, o.dim / 2);
    }
    if (on('traccia') && st.traccia.pos !== 'est') {
      const o = st.traccia, r = Math.round(o.pos === 'cen' ? o.dim / 2 : o.dim), P = r + 2, inv = this.dilata(this.sagoma(this.inversa(base, P), o.col), r);
      dentro(inv, -P - r, -P - r, o.op, 0);
    }
    g.drawImage(k, pad, pad);
    return { c, pad };
  }
  effettiProdotto(b) {
    const s = this.state, w = b.width, h = b.height, c = nuovaTela(w, h), g = c.getContext('2d');
    const L = this.limitiDi(b);
    if (s.shadow && L) {
      const cx = L.x + L.w / 2, cy = L.y + L.h - L.h * 0.01, rx = L.w * 0.48, ry = Math.max(6, L.h * 0.06);
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      rg.addColorStop(0, 'rgba(0,0,0,0.45)'); rg.addColorStop(0.6, 'rgba(0,0,0,0.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
    }
    if (s.sticker) { const t = this.sagoma(b, '#ffffff'), r = Math.max(1, s.stroke * w / 500); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); } }
    g.drawImage(b, 0, 0); return c;
  }
  limitiDi(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  limiti() { if (!this.lim) this.lim = this.cut ? this.limitiDi(this.cut) : null; return this.lim; }

  // ---------- disegno del documento
  chiaveCache(l) {
    const s = this.state;
    return JSON.stringify([l.ver, l.tipo, l.testo, l.font, l.size, l.col, l.bold, l.it, l.und, l.caps, l.al, l.inter, l.sp, l.forma, l.fcol, l.noFill, l.str, l.sw, l.rad, l.lati, l.pts, l.lw, l.lh, l.fill, l.st, l.id === 'prod' ? [s.shadow, s.sticker, s.stroke] : 0]);
  }
  disegnaLivello(g, l) {
    const key = this.chiaveCache(l);
    if (!l._c || l._ck !== key) { l._c = this.stilizzato(l); l._ck = key; }
    const { c, pad } = l._c;
    g.save();
    g.globalAlpha = l.op / 100; g.globalCompositeOperation = l.fus || 'source-over';
    g.translate(l.x, l.y); g.rotate(l.rot * Math.PI / 180); g.scale(l.sx, l.sy);
    g.drawImage(c, -l.lw / 2 - pad, -l.lh / 2 - pad);
    g.restore();
  }
  disegnaSfondo(g, w, h) {
    const s = this.state;
    if (s.bd === 'solid') { g.fillStyle = COLORI[s.color][1]; g.fillRect(0, 0, w, h); }
    if (s.bd === 'grad') {
      const [a, b, ang] = SFUM[s.grad];
      const lg = ang === 180 ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, h);
      lg.addColorStop(0, a); lg.addColorStop(1, b); g.fillStyle = lg; g.fillRect(0, 0, w, h);
    }
    if (s.bd === 'blur' && this.prod()) {
      const key = [s.blur, this.prod().ver, w, h].join('|');
      if (this._bdk !== key) { const t = nuovaTela(w, h); t.getContext('2d').drawImage(this.prod().orig, -w * 0.05, -h * 0.05, w * 1.1, h * 1.1); this._bdc = sfoca(t, Math.round(s.blur * w / 400)); this._bdk = key; }
      g.drawImage(this._bdc, 0, 0);
    }
  }
  disegna() {
    const cv = this.cv;
    if (!cv || !this.livelli.length) return;
    this.dimensiona();
    const g = cv.getContext('2d'), w = cv.width, h = cv.height;
    g.clearRect(0, 0, w, h);
    this.disegnaSfondo(g, w, h);
    for (const l of this.livelli) if (l.vis) this.disegnaLivello(g, l);
  }
  pianifica() { if (this._raf) return; this._raf = requestAnimationFrame(() => { this._raf = 0; this.disegna(); this.ridisegnaOv(this.tr ? this._cur : undefined); }); }
  pulisciOv() { if (this.ov) this.ov.getContext('2d').clearRect(0, 0, this.ov.width, this.ov.height); }
  scalaVista() { const r = this.cv ? this.cv.getBoundingClientRect() : null; return r && r.width ? this.cv.width / r.width : 1; }
  maniglie(l) {
    const P = this.angoli(l), m = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const top = m(P[0], P[1]), sc = this.scalaVista(), { c, s } = this.matrice(l), up = l.sy < 0 ? -1 : 1;
    let rot = { x: top.x + s * 26 * sc * up, y: top.y - c * 26 * sc * up };
    if (rot.x < 6 * sc || rot.y < 6 * sc || rot.x > this.doc.w - 6 * sc || rot.y > this.doc.h - 6 * sc) rot = { x: top.x - s * 26 * sc * up, y: top.y + c * 26 * sc * up };
    return { P, h: { nw: P[0], ne: P[1], se: P[2], sw: P[3], n: top, e: m(P[1], P[2]), s: m(P[2], P[3]), w: m(P[3], P[0]), rot } };
  }
  // formiche in marcia della selezione, calcolate alla risoluzione dello schermo
  bordiSel() {
    const sc = Math.max(1, this.scalaVista()), key = this.selV + '|' + sc.toFixed(2);
    if (this._bk === key) return this._be;
    const W = Math.max(1, Math.round(this.doc.w / sc)), H = Math.max(1, Math.round(this.doc.h / sc));
    const m = nuovaTela(W, H), mg = m.getContext('2d'); mg.drawImage(this.sel, 0, 0, W, H);
    const d = mg.getImageData(0, 0, W, H).data, A = new Uint8Array(W * H);
    for (let k = 0; k < W * H; k++) A[k] = d[k * 4 + 3] >= 128 ? 1 : 0;
    const fr = [0, 1].map(() => mg.createImageData(W, H));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (!A[k]) continue;
      if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && A[k - 1] && A[k + 1] && A[k - W] && A[k + W]) continue;
      for (let f = 0; f < 2; f++) { const nero = (((x + y) >> 2) & 1) ^ f, i = k * 4, v = nero ? 0 : 255; fr[f].data[i] = fr[f].data[i + 1] = fr[f].data[i + 2] = v; fr[f].data[i + 3] = 255; }
    }
    this._be = fr.map((id) => daDati(id)); this._bk = key;
    return this._be;
  }
  ridisegnaOv(cursore) {
    const o = this.ov; if (!o) return;
    const g = o.getContext('2d'), sc = this.scalaVista(), s = this.state, l = this.L;
    g.clearRect(0, 0, o.width, o.height);
    if (this.sel) { const e = this.bordiSel(); g.imageSmoothingEnabled = false; g.drawImage(e[this.fase], 0, 0, o.width, o.height); g.imageSmoothingEnabled = true; }
    if (this.cropR) this.ovTaglio(g, sc);
    if (this.trac || this.poly) this.ovTracciato(g, sc);
    if (this.cloneSrc && s.tool === 'clone') { const p = this.cloneSrc, r = 7 * sc; g.save(); g.lineWidth = sc; g.strokeStyle = '#000'; g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.moveTo(p.x - r * 1.6, p.y); g.lineTo(p.x + r * 1.6, p.y); g.moveTo(p.x, p.y - r * 1.6); g.lineTo(p.x, p.y + r * 1.6); g.stroke(); g.restore(); }
    if (this.ovExtra) this.ovExtra(g, sc);
    if (cursore) this.anello(g, cursore, sc);
    if (!l || !l.vis || !['move', 'text', 'shape'].includes(s.tool)) return;
    const { P, h } = this.maniglie(l);
    g.save(); g.lineWidth = sc; g.strokeStyle = '#000'; g.setLineDash([]);
    g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke();
    if (s.tool === 'move' && !l.lock) {
      g.beginPath(); g.moveTo(h.n.x, h.n.y); g.lineTo(h.rot.x, h.rot.y); g.stroke();
      const q = 4 * sc;
      for (const k of ['nw', 'ne', 'se', 'sw', 'n', 'e', 's', 'w']) { const p = h[k]; g.fillStyle = '#fff'; g.fillRect(p.x - q, p.y - q, q * 2, q * 2); g.strokeRect(p.x - q, p.y - q, q * 2, q * 2); }
      g.beginPath(); g.arc(h.rot.x, h.rot.y, q * 1.2, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.stroke();
    }
    g.restore();
  }
  // cerchio del pennello sotto il dito/mouse
  anello(g, p, sc) {
    const s = this.state, pen = ['brush', 'pencil', 'clone', 'histb', 'sbr', 'eraser', 'bgera', 'blurT', 'sharpT', 'smudge', 'dodge', 'burn', 'sponge'].includes(s.tool);
    const dim = s.tool === 'fix' ? s.size : pen ? s.bSize : 0; if (!dim) return;
    const r = dim / 2;
    g.save(); g.lineWidth = Math.max(1, sc);
    g.strokeStyle = '#000'; g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, r + sc, 0, Math.PI * 2); g.stroke();
    if (pen && s.bHard < 100 && s.tool !== 'pencil') { g.setLineDash([2 * sc, 2 * sc]); g.strokeStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(p.x, p.y, Math.max(1, r * s.bHard / 100), 0, Math.PI * 2); g.stroke(); }
    g.restore();
  }

  // ======================= GESTI SULLA TELA =======================
  pos(e) {
    const r = this.cv.getBoundingClientRect(), sc = this.cv.width / r.width;
    return { x: (e.clientX - r.left) * sc, y: (e.clientY - r.top) * (this.cv.height / r.height), sc };
  }
  loc(p) { const l = this.pixL, q = this.aLocale(l, p); return { x: q.x, y: q.y, sc: p.sc / Math.abs(l.sx) }; }
  cursore(p) { this._cur = p; if (!this._crf) this._crf = requestAnimationFrame(() => { this._crf = 0; this.ridisegnaOv(this._cur); }); }
  giu(e) {
    if (!this.livelli.length || this.state.lavoro) return;
    if (this.state.menu || this.state.fly >= 0) this.setState({ menu: '', fly: -1 });
    const t = this.state.tool, p = this.pos(e);
    e.preventDefault();
    this.mod = { shift: e.shiftKey, alt: e.altKey || e.button === 2 };
    const cattura = () => { try { this.cv.setPointerCapture(e.pointerId); } catch (x) {} };
    if (t === 'move') return this.giuSposta(p, cattura);
    if (t === 'text') {
      const hit = this.colpito(p);
      if (hit && hit.tipo === 'testo') { this.setState({ sel: hit.id }); setTimeout(() => { const tx = this.$id('psTxt'); if (tx) tx.focus(); }, 60); return; }
      return this.nuovoTesto(p);
    }
    if (['shape', 'mrect', 'mell', 'grad'].includes(t)) { cattura(); this.drag = { k: t === 'shape' ? 'shape' : t === 'grad' ? 'grad' : 'marq', p0: p, p1: p }; this.attivo = true; return; }
    if (t === 'lasso') { cattura(); this.drag = { k: 'lasso', pts: [p] }; this.attivo = true; return; }
    if (t === 'lassoP') return this.puntoPoly(p);
    if (t === 'wand') return this.bacchettaSel(p);
    if (t === 'crop') { cattura(); return this.giuTaglio(p); }
    if (t === 'eyedrop') { cattura(); this.attivo = true; this.drag = { k: 'eye' }; return this.contagocce(p); }
    if (t === 'hand') { const a = this.$id('psArea'); cattura(); this.drag = { k: 'hand', x: e.clientX, y: e.clientY, sl: a.scrollLeft, st: a.scrollTop }; this.attivo = true; return; }
    if (t === 'zoom') return this.zoomDi(this.mod.alt || this.state.zoomOut ? -1 : 1);
    if (t === 'pen') { cattura(); return this.giuPenna(p); }
    if (t === 'bucket') return this.secchiello(p);
    if (t === 'magic') return this.gommaMagica(p);
    if (t === 'fix') {
      const L = this.destinazione('modifica'); if (!L) return;
      cattura(); const q = this.loc(p);
      this.attivo = true; this.last = q; this.fixL = L;
      this.mask = nuovaTela(L.cut.width, L.cut.height); this.ovPts = [p];
      this.segnaRipara(q, q, q.sc); this.ovRipara(p); return;
    }
    if (t === 'clone' && (this.mod.alt || this.state.cloneSet)) { this.cloneSrc = { x: p.x, y: p.y }; this.cloneOff = null; this.setState({ cloneSet: false }); this.avviso('Origine impostata: ora dipingi dove vuoi copiare.'); this.ridisegnaOv(); return; }
    if (this.inizioTratto(t, p)) { cattura(); this.attivo = true; }
  }
  muovi(e) {
    if (!this.livelli.length) return;
    const t = this.state.tool, p = this.pos(e);
    if (this.tr) { this.muoviTratto(p); this._cur = p; return; }
    const d = this.drag;
    if (d) {
      if (d.k === 'hand') { const a = this.$id('psArea'); a.scrollLeft = d.sl - (e.clientX - d.x); a.scrollTop = d.st - (e.clientY - d.y); return; }
      if (d.k === 'eye') return this.contagocce(p);
      if (d.k === 'lasso') { d.pts.push(p); this.ridisegnaOv(); return; }
      if (d.k === 'penHandle') { if (Math.hypot(p.x - d.pt.x, p.y - d.pt.y) > 3 * p.sc) { d.pt.ox = p.x; d.pt.oy = p.y; d.pt.ix = 2 * d.pt.x - p.x; d.pt.iy = 2 * d.pt.y - p.y; } this.ridisegnaOv(); return; }
      if (d.k === 'crop' || d.k === 'cropMove') return this.muoviTaglio(p, e.shiftKey);
      if (['marq', 'shape', 'grad'].includes(d.k)) { d.p1 = p; if (d.k === 'grad' && e.shiftKey) { const dx = p.x - d.p0.x, dy = p.y - d.p0.y, a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), L = Math.hypot(dx, dy); d.p1 = { x: d.p0.x + Math.cos(a) * L, y: d.p0.y + Math.sin(a) * L }; } if (e.shiftKey && d.k !== 'grad') { const s = Math.max(Math.abs(p.x - d.p0.x), Math.abs(p.y - d.p0.y)); d.p1 = { x: d.p0.x + Math.sign(p.x - d.p0.x) * s, y: d.p0.y + Math.sign(p.y - d.p0.y) * s }; } this.ridisegnaOv(); return; }
      return this.muoviSposta(p, e);
    }
    if (this.poly) { this.poly.cur = p; this.ridisegnaOv(); return; }
    if (t === 'fix' && this.attivo) { const q = this.loc(p); this.segnaRipara(this.last, q, q.sc); this.last = q; this.ovPts.push(p); this.ovRipara(p); return; }
    if (['brush', 'pencil', 'clone', 'histb', 'sbr', 'eraser', 'bgera', 'blurT', 'sharpT', 'smudge', 'dodge', 'burn', 'sponge', 'fix'].includes(t)) this.cursore(p);
  }
  su() {
    if (this.tr) { this.attivo = false; this.fineTratto(); return; }
    const d = this.drag;
    if (d) {
      this.drag = null; this.attivo = false;
      if (d.k === 'shape') return this.fineForma(d);
      if (d.k === 'marq') return this.fineMarq(d);
      if (d.k === 'lasso') return this.fineLasso(d.pts);
      if (d.k === 'grad') { if (Math.hypot(d.p1.x - d.p0.x, d.p1.y - d.p0.y) > 2) this.applicaSfumatura(d.p0, d.p1); this.ridisegnaOv(); return; }
      if (d.k === 'crop' || d.k === 'cropMove') { if (this.cropR && (this.cropR.w < 4 || this.cropR.h < 4)) this.cropR = null; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1 }); return; }
      if (d.k === 'penHandle') { this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1 }); return; }
      if (d.k === 'eye' || d.k === 'hand') return;
      if (d.l && (d.l.x !== d.o.x || d.l.y !== d.o.y || d.l.sx !== d.o.sx || d.l.sy !== d.o.sy || d.l.rot !== d.o.rot)) this.salvaStoria(d.k === 'move' ? 'Sposta' : d.k === 'rot' ? 'Ruota' : 'Scala');
      this.ridisegnaOv();
      return;
    }
    if (!this.attivo) return;
    this.attivo = false;
    if (this.state.tool === 'fix') {
      const L = this.fixL || this.pixL, w = L.cut.width, h = L.cut.height, md = this.mask.getContext('2d').getImageData(0, 0, w, h).data;
      const m = new Uint8Array(w * h); let n = 0;
      for (let i = 0; i < m.length; i++) if (md[i * 4 + 3] > 0) { m[i] = 1; n++; }
      this.ridisegnaOv();
      if (n) {
        this.setState({ lavoro: true, msg: 'Ricostruisco con l’intelligenza artificiale...' });
        this.riparaZona(m, true).then((ia) => { this.salvaStoria('Ripristina', true); this.disegna(); this.setState({ lavoro: false }); this.avviso(ia ? 'Zona ricostruita con l’intelligenza artificiale.' : 'Zona ricostruita (metodo semplice: ' + this.iaErrore + ').', 6000); });
      }
    }
  }
  doppio(e) {
    const p = this.pos(e), t = this.state.tool;
    if (t === 'crop' && this.cropR) return this.applicaTaglio();
    if (t === 'lassoP' && this.poly) return this.chiudiPoly();
    const h = this.colpito(p);
    if (h && h.tipo === 'testo') { this.setState({ sel: h.id, tool: 'text' }); setTimeout(() => { const tx = this.$id('psTxt'); if (tx) tx.focus(); }, 60); }
  }
  ovRipara(p) {
    const o = this.ov, g = o.getContext('2d'), pts = this.ovPts;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = this.state.size * p.sc; g.strokeStyle = 'rgba(255,40,40,0.45)';
    g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (const z of pts) g.lineTo(z.x + 0.01, z.y + 0.01); g.stroke(); g.restore();
  }
  // anteprime dei trascinamenti
  ovExtra(g, sc) {
    const d = this.drag; if (!d) return;
    g.save(); g.lineWidth = sc;
    const tratt = (fn) => { g.setLineDash([4 * sc, 4 * sc]); g.strokeStyle = '#000'; fn(); g.stroke(); g.lineDashOffset = 4 * sc; g.strokeStyle = '#fff'; fn(); g.stroke(); };
    if (d.k === 'marq' || d.k === 'shape') {
      const x = Math.min(d.p0.x, d.p1.x), y = Math.min(d.p0.y, d.p1.y), w = Math.abs(d.p1.x - d.p0.x), h = Math.abs(d.p1.y - d.p0.y);
      const ell = (d.k === 'marq' && this.state.tool === 'mell') || (d.k === 'shape' && this.state.forma === 'ellisse');
      tratt(() => { g.beginPath(); if (ell) g.ellipse(x + w / 2, y + h / 2, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2); else g.rect(x, y, w, h); });
    }
    if (d.k === 'lasso' && d.pts.length > 1) tratt(() => { g.beginPath(); g.moveTo(d.pts[0].x, d.pts[0].y); for (const q of d.pts) g.lineTo(q.x, q.y); });
    if (d.k === 'grad') {
      g.setLineDash([]); g.strokeStyle = '#000'; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(d.p0.x, d.p0.y); g.lineTo(d.p1.x, d.p1.y); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = sc; g.stroke();
      for (const q of [d.p0, d.p1]) { g.fillStyle = '#fff'; g.fillRect(q.x - 3 * sc, q.y - 3 * sc, 6 * sc, 6 * sc); g.strokeStyle = '#000'; g.strokeRect(q.x - 3 * sc, q.y - 3 * sc, 6 * sc, 6 * sc); }
    }
    g.restore();
  }

  // ======================= SPOSTA E TRASFORMA =======================
  giuSposta(p, cattura) {
    const l = this.L;
    if (l && !l.lock) {
      const { h } = this.maniglie(l), r = 10 * p.sc;
      for (const k of ['rot', 'nw', 'ne', 'se', 'sw', 'n', 'e', 's', 'w']) if (Math.hypot(h[k].x - p.x, h[k].y - p.y) < r) { cattura(); this.drag = { k, l, p0: p, o: { x: l.x, y: l.y, sx: l.sx, sy: l.sy, rot: l.rot } }; this.attivo = true; return; }
    }
    const hit = this.colpito(p);
    if (hit && hit.id !== this.state.sel) this.setState({ sel: hit.id });
    const lh = hit || l;
    if (lh && !lh.lock && (hit || (l && this.dentro(l, p)))) { cattura(); this.drag = { k: 'move', l: lh, p0: p, o: { x: lh.x, y: lh.y, sx: lh.sx, sy: lh.sy, rot: lh.rot } }; this.attivo = true; }
  }
  dentro(l, p) { const q = this.aLocale(l, p); return q.x >= 0 && q.y >= 0 && q.x <= l.lw && q.y <= l.lh; }
  muoviSposta(p, e) {
    const d = this.drag, l = d.l;
    if (d.k === 'move') { l.x = d.o.x + p.x - d.p0.x; l.y = d.o.y + p.y - d.p0.y; }
    else if (d.k === 'rot') { let a = Math.atan2(p.y - l.y, p.x - l.x) * 180 / Math.PI + 90; if (e.shiftKey) a = Math.round(a / 15) * 15; l.rot = Math.round(((a % 360) + 360) % 360 * 10) / 10; }
    else if (['nw', 'ne', 'se', 'sw'].includes(d.k)) { const f = Math.hypot(p.x - d.o.x, p.y - d.o.y) / Math.max(1, Math.hypot(d.p0.x - d.o.x, d.p0.y - d.o.y)); l.sx = d.o.sx * f; l.sy = d.o.sy * f; }
    else {
      const { c, s } = this.matrice(l), dx = p.x - l.x, dy = p.y - l.y, lx = dx * c + dy * s, ly = -dx * s + dy * c;
      if (d.k === 'e' || d.k === 'w') l.sx = Math.sign(d.o.sx || 1) * Math.max(0.02, Math.abs(lx) * 2 / l.lw);
      else l.sy = Math.sign(d.o.sy || 1) * Math.max(0.02, Math.abs(ly) * 2 / l.lh);
    }
    this.pianifica(); this.setState({ hv: this.state.hv + 1 });
  }

  // ======================= LIVELLO DI DESTINAZIONE =======================
  destinazione(tipo) {
    let L = this.L || this.prod(); if (!L) return null;
    if (L.lock) { this.avviso('Il livello «' + L.nome + '» è bloccato: togli il blocco nel pannello Livelli.'); return null; }
    if (!L.vis) { this.avviso('Il livello «' + L.nome + '» è nascosto: rendilo visibile per modificarlo.'); return null; }
    if (L.tipo === 'img') return L;
    if (tipo === 'colore') return this.livelloVuoto(true);
    return this.rasterizza(L, true);
  }
  livelloVuoto(silenzioso, nome) {
    const w = this.doc.w, h = this.doc.h;
    const n = this.nuovoLivello({ tipo: 'img', nome: nome || 'Livello ' + this.livelli.length, orig: nuovaTela(w, h), cut: nuovaTela(w, h), lw: w, lh: h });
    const i = this.livelli.findIndex((q) => q.id === this.state.sel);
    this.livelli.splice(i < 0 ? this.livelli.length : i + 1, 0, n);
    this.state.sel = n.id; this.setState({ sel: n.id });
    if (!silenzioso) { this.salvaStoria('Nuovo livello'); this.disegna(); }
    return n;
  }
  rasterizza(L, silenzioso) {
    L = L || this.L; if (!L || L.tipo === 'img') return L;
    const c = this.contenuto(L);
    L.tipo = 'img'; L.orig = copiaTela(c); L.cut = c; L.lw = c.width; L.lh = c.height; L._c = null; this.tocca(L);
    if (!silenzioso) { this.salvaStoria('Rasterizza livello'); this.disegna(); }
    this.avviso('Livello «' + L.nome + '» rasterizzato.');
    return L;
  }
  compositoDoc(conSfondo) {
    const t = nuovaTela(this.doc.w, this.doc.h), g = t.getContext('2d');
    if (conSfondo) this.disegnaSfondo(g, t.width, t.height);
    for (const l of this.livelli) if (l.vis) this.disegnaLivello(g, l);
    return t;
  }

  // ======================= PENNELLI =======================
  punta(sz, hard, forma) {
    const key = forma + '|' + Math.round(sz * 4) + '|' + hard;
    this._pc = this._pc || new Map();
    if (this._pc.has(key)) return this._pc.get(key);
    if (this._pc.size > 60) this._pc.clear();
    const d = Math.max(1, Math.ceil(sz)) + 2, c = nuovaTela(d, d), g = c.getContext('2d'), r = Math.max(0.5, sz / 2), m = d / 2, id = g.createImageData(d, d), D = id.data;
    const h = Math.min(0.999, hard / 100);
    for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
      const dx = x + 0.5 - m, dy = y + 0.5 - m; let t;
      if (forma === 'matita') { if (dx * dx + dy * dy <= r * r) { const i = (y * d + x) * 4; D[i] = D[i + 1] = D[i + 2] = D[i + 3] = 255; } continue; }
      if (forma === 'quadro') t = Math.max(Math.abs(dx), Math.abs(dy)) / r;
      else if (forma === 'calli') { const u = (dx + dy) / 1.414, v = (dx - dy) / 1.414; t = Math.hypot(u, v / 0.28) / r; }
      else t = Math.hypot(dx, dy) / r;
      let a = t <= h ? 1 : t >= 1 ? 0 : 1 - (t - h) / (1 - h);
      a = a * a * (3 - 2 * a);
      if (forma === 'gesso') a *= hash3(x, y, d) > 0.42 ? 0.35 + 0.65 * hash3(y, x, d + 7) : 0;
      if (a > 0) { const i = (y * d + x) * 4; D[i] = D[i + 1] = D[i + 2] = 255; D[i + 3] = a * 255; }
    }
    g.putImageData(id, 0, 0);
    this._pc.set(key, c);
    return c;
  }
  filo(sz) {
    const key = 'erba|' + Math.round(sz);
    this._pc = this._pc || new Map();
    if (this._pc.has(key)) return this._pc.get(key);
    const c = nuovaTela(sz, sz), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(sz * 0.42, sz); g.quadraticCurveTo(sz * 0.45, sz * 0.4, sz * 0.62, 0); g.quadraticCurveTo(sz * 0.52, sz * 0.45, sz * 0.58, sz); g.closePath(); g.fill();
    this._pc.set(key, c); return c;
  }
  dab(q) {
    const T = this.tr, s = this.state, sz = T.size, g = T.M.getContext('2d');
    if (T.tool === 'smudge') return this.dabSfumino(q);
    if (T.tool === 'bgera') return this.dabSfondo(q);
    if (T.tool === 'pencil') { const tip = this.punta(sz, 100, 'matita'); g.globalAlpha = 1; g.drawImage(tip, Math.round(q.x - tip.width / 2), Math.round(q.y - tip.height / 2)); }
    else if (s.punta === 'spray') {
      const tip = this.punta(Math.max(2, sz / 9), 40, 'tondo'), n = Math.max(4, Math.round(sz / 3));
      g.globalAlpha = T.flow * 0.85;
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * sz / 2; g.drawImage(tip, q.x + Math.cos(a) * r - tip.width / 2, q.y + Math.sin(a) * r - tip.height / 2); }
    } else if (s.punta === 'erba') {
      const n = 3;
      for (let i = 0; i < n; i++) { const k = 0.6 + Math.random() * 0.6, tip = this.filo(Math.max(4, sz * k)); g.save(); g.globalAlpha = T.flow; g.translate(q.x + (Math.random() - 0.5) * sz * 0.6, q.y + (Math.random() - 0.5) * sz * 0.2); g.rotate((Math.random() - 0.5) * 0.7); g.drawImage(tip, -tip.width / 2, -tip.height); g.restore(); }
    } else { const tip = this.punta(sz, s.bHard, s.punta); g.globalAlpha = T.flow; g.drawImage(tip, q.x - tip.width / 2, q.y - tip.height / 2); }
    g.globalAlpha = 1;
    const r = sz * (s.punta === 'erba' ? 1.3 : 0.6) + 3, b = T.box;
    T.box = b ? { x0: Math.min(b.x0, q.x - r), y0: Math.min(b.y0, q.y - r), x1: Math.max(b.x1, q.x + r), y1: Math.max(b.y1, q.y + r) } : { x0: q.x - r, y0: q.y - r, x1: q.x + r, y1: q.y + r };
  }
  dabSfumino(q) {
    const T = this.tr, L = T.L, tip = this.punta(Math.max(2, T.size), this.state.bHard, 'tondo'), pr = T.prev || q, tw = tip.width, th = tip.height;
    for (const X of ['orig', 'cut']) {
      const pc = nuovaTela(tw, th), pg = pc.getContext('2d');
      pg.drawImage(L[X], -(pr.x - tw / 2), -(pr.y - th / 2));
      pg.globalCompositeOperation = 'destination-in'; pg.drawImage(tip, 0, 0);
      if (T.sel) { pg.globalCompositeOperation = 'destination-in'; pg.drawImage(T.sel, -(q.x - tw / 2), -(q.y - th / 2)); }
      const g = L[X].getContext('2d'); g.globalAlpha = T.op; g.drawImage(pc, q.x - tw / 2, q.y - th / 2); g.globalAlpha = 1;
    }
    T.prev = q; this.tocca(L);
  }
  dabSfondo(q) {
    const T = this.tr, L = T.L, r = T.size / 2, x0 = Math.max(0, Math.floor(q.x - r)), y0 = Math.max(0, Math.floor(q.y - r)), x1 = Math.min(L.lw, Math.ceil(q.x + r)), y1 = Math.min(L.lh, Math.ceil(q.y + r)), w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    const g = L.cut.getContext('2d'), id = g.getImageData(x0, y0, w, h), d = id.data;
    if (!T.campione || this.state.bgCamp !== 'una') { const cx = clamp(Math.round(q.x), 0, L.lw - 1), cy = clamp(Math.round(q.y), 0, L.lh - 1), c = L.cut.getContext('2d').getImageData(cx, cy, 1, 1).data; if (c[3] > 10 || !T.campione) T.campione = [c[0], c[1], c[2]]; }
    const [r0, g0, b0] = T.campione, tol = this.state.bgTol * 2.55, hh = Math.min(0.999, this.state.bHard / 100);
    const sel = T.sel ? T.sel.getContext('2d').getImageData(x0, y0, w, h).data : null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = Math.hypot(x0 + x + 0.5 - q.x, y0 + y + 0.5 - q.y) / r; if (t > 1) continue;
      const i = (y * w + x) * 4; if (Math.max(Math.abs(d[i] - r0), Math.abs(d[i + 1] - g0), Math.abs(d[i + 2] - b0)) > tol) continue;
      let a = t <= hh ? 1 : 1 - (t - hh) / (1 - hh); if (sel) a *= sel[i + 3] / 255;
      d[i + 3] = d[i + 3] * (1 - a);
    }
    g.putImageData(id, x0, y0); this.tocca(L);
  }
  effetto(tool, c) {
    const s = this.state;
    if (tool === 'blurT') return sfoca(c, 3);
    if (tool === 'sharpT') return contrastaTela(c, 1, 140, 0);
    const id = dati(c), d = id.data;
    if (tool === 'sponge') {
      for (let i = 0; i < d.length; i += 4) { const [h, sa, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); const n = hsl2rgb(h, s.spugna === 'des' ? 0 : clamp(sa * 1.8 + 0.1 * (sa > 0.02), 0, 1), l); d[i] = n[0]; d[i + 1] = n[1]; d[i + 2] = n[2]; }
      return daDati(id);
    }
    const iv = s.intervallo, dg = tool === 'dodge';
    const lut = LUTfn((v) => { const t = v / 255; if (dg) return iv === 'sha' ? v + (255 - v) * 0.6 * (1 - t) * (1 - t) : iv === 'hig' ? v + (255 - v) * 0.6 * t : 255 * Math.pow(t, 0.62); return iv === 'sha' ? v * (1 - 0.6 * (1 - t)) : iv === 'hig' ? v * (1 - 0.6 * t * t) : 255 * Math.pow(t, 1.6); });
    applicaLut(d, lut); return daDati(id);
  }
  inizioTratto(tool, p) {
    const tipo = ['brush', 'pencil', 'clone'].includes(tool) ? 'colore' : 'modifica';
    if (tool === 'clone' && !this.cloneSrc) { this.avviso('Prima scegli il punto da copiare: tieni premuto Alt e clicca, oppure premi «Imposta origine» e tocca la foto.', 5000); return false; }
    const L = this.destinazione(tipo); if (!L) return false;
    const s = this.state, k = 1 / Math.sqrt(Math.abs(L.sx * L.sy)), q = this.aLocale(L, p);
    const T = { tool, L, size: Math.max(1, s.bSize * k), base: { orig: copiaTela(L.orig), cut: copiaTela(L.cut) }, M: nuovaTela(L.lw, L.lh), sel: this.selLocale(L), last: q, prev: q, resto: 0, box: null, col: s.fg };
    T.flow = ['brush', 'pencil', 'clone', 'eraser', 'histb'].includes(tool) && tool !== 'pencil' ? s.bFlow / 100 : 1;
    T.op = ['blurT', 'sharpT', 'smudge', 'dodge', 'burn', 'sponge'].includes(tool) ? s.fz / 100 : s.bOp / 100;
    if (tool === 'clone') {
      if (!s.cloneAll || !this.cloneOff) this.cloneOff = { x: this.cloneSrc.x - p.x, y: this.cloneSrc.y - p.y };
      const a = this.aLocale(L, { x: p.x + this.cloneOff.x, y: p.y + this.cloneOff.y }), dx = a.x - q.x, dy = a.y - q.y;
      T.E = {}; for (const X of ['orig', 'cut']) { const e = nuovaTela(L.lw, L.lh); e.getContext('2d').drawImage(T.base[X], -dx, -dy); T.E[X] = e; }
    }
    if (['blurT', 'sharpT', 'dodge', 'burn', 'sponge'].includes(tool)) T.E = { orig: this.effetto(tool, T.base.orig), cut: this.effetto(tool, T.base.cut) };
    this.tr = T; this.dab(q); this.renderTratto(); this.pianifica();
    return true;
  }
  muoviTratto(p) {
    const T = this.tr, q = this.aLocale(T.L, p), s = this.state;
    const step = Math.max(0.5, T.size * (T.tool === 'pencil' ? 0.08 : T.tool === 'smudge' ? 0.12 : s.punta === 'spray' || s.punta === 'erba' ? 0.4 : s.punta === 'calli' || s.punta === 'quadro' ? 0.06 : 0.2));
    const dx = q.x - T.last.x, dy = q.y - T.last.y, d = Math.hypot(dx, dy);
    if (!d) return;
    let t = step - T.resto;
    while (t <= d) { this.dab({ x: T.last.x + (dx * t) / d, y: T.last.y + (dy * t) / d }); t += step; }
    T.resto = d - (t - step); T.last = q;
    this.renderTratto(); this.pianifica();
  }
  renderTratto() {
    const T = this.tr; if (!T) return;
    if (T.tool === 'smudge' || T.tool === 'bgera') { this.tocca(T.L); return; }
    if (!T.box) return;
    const L = T.L, x0 = Math.max(0, Math.floor(T.box.x0)), y0 = Math.max(0, Math.floor(T.box.y0)), x1 = Math.min(L.lw, Math.ceil(T.box.x1)), y1 = Math.min(L.lh, Math.ceil(T.box.y1)), w = x1 - x0, h = y1 - y0;
    T.box = null; if (w <= 0 || h <= 0) return;
    const M = nuovaTela(w, h), mg = M.getContext('2d');
    mg.drawImage(T.M, x0, y0, w, h, 0, 0, w, h);
    if (T.sel) { mg.globalCompositeOperation = 'destination-in'; mg.drawImage(T.sel, x0, y0, w, h, 0, 0, w, h); }
    const ritaglio = (src) => { const c = nuovaTela(w, h), g = c.getContext('2d'); g.drawImage(src, x0, y0, w, h, 0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(M, 0, 0); return c; };
    const ricomincia = (X) => { const g = L[X].getContext('2d'); g.clearRect(x0, y0, w, h); g.drawImage(T.base[X], x0, y0, w, h, x0, y0, w, h); return g; };
    const tl = T.tool;
    if (tl === 'brush' || tl === 'pencil') {
      const col = nuovaTela(w, h), cg = col.getContext('2d'); cg.fillStyle = T.col; cg.fillRect(0, 0, w, h); cg.globalCompositeOperation = 'destination-in'; cg.drawImage(M, 0, 0);
      for (const X of ['orig', 'cut']) { const g = ricomincia(X); g.globalAlpha = T.op; g.drawImage(col, x0, y0); g.globalAlpha = 1; }
    } else if (tl === 'eraser') {
      const g = ricomincia('cut'); g.save(); g.globalAlpha = T.op; g.globalCompositeOperation = 'destination-out'; g.drawImage(M, x0, y0); g.restore();
    } else if (tl === 'sbr' && this.state.sbrModo === 'canc') {
      const g = ricomincia('cut'); g.save(); g.globalCompositeOperation = 'destination-out'; g.drawImage(M, x0, y0); g.restore();
    } else if (tl === 'histb' || tl === 'sbr') {
      const g = ricomincia('cut'); g.globalAlpha = T.op; g.drawImage(ritaglio(T.base.orig), x0, y0); g.globalAlpha = 1;
    } else {
      for (const X of ['orig', 'cut']) { const g = ricomincia(X); g.save(); g.globalAlpha = T.op; g.globalCompositeOperation = tl === 'clone' ? 'source-over' : 'source-atop'; g.drawImage(ritaglio(T.E[X]), x0, y0); g.restore(); }
    }
    this.tocca(L);
  }
  fineTratto() {
    const T = this.tr; this.tr = null; if (!T) return;
    const nomi = { brush: 'Pennello', pencil: 'Matita', clone: 'Timbro clone', histb: 'Pennello storia', sbr: 'Pennello scontorno', eraser: 'Gomma', bgera: 'Gomma per sfondo', blurT: 'Sfoca', sharpT: 'Nitidezza', smudge: 'Sfumino', dodge: 'Scherma', burn: 'Brucia', sponge: 'Spugna' };
    this.lim = null; this.salvaStoria(nomi[T.tool] || 'Pennello'); this.disegna();
  }

  // ======================= SFUMATURA, SECCHIELLO, GOMMA MAGICA, CONTAGOCCE =======================
  stopSfumatura() {
    const s = this.state, tr = (h) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},0)`; };
    let st;
    switch (s.gPreset) {
      case 'pp-tr': st = [[0, s.fg], [1, tr(s.fg)]]; break;
      case 'nb': st = [[0, '#000000'], [1, '#ffffff']]; break;
      case 'spettro': st = ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'].map((c, i) => [i / 6, c]); break;
      case 'arancio': st = [[0, '#ff6c00'], [0.5, '#ffe600'], [1, '#ff6c00']]; break;
      case 'cromo': st = [[0, '#29abe2'], [0.5, '#ffffff'], [0.52, '#8c6239'], [0.64, '#c69c6d'], [1, '#ffffff']]; break;
      default: st = [[0, s.fg], [1, s.bg]];
    }
    if (s.gInv) st = st.map(([t, c]) => [1 - t, c]).reverse();
    return st;
  }
  costruisciSfumatura(w, h, a, b) {
    const s = this.state, st = this.stopSfumatura(), c = nuovaTela(w, h), g = c.getContext('2d'), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    let gr = null, stops = st;
    if (s.gTipo === 'lin') gr = g.createLinearGradient(a.x, a.y, b.x, b.y);
    else if (s.gTipo === 'rad') gr = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, L);
    else if (s.gTipo === 'rif') { gr = g.createLinearGradient(a.x - dx, a.y - dy, b.x, b.y); stops = st.map(([t, col]) => [0.5 - t / 2, col]).reverse().concat(st.map(([t, col]) => [0.5 + t / 2, col])); }
    else if (s.gTipo === 'ang' && g.createConicGradient) gr = g.createConicGradient(Math.atan2(dy, dx), a.x, a.y);
    if (gr) { for (const [t, col] of stops) gr.addColorStop(clamp(t, 0, 1), col); g.fillStyle = gr; g.fillRect(0, 0, w, h); return c; }
    const lt = nuovaTela(256, 1), lg = lt.getContext('2d'), lgr = lg.createLinearGradient(0, 0, 256, 0);
    for (const [t, col] of st) lgr.addColorStop(clamp(t, 0, 1), col);
    lg.fillStyle = lgr; lg.fillRect(0, 0, 256, 1);
    const ld = lg.getImageData(0, 0, 256, 1).data, id = g.createImageData(w, h), d = id.data, ux = dx / L, uy = dy / L, a0 = Math.atan2(dy, dx);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + 0.5 - a.x, py = y + 0.5 - a.y;
      const t = s.gTipo === 'rombo' ? (Math.abs(px * ux + py * uy) + Math.abs(-px * uy + py * ux)) / L : ((((Math.atan2(py, px) - a0) / (2 * Math.PI)) % 1) + 1) % 1;
      const k = clamp(Math.round(t * 255), 0, 255) * 4, i = (y * w + x) * 4;
      d[i] = ld[k]; d[i + 1] = ld[k + 1]; d[i + 2] = ld[k + 2]; d[i + 3] = ld[k + 3];
    }
    g.putImageData(id, 0, 0); return c;
  }
  applicaSfumatura(p0, p1) {
    const L = this.destinazione('colore'); if (!L) return;
    const s = this.state, G = this.costruisciSfumatura(L.lw, L.lh, this.aLocale(L, p0), this.aLocale(L, p1)), sel = this.selLocale(L);
    if (sel) { const gg = G.getContext('2d'); gg.globalCompositeOperation = 'destination-in'; gg.drawImage(sel, 0, 0); }
    for (const X of ['orig', 'cut']) { const g = L[X].getContext('2d'); g.save(); g.globalAlpha = s.gOp / 100; g.globalCompositeOperation = s.gFus; g.drawImage(G, 0, 0); g.restore(); }
    this.tocca(L); this.salvaStoria('Sfumatura'); this.disegna();
  }
  riempiMaschera(L, M, col, op, fus) {
    const c = nuovaTela(L.lw, L.lh), g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
    if (M) { g.globalCompositeOperation = 'destination-in'; g.drawImage(M, 0, 0); }
    for (const X of ['orig', 'cut']) { const q = L[X].getContext('2d'); q.save(); q.globalAlpha = op; q.globalCompositeOperation = fus || 'source-over'; q.drawImage(c, 0, 0); q.restore(); }
    this.tocca(L);
  }
  secchiello(p) {
    const L = this.destinazione('colore'); if (!L) return;
    const s = this.state, q = this.aLocale(L, p), x = Math.floor(q.x), y = Math.floor(q.y);
    if (x < 0 || y < 0 || x >= L.lw || y >= L.lh) return;
    const src = s.campTutti ? this.mascheraLocale(L, this.compositoDoc(false)) : L.cut;
    let M = maschera(allagamento(dati(src).data, L.lw, L.lh, x, y, s.tol, s.contig), L.lw, L.lh);
    if (s.antiAlias) M = sfoca(M, 0.5);
    const sel = this.selLocale(L); if (sel) { const g = M.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.drawImage(sel, 0, 0); }
    this.riempiMaschera(L, M, s.fg, s.bkOp / 100, s.bkFus);
    this.salvaStoria('Secchiello'); this.disegna();
  }
  gommaMagica(p) {
    const L = this.destinazione('modifica'); if (!L) return;
    const s = this.state, q = this.aLocale(L, p), x = Math.floor(q.x), y = Math.floor(q.y);
    if (x < 0 || y < 0 || x >= L.lw || y >= L.lh) return;
    let M = maschera(allagamento(dati(L.cut).data, L.lw, L.lh, x, y, s.tol, s.contig), L.lw, L.lh);
    if (s.antiAlias) M = sfoca(M, 0.5);
    const sel = this.selLocale(L); if (sel) { const g = M.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.drawImage(sel, 0, 0); }
    const g = L.cut.getContext('2d'); g.save(); g.globalAlpha = s.bkOp / 100; g.globalCompositeOperation = 'destination-out'; g.drawImage(M, 0, 0); g.restore();
    this.tocca(L); this.lim = null; this.salvaStoria('Gomma magica'); this.disegna();
  }
  contagocce(p) {
    const x = Math.floor(p.x), y = Math.floor(p.y); if (x < 0 || y < 0 || x >= this.doc.w || y >= this.doc.h) return;
    const src = this.state.campTutti || !this.L ? this.cv : this.livelloInDoc(this.L, false);
    const d = src.getContext('2d').getImageData(Math.max(0, x - 1), Math.max(0, y - 1), 3, 3).data;
    let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 10) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (!n) return;
    const hex = rgb2hex(r / n, g / n, b / n);
    if (this.mod && this.mod.alt ? this.state.contaPP : !this.state.contaPP) this.setState({ bg: hex }); else this.setState({ fg: hex });
  }

  // ======================= SELEZIONI =======================
  modoSel() { const m = this.mod || {}; return m.shift && m.alt ? 'int' : m.shift ? 'add' : m.alt ? 'sub' : this.state.selMode; }
  impostaSel(M, modo) {
    modo = modo || this.modoSel();
    if (this.state.sfuma > 0) M = sfoca(M, this.state.sfuma);
    if (!this.sel || modo === 'new') this.sel = M;
    else { const g = this.sel.getContext('2d'); g.save(); g.globalCompositeOperation = modo === 'add' ? 'source-over' : modo === 'sub' ? 'destination-out' : 'destination-in'; g.drawImage(M, 0, 0); g.restore(); }
    if (!this.limitiDi(this.sel)) this.sel = null;
    this.selV++; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1 });
  }
  nuovaMaschera(fn) { const m = nuovaTela(this.doc.w, this.doc.h), g = m.getContext('2d'); g.fillStyle = '#fff'; fn(g); return m; }
  fineMarq(d) {
    const x = Math.min(d.p0.x, d.p1.x), y = Math.min(d.p0.y, d.p1.y), w = Math.abs(d.p1.x - d.p0.x), h = Math.abs(d.p1.y - d.p0.y);
    if (w < 2 && h < 2) { if (this.modoSel() === 'new') this.selNessuna(); else this.ridisegnaOv(); return; }
    const ell = this.state.tool === 'mell';
    this.impostaSel(this.nuovaMaschera((g) => { if (ell) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); } else g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }));
  }
  fineLasso(P) {
    if (P.length < 3) { if (this.modoSel() === 'new') this.selNessuna(); return; }
    this.impostaSel(this.nuovaMaschera((g) => { g.beginPath(); g.moveTo(P[0].x, P[0].y); for (const q of P) g.lineTo(q.x, q.y); g.closePath(); g.fill(); }));
  }
  puntoPoly(p) {
    const sc = this.scalaVista();
    if (!this.poly) this.poly = { pts: [], cur: p, modo: this.modoSel() };
    const P = this.poly.pts;
    if (P.length > 2 && Math.hypot(p.x - P[0].x, p.y - P[0].y) < 10 * sc) return this.chiudiPoly();
    P.push({ x: p.x, y: p.y }); this.poly.cur = p; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1 });
  }
  chiudiPoly() {
    const po = this.poly; this.poly = null; if (!po) return;
    if (po.pts.length < 3) { this.ridisegnaOv(); return; }
    this.impostaSel(this.nuovaMaschera((g) => { g.beginPath(); po.pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath(); g.fill(); }), po.modo);
    this.setState({ hv: this.state.hv + 1 });
  }
  bacchettaSel(p) {
    const s = this.state, src = s.campTutti || !this.L ? this.compositoDoc(false) : this.livelloInDoc(this.L, false);
    let M = maschera(allagamento(dati(src).data, this.doc.w, this.doc.h, Math.floor(p.x), Math.floor(p.y), s.tol, s.contig), this.doc.w, this.doc.h);
    if (s.antiAlias) M = sfoca(M, 0.5);
    this.impostaSel(M);
  }
  selTutto() { this.sel = this.nuovaMaschera((g) => g.fillRect(0, 0, this.doc.w, this.doc.h)); this.selV++; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1, menu: '' }); }
  selNessuna() { this.sel = null; this.poly = null; this.selV++; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1, menu: '' }); }
  selInverti() { if (!this.sel) return this.selTutto(); this.sel = invertiMaschera(this.sel); if (!this.limitiDi(this.sel)) this.sel = null; this.selV++; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1, menu: '' }); }
  selDaLivello() { const L = this.L; if (!L) return; this.sel = this.livelloInDoc(L, false); if (!this.limitiDi(this.sel)) this.sel = null; this.selV++; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1, menu: '' }); }
  serveSel() { if (!this.sel) { this.avviso('Prima fai una selezione (rettangolo, ellisse, lazo o bacchetta).'); return false; } return true; }
  modificaSel(fn) { if (!this.serveSel()) return; this.sel = fn(this.sel); if (!this.limitiDi(this.sel)) this.sel = null; this.selV++; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1 }); }
  selElimina() {
    if (!this.serveSel()) return;
    const L = this.destinazione('modifica'); if (!L) return;
    const g = L.cut.getContext('2d'); g.save(); g.globalCompositeOperation = 'destination-out'; g.drawImage(this.selLocale(L), 0, 0); g.restore();
    this.tocca(L); this.lim = null; this.salvaStoria('Elimina'); this.disegna(); this.setState({ menu: '' });
  }
  selRecupera() {
    if (!this.serveSel()) return;
    const L = this.destinazione('modifica'); if (!L) return;
    const t = copiaTela(L.orig), tg = t.getContext('2d'); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(this.selLocale(L), 0, 0);
    L.cut.getContext('2d').drawImage(t, 0, 0);
    this.tocca(L); this.lim = null; this.salvaStoria('Recupera'); this.disegna(); this.setState({ menu: '' });
  }
  riempiCon(col, op, fus) {
    const L = this.destinazione('colore'); if (!L) return;
    this.riempiMaschera(L, this.selLocale(L), col, op == null ? 1 : op, fus);
    this.salvaStoria('Riempi'); this.disegna(); this.setState({ menu: '' });
  }
  copiaSuLivello(taglia) {
    const L = this.L; if (!L) return;
    if (!this.sel) { this.duplica(); return; }
    const t = this.livelloInDoc(L, false), g = t.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.drawImage(this.sel, 0, 0);
    if (taglia && L.tipo === 'img' && !L.lock) { const c = L.cut.getContext('2d'); c.save(); c.globalCompositeOperation = 'destination-out'; c.drawImage(this.selLocale(L), 0, 0); c.restore(); this.tocca(L); }
    const n = this.nuovoLivello({ tipo: 'img', nome: (taglia ? 'Livello tagliato ' : 'Livello copiato ') + this.livelli.length, orig: copiaTela(t), cut: t, lw: this.doc.w, lh: this.doc.h });
    const i = this.livelli.indexOf(L); this.livelli.splice(i + 1, 0, n);
    this.state.sel = n.id; this.setState({ sel: n.id, menu: '' });
    this.salvaStoria(taglia ? 'Livello tramite taglio' : 'Livello tramite copia'); this.disegna();
  }
  tracciaSel(p) {
    if (!this.serveSel()) return;
    const w = p.w, S = this.sel;
    let ring;
    if (p.pos === 'int') { ring = copiaTela(S); const g = ring.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.drawImage(restringiMaschera(S, w), 0, 0); }
    else if (p.pos === 'cen') { ring = allargaMaschera(S, w / 2); const g = ring.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.drawImage(restringiMaschera(S, w / 2), 0, 0); }
    else { ring = allargaMaschera(S, w); const g = ring.getContext('2d'); g.globalCompositeOperation = 'destination-out'; g.drawImage(S, 0, 0); }
    const L = this.destinazione('colore'); if (!L) return;
    this.riempiMaschera(L, this.mascheraLocale(L, ring), p.col, p.op / 100, 'source-over');
    this.salvaStoria('Traccia'); this.disegna();
  }

  // ======================= TAGLIERINA =======================
  rapporto() { const r = this.state.cropRatio; if (r === 'lib') return 0; if (r === 'orig') return this.doc.w / this.doc.h; const [a, b] = r.split(':').map(Number); return a / b; }
  giuTaglio(p) {
    const r = this.cropR;
    if (r && p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) this.drag = { k: 'cropMove', p0: p, o: { ...r } };
    else { this.drag = { k: 'crop', p0: p }; this.cropR = { x: p.x, y: p.y, w: 0, h: 0 }; }
    this.attivo = true;
  }
  muoviTaglio(p, shift) {
    const d = this.drag, W = this.doc.w, H = this.doc.h;
    if (d.k === 'cropMove') { const o = d.o; this.cropR = { ...o, x: clamp(o.x + p.x - d.p0.x, 0, W - o.w), y: clamp(o.y + p.y - d.p0.y, 0, H - o.h) }; }
    else {
      let x1 = clamp(p.x, 0, W), y1 = clamp(p.y, 0, H), w = Math.abs(x1 - d.p0.x), h = Math.abs(y1 - d.p0.y);
      const k = shift ? 1 : this.rapporto();
      if (k) { if (w / h > k) w = h * k; else h = w / k; }
      this.cropR = { x: x1 < d.p0.x ? d.p0.x - w : d.p0.x, y: y1 < d.p0.y ? d.p0.y - h : d.p0.y, w, h };
    }
    this.ridisegnaOv();
  }
  ovTaglio(g, sc) {
    const r = this.cropR; if (!r || r.w < 1) return;
    g.save(); g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.rect(0, 0, this.doc.w, this.doc.h); g.rect(r.x, r.y, r.w, r.h); g.fill('evenodd');
    g.strokeStyle = '#fff'; g.lineWidth = sc; g.strokeRect(r.x, r.y, r.w, r.h);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.beginPath();
    for (const f of [1 / 3, 2 / 3]) { g.moveTo(r.x + r.w * f, r.y); g.lineTo(r.x + r.w * f, r.y + r.h); g.moveTo(r.x, r.y + r.h * f); g.lineTo(r.x + r.w, r.y + r.h * f); }
    g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = '#000';
    for (const [x, y] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]) { g.fillRect(x - 3 * sc, y - 3 * sc, 6 * sc, 6 * sc); g.strokeRect(x - 3 * sc, y - 3 * sc, 6 * sc, 6 * sc); }
    g.restore();
  }
  applicaTaglio() {
    const r = this.cropR; if (!r) return;
    this.cropR = null;
    this.tagliaDoc(Math.round(r.x), Math.round(r.y), Math.max(1, Math.round(r.w)), Math.max(1, Math.round(r.h)), 'Taglierina');
  }
  tagliaDoc(x, y, w, h, nome) {
    for (const l of this.livelli) { l.x -= x; l.y -= y; }
    if (this.sel) { const n = nuovaTela(w, h); n.getContext('2d').drawImage(this.sel, -x, -y); this.sel = this.limitiDi(n) ? n : null; this.selV++; }
    this.doc = { w, h };
    this.salvaStoria(nome || 'Ritaglia');
    this.aggiornaDoc();
  }
  aggiornaDoc() { this.setState({ iw: this.doc.w, ih: this.doc.h, menu: '' }); setTimeout(() => { this.dimensiona(); this.adatta(); this.disegna(); this.ridisegnaOv(); }, 30); }
  ritaglia() {
    const t = this.compositoDoc(false), L = this.limitiDi(t);
    if (!L) { this.avviso('Non c’è niente da ritagliare.'); return; }
    const pad = Math.round(Math.max(L.w, L.h) * 0.02) + 4;
    const x = Math.max(0, L.x - pad), y = Math.max(0, L.y - pad), w = Math.min(this.doc.w - x, L.w + pad * 2), h = Math.min(this.doc.h - y, L.h + pad * 2);
    if (x === 0 && y === 0 && w === this.doc.w && h === this.doc.h) { this.avviso('Non ci sono bordi vuoti da togliere.'); return; }
    this.tagliaDoc(x, y, w, h, 'Rifila');
  }
  ritagliaSel() { if (!this.serveSel()) return; const B = this.limitiDi(this.sel); this.tagliaDoc(B.x, B.y, B.w, B.h, 'Ritaglia'); }

  // ======================= PENNA (tracciati) =======================
  giuPenna(p) {
    const sc = this.scalaVista();
    if (!this.trac || this.trac.chiuso) this.trac = { pts: [], chiuso: false };
    const P = this.trac.pts;
    if (P.length > 2 && Math.hypot(p.x - P[0].x, p.y - P[0].y) < 10 * sc) { this.trac.chiuso = true; this.drag = { k: 'penHandle', pt: P[0] }; this.attivo = true; this.ridisegnaOv(); return; }
    const pt = { x: p.x, y: p.y, ix: p.x, iy: p.y, ox: p.x, oy: p.y };
    P.push(pt); this.drag = { k: 'penHandle', pt }; this.attivo = true; this.ridisegnaOv();
  }
  percorsoTrac(g, T) {
    const P = T.pts; if (!P.length) return;
    g.beginPath(); g.moveTo(P[0].x, P[0].y);
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; g.bezierCurveTo(a.ox, a.oy, b.ix, b.iy, b.x, b.y); }
    if (T.chiuso) { const a = P[P.length - 1], b = P[0]; g.bezierCurveTo(a.ox, a.oy, b.ix, b.iy, b.x, b.y); g.closePath(); }
  }
  ovTracciato(g, sc) {
    g.save(); g.lineWidth = sc;
    if (this.poly) {
      const P = this.poly.pts; if (P.length) {
        g.setLineDash([4 * sc, 4 * sc]); g.strokeStyle = '#000'; g.beginPath(); g.moveTo(P[0].x, P[0].y); for (const q of P) g.lineTo(q.x, q.y); if (this.poly.cur) g.lineTo(this.poly.cur.x, this.poly.cur.y); g.stroke();
        g.lineDashOffset = 4 * sc; g.strokeStyle = '#fff'; g.stroke();
      }
    }
    const T = this.trac;
    if (T && T.pts.length) {
      g.setLineDash([]); g.strokeStyle = '#3875d7'; g.lineWidth = 1.5 * sc; this.percorsoTrac(g, T); g.stroke();
      g.lineWidth = sc;
      T.pts.forEach((q, i) => {
        if (i === T.pts.length - 1 || q.ox !== q.x || q.oy !== q.y) { g.strokeStyle = '#666'; g.beginPath(); g.moveTo(q.ix, q.iy); g.lineTo(q.ox, q.oy); g.stroke(); for (const [hx, hy] of [[q.ix, q.iy], [q.ox, q.oy]]) { g.beginPath(); g.arc(hx, hy, 2.5 * sc, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.stroke(); } }
        g.fillStyle = i === T.pts.length - 1 ? '#3875d7' : '#fff'; g.strokeStyle = '#3875d7'; g.fillRect(q.x - 3 * sc, q.y - 3 * sc, 6 * sc, 6 * sc); g.strokeRect(q.x - 3 * sc, q.y - 3 * sc, 6 * sc, 6 * sc);
      });
    }
    g.restore();
  }
  serveTrac() { if (!this.trac || this.trac.pts.length < 2) { this.avviso('Prima disegna un tracciato con la Penna: tocca per mettere i punti, trascina per fare le curve.'); return false; } return true; }
  tracSel() { if (!this.serveTrac()) return; const T = this.trac; this.impostaSel(this.nuovaMaschera((g) => { this.percorsoTrac(g, { ...T, chiuso: true }); g.fill(); }), this.state.selMode); }
  tracForma() {
    if (!this.serveTrac()) return;
    const T = this.trac, xs = [], ys = [];
    for (const q of T.pts) { xs.push(q.x, q.ix, q.ox); ys.push(q.y, q.iy, q.oy); }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(2, x1 - x0), h = Math.max(2, y1 - y0);
    const n = (q) => ({ x: (q.x - x0) / w, y: (q.y - y0) / h, ix: (q.ix - x0) / w, iy: (q.iy - y0) / h, ox: (q.ox - x0) / w, oy: (q.oy - y0) / h });
    const s = this.state;
    this.aggiungi(this.nuovoLivello({ tipo: 'forma', nome: 'Forma tracciato', forma: 'trac', pts: T.pts.map(n), chiuso: T.chiuso, lw: w, lh: h, x: x0 + w / 2, y: y0 + h / 2, fcol: s.fg, noFill: !T.chiuso, str: s.fg, sw: T.chiuso ? 0 : Math.max(1, Math.round(s.bSize / 6)), rad: 0 }));
    this.trac = null; this.ridisegnaOv();
  }
  tracTraccia() {
    if (!this.serveTrac()) return;
    const T = this.trac, P = T.pts, pts = [];
    const seg = (a, b) => { for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; pts.push({ x: u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y }); } };
    for (let i = 1; i < P.length; i++) seg(P[i - 1], P[i]);
    if (T.chiuso) seg(P[P.length - 1], P[0]);
    const gb = GRUPPI.findIndex((g) => g.includes('brush')), tool = this.state.scelti[gb] === 'pencil' ? 'pencil' : 'brush';
    if (!this.inizioTratto(tool, pts[0])) return;
    for (const q of pts.slice(1)) this.muoviTratto(q);
    this.fineTratto();
  }
  tracElimina() { this.trac = null; this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1 }); }

  // ======================= FORME E TESTO =======================
  fineForma(d) {
    const x = Math.min(d.p0.x, d.p1.x), y = Math.min(d.p0.y, d.p1.y); let w = Math.abs(d.p1.x - d.p0.x), h = Math.abs(d.p1.y - d.p0.y);
    if (w < 4 && h < 4) { w = this.doc.w / 4; h = this.state.forma === 'linea' ? Math.max(2, this.doc.w / 150) : this.doc.w / 4; }
    if (this.state.forma === 'linea') h = Math.max(2, this.state.fSw || Math.round(this.doc.w / 150));
    const s = this.state, nomi = { rett: 'Rettangolo', arrot: 'Rettangolo arrotondato', ellisse: 'Ellisse', poli: 'Poligono', stella: 'Stella', freccia: 'Freccia', cuore: 'Cuore', linea: 'Linea' };
    this.aggiungi(this.nuovoLivello({ tipo: 'forma', nome: nomi[s.forma], forma: s.forma, lati: s.fLati, lw: Math.max(2, w), lh: Math.max(2, h), x: x + w / 2, y: y + h / 2, fcol: s.fFill, noFill: s.fNoFill, str: s.fStr, sw: s.forma === 'linea' ? 0 : s.fSw, rad: s.fRad }));
  }

  // ======================= LIVELLI =======================
  aggiungi(l) {
    const i = this.livelli.findIndex((q) => q.id === this.state.sel);
    this.livelli.splice(i < 0 ? this.livelli.length : i + 1, 0, l);
    this.state.sel = l.id;
    this.salvaStoria('Nuovo livello ' + (l.tipo === 'testo' ? 'di testo' : l.tipo === 'forma' ? 'forma' : '')); this.setState({ sel: l.id, tab: 'livelli', menu: '' }); setTimeout(() => { this.disegna(); this.ridisegnaOv(); }, 20);
  }
  nuovoTesto(p) {
    const size = Math.max(12, Math.round(this.doc.h / 10));
    const l = this.nuovoLivello({ tipo: 'testo', nome: 'Testo', testo: 'Testo', font: 'Arial', size, col: this.state.fg, bold: false, it: false, und: false, caps: false, al: 'l', inter: 1.2, sp: 0 });
    this.aggiornaTesto(l);
    if (p) { l.x = p.x + l.lw / 2; l.y = p.y; }
    this.aggiungi(l);
    this.setState({ tool: 'text' });
    setTimeout(() => { const t = this.$id('psTxt'); if (t) { t.value = l.testo; t.focus(); t.select(); } }, 80);
  }
  nuovaImmagine() {
    this.scegliFile((u, n) => {
      const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth, h = img.naturalHeight; const k = Math.min(1, 1600 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
        const o = nuovaTela(w, h); o.getContext('2d').drawImage(img, 0, 0, w, h);
        const f = Math.min(1, this.doc.w * 0.6 / w, this.doc.h * 0.6 / h);
        this.aggiungi(this.nuovoLivello({ tipo: 'img', nome: n || 'Immagine', orig: o, cut: copiaTela(o), lw: w, lh: h, sx: f, sy: f }));
        this.setState({ tool: 'move' });
      };
      img.src = u;
    });
  }
  duplica() {
    const l = this.L; if (!l) return;
    const n = { ...l, id: 'L' + (_id++), nome: l.nome + ' copia', st: JSON.parse(JSON.stringify(l.st)), x: l.x + this.doc.w / 40, y: l.y + this.doc.w / 40, _c: null, _thumb: l._thumb };
    if (l.pts) n.pts = JSON.parse(JSON.stringify(l.pts));
    if (l.tipo === 'img') { n.cut = copiaTela(l.cut); n.orig = copiaTela(l.orig); n.sporco = true; }
    this.aggiungi(n);
  }
  elimina() {
    const l = this.L; if (!l) return;
    if (this.livelli.length === 1) { this.avviso('Deve restare almeno un livello.'); return; }
    if (l.lock) { this.avviso('Il livello è bloccato.'); return; }
    const i = this.livelli.indexOf(l); this.livelli.splice(i, 1);
    const nuovo = this.livelli[Math.max(0, i - 1)];
    this.state.sel = nuovo.id; this.salvaStoria('Elimina livello'); this.setState({ sel: nuovo.id, menu: '' }); setTimeout(() => { this.disegna(); this.ridisegnaOv(); }, 20);
  }
  sposta(d) {
    const l = this.L; if (!l) return; const i = this.livelli.indexOf(l);
    const j = d === 'top' ? this.livelli.length - 1 : d === 'bottom' ? 0 : i + d;
    if (j < 0 || j >= this.livelli.length || j === i) return;
    this.livelli.splice(i, 1); this.livelli.splice(j, 0, l);
    this.salvaStoria('Disponi'); this.disegna(); this.setState({ menu: '' });
  }
  modLivello(fn, salva) {
    const l = this.L; if (!l) return;
    fn(l); if (l.tipo === 'testo') this.aggiornaTesto(l);
    this.disegna(); this.ridisegnaOv(); this.setState({ hv: this.state.hv + 1 });
    if (salva !== false) { clearTimeout(this._st); this._st = setTimeout(() => this.salvaStoria(typeof salva === 'string' ? salva : 'Proprietà livello'), 350); }
  }
  fondi(lista, nome, id) {
    const t = nuovaTela(this.doc.w, this.doc.h), g = t.getContext('2d');
    for (const l of lista) if (l.vis) this.disegnaLivello(g, l);
    return this.nuovoLivello({ id: id || 'L' + (_id++), nome, tipo: 'img', orig: t, cut: copiaTela(t), lw: this.doc.w, lh: this.doc.h });
  }
  unisciSotto() {
    const L = this.L, i = this.livelli.indexOf(L);
    if (i <= 0) { this.avviso('Non c’è un livello sotto da unire.'); return; }
    const B = this.livelli[i - 1], n = this.fondi([B, L], B.nome, B.id === 'prod' || L.id === 'prod' ? 'prod' : B.id);
    this.livelli.splice(i - 1, 2, n);
    this.state.sel = n.id; this.salvaStoria('Unisci sotto'); this.setState({ sel: n.id, menu: '' }); this.disegna();
  }
  unisciVisibili() {
    const vis = this.livelli.filter((l) => l.vis); if (vis.length < 2) { this.avviso('Servono almeno due livelli visibili.'); return; }
    const i = this.livelli.indexOf(vis[0]), n = this.fondi(vis, 'Livelli uniti', vis.some((l) => l.id === 'prod') ? 'prod' : null);
    this.livelli = this.livelli.filter((l) => !l.vis); this.livelli.splice(Math.min(i, this.livelli.length), 0, n);
    this.state.sel = n.id; this.salvaStoria('Unisci visibili'); this.setState({ sel: n.id, menu: '' }); this.disegna();
  }
  appiattisci() {
    const t = this.compositoDoc(true), n = this.nuovoLivello({ id: 'prod', nome: 'Sfondo', tipo: 'img', orig: t, cut: copiaTela(t), lw: this.doc.w, lh: this.doc.h });
    this.livelli = [n]; this.state.sel = 'prod';
    this.salvaStoria('Unico livello'); this.setState({ sel: 'prod', bd: 'none', menu: '' }); this.disegna();
  }
  apriStili() { const l = this.L; if (!l) return; this._stBak = JSON.parse(JSON.stringify(l.st)); this._fillBak = l.fill; this.setState({ dlgStili: true, menu: '' }); }
  chiudiStili(ok) { const l = this.L; this.setState({ dlgStili: false }); if (!l) return; if (ok) this.salvaStoria('Stile livello'); else { l.st = this._stBak; l.fill = this._fillBak; this.disegna(); } }

  // ======================= SCONTORNO AUTOMATICO =======================
  // come nell'app: appena apri una foto lo sfondo viene tolto da solo; la foto originale resta nel livello (Recupera / Pennello storia)
  // scontorno automatico: lo stesso codice del sito (performAIBackgroundRemoval)
  rimuoviSfondoAI(src, onProgress) { return performAIBackgroundRemoval(src, onProgress); }
  scontornaAuto(L, nomeStoria) {
    L = L || this.pixL;
    if (!L || L.tipo !== 'img') { this.avviso('Scegli il livello di una foto per rimuovere lo sfondo.'); return; }
    if (L.lock) { this.avviso('Il livello è bloccato.'); return; }
    if (this.state.scont) return;
    const gen = this._gen;
    this.setState({ scont: { stage: 'Caricamento immagine...', pct: 6 }, menu: '' });
    this.rimuoviSfondoAI(L.orig, (p) => { if (gen === this._gen) this.setState({ scont: { stage: p.stage, pct: p.percent } }); })
      .then((r) => {
        if (gen !== this._gen || !this.livelli.includes(L)) return; // nel frattempo è stata aperta un'altra foto
        const c = nuovaTela(L.orig.width, L.orig.height); c.getContext('2d').drawImage(r.canvas, 0, 0, c.width, c.height);
        L.cut = c; L.lw = c.width; L.lh = c.height; this.tocca(L); this.lim = null;
        this.setState({ scont: null }); this.salvaStoria(nomeStoria || 'Rimuovi sfondo'); this.disegna();
        this.avviso(r.usedFallback ? 'Lo scontorno avanzato non è stato raggiunto: ho usato il metodo semplice, adatto solo a sfondi uniformi.' : 'Sfondo rimosso in automatico.', 6000);
      })
      .catch((e) => { if (gen !== this._gen || !this.livelli.includes(L)) return; this.setState({ scont: null }); this.salvaStoria(nomeStoria || 'Rimuovi sfondo'); this.disegna(); this.avviso('Rimozione sfondo non riuscita: ' + (e.message || e)); });
  }

  // ======================= IMMAGINE =======================
  scalaDoc(W, H) {
    W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
    const kx = W / this.doc.w, ky = H / this.doc.h;
    for (const l of this.livelli) { l.x *= kx; l.y *= ky; l.sx *= kx; l.sy *= ky; }
    this.doc = { w: W, h: H }; this.sel = null; this.selV++;
    this.salvaStoria('Dimensione immagine'); this.aggiornaDoc();
  }
  quadro(W, H, anc) {
    W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
    const ax = { s: 0, c: 0.5, d: 1 }[anc[1]], ay = { a: 0, c: 0.5, b: 1 }[anc[0]], dx = (W - this.doc.w) * ax, dy = (H - this.doc.h) * ay;
    for (const l of this.livelli) { l.x += dx; l.y += dy; }
    this.doc = { w: W, h: H }; this.sel = null; this.selV++;
    this.salvaStoria('Dimensione quadro'); this.aggiornaDoc();
  }
  ruotaQuadro(a) {
    const w = this.doc.w, h = this.doc.h;
    for (const l of this.livelli) {
      if (a === 90) { const x = l.x; l.x = h - l.y; l.y = x; l.rot += 90; }
      else if (a === -90) { const x = l.x; l.x = l.y; l.y = w - x; l.rot -= 90; }
      else { l.x = w - l.x; l.y = h - l.y; l.rot += 180; }
      l.rot = ((l.rot % 360) + 360) % 360;
    }
    if (a !== 180) this.doc = { w: h, h: w };
    this.sel = null; this.selV++;
    this.salvaStoria(a === 180 ? 'Ruota quadro 180°' : a === 90 ? 'Ruota quadro 90° orario' : 'Ruota quadro 90° antiorario'); this.aggiornaDoc();
  }
  riflettiQuadro(dir) {
    const w = this.doc.w, h = this.doc.h;
    for (const l of this.livelli) { if (dir === 'o') { l.x = w - l.x; l.sx = -l.sx; } else { l.y = h - l.y; l.sy = -l.sy; } l.rot = ((360 - l.rot) % 360); }
    this.sel = null; this.selV++;
    this.salvaStoria(dir === 'o' ? 'Rifletti quadro orizzontale' : 'Rifletti quadro verticale'); this.aggiornaDoc();
  }
  raddoppiaDoc(o, c) {
    const L = this.pixL; L.orig = o; L.cut = c; this.tocca(L);
    for (const l of this.livelli) { l.x *= 2; l.y *= 2; if (l !== L) { l.sx *= 2; l.sy *= 2; } else { l.lw = c.width; l.lh = c.height; } }
    this.doc = { w: this.doc.w * 2, h: this.doc.h * 2 }; this.sel = null; this.selV++;
    this.setState({ iw: this.doc.w, ih: this.doc.h }); setTimeout(() => { this.dimensiona(); this.adatta(); this.disegna(); }, 30);
  }

  // ======================= FILE =======================
  esporta() { return this.compositoDoc(true); }
  nomeFile(est) { return (this.state.titolo || 'foto').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.' + est; }
  scarica(b, nome) { if (!b) { this.avviso('Non riesco a creare il file.'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }
  salvaPng() { if (!this.livelli.length) return; this.setState({ menu: '' }); this.esporta().toBlob((b) => { this.scarica(b, this.nomeFile('png')); this.avviso('Foto salvata come PNG.'); }, 'image/png'); }
  salvaJpg(q) {
    const t = this.esporta(), c = nuovaTela(t.width, t.height), g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(t, 0, 0);
    c.toBlob((b) => { this.scarica(b, this.nomeFile('jpg')); this.avviso('Foto salvata come JPEG.'); }, 'image/jpeg', q / 100);
  }
  scegliFile(cb, progetti) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = progetti ? 'image/*,.aurora,application/json' : 'image/*';
    i.onchange = () => {
      const f = i.files && i.files[0]; if (!f) return;
      if (progetti && /\.(aurora|json)$/i.test(f.name)) { this.apriProgetto(f); return; }
      cb(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, ''));
    };
    i.click();
  }
  // ---- WebP (immagini trasparenti più leggere del PNG) ----
  salvaWebp(q) {
    if (!this.livelli.length) return;
    this.setState({ menu: '' });
    this.esporta().toBlob((b) => {
      if (!b || b.type !== 'image/webp') { this.avviso('Questo browser non sa creare file WebP (succede su Safari di iPhone): usa Chrome, oppure salva in PNG.', 8000); return; }
      this.scarica(b, this.nomeFile('webp')); this.avviso('Foto salvata come WebP.');
    }, 'image/webp', q / 100);
  }
  dlgWebp() { this.dialogoSemplice('Opzioni WebP', [{ k: 'q', n: 'Qualità', t: 'num', min: 10, max: 100, u: '%' }], { q: 90 }, (p) => this.salvaWebp(p.q)); }
  // ---- PDF ----
  async salvaPdf() {
    if (!this.livelli.length) return;
    this.setState({ menu: '', msg: 'Creo il PDF...' });
    try {
      const { jsPDF } = await import('jspdf');
      const t = this.esporta(), w = t.width, h = t.height;
      const pdf = new jsPDF({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'px', format: [w, h], hotfixes: ['px_scaling'], compress: true });
      pdf.addImage(t.toDataURL('image/png'), 'PNG', 0, 0, w, h, undefined, 'FAST');
      this.scarica(pdf.output('blob'), this.nomeFile('pdf'));
      this.avviso('Foto salvata come PDF.');
    } catch (e) { this.avviso('PDF non creato: ' + ((e && e.message) || 'errore'), 7000); }
  }
  // ---- Progetto modificabile (livelli, testi, stili: si riapre e si continua) ----
  salvaProgetto() {
    if (!this.livelli.length) return;
    this.setState({ menu: '' });
    const tela = (c) => (c && c.toDataURL ? { __tela: c.toDataURL('image/png') } : c);
    const livelli = this.livelli.map((l) => {
      const o = {};
      for (const k of Object.keys(l)) { if (k === '_c' || k === 'sporco') continue; o[k] = tela(l[k]); }
      return o;
    });
    const s = this.state;
    const dati = { formato: 'aurora-image-editor', versione: 1, doc: this.doc, titolo: s.titolo, codice: s.codice, bd: s.bd, color: s.color, grad: s.grad, sel: s.sel, livelli };
    this.scarica(new Blob([JSON.stringify(dati)], { type: 'application/json' }), this.nomeFile('aurora'));
    this.avviso('Progetto salvato: riaprilo con File › Apri per continuare a modificarlo.', 6000);
  }
  async apriProgetto(f) {
    this.setState({ menu: '', msg: 'Apro il progetto...' });
    try {
      const d = JSON.parse(await f.text());
      if (!d || d.formato !== 'aurora-image-editor' || !Array.isArray(d.livelli)) throw new Error('questo file non è un progetto Aurora Image Editor');
      const daTela = (v) => new Promise((ok, ko) => { const im = new Image(); im.onload = () => { const c = nuovaTela(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); ok(c); }; im.onerror = () => ko(new Error('immagine del progetto rovinata')); im.src = v.__tela; });
      const livelli = [];
      for (const l of d.livelli) {
        const o = {};
        for (const k of Object.keys(l)) { const v = l[k]; o[k] = v && typeof v === 'object' && typeof v.__tela === 'string' ? await daTela(v) : v; }
        o._c = null; o.sporco = true;
        livelli.push(o);
      }
      for (const l of livelli) { const n = parseInt(String(l.id).replace(/\D/g, ''), 10); if (n >= _id) _id = n + 1; }
      this.doc = { w: d.doc.w, h: d.doc.h };
      this.livelli = livelli;
      this.hist = []; this.hi = -1; this.lim = null; this.sel = null; this.cropR = null; this.trac = null; this.cloneSrc = null;
      const sel = livelli.find((l) => l.id === d.sel) ? d.sel : livelli[livelli.length - 1].id;
      this.state.sel = sel;
      this.setState({ iw: d.doc.w, ih: d.doc.h, titolo: d.titolo || f.name.replace(/\.[^.]+$/, ''), codice: d.codice || '', bd: d.bd || 'none', color: d.color || 0, grad: d.grad || 0, zoom: 100, sel });
      setTimeout(() => {
        this.dimensiona(); this.adatta(); this.salvaStoria('Apri progetto'); this.disegna();
        if (this.props.onUnsavedChange) this.props.onUnsavedChange(false);
        this.avviso('Progetto aperto: puoi continuare a modificarlo.');
      }, 30);
    } catch (e) { this.avviso('Non riesco ad aprire il progetto: ' + ((e && e.message) || 'errore'), 7000); }
  }
  catalogo() { if (this.props.onPickFromCatalog) this.props.onPickFromCatalog(); else this.avviso('Il catalogo non è disponibile da qui.'); }
  piuFoto() { if (this.props.onBatch) this.props.onBatch(); else this.avviso('Più foto insieme non è disponibile da qui.'); }
  apri() { this.setState({ menu: '' }); this.scegliFile((u, n) => this.carica(u, n, ''), true); }

  // ======================= FINESTRE DI DIALOGO =======================
  apriDialogo(o) { this.dlgO = o; this.setState({ dlg: true, menu: '', hv: this.state.hv + 1 }); if (o.cambia) o.cambia(o.p); }
  chiudiDialogo(ok) {
    const o = this.dlgO;
    if (!o) { if (this.state.dlgStili) this.chiudiStili(ok); return; }
    this.dlgO = null; this.setState({ dlg: false });
    if (ok) { if (o.ok) o.ok(o.p); } else if (o.annulla) o.annulla();
  }
  setCampo(k, v) { const o = this.dlgO; if (!o) return; o.p[k] = v; this.setState({ hv: this.state.hv + 1 }); if (o.cambia) o.cambia(o.p); }
  campiDi(o) { return typeof o.campi === 'function' ? o.campi(o.p) : o.campi; }
  calcola(F, c, p, prep) { if (F.cv) return F.cv(c, p, prep); const id = dati(c); F.px(id.data, id.width, id.height, p, prep); return daDati(id); }
  apriFiltro(F, id, diretto) {
    this.setState({ menu: '' });
    const L = this.destinazione('modifica'); if (!L) return;
    const base = { orig: copiaTela(L.orig), cut: copiaTela(L.cut) }, sel = this.selLocale(L), nome = F.n.replace('...', '');
    const p = JSON.parse(JSON.stringify(this.ultimi[id] || F.def || {}));
    let ultimo = '';
    const esegui = (pp) => {
      const key = JSON.stringify(pp); if (key === ultimo) return; ultimo = key;
      pp._fg = this.state.fg; pp._bg = this.state.bg;
      const prep = F.prep ? F.prep(dati(base.cut), pp) : null;
      for (const X of ['orig', 'cut']) { let r = this.calcola(F, base[X], pp, prep); if (sel) r = mescolaSel(base[X], r, sel); L[X] = r; }
      this.tocca(L); this.lim = null; this.disegna();
    };
    const fine = () => { this.ultimi[id] = JSON.parse(JSON.stringify(p)); this.ultimoFiltro = [F, id]; this.salvaStoria(nome); };
    if (!F.campi || diretto) {
      this.setState({ lavoro: true, msg: nome + '...' });
      setTimeout(() => { try { esegui(p); fine(); this.setState({ lavoro: false, msg: '' }); } catch (e) { this.setState({ lavoro: false }); this.avviso('Non riesco ad applicare ' + nome + ': ' + (e.message || e)); } }, 30);
      return;
    }
    const o = {
      titolo: nome, campi: F.campi, p, ante: true, curva: (typeof F.campi === 'function' ? [] : F.campi).some((c) => c.t === 'curva'),
      cambia: (pp) => { clearTimeout(this._ft); this._ft = setTimeout(() => { if (!this.dlgO) return; if (!this.dlgO.ante) { L.orig = copiaTela(base.orig); L.cut = copiaTela(base.cut); ultimo = ''; this.tocca(L); this.disegna(); return; } try { esegui(pp); } catch (e) { this.avviso(String(e.message || e)); } }, 70); },
      ok: (pp) => { clearTimeout(this._ft); esegui(pp); fine(); },
      annulla: () => { clearTimeout(this._ft); L.orig = base.orig; L.cut = base.cut; this.tocca(L); this.disegna(); },
    };
    if (o.curva) { const { h } = istogramma(dati(base.cut).data); o.isto = h; }
    this.apriDialogo(o);
  }
  apriReg(id) { this.apriFiltro(REG[id], 'r:' + id); }
  apriFil(id) { this.apriFiltro(FIL[id], 'f:' + id); }
  ripetiFiltro() { if (!this.ultimoFiltro) { this.avviso('Non hai ancora usato un filtro.'); return; } this.apriFiltro(this.ultimoFiltro[0], this.ultimoFiltro[1], true); }
  dialogoSemplice(titolo, campi, p, ok) { this.apriDialogo({ titolo, campi, p, ok, semplice: true }); }
  // ---- curve
  legaCurva() {
    const c = this.$id('psCurva'); if (!c) return;
    if (c._legato) { this.disegnaCurva(c); return; }
    c._legato = true;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [clamp(((e.clientX - r.left) / r.width) * 255, 0, 255), clamp(255 - ((e.clientY - r.top) / r.height) * 255, 0, 255), (e.clientY - r.top) / r.height]; };
    const P = () => this.dlgO.p.pts[this.dlgO.p.can];
    c.addEventListener('pointerdown', (e) => {
      if (!this.dlgO) return; e.preventDefault();
      const [x, y] = pos(e), A = P();
      let i = A.findIndex((q) => Math.hypot(q[0] - x, q[1] - y) < 16);
      if (i < 0) { const nx = Math.round(x); if (A.some((q) => q[0] === nx)) return; A.push([nx, Math.round(y)]); A.sort((a, b) => a[0] - b[0]); i = A.findIndex((q) => q[0] === nx); }
      this._cd = { i }; try { c.setPointerCapture(e.pointerId); } catch (x2) {}
      this.dopoCurva(c);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this._cd || !this.dlgO) return;
      const A = P(), i = this._cd.i, [x, y, fy] = pos(e);
      if ((fy < -0.12 || fy > 1.12) && i > 0 && i < A.length - 1) { A.splice(i, 1); this._cd = null; this.dopoCurva(c); return; }
      const lo = i > 0 ? A[i - 1][0] + 1 : 0, hi = i < A.length - 1 ? A[i + 1][0] - 1 : 255;
      A[i] = [Math.round(clamp(x, lo, hi)), Math.round(y)];
      this.dopoCurva(c);
    });
    const fine = () => { this._cd = null; };
    c.addEventListener('pointerup', fine); c.addEventListener('pointercancel', fine);
    this.disegnaCurva(c);
  }
  dopoCurva(c) { this.disegnaCurva(c); const o = this.dlgO; if (o && o.cambia) o.cambia(o.p); }
  disegnaCurva(c) {
    const o = this.dlgO; if (!o) return;
    const g = c.getContext('2d'), W = c.width, H = c.height, can = o.p.can, A = o.p.pts[can], col = { rgb: '#000000', r: '#d40000', g: '#00a000', b: '#0050e0' }[can];
    g.clearRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    if (o.isto) { const mx = Math.max(...o.isto) || 1; g.fillStyle = '#d9d9d9'; for (let v = 0; v < 256; v++) { const hh = (o.isto[v] / mx) * H * 0.9; g.fillRect((v / 256) * W, H - hh, W / 256 + 0.5, hh); } }
    g.strokeStyle = '#c8c8c8'; g.lineWidth = 1; g.beginPath(); for (const f of [0.25, 0.5, 0.75]) { g.moveTo(W * f, 0); g.lineTo(W * f, H); g.moveTo(0, H * f); g.lineTo(W, H * f); } g.stroke();
    g.strokeStyle = '#a0a0a0'; g.beginPath(); g.moveTo(0, H); g.lineTo(W, 0); g.stroke();
    const L = lutCurva(A); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); for (let v = 0; v < 256; v++) { const x = (v / 255) * W, y = H - (L[v] / 255) * H; if (v) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    g.lineWidth = 1; for (const [x, y] of A) { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.fillRect((x / 255) * W - 4, H - (y / 255) * H - 4, 8, 8); g.strokeRect((x / 255) * W - 4, H - (y / 255) * H - 4, 8, 8); }
  }

  // ======================= DIALOGHI DI MENU =======================
  dlgDimImg() { const r = this.doc.w / this.doc.h; this.dialogoSemplice('Dimensione immagine', (p) => [{ k: 'w', n: 'Larghezza (pixel)', t: 'int', min: 1, max: 8000 }, { k: 'h', n: 'Altezza (pixel)', t: 'int', min: 1, max: 8000 }, { k: 'prop', n: 'Mantieni proporzioni', t: 'chk' }], { w: this.doc.w, h: this.doc.h, prop: true, _r: r }, (p) => this.scalaDoc(p.w, p.h)); }
  dlgQuadro() { this.dialogoSemplice('Dimensione quadro', [{ k: 'w', n: 'Larghezza (pixel)', t: 'int', min: 1, max: 8000 }, { k: 'h', n: 'Altezza (pixel)', t: 'int', min: 1, max: 8000 }, { k: 'anc', n: 'Ancoraggio', t: 'sel', opts: [['as', 'In alto a sinistra'], ['ac', 'In alto al centro'], ['ad', 'In alto a destra'], ['cs', 'Al centro a sinistra'], ['cc', 'Al centro'], ['cd', 'Al centro a destra'], ['bs', 'In basso a sinistra'], ['bc', 'In basso al centro'], ['bd', 'In basso a destra']] }], { w: this.doc.w, h: this.doc.h, anc: 'cc' }, (p) => this.quadro(p.w, p.h, p.anc)); }
  dlgRiempi() { this.dialogoSemplice('Riempi', [{ k: 'cont', n: 'Usa', t: 'sel', opts: [['fg', 'Colore primo piano'], ['bg', 'Colore sfondo'], ['nero', 'Nero'], ['bianco', 'Bianco'], ['grigio', 'Grigio 50%'], ['col', 'Colore...']] }, { k: 'col', n: 'Colore', t: 'col' }, { k: 'fus', n: 'Metodo', t: 'sel', opts: BLENDS }, { k: 'op', n: 'Opacità', t: 'num', min: 1, max: 100, u: '%' }], { cont: 'fg', col: this.state.fg, fus: 'source-over', op: 100 }, (p) => { const c = { fg: this.state.fg, bg: this.state.bg, nero: '#000000', bianco: '#ffffff', grigio: '#808080', col: p.col }[p.cont]; this.riempiCon(c, p.op / 100, p.fus); }); }
  dlgTraccia() { if (!this.serveSel()) return; this.dialogoSemplice('Traccia', [{ k: 'w', n: 'Larghezza', t: 'num', min: 1, max: 250, u: ' px' }, { k: 'col', n: 'Colore', t: 'col' }, { k: 'pos', n: 'Posizione', t: 'sel', opts: [['int', 'Interna'], ['cen', 'Centrata'], ['est', 'Esterna']] }, { k: 'op', n: 'Opacità', t: 'num', min: 1, max: 100, u: '%' }], { w: 4, col: this.state.fg, pos: 'cen', op: 100 }, (p) => this.tracciaSel(p)); }
  dlgSelNum(titolo, fn) { if (!this.serveSel()) return; this.dialogoSemplice(titolo, [{ k: 'r', n: titolo === 'Sfuma selezione' ? 'Raggio sfumatura' : 'Di', t: 'num', min: 1, max: 250, u: ' pixel' }], { r: 4 }, (p) => this.modificaSel((m) => fn(m, p.r))); }
  dlgJpg() { this.dialogoSemplice('Opzioni JPEG', [{ k: 'q', n: 'Qualità', t: 'num', min: 10, max: 100, u: '%' }], { q: 90 }, (p) => this.salvaJpg(p.q)); }
  dlgNuovoLiv() { this.dialogoSemplice('Nuovo livello', [{ k: 'n', n: 'Nome', t: 'txt' }, { k: 'fus', n: 'Metodo', t: 'sel', opts: BLENDS }, { k: 'op', n: 'Opacità', t: 'num', min: 0, max: 100, u: '%' }], { n: 'Livello ' + this.livelli.length, fus: 'source-over', op: 100 }, (p) => { const l = this.livelloVuoto(true, p.n); l.fus = p.fus; l.op = p.op; this.salvaStoria('Nuovo livello'); this.disegna(); }); }

  // ======================= MENU =======================
  vociMenu(id) {
    const v = (n, go, k, off) => ({ n, go, k: k || '', off: !!off }), sep = { sep: true }, head = (n) => ({ head: true, n });
    const L = this.L, sel = !!this.sel;
    if (id === 'file') return [v('Apri...', () => this.apri(), 'Ctrl+O'), v('Inserisci immagine...', () => { this.setState({ menu: '' }); this.nuovaImmagine(); }), v('Dal catalogo...', () => { this.setState({ menu: '' }); this.catalogo(); }), sep, ...(this.props.onSave ? [v(this.props.saveLabel || 'Salva sul prodotto', () => this.salva(), 'Ctrl+S')] : []), v('Salva come PNG', () => this.salvaPng(), this.props.onSave ? '' : 'Ctrl+S'), v('Salva come JPEG...', () => this.dlgJpg()), v('Salva come WebP...', () => this.dlgWebp()), v('Esporta in PDF', () => this.salvaPdf()), sep, v('Salva progetto modificabile...', () => this.salvaProgetto()), sep, v('Più foto insieme...', () => { this.setState({ menu: '' }); this.piuFoto(); })];
    if (id === 'modifica') return [v('Annulla ' + (this.hist[this.hi] ? this.hist[this.hi].nome : ''), () => { this.setState({ menu: '' }); this.annulla(); }, 'Ctrl+Z', this.hi <= 0), v('Ripeti', () => { this.setState({ menu: '' }); this.ripeti(); }, 'Maiusc+Ctrl+Z', this.hi >= this.hist.length - 1), sep, v('Taglia su nuovo livello', () => this.copiaSuLivello(true), 'Maiusc+Ctrl+J', !sel), v('Copia su nuovo livello', () => this.copiaSuLivello(false), 'Ctrl+J'), v('Elimina', () => this.selElimina(), 'Canc', !sel), sep, v('Riempi...', () => this.dlgRiempi(), 'Maiusc+F5'), v('Traccia...', () => this.dlgTraccia(), '', !sel), sep, v('Trasformazione libera', () => this.setState({ tool: 'move', menu: '' }), 'Ctrl+T'), v('Rifletti livello orizzontale', () => { this.setState({ menu: '' }); this.modLivello((q) => { q.sx = -q.sx; }, 'Rifletti orizzontale'); }), v('Rifletti livello verticale', () => { this.setState({ menu: '' }); this.modLivello((q) => { q.sy = -q.sy; }, 'Rifletti verticale'); }), v('Ruota livello 90° orario', () => { this.setState({ menu: '' }); this.modLivello((q) => { q.rot = (q.rot + 90) % 360; }, 'Ruota'); })];
    if (id === 'immagine') {
      const o = [v('Rimuovi sfondo (automatico)', () => this.scontornaAuto(this.L && this.L.tipo === 'img' ? this.L : this.prod(), 'Rimuovi sfondo')), sep, head('Regolazioni')];
      MENU_REG.forEach((gr, i) => { if (i) o.push(sep); for (const k of gr) o.push(v(REG[k].n, () => this.apriReg(k), REG[k].k)); });
      o.push(sep, v(REG.autotono.n, () => this.apriReg('autotono'), REG.autotono.k), v(REG.autocontr.n, () => this.apriReg('autocontr'), REG.autocontr.k), v(REG.autocol.n, () => this.apriReg('autocol'), REG.autocol.k));
      o.push(sep, v('Dimensione immagine...', () => this.dlgDimImg(), 'Alt+Ctrl+I'), v('Dimensione quadro...', () => this.dlgQuadro(), 'Alt+Ctrl+C'), sep, v('Ruota quadro 180°', () => this.ruotaQuadro(180)), v('Ruota quadro 90° orario', () => this.ruotaQuadro(90)), v('Ruota quadro 90° antiorario', () => this.ruotaQuadro(-90)), v('Rifletti quadro orizzontale', () => this.riflettiQuadro('o')), v('Rifletti quadro verticale', () => this.riflettiQuadro('v')), sep, v('Ritaglia sulla selezione', () => this.ritagliaSel(), '', !sel), v('Rifila bordi vuoti', () => { this.setState({ menu: '' }); this.ritaglia(); }), sep, v('Ripristina con un click (AI)', () => { this.setState({ menu: '' }); this.ripristina(); }));
      return o;
    }
    if (id === 'livello') return [v('Nuovo livello...', () => this.dlgNuovoLiv(), 'Maiusc+Ctrl+N'), v('Nuovo livello di testo', () => { this.setState({ menu: '' }); this.nuovoTesto(null); }), v('Inserisci immagine come livello...', () => { this.setState({ menu: '' }); this.nuovaImmagine(); }), v('Duplica livello', () => { this.setState({ menu: '' }); this.duplica(); }), v('Elimina livello', () => this.elimina(), '', !L || this.livelli.length < 2), sep, v('Stile livello...', () => this.apriStili()), v('Rasterizza livello', () => { this.setState({ menu: '' }); this.rasterizza(L, false); }, '', !L || L.tipo === 'img'), v(L && L.lock ? 'Sblocca livello' : 'Blocca livello', () => { this.setState({ menu: '' }); this.modLivello((q) => { q.lock = !q.lock; }); }), sep, head('Disponi'), v('Porta in primo piano', () => this.sposta('top'), 'Maiusc+Ctrl+]'), v('Porta avanti', () => this.sposta(1), 'Ctrl+]'), v('Porta indietro', () => this.sposta(-1), 'Ctrl+['), v('Porta sotto', () => this.sposta('bottom'), 'Maiusc+Ctrl+['), sep, v('Unisci sotto', () => this.unisciSotto(), 'Ctrl+E'), v('Unisci visibili', () => this.unisciVisibili(), 'Maiusc+Ctrl+E'), v('Unico livello', () => this.appiattisci())];
    if (id === 'selezione') return [v('Tutto', () => this.selTutto(), 'Ctrl+A'), v('Deseleziona', () => this.selNessuna(), 'Ctrl+D', !sel), v('Inverti', () => this.selInverti(), 'Maiusc+Ctrl+I'), v('Pixel del livello', () => this.selDaLivello()), sep, v('Sfuma...', () => this.dlgSelNum('Sfuma selezione', (m, r) => sfoca(m, r)), 'Maiusc+F6', !sel), v('Espandi...', () => this.dlgSelNum('Espandi selezione', allargaMaschera), '', !sel), v('Contrai...', () => this.dlgSelNum('Contrai selezione', restringiMaschera), '', !sel), sep, v('Elimina contenuto', () => this.selElimina(), 'Canc', !sel), v('Recupera contenuto originale', () => this.selRecupera(), '', !sel), v('Copia su nuovo livello', () => this.copiaSuLivello(false), 'Ctrl+J', !sel)];
    if (id === 'filtro') {
      const o = [v('Ultimo filtro' + (this.ultimoFiltro ? ': ' + this.ultimoFiltro[0].n.replace('...', '') : ''), () => this.ripetiFiltro(), 'Ctrl+F', !this.ultimoFiltro)];
      for (const [cat, ids] of MENU_FILTRI) { o.push(head(cat)); for (const k of ids) o.push(v(FIL[k].n, () => this.apriFil(k))); }
      return o;
    }
    if (id === 'vista') return [v('Zoom avanti', () => this.zoomDi(1), 'Ctrl++'), v('Zoom indietro', () => this.zoomDi(-1), 'Ctrl+-'), v('Adatta allo schermo', () => this.setState({ zoom: 100, menu: '' }), 'Ctrl+0'), v('Pixel effettivi', () => { this.pixelReali(); this.setState({ menu: '' }); }, 'Ctrl+1')];
    return [];
  }
  // ======== RIPRISTINA ========
  segnaRipara(a, b, sc) {
    for (const [cv, col] of [[this.mask, '#ffffff']]) {
      const g = cv.getContext('2d'); g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = this.state.size * sc; g.strokeStyle = col;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x + 0.01, b.y + 0.01); g.stroke(); g.restore();
    }
  }
  // riempie i pixel segnati partendo dai bordi verso l'interno, con i colori intorno
  riempi(d, w, h, m) {
    const ok = new Uint8Array(w * h); let fronte = [];
    for (let i = 0; i < m.length; i++) ok[i] = m[i] ? 0 : 1;
    const vicino = (k) => { const x = k % w, y = (k - x) / w; return (x > 0 && ok[k - 1]) || (x < w - 1 && ok[k + 1]) || (y > 0 && ok[k - w]) || (y < h - 1 && ok[k + w]); };
    for (let k = 0; k < m.length; k++) if (m[k] && vicino(k)) fronte.push(k);
    const messo = new Uint8Array(w * h); for (const k of fronte) messo[k] = 1;
    while (fronte.length) {
      const nuovi = [], fatti = [];
      for (const k of fronte) {
        const x = k % w, y = (k - x) / w; let r = 0, g = 0, b = 0, a = 0, p = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const q = yy * w + xx; if (!ok[q]) continue;
          const wt = 1 / (dx * dx + dy * dy + 0.5), i = q * 4;
          r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; a += d[i + 3] * wt; p += wt;
        }
        if (p) { const i = k * 4; d[i] = r / p; d[i + 1] = g / p; d[i + 2] = b / p; d[i + 3] = a / p; fatti.push(k); }
      }
      for (const k of fatti) ok[k] = 1;
      for (const k of fronte) {
        const x = k % w, y = (k - x) / w;
        for (const q of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, y > 0 ? k - w : -1, y < h - 1 ? k + w : -1]) if (q >= 0 && m[q] && !ok[q] && !messo[q]) { messo[q] = 1; nuovi.push(q); }
      }
      if (!fatti.length && !nuovi.length) break;
      fronte = nuovi.concat(fronte.filter((k) => !ok[k]));
      if (!nuovi.length && fatti.length === 0) break;
    }
    // ammorbidisce la zona rifatta
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < m.length; k++) {
      if (!m[k]) continue; const x = k % w, y = (k - x) / w; if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
      for (let c = 0; c < 3; c++) { const i = k * 4 + c; d[i] = (d[i] * 4 + d[i - 4] + d[i + 4] + d[i - w * 4] + d[i + w * 4]) / 8; }
    }
  }
  blobUrl(id) { const M = { '1728a706c1bef145f5eb9998f7c2fb58': '/editor-ai/ort.wasm.min.js', 'c17b2e51b59a9cea39a2c607c471d59b': '/editor-ai/ort-wasm.json', '6f0e7c5a9dc437d2bd8cd7989aaa66fa': '/editor-ai/migan-0.json', '82f3fabf06115f99dcf94f90fc8733e4': '/editor-ai/migan-1.json', '1632e3e7403793e93a3de3d131460c48': '/editor-ai/migan-2.json', 'bce5c341691e182ce580b6374ff6e489': '/editor-ai/esrgan-x2.json', '96c766a8548095ec5bce402c20a46b1a': '/nuova/pannello/logo-chiaro.png' }; return M[id] || '/_blob/' + id; }
  // intelligenza artificiale di ricostruzione (MI-GAN), tutta nel browser: nessun servizio esterno
  async caricaIA(onProg) {
    if (this.ia) return this.ia;
    const ort = await this.script(this.blobUrl('1728a706c1bef145f5eb9998f7c2fb58'), 'ort');
    const leggi = async (id) => (await (await fetch(this.blobUrl(id))).json()).b;
    const b64 = (t) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
    onProg && onProg(5);
    ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true; ort.env.wasm.proxy = false;
    const wb = b64(await leggi('c17b2e51b59a9cea39a2c607c471d59b'));
    ort.env.wasm.wasmBinary = wb.buffer;
    const wu = URL.createObjectURL(new Blob([wb], { type: 'application/wasm' }));
    ort.env.wasm.wasmPaths = { 'ort-wasm-simd.wasm': wu, 'ort-wasm.wasm': wu };
    const parti = ['6f0e7c5a9dc437d2bd8cd7989aaa66fa', '82f3fabf06115f99dcf94f90fc8733e4', '1632e3e7403793e93a3de3d131460c48'];
    const pezzi = []; let tot = 0;
    for (let i = 0; i < parti.length; i++) { const a = b64(await leggi(parti[i])); pezzi.push(a); tot += a.length; onProg && onProg(20 + i * 25); }
    const modello = new Uint8Array(tot); let o = 0; for (const a of pezzi) { modello.set(a, o); o += a.length; }
    this.ia = await ort.InferenceSession.create(modello, { executionProviders: ['wasm'] });
    this.ort = ort; onProg && onProg(100);
    return this.ia;
  }
  async iaRiempi(d, w, h, m) {
    const s = await this.caricaIA(), ort = this.ort;
    const img = new Uint8Array(3 * w * h), mk = new Uint8Array(w * h);
    for (let k = 0; k < w * h; k++) { img[k] = d[k * 4]; img[w * h + k] = d[k * 4 + 1]; img[2 * w * h + k] = d[k * 4 + 2]; mk[k] = m[k] ? 0 : 255; }
    const r = await s.run({ image: new ort.Tensor('uint8', img, [1, 3, h, w]), mask: new ort.Tensor('uint8', mk, [1, 1, h, w]) });
    const o = r.result.data;
    for (let k = 0; k < w * h; k++) if (m[k]) { d[k * 4] = o[k]; d[k * 4 + 1] = o[w * h + k]; d[k * 4 + 2] = o[2 * w * h + k]; }
  }
  async riparaZona(m, rendiPieno) {
    const c = this.cut, w = c.width, h = c.height;
    const og = this.orig.getContext('2d'), od = og.getImageData(0, 0, w, h);
    const cg = c.getContext('2d'), cd = cg.getImageData(0, 0, w, h);
    // allarga un poco la zona: l'IA lavora meglio con un margine
    const mm = new Uint8Array(m); for (let k = 0; k < m.length; k++) if (m[k]) { const x = k % w; for (const z of [k - 1, k + 1, k - w, k + w, k - 2, k + 2, k - 2 * w, k + 2 * w]) if (z >= 0 && z < m.length && Math.abs((z % w) - x) <= 2) mm[z] = 1; }
    let ia = true;
    try { await this.iaRiempi(od.data, w, h, mm); } catch (e) { ia = false; this.iaErrore = String(e && e.message || e); this.riempi(od.data, w, h, mm); }
    og.putImageData(od, 0, 0);
    const tmp = new Uint8ClampedArray(w * h * 4); for (let k = 0; k < w * h; k++) tmp[k * 4 + 3] = cd.data[k * 4 + 3];
    if (rendiPieno) this.riempi(tmp, w, h, mm);
    for (let k = 0; k < mm.length; k++) if (mm[k]) { const i = k * 4; cd.data[i] = od.data[i]; cd.data[i + 1] = od.data[i + 1]; cd.data[i + 2] = od.data[i + 2]; if (rendiPieno) cd.data[i + 3] = tmp[i + 3] > 110 ? 255 : tmp[i + 3]; }
    cg.putImageData(cd, 0, 0); this.lim = null; this.tocca();
    return ia;
  }
  trovaBuchi() {
    const c = this.cut, w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    const vuoto = (k) => d[k * 4 + 3] < 25, fuori = new Uint8Array(w * h), st = [];
    for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); } for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
    while (st.length) { const k = st.pop(); if (fuori[k] || !vuoto(k)) continue; fuori[k] = 1; const x = k % w, y = (k - x) / w; if (x > 0) st.push(k - 1); if (x < w - 1) st.push(k + 1); if (y > 0) st.push(k - w); if (y < h - 1) st.push(k + w); }
    let pieni = 0; for (let k = 0; k < w * h; k++) if (!vuoto(k)) pieni++;
    const lim = Math.max(30, pieni * 0.004), m = new Uint8Array(w * h), visto = new Uint8Array(w * h); let n = 0;
    for (let k0 = 0; k0 < w * h; k0++) {
      if (visto[k0] || fuori[k0] || !vuoto(k0)) continue;
      const comp = [], q = [k0]; visto[k0] = 1;
      while (q.length) { const k = q.pop(); comp.push(k); const x = k % w, y = (k - x) / w; for (const z of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, y > 0 ? k - w : -1, y < h - 1 ? k + w : -1]) if (z >= 0 && !visto[z] && !fuori[z] && vuoto(z)) { visto[z] = 1; q.push(z); } }
      if (comp.length <= lim) { for (const k of comp) m[k] = 1; n++; }
    }
    return { m, n };
  }
  trovaMacchie() {
    const o = this.orig, w = o.width, h = o.height, d = o.getContext('2d').getImageData(0, 0, w, h).data, a = this.cut.getContext('2d').getImageData(0, 0, w, h).data;
    const L = new Float32Array(w * h); for (let k = 0; k < L.length; k++) L[k] = d[k * 4] * 0.3 + d[k * 4 + 1] * 0.59 + d[k * 4 + 2] * 0.11;
    const sosp = new Uint8Array(w * h), v = [];
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const k = y * w + x; if (a[k * 4 + 3] < 200) continue;
      v.length = 0; for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) if (dx || dy) v.push(L[k + dy * w + dx]);
      v.sort((p, q) => p - q); const med = (v[3] + v[4]) / 2;
      if (Math.abs(L[k] - med) > 70 && Math.abs(v[0] - v[7]) < 28) sosp[k] = 1;
    }
    const m = new Uint8Array(w * h), visto = new Uint8Array(w * h); let n = 0;
    for (let k0 = 0; k0 < w * h; k0++) {
      if (!sosp[k0] || visto[k0]) continue;
      const comp = [], q = [k0]; visto[k0] = 1;
      while (q.length) { const k = q.pop(); comp.push(k); const x = k % w, y = (k - x) / w; for (const z of [k - 1, k + 1, k - w, k + w]) if (z >= 0 && z < w * h && sosp[z] && !visto[z]) { visto[z] = 1; q.push(z); } }
      if (comp.length <= 6) { for (const k of comp) { m[k] = 1; const x = k % w; if (x > 0) m[k - 1] = 1; if (x < w - 1) m[k + 1] = 1; if (k - w >= 0) m[k - w] = 1; if (k + w < w * h) m[k + w] = 1; } n++; }
    }
    return { m, n };
  }
  // luce, colori, grana e nitidezza su una tela (la trasparenza non cambia)
  filtro(cv, tipo, ref) {
    const w = cv.width, h = cv.height, g = cv.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data;
    const al = ref ? ref.getContext('2d').getImageData(0, 0, w, h).data : d;
    if (tipo === 'luce') {
      const lo = [], hi = [];
      for (let c = 0; c < 3; c++) {
        const hist = new Uint32Array(256); let n = 0;
        for (let k = 0; k < w * h; k++) if (al[k * 4 + 3] > 40) { hist[d[k * 4 + c]]++; n++; }
        if (!n) return;
        let acc = 0, a = 0, b = 255; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * 0.005) { a = i; break; } }
        acc = 0; for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * 0.005) { b = i; break; } }
        lo.push(a); hi.push(Math.max(b, a + 40));
      }
      const mlo = Math.min(...lo), mhi = Math.max(...hi);
      for (let k = 0; k < w * h; k++) {
        const i = k * 4; let r = 0, gg = 0, bb = 0;
        for (let c = 0; c < 3; c++) {
          const ch = (d[i + c] - lo[c]) * 255 / (hi[c] - lo[c]), all = (d[i + c] - mlo) * 255 / (mhi - mlo);
          const val = all * 0.6 + ch * 0.4; d[i + c] = d[i + c] * 0.25 + val * 0.75;
        }
        r = d[i]; gg = d[i + 1]; bb = d[i + 2]; const lum = r * 0.3 + gg * 0.59 + bb * 0.11;
        d[i] = lum + (r - lum) * 1.1; d[i + 1] = lum + (gg - lum) * 1.1; d[i + 2] = lum + (bb - lum) * 1.1;
      }
    } else {
      const src = new Uint8ClampedArray(d);
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const k = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          const i = k + c, v0 = src[i];
          if (tipo === 'rumore') {
            let s = 0, p = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = src[i + (dy * w + dx) * 4], df = v - v0, wt = Math.exp(-(df * df) / 800) * (dx || dy ? 1 : 2); s += v * wt; p += wt; }
            d[i] = s / p;
          } else {
            const bl = (src[i] * 4 + (src[i - 4] + src[i + 4] + src[i - w * 4] + src[i + w * 4]) * 2 + src[i - w * 4 - 4] + src[i - w * 4 + 4] + src[i + w * 4 - 4] + src[i + w * 4 + 4]) / 16;
            const df = v0 - bl; if (Math.abs(df) > 2) d[i] = v0 + df * 0.7;
          }
        }
      }
    }
    g.putImageData(im, 0, 0); this.tocca();
  }
  script(url, globale) {
    if (window[globale]) return Promise.resolve(window[globale]);
    return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = url; s.onload = () => (window[globale] ? ok(window[globale]) : ko(new Error(globale))); s.onerror = () => ko(new Error(globale)); document.head.appendChild(s); });
  }
  async piuPixel(onProg) {
    const tf = await this.script('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js', 'tf');
    if (!this.modello) {
      const url = this.blobUrl('bce5c341691e182ce580b6374ff6e489');
      const j = await (await fetch(url)).json();
      const bin = atob(j.weightData), ab = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) ab[i] = bin.charCodeAt(i);
      this.modello = await tf.loadLayersModel(tf.io.fromMemory({ modelTopology: j.modelTopology, weightSpecs: j.weightSpecs, weightData: ab.buffer }));
    }
    const o = this.orig, w = o.width, h = o.height, src = o.getContext('2d').getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas'); out.width = w * 2; out.height = h * 2;
    const og = out.getContext('2d'), oim = og.createImageData(w * 2, h * 2), od = oim.data;
    const T = 96, P = 6, tot = Math.ceil(w / T) * Math.ceil(h / T); let fatti = 0;
    for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) {
      const x0 = Math.max(0, tx - P), y0 = Math.max(0, ty - P), x1 = Math.min(w, tx + T + P), y1 = Math.min(h, ty + T + P), tw = x1 - x0, th = y1 - y0;
      const buf = new Float32Array(tw * th * 3);
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const s = ((y0 + y) * w + x0 + x) * 4, t = (y * tw + x) * 3; buf[t] = src[s]; buf[t + 1] = src[s + 1]; buf[t + 2] = src[s + 2]; }
      const y = tf.tidy(() => this.modello.predict(tf.tensor4d(buf, [1, th, tw, 3])).clipByValue(0, 255));
      const r = await y.data(); y.dispose();
      const cx0 = (tx - x0) * 2, cy0 = (ty - y0) * 2, cw = Math.min(T, w - tx) * 2, ch = Math.min(T, h - ty) * 2;
      for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) {
        const s = ((cy0 + yy) * tw * 2 + cx0 + xx) * 3, t = ((ty * 2 + yy) * w * 2 + tx * 2 + xx) * 4;
        od[t] = r[s]; od[t + 1] = r[s + 1]; od[t + 2] = r[s + 2]; od[t + 3] = 255;
      }
      fatti++; onProg(Math.round(fatti / tot * 100));
      await new Promise((ok) => setTimeout(ok, 0));
    }
    og.putImageData(oim, 0, 0);
    // trasparenza ingrandita morbida
    const a = document.createElement('canvas'); a.width = w * 2; a.height = h * 2;
    const ag = a.getContext('2d'); ag.imageSmoothingQuality = 'high'; ag.drawImage(this.cut, 0, 0, w * 2, h * 2);
    const ad = ag.getImageData(0, 0, w * 2, h * 2);
    for (let i = 0; i < od.length; i += 4) { ad.data[i] = od[i]; ad.data[i + 1] = od[i + 1]; ad.data[i + 2] = od[i + 2]; }
    ag.putImageData(ad, 0, 0);
    this.raddoppiaDoc(out, a);
  }
  async riconosci() {
    const c = this.orig; let code = '';
    try { if ('BarcodeDetector' in window) { const r = await new window.BarcodeDetector().detect(c); if (r && r[0]) code = r[0].rawValue; } } catch (e) {}
    if (!code) {
      try {
        const Z = await this.script('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js', 'ZXing');
        const hints = new Map(); hints.set(Z.DecodeHintType.TRY_HARDER, true);
        const rd = new Z.MultiFormatReader(); rd.setHints(hints);
        code = rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText();
      } catch (e) {}
    }
    if (!code) return 'nessun codice a barre nella foto';
    const p = CATALOGO_PROVA[code];
    if (p) { this.setState({ titolo: p[0], codice: code }); return 'riconosciuto ' + p[0] + ' (' + p[1] + ')'; }
    this.setState({ codice: code }); return 'codice ' + code + ' letto';
  }
  async ripristina() {
    if (!this.cut || this.state.lavoro) return;
    if (!this.imgL) this.setState({ sel: 'prod' });
    const fx = this.state.fx, fatto = [], passo = (t) => this.setState({ msg: t });
    this.setState({ lavoro: true });
    const pausa = () => new Promise((ok) => setTimeout(ok, 30));
    try {
      if (fx.buchi) { passo('Ricostruisco le parti mancanti...'); await pausa(); const r = this.trovaBuchi(); if (r.n) { passo('Ricostruisco le parti mancanti con l’intelligenza artificiale...'); await this.riparaZona(r.m, true); fatto.push(r.n + (r.n === 1 ? ' parte ricostruita' : ' parti ricostruite')); } }
      if (fx.macchie) { passo('Tolgo macchie e puntini...'); await pausa(); const r = this.trovaMacchie(); if (r.n) { await this.riparaZona(r.m, false); fatto.push(r.n + ' macchie tolte'); } }
      if (fx.luce) { passo('Sistemo luce e colori...'); await pausa(); this.filtro(this.orig, 'luce', this.cut); this.filtro(this.cut, 'luce', this.cut); fatto.push('luce e colori'); }
      if (fx.rumore) { passo('Tolgo la grana...'); await pausa(); this.filtro(this.orig, 'rumore'); this.filtro(this.cut, 'rumore'); fatto.push('grana tolta'); }
      if (fx.pixel) {
        if (Math.max(this.cut.width, this.cut.height) > 1100) fatto.push('pixel già sufficienti');
        else {
          try { await this.piuPixel((pc) => passo('Aumento i pixel con l’intelligenza artificiale... ' + pc + '%')); fatto.push('pixel ×2 (AI)'); }
          catch (e) { fatto.push('pixel ×2 non disponibile qui'); }
        }
      }
      if (fx.nitid) { passo('Aumento la nitidezza...'); await pausa(); this.filtro(this.orig, 'nitid'); this.filtro(this.cut, 'nitid'); fatto.push('nitidezza'); }
      this.lim = null; this.tocca(); this.salvaStoria(); this.disegna();
      if (fx.ricon) { passo('Cerco il prodotto...'); fatto.push(await this.riconosci()); }
      this.setState({ lavoro: false });
      this.avviso('Fatto: ' + fatto.join(', ') + '.', 9000);
    } catch (e) {
      this.setState({ lavoro: false }); this.avviso('Qualcosa non è andato: ' + (e && e.message ? e.message : e), 6000);
    }
  }

  // ======================= BARRA OPZIONI =======================
  // trasforma la descrizione di un campo in quello che serve al modello HTML
  vistaCampo(c, v, set) {
    const div = c.div || 1, seg = (on) => (on ? 'cs-btn on' : 'cs-btn');
    return {
      n: c.n, u: c.u || '', min: c.min, max: c.max, v,
      isNum: c.t === 'num', isInt: c.t === 'int', isTxt: c.t === 'txt', isCol: c.t === 'col', isSel: c.t === 'sel', isSeg: c.t === 'seg', isChk: c.t === 'chk', isBtn: c.t === 'btn', isCurva: c.t === 'curva',
      vis: c.t === 'num' ? (div > 1 ? (v / div).toFixed(div >= 100 ? 2 : 1) : v) : v,
      on: !!v, selV: c.t === 'sel' ? String(v) : '',
      set: (e) => set(c.t === 'num' ? +e.target.value : e.target.value),
      setN: (e) => { const x = parseFloat(String(e.target.value).replace(',', '.')); if (!isNaN(x)) set(clamp(Math.round(x * div), c.min, c.max)); },
      setI: (e) => { const x = parseInt(e.target.value, 10); if (!isNaN(x)) set(clamp(x, c.min, c.max)); },
      tog: () => set(!v), go: c.go || (() => {}), btnCls: c.on ? 'cs-btn on' : 'cs-btn',
      opts: c.t === 'sel' || c.t === 'seg' ? c.opts.map(([ov, on]) => ({ v: ov, n: on, cls: seg(String(ov) === String(v)), pick: () => set(ov) })) : [],
      box: c.t === 'num' ? 'flex: 1 1 140px; min-width: 128px' : '',
    };
  }
  opzioni() {
    const s = this.state, t = s.tool, out = [], st = (k) => (v) => this.setState({ [k]: v });
    const add = (k, n, tt, x) => out.push(this.vistaCampo({ n, t: tt, ...(x || {}) }, s[k], st(k)));
    const btn = (n, go, on) => out.push(this.vistaCampo({ n, t: 'btn', go, on }, null, () => {}));
    const punta = () => add('punta', 'Punta', 'sel', { opts: PUNTE });
    const dim = () => add('bSize', 'Dimensione', 'num', { min: 1, max: 2500, u: ' px' });
    const dur = () => add('bHard', 'Durezza', 'num', { min: 0, max: 100, u: '%' });
    const op = () => add('bOp', 'Opacità', 'num', { min: 1, max: 100, u: '%' });
    const flu = () => add('bFlow', 'Flusso', 'num', { min: 1, max: 100, u: '%' });
    const fz = (n) => add('fz', n, 'num', { min: 1, max: 100, u: '%' });
    const modi = () => add('selMode', 'Modo', 'seg', { opts: [['new', 'Nuova'], ['add', 'Aggiungi'], ['sub', 'Sottrai'], ['int', 'Interseca']] });
    const azSel = () => { if (!this.sel) return; btn('Deseleziona', () => this.selNessuna()); btn('Inverti', () => this.selInverti()); btn('Elimina', () => this.selElimina()); btn('Recupera', () => this.selRecupera()); btn('Riempi', () => this.dlgRiempi()); btn('Su nuovo livello', () => this.copiaSuLivello(false)); btn('Ritaglia', () => this.ritagliaSel()); };
    switch (t) {
      case 'brush': punta(); dim(); dur(); op(); flu(); break;
      case 'pencil': dim(); op(); break;
      case 'clone': punta(); dim(); dur(); op(); flu(); add('cloneAll', 'Allineato', 'chk'); btn('Imposta origine', () => { this.setState({ cloneSet: true }); this.avviso('Tocca la foto nel punto da copiare.'); }, s.cloneSet); break;
      case 'histb': punta(); dim(); dur(); op(); flu(); break;
      case 'sbr': add('sbrModo', 'Modo', 'seg', { opts: [['ripr', 'Ripristina'], ['canc', 'Cancella']] }); dim(); dur(); break;
      case 'eraser': punta(); dim(); dur(); op(); flu(); break;
      case 'bgera': dim(); dur(); add('bgTol', 'Tolleranza', 'num', { min: 1, max: 100, u: '%' }); add('bgCamp', 'Campionamento', 'seg', { opts: [['cont', 'Continuo'], ['una', 'Una volta']] }); break;
      case 'magic': add('tol', 'Tolleranza', 'num', { min: 0, max: 255 }); add('bkOp', 'Opacità', 'num', { min: 1, max: 100, u: '%' }); add('contig', 'Contiguo', 'chk'); add('antiAlias', 'Anti-alias', 'chk'); break;
      case 'grad': add('gPreset', 'Sfumatura', 'sel', { opts: PRESET_SF }); add('gTipo', 'Tipo', 'seg', { opts: TIPI_SF }); add('gFus', 'Metodo', 'sel', { opts: BLENDS }); add('gOp', 'Opacità', 'num', { min: 1, max: 100, u: '%' }); add('gInv', 'Inverti', 'chk'); break;
      case 'bucket': add('bkFus', 'Metodo', 'sel', { opts: BLENDS }); add('bkOp', 'Opacità', 'num', { min: 1, max: 100, u: '%' }); add('tol', 'Tolleranza', 'num', { min: 0, max: 255 }); add('contig', 'Contiguo', 'chk'); add('antiAlias', 'Anti-alias', 'chk'); add('campTutti', 'Tutti i livelli', 'chk'); break;
      case 'blurT': case 'sharpT': case 'smudge': dim(); dur(); fz('Intensità'); break;
      case 'dodge': case 'burn': dim(); dur(); add('intervallo', 'Intervallo', 'sel', { opts: [['sha', 'Ombre'], ['mid', 'Mezzitoni'], ['hig', 'Luci']] }); fz('Esposizione'); break;
      case 'sponge': dim(); dur(); add('spugna', 'Modo', 'seg', { opts: [['des', 'Desatura'], ['sat', 'Satura']] }); fz('Flusso'); break;
      case 'mrect': case 'mell': case 'lasso': modi(); add('sfuma', 'Sfuma', 'num', { min: 0, max: 250, u: ' px' }); azSel(); break;
      case 'lassoP': modi(); add('sfuma', 'Sfuma', 'num', { min: 0, max: 250, u: ' px' }); if (this.poly) { btn('Chiudi selezione', () => this.chiudiPoly()); btn('Annulla punti', () => { this.poly = null; this.ridisegnaOv(); this.setState({ hv: s.hv + 1 }); }); } azSel(); break;
      case 'wand': modi(); add('tol', 'Tolleranza', 'num', { min: 0, max: 255 }); add('contig', 'Contiguo', 'chk'); add('antiAlias', 'Anti-alias', 'chk'); add('campTutti', 'Tutti i livelli', 'chk'); azSel(); break;
      case 'crop': add('cropRatio', 'Proporzioni', 'sel', { opts: [['lib', 'Libere'], ['orig', 'Come la foto'], ['1:1', '1 : 1'], ['4:3', '4 : 3'], ['3:4', '3 : 4'], ['16:9', '16 : 9'], ['9:16', '9 : 16'], ['4:5', '4 : 5']] }); if (this.cropR) { btn('Applica', () => this.applicaTaglio(), true); btn('Annulla', () => { this.cropR = null; this.ridisegnaOv(); this.setState({ hv: s.hv + 1 }); }); } btn('Rifila bordi vuoti', () => this.ritaglia()); break;
      case 'eyedrop': add('contaPP', 'Imposta', 'seg', { opts: [[true, 'Primo piano'], [false, 'Sfondo']] }); add('campTutti', 'Tutti i livelli', 'chk'); break;
      case 'pen': btn('Crea selezione', () => this.tracSel()); btn('Crea forma', () => this.tracForma()); btn('Traccia col pennello', () => this.tracTraccia()); btn('Elimina tracciato', () => this.tracElimina()); break;
      case 'hand': btn('Adatta allo schermo', () => this.setState({ zoom: 100 })); btn('Pixel effettivi', () => this.pixelReali()); break;
      case 'zoom': btn('−', () => this.zoomDi(-1)); out.push(this.vistaCampo({ n: 'Zoom', t: 'btn', go: () => {} }, null, () => {})); out[out.length - 1].n = s.zoom + '%'; btn('+', () => this.zoomDi(1)); btn('Adatta', () => this.setState({ zoom: 100 })); btn('Pixel effettivi', () => this.pixelReali()); add('zoomOut', 'Riduci', 'chk'); break;
      case 'shape': {
        const l = this.L && this.L.tipo === 'forma' ? this.L : null;
        const fset = (k, lk) => (v) => { this.setState({ [k]: v }); if (l) this.modLivello((q) => { q[lk] = v; }); };
        out.push(this.vistaCampo({ n: 'Forma', t: 'sel', opts: [['rett', 'Rettangolo'], ['arrot', 'Rettangolo arrotondato'], ['ellisse', 'Ellisse'], ['poli', 'Poligono'], ['stella', 'Stella'], ['freccia', 'Freccia'], ['cuore', 'Cuore'], ['linea', 'Linea']] }, l ? l.forma : s.forma, fset('forma', 'forma')));
        out.push(this.vistaCampo({ n: 'Riempimento', t: 'col' }, l ? l.fcol : s.fFill, fset('fFill', 'fcol')));
        out.push(this.vistaCampo({ n: 'Senza riempimento', t: 'chk' }, l ? l.noFill : s.fNoFill, fset('fNoFill', 'noFill')));
        out.push(this.vistaCampo({ n: 'Traccia', t: 'col' }, l ? l.str : s.fStr, fset('fStr', 'str')));
        out.push(this.vistaCampo({ n: 'Spessore', t: 'num', min: 0, max: 100, u: ' px' }, l ? l.sw : s.fSw, fset('fSw', 'sw')));
        const fo = l ? l.forma : s.forma;
        if (fo === 'arrot') out.push(this.vistaCampo({ n: 'Raggio', t: 'num', min: 0, max: 500, u: ' px' }, l ? l.rad : s.fRad, fset('fRad', 'rad')));
        if (fo === 'poli' || fo === 'stella') out.push(this.vistaCampo({ n: fo === 'stella' ? 'Punte' : 'Lati', t: 'num', min: 3, max: 40 }, l ? l.lati : s.fLati, fset('fLati', 'lati')));
        break;
      }
      default: break;
    }
    return out;
  }
  renderVals() {
    clearTimeout(this._cdu); this._cdu = setTimeout(() => this.componentDidUpdate(), 0);
    const s = this.state, set = (o) => () => this.setState(o), l = this.L;
    const tab = (on) => (on ? 'cs-tab on' : 'cs-tab');
    const seg = (on) => (on ? 'cs-btn on' : 'cs-btn');
    const cols = COLORI, grads = [['Cielo', 'linear-gradient(135deg,#e6f3fd,#9fd0f3)'], ['Studio', 'linear-gradient(180deg,#ffffff,#d9dee5)'], ['Sera', 'linear-gradient(135deg,#1b3a63,#0d1b2e)'], ['Pesca', 'linear-gradient(135deg,#fff1e4,#f6c9a4)']];
    const chk = 'background-color:#ffffff;background-image:linear-gradient(45deg,#cccccc 25%,transparent 25%,transparent 75%,#cccccc 75%),linear-gradient(45deg,#cccccc 25%,transparent 25%,transparent 75%,#cccccc 75%);background-size:8px 8px;background-position:0 0,4px 4px';
    const bds = [['none', 'Nessuno', chk], ['solid', 'Colore', 'background:' + cols[s.color][1]], ['grad', 'Sfumato', 'background:' + grads[s.grad][1]], ['blur', 'Sfocato', 'background:linear-gradient(135deg,#c9d6e3,#8aa2bb)']];
    const hints = {
      move: 'Trascina per spostare. Maniglie agli angoli: ridimensiona; ai lati: allarga o stringi; pallino: ruota (Maiusc = scatti di 15°). Frecce: sposta di 1 px.',
      mrect: 'Trascina per selezionare un rettangolo (Maiusc = quadrato). Maiusc all’inizio aggiunge, Alt sottrae.', mell: 'Trascina per selezionare un’ellisse (Maiusc = cerchio). Maiusc all’inizio aggiunge, Alt sottrae.',
      lasso: 'Disegna a mano libera il contorno da selezionare.', lassoP: 'Tocca per mettere i vertici; tocca il primo punto, doppio clic o Invio per chiudere.',
      wand: 'Tocca un colore: seleziono la zona di quel colore.', crop: 'Trascina per scegliere l’area da tenere; trascina dentro per spostarla; Invio o doppio clic per applicare.',
      eyedrop: 'Tocca la foto per prendere un colore (Alt = colore di sfondo).', fix: 'Un click ripristina tutta la foto. Per macchie o pezzi rovinati passa il dito sopra: li ricostruisco.',
      brush: 'Dipingi con il colore di primo piano. [ e ] cambiano la dimensione.', pencil: 'Disegna linee nette, senza bordi morbidi.',
      clone: 'Alt+clic (o «Imposta origine») sul punto da copiare, poi dipingi dove vuoi la copia.', histb: 'Dipingi per riportare la foto com’era all’inizio.', sbr: 'Ripristina: riporta le parti del prodotto tolte per errore. Cancella: togli lo sfondo rimasto. Con una selezione attiva lavora solo dentro la selezione.',
      eraser: 'Cancella i pixel del livello (diventano trasparenti).', bgera: 'Cancella solo i colori simili a quello sotto il centro del pennello: ideale per scontornare.', magic: 'Tocca un colore: lo cancello tutto in un colpo.',
      grad: 'Trascina per disegnare la sfumatura (Maiusc = 45°).', bucket: 'Tocca per riempire col colore di primo piano le zone di colore simile.',
      blurT: 'Dipingi per sfocare.', sharpT: 'Dipingi per rendere più nitido.', smudge: 'Trascina per spalmare i colori come con un dito.',
      dodge: 'Dipingi per schiarire.', burn: 'Dipingi per scurire.', sponge: 'Dipingi per togliere o aggiungere colore.',
      pen: 'Tocca per i punti, trascina per le curve, tocca il primo punto per chiudere. Poi: selezione, forma o traccia.',
      text: 'Tocca la foto per scrivere un nuovo testo; tocca un testo per modificarlo.', shape: 'Trascina sulla foto per disegnare la forma (Maiusc = proporzionata).',
      hand: 'Trascina per scorrere la foto ingrandita.', zoom: 'Tocca per ingrandire (Alt o «Riduci» per rimpicciolire).',
      auto: 'Un click: tolgo lo sfondo della foto con lo scontorno automatico del sito.',
    };
    const sc = s.zoom / 100, dw = Math.round(s.iw * s.fit * sc), dh = Math.round(s.ih * s.fit * sc);
    const nomeT = ICONE[s.tool][0];
    const isText = s.tool === 'text', txL = l && l.tipo === 'testo' ? l : null;
    const num = (fn) => (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (!isNaN(v)) fn(v); };
    const styDef = STILI.find((x) => x[0] === s.styK) || STILI[0];
    const stCur = l ? l.st[styDef[0]] : null;
    const cursori = { move: 'move', text: 'text', hand: 'grab', zoom: 'zoom-in', eyedrop: 'crosshair' };
    const dlg = this.dlgO;
    const MENUS = [['file', 'File'], ['modifica', 'Modifica'], ['immagine', 'Immagine'], ['livello', 'Livello'], ['selezione', 'Selezione'], ['filtro', 'Filtro'], ['vista', 'Visualizza']];
    let mx = 4; const posMenu = {}; for (const [id, n] of MENUS) { posMenu[id] = mx; mx += n.length * 6.4 + 14; }
    const fly = s.fly >= 0 ? GRUPPI[s.fly] : null;
    return {
      bootOn: s.boot, bootMsg: s.bootMsg, bootPct: s.bootPct + '%', bootBar: 'width: ' + s.bootPct + '%', logoUrl: this.blobUrl('96c766a8548095ec5bce402c20a46b1a'),
      bootStyle: 'position: absolute; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 45%, #4a4a4a, #262626); transition: opacity .45s ease; opacity: ' + (s.bootFade ? 0 : 1),
      scontOn: !!s.scont, scontStage: s.scont ? s.scont.stage : '', scontBar: 'width: ' + (s.scont ? s.scont.pct : 0) + '%; height: 100%; background: linear-gradient(180deg, #6fa0e8, #3875d7)', scontPct: s.scont ? s.scont.pct + '%' : '',
      titolo: s.titolo, sottotitolo: (s.codice ? s.codice + ' @ ' : '') + Math.round(s.fit * s.zoom) + '% (' + (l ? l.nome : '') + ', RGB/8)' + (this.sel ? ' · selezione attiva' : ''),
      undo: () => this.annulla(), redo: () => this.ripeti(),
      undoOp: this.hi > 0 ? '' : 'opacity: .4;', redoOp: this.hi < this.hist.length - 1 ? '' : 'opacity: .4;',
      optChiuso: !!s.optChiuso, panChiuso: !!s.panChiuso, grabOpt: this.maniglia('optChiuso'), grabPan: this.maniglia('panChiuso'),
      salva: () => this.salva(), msg: s.msg, salvaLabel: this.props.onSave ? (this.props.saveLabel || 'Salva') : 'Salva',
      showClose: !!this.props.onClose, chiudi: () => this.props.onClose && this.props.onClose(),
      vuoto: !s.iw && !s.boot, vuotoTit: this.props.product ? 'Nessuna foto per «' + this.props.product.name + '»' : 'Carica una foto da modificare',
      apriFoto: () => this.apri(), catalogo: () => this.catalogo(), haCatalogo: !!this.props.onPickFromCatalog,
      // menu
      menus: MENUS.map(([id, n]) => ({ n, cls: s.menu === id ? 'cs-mb on' : 'cs-mb', pick: () => this.setState({ menu: s.menu === id ? '' : id, fly: -1 }) })),
      menuOpen: !!s.menu, chiudiMenu: set({ menu: '' }),
      menuStyle: 'left: ' + Math.min(posMenu[s.menu] || 4, 390 - 262) + 'px',
      menuVoci: s.menu ? this.vociMenu(s.menu).map((v) => ({ isHead: !!v.head, isSep: !!v.sep, isItem: !v.head && !v.sep, n: v.n || '', k: v.k || '', st: v.off ? 'color: #8a8a8a' : '', go: v.off ? () => {} : v.go })) : [],
      // strumenti
      tools: GRUPPI.map((g, gi) => {
        const id = g.includes(s.tool) ? s.tool : s.scelti[gi] || g[0], ic = ICONE[id], on = g.includes(s.tool);
        return { label: ic[0], tip: ic[0] + (ic[1] ? ' (' + ic[1] + ')' : '') + (g.length > 1 ? ' — clicca di nuovo per gli altri strumenti del gruppo' : '') + '. ' + (hints[id] || ''), f: ic[2] + (g.length > 1 ? TRI : ''), s: ic[3], id, f0: ic[2], tri: g.length > 1 ? TRI : '', on,
          pick: () => { if (id === 'auto') { this.scontornaAuto(this.L && this.L.tipo === 'img' ? this.L : this.prod(), 'Rimuovi sfondo'); return; } if (on && g.length > 1) this.setState({ fly: s.fly === gi ? -1 : gi, menu: '' }); else this.scegliStrumento(id); },
          style: 'width: 30px; height: 28px; border-radius: 2px; display: flex; align-items: center; justify-content: center; padding: 0; ' + (on ? 'border: 1px solid; border-color: #9c9a8c #ffffff #ffffff #9c9a8c; background: radial-gradient(#ffffff, #e3e0d3); color: #000000; box-shadow: inset 1px 1px 2px rgba(0,0,0,.2)' : 'border: 1px solid transparent; background: transparent; color: #1e1e1e') };
      }),
      flyOpen: !!fly, chiudiFly: set({ fly: -1 }),
      flyStyle: 'left: 70px; top: ' + (80 + Math.floor(Math.max(0, s.fly) / 2) * 29) + 'px; width: 220px',
      flyVoci: fly ? fly.map((id) => ({ id, n: ICONE[id][0], k: ICONE[id][1], f: ICONE[id][2], s: ICONE[id][3], st: id === s.tool ? 'font-weight: bold' : '', go: () => this.scegliStrumento(id) })) : [],
      fg: s.fg, bg: s.bg, fgSw: 'background: ' + s.fg, bgSw: 'background: ' + s.bg,
      setFg: (e) => this.setState({ fg: e.target.value }), setBg: (e) => this.setState({ bg: e.target.value }),
      scambia: () => this.setState({ fg: s.bg, bg: s.fg }), predef: () => this.setState({ fg: '#000000', bg: '#ffffff' }),
      // tela
      wrapCls: s.bd === 'none' ? 'chk' : '',
      wrapStyle: 'position: relative; width: ' + dw + 'px; height: ' + dh + 'px; border: 1px solid #6f6f6f; box-shadow: 2px 2px 4px rgba(0,0,0,0.25)',
      canvasStyle: 'display: block; width: 100%; height: 100%; touch-action: none; image-rendering: ' + (s.fit * sc >= 2 ? 'pixelated' : 'auto') + '; cursor: ' + (cursori[s.tool] || 'crosshair'),
      toolName: nomeT + (l ? ' · ' + l.nome : ''),
      hint: hints[s.tool],
      // opzioni
      opz: this.opzioni(),
      isFix: s.tool === 'fix', ripristina: () => this.ripristina(), fixIcon: ICONE.fix[2],
      fixBtnLabel: s.lavoro ? 'Sto lavorando...' : 'Ripristina con un click', fixBtnOp: s.lavoro ? 'opacity: .6;' : '',
      size: s.size, setSize: (e) => this.setState({ size: +e.target.value }),
      fixOpts: FIX_OPTS.map(([k, label]) => ({ label, on: s.fx[k], toggle: () => this.setState({ fx: { ...s.fx, [k]: !s.fx[k] } }) })),
      isMove: s.tool === 'move' && !!l, isText,
      tr: l ? {
        x: Math.round(l.x - Math.abs(l.lw * l.sx) / 2), y: Math.round(l.y - Math.abs(l.lh * l.sy) / 2), l: Math.round(Math.abs(l.sx) * 1000) / 10, a: Math.round(Math.abs(l.sy) * 1000) / 10, r: Math.round(l.rot * 10) / 10,
        setX: num((v) => this.modLivello((q) => { q.x = v + Math.abs(q.lw * q.sx) / 2; })), setY: num((v) => this.modLivello((q) => { q.y = v + Math.abs(q.lh * q.sy) / 2; })),
        setL: num((v) => this.modLivello((q) => { q.sx = Math.sign(q.sx || 1) * Math.max(1, v) / 100; })), setA: num((v) => this.modLivello((q) => { q.sy = Math.sign(q.sy || 1) * Math.max(1, v) / 100; })),
        setR: num((v) => this.modLivello((q) => { q.rot = ((v % 360) + 360) % 360; })),
        flipH: () => this.modLivello((q) => { q.sx = -q.sx; }), flipV: () => this.modLivello((q) => { q.sy = -q.sy; }), rot90: () => this.modLivello((q) => { q.rot = (q.rot + 90) % 360; }),
        centra: () => this.modLivello((q) => { q.x = this.doc.w / 2; q.y = this.doc.h / 2; }), reset: () => this.modLivello((q) => { q.sx = 1; q.sy = 1; q.rot = 0; }),
      } : {},
      fonts: FONTS,
      tx: txL ? {
        size: txL.size, col: txL.col, lh: txL.inter, sp: txL.sp,
        setTesto: (e) => this.modLivello((q) => { q.testo = e.target.value || ' '; q.nome = (e.target.value || 'Testo').split('\n')[0].slice(0, 30); }, 'Modifica testo'),
        setFont: (e) => this.modLivello((q) => { q.font = e.target.value; }), setSize: num((v) => this.modLivello((q) => { q.size = Math.max(4, Math.min(1000, v)); })),
        setCol: (e) => { this.setState({ fg: e.target.value }); this.modLivello((q) => { q.col = e.target.value; }); },
        bCls: seg(txL.bold), iCls: seg(txL.it), uCls: seg(txL.und), cCls: seg(txL.caps),
        togB: () => this.modLivello((q) => { q.bold = !q.bold; }), togI: () => this.modLivello((q) => { q.it = !q.it; }), togU: () => this.modLivello((q) => { q.und = !q.und; }), togC: () => this.modLivello((q) => { q.caps = !q.caps; }),
        alL: seg(txL.al === 'l'), alC: seg(txL.al === 'c'), alR: seg(txL.al === 'r'),
        setL: () => this.modLivello((q) => { q.al = 'l'; }), setC: () => this.modLivello((q) => { q.al = 'c'; }), setR: () => this.modLivello((q) => { q.al = 'r'; }),
        setLh: num((v) => this.modLivello((q) => { q.inter = Math.max(0.5, Math.min(4, v)); })), setSp: num((v) => this.modLivello((q) => { q.sp = Math.max(-200, Math.min(1000, v)); })),
      } : { size: 0, col: s.fg, lh: 1.2, sp: 0, setTesto: () => {}, setFont: () => {}, setSize: () => {}, setCol: () => {}, bCls: 'cs-btn', iCls: 'cs-btn', uCls: 'cs-btn', cCls: 'cs-btn', togB: () => {}, togI: () => {}, togU: () => {}, togC: () => {}, alL: 'cs-btn', alC: 'cs-btn', alR: 'cs-btn', setL: () => {}, setC: () => {}, setR: () => {}, setLh: () => {}, setSp: () => {} },
      // pannello livelli
      blends: BLENDS.map(([v, n]) => ({ v, n })),
      ly: {
        op: l ? l.op : 100, fill: l ? (l.fill == null ? 100 : l.fill) : 100, lock: l ? l.lock : false,
        setBlend: (e) => this.modLivello((q) => { q.fus = e.target.value; }, 'Metodo di fusione'),
        setOp: num((v) => this.modLivello((q) => { q.op = Math.max(0, Math.min(100, Math.round(v))); }, 'Opacità livello')),
        setFill: num((v) => this.modLivello((q) => { q.fill = Math.max(0, Math.min(100, Math.round(v))); }, 'Riempimento')),
        togLock: () => this.modLivello((q) => { q.lock = !q.lock; }, 'Blocca livello'),
        stili: () => this.apriStili(), regola: () => this.setState({ menu: s.menu === 'immagine' ? '' : 'immagine' }),
        nuovo: () => this.livelloVuoto(false), nuovoTesto: () => this.nuovoTesto(null), nuovaImg: () => this.nuovaImmagine(), duplica: () => this.duplica(), elimina: () => this.elimina(),
        su: () => this.sposta(1), giu: () => this.sposta(-1),
      },
      layers: this.livelli.slice().reverse().map((q) => ({
        cls: q.id === s.sel ? 'cs-lay on' : 'cs-lay', nome: q.nome, vis: q.vis, lock: q.lock, visLabel: q.vis ? 'Nascondi ' + q.nome : 'Mostra ' + q.nome,
        hasFx: Object.values(q.st).some((x) => x.on), thumb: q._thumb ? 'background-image: url(' + q._thumb + ')' : '',
        info: q.fus !== 'source-over' || q.op < 100 ? (BLENDS.find((b) => b[0] === q.fus) || ['', ''])[1] + (q.op < 100 ? ' ' + q.op + '%' : '') : '',
        edit: s.ren === q.id, noEdit: s.ren !== q.id,
        pick: () => { if (s.sel !== q.id) this.setState({ sel: q.id }); },
        rename: () => this.setState({ ren: q.id, sel: q.id }),
        setNome: (e) => { q.nome = e.target.value || q.nome; this.setState({ ren: '' }); this.salvaStoria('Rinomina livello'); },
        keyNome: (e) => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') this.setState({ ren: '' }); },
        togVis: (e) => { if (e && e.stopPropagation) e.stopPropagation(); q.vis = !q.vis; this.salvaStoria(q.vis ? 'Mostra livello' : 'Nascondi livello'); this.disegna(); this.ridisegnaOv(); },
      })),
      // storia
      storia: this.hist.map((h, i) => ({ n: h.nome, cls: i === this.hi ? 'cs-lay on' : i > this.hi ? 'cs-lay fut' : 'cs-lay', pick: () => this.vaiStoria(i) })),
      // finestra stili
      dlgStili: s.dlgStili && !!l,
      sty: {
        titolo: styDef[1],
        list: STILI.map(([k, n]) => ({ n, on: l ? l.st[k].on : false, cls: s.styK === k ? 'cs-sty on' : 'cs-sty', togLabel: 'Attiva ' + n,
          pick: () => this.setState({ styK: k }),
          tog: (e) => { if (e && e.stopPropagation) e.stopPropagation(); if (l) { l.st[k].on = !l.st[k].on; this.setState({ styK: k }); this.disegna(); this.setState({ hv: this.state.hv + 1 }); } } })),
        campi: stCur ? styDef[3].map(([k, n, tipo, a, b, u]) => ({
          n, v: stCur[k], u: u || '', min: a, max: b, isCol: tipo === 'col', isNum: tipo === 'num', isSel: tipo === 'sel',
          opts: tipo === 'sel' ? a.map(([v, nn]) => ({ n: nn, cls: stCur[k] === v ? 'cs-btn on' : 'cs-btn', pick: () => { stCur[k] = v; stCur.on = true; this.disegna(); this.setState({ hv: this.state.hv + 1 }); } })) : [],
          set: (e) => { stCur[k] = tipo === 'num' ? +e.target.value : e.target.value; stCur.on = true; this.disegna(); this.setState({ hv: this.state.hv + 1 }); },
        })) : [],
        ok: () => this.chiudiStili(true), annulla: () => this.chiudiStili(false),
      },
      // finestra generica (filtri, regolazioni, comandi)
      dlg: !!(s.dlg && dlg),
      dlgTit: dlg ? dlg.titolo : '',
      dlgCampi: dlg ? this.campiDi(dlg).map((c) => this.vistaCampo(c, dlg.p[c.k], (v) => { if (dlg.p._r && dlg.p.prop) { if (c.k === 'w') dlg.p.h = Math.max(1, Math.round(v / dlg.p._r)); if (c.k === 'h') dlg.p.w = Math.max(1, Math.round(v * dlg.p._r)); } this.setCampo(c.k, v); })) : [],
      dlgAnte: !!(dlg && !dlg.semplice), anteOn: !!(dlg && dlg.ante), togAnte: () => { if (!dlg) return; dlg.ante = !dlg.ante; this.setState({ hv: s.hv + 1 }); if (dlg.cambia) dlg.cambia(dlg.p); },
      curvaReset: () => { if (!dlg) return; dlg.p.pts[dlg.p.can] = [[0, 0], [255, 255]]; const c = this.$id('psCurva'); if (c) this.dopoCurva(c); this.setState({ hv: s.hv + 1 }); },
      dlgOk: () => this.chiudiDialogo(true), dlgNo: () => this.chiudiDialogo(false),
      // schede
      tabLivelli: set({ tab: 'livelli' }), tabStoria: set({ tab: 'storia' }), tabSfondo: set({ tab: 'sfondo' }), tabEffetti: set({ tab: 'effetti' }), tabFile: set({ tab: 'file' }),
      tLivelli: tab(s.tab === 'livelli'), tStoria: tab(s.tab === 'storia'), tSfondo: tab(s.tab === 'sfondo'), tEffetti: tab(s.tab === 'effetti'), tFile: tab(s.tab === 'file'),
      showLivelli: s.tab === 'livelli', showStoria: s.tab === 'storia', showSfondo: s.tab === 'sfondo', showEffetti: s.tab === 'effetti', showFile: s.tab === 'file',
      backdrops: bds.map(([id, label, swatch]) => ({ label, pick: set({ bd: id }), cls: s.bd === id ? 'cs-sel' : '', swatch: 'width: 100%; height: 34px; border: 1px solid #4b4b4b; box-sizing: border-box; ' + swatch })),
      showColors: s.bd === 'solid' || s.bd === 'grad',
      colors: (s.bd === 'grad' ? grads : cols).map(([name, v], i) => { const on = s.bd === 'grad' ? s.grad === i : s.color === i; return { name, pick: set(s.bd === 'grad' ? { grad: i } : { color: i }), style: 'width: 34px; height: 34px; padding: 0; border-radius: 0; background: ' + v + '; border: 1px solid #000000; ' + (on ? 'box-shadow: inset 0 0 0 1px #ffffff, 0 0 0 1px #000000' : '') }; }),
      showBlur: s.bd === 'blur', blur: s.blur, setBlur: (e) => this.setState({ blur: +e.target.value }),
      effects: [
        { label: 'Ombra sotto il prodotto', sub: 'Lo appoggia come in uno studio foto', on: s.shadow, toggle: set({ shadow: !s.shadow }) },
        { label: 'Contorno bianco', sub: 'Effetto adesivo intorno al prodotto', on: s.sticker, toggle: set({ sticker: !s.sticker }) },
      ],
      stickerOn: s.sticker, stroke: s.stroke, setStroke: (e) => this.setState({ stroke: +e.target.value }),
      fileBtns: [
        { go: () => this.scontornaAuto(this.L && this.L.tipo === 'img' ? this.L : this.prod(), 'Rimuovi sfondo'), label: 'Rimuovi sfondo (automatico)', d: 'M2 2h12v12H2zM4 12l3-4 2 2.5L11 8l2 4z' },
        { go: () => this.apri(), label: 'Apri foto...', d: 'M1 3h5l1.5 1.5H14V6H4.2L1.8 13H1zM4.8 7H15.5l-2.6 7H2.2z' },
        { go: () => this.catalogo(), label: 'Dal catalogo...', d: 'M1.5 1.5h5.5v5.5H1.5zM9 1.5h5.5v5.5H9zM1.5 9h5.5v5.5H1.5zM9 9h5.5v5.5H9z' },
        { go: () => this.salvaPng(), label: 'Salva come PNG', d: 'M1.5 1.5h11l2 2v11h-13zM4 2.5v4h7v-4zM9 3.2v2.6h1.3V3.2zM3.5 9v4.5h9V9z' },
        { go: () => this.dlgJpg(), label: 'Salva come JPEG...', d: 'M1.5 1.5h11l2 2v11h-13zM4 2.5v4h7v-4zM9 3.2v2.6h1.3V3.2zM3.5 9v4.5h9V9z' },
        { go: () => this.dlgWebp(), label: 'Salva come WebP...', d: 'M1.5 1.5h11l2 2v11h-13zM4 2.5v4h7v-4zM9 3.2v2.6h1.3V3.2zM3.5 9v4.5h9V9z' },
        { go: () => this.salvaPdf(), label: 'Esporta in PDF', d: 'M3 1h7l3 3v11H3zM9.5 1.8V4.5h2.7M5 8h6v1H5zm0 2.5h6v1H5zm0 2.5h4v1H5z' },
        { go: () => this.salvaProgetto(), label: 'Salva progetto modificabile...', d: 'M1.5 1.5h11l2 2v11h-13zM4 2.5v4h7v-4zM9 3.2v2.6h1.3V3.2zM3.5 9v4.5h9V9z' },
        { go: () => this.nuovaImmagine(), label: 'Inserisci immagine...', d: 'M0 1h16v14H0zm1.5 1.5v8.2l3.5-3.5 3 3 2.5-2.5 4 4V2.5zM11 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z' },
        { go: () => this.piuFoto(), label: 'Più foto insieme...', d: 'M4 1h11v9H4zM5 2v5.5l2.5-2.5 2 2 1.5-1.5 3 3V2zM1 4h2v8h10v2H1z' },
      ],
    };
  }
}
