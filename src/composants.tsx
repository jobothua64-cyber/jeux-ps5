import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Jeu, Statut } from './types';
import { useEtat, donnees } from './etat';
import { a, compteARebours, dateParis, euros, gid, libelleModes, libellePlateforme, prixDe } from './logique';

/* ---------- Jaquette avec chargement progressif et fond néon de secours ---------- */

function teinte(n: string) {
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
}

export function fondSecours(n: string) {
  const h = teinte(n);
  return `radial-gradient(circle at 25% 20%, hsla(${h},95%,60%,0.55), transparent 55%), radial-gradient(circle at 85% 90%, hsla(${(h + 140) % 360},95%,55%,0.5), transparent 55%), linear-gradient(135deg, #1a1430, #0b0916)`;
}

export function Jaquette({ jeu, src, nom, className = '', priorite = false, titre = true }: { jeu?: Jeu; src?: string | null; nom?: string; className?: string; priorite?: boolean; titre?: boolean }) {
  const { infoRawg } = useEtat();
  const url = src !== undefined ? src : jeu ? infoRawg(jeu)?.image ?? null : null;
  const libelle = nom ?? jeu?.n ?? '';
  const [charge, setCharge] = useState(false); // fond néon tant que l'image n'est pas là
  const [erreur, setErreur] = useState(false);
  useEffect(() => { setCharge(false); setErreur(false); }, [url]);
  return (
    <div className={`jaquette ${url && !erreur ? (charge ? "chargee" : "") : "vide"} ${className}`} style={{ background: fondSecours(libelle) }}>
      {(!url || erreur) && titre && <div className="secours">{libelle}</div>}
      {url && !erreur && (
        <img
          src={url}
          alt={`Image de ${libelle}`}
          loading={priorite ? 'eager' : 'lazy'}
          decoding="async"
          className={charge ? 'charge' : ''}
          onLoad={() => setCharge(true)}
          onError={() => setErreur(true)}
        />
      )}
      <div className="voile" />
    </div>
  );
}

export function CreditRawg() {
  return (
    <p className="credit">
      <a href="https://rawg.io" target="_blank" rel="noopener noreferrer">Jaquettes, captures et données : RAWG</a>
    </p>
  );
}

/* ---------- Infos de jeu ---------- */

export function Metacritic({ jeu }: { jeu: Jeu }) {
  const { infoRawg } = useEtat();
  const m = infoRawg(jeu)?.metacritic;
  if (!m) return null;
  const c = m >= 85 ? 'meta-haut' : m >= 70 ? 'meta-moyen' : 'meta-bas';
  return <span className={`pastille meta ${c}`} title="Note Metacritic, source RAWG">MC {m} <small>RAWG</small></span>;
}

export function NiveauPastille({ t }: { t: number }) {
  return <span className={`pastille ${t === 3 ? 'niveau-3' : t >= 2 ? 'rose' : ''}`}>{donnees.niveaux[String(t)]}</span>;
}

export function Pastilles({ jeu }: { jeu: Jeu }) {
  const { ctx } = useEtat();
  const enSolde = !!ctx.donnees.soldesPSStore.prix[jeu.n] && ctx.maintenant < new Date(ctx.donnees.soldesPSStore.finLe);
  return (
    <div className="ligne">
      {jeu.s === 'p' && <span className="pastille cyan">Dans ton panier</span>}
      {jeu.s === 'r' && <span className="pastille">Une de tes références</span>}
      {enSolde && <span className="pastille jaune">En soldes PS Store</span>}
      {a(jeu.k, 'F') && <span className="pastille cyan">Gratuit</span>}
      {a(jeu.k, 'n') && <span className="pastille">Sans PS Plus</span>}
      {a(jeu.k, 'x') && <span className="pastille">PS Plus Extra</span>}
      {a(jeu.k, 'w') && <span className="pastille rose">Connexion obligatoire</span>}
    </div>
  );
}

export function LigneInfos({ jeu }: { jeu: Jeu }) {
  return (
    <div className="ligne petit">
      <span className="mono">{jeu.y}</span>
      <span>·</span>
      <span>{donnees.genres[jeu.g] ?? jeu.g}</span>
      <span>·</span>
      <span>{libellePlateforme(jeu.p)}</span>
      <span>·</span>
      <span>{libelleModes(jeu.m)}</span>
    </div>
  );
}

