import React, { useEffect, useMemo, useState } from 'react';
import { COND, BG_METEO, Meteo, Mode, modeOf, rnd, Lv } from '../Pannello2026';

/*
 * Meteo dal vivo in stile Windows XP: cielo animato (sole, stelle, nuvole, pioggia, neve,
 * vento, fulmini) dentro una cornice XP, orologio a lancette come "Data e ora",
 * fumetto giallo XP per le allerte, temperatura e prossime ore.
 */

export const meteoIco = (code: number, day: boolean) => {
  const sole = '<circle cx="24" cy="22" r="9" fill="url(#q-gold)" stroke="#b47b06"/><g stroke="#f3c23a" stroke-width="2.6" stroke-linecap="round"><path d="M24 5v5M24 34v5M7 22h5M36 22h5M12 10l3.5 3.5M32.5 30.5 36 34M12 34l3.5-3.5M32.5 13.5 36 10"/></g>';
  const luna = '<path d="M30 8a14 14 0 1 0 10 20A11 11 0 0 1 30 8z" fill="url(#q-gold)" stroke="#b47b06"/>';
  const nuvola = (y = 0) => `<path d="M12 ${38 + y}h24a8 8 0 0 0 1-15.9A11 11 0 0 0 16 20a8 8 0 0 0-4 18z" fill="url(#q-bubB)" stroke="#5b7fb5"/>`;
  const gocce = '<g stroke="#2c7be0" stroke-width="2.6" stroke-linecap="round"><path d="M17 41l-2 5M25 41l-2 5M33 41l-2 5"/></g>';
  const fulmine = '<path d="M26 36l-6 8h5l-3 7 8-10h-5l3-5z" fill="#ffd34d" stroke="#b47b06"/>';
  const neve = '<g fill="#fff" stroke="#7fa6d6"><circle cx="17" cy="44" r="2"/><circle cx="25" cy="46" r="2"/><circle cx="33" cy="44" r="2"/></g>';
  let s: string;
  if (code >= 95) s = nuvola(-4) + fulmine;
  else if ((code >= 71 && code <= 77) || code === 85 || code === 86) s = nuvola(-4) + neve;
  else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) s = nuvola(-4) + gocce;
  else if (code >= 3) s = nuvola();
  else if (code >= 1) s = (day ? sole : luna) + nuvola(4);
  else s = day ? sole : luna;
  return `<svg viewBox="0 0 48 52" aria-hidden="true">${s}</svg>`;
};

const Orologio: React.FC<{ d: Date }> = ({ d }) => {
  const h = d.getHours() % 12, m = d.getMinutes(), s = d.getSeconds();
  return (
    <svg className="x-clock" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="url(#q-metal)" stroke="#4b5568" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="48" fill="#fff" stroke="#9aa5b8" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180, big = i % 5 === 0, r1 = big ? 40 : 44;
        return <line key={i} x1={60 + Math.sin(a) * r1} y1={60 - Math.cos(a) * r1} x2={60 + Math.sin(a) * 46} y2={60 - Math.cos(a) * 46} stroke={big ? '#1d4f9a' : '#9aa5b8'} strokeWidth={big ? 3 : 1} />;
      })}
      <line x1="60" y1="60" x2="60" y2="32" stroke="#0a246a" strokeWidth="5" strokeLinecap="round" transform={`rotate(${h * 30 + m / 2} 60 60)`} />
      <line x1="60" y1="60" x2="60" y2="20" stroke="#0a246a" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${m * 6 + s / 10} 60 60)`} />
      <line x1="60" y1="68" x2="60" y2="18" stroke="#d2321b" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${s * 6} 60 60)`} />
      <circle cx="60" cy="60" r="4" fill="#d2321b" stroke="#7c1a0b" />
      <ellipse cx="48" cy="34" rx="26" ry="11" fill="#fff" opacity=".35" transform="rotate(-25 48 34)" />
    </svg>
  );
};

