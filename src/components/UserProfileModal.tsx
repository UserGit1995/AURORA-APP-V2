import React, { useRef, useState } from 'react';
import { fileToAvatar, fileToCover } from '../utils/avatarImage';
import { Camera, ImagePlus, X, Building2, User, Mail, Phone, FileText, CheckCircle2, Shield, TrendingUp, Activity, CreditCard, Download, Calendar, Layers, ArrowUpRight, LogIn, LogOut, ShoppingBag, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PurchaseVelocityChart } from './PurchaseVelocityChart';
import { useAdmin } from '../context/AdminContext';
import './profilo-chiaro.css';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLogin?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose, onOpenLogin }) => {
  const { currentUser, logout, setMyAvatar, setMyCover, isAdmin } = useAdmin();
  const [activeProfileTab, setActiveProfileTab] = useState<'velocity' | 'company' | 'credit'>('velocity');
  const fotoRef = useRef<HTMLInputElement>(null);
  const [fotoBusy, setFotoBusy] = useState(false);
  const [fotoMsg, setFotoMsg] = useState('');
  const puoFoto = !!currentUser && !isAdmin;
  const cambiaFoto = async (f: File | undefined) => {
    if (!f) return;
    setFotoBusy(true);
    setFotoMsg('');
    try {
      await setMyAvatar(await fileToAvatar(f, 256));
      setFotoMsg('Foto profilo aggiornata.');
    } catch (e) {
      setFotoMsg((e as Error).message);
    } finally {
      setFotoBusy(false);
    }
  };
  const copRef = useRef<HTMLInputElement>(null);
  const [copBusy, setCopBusy] = useState(false);
  const cambiaCopertina = async (f: File | undefined) => {
    if (!f) return;
    setCopBusy(true);
    setFotoMsg('');
    try {
      await setMyCover(await fileToCover(f));
      setFotoMsg('Copertina aggiornata.');
    } catch (e) {
      setFotoMsg((e as Error).message);
    } finally {
      setCopBusy(false);
    }
  };
  const togliCopertina = async () => {
    setCopBusy(true);
    setFotoMsg('');
    try {
      await setMyCover('');
      setFotoMsg('Copertina tolta.');
    } catch (e) {
      setFotoMsg((e as Error).message);
    } finally {
      setCopBusy(false);
    }
  };
  const togliFoto = async () => {
    setFotoBusy(true);
    setFotoMsg('');
    try {
      await setMyAvatar('');
      setFotoMsg('Foto profilo tolta.');
    } catch (e) {
      setFotoMsg((e as Error).message);
    } finally {
      setFotoBusy(false);
    }
  };

  if (!isOpen) return null;

  const isGuest = !currentUser;
  const isPrivate = currentUser?.customerType === 'privato';
  const isSuperAdmin = currentUser?.role === 'superadmin';

  const displayUser = currentUser || {
    id: 'guest',
    name: 'Visitatore',
    company: 'Nessun account connesso',
    email: 'Non autenticato',
    piva: '-',
    sdi: '-',
    customerType: 'privato' as const,
    role: 'user' as const,
    avatarInitials: 'VI',
  };

  const tabs: { id: 'velocity' | 'company' | 'credit'; domId: string; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'velocity', domId: 'tab-purchase-velocity', label: 'Panoramica Acquisti & Frequenza', icon: <Activity className="w-4 h-4" />, badge: 'Attivo' },
    { id: 'company', domId: 'tab-company-profile', label: isPrivate ? 'Dati Account & Spedizione' : 'Dati Azienda & Fatturazione', icon: isPrivate ? <User className="w-4 h-4" /> : <Building2 className="w-4 h-4" /> },
    { id: 'credit', domId: 'tab-credit-terms', label: 'Vantaggi & Condizioni', icon: <CreditCard className="w-4 h-4" /> },
  ];

  return (
    <div className="pf-wrap" onClick={onClose}>
      <section className="pf" role="dialog" aria-modal="true" aria-label="Il mio profilo" onClick={(e) => e.stopPropagation()}>
        <div className="pf-head">
          <h3>{currentUser ? 'Il mio profilo' : 'Profilo'}</h3>
          <button
            id="close-user-profile-modal-btn"
            type="button"
            onClick={onClose}
            className="pf-x"
            title="Chiudi pannello profilo"
            aria-label="Chiudi"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </div>

        <div className="pf-body">
          {/* Copertina del profilo (es. insegna o logo dell'attività) */}
          {puoFoto && (
            <div
              className={`pf-cover${currentUser?.coverUrl ? ' has' : ''}`}
              style={currentUser?.coverUrl ? { backgroundImage: `url("${currentUser.coverUrl}")` } : undefined}
            >
              {!currentUser?.coverUrl && (
                <p className="pf-cover-empty">Aggiungi una copertina: la foto della tua insegna o il logo della tua attività</p>
              )}
              <div className="pf-cover-btns">
                {currentUser?.coverUrl && !copBusy && (
                  <button type="button" onClick={togliCopertina}>Togli</button>
                )}
                <button type="button" disabled={copBusy} onClick={() => copRef.current?.click()}>
                  <ImagePlus className="w-4 h-4" />
                  {copBusy ? 'Salvo…' : currentUser?.coverUrl ? 'Cambia copertina' : 'Aggiungi copertina'}
                </button>
              </div>
              <input ref={copRef} type="file" accept="image/*" hidden onChange={(e) => { cambiaCopertina(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
          )}

          {/* Dati principali */}
          <div className={`pf-id${puoFoto ? ' over' : ''}`}>
            <button
              type="button"
              disabled={!puoFoto || fotoBusy}
              onClick={() => fotoRef.current?.click()}
              title={puoFoto ? 'Cambia la foto profilo' : undefined}
              aria-label={puoFoto ? 'Cambia la foto profilo' : 'Avatar'}
              className="pf-av"
            >
              {currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span>{displayUser.avatarInitials || displayUser.name.substring(0, 2).toUpperCase()}</span>
              )}
              {puoFoto && (
                <i className="pf-cam"><Camera className="w-3.5 h-3.5" /></i>
              )}
            </button>
            {puoFoto && (
              <input ref={fotoRef} type="file" accept="image/*" hidden onChange={(e) => { cambiaFoto(e.target.files?.[0]); e.target.value = ''; }} />
            )}
            <div className="pf-id-tx">
              <p className="pf-cat">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isSuperAdmin
                  ? '⚡ Amministratore'
                  : isPrivate
                  ? 'Cliente Registrato (Casalinghi & Casa)'
                  : 'Attività / Fornitore B2B'}
              </p>
              <h2>{displayUser.name}</h2>
              <p className="pf-meta">
                {displayUser.company && (
                  <>
                    <b>{displayUser.company}</b> ·{' '}
                  </>
                )}
                Email: {displayUser.email}
                {displayUser.piva && <> · P.IVA: {displayUser.piva}</>}
              </p>
            </div>
          </div>

          {puoFoto && (
            <div className="pf-acts">
              <button type="button" disabled={fotoBusy} onClick={() => fotoRef.current?.click()}>
                <Camera className="w-4 h-4" />
                {fotoBusy ? 'Salvo la foto…' : currentUser?.avatarUrl ? 'Cambia foto' : 'Aggiungi foto profilo'}
              </button>
              {currentUser?.avatarUrl && !fotoBusy && (
                <button type="button" onClick={togliFoto}>Togli foto</button>
              )}
            </div>
          )}
          {fotoMsg && <p className="pf-msg">{fotoMsg}</p>}

          {/* Schede */}
          <div className="pf-tabs" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                id={t.domId}
                type="button"
                role="tab"
                aria-selected={activeProfileTab === t.id}
                onClick={() => setActiveProfileTab(t.id)}
                className={activeProfileTab === t.id ? 'on' : ''}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.badge && <em>{t.badge}</em>}
              </button>
            ))}
          </div>

          <div className="pf-content">
            {activeProfileTab === 'velocity' && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="pf-stack">
                <div className="pf-specs three">
                  <div>
                    <small>Tipologia Profilo</small>
                    <b>{isPrivate ? 'Cliente Privato (Casa)' : isSuperAdmin ? 'Amministrazione' : 'Attività / Fornitore'}</b>
                    <span className="blu">Listino Scontato Applicato</span>
                  </div>
                  <div>
                    <small>Stato Account</small>
                    <b className="ok">Verificato & Attivo</b>
                    <span>Spedizioni Prioritarie</span>
                  </div>
                  <div>
                    <small>Sconto Fedeltà Registrati</small>
                    <b className="blu">-10% su tutto il catalogo</b>
                    <span>Automatico al carrello</span>
                  </div>
                </div>

                {/* Purchase Velocity AI Interactive Module */}
                <div className="pf-chart">
                  <PurchaseVelocityChart />
                </div>
              </motion.div>
            )}

            {activeProfileTab === 'company' && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="pf-stack">
                <div className="pf-specs two">
                  <div className="ic">
                    <i><User className="w-5 h-5" /></i>
                    <span className="tx">
                      <small>{isPrivate ? 'Nome e Cognome' : 'Referente Principale'}</small>
                      <b>{displayUser.name}</b>
                      <span>{isPrivate ? 'Acquisti Personali e Casalinghi' : 'Responsabile Acquisti & Forniture'}</span>
                    </span>
                  </div>

                  <div className="ic">
                    <i><Mail className="w-5 h-5" /></i>
                    <span className="tx">
                      <small>Email di Contatto</small>
                      <b>{displayUser.email}</b>
                      <span className="ok">Verificata per notifiche ordini</span>
                    </span>
                  </div>

                  {displayUser.piva && (
                    <div className="ic">
                      <i><FileText className="w-5 h-5" /></i>
                      <span className="tx">
                        <small>Dati Fiscali / P.IVA</small>
                        <b>P.IVA / CF: {displayUser.piva}</b>
                      </span>
                    </div>
                  )}

                  <div className="ic">
                    <i>{isPrivate ? <ShoppingBag className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}</i>
                    <span className="tx">
                      <small>{isPrivate ? 'Destinazione Principale' : 'Sede Attività'}</small>
                      <b>{displayUser.address || 'Italia'}</b>
                      <span>{displayUser.city || 'Consegna rapida espressa'}</span>
                    </span>
                  </div>
                </div>

                {/* Delivery Terms */}
                <div className="pf-dlv">
                  <i><Shield className="w-5 h-5" /></i>
                  <span>
                    <b>Condizioni Fornitura & Spedizione AURORA</b>
                    <small>Tutti i prodotti di detergenza, carta, igiene persona e casalinghi sono spediti con imballi anti-rottura protetti e tracciamento espresso h24.</small>
                  </span>
                </div>
              </motion.div>
            )}

            {activeProfileTab === 'credit' && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="pf-stack">
                <div className="pf-specs three">
                  <div>
                    <small>Sconto Registrato</small>
                    <b className="big ok">-10% Dedicato</b>
                    <span>Attivo su catalogo casalinghi</span>
                  </div>
                  <div>
                    <small>Spedizione</small>
                    <b className="big blu">Gratis su Roma</b>
                    <span>Roma città gratis 24/48h · provincia di Roma e resto del Lazio € 3,50 · Italia € 6,90 · esclusi sabato e domenica</span>
                  </div>
                  <div>
                    <small>Garanzia Reso</small>
                    <b className="big">30 Giorni</b>
                    <span>Sostituzione rapida prodotti</span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="pf-foot">
          {currentUser ? (
            <button
              id="profile-logout-btn"
              type="button"
              onClick={() => {
                logout();
                onClose();
              }}
              className="pf-btn gh out"
            >
              <LogOut className="w-[18px] h-[18px]" />
              <span>Esci</span>
            </button>
          ) : (
            <button
              id="profile-login-btn"
              type="button"
              onClick={() => {
                onClose();
                if (onOpenLogin) onOpenLogin();
              }}
              className="pf-btn gh"
            >
              <LogIn className="w-[18px] h-[18px]" />
              <span>Accedi / Registrati</span>
            </button>
          )}
          <button id="profile-footer-close-btn" type="button" onClick={onClose} className="pf-btn dark">
            Chiudi
          </button>
        </div>
      </section>
    </div>
  );
};