export function AffichePrix({ jeu, compact = false }: { jeu: Jeu; compact?: boolean }) {
  const { ctx } = useEtat();
  const { principal, autres } = prixDe(ctx, jeu);
  if (!principal) return <div className="petit">Prix inconnu</div>;
  return (
    <div>
      <span className={`prix-principal ${principal.source === 'soldes' ? 'prix-solde' : ''}`}>{euros(principal.prix)}</span>{' '}
      <span className="petit">{principal.libelle}{principal.detail ? ` · ${principal.detail}` : ''}</span>
      {!compact && autres.length > 0 && (
        <div className="petit">
          Autres prix : {autres.map((o) => `${euros(o.prix)} (${o.libelle}${o.detail ? ', ' + o.detail : ''})`).join(' · ')}
        </div>
      )}
    </div>
  );
}

export const STATUTS_BOUTONS: { s: Statut; label: string; court: string }[] = [
  { s: 'non', label: 'Je prends pas', court: 'Non' },
  { s: 'aie', label: "Je l'ai", court: "L'ai" },
  { s: 'fini', label: 'Fini', court: 'Fini' },
  { s: 'veux', label: 'Je veux', court: 'Veux' },
];

export const LIBELLE_STATUT: Record<string, string> = { veux: 'Je veux', aie: "Je l'ai", fini: 'Fini', non: 'Écarté', '': 'Sans statut' };

export function BoutonsStatut({ jeu, compact = false }: { jeu: Jeu; compact?: boolean }) {
  const { ctx, definirStatut, notifier } = useEtat();
  const st = ctx.choix[gid(jeu.n)]?.statut ?? '';
  const possede = ctx.donnees.dejaAMoi.includes(jeu.n);
  const actuel: Statut = possede ? (st === 'fini' ? 'fini' : 'aie') : (st as Statut);
  const changer = (s: Statut) => {
    const avant = (st || '') as Statut;
    definirStatut(jeu, s);
    vibrer(10);
    notifier(jeu.n, LIBELLE_STATUT[s], { label: 'Annuler', faire: () => definirStatut(jeu, avant) });
  };
  return (
    <div className={`statuts ${compact ? 'compact' : ''}`} role="group" aria-label={`Statut de ${jeu.n}`}>
      {STATUTS_BOUTONS.map((b) => (
        <button
          key={b.s}
          className={`btn mini ${actuel === b.s ? (b.s === 'non' ? 'actif-gris' : b.s === 'veux' ? 'actif' : 'actif-cyan') : 'gris'}`}
          aria-pressed={actuel === b.s}
          onClick={() => changer(actuel === b.s ? '' : b.s)}
        >
          {compact ? b.court : b.label}
        </button>
      ))}
    </div>
  );
}

export function ChampPrix({ jeu }: { jeu: Jeu }) {
  const { choix, definirPrix } = useEtat();
  const actuel = choix[gid(jeu.n)]?.prix;
  const [val, setVal] = useState(actuel != null ? String(actuel).replace('.', ',') : '');
  useEffect(() => { setVal(actuel != null ? String(actuel).replace('.', ',') : ''); }, [actuel]);
  const valider = () => {
    const t = val.trim().replace(',', '.').replace(/[^0-9.]/g, '');
    if (!t) return definirPrix(jeu, null);
    const n = Math.round(parseFloat(t) * 100) / 100;
    if (Number.isFinite(n)) definirPrix(jeu, n);
  };
  return (
    <label className="champ-prix petit">
      Prix vu
      <input
        inputMode="decimal"
        placeholder="0,00"
        value={val}
        aria-label={`Prix vu pour ${jeu.n}`}
        onChange={(e) => setVal(e.target.value)}
        onBlur={valider}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      />
      €
    </label>
  );
}

/* ---------- Fiche détaillée ---------- */

