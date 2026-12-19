import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useReglages } from './reglages';
import { accentDeTeinte } from './couleur';
import { Ico, type NomIcone } from './icones';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Jeu, MesChoix, Statut } from './types';
import { creerSauvegarde, nomFichierSauvegarde, noterExport } from './sauvegarde';
import { BlocPossede, Comparer, CourbePrix, imageFiche, LiensPrix, Similaires } from './fiche-extras';
import { useEtat, donneesBase } from './etat';
import { ANNEE_MIN } from '../scripts/tri.mjs';
import { BlocVerdict, Carnet } from './carnet';
import { a, compteARebours, dateParis, estDecouverte, euros, gid, libelleModes, libellePlateforme, lignePanier, prixDe, statutDe, STATUTS } from './logique';

/* ---------- Jaquette : chargement progressif, fond de secours tant que l'image n'est pas là ---------- */

function teinte(n: string) {
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
}

export function fondSecours(n: string) {
  const h = teinte(n);
  return `radial-gradient(circle at 25% 20%, hsla(${h},80%,55%,0.55), transparent 55%), radial-gradient(circle at 85% 90%, hsla(${(h + 140) % 360},80%,50%,0.5), transparent 55%), linear-gradient(135deg, #1a1d2b, #0d0f17)`;
}

