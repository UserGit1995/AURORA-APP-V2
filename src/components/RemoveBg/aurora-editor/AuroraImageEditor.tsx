// @ts-nocheck
/* Aurora Image Editor: interfaccia (generata dallo stesso modello provato nell'artefatto). */
import React from 'react';
import { LogicaEditor } from './logica';
import './aurora-editor.css';

const cacheStili = new Map();
/** trasforma "a: b; c: d" nello stile di React */
function css(testo) {
  testo = String(testo || '');
  const c = cacheStili.get(testo);
  if (c) return c;
  const o = {};
  let pezzo = '', livello = 0;
  const metti = (p) => {
    const i = p.indexOf(':');
    if (i < 0) return;
    const k = p.slice(0, i).trim(), val = p.slice(i + 1).trim();
    if (!k || !val) return;
    o[k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, x) => x.toUpperCase())] = val;
  };
  for (const ch of testo) {
    if (ch === '(') livello++;
    if (ch === ')') livello--;
    if (ch === ';' && livello === 0) { metti(pezzo); pezzo = ''; } else pezzo += ch;
  }
  metti(pezzo);
  if (cacheStili.size > 4000) cacheStili.clear();
  cacheStili.set(testo, o);
  return o;
}

export interface AuroraImageEditorProps {
  request: { url: string; name: string; nonce: number } | null;
  product: { id: string; name: string; code?: string } | null;
  saveLabel?: string;
  onSave?: (imageUrl: string) => Promise<void> | void;
  onPickFromCatalog?: () => void;
  onUnsavedChange?: (unsaved: boolean) => void;
  notify?: (type: 'ok' | 'err', text: string) => void;
  onBatch?: () => void;
  onClose?: () => void;
}

