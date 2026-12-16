import { getSupabase } from '../services/supabase';

/**
 * Prepara una foto per l'avatar (logo, insegna o foto profilo):
 * la ritaglia quadrata al centro e la riduce a `size` px.
 * Restituisce un'immagine incorporata (data URL) leggera.
 */
export async function fileToAvatar(file: File, size = 256): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Scegli un file immagine (JPG, PNG, WebP).');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error('Non riesco ad aprire questa immagine.'));
      i.src = url;
    });
    const lato = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - lato) / 2, sy = (img.naturalHeight - lato) / 2;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, size, size);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, lato, lato, 0, 0, size, size);
    const webp = c.toDataURL('image/webp', 0.86);
    return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Prepara l'immagine di copertina del profilo (es. foto dell'insegna):
 * la ritaglia al centro in formato 3:1 e la riduce a `larghezza` px.
 */
export async function fileToCover(file: File, larghezza = 1200): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Scegli un file immagine (JPG, PNG, WebP).');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error('Non riesco ad aprire questa immagine.'));
      i.src = url;
    });
    const W = Math.min(larghezza, img.naturalWidth), H = Math.round(W / 3);
    let sw = img.naturalWidth, sh = sw / 3;
    if (sh > img.naturalHeight) { sh = img.naturalHeight; sw = sh * 3; }
    const sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    const webp = c.toDataURL('image/webp', 0.82);
    return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Solo per l'admin: prova a mettere l'immagine sullo Storage, altrimenti la lascia incorporata. */
export async function salvaAvatarAdmin(dataUrl: string, cartella: string, chiave: string): Promise<string> {
  const sb = getSupabase();
  if (!sb) return dataUrl;
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${cartella}/${(chiave || 'x').replace(/[^a-zA-Z0-9_-]/g, '_')}-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('aurora-images').upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) throw error;
    const { data } = sb.storage.from('aurora-images').getPublicUrl(path);
    return data?.publicUrl || dataUrl;
  } catch {
    return dataUrl;
  }
}