export function Jaquette({ jeu, src, nom, className = '', priorite = false, titre = true, enfants }: { jeu?: Jeu; src?: string | null; nom?: string; className?: string; priorite?: boolean; titre?: boolean; enfants?: ReactNode }) {
  const { infoRawg } = useEtat();
  const url = src !== undefined ? src : jeu ? infoRawg(jeu)?.image ?? null : null;
  const libelle = nom ?? jeu?.n ?? '';
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState(false);
  useEffect(() => { setCharge(false); setErreur(false); }, [url]);
  return (
    <div className={`jaquette ${url && !erreur ? (charge ? 'chargee' : '') : 'vide'} ${className}`} style={{ background: fondSecours(libelle) }}>
      {(!url || erreur) && titre && <div className="secours">{libelle}</div>}
      {url && !erreur && (
        <img src={url} alt="" loading={priorite ? 'eager' : 'lazy'} decoding="async" className={charge ? 'charge' : ''} onLoad={() => setCharge(true)} onError={() => setErreur(true)} />
      )}
      <div className="voile" />
      {enfants}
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

/* ---------- Pastilles d'infos ---------- */

export function NiveauPastille({ jeu, t }: { jeu?: Jeu; t?: number }) {
  const n = jeu ? jeu.t : t ?? 0;
  const auto = jeu && estDecouverte(jeu) && !jeu.corr;
  return (
    <span className={`pastille ${n === 3 ? 'niveau-3' : n >= 2 ? 'rose' : ''} ${auto ? 'auto' : ''}`} title={auto ? 'Niveau déduit de la note RAWG' : undefined}>
      {donneesBase.niveaux[String(n)]}{auto ? ' · auto' : jeu?.corr ? ' ✎' : ''}
    </span>
  );
}

export function Metacritic({ jeu }: { jeu: Jeu }) {
  const { infoRawg } = useEtat();
  const r = infoRawg(jeu);
  if (!r) return null;
  if (r.metacritic) {
    const c = r.metacritic >= 85 ? 'meta-haut' : r.metacritic >= 70 ? '' : 'meta-bas';
    return <span className={`pastille meta ${c}`} title="Note de la presse (Metacritic), source RAWG">MC {r.metacritic} <small>RAWG</small></span>;
  }
  if (r.note) return <span className="pastille meta" title={`Note des joueurs RAWG, ${r.votes ?? '?'} votes`}>★ {r.note.toFixed(1)}/5 <small>RAWG</small></span>;
  return null;
}

/** Vidéos de gameplay du jeu sur YouTube (recherche, s'ouvre dans le navigateur) */
export const lienGameplay = (j: Jeu) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${j.n} gameplay PS5`)}`;

export function Pastilles({ jeu }: { jeu: Jeu }) {
  const { ctx } = useEtat();
  const enSolde = !!ctx.donnees.soldesPSStore.prix[jeu.n] && ctx.maintenant < new Date(ctx.donnees.soldesPSStore.finLe);
  return (
    <div className="ligne">
      {jeu.s === 'p' && <span className="pastille cyan">Ex-panier Amazon</span>}
      {jeu.s === 'r' && <span className="pastille">Référence</span>}
      {estDecouverte(jeu) && <span className="pastille auto">Découverte</span>}
      {jeu.y > 0 && jeu.y < ANNEE_MIN && <span className="pastille jaune" data-testid="vieux-jeu" title="Jeu sorti avant la PS4 : sur PS4/PS5, souvent seulement dans une compilation, en version PS2 ou avec PS Plus Premium. Certaines versions ne sont plus vendues : vérifie sur le PS Store.">Vieux jeu : vérifie le PS Store</span>}
      {enSolde && <span className="pastille jaune">Soldes</span>}
      {a(jeu.k, 'F') && <span className="pastille cyan">Gratuit</span>}
      {a(jeu.k, 'n') && <span className="pastille">Sans PS Plus</span>}
      {a(jeu.k, 'x') && <span className="pastille">PS Plus Extra</span>}
      {a(jeu.k, 'w') && <span className="pastille rose">Connexion obligatoire</span>}
    </div>
  );
}

export function LigneInfos({ jeu }: { jeu: Jeu }) {
  return (
    <div className="ligne petit" style={{ gap: 6 }}>
      {jeu.y > 0 && <span className="mono">{jeu.y}</span>}
      <span>· {donneesBase.genres[jeu.g] ?? jeu.g}</span>
      <span>· {libellePlateforme(jeu.p)}</span>
      <span>· {libelleModes(jeu.m)}</span>
    </div>
  );
}

export function AffichePrix({ jeu, compact = false }: { jeu: Jeu; compact?: boolean }) {
  const { ctx } = useEtat();
  const { principal, autres } = prixDe(ctx, jeu);
  if (!principal) return compact ? null : <div className="petit">Prix inconnu</div>;
  return (
    <div>
      <span className={`prix-principal ${principal.source === 'soldes' ? 'prix-solde' : ''}`}>{euros(principal.prix)}</span>{' '}
      <span className="petit">{principal.libelle}{principal.detail && !compact ? ` · ${principal.detail}` : ''}</span>
      {!compact && autres.length > 0 && (
        <div className="petit">Autres : {autres.map((o) => `${euros(o.prix)} (${o.libelle})`).join(' · ')}</div>
      )}
    </div>
  );
}

/* ---------- Statuts ---------- */

export const PRINCIPAUX: Statut[] = ['non', 'plustard', 'aie', 'veux'];
export const AUTRES: Statut[] = ['encours', 'fini', 'abandon', 'rejouer', 'vendre', 'prete'];
export const nomStatut = (s: Statut) => (s ? STATUTS[s as Exclude<Statut, ''>].label : 'Sans statut');

export function useChangerStatut() {
  const { ctx, definirStatut, notifier } = useEtat();
  return (jeu: Jeu, s: Statut) => {
    const avant = (ctx.choix[gid(jeu.n)]?.statut || '') as Statut;
    definirStatut(jeu, s);
    vibrer(10);
    notifier(jeu.n, nomStatut(s), { label: 'Annuler', faire: () => definirStatut(jeu, avant) });
  };
}

export function BoutonsStatut({ jeu, compact = false, tous = false }: { jeu: Jeu; compact?: boolean; tous?: boolean }) {
  const { ctx } = useEtat();
  const changer = useChangerStatut();
  const actuel = statutDe(ctx, jeu);
  const [plus, setPlus] = useState(false);
  const bouton = (s: Statut) => {
    const i = STATUTS[s as Exclude<Statut, ''>];
    const on = actuel === s;
    return (
      <button key={s} className={`btn mini ${on ? (s === 'non' ? 'actif-gris' : s === 'veux' ? 'actif' : 'actif-cyan') : 'gris'}`} aria-pressed={on} aria-label={i.label} title={i.label} onClick={() => changer(jeu, on ? '' : s)}>
        <Ico n={i.icone} taille={16} />{compact ? i.court : i.label}
      </button>
    );
  };
  const autreActif = AUTRES.includes(actuel);
  return (
    <div className="pile" style={{ gap: 6 }}>
      <div className={`statuts ${compact ? 'compact' : ''}`} role="group" aria-label={`Statut de ${jeu.n}`}>
        {PRINCIPAUX.map(bouton)}
      </div>
      {tous || plus || autreActif ? (
        <div className="plus-statuts" role="group" aria-label="Autres statuts">{AUTRES.map(bouton)}</div>
      ) : (
        <button className="btn mini gris" onClick={() => setPlus(true)} style={{ minHeight: 36 }}>En cours, fini, autres…</button>
      )}
    </div>
  );
}

export function ChampPrix({ jeu, libelle = 'Prix vu' }: { jeu: Jeu; libelle?: string }) {
  const { choix, definirPrix } = useEtat();
  const actuel = choix[gid(jeu.n)]?.prix;
  const [val, setVal] = useState(actuel != null ? String(actuel).replace('.', ',') : '');
  useEffect(() => { setVal(actuel != null ? String(actuel).replace('.', ',') : ''); }, [actuel]);
  const valider = () => {
    const t = val.trim().replace(',', '.').replace(/[^0-9.]/g, '');
    if (!t) return actuel != null && definirPrix(jeu, null);
    const n = Math.round(parseFloat(t) * 100) / 100;
    if (Number.isFinite(n) && n !== actuel) definirPrix(jeu, n);
  };
  return (
    <label className="champ-prix petit">
      {libelle}
      <input inputMode="decimal" placeholder="0,00" value={val} aria-label={`${libelle} pour ${jeu.n}`} onChange={(e) => setVal(e.target.value)} onBlur={valider} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      €
    </label>
  );
}

/* ---------- Fiche détaillée ---------- */

export function Segment<T extends string | number>({ valeur, options, changer, label }: { valeur: T | null | undefined; options: { v: T; l: string }[]; changer: (v: T | null) => void; label: string }) {
  return (
    <div className="segment" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} aria-pressed={valeur === o.v} onClick={() => changer(valeur === o.v ? null : o.v)}>{o.l}</button>
      ))}
    </div>
  );
}

