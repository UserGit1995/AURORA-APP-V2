import React, { useEffect, useState } from 'react';
import { useMeteo, COND } from '../Pannello2026';

/* Widget "Data, ora e meteo" come la finestra Data e ora del Pannello di controllo di Windows XP. */

const meteoIco = (code: number, day: boolean) => {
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
  const ang = (v: number) => v * 6;
  return (
    <svg className="x-clock" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="url(#q-metal)" stroke="#4b5568" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="48" fill="#fff" stroke="#9aa5b8" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180, big = i % 5 === 0, r1 = big ? 40 : 44;
        return <line key={i} x1={60 + Math.sin(a) * r1} y1={60 - Math.cos(a) * r1} x2={60 + Math.sin(a) * 46} y2={60 - Math.cos(a) * 46} stroke={big ? '#1d4f9a' : '#9aa5b8'} strokeWidth={big ? 3 : 1} />;
      })}
      <line x1="60" y1="60" x2="60" y2="32" stroke="#0a246a" strokeWidth="5" strokeLinecap="round" transform={`rotate(${h * 30 + m / 2} 60 60)`} />
      <line x1="60" y1="60" x2="60" y2="20" stroke="#0a246a" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${ang(m) + s / 10} 60 60)`} />
      <line x1="60" y1="68" x2="60" y2="18" stroke="#d2321b" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${ang(s)} 60 60)`} />
      <circle cx="60" cy="60" r="4" fill="#d2321b" stroke="#7c1a0b" />
      <ellipse cx="48" cy="34" rx="26" ry="11" fill="#fff" opacity=".35" transform="rotate(-25 48 34)" />
    </svg>
  );
};

export const WidgetXP: React.FC = () => {
  const { m, err } = useMeteo();
  const [ora, setOra] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setOra(new Date()), 1000); return () => window.clearInterval(t); }, []);
  const data = ora.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <fieldset className="x-box x-widget">
      <legend>Data, ora e meteo di Roma</legend>
      <div className="x-wgrid">
        <div className="x-wtime">
          <Orologio d={ora} />
          <div>
            <b className="x-wclock">{ora.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</b>
            <span className="x-wdate">{data.charAt(0).toUpperCase() + data.slice(1)}</span>
          </div>
        </div>
        <div className="x-wmeteo">
          {m ? (
            <>
              <span className="x-wico" dangerouslySetInnerHTML={{ __html: meteoIco(m.code, m.isDay) }} />
              <div className="x-wnow">
                <b>{m.temp}°</b>
                <span>{COND[m.code] || 'Meteo'}</span>
                <small>Min {m.min}° · Max {m.max}° · Percepita {m.feel}°</small>
                <small>Umidità {m.hum}% · Vento {m.wind} km/h{m.rain ? ` · Pioggia ${m.rain} mm` : ''}</small>
              </div>
              <div className="x-whours">
                {m.hours.map((h) => (
                  <div key={h.h}><small>{String(h.h).padStart(2, '0')}:00</small><span className="x-wico sm" dangerouslySetInnerHTML={{ __html: meteoIco(h.code, h.day) }} /><b>{h.t}°</b></div>
                ))}
              </div>
            </>
          ) : (
            <p className="x-muted" style={{ margin: 0 }}>{err ? 'Meteo non disponibile in questo momento.' : 'Caricamento del meteo…'}</p>
          )}
        </div>
      </div>
    </fieldset>
  );
};
