import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Ic, vib } from '../Icona';
import { RegisteredUser, adminListUsers } from '../../services/users';
import { getSupabase } from '../../services/supabase';
import { iniziali } from './gestione/ui';

/* Admin e moderatori: solo il proprietario sceglie chi fa cosa nel pannello.
   Admin = tutto. Moderatore = ordini, chat clienti e prodotti (senza prezzi). */

type Ruolo = 'admin' | 'moderatore' | 'cliente';
type Staff = { uid: string; ruolo: 'admin' | 'moderatore'; proprietario: boolean };

const NOMI: Record<Ruolo, string> = { admin: 'Admin', moderatore: 'Moderatore', cliente: 'Cliente' };
const nomeUtente = (u: RegisteredUser) => u.name || u.company || u.email.split('@')[0];
const manca = (m: string) => /staff_elenco|staff_imposta|schema cache|does not exist|could not find/i.test(m);

export const RuoliView: React.FC<{ toast: (t: string) => void }> = ({ toast }) => {
  const [users, setUsers] = useState<RegisteredUser[] | null>(null);
  const [staff, setStaff] = useState<Map<string, Staff>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [f, setF] = useState<'Staff' | 'Tutti'>('Staff');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const sb = getSupabase();
    try {
      const u = await adminListUsers();
      setUsers(u);
      if (!sb) return;
      const { data, error: e } = await sb.rpc('staff_elenco');
      if (e) {
        setError(manca(e.message) ? 'Per usare questa pagina esegui una volta lo script ruoli_staff.sql su Supabase.' : e.message);
        return;
      }
      const m = new Map<string, Staff>();
      ((data as Staff[]) || []).forEach((r) => m.set(r.uid, r));
      setStaff(m);
    } catch (e) {
      setError((e as Error).message);
      setUsers((x) => x || []);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const ruoloDi = (u: RegisteredUser): Ruolo => staff.get(u.id)?.ruolo || 'cliente';
  const proprietario = (u: RegisteredUser) => !!staff.get(u.id)?.proprietario;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (users || [])
      .filter((u) => (f === 'Staff' ? staff.has(u.id) : true))
      .filter((u) => !s || [u.name, u.company, u.email, u.phone].some((x) => (x || '').toLowerCase().includes(s)))
      .sort((a, b) => {
        const pa = proprietario(a) ? 0 : staff.has(a.id) ? 1 : 2;
        const pb = proprietario(b) ? 0 : staff.has(b.id) ? 1 : 2;
        return pa - pb || nomeUtente(a).localeCompare(nomeUtente(b));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, staff, q, f]);

  const imposta = async (u: RegisteredUser, r: Ruolo) => {
    if (ruoloDi(u) === r || busy) return;
    const nome = nomeUtente(u);
    const conferma =
      r === 'admin'
        ? `Vuoi fare ${nome} ADMIN?\n\nPotrà fare tutto nel pannello: prezzi, ordini, clienti, fatture, impostazioni e backup.`
        : r === 'moderatore'
          ? `Vuoi fare ${nome} MODERATORE?\n\nPotrà gestire ordini, chat clienti e prodotti (senza cambiare i prezzi).`
          : `Vuoi togliere a ${nome} l'accesso al pannello?\n\nTornerà un normale cliente.`;
    if (!window.confirm(conferma)) return;
    const sb = getSupabase();
    if (!sb) return;
    setBusy(u.id);
    const { error: e } = await sb.rpc('staff_imposta', { _utente: u.id, _ruolo: r });
    setBusy(null);
    if (e) {
      toast(manca(e.message) ? 'Esegui prima lo script ruoli_staff.sql su Supabase.' : e.message);
      return;
    }
    vib(10);
    setStaff((m) => {
      const n = new Map(m);
      if (r === 'cliente') n.delete(u.id);
      else n.set(u.id, { uid: u.id, ruolo: r, proprietario: false });
      return n;
    });
    toast(r === 'cliente' ? `${nome} ora è un cliente` : `${nome} ora è ${NOMI[r].toLowerCase()}`);
  };

  const nAdmin = [...staff.values()].filter((s) => s.ruolo === 'admin').length;
  const nMod = [...staff.values()].filter((s) => s.ruolo === 'moderatore').length;

  return (
    <>
      <div className="p26-ruoli-info">
        <div className="c adm">
          <b><Ic n="shield" s={18} />Admin <em>{nAdmin}</em></b>
          <p>Può fare tutto: prodotti e prezzi, ordini, chat, clienti, gestionale, fatture, impostazioni e backup.</p>
        </div>
        <div className="c mod">
          <b><Ic n="user" s={18} />Moderatore <em>{nMod}</em></b>
          <p>Gestisce ordini, chat clienti e prodotti con le loro foto. Non può cambiare i prezzi, né creare o cancellare prodotti, e non vede il resto del pannello.</p>
        </div>
      </div>

      <div className="a-tool">
        <label className="a-fin">
          <Ic n="search" s={18} />
          <input value={q} onChange={(e) => { setQ(e.target.value); if (e.target.value) setF('Tutti'); }} placeholder="Cerca per nome, email o telefono" aria-label="Cerca utente" />
        </label>
        <div className="a-seg2">
          {(['Staff', 'Tutti'] as const).map((x) => (
            <button key={x} type="button" className={f === x ? 'a-on' : ''} onClick={() => { setF(x); vib(5); }}>{x === 'Staff' ? 'Admin e moderatori' : 'Tutti gli utenti'}</button>
          ))}
        </div>
        <button type="button" className="a-btn a-gh a-sm" onClick={() => { setUsers(null); load(); }}><Ic n="repeat" s={15} /> Aggiorna</button>
      </div>
      {error && <div className="a-card a-warn"><Ic n="shield" s={18} />{error}</div>}

      <div className="a-card a-list">
        <div className="a-ch"><h2>{f === 'Staff' ? 'Chi ha accesso al pannello' : 'Tutti gli utenti registrati'}</h2></div>
        {!users && <div className="a-empty">Caricamento…</div>}
        {users && list.length === 0 && (
          <div className="a-empty">{f === 'Staff' ? 'Nessun admin o moderatore oltre a te. Scegli «Tutti gli utenti» per nominarne uno.' : 'Nessun utente trovato.'}</div>
        )}
        {list.map((u) => {
          const r = ruoloDi(u);
          const prop = proprietario(u);
          return (
            <div key={u.id} className="a-row p26-ruolo">
              <span className="a-oav">{u.avatarUrl ? <img src={u.avatarUrl} alt="" loading="lazy" referrerPolicy="no-referrer" /> : iniziali(nomeUtente(u))}</span>
              <span className="a-tx">
                <b>{nomeUtente(u)}</b>
                <small>{[u.email, u.company && u.company !== u.name ? u.company : ''].filter(Boolean).join(' · ')}</small>
              </span>
              {prop ? (
                <span className="p26-prop"><Ic n="shield" s={15} />Proprietario</span>
              ) : (
                <div className="p26-rseg" role="radiogroup" aria-label={`Ruolo di ${nomeUtente(u)}`}>
                  {(['cliente', 'moderatore', 'admin'] as Ruolo[]).map((x) => (
                    <button
                      key={x}
                      type="button"
                      role="radio"
                      aria-checked={r === x}
                      disabled={busy === u.id}
                      className={r === x ? `on r-${x}` : ''}
                      onClick={() => imposta(u, x)}
                    >
                      {NOMI[x]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="a-note">Solo tu, come proprietario, puoi vedere questa pagina e cambiare i ruoli. Chi nomini deve prima registrarsi nel sito; il nuovo ruolo vale dal suo prossimo accesso o ricaricamento della pagina.</p>
    </>
  );
};