export function Fiche({ jeu: jeuOuvert, fermer }: { jeu: Jeu; fermer: () => void }) {
  const { infoRawg, profil, ctx, modifierChoix, enleves, repecher, ajouterJeu, definirStatut, notifier } = useEtat();
  // Version à jour du jeu (après une correction de genre ou de niveau)
  const jeuListe = ctx.donnees.jeux.find((x) => x.n === jeuOuvert.n);
  const jeu = jeuListe ?? jeuOuvert;
  // Jeu trouvé par la recherche hors de ta liste : on l'y ajoute (repêché s'il avait été enlevé par le tri)
  const ajouterALaListe = (statut: Statut | '') => {
    if (enleves.some((e) => e.jeu.n === jeu.n)) repecher(jeu.n, true);
    else ajouterJeu({ ...jeu, src: 'perso' });
    if (statut) setTimeout(() => definirStatut(jeu, statut), 0);
    notifier('Ajouté à ta liste', statut ? `${jeu.n} · ${nomStatut(statut)}` : jeu.n);
  };
  const r = infoRawg(jeu);
  const c = ctx.choix[gid(jeu.n)] ?? {};
  const st = statutDe(ctx, jeu);
  const captures = r?.captures?.length ? [r.image, ...r.captures].filter(Boolean) as string[] : r?.image ? [r.image] : [];
  const g = profil.genres.find((x) => x.code === jeu.g);
  const amazon = lignePanier(ctx.donnees, jeu.n);
  const [tag, setTag] = useState('');
  const [autre, setAutre] = useState<Jeu | null>(null);
  const [note, setNote] = useState(c.note ?? '');
  const [cible, setCible] = useState(c.cible != null ? String(c.cible).replace('.', ',') : '');
  // La fiche prend la couleur de sa jaquette (réglage « Jaquette du moment »)
  const { r: reg, themeActif } = useReglages();
  const teinteFiche = reg.accent === 'auto' && r?.teinte != null ? accentDeTeinte(r.teinte, themeActif === 'clair') : null;
  const styleFiche = (teinteFiche ? { '--accent': teinteFiche.c, '--accent-texte': teinteFiche.texte } : {}) as CSSProperties;
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [fermer]);
  const tousTags = [...new Set(Object.values(ctx.choix).flatMap((x) => x.tags ?? []))];
  const ajouterTag = (t: string) => {
    const v = t.trim();
    if (!v || (c.tags ?? []).includes(v)) return;
    modifierChoix(jeu, { tags: [...(c.tags ?? []), v] });
    setTag('');
  };
  return createPortal(
    <div className="voile-modal" onClick={fermer} role="dialog" aria-modal="true" aria-label={`Fiche de ${jeu.n}`}>
      <motion.div className="modal modal-fiche" style={styleFiche} onClick={(e) => e.stopPropagation()} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        {r?.image && <div className="fiche-banniere" aria-hidden style={{ backgroundImage: `url(${JSON.stringify(r.image)})` }} />}
        <div className="poignee" aria-hidden />
        <div className="ligne entre" style={{ flexWrap: 'nowrap' }}>
          <h2 className="fiche-titre" style={{ margin: 0, color: 'var(--texte)', textTransform: 'none', letterSpacing: 0 }}>{jeu.n}</h2>
          <button className="btn icone gris" onClick={fermer} aria-label="Fermer la fiche"><Ico n="croix" /></button>
        </div>
        <div className="carrousel" style={{ margin: '10px 0' }}>
          {captures.length ? captures.map((u, i) => <Jaquette key={u} src={u} nom={`${jeu.n} ${i + 1}`} titre={false} />) : <Jaquette src={null} nom={jeu.n} />}
        </div>
        {captures.length > 1 && <p className="petit" style={{ margin: '0 0 8px' }}>{captures.length} images · glisse</p>}
        <div className="pile">
          <LigneInfos jeu={jeu} />
          <div className="ligne"><NiveauPastille jeu={jeu} /><Metacritic jeu={jeu} /><Pastilles jeu={jeu} /></div>
          <AffichePrix jeu={jeu} />
          {jeu.y > 0 && jeu.y < ANNEE_MIN && <p className="petit" style={{ margin: 0 }}>Sorti avant la PS4 ({jeu.y}) : sur PS4/PS5, souvent seulement dans une compilation, en version PS2 ou avec PS Plus Premium. Certaines versions ne sont plus vendues : vérifie sur le PS Store avant d'acheter.</p>}
          {jeu.d ? <p style={{ margin: 0 }}>{jeu.d}</p> : infoRawg(jeu)?.desc ? <p style={{ margin: 0 }}><span lang={infoRawg(jeu)!.descFr ? undefined : 'en'}>{infoRawg(jeu)!.desc}</span> <small className="petit">{infoRawg(jeu)!.descFr ? '(RAWG, traduit en français)' : '(RAWG, en anglais)'}</small></p> : null}
          {amazon?.w && <p className="petit" style={{ margin: 0 }}>Note de ton ancien panier Amazon : {amazon.w}</p>}
          {g && <p className="petit" style={{ margin: 0 }}>Tes choix · {g.label} : {g.veux} / {g.veux + g.non} gardés</p>}

          {jeuListe ? <BoutonsStatut jeu={jeu} tous /> : (
            <div className="panneau plat pile" data-testid="hors-liste">
              <b>Pas dans ta liste</b>
              <span className="petit">Données RAWG seulement. Ajoute-le pour le trier comme les autres.</span>
              <div className="ligne">
                <button className="btn mini rose" onClick={() => ajouterALaListe('veux')}>Ajouter · Je veux</button>
                <button className="btn mini gris" onClick={() => ajouterALaListe('aie')}>Ajouter · Je l'ai</button>
                <button className="btn mini gris" onClick={() => ajouterALaListe('')}>Ajouter seulement</button>
              </div>
            </div>
          )}
          <BlocVerdict jeu={jeu} />

          {st === 'veux' && (
            <div className="panneau plat pile">
              <b>Dans ton panier</b>
              <Segment label="Priorité" valeur={c.prio ?? null} changer={(v) => modifierChoix(jeu, { prio: v as 1 | 2 | 3 | null })} options={[{ v: 1, l: 'Vite' }, { v: 2, l: 'Normal' }, { v: 3, l: 'Un jour' }]} />
              <label className="champ-prix petit">
                J'achète sous
                <input inputMode="decimal" placeholder="0,00" value={cible} aria-label="Prix cible" onChange={(e) => setCible(e.target.value)} onBlur={() => { const n = parseFloat(cible.replace(',', '.')); modifierChoix(jeu, { cible: Number.isFinite(n) ? Math.round(n * 100) / 100 : null }); }} />
                €
              </label>
            </div>
          )}

          <ChampPrix jeu={jeu} />
          {c.prixVus && c.prixVus.length > 1 && <CourbePrix points={c.prixVus} />}
          <LiensPrix jeu={jeu} />
          <BlocPossede key={jeu.n + st} jeu={jeu} c={c} />
          <Carnet key={`carnet-${jeu.n}-${st}`} jeu={jeu} c={c} />

          <details className="repli">
            <summary>Ma note, support, collections</summary>
            <div className="pile">
              <div className="petit">Ma note</div>
              <div className="etoiles" role="group" aria-label="Ma note sur 10">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button key={n} className={c.perso && n <= c.perso ? 'on' : ''} aria-label={`${n} sur 10`} onClick={() => modifierChoix(jeu, { perso: c.perso === n ? null : n })}>{n}</button>
                ))}
              </div>
              <Segment label="Support" valeur={c.support ?? null} changer={(v) => modifierChoix(jeu, { support: v as 'physique' | 'numerique' | null })} options={[{ v: 'physique', l: 'Disque' }, { v: 'numerique', l: 'Numérique' }]} />
              <div className="petit">Collections</div>
              <div className="ligne">
                {(c.tags ?? []).map((t) => (
                  <button key={t} className="pastille cyan" onClick={() => modifierChoix(jeu, { tags: (c.tags ?? []).filter((x) => x !== t) })} aria-label={`Retirer ${t}`}>{t} ✕</button>
                ))}
              </div>
              <div className="ligne" style={{ flexWrap: 'nowrap' }}>
                <input className="champ" list="liste-tags" placeholder="Ajouter (ex. Avec Paul)" value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ajouterTag(tag)} aria-label="Nouvelle collection" />
                <button className="btn mini" onClick={() => ajouterTag(tag)}>Ajouter</button>
                <datalist id="liste-tags">{tousTags.map((t) => <option key={t} value={t} />)}</datalist>
              </div>
              <textarea className="champ" style={{ minHeight: 70, fontFamily: 'var(--corps)' }} placeholder="Remarque perso" value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => modifierChoix(jeu, { note: note.trim() || null })} aria-label="Remarque perso" />
              {(c.debut || c.fin) && (
                <p className="petit" style={{ margin: 0 }}>
                  {c.debut && `Commencé le ${new Date(c.debut).toLocaleDateString('fr-FR')}`}{c.debut && c.fin && ' · '}{c.fin && `Fini le ${new Date(c.fin).toLocaleDateString('fr-FR')}`}
                </p>
              )}
            </div>
          </details>

          <details className="repli">
            <summary>Corriger le genre ou le niveau{jeu.corr ? ' · corrigé' : ''}</summary>
            <div className="pile">
              <select className="champ" aria-label="Genre corrigé" value={jeu.g} onChange={(e) => modifierChoix(jeu, { corr: { ...c.corr, g: e.target.value } })}>
                {Object.entries(ctx.donnees.genres).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select className="champ" aria-label="Niveau corrigé" value={jeu.t} onChange={(e) => modifierChoix(jeu, { corr: { ...c.corr, t: Number(e.target.value) } })}>
                {[3, 2, 1, 0, -2, -1].map((n) => <option key={n} value={n}>{ctx.donnees.niveaux[String(n)]}</option>)}
              </select>
              {jeu.corr && <button className="btn mini gris" onClick={() => modifierChoix(jeu, { corr: undefined })}>Remettre comme avant</button>}
              <span className="petit">Ta correction est gardée dans ta sauvegarde. Le fichier de données ne change pas.</span>
            </div>
          </details>

          <Similaires jeu={jeu} ouvrir={(x) => setAutre(x)} />
          <Comparer jeu={jeu} />

          <div className="panneau plat petit pile" style={{ gap: 4 }}>
            <div className="ligne entre"><span>Metacritic (RAWG)</span><span className="mono">{r?.metacritic ?? '—'}</span></div>
            <div className="ligne entre"><span>Note des joueurs (RAWG)</span><span className="mono">{r?.note ? `${r.note.toFixed(1)}/5` : '—'}</span></div>
            <div className="ligne entre"><span>Sortie (RAWG)</span><span className="mono">{r?.released ? new Date(r.released).toLocaleDateString('fr-FR') : '—'}</span></div>
            {r?.duree ? <div className="ligne entre"><span>Durée moyenne (RAWG)</span><span className="mono">{r.duree} h</span></div> : null}
            {r?.age ? <div className="ligne entre"><span>Âge (ESRB, RAWG)</span><span>{r.age}</span></div> : null}
            {r?.devs?.length ? <div className="ligne entre"><span>Studio (RAWG)</span><span style={{ textAlign: 'right' }}>{r.devs.join(', ')}</span></div> : null}
            {r?.genres?.length ? <div className="ligne entre"><span>Genres (RAWG)</span><span style={{ textAlign: 'right' }}>{r.genres.join(', ')}</span></div> : null}
            {estDecouverte(jeu) && <span>Jeu ajouté depuis RAWG : niveau déduit de la note{r?.desc ? '' : ', pas encore de description'}.</span>}
          </div>

          <div className="grille4">
            <a className="btn" target="_blank" rel="noopener noreferrer" href={lienGameplay(jeu)} aria-label={`Voir le gameplay de ${jeu.n}`}>▶ Gameplay</a>
            <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://store.playstation.com/fr-fr/search/${encodeURIComponent(jeu.n)}`}>Store</a>
            {r?.slug ? <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://rawg.io/games/${r.slug}`}>RAWG</a> : <span />}
            <button className="btn" onClick={() => partager(jeu, r?.image, ctx.donnees.niveaux[String(jeu.t)], r?.metacritic ? `Metacritic ${r.metacritic}` : '', c.perso)} aria-label="Partager">⇪</button>
          </div>
          <CreditRawg />
        </div>
      </motion.div>
      {autre && <div onClick={(e) => e.stopPropagation()}><Fiche jeu={autre} fermer={() => setAutre(null)} /></div>}
    </div>,
    document.body,
  );
}

