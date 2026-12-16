import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, AlertTriangle, Loader2 } from './icone';
import './ps-editor.css';
import {
  createCanvas,
  pixelCtx,
  loadImage,
  imageToCanvas,
  cropCanvas,
  canvasToBlob,
  downloadBlob,
  slugify,
} from '../../utils/bgRemoval/canvasHelpers';
import {
  performAIBackgroundRemoval,
  getContentBounds,
  magicWandSelectAndModify,
  type CutoutProgress,
} from '../../utils/bgRemoval/aiBackgroundRemoval';
import {
  composeScene,
  hasTransparentBackdrop,
  DEFAULT_SCENE,
  GRADIENTS_EDITOR,
  gradientCss,
  type SceneOptions,
  type SceneCache,
} from '../../utils/bgRemoval/composeScene';
import { canvasToStoredImage } from '../../utils/bgRemoval/saveImage';

export interface LoadRequest {
  url: string;
  name: string;
  /** cambia a ogni nuova richiesta di caricamento */
  nonce: number;
}

export interface StudioProduct {
  id: string;
  name: string;
  code?: string;
}

interface SingleEditorProps {
  request: LoadRequest | null;
  product: StudioProduct | null;
  /** testo del pulsante di salvataggio; se assente il pulsante non compare */
  saveLabel?: string;
  onSave?: (imageUrl: string) => Promise<void> | void;
  onPickFromCatalog?: () => void;
  onUnsavedChange: (unsaved: boolean) => void;
  notify: (type: 'ok' | 'err', text: string) => void;
  /** selettore Foto Singola / Batch (non usato nel nuovo editor: c'è "Più foto insieme" in File) */
  modeSwitcher?: React.ReactNode;
  /** passa alla modalità più foto insieme */
  onBatch?: () => void;
}

type FineTuneTool = 'none' | 'draw' | 'magic' | 'lasso';
type BrushMode = 'erase' | 'restore';
type Status = 'empty' | 'processing' | 'ready' | 'error';

interface HistoryEntry {
  data: ImageData;
  original: HTMLCanvasElement;
}

const HISTORY_LIMIT = 12;