class EditorInterno extends LogicaEditor {
  render() {
    const v = this.renderVals();
    return (
<div style={css("width: 100%; height: 100%; min-height: 560px; overflow: hidden; background: #bebebe; color: #000000; display: flex; flex-direction: column; position: relative")} className="cs">
<div style={css("height: 50px; flex: none; display: flex; align-items: center; gap: 2px; padding: 0 6px; background: linear-gradient(180deg, #e9e9e9, #cdcdcd); border-bottom: 1px solid #9c9c9c")}>
{v.showClose ? (<>
<button className="cs-ic" aria-label="Chiudi" onClick={v.chiudi} style={css("width: 36px; height: 36px; display: flex; align-items: center; justify-content: center")}>
<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.1L8 6.6l4.5-4.5 1.4 1.4L9.4 8l4.5 4.5-1.4 1.4L8 9.4l-4.5 4.5-1.4-1.4L6.6 8 2.1 3.5z" fill="#1e1e1e" /></svg>
</button>
</>) : null}
<div style={css("flex: 1; min-width: 0; padding-left: 2px")}>
<p style={css("margin: 0; font-size: 12px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{v.titolo}</p>
<p style={css("margin: 0; font-size: 11px; color: #333333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{v.sottotitolo}</p>
</div>
<button className="cs-ic" aria-label="Annulla" title="Annulla (Ctrl+Z)" onClick={v.undo} style={css(`${v.undoOp ?? ''} width: 36px; height: 36px; display: flex; align-items: center; justify-content: center`)}>
<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 2.5v3.2c5.2.1 8.6 3 9 8.8-1.6-2.9-4.3-4.3-9-4.3v3.3L1.5 8z" fill="#1e1e1e" /></svg>
</button>
<button className="cs-ic" aria-label="Ripeti" title="Ripeti (Ctrl+Y)" onClick={v.redo} style={css(`${v.redoOp ?? ''} width: 36px; height: 36px; display: flex; align-items: center; justify-content: center`)}>
<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 2.5v3.2C5.8 5.8 2.4 8.7 2 14.5c1.6-2.9 4.3-4.3 9-4.3v3.3L16.5 8z" fill="#1e1e1e" /></svg>
</button>
<button className="cs-btn" onClick={v.salva} style={css("height: 28px; padding: 0 9px; display: flex; align-items: center; gap: 5px")}><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 1.5h11l2 2v11h-13z" fill="#3a3a3a" /><path d="M4 2.5h7v4H4z" fill="#ffffff" /><path d="M9 3.2h1.3v2.6H9z" fill="#3a3a3a" /><path d="M3.5 9h9v4.5h-9z" fill="#e8e8e8" /></svg>{v.salvaLabel}</button>
</div>
<div style={css("height: 24px; flex: none; display: flex; align-items: center; padding: 0 2px; background: linear-gradient(180deg, #f3f3f3, #dedede); border-bottom: 1px solid #9c9c9c; overflow-x: auto; overflow-y: hidden")} role="menubar">
{(v.menus || []).map((m, $i0) => (<React.Fragment key={$i0}><button className={m.cls} onClick={m.pick} role="menuitem">{m.n}</button></React.Fragment>))}
</div>
<div style={css("flex: 1; min-height: 0; display: flex")}>
<div style={css("width: 68px; flex: none; background: #d6d6d6; border-right: 1px solid #9c9c9c; overflow-y: auto; overflow-x: hidden")}>
<div style={css("display: grid; grid-template-columns: 30px 30px; gap: 1px 2px; justify-content: center; padding: 4px 0 6px")}>
{(v.tools || []).map((t, $i0) => (<React.Fragment key={$i0}>
<button className="cs-tool" aria-label={t.label} onClick={t.pick} style={css(t.style)}>
<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d={t.f} fill="currentColor" /><path d={t.s} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
<span className="cs-tip">{t.tip}</span>
</button>
</React.Fragment>))}
</div>
<div style={css("position: relative; height: 52px; margin: 2px auto 6px; width: 54px")}>
<label className="cs-sw" style={css(`left: 22px; top: 18px; ${v.bgSw ?? ''}`)} title="Colore di sfondo"><input id="psBg" type="color" onChange={v.setBg} aria-label="Colore di sfondo" /></label>
<label className="cs-sw" style={css(`left: 8px; top: 4px; z-index: 2; ${v.fgSw ?? ''}`)} title="Colore di primo piano"><input id="psFg" type="color" onChange={v.setFg} aria-label="Colore di primo piano" /></label>
<button onClick={v.scambia} title="Scambia colori (X)" aria-label="Scambia colori" style={css("position: absolute; left: 36px; top: 0; width: 16px; height: 16px; border: 0; background: transparent; padding: 0")}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 5V3.5C2 2.7 2.7 2 3.5 2H8V0.5L10.5 3 8 5.5V4H4v1zM10 7v1.5c0 .8-.7 1.5-1.5 1.5H4v1.5L1.5 9 4 6.5V8h4V7z" fill="#1e1e1e" /></svg></button>
<button onClick={v.predef} title="Colori predefiniti (D)" aria-label="Colori predefiniti" style={css("position: absolute; left: 2px; top: 32px; width: 16px; height: 16px; border: 0; background: transparent; padding: 0")}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 4h7v7H4z" fill="#fff" stroke="#000" /><path d="M1 1h6v6H1z" fill="#000" /></svg></button>
</div>
</div>
<div style={css("flex: 1; min-width: 0; position: relative")}>
<div id="psArea" style={css("position: absolute; inset: 0; overflow: auto; display: flex")}>
<div style={css("margin: auto; padding: 18px")}>
<div className={v.wrapCls} style={css(v.wrapStyle)}>
<canvas id="psCanvas" style={css(v.canvasStyle)}></canvas>
<canvas id="psOverlay" style={css("position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none")}></canvas>
</div>
</div>
</div>
{v.vuoto ? (<>
<div style={css("position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 20px; text-align: center")}>
<div>
<p style={css("margin: 0 0 4px; font-size: 12px; font-weight: bold")}>{v.vuotoTit}</p>
<p style={css("margin: 0 0 10px; color: #333333")}>Apri una foto o sceglila dal catalogo: lo sfondo viene tolto da solo.</p>
<div className="cs-row" style={css("justify-content: center")}>
<button className="cs-btn" onClick={v.apriFoto} style={css("height: 26px; padding: 0 10px")}>Apri foto...</button>
{v.haCatalogo ? (<><button className="cs-btn" onClick={v.catalogo} style={css("height: 26px; padding: 0 10px")}>Dal catalogo...</button></>) : null}
</div>
</div>
</div>
</>) : null}
{v.scontOn ? (<>
<div style={css("position: absolute; inset: 0; background: rgba(190,190,190,.55); display: flex; align-items: center; justify-content: center; z-index: 5")}>
<div style={css("width: 230px; background: #ececec; border: 1px solid #6e6e6e; box-shadow: 3px 3px 6px rgba(0,0,0,.35)")}>
<div className="cs-wtit">Rimozione sfondo automatica</div>
<div style={css("padding: 10px")}>
<div style={css("font-size: 11px; margin-bottom: 6px")}>{v.scontStage}</div>
<div style={css("height: 12px; border: 1px solid #7a7a7a; background: #ffffff")}><div style={css(v.scontBar)}></div></div>
<div style={css("font-size: 11px; text-align: right; margin-top: 4px")}>{v.scontPct}</div>
</div>
</div>
</div>
</>) : null}
{v.msg ? (<>
<div style={css("position: absolute; left: 8px; right: 8px; bottom: 8px; padding: 5px 8px; background: #ffffe1; border: 1px solid #767676; font-size: 11px; box-shadow: 2px 2px 3px rgba(0,0,0,.3)")}>{v.msg}</div>
</>) : null}
<div style={css("position: absolute; top: 6px; left: 6px; height: 20px; padding: 0 8px; background: linear-gradient(180deg, #f2f2f2, #d8d8d8); border: 1px solid #8c8c8c; font-size: 11px; display: flex; align-items: center; color: #000000; max-width: calc(100% - 30px); white-space: nowrap; overflow: hidden")}>{v.toolName}</div>
</div>
</div>
<div className="cs-grab" role="button" aria-label={v.optChiuso ? "Mostra opzioni strumento" : "Nascondi opzioni strumento"} onPointerDown={v.grabOpt.down} onPointerUp={v.grabOpt.up}><span></span></div>
<div style={css("flex: none; height: 132px; box-sizing: border-box; overflow-y: auto; background: linear-gradient(180deg, #e7e7e7, #cdcdcd); padding: 7px 8px; display: flex; flex-direction: column; gap: 6px" + (v.optChiuso ? "; display: none" : ""))}>
{v.isMove ? (<>
<div style={css("display: flex; flex-direction: column; gap: 5px")}>
<div className="cs-row" style={css("flex-wrap: wrap")}>
<span>X:</span><input className="cs-in" type="number" style={css("width: 52px")} value={v.tr.x} onChange={v.tr.setX} aria-label="Posizione X" />
<span>Y:</span><input className="cs-in" type="number" style={css("width: 52px")} value={v.tr.y} onChange={v.tr.setY} aria-label="Posizione Y" />
<span>L:</span><input className="cs-in" type="number" style={css("width: 46px")} value={v.tr.l} onChange={v.tr.setL} aria-label="Larghezza in percentuale" />
<span>A:</span><input className="cs-in" type="number" style={css("width: 46px")} value={v.tr.a} onChange={v.tr.setA} aria-label="Altezza in percentuale" />
<span>%</span>
<span>∠</span><input className="cs-in" type="number" style={css("width: 44px")} value={v.tr.r} onChange={v.tr.setR} aria-label="Rotazione in gradi" />
</div>
<div className="cs-row" style={css("flex-wrap: wrap")}>
<button className="cs-btn" onClick={v.tr.flipH} style={css("height: 24px; padding: 0 7px")}>Rifletti orizz.</button>
<button className="cs-btn" onClick={v.tr.flipV} style={css("height: 24px; padding: 0 7px")}>Rifletti vert.</button>
<button className="cs-btn" onClick={v.tr.rot90} style={css("height: 24px; padding: 0 7px")}>Ruota 90°</button>
<button className="cs-btn" onClick={v.tr.centra} style={css("height: 24px; padding: 0 7px")}>Al centro</button>
<button className="cs-btn" onClick={v.tr.reset} style={css("height: 24px; padding: 0 7px")}>Ripristina</button>
</div>
</div>
</>) : null}
{v.isText ? (<>
<div style={css("display: flex; flex-direction: column; gap: 5px")}>
<textarea id="psTxt" className="cs-in" rows="2" style={css("width: 100%; height: 38px; resize: none; padding: 3px 4px")} placeholder="Scrivi qui il testo" onChange={v.tx.setTesto} aria-label="Testo"></textarea>
<div className="cs-row" style={css("flex-wrap: wrap")}>
<select id="psFont" className="cs-sel-in" style={css("width: 118px")} onChange={v.tx.setFont} aria-label="Carattere">
{(v.fonts || []).map((f, $i0) => (<React.Fragment key={$i0}><option value={f}>{f}</option></React.Fragment>))}
</select>
<input className="cs-in" type="number" style={css("width: 46px")} value={v.tx.size} onChange={v.tx.setSize} aria-label="Dimensione carattere" /><span>pt</span>
<label className="cs-colbox" style={css(`background: ${v.tx.col ?? ''}`)}><input type="color" value={v.tx.col} onChange={v.tx.setCol} aria-label="Colore testo" /></label>
<button className={v.tx.bCls} onClick={v.tx.togB} style={css("width: 24px; height: 22px; font-weight: bold")} aria-label="Grassetto">G</button>
<button className={v.tx.iCls} onClick={v.tx.togI} style={css("width: 24px; height: 22px; font-style: italic; font-family: Georgia, serif")} aria-label="Corsivo">C</button>
<button className={v.tx.uCls} onClick={v.tx.togU} style={css("width: 24px; height: 22px; text-decoration: underline")} aria-label="Sottolineato">S</button>
<button className={v.tx.cCls} onClick={v.tx.togC} style={css("width: 28px; height: 22px")} aria-label="Tutto maiuscolo">TT</button>
</div>
<div className="cs-row" style={css("flex-wrap: wrap")}>
<button className={v.tx.alL} onClick={v.tx.setL} style={css("width: 26px; height: 22px")} aria-label="Allinea a sinistra"><svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><path d="M0 0h14v2H0zM0 5h9v2H0zM0 10h12v2H0z" fill="#1e1e1e" /></svg></button>
<button className={v.tx.alC} onClick={v.tx.setC} style={css("width: 26px; height: 22px")} aria-label="Centra"><svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><path d="M0 0h14v2H0zM2.5 5h9v2h-9zM1 10h12v2H1z" fill="#1e1e1e" /></svg></button>
<button className={v.tx.alR} onClick={v.tx.setR} style={css("width: 26px; height: 22px")} aria-label="Allinea a destra"><svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><path d="M0 0h14v2H0zM5 5h9v2H5zM2 10h12v2H2z" fill="#1e1e1e" /></svg></button>
<span style={css("margin-left: 4px")}>Interlinea:</span><input className="cs-in" type="number" step="0.1" style={css("width: 44px")} value={v.tx.lh} onChange={v.tx.setLh} aria-label="Interlinea" />
<span>Spaziatura:</span><input className="cs-in" type="number" style={css("width: 44px")} value={v.tx.sp} onChange={v.tx.setSp} aria-label="Spaziatura lettere" />
</div>
</div>
</>) : null}
<div style={css("display: flex; flex-wrap: wrap; align-items: center; gap: 5px 10px")}>
{(v.opz || []).map((c, $i0) => (<React.Fragment key={$i0}>
{c.isNum ? (<>
<div style={css(c.box)}>
<div style={css("display: flex; align-items: center; justify-content: space-between; gap: 6px")}><span>{c.n}:</span><span style={css("display: flex; align-items: center; gap: 2px")}><input className="cs-in" style={css("width: 48px; text-align: right")} value={c.vis} onChange={c.setN} aria-label={c.n} /><span>{c.u}</span></span></div>
<input className="cs-range" type="range" min={c.min} max={c.max} value={c.v} onChange={c.set} aria-label={c.n} />
</div>
</>) : null}
{c.isSel ? (<>
<label style={css("display: flex; align-items: center; gap: 4px")}><span>{c.n}:</span><select className="cs-sel-in" data-ps-sel={c.selV} onChange={c.set} aria-label={c.n}>{(c.opts || []).map((q, $i1) => (<React.Fragment key={$i1}><option value={q.v}>{q.n}</option></React.Fragment>))}</select></label>
</>) : null}
{c.isSeg ? (<>
<div style={css("display: flex; align-items: center")}><span style={css("margin-right: 4px")}>{c.n}:</span>{(c.opts || []).map((q, $i1) => (<React.Fragment key={$i1}><button className={q.cls} onClick={q.pick} style={css("height: 22px; padding: 0 6px; margin-left: -1px; border-radius: 0")}>{q.n}</button></React.Fragment>))}</div>
</>) : null}
{c.isChk ? (<>
<button onClick={c.tog} style={css("height: 22px; border: 0; background: transparent; display: flex; align-items: center; gap: 5px; padding: 0")}><span className="cs-cb">{c.on ? (<><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.2l2.4 2.6L9 1.6" fill="none" stroke="#000" strokeWidth="1.8" /></svg></>) : null}</span>{c.n}</button>
</>) : null}
{c.isCol ? (<>
<label style={css("display: flex; align-items: center; gap: 4px")}><span>{c.n}:</span><label className="cs-colbox" style={css(`background: ${c.v ?? ''}`)}><input type="color" value={c.v} onChange={c.set} aria-label={c.n} /></label></label>
</>) : null}
{c.isBtn ? (<>
<button className={c.btnCls} onClick={c.go} style={css("height: 24px; padding: 0 8px")}>{c.n}</button>
</>) : null}
</React.Fragment>))}
</div>
{v.isFix ? (<>
<div style={css("display: flex; flex-direction: column; gap: 5px")}>
<div style={css("display: flex; align-items: center; gap: 10px")}>
<button className="cs-btn" onClick={v.ripristina} style={css(`${v.fixBtnOp ?? ''} height: 30px; padding: 0 10px; display: flex; align-items: center; gap: 6px; font-weight: bold; flex: none`)}>
<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d={v.fixIcon} fill="#1e1e1e" /></svg>{v.fixBtnLabel}
          </button>
<div style={css("flex: 1; min-width: 0")}>
<div style={css("display: flex; align-items: center; justify-content: space-between; gap: 6px")}><span>Ripara a mano:</span><span className="cs-num">{v.size} px</span></div>
<input className="cs-range" type="range" min="4" max="120" value={v.size} onChange={v.setSize} aria-label="Dimensione pennello ripara" />
</div>
</div>
<div style={css("display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 8px")}>
{(v.fixOpts || []).map((o, $i0) => (<React.Fragment key={$i0}>
<button onClick={o.toggle} style={css("height: 20px; border: 0; background: transparent; display: flex; align-items: center; gap: 5px; padding: 0; text-align: left; white-space: nowrap; overflow: hidden")}>
<span className="cs-cb">{o.on ? (<><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.2l2.4 2.6L9 1.6" fill="none" stroke="#000" strokeWidth="1.8" /></svg></>) : null}</span>{o.label}
            </button>
</React.Fragment>))}
</div>
</div>
</>) : null}
<p style={css("margin: 0; font-size: 11px; color: #333333; line-height: 1.35")}>{v.hint}</p>
</div>
<div className="cs-grab" role="button" aria-label={v.panChiuso ? "Mostra pannelli" : "Nascondi pannelli"} onPointerDown={v.grabPan.down} onPointerUp={v.grabPan.up}><span></span></div>
<div style={css("height: 236px; flex: none; background: #d6d6d6; display: flex; flex-direction: column" + (v.panChiuso ? "; display: none" : ""))}>
<div style={css("height: 30px; flex: none; display: flex; align-items: flex-end; gap: 2px; padding: 0 6px; border-bottom: 1px solid #8c8c8c; background: linear-gradient(180deg, #c9c9c9, #b4b4b4)")}>
<button className={v.tLivelli} onClick={v.tabLivelli} style={css("margin-bottom: -1px")}>Livelli</button>
<button className={v.tStoria} onClick={v.tabStoria} style={css("margin-bottom: -1px")}>Storia</button>
<button className={v.tSfondo} onClick={v.tabSfondo} style={css("margin-bottom: -1px")}>Sfondo</button>
<button className={v.tEffetti} onClick={v.tabEffetti} style={css("margin-bottom: -1px")}>Effetti</button>
<button className={v.tFile} onClick={v.tabFile} style={css("margin-bottom: -1px")}>File</button>
</div>
<div style={css("flex: 1; min-height: 0; display: flex; flex-direction: column")}>
{v.showLivelli ? (<>
<div style={css("flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 5px 6px 0")}>
<div className="cs-row" style={css("margin-bottom: 4px")}>
<select id="psBlend" className="cs-sel-in" style={css("width: 128px")} onChange={v.ly.setBlend} aria-label="Metodo di fusione">
{(v.blends || []).map((b, $i0) => (<React.Fragment key={$i0}><option value={b.v}>{b.n}</option></React.Fragment>))}
</select>
<span style={css("margin-left: auto")}>Opacità:</span>
<input className="cs-in" type="number" min="0" max="100" style={css("width: 46px")} value={v.ly.op} onChange={v.ly.setOp} aria-label="Opacit\u00e0 livello" /><span>%</span>
</div>
<div className="cs-row" style={css("margin-bottom: 4px")}>
<span>Blocca:</span>
<button onClick={v.ly.togLock} style={css("height: 18px; border: 0; background: transparent; display: flex; align-items: center; gap: 4px; padding: 0")}>
<span className="cs-cb">{v.ly.lock ? (<><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.2l2.4 2.6L9 1.6" fill="none" stroke="#000" strokeWidth="1.8" /></svg></>) : null}</span>Tutto
            </button>
<span style={css("margin-left: auto")}>Riempimento stili:</span>
<input className="cs-in" type="number" min="0" max="100" style={css("width: 46px")} value={v.ly.fill} onChange={v.ly.setFill} aria-label="Riempimento" /><span>%</span>
</div>
<div style={css("flex: 1; min-height: 0; overflow: auto; border: 1px solid #8c8c8c; background: #ffffff")}>
{(v.layers || []).map((l, $i0) => (<React.Fragment key={$i0}>
<div className={l.cls} onClick={l.pick} onDoubleClick={l.rename}>
<button className="cs-eye" onClick={l.togVis} aria-label={l.visLabel}>{l.vis ? (<><svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M7 0C3.8 0 1.2 2 0 5c1.2 3 3.8 5 7 5s5.8-2 7-5C12.8 2 10.2 0 7 0zm0 8.2A3.2 3.2 0 1 1 7 1.8a3.2 3.2 0 0 1 0 6.4zM7 3.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z" fill="#1e1e1e" /></svg></>) : null}</button>
<span className="cs-thumb" style={css(l.thumb)}></span>
{l.edit ? (<><input id="psRen" className="cs-in" style={css("flex: 1; min-width: 0")} value={l.nome} onChange={l.setNome} onKeyDown={l.keyNome} aria-label="Nome livello" /></>) : null}
{l.noEdit ? (<><span style={css("flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{l.nome}</span></>) : null}
<span style={css("font-size: 10px; opacity: .8; white-space: nowrap")}>{l.info}</span>
{l.hasFx ? (<><span className="cs-fx">fx</span></>) : null}
{l.lock ? (<><svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M2 5V3.5a3 3 0 0 1 6 0V5h1v7H1V5zm1.5 0h3V3.5a1.5 1.5 0 0 0-3 0z" fill="currentColor" /></svg></>) : null}
</div>
</React.Fragment>))}
</div>
<div style={css("height: 30px; flex: none; display: flex; align-items: center; justify-content: center; gap: 6px")}>
<button className="cs-ic" onClick={v.ly.stili} title="Stili livello" aria-label="Stili livello" style={css("width: 30px; height: 26px")}><span className="cs-fx">fx</span></button>
<button className="cs-ic" onClick={v.ly.regola} title="Regolazioni (menu Immagine)" aria-label="Regolazioni" style={css("width: 30px; height: 26px; display: flex; align-items: center; justify-content: center")}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 1.5v11a5.5 5.5 0 0 1 0-11z" fill="#1e1e1e" /></svg></button>
<button className="cs-ic" onClick={v.ly.nuovo} title="Crea un nuovo livello" aria-label="Nuovo livello" style={css("width: 28px; height: 26px; display: flex; align-items: center; justify-content: center")}><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1h7l3 3v11H3zM10 1v3h3" fill="#fff" stroke="#1e1e1e" /><path d="M5 9h6M8 6v6" stroke="#1e1e1e" strokeWidth="1.4" /></svg></button>
<button className="cs-ic" onClick={v.ly.nuovoTesto} title="Nuovo livello di testo" aria-label="Nuovo livello di testo" style={css("width: 30px; height: 26px; font-family: Georgia, serif; font-weight: bold; font-size: 14px")}>T</button>
<button className="cs-ic" onClick={v.ly.nuovaImg} title="Inserisci immagine come livello" aria-label="Inserisci immagine" style={css("width: 30px; height: 26px; display: flex; align-items: center; justify-content: center")}><svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><path d="M0 0h16v14H0zm1.5 1.5v8.2l3.5-3.5 3 3 2.5-2.5 4 4V1.5zM11 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z" fill="#1e1e1e" /></svg></button>
<button className="cs-ic" onClick={v.ly.duplica} title="Duplica livello" aria-label="Duplica livello" style={css("width: 30px; height: 26px; display: flex; align-items: center; justify-content: center")}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h9v3H5v6H2zm4 4h9v9H6z" fill="#1e1e1e" /></svg></button>
<button className="cs-ic" onClick={v.ly.su} title="Porta su" aria-label="Porta su" style={css("width: 26px; height: 26px")}>▲</button>
<button className="cs-ic" onClick={v.ly.giu} title="Porta gi\u00f9" aria-label="Porta gi\u00f9" style={css("width: 26px; height: 26px")}>▼</button>
<button className="cs-ic" onClick={v.ly.elimina} title="Elimina livello" aria-label="Elimina livello" style={css("width: 30px; height: 26px; display: flex; align-items: center; justify-content: center")}><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M4.5 0h5l.5 1.5H14V3H0V1.5h4zM1.5 4h11l-1 12h-9zm3 2v8h1.5V6zm3.5 0v8h1.5V6z" fill="#1e1e1e" /></svg></button>
</div>
</div>
</>) : null}
{v.showStoria ? (<>
<div style={css("flex: 1; min-height: 0; padding: 5px 6px 6px; display: flex")}>
<div style={css("flex: 1; min-height: 0; overflow: auto; border: 1px solid #8c8c8c; background: #ffffff")}>
{(v.storia || []).map((h, $i0) => (<React.Fragment key={$i0}>
<div className={h.cls} style={css("height: 26px")} onClick={h.pick}><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h12v12H2z" fill="none" stroke="currentColor" /><path d="M5 9l2-2 2 2 3-4" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg><span>{h.n}</span></div>
</React.Fragment>))}
</div>
</div>
</>) : null}
{v.showSfondo ? (<>
<div style={css("flex: 1; min-height: 0; padding: 10px; overflow: auto; display: flex; flex-direction: column; gap: 10px")}>
<div style={css("display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px")}>
{(v.backdrops || []).map((b, $i0) => (<React.Fragment key={$i0}>
<button className={b.cls} onClick={b.pick} style={css("padding: 4px; display: flex; flex-direction: column; gap: 4px; align-items: stretch; border: 1px solid #9c9c9c; border-radius: 0; background: #e2e2e2")}>
<span style={css(b.swatch)}></span>
<span style={css("font-size: 11px")}>{b.label}</span>
</button>
</React.Fragment>))}
</div>
{v.showColors ? (<>
<div style={css("display: flex; gap: 4px; flex-wrap: wrap; padding: 4px; background: #ffffff; border: 1px solid #8c8c8c; box-shadow: inset 1px 1px 0 #c4c4c4")}>
{(v.colors || []).map((c, $i0) => (<React.Fragment key={$i0}>
<button aria-label={c.name} title={c.name} onClick={c.pick} style={css(c.style)}></button>
</React.Fragment>))}
</div>
</>) : null}
{v.showBlur ? (<>
<div>
<div style={css("display: flex; align-items: center; justify-content: space-between")}><span>Quanto sfocato:</span><span className="cs-num">{v.blur} px</span></div>
<input className="cs-range" type="range" min="2" max="40" value={v.blur} onChange={v.setBlur} aria-label="Quanto sfocato" />
</div>
</>) : null}
</div>
</>) : null}
{v.showEffetti ? (<>
<div style={css("flex: 1; min-height: 0; padding: 10px; overflow: auto")}>
<div style={css("display: flex; flex-direction: column; border: 1px solid #8c8c8c; background: #ffffff")}>
{(v.effects || []).map((e, $i0) => (<React.Fragment key={$i0}>
<button onClick={e.toggle} style={css("min-height: 44px; border: 0; border-bottom: 1px solid #d0d0d0; background: transparent; padding: 4px 8px; display: flex; align-items: center; gap: 8px; text-align: left")}>
<span className="cs-cb">{e.on ? (<><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.2l2.4 2.6L9 1.6" fill="none" stroke="#000" strokeWidth="1.8" /></svg></>) : null}</span>
<span style={css("flex: 1; display: flex; flex-direction: column; gap: 1px")}>
<span style={css("font-size: 11px; font-weight: bold")}>{e.label}</span>
<span style={css("font-size: 11px; color: #555555")}>{e.sub}</span>
</span>
</button>
</React.Fragment>))}
{v.stickerOn ? (<>
<div style={css("padding: 8px")}>
<div style={css("display: flex; align-items: center; justify-content: space-between")}><span>Dimensione:</span><span className="cs-num">{v.stroke} px</span></div>
<input className="cs-range" type="range" min="2" max="30" value={v.stroke} onChange={v.setStroke} aria-label="Spessore contorno" />
</div>
</>) : null}
</div>
</div>
</>) : null}
{v.showFile ? (<>
<div style={css("flex: 1; min-height: 0; padding: 10px; overflow: auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; align-content: start")}>
{(v.fileBtns || []).map((f, $i0) => (<React.Fragment key={$i0}>
<button className="cs-btn" onClick={f.go} style={css("height: 44px; display: flex; align-items: center; gap: 8px; padding: 0 10px; text-align: left")}>
<svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d={f.d} fill="#2a2a2a" /></svg>
<span>{f.label}</span>
</button>
</React.Fragment>))}
</div>
</>) : null}
</div>
</div>
{v.dlgStili ? (<>
<div className="cs-dlg">
<div className="cs-win" style={css("height: 52%")}>
<div className="cs-wtit">Stile livello</div>
<div style={css("flex: 1; min-height: 0; display: flex")}>
<div style={css("width: 150px; flex: none; border-right: 1px solid #9c9c9c; background: #ffffff; overflow: auto; padding: 4px 0")}>
{(v.sty.list || []).map((s, $i0) => (<React.Fragment key={$i0}>
<div className={s.cls} style={css("height: 24px; display: flex; align-items: center; gap: 5px; padding: 0 5px; cursor: pointer")} onClick={s.pick}>
<button onClick={s.tog} style={css("border: 0; background: transparent; padding: 0; display: flex")} aria-label={s.togLabel}><span className="cs-cb">{s.on ? (<><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.2l2.4 2.6L9 1.6" fill="none" stroke="#000" strokeWidth="1.8" /></svg></>) : null}</span></button>
<span style={css("white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{s.n}</span>
</div>
</React.Fragment>))}
</div>
<div style={css("flex: 1; min-width: 0; padding: 8px; overflow: auto")}>
<div style={css("font-weight: bold; margin-bottom: 4px")}>{v.sty.titolo}</div>
<div className="cs-grp"><b>Struttura</b>
{(v.sty.campi || []).map((c, $i0) => (<React.Fragment key={$i0}>
<div style={css("margin: 4px 0")}>
{c.isCol ? (<>
<div className="cs-row"><span style={css("flex: 1")}>{c.n}:</span><label className="cs-colbox" style={css(`background: ${c.v ?? ''}`)}><input type="color" value={c.v} onChange={c.set} aria-label={c.n} /></label></div>
</>) : null}
{c.isNum ? (<>
<div className="cs-row"><span style={css("flex: 1")}>{c.n}:</span><span className="cs-num">{c.v}{c.u}</span></div>
<input className="cs-range" type="range" min={c.min} max={c.max} value={c.v} onChange={c.set} aria-label={c.n} />
</>) : null}
{c.isSel ? (<>
<div className="cs-row"><span style={css("flex: 1")}>{c.n}:</span>
{(c.opts || []).map((o, $i1) => (<React.Fragment key={$i1}><button className={o.cls} onClick={o.pick} style={css("height: 20px; padding: 0 5px")}>{o.n}</button></React.Fragment>))}
</div>
</>) : null}
</div>
</React.Fragment>))}
</div>
</div>
</div>
<div style={css("height: 40px; flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding: 0 8px; border-top: 1px solid #9c9c9c")}>
<button className="cs-btn" onClick={v.sty.ok} style={css("height: 24px; width: 72px; font-weight: bold")}>OK</button>
<button className="cs-btn" onClick={v.sty.annulla} style={css("height: 24px; width: 72px")}>Annulla</button>
</div>
</div>
</div>
</>) : null}
{v.dlg ? (<>
<div className="cs-dlg">
<div className="cs-win" style={css("max-height: 62%")}>
<div className="cs-wtit">{v.dlgTit}</div>
<div style={css("flex: 1; min-height: 0; overflow: auto; padding: 8px 10px")}>
{(v.dlgCampi || []).map((c, $i0) => (<React.Fragment key={$i0}>
<div style={css("margin: 5px 0")}>
{c.isNum ? (<>
<div style={css("display: flex; align-items: center; justify-content: space-between; gap: 6px")}><span>{c.n}:</span><span style={css("display: flex; align-items: center; gap: 2px")}><input className="cs-in" style={css("width: 56px; text-align: right")} value={c.vis} onChange={c.setN} aria-label={c.n} /><span>{c.u}</span></span></div>
<input className="cs-range" type="range" min={c.min} max={c.max} value={c.v} onChange={c.set} aria-label={c.n} />
</>) : null}
{c.isInt ? (<>
<div className="cs-row"><span style={css("flex: 1")}>{c.n}:</span><input className="cs-in" type="number" style={css("width: 80px; text-align: right")} value={c.v} onChange={c.setI} aria-label={c.n} /></div>
</>) : null}
{c.isTxt ? (<>
<div className="cs-row"><span style={css("flex: 1")}>{c.n}:</span><input className="cs-in" style={css("width: 180px")} value={c.v} onChange={c.set} aria-label={c.n} /></div>
</>) : null}
{c.isSel ? (<>
<div className="cs-row"><span style={css("flex: 1")}>{c.n}:</span><select className="cs-sel-in" data-ps-sel={c.selV} onChange={c.set} aria-label={c.n}>{(c.opts || []).map((q, $i1) => (<React.Fragment key={$i1}><option value={q.v}>{q.n}</option></React.Fragment>))}</select></div>
</>) : null}
{c.isChk ? (<>
<button onClick={c.tog} style={css("height: 22px; border: 0; background: transparent; display: flex; align-items: center; gap: 5px; padding: 0")}><span className="cs-cb">{c.on ? (<><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.2l2.4 2.6L9 1.6" fill="none" stroke="#000" strokeWidth="1.8" /></svg></>) : null}</span>{c.n}</button>
</>) : null}
{c.isCol ? (<>
<div className="cs-row"><span style={css("flex: 1")}>{c.n}:</span><label className="cs-colbox" style={css(`background: ${c.v ?? ''}`)}><input type="color" value={c.v} onChange={c.set} aria-label={c.n} /></label></div>
</>) : null}
{c.isCurva ? (<>
<div style={css("display: flex; flex-direction: column; align-items: center; gap: 4px")}>
<canvas id="psCurva" width="256" height="256" style={css("width: 220px; height: 220px; border: 1px solid #6f6f6f; touch-action: none; cursor: crosshair")}></canvas>
<div style={css("font-size: 10px; color: #444444")}>Tocca per aggiungere un punto, trascinalo; trascinalo fuori per toglierlo.</div>
<button className="cs-btn" onClick={v.curvaReset} style={css("height: 22px; padding: 0 8px")}>Ripristina curva</button>
</div>
</>) : null}
</div>
</React.Fragment>))}
</div>
<div style={css("height: 40px; flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding: 0 8px; border-top: 1px solid #9c9c9c")}>
{v.dlgAnte ? (<>
<button onClick={v.togAnte} style={css("height: 22px; border: 0; background: transparent; display: flex; align-items: center; gap: 5px; padding: 0; margin-right: auto")}><span className="cs-cb">{v.anteOn ? (<><svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5.2l2.4 2.6L9 1.6" fill="none" stroke="#000" strokeWidth="1.8" /></svg></>) : null}</span>Anteprima</button>
</>) : null}
<button className="cs-btn" onClick={v.dlgOk} style={css("height: 24px; width: 72px; font-weight: bold")}>OK</button>
<button className="cs-btn" onClick={v.dlgNo} style={css("height: 24px; width: 72px")}>Annulla</button>
</div>
</div>
</div>
</>) : null}
{v.bootOn ? (<>
<div style={css(v.bootStyle)}>
<div className="cs-splash">
<div className="cs-sp-glow"></div>
<div className="cs-sp-rays"></div>
<div style={css("position: relative; display: flex; flex-direction: column; padding: 20px 22px 16px")}>
<img src={v.logoUrl} alt="Aurora" style={css("display: block; height: 52px; width: auto; align-self: flex-start; margin-left: -6px; filter: drop-shadow(0 2px 6px rgba(0,0,0,.5))")} />
<div style={css("margin-top: 14px; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #ffffff; line-height: 1.05")}>
<div style={css("font-size: 25px; font-weight: 300; letter-spacing: .3px")}>Aurora <span style={css("font-weight: 600")}>Image Editor</span></div>
<div style={css("font-size: 11px; color: #8fb4dc; margin-top: 6px; letter-spacing: .4px")}>Edizione 2026 · Fotoritocco professionale</div>
</div>
<div style={css("height: 46px")}></div>
<div style={css("display: flex; justify-content: space-between; align-items: baseline; font-size: 10.5px; color: #cfe0f4; margin-bottom: 5px; gap: 10px")}>
<span style={css("white-space: nowrap; overflow: hidden; text-overflow: ellipsis")}>{v.bootMsg}</span><span style={css("color: #8fb4dc; flex: none")}>{v.bootPct}</span>
</div>
<div className="cs-sp-bar"><div className="cs-sp-fill" style={css(v.bootBar)}></div></div>
<div style={css("font-size: 8.5px; color: #6f8aad; margin-top: 10px; line-height: 1.45")}>© 2026 Aurora S.r.l.s. Tutti i diritti riservati.<br />Strumenti, livelli, filtri e scontorno automatico in un unico editor.</div>
</div>
</div>
</div>
</>) : null}
{v.menuOpen ? (<>
<div style={css("position: absolute; left: 0; right: 0; top: 74px; bottom: 0; z-index: 30")} onClick={v.chiudiMenu}></div>
<div className="cs-menu" role="menu" style={css(`${v.menuStyle ?? ''}; top: 74px; width: 258px`)}>
{(v.menuVoci || []).map((v, $i0) => (<React.Fragment key={$i0}>
{v.isHead ? (<><div className="cs-mh">{v.n}</div></>) : null}
{v.isSep ? (<><div className="cs-ms"></div></>) : null}
{v.isItem ? (<><button className="cs-mi" role="menuitem" onClick={v.go} style={css(v.st)}><span>{v.n}</span><span className="cs-mk">{v.k}</span></button></>) : null}
</React.Fragment>))}
</div>
</>) : null}
{v.flyOpen ? (<>
<div style={css("position: absolute; inset: 0; z-index: 30")} onClick={v.chiudiFly}></div>
<div className="cs-menu" role="menu" style={css(v.flyStyle)}>
{(v.flyVoci || []).map((v, $i0) => (<React.Fragment key={$i0}>
<button className="cs-mi" role="menuitem" onClick={v.go} style={css(`${v.st ?? ''}; padding-left: 6px`)}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={v.f} fill="currentColor" /><path d={v.s} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg><span>{v.n}</span><span className="cs-mk">{v.k}</span></button>
</React.Fragment>))}
</div>
</>) : null}
</div>


    );
  }
}

export const AuroraImageEditor = EditorInterno as unknown as React.ComponentType<AuroraImageEditorProps>;
export default AuroraImageEditor;