/** Partage une image de la fiche (sinon le texte, sinon télécharge l'image). */
async function partager(jeu: Jeu, image: string | null | undefined, niveau: string, note: string, perso: number | null | undefined) {
  const texte = `${jeu.n}${jeu.y ? ` (${jeu.y})` : ''}${jeu.d ? ` — ${jeu.d}` : ''}`;
  const url = `https://store.playstation.com/fr-fr/search/${encodeURIComponent(jeu.n)}`;
  const b = await imageFiche(jeu, image, niveau, note, perso).catch(() => null);
  const nom = `${gid(jeu.n)}.png`;
  if (b) {
    const f = new File([b], nom, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { navigator.share({ files: [f], title: jeu.n, text: texte }).catch(() => {}); return; }
    if (!navigator.share) {
      const u = URL.createObjectURL(b);
      const a = document.createElement('a');
      a.href = u; a.download = nom; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
      return;
    }
  }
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
      <span className="mono" style={{ color: 'var(--alerte)', fontSize: '1.25rem', fontWeight: 700 }}>{c.j} j {p(c.h)} h {p(c.m)} min {p(c.s)} s</span>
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
    try { p = navigator.clipboard?.writeText(texte) ?? null; } catch { p = null; }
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
        <p className="petit" style={{ margin: 0 }}>Le texte est sélectionné : appuie dessus puis « Copier ».</p>
        <textarea ref={ref} className="champ" readOnly value={texte} onFocus={(e) => e.currentTarget.select()} />
        <button className="btn" onClick={fermer}>Fermer</button>
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Téléchargement d'un fichier ---------- */

/** Enregistre la sauvegarde : sur iPhone, la feuille de partage propose « Enregistrer dans Fichiers ». */
export async function exporterSauvegarde(choix: MesChoix): Promise<boolean> {
  const nom = nomFichierSauvegarde();
  const texte = JSON.stringify(creerSauvegarde(choix), null, 1);
  try {
    const f = new File([texte], nom, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ files: [f], title: 'Sauvegarde Ta liste PS5' });
    } else telecharger(nom, texte, 'application/json');
    noterExport(localStorage);
    return true;
  } catch {
    return false; // partage annulé
  }
}