export function Fiche({ jeu, fermer }: { jeu: Jeu; fermer: () => void }) {
  const { infoRawg, profil } = useEtat();
  const r = infoRawg(jeu);
  const captures = r?.captures?.length ? r.captures : r?.image ? [r.image] : [];
  const g = profil.genres.find((x) => x.code === jeu.g);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [fermer]);
  return createPortal(
    <div className="voile-modal" onClick={fermer} role="dialog" aria-modal="true" aria-label={`Fiche de ${jeu.n}`}>
      <motion.div className="modal" onClick={(e) => e.stopPropagation()} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <div className="ligne entre">
          <h2 style={{ margin: 0 }}>{jeu.n}</h2>
          <button className="btn mini gris" onClick={fermer} aria-label="Fermer la fiche">Fermer</button>
        </div>
        {captures.length > 1 && <p className="petit" style={{ margin: '8px 0 0' }}>{captures.length} images · fais glisser</p>}
        <div className="carrousel" style={{ margin: '8px 0 12px' }}>
          {captures.length ? (
            captures.map((c, i) => <Jaquette key={c} src={c} nom={`${jeu.n} — capture ${i + 1}`} titre={false} />)
          ) : (
            <Jaquette src={null} nom={jeu.n} />
          )}
        </div>
        <div className="pile">
          <LigneInfos jeu={jeu} />
          <div className="ligne"><NiveauPastille t={jeu.t} /><Metacritic jeu={jeu} /><Pastilles jeu={jeu} /></div>
          <AffichePrix jeu={jeu} />
          <p style={{ margin: 0 }}>{jeu.d}</p>
          {g && <p className="petit" style={{ margin: 0 }}>Tes choix · {g.label} : {g.veux} / {g.veux + g.non} gardés</p>}
          <div className="panneau">
            <div className="ligne entre">
              <span>Metacritic (RAWG)</span>
              <span className="mono">{r?.metacritic ?? '—'}</span>
            </div>
            <div className="ligne entre">
              <span>Date de sortie (RAWG)</span>
              <span className="mono">{r?.released ? new Date(r.released).toLocaleDateString('fr-FR') : '—'}</span>
            </div>
            {!r && <p className="petit" style={{ margin: '6px 0 0' }}>Pas encore d’infos RAWG pour ce jeu.</p>}
          </div>
          <div className="grille3">
            <a className="btn rose" target="_blank" rel="noopener noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(jeu.n + ' bande annonce')}`}>Vidéo</a>
            <a className="btn cyan" target="_blank" rel="noopener noreferrer" href={`https://store.playstation.com/fr-fr/search/${encodeURIComponent(jeu.n)}`}>PS Store</a>
            <button className="btn" onClick={() => partager(jeu)}>Partager</button>
          </div>
          <BoutonsStatut jeu={jeu} />
          <ChampPrix jeu={jeu} />
          <CreditRawg />
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}

function partager(jeu: Jeu) {
  const texte = `${jeu.n} (${jeu.y}) — ${jeu.d}`;
  const url = `https://store.playstation.com/fr-fr/search/${encodeURIComponent(jeu.n)}`;
  if (navigator.share) navigator.share({ title: jeu.n, text: texte, url }).catch(() => {});
  else navigator.clipboard?.writeText(`${texte}\n${url}`).catch(() => {});
}

/* ---------- Compte à rebours (heure de Paris) ---------- */

export function CompteARebours({ finLe }: { finLe: string }) {
  const [m, setM] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setM(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const c = compteARebours(finLe, m);
  if (c.fini) return <span>Les soldes sont finies.</span>;
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <span>
      <span className="mono" style={{ color: 'var(--jaune)', fontSize: '1.3rem' }}>
        {c.j} j {p(c.h)} h {p(c.m)} min {p(c.s)} s
      </span>
      <br />
      <span className="petit">Fin le {dateParis(finLe)}, heure de Paris</span>
    </span>
  );
}

/* ---------- Copier (écrit dans le clic, sinon texte sélectionné) ---------- */

export function useCopier() {
  const { notifier } = useEtat();
  const [secours, setSecours] = useState<string | null>(null);
  const copier = (texte: string, ok: string) => {
    let p: Promise<void> | null = null;
    try {
      p = navigator.clipboard?.writeText(texte) ?? null;
    } catch {
      p = null;
    }
    if (!p) return setSecours(texte);
    p.then(() => notifier('Copié', ok)).catch(() => setSecours(texte));
  };
  const modal = secours != null ? <TexteACopier texte={secours} fermer={() => setSecours(null)} /> : null;
  return { copier, modal };
}

export function TexteACopier({ texte, fermer }: { texte: string; fermer: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  return createPortal(
    <div className="voile-modal" role="dialog" aria-modal="true" aria-label="Texte à copier">
      <div className="modal pile">
        <h2>Copie à la main</h2>
        <p className="petit" style={{ margin: 0 }}>La copie automatique n’a pas marché. Le texte est sélectionné : appuie dessus puis « Copier ».</p>
        <textarea ref={ref} className="champ" readOnly value={texte} onFocus={(e) => e.currentTarget.select()} />
        <button className="btn" onClick={fermer}>Fermer</button>
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Notifications ---------- */

export function Toasts() {
  const { toasts, fermerToast } = useEtat();
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} className="toast" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} onClick={() => fermerToast(t.id)}>
            <div className="ligne entre" style={{ flexWrap: 'nowrap' }}>
              <span><b>{t.titre}</b> · {t.texte}</span>
              {t.action && (
                <button className="btn mini rose" onClick={(e) => { e.stopPropagation(); t.action!.faire(); fermerToast(t.id); }}>{t.action.label}</button>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Section({ titre, children, className = '' }: { titre: string; children: ReactNode; className?: string }) {
  return (
    <section className={`panneau ${className}`}>
      <h2>{titre}</h2>
      {children}
    </section>
  );
}

export function vibrer(ms = 12) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try { navigator.vibrate(ms); } catch { /* rien */ }
  }
}