export const WidgetXP: React.FC<{ m: Meteo | null; err: boolean; maxLv: Lv; alertText: string }> = ({ m, err, maxLv, alertText }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(t); }, []);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...o }).format(now);
  const H = +f({ hour: '2-digit', hourCycle: 'h23' });
  const dark = H >= 17 || H < 7;
  const mode: Mode = m ? modeOf(m.code, m.isDay, m.gust) : dark ? 'notte' : 'giorno';
  const data = f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fx = useMemo(() => ({
    stars: Array.from({ length: 26 }, (_, i) => ({ left: (rnd(i, 1) * 100).toFixed(1) + '%', top: (rnd(i, 2) * 70).toFixed(1) + '%', s: rnd(i, 3) > 0.8 ? 3 : 2, a: `wx-twinkle ${(2 + rnd(i, 4) * 3).toFixed(1)}s ease-in-out ${(rnd(i, 5) * 3).toFixed(1)}s infinite` })),
    rain: Array.from({ length: 56 }, (_, i) => ({ left: (rnd(i, 6) * 104 - 2).toFixed(1) + '%', h: Math.round(12 + rnd(i, 7) * 10), a: `wx-fall ${(0.55 + rnd(i, 8) * 0.4).toFixed(2)}s linear ${(rnd(i, 9) * 1.2).toFixed(2)}s infinite` })),
    snow: Array.from({ length: 30 }, (_, i) => ({ left: (rnd(i, 10) * 100).toFixed(1) + '%', s: Math.round(3 + rnd(i, 11) * 3), a: `wx-snow ${(5 + rnd(i, 12) * 4).toFixed(1)}s linear ${(rnd(i, 13) * 6).toFixed(1)}s infinite` })),
    wind: Array.from({ length: 10 }, (_, i) => ({ top: Math.round(10 + rnd(i, 14) * 80) + '%', w: Math.round(60 + rnd(i, 15) * 70), a: `wx-streak ${(0.9 + rnd(i, 16) * 0.8).toFixed(2)}s linear ${(rnd(i, 17) * 1.5).toFixed(2)}s infinite` })),
  }), []);
  const clouds = [0, 1, 2, 3].map((i) => ({
    w: 110 + i * 30, h: 55 + i * 15,
    f: mode === 'temporale' || mode === 'bufera' ? 'rgba(40,48,66,0.55)' : `rgba(255,255,255,${(0.22 + i * 0.06).toFixed(2)})`,
    st: { position: 'absolute' as const, left: 0, top: i * 22 - 14, animation: `wx-drift ${mode === 'bufera' ? 6 + i * 2 : 28 + i * 9}s linear ${-i * 9}s infinite` },
  }));
  const rainN = mode === 'pioggia' ? 34 : 56;

  return (
    <fieldset className="x-box x-widget">
      <legend>Data, ora e meteo di Roma · in tempo reale</legend>
      <div className="x-wgrid">
        <div className="x-wtime">
          <Orologio d={now} />
          <div>
            <b className="x-wclock">{f({ hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })}</b>
            <span className="x-wdate">{data.charAt(0).toUpperCase() + data.slice(1)}</span>
            <span className="x-wzona">Fuso orario: Roma (GMT+01:00)</span>
          </div>
        </div>
        <div className="x-sky" style={{ background: BG_METEO[mode](dark) }}>
          <div className="x-skyfx" aria-hidden="true">
            {mode === 'giorno' && (<><span className="p26-sun1" /><span className="p26-sun2" /></>)}
            {mode === 'notte' && (
              <>
                {fx.stars.map((x, i) => <span key={i} style={{ position: 'absolute', left: x.left, top: x.top, width: x.s, height: x.s, borderRadius: '50%', background: '#fff', animation: x.a }} />)}
                <span className="p26-moon" />
              </>
            )}
            {['nuvole', 'pioggia', 'temporale', 'neve', 'bufera'].includes(mode) && clouds.map((c, i) => (
              <span key={i} style={c.st}><svg width={c.w} height={c.h} viewBox="0 0 120 60" aria-hidden="true"><path d="M30 55h62a22 22 0 003-43.8A30 30 0 0039 18 20 20 0 0030 55z" fill={c.f} /></svg></span>
            ))}
            {['pioggia', 'temporale', 'bufera'].includes(mode) && fx.rain.slice(0, rainN).map((x, i) => (
              <span key={i} style={{ position: 'absolute', top: 0, left: x.left, width: 1.5, height: x.h, borderRadius: 1, background: 'linear-gradient(rgba(200,225,255,0), rgba(220,235,255,0.85))', animation: x.a }} />
            ))}
            {mode === 'neve' && fx.snow.map((x, i) => (
              <span key={i} style={{ position: 'absolute', top: 0, left: x.left, width: x.s, height: x.s, borderRadius: '50%', background: '#fff', opacity: 0.9, animation: x.a }} />
            ))}
            {mode === 'bufera' && fx.wind.map((x, i) => (
              <span key={i} style={{ position: 'absolute', left: 0, top: x.top, width: x.w, height: 1.5, borderRadius: 1, background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.75), rgba(255,255,255,0))', animation: x.a }} />
            ))}
            {mode === 'temporale' && (
              <>
                <span style={{ position: 'absolute', inset: 0, background: 'rgba(235,240,255,0.9)', animation: 'wx-flash 5s linear infinite' }} />
                <svg width="40" height="80" viewBox="0 0 40 80" aria-hidden="true" style={{ position: 'absolute', left: '46%', top: 20, animation: 'wx-flash 5s linear infinite' }}><path d="M24 0L6 42h12L10 80 36 32H22z" fill="#fff6c8" /></svg>
              </>
            )}
          </div>
          <div className="x-skyin">
            <div className="x-skynow">
              <span className="x-wico" dangerouslySetInnerHTML={{ __html: meteoIco(m ? m.code : 0, m ? m.isDay : !dark) }} />
              <div>
                <b>{m ? `${m.temp}°` : '—'}</b>
                <span>{m ? COND[m.code] || '' : err ? 'Meteo non disponibile' : 'Caricamento…'}</span>
                <small>Roma</small>
              </div>
            </div>
            {m && (
              <div className="x-skystat">
                {[`Max ${m.max}°`, `Min ${m.min}°`, `Percepita ${m.feel}°`, `Umidità ${m.hum}%`, `Vento ${m.wind} km/h`].map((x) => <span key={x}>{x}</span>)}
              </div>
            )}
            {m && (
              <div className="x-whours">
                {m.hours.map((h) => (
                  <div key={h.h}><small>{String(h.h).padStart(2, '0')}:00</small><span className="x-wico sm" dangerouslySetInnerHTML={{ __html: meteoIco(h.code, h.day) }} /><b>{h.t}°</b></div>
                ))}
              </div>
            )}
            {m && <span className="x-wupd">Aggiornato alle {new Date(m.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</span>}
          </div>
        </div>
      </div>
      {maxLv >= 1 && (
        <div className={`x-walert x-lv${maxLv}`} role="alert">
          <span className="x-ic" style={{ width: 22, height: 22 }} dangerouslySetInnerHTML={{ __html: '<svg viewBox="0 0 32 32"><path d="M16 3l14 25H2z" fill="url(#g-yel)" stroke="#8a5a05" stroke-linejoin="round"/><path d="M16 11v8" stroke="#333" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="23.5" r="1.8" fill="#333"/></svg>' }} />
          <b>{alertText}</b>
        </div>
      )}
    </fieldset>
  );
};