export function telecharger(nom: string, contenu: string, type: string) {
  const blob = new Blob([contenu], { type });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nom;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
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
              {t.action && <button className="btn mini rose" onClick={(e) => { e.stopPropagation(); t.action!.faire(); fermerToast(t.id); }}>{t.action.label}</button>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Blocs ---------- */

export function Section({ titre, children, className = '', action, icone }: { titre: string; children: ReactNode; className?: string; action?: ReactNode; icone?: NomIcone }) {
  return (
    <section className={`panneau ${className}`}>
      <div className="ligne entre" style={{ marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>{icone && <Ico n={icone} taille={18} className="ico-titre" />}{titre}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EtatVide({ icone, texte, children }: { icone: NomIcone; texte: string; children?: ReactNode }) {
  return (
    <div className="panneau vide-etat">
      <span className="gros-ico"><Ico n={icone} taille={34} /></span>
      <p style={{ margin: '0 0 8px' }}>{texte}</p>
      {children}
    </div>
  );
}

export function Barres({ donnees, max }: { donnees: { label: string; n: number }[]; max?: number }) {
  const m = max ?? Math.max(1, ...donnees.map((d) => d.n));
  return (
    <div className="barres">
      {donnees.map((d) => (
        <div className="b" key={d.label}>
          <span>{d.label}</span>
          <div className="barre cyan"><i style={{ width: `${(d.n / m) * 100}%` }} /></div>
          <span className="n">{d.n}</span>
        </div>
      ))}
    </div>
  );
}

export function vibrer(ms = 12) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try { navigator.vibrate(ms); } catch { /* l'iPhone ignore les vibrations */ }
  }
}
