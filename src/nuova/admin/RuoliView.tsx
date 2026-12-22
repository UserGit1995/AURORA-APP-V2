import { Azioni, Box, Btn, Finestra, Lista } from './xp/kit';
import { Ico } from './xp/ShellXP';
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

  const PUO: Record<Ruolo, string> = { admin: 'tutto: prezzi, ordini, clienti, fatture, impostazioni e backup', moderatore: 'ordini, chat clienti e prodotti (senza prezzi)', cliente: 'niente nel pannello' };
  const [aggiungi, setAggiungi] = useState(false);
  const staffList = (users || []).filter((u) => staff.has(u.id)).sort((a, b) => (proprietario(a) ? -1 : proprietario(b) ? 1 : nomeUtente(a).localeCompare(nomeUtente(b))));
  const cerca = list.filter((u) => !staff.has(u.id)).slice(0, 50);
  const selRuolo = (u: RegisteredUser) => (
    <select value={ruoloDi(u)} disabled={busy === u.id} onClick={(e) => e.stopPropagation()} onChange={(e) => imposta(u, e.target.value as Ruolo)} aria-label={`Ruolo di ${nomeUtente(u)}`}>
      {(['cliente', 'moderatore', 'admin'] as Ruolo[]).map((x) => <option key={x} value={x}>{x === 'cliente' ? 'Nessun accesso' : NOMI[x]}</option>)}
    </select>
  );
  return (
    <>
      <Azioni>
        <Btn ic="plus" pri onClick={() => { setAggiungi(true); setF('Tutti'); }}>Aggiungi persona</Btn>
        <Btn ic="refresh" onClick={() => { setUsers(null); load(); }}>Aggiorna</Btn>
      </Azioni>
      {error && <div className="x-note x-warnbox">{error}</div>}
      <Lista<RegisteredUser> rows={staffList} k={(u) => u.id} vuoto={!users ? 'Caricamento…' : 'Nessun admin o moderatore oltre a te: premi «Aggiungi persona».'} cols={[
        { t: '', th: true, w: 46, h: (u) => <Ico n={proprietario(u) ? 'shield' : 'user'} s={30} /> },
        { t: 'Nome', h: (u) => <><b>{nomeUtente(u)}</b><br /><span className="x-muted">{u.email}</span></> },
        { t: 'Ruolo', w: 170, h: (u) => (proprietario(u) ? 'Proprietario' : selRuolo(u)) },
        { t: 'Può', hm: true, h: (u) => <span className="x-muted">{proprietario(u) ? 'tutto' : PUO[ruoloDi(u)]}</span> },
      ]} />
      <div className="x-grid2" style={{ marginTop: 14 }}>
        <Box t={`Admin (${nAdmin})`}><p style={{ margin: 0 }}>Può fare tutto: prodotti e prezzi, ordini, chat, clienti, gestionale, fatture, impostazioni e backup.</p></Box>
        <Box t={`Moderatore (${nMod})`}><p style={{ margin: 0 }}>Gestisce ordini, chat clienti e prodotti con le loro foto. Non può cambiare i prezzi, né creare o cancellare prodotti, e non vede il resto del pannello.</p></Box>
      </div>
      <p className="x-note">Solo tu, come proprietario, puoi vedere questa pagina e cambiare i ruoli. Chi nomini deve prima registrarsi nel sito; il nuovo ruolo vale dal suo prossimo accesso o ricaricamento della pagina.</p>
      {aggiungi && (
        <Finestra titolo="Aggiungi persona" ic="users" onClose={() => { setAggiungi(false); setQ(''); setF('Staff'); }} largo={640} piedi={<Btn pri onClick={() => { setAggiungi(false); setQ(''); setF('Staff'); }}>Chiudi</Btn>}>
          <p style={{ marginTop: 0 }}>Cerca la persona tra gli utenti registrati e scegli il ruolo.</p>
          <input className="x-in" type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome, email o telefono" style={{ marginBottom: 8 }} />
          <Lista<RegisteredUser> rows={cerca} k={(u) => u.id} maxH="50vh" vuoto="Nessun utente trovato." cols={[
            { t: 'Nome', h: (u) => <><b>{nomeUtente(u)}</b><br /><span className="x-muted">{u.email}</span></> },
            { t: 'Ruolo', w: 170, h: (u) => selRuolo(u) },
          ]} />
        </Finestra>
      )}
    </>
  );
};