export const SingleEditor: React.FC<SingleEditorProps> = ({
  request,
  product,
  saveLabel,
  onSave,
  onPickFromCatalog,
  onUnsavedChange,
  notify,
  onBatch,
}) => {
  // ---- canvas e dati di lavoro (non in state: cambiano a ogni pennellata) ----
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const originalRef = useRef<HTMLCanvasElement | null>(null);
  const cutoutRef = useRef<HTMLCanvasElement | null>(null);
  const versionRef = useRef(0);
  const cacheRef = useRef<SceneCache>({});

  const historyRef = useRef<HistoryEntry[]>([]);
  const historyIdxRef = useRef(-1);
  const [, setTick] = useState(0);
  const refreshUi = () => setTick((t) => t + 1);

  // ---- stato interfaccia ----
  const [status, setStatus] = useState<Status>('empty');
  const [progress, setProgress] = useState<CutoutProgress>({ stage: 'Inizializzazione...', percent: 10 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);
  const [sourceName, setSourceName] = useState('');
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // strumenti di rifinitura
  const [activeFineTune, setActiveFineTune] = useState<FineTuneTool>('draw');
  const [uiTool, setUiTool] = useState<PsTool>('brush');
  const [tab, setTab] = useState<'sfondo' | 'effetti' | 'file'>('sfondo');
  const [brushMode, setBrushMode] = useState<BrushMode>('erase');
  const [brushSize, setBrushSize] = useState(30);
  const [magicTolerance, setMagicTolerance] = useState(30);
  const [magicContiguous, setMagicContiguous] = useState(true);

  // sfondo ed effetti
  const [scene, setScene] = useState<SceneOptions>(DEFAULT_SCENE);

  // zoom e viewport
  const [zoom, setZoom] = useState(1);
  const [viewport, setViewport] = useState({ w: 900, h: 600 });

  // ---- riferimenti sempre aggiornati per i gestori eventi ----
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const loadIdRef = useRef(0);
  const lastSourceRef = useRef<{ url: string; name: string } | null>(null);
  const interactingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const lassoRef = useRef<{ x: number; y: number }[]>([]);
  const strokePatternRef = useRef<CanvasPattern | null>(null);
  const rafRef = useRef<number | null>(null);

  const updateScene = (patch: Partial<SceneOptions>) => setScene((s) => ({ ...s, ...patch }));

  // ---------------------------------------------------------------- rendering
  const renderScene = useCallback((lite = false) => {
    const target = canvasRef.current;
    const cutout = cutoutRef.current;
    const orig = originalRef.current;
    if (!target || !cutout || !orig) return;
    composeScene(target, cutout, orig, sceneRef.current, {
      lite,
      cache: cacheRef.current,
      cutoutVersion: versionRef.current,
    });
  }, []);

  // durante il disegno si ridisegna al massimo una volta per frame
  const scheduleLiteRender = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      renderScene(true);
    });
  }, [renderScene]);

  const cancelScheduledRender = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const clearOverlay = () => {
    const o = overlayRef.current;
    if (!o) return;
    o.getContext('2d')?.clearRect(0, 0, o.width, o.height);
  };

  // ridisegna quando cambiano sfondo/effetti o a ritaglio pronto
  useEffect(() => {
    if (status === 'ready') renderScene(false);
  }, [status, scene, renderScene]);

  // l'overlay (pennello/lazo) ha la stessa risoluzione della scena
  useEffect(() => {
    const o = overlayRef.current;
    if (o && size) {
      o.width = size.w;
      o.height = size.h;
    }
  }, [size, status]);

  // dimensioni dell'area di lavoro (per adattare l'immagine allo schermo)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const read = () => setViewport({ w: el.clientWidth, h: el.clientHeight });
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => cancelScheduledRender(), []);

  // cambiando strumento si toglie l'anello del pennello / il tracciato del lazo
  useEffect(() => {
    clearOverlay();
  }, [activeFineTune]);

  // le foto caricate dal PC vivono come link temporanei: si liberano alla chiusura
  const objectUrlRef = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    []
  );

  // ----------------------------------------------------------------- cronologia
  const canUndo = historyIdxRef.current > 0;
  const canRedo = historyIdxRef.current < historyRef.current.length - 1;

  const pushHistory = () => {
    const c = cutoutRef.current;
    const o = originalRef.current;
    if (!c || !o) return;
    const data = pixelCtx(c).getImageData(0, 0, c.width, c.height);
    const list = historyRef.current.slice(0, historyIdxRef.current + 1);
    list.push({ data, original: o });
    while (list.length > HISTORY_LIMIT) list.shift();
    historyRef.current = list;
    historyIdxRef.current = list.length - 1;
    refreshUi();
  };

  const applyEntry = (entry: HistoryEntry) => {
    const c = cutoutRef.current;
    if (!c) return;
    c.width = entry.data.width;
    c.height = entry.data.height;
    pixelCtx(c).putImageData(entry.data, 0, 0);
    originalRef.current = entry.original;
    versionRef.current += 1;
    setSize({ w: c.width, h: c.height });
    renderScene(false);
    refreshUi();
  };

  const handleUndo = () => {
    if (historyIdxRef.current <= 0) return;
    historyIdxRef.current -= 1;
    applyEntry(historyRef.current[historyIdxRef.current]);
    onUnsavedChange(true);
  };

  const handleRedo = () => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    historyIdxRef.current += 1;
    applyEntry(historyRef.current[historyIdxRef.current]);
    onUnsavedChange(true);
  };

  // scorciatoie: Ctrl/Cmd+Z, Ctrl/Cmd+Y, Ctrl/Cmd+Maiusc+Z
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // --------------------------------------------------------- caricamento + AI
  const runCutout = useCallback(
    async (url: string, name: string) => {
      const myId = ++loadIdRef.current;
      lastSourceRef.current = { url, name };
      setStatus('processing');
      setErrorMsg(null);
      setUsedFallback(false);
      setProgress({ stage: 'Caricamento immagine...', percent: 6 });

      try {
        const img = await loadImage(url);
        if (myId !== loadIdRef.current) return;

        const orig = imageToCanvas(img);
        const result = await performAIBackgroundRemoval(orig, (p) => {
          if (myId === loadIdRef.current) setProgress(p);
        });
        if (myId !== loadIdRef.current) return;

        originalRef.current = orig;
        cutoutRef.current = result.canvas;
        versionRef.current += 1;
        cacheRef.current = {};
        historyRef.current = [];
        historyIdxRef.current = -1;
        pushHistory();

        setSourceName(name);
        setSize({ w: result.canvas.width, h: result.canvas.height });
        setUsedFallback(result.usedFallback);
        setZoom(1);
        setStatus('ready');
        onUnsavedChange(true);
      } catch (err) {
        if (myId !== loadIdRef.current) return;
        console.error('Rimozione sfondo non riuscita:', err);
        setErrorMsg(err instanceof Error ? err.message : 'Rimozione sfondo non riuscita.');
        setStatus(cutoutRef.current ? 'ready' : 'error');
        if (cutoutRef.current) notify('err', err instanceof Error ? err.message : 'Rimozione sfondo non riuscita.');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // nuova richiesta dal guscio (prodotto scelto dal catalogo o foto iniziale)
  useEffect(() => {
    if (request) runCutout(request.url, request.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.nonce]);

  const loadFile = (file: File | undefined | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('err', 'Il file selezionato non è un\'immagine.');
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    runCutout(url, file.name);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    loadFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    loadFile(e.dataTransfer.files?.[0]);
  };

  // ------------------------------------------------------------------ Auto-Crop
  const handleAutoCrop = () => {
    const cutout = cutoutRef.current;
    const orig = originalRef.current;
    if (!cutout || !orig) return;

    const pad = Math.max(12, Math.round(Math.max(cutout.width, cutout.height) * 0.02));
    const rect = getContentBounds(cutout, pad);
    if (!rect) {
      notify('err', 'Nessun soggetto trovato da ritagliare.');
      return;
    }
    if (rect.x === 0 && rect.y === 0 && rect.w === cutout.width && rect.h === cutout.height) {
      notify('ok', 'Il soggetto occupa già tutta l\'immagine.');
      return;
    }

    // si ritaglia IDENTICAMENTE ritaglio e originale, così il pennello "Ripristina" resta allineato
    const newCutout = cropCanvas(cutout, rect);
    const newOrig = cropCanvas(orig, rect);
    const ctx = pixelCtx(cutout);
    cutout.width = newCutout.width;
    cutout.height = newCutout.height;
    ctx.drawImage(newCutout, 0, 0);
    originalRef.current = newOrig;

    versionRef.current += 1;
    setSize({ w: cutout.width, h: cutout.height });
    pushHistory();
    renderScene(false);
    onUnsavedChange(true);
  };

  // ------------------------------------------------------------------ interazione
  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    return {
      x: (e.clientX - rect.left) * scale,
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
      scale,
    };
  };

  const strokeSegment = (x0: number, y0: number, x1: number, y1: number, scale: number) => {
    const cutout = cutoutRef.current;
    if (!cutout) return;
    const ctx = pixelCtx(cutout);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize * scale;
    if (brushMode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#000';
    } else if (strokePatternRef.current) {
      ctx.strokeStyle = strokePatternRef.current;
    }
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
    versionRef.current += 1;
  };

  const drawBrushRing = (x: number, y: number, scale: number) => {
    const o = overlayRef.current;
    if (!o) return;
    const ctx = o.getContext('2d')!;
    ctx.clearRect(0, 0, o.width, o.height);
    ctx.save();
    ctx.lineWidth = Math.max(1, scale * 1.5);
    ctx.strokeStyle = brushMode === 'erase' ? 'rgba(244,63,94,0.95)' : 'rgba(16,185,129,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, (brushSize * scale) / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  const drawLassoPath = (scale: number) => {
    const o = overlayRef.current;
    const pts = lassoRef.current;
    if (!o || pts.length < 2) return;
    const ctx = o.getContext('2d')!;
    ctx.clearRect(0, 0, o.width, o.height);
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(1, scale * 2);
    ctx.setLineDash([4 * scale, 4 * scale]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeFineTune === 'none' || !cutoutRef.current || !originalRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const c = getCoords(e);
    interactingRef.current = true;
    lastPosRef.current = { x: c.x, y: c.y };

    if (activeFineTune === 'draw') {
      strokePatternRef.current =
        brushMode === 'restore' ? pixelCtx(cutoutRef.current).createPattern(originalRef.current, 'no-repeat') : null;
      strokeSegment(c.x, c.y, c.x + 0.01, c.y + 0.01, c.scale);
      scheduleLiteRender();
    } else if (activeFineTune === 'magic') {
      magicWandSelectAndModify(
        cutoutRef.current,
        originalRef.current,
        Math.round(c.x),
        Math.round(c.y),
        magicTolerance,
        brushMode,
        magicContiguous
      );
      versionRef.current += 1;
      pushHistory();
      renderScene(false);
      onUnsavedChange(true);
      interactingRef.current = false;
    } else if (activeFineTune === 'lasso') {
      lassoRef.current = [{ x: c.x, y: c.y }];
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeFineTune === 'none' || !cutoutRef.current) return;
    const c = getCoords(e);

    if (!interactingRef.current) {
      if (activeFineTune === 'draw') drawBrushRing(c.x, c.y, c.scale);
      return;
    }

    if (activeFineTune === 'draw') {
      strokeSegment(lastPosRef.current.x, lastPosRef.current.y, c.x, c.y, c.scale);
      lastPosRef.current = { x: c.x, y: c.y };
      drawBrushRing(c.x, c.y, c.scale);
      scheduleLiteRender();
    } else if (activeFineTune === 'lasso') {
      lassoRef.current.push({ x: c.x, y: c.y });
      drawLassoPath(c.scale);
    }
  };

  const finishInteraction = () => {
    if (!interactingRef.current) return;
    interactingRef.current = false;
    const cutout = cutoutRef.current;
    const orig = originalRef.current;

    if (activeFineTune === 'draw') {
      cancelScheduledRender();
      strokePatternRef.current = null;
      pushHistory();
      renderScene(false);
      onUnsavedChange(true);
    } else if (activeFineTune === 'lasso') {
      const pts = lassoRef.current;
      lassoRef.current = [];
      clearOverlay();
      if (cutout && orig && pts.length > 2) {
        const ctx = pixelCtx(cutout);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        if (brushMode === 'erase') {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fill();
        } else {
          const pattern = ctx.createPattern(orig, 'no-repeat');
          if (pattern) {
            ctx.fillStyle = pattern;
            ctx.fill();
          }
        }
        ctx.restore();
        versionRef.current += 1;
        pushHistory();
        renderScene(false);
        onUnsavedChange(true);
      }
    }
  };

  const handlePointerLeave = () => {
    if (!interactingRef.current) clearOverlay();
  };

  // ------------------------------------------------------------ esporta / salva
  const composeFinal = (): HTMLCanvasElement | null => {
    const cutout = cutoutRef.current;
    const orig = originalRef.current;
    if (!cutout || !orig) return null;
    const out = createCanvas(cutout.width, cutout.height);
    composeScene(out, cutout, orig, sceneRef.current, { lite: false, cutoutVersion: versionRef.current });
    return out;
  };

  const baseName = () => slugify(product?.code || product?.name || sourceName || 'immagine');

  const handleDownload = async () => {
    const out = composeFinal();
    if (!out) return;
    try {
      const transparent = hasTransparentBackdrop(sceneRef.current);
      const blob = await canvasToBlob(out, 'image/png');
      downloadBlob(blob, `${baseName()}_${transparent ? 'senza-sfondo' : 'sfondo'}.png`);
      notify('ok', 'Immagine scaricata.');
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Download non riuscito.');
    }
  };

  const handleSave = async () => {
    if (!onSave) return;
    const out = composeFinal();
    if (!out) return;
    setSaving(true);
    try {
      const stored = await canvasToStoredImage(out, {
        transparent: hasTransparentBackdrop(sceneRef.current),
        key: product?.id || 'nuovo',
      });
      await onSave(stored.url);
      onUnsavedChange(false);
      notify(
        'ok',
        stored.storage === 'cloud'
          ? 'Immagine salvata sul prodotto.'
          : 'Immagine salvata sul prodotto (incorporata nella scheda).'
      );
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Salvataggio non riuscito.');
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------------------------------ layout (stile Photoshop)
  const fitScale = size
    ? Math.min(Math.max(viewport.w - 36, 120) / size.w, Math.max(viewport.h - 36, 120) / size.h, 2)
    : 1;
  const dispW = size ? Math.max(1, Math.round(size.w * fitScale * zoom)) : 0;
  const dispH = size ? Math.max(1, Math.round(size.h * fitScale * zoom)) : 0;
  const showGrid = hasTransparentBackdrop(scene);
  const ready = status === 'ready';

  const scegliStrumento = (t: PsTool) => {
    setUiTool(t);
    setActiveFineTune(t === 'brush' ? 'draw' : t === 'wand' ? 'magic' : t === 'lasso' ? 'lasso' : 'none');
  };
  const paint = uiTool === 'brush' || uiTool === 'wand' || uiTool === 'lasso';
  const erase = brushMode === 'erase';
  const hints: Record<PsTool, string> = {
    brush: erase ? 'Passa il dito sulle parti da togliere.' : 'Passa il dito sulle parti del prodotto da rimettere.',
    wand: erase ? 'Tocca un colore: tolgo tutta la zona di quel colore.' : 'Tocca un colore: recupero tutta la zona di quel colore.',
    lasso: erase ? 'Disegna un contorno: tolgo quello che c’è dentro.' : 'Disegna un contorno: recupero quello che c’è dentro.',
    crop: 'Taglio lo spazio vuoto intorno al prodotto.',
    zoom: 'Allarga con due dita oppure usa i pulsanti.',
  };
  const titolo = product?.name || sourceName || 'Modifica foto';
  const zoomLabel = `${Math.round(zoom * 100)}%`;
  const sotto = [product?.code, zoomLabel].filter(Boolean).join(' · ');

  const COLORI = [
    ['Bianco', '#ffffff'], ['Grigio chiaro', '#eceff3'], ['Azzurro', '#dceefb'],
    ['Crema', '#f6efe2'], ['Blu notte', '#10243d'], ['Nero', '#000000'],
  ] as const;
  const coloreAttuale = scene.color === 'transparent' ? '#ffffff' : scene.color;
  const sfumAttuale = GRADIENTS_EDITOR.find((g) => g.id === scene.gradientId) ?? GRADIENTS_EDITOR[0];
  const SFONDI: { id: SceneOptions['backdropType']; label: string; swatch: React.CSSProperties; cls?: string }[] = [
    { id: 'transparent', label: 'Nessuno', swatch: {}, cls: 'ps-chk ps-chk-s' },
    { id: 'color', label: 'Colore', swatch: { background: coloreAttuale } },
    { id: 'gradient', label: 'Sfumato', swatch: { background: gradientCss(sfumAttuale) } },
    { id: 'blur', label: 'Sfocato', swatch: { background: 'linear-gradient(135deg,#c9d6e3,#8aa2bb)' } },
  ];
  const scegliSfondo = (id: SceneOptions['backdropType']) => {
    if (id === 'color') updateScene({ backdropType: 'color', color: coloreAttuale });
    else if (id === 'gradient') updateScene({ backdropType: 'gradient', gradientId: sfumAttuale.id });
    else updateScene({ backdropType: id });
  };

  const Ic: React.FC<{ d: string; s?: number; w?: number }> = ({ d, s: sz = 20, w = 2 }) => (
    <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  );

  return (
    <div className="ps-ed">
      <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileInput} />

      {/* barra in alto */}
      <div className="ps-top">
        <div className="ps-tit">
          <p className="ps-t1">{titolo}</p>
          <p className="ps-t2">{sotto}</p>
        </div>
        <button type="button" className="ps-ic ps-ib" aria-label="Annulla" title="Annulla (Ctrl+Z)" onClick={handleUndo} disabled={!canUndo}>
          <Ic d="M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3" />
        </button>
        <button type="button" className="ps-ic ps-ib" aria-label="Ripeti" title="Ripeti (Ctrl+Y)" onClick={handleRedo} disabled={!canRedo}>
          <Ic d="M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3" />
        </button>
        <button type="button" className="ps-bt ps-save" onClick={onSave && saveLabel ? handleSave : handleDownload} disabled={!ready || saving} title={onSave && saveLabel ? saveLabel : 'Scarica PNG'}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ic d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2zM17 21v-8H7v8M7 3v5h8" s={16} />}
          Salva
        </button>
      </div>

      <div className="ps-body">
      <div className="ps-mid">
        {/* strumenti */}
        <div className="ps-tools">
          {PS_TOOLS.map((t) => (
            <button key={t.id} type="button" aria-label={t.label} disabled={!ready && t.id !== 'zoom'}
              className={`ps-tool ps-ic${uiTool === t.id ? ' ps-on' : ''}`} onClick={() => scegliStrumento(t.id)}>
              <Ic d={t.d} s={22} w={1.8} />
              <span className="ps-tl">{t.short}</span>
              <span className="ps-tip">{t.label} — {hints[t.id]}</span>
            </button>
          ))}
        </div>

          {/* area di lavoro */}
          <main
            className={`ps-canvas${dragOver ? ' ps-drag' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <div ref={viewportRef} className="ps-vp">
              {status === 'processing' && (
                <div className="ps-msg">
                  <div className="ps-spin" />
                  <p className="ps-m1">{progress.stage}</p>
                  <p className="ps-m2">Tolgo lo sfondo dalla foto</p>
                  <div className="ps-prog"><i style={{ width: `${progress.percent}%` }} /></div>
                </div>
              )}

              {status === 'empty' && (
                <div className="ps-msg">
                  <p className="ps-m1">{product ? `Nessuna foto per «${product.name}»` : 'Carica una foto da scontornare'}</p>
                  <p className="ps-m2">Trascina qui un'immagine oppure scegli un file: lo sfondo viene tolto in pochi secondi.</p>
                  <div className="ps-row">
                    <button type="button" className="ps-bt ps-btn" onClick={() => fileInputRef.current?.click()}>
                      <Ic d="M12 21V9M7 14l5-5 5 5M5 3h14" s={18} />Carica foto
                    </button>
                    {onPickFromCatalog && (
                      <button type="button" className="ps-bt ps-btn" onClick={onPickFromCatalog}>
                        <Ic d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" s={18} />Dal catalogo
                      </button>
                    )}
                  </div>
                </div>
              )}

              {status === 'error' && (
                <div className="ps-msg">
                  <p className="ps-m1">Non sono riuscito a elaborare la foto</p>
                  <p className="ps-m2">{errorMsg}</p>
                  <div className="ps-row">
                    <button type="button" className="ps-bt ps-btn" onClick={() => fileInputRef.current?.click()}>
                      <Ic d="M12 21V9M7 14l5-5 5 5M5 3h14" s={18} />Carica un'altra foto
                    </button>
                    {lastSourceRef.current && (
                      <button type="button" className="ps-bt ps-btn" onClick={() => runCutout(lastSourceRef.current!.url, lastSourceRef.current!.name)}>
                        <RefreshCw className="w-4 h-4" />Riprova
                      </button>
                    )}
                  </div>
                </div>
              )}

              {ready && size && (
                <div className="ps-art-w">
                  <div className={`ps-art${showGrid ? ' ps-chk' : ''}`} style={{ width: dispW, height: dispH }}>
                    <canvas
                      ref={canvasRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={finishInteraction}
                      onPointerCancel={finishInteraction}
                      onPointerLeave={handlePointerLeave}
                      style={{ width: dispW, height: dispH, touchAction: activeFineTune !== 'none' ? 'none' : 'auto', display: 'block', cursor: activeFineTune !== 'none' ? 'crosshair' : 'default' }}
                    />
                    <canvas ref={overlayRef} className="ps-ov" style={{ width: dispW, height: dispH }} />
                  </div>
                </div>
              )}
            </div>
            {ready && <div className="ps-name">{PS_TOOLS.find((t) => t.id === uiTool)!.label}{paint ? (erase ? ' · Cancella' : ' · Recupera') : ''}</div>}
            {usedFallback && ready && (
              <div className="ps-warn">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  Lo scontorno avanzato non è stato raggiunto: ho usato il metodo semplice, adatto solo a sfondi uniformi.{' '}
                  <button type="button" onClick={() => lastSourceRef.current && runCutout(lastSourceRef.current.url, lastSourceRef.current.name)}>Riprova</button>
                </span>
              </div>
            )}
          </main>
      </div>

          <div className="ps-panel">
            {/* opzioni dello strumento */}
            <div className="ps-opts">
              {paint && (
                <div className="ps-orow">
                  <div className="ps-seg">
                    <button type="button" className={`ps-bt${erase ? ' ps-on' : ''}`} onClick={() => setBrushMode('erase')}>Cancella</button>
                    <button type="button" className={`ps-bt${!erase ? ' ps-on' : ''}`} onClick={() => setBrushMode('restore')}>Recupera</button>
                  </div>
                  {uiTool !== 'lasso' && (
                    <div className="ps-sl">
                      <div className="ps-sll"><span>{uiTool === 'wand' ? 'Tolleranza' : 'Grandezza'}</span><b>{uiTool === 'wand' ? magicTolerance : brushSize}</b></div>
                      {uiTool === 'wand' ? (
                        <input type="range" min="1" max="80" value={magicTolerance} onChange={(e) => setMagicTolerance(Number(e.target.value))} aria-label="Tolleranza" />
                      ) : (
                        <input type="range" min="4" max="120" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} aria-label="Grandezza" />
                      )}
                    </div>
                  )}
                </div>
              )}
              {uiTool === 'wand' && (
                <button type="button" className="ps-ic ps-chkb" onClick={() => setMagicContiguous(!magicContiguous)}>
                  <span className={magicContiguous ? 'ps-box ps-boxon' : 'ps-box'} />Solo la zona vicina al tocco
                </button>
              )}
              {uiTool === 'crop' && (
                <button type="button" className="ps-bt ps-wide" onClick={handleAutoCrop} disabled={!ready}>Ritaglia i bordi vuoti</button>
              )}
              {uiTool === 'zoom' && (
                <div className="ps-zoom">
                  <button type="button" className="ps-bt ps-sq" aria-label="Riduci zoom" onClick={() => setZoom((z) => Math.max(0.25, Math.round((z - 0.25) * 100) / 100))}>−</button>
                  <span>{zoomLabel}</span>
                  <button type="button" className="ps-bt ps-sq" aria-label="Aumenta zoom" onClick={() => setZoom((z) => Math.min(4, Math.round((z + 0.25) * 100) / 100))}>+</button>
                  <button type="button" className="ps-bt ps-fit" onClick={() => setZoom(1)}>Adatta</button>
                </div>
              )}
              <p className="ps-hint">{hints[uiTool]}</p>
            </div>

            {/* schede */}
            <div className="ps-tabs">
              <div className="ps-tabh">
                {(['sfondo', 'effetti', 'file'] as const).map((t) => (
                  <button key={t} type="button" className={`ps-ic${tab === t ? ' ps-on' : ''}`} onClick={() => setTab(t)}>
                    {t === 'sfondo' ? 'Sfondo' : t === 'effetti' ? 'Effetti' : 'File'}
                  </button>
                ))}
              </div>
              <div className="ps-tabb">
                {tab === 'sfondo' && (
                  <div className="ps-col">
                    <div className="ps-bds">
                      {SFONDI.map((b) => (
                        <button key={b.id} type="button" className={`ps-bt ps-bd${scene.backdropType === b.id ? ' ps-on' : ''}`} onClick={() => scegliSfondo(b.id)}>
                          <span className={`ps-sw ${b.cls || ''}`} style={b.swatch} />
                          <span>{b.label}</span>
                        </button>
                      ))}
                    </div>
                    {scene.backdropType === 'color' && (
                      <div className="ps-cols">
                        {COLORI.map(([n, v]) => (
                          <button key={v} type="button" aria-label={n} title={n} className={`ps-bt ps-col1${scene.color === v ? ' ps-on' : ''}`} style={{ background: v }} onClick={() => updateScene({ color: v })} />
                        ))}
                      </div>
                    )}
                    {scene.backdropType === 'gradient' && (
                      <div className="ps-cols">
                        {GRADIENTS_EDITOR.map((g) => (
                          <button key={g.id} type="button" aria-label={g.name} title={g.name} className={`ps-bt ps-col1${scene.gradientId === g.id ? ' ps-on' : ''}`} style={{ background: gradientCss(g) }} onClick={() => updateScene({ gradientId: g.id })} />
                        ))}
                      </div>
                    )}
                    {scene.backdropType === 'blur' && (
                      <div>
                        <div className="ps-sll"><span>Quanto sfocato</span><b>{scene.blurAmount}</b></div>
                        <input type="range" min="2" max="40" value={scene.blurAmount} onChange={(e) => updateScene({ blurAmount: Number(e.target.value) })} aria-label="Quanto sfocato" />
                      </div>
                    )}
                  </div>
                )}
                {tab === 'effetti' && (
                  <div className="ps-col ps-col-s">
                    {[
                      { label: 'Ombra sotto il prodotto', sub: 'Lo appoggia come in uno studio foto', on: scene.shadow, toggle: () => updateScene({ shadow: !scene.shadow }) },
                      { label: 'Contorno bianco', sub: 'Effetto adesivo intorno al prodotto', on: scene.stroke, toggle: () => updateScene({ stroke: !scene.stroke, strokeColor: '#ffffff' }) },
                    ].map((e) => (
                      <button key={e.label} type="button" className="ps-ic ps-eff" onClick={e.toggle} aria-pressed={e.on}>
                        <span className="ps-efx"><b>{e.label}</b><span>{e.sub}</span></span>
                        <span className={e.on ? 'ps-sw2 ps-swon' : 'ps-sw2'}><i /></span>
                      </button>
                    ))}
                    {scene.stroke && (
                      <div className="ps-pad">
                        <div className="ps-sll"><span>Spessore contorno</span><b>{scene.strokeWidth}</b></div>
                        <input type="range" min="2" max="30" value={scene.strokeWidth} onChange={(e) => updateScene({ strokeWidth: Number(e.target.value) })} aria-label="Spessore contorno" />
                      </div>
                    )}
                  </div>
                )}
                {tab === 'file' && (
                  <div className="ps-files">
                    <button type="button" className="ps-bt ps-file" onClick={() => fileInputRef.current?.click()}>
                      <Ic d="M12 21V9M7 14l5-5 5 5M5 3h14" s={22} w={1.8} /><span>Carica foto</span>
                    </button>
                    {onPickFromCatalog && (
                      <button type="button" className="ps-bt ps-file" onClick={onPickFromCatalog}>
                        <Ic d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" s={22} w={1.8} /><span>Dal catalogo</span>
                      </button>
                    )}
                    <button type="button" className="ps-bt ps-file" onClick={handleDownload} disabled={!ready}>
                      <Ic d="M12 3v12M7 10l5 5 5-5M5 21h14" s={22} w={1.8} /><span>Scarica PNG</span>
                    </button>
                    {onBatch && (
                      <button type="button" className="ps-bt ps-file" onClick={onBatch}>
                        <Ic d="M3 7h14v14H3zM7 3h14v14" s={22} w={1.8} /><span>Più foto insieme</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};

type PsTool = 'brush' | 'wand' | 'lasso' | 'crop' | 'zoom';
const PS_TOOLS: { id: PsTool; label: string; short: string; d: string }[] = [
  { id: 'brush', label: 'Pennello', short: 'Pennello', d: 'M4 20c3 0 5-2 5-4.5S7.5 12 6 13 4 17 4 20zM9 15L20 4M15 6l3 3' },
  { id: 'wand', label: 'Bacchetta', short: 'Bacchetta', d: 'M4 20L14 10M15 4v3M20 9h-3M18.5 5.5l-2 2M12 3l.5 2M21 12l-2 .5' },
  { id: 'lasso', label: 'Lazo', short: 'Lazo', d: 'M7 17c-3-1-4-3-4-5 0-4 4-7 9-7s9 3 9 7-4 6-9 6c-1.5 0-3-.2-4-.6M7 17c0 2-1 3-2 4M7 17c1 0 2 1 2 2' },
  { id: 'crop', label: 'Ritaglio', short: 'Ritaglia', d: 'M6 2v14a2 2 0 002 2h14M18 22V8a2 2 0 00-2-2H2' },
  { id: 'zoom', label: 'Zoom', short: 'Zoom', d: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.5-4.5M8 10.5h5M10.5 8v5' },
];
