import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useEtat } from '../etat';
import { AffichePrix, BoutonsStatut, ChampPrix, CreditRawg, EtatVide, Fiche, Jaquette, LigneInfos, Metacritic, NiveauPastille, Pastilles, lienGameplay, nomStatut, useChangerStatut } from '../composants';
import { compareNom, compteurs, dansOnglet, estDecouverte, filtreOk, GENRES_DETAIL, genresDetail, gid, jeuxAimes, MODES, noteSur100, ONGLETS, prixNombre, similaires, statutDe, STATUTS, type Onglet } from '../logique';
import type { Jeu, Statut } from '../types';
import { AjoutJeu } from './AjoutJeu';
import { Ico } from '../icones';

const TRIS = [
  { id: 'meilleurs', label: 'Les meilleurs' },
  { id: 'note', label: 'Note' },
  { id: 'moins', label: 'Prix ↑' },
  { id: 'plus', label: 'Prix ↓' },
  { id: 'categorie', label: 'Catégorie' },
  { id: 'recents', label: 'Année' },
  { id: 'duree', label: 'Durée' },
  { id: 'az', label: 'A → Z' },
  { id: 'modifies', label: 'Changés' },
] as const;
const NOTES_MIN = [80, 90] as const;
const PRIX_MAX = [10, 20, 30] as const;
type Tri = (typeof TRIS)[number]['id'];
type Vue = 'rangees' | 'grille' | 'lignes' | 'grandes';

const CLE_REGLAGES = 'ta-liste-ps5:reglages-liste';
interface Reglages { onglet: Onglet; genre: string; gd: string; mode: string; sansPlus: boolean; depuis2020: boolean; tri: Tri; vue: Vue; origine: '' | 'miens' | 'decouvertes'; tag: string; noteMin: number; prixMax: number }
const DEFAUT: Reglages = { onglet: 'veux', genre: '', gd: '', mode: '', sansPlus: false, depuis2020: false, tri: 'meilleurs', vue: 'rangees', origine: '', tag: '', noteMin: 0, prixMax: 0 };

function lireReglages(): Reglages {
  try {
    const r = { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE_REGLAGES) || '{}') } as Reglages;
    if (!ONGLETS.some((o) => o.id === r.onglet)) r.onglet = 'veux';
    if (!['rangees', 'grille', 'lignes', 'grandes'].includes(r.vue)) r.vue = 'rangees';
    // 19/12/2026 : les rangées par genre deviennent l'affichage de départ (une seule fois)
    if (!localStorage.getItem(CLE_REGLAGES + ':rangees')) { localStorage.setItem(CLE_REGLAGES + ':rangees', '1'); r.vue = 'rangees'; }
    if (!GENRES_DETAIL.some((g) => g.id === r.gd)) r.gd = '';
    if (!TRIS.some((t) => t.id === r.tri)) r.tri = 'meilleurs';
    return r;
  } catch { return DEFAUT; }
}

const normalise = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PAS = 36;

export function MaListe() {
  const { ctx, choix, modifierPlusieurs, notifier, infoRawg } = useEtat();
  // Mode « corriger en lot » : toucher un jeu le choisit au lieu d'ouvrir sa fiche
  const [lot, setLot] = useState<Set<string> | null>(null);
  const [ajout, setAjout] = useState(false);
  const ouvrir = (j: Jeu) => {
    if (!lot) { setFiche(j); return; }
    const n = new Set(lot);
    if (n.has(j.n)) n.delete(j.n); else n.add(j.n);
    setLot(n);
  };
  const sel = (j: Jeu) => (lot?.has(j.n) ? ' selection' : '');
  const appliquerLot = (p: Parameters<typeof modifierPlusieurs>[1], quoi: string) => {
    if (!lot?.size) return;
    const jeux = ctx.donnees.jeux.filter((j) => lot.has(j.n));
    modifierPlusieurs(jeux, p);
    notifier('Modifié', `${quoi} sur ${jeux.length} jeu(x) · Ctrl+Z ou « Annuler » sur l’accueil pour revenir`);
  };
  const changerStatut = useChangerStatut();
  const [r, setR] = useState<Reglages>(lireReglages);
  const maj = (p: Partial<Reglages>) => setR((v) => ({ ...v, ...p }));
  useEffect(() => { localStorage.setItem(CLE_REGLAGES, JSON.stringify(r)); }, [r]);
  const [recherche, setRecherche] = useState('');
  const rech = useDeferredValue(recherche);
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [limite, setLimite] = useState(PAS);
  const [hautVisible, setHautVisible] = useState(false);
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const sentinelle = useRef<HTMLDivElement>(null);

  const c = useMemo(() => compteurs(ctx), [ctx]);
  const enRecherche = !!rech.trim();
  const tags = useMemo(() => [...new Set(Object.values(choix).flatMap((x) => x.tags ?? []))].sort(), [choix]);

  // Tous les filtres sauf la catégorie : sert aussi à compter les jeux de chaque catégorie
  const avantGenre = useMemo(() => {
    const q = normalise(rech.trim());
    return ctx.donnees.jeux.filter((j) => {
      // « Sans PS Plus » et « Depuis 2020 » restent actifs pendant la recherche
      if (!filtreOk(j, { sansPlus: r.sansPlus, depuis2020: r.depuis2020 })) return false;
      if (q) return normalise(j.n).includes(q); // la recherche fouille tous les jeux, quel que soit l'onglet
      if (!dansOnglet(ctx, j, r.onglet)) return false;
      if (r.noteMin && noteSur100(j) < r.noteMin) return false;
      if (r.prixMax) { const p = prixNombre(ctx, j); if (p == null || p > r.prixMax) return false; }
      if (r.mode && !j.m.includes(r.mode)) return false;
      if (r.origine === 'miens' && estDecouverte(j)) return false;
      if (r.origine === 'decouvertes' && !estDecouverte(j)) return false;
      if (r.tag && !(choix[gid(j.n)]?.tags ?? []).includes(r.tag)) return false;
      return true;
    });
  }, [ctx, rech, r.onglet, r.noteMin, r.prixMax, r.mode, r.origine, r.tag, r.sansPlus, r.depuis2020, choix]); // eslint-disable-line react-hooks/exhaustive-deps
  const parGenre = useMemo(() => {
    const n: Record<string, number> = {};
    for (const j of avantGenre) n[j.g] = (n[j.g] ?? 0) + 1;
    return n;
  }, [avantGenre]);

  const liste = useMemo(() => {
    const l = avantGenre.filter((j) => enRecherche || ((!r.genre || j.g === r.genre) && (!r.gd || genresDetail(j, infoRawg(j)?.genres ?? []).includes(r.gd))));
    const px = (j: Jeu) => prixNombre(ctx, j);
    const duree = (j: Jeu) => infoRawg(j)?.duree ?? null;
    const ordreGenre = Object.keys(ctx.donnees.genres);
    const parPrix = (sens: 1 | -1) => (x: Jeu, y: Jeu) => {
      const a1 = px(x), b1 = px(y);
      if (a1 == null && b1 == null) return compareNom(x.n, y.n);
      if (a1 == null) return 1;
      if (b1 == null) return -1;
      return sens * (a1 - b1) || compareNom(x.n, y.n);
    };
    const maj_ = (j: Jeu) => choix[gid(j.n)]?.maj ?? '';
    const f: Record<Tri, (x: Jeu, y: Jeu) => number> = {
      meilleurs: (x, y) => Number(!!estDecouverte(x)) - Number(!!estDecouverte(y)) || y.t - x.t || noteSur100(y) - noteSur100(x) || y.y - x.y || compareNom(x.n, y.n),
      note: (x, y) => noteSur100(y) - noteSur100(x) || y.t - x.t || compareNom(x.n, y.n),
      categorie: (x, y) => ordreGenre.indexOf(x.g) - ordreGenre.indexOf(y.g) || y.t - x.t || noteSur100(y) - noteSur100(x) || compareNom(x.n, y.n),
      duree: (x, y) => {
        const a1 = duree(x), b1 = duree(y);
        if (a1 == null || b1 == null) return a1 == null && b1 == null ? compareNom(x.n, y.n) : a1 == null ? 1 : -1;
        return a1 - b1 || compareNom(x.n, y.n);
      },
      moins: parPrix(1),
      plus: parPrix(-1),
      recents: (x, y) => y.y - x.y || y.t - x.t || compareNom(x.n, y.n),
      modifies: (x, y) => maj_(y).localeCompare(maj_(x)) || compareNom(x.n, y.n),
      az: (x, y) => compareNom(x.n, y.n),
    };
    return l.sort(f[r.tri]);
  }, [avantGenre, ctx, r.genre, r.gd, r.tri, enRecherche, choix, infoRawg]);

  // Rangées : un genre détaillé par rangée (un jeu peut être dans plusieurs), plus « Parce que tu aimes… »
  const enRangees = r.vue === 'rangees' && !enRecherche && !r.gd;
  const rangees = useMemo(() => {
    if (!enRangees) return [];
    const par = new Map<string, Jeu[]>();
    for (const j of liste) for (const g of genresDetail(j, infoRawg(j)?.genres ?? [])) par.set(g, [...(par.get(g) ?? []), j]);
    return GENRES_DETAIL.filter((g) => par.get(g.id)?.length).map((g) => ({ ...g, jeux: par.get(g.id)! }));
  }, [enRangees, liste, infoRawg]);
  const aimes = useMemo(() => {
    if (!enRangees || r.onglet === 'non') return [];
    return jeuxAimes(ctx, 3)
      .map((j) => ({ j, l: similaires(ctx, j, (x) => infoRawg(x)?.genres ?? [], 14) }))
      .filter((x) => x.l.length >= 3);
  }, [enRangees, r.onglet, ctx, infoRawg]);
  const [simDe, setSimDe] = useState<Jeu | null>(null);
  const listeSim = useMemo(() => (simDe ? similaires(ctx, simDe, (x) => infoRawg(x)?.genres ?? [], 14) : []), [simDe, ctx, infoRawg]);

  const tuileRangee = (j: Jeu) => {
    const st = statutDe(ctx, j);
    return (
      <article key={j.n} className={`panneau tuile${sel(j)}`} data-testid="tuile-rangee" onClick={() => ouvrir(j)} role="button" tabIndex={0} aria-label={j.n} onKeyDown={(e) => e.key === 'Enter' && ouvrir(j)}>
        <Jaquette jeu={j} titre={false} enfants={<>
          {st && <span className="coin pastille" style={{ background: 'rgba(0,0,0,.6)', color: '#fff', borderColor: 'transparent' }}><Ico n={STATUTS[st as Exclude<Statut, ''>].icone} taille={14} /></span>}
          <div className="bas"><b>{j.n}</b><span className="petit" style={{ color: '#ddd' }}>{j.y || ''}</span></div>
        </>} />
      </article>
    );
  };
  const rangee = (cle: string, titre: ReactNode, jeux: Jeu[], toutVoir?: () => void) => (
    <section key={cle} aria-label={typeof titre === 'string' ? titre : undefined} data-testid="rangee">
      <div className="rangee-titre">
        <h2>{titre} <span className="chiffre">{jeux.length}</span></h2>
        {toutVoir && jeux.length > 12 && <button className="btn mini gris" onClick={toutVoir}>Tout voir</button>}
      </div>
      <div className="rangee">{jeux.slice(0, 24).map(tuileRangee)}</div>
    </section>
  );

  useEffect(() => { setLimite(PAS); }, [r, rech]);

  useEffect(() => {
    const el = sentinelle.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) setLimite((n) => n + PAS); }, { rootMargin: '800px' });
    o.observe(el);
    return () => o.disconnect();
  }, [liste.length, limite]);

  useEffect(() => {
    const f = () => setHautVisible(window.scrollY > 900);
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  const filtresActifs = [r.mode, r.depuis2020, r.origine, r.tag].filter(Boolean).length;
  const nbVisibles = [r.genre, r.noteMin, r.prixMax, r.sansPlus].filter(Boolean).length + filtresActifs;
  const statutVisible = (j: Jeu) => {
    const st = statutDe(ctx, j);
    return enRecherche && st ? <b style={{ color: 'var(--oui)' }}> · {nomStatut(st)}</b> : null;
  };
  const remettre = (j: Jeu) => r.onglet === 'non' && !enRecherche && (
    <button className="btn mini rose" onClick={() => changerStatut(j, '')}>Remettre en jeu</button>
  );

  const carte = (j: Jeu, st: Statut) => {
          if (r.vue === 'grille') {
            return (
              <article key={j.n} className={`panneau tuile${sel(j)}`} data-testid="carte-jeu" onClick={() => ouvrir(j)} role="button" tabIndex={0} aria-label={j.n} aria-pressed={lot ? lot.has(j.n) : undefined} onKeyDown={(e) => e.key === 'Enter' && ouvrir(j)}>
                <Jaquette jeu={j} titre={false} enfants={<>
                  {st && <span className="coin pastille" style={{ background: 'rgba(0,0,0,.6)', color: '#fff', borderColor: 'transparent' }}><Ico n={STATUTS[st as Exclude<Statut, ''>].icone} taille={14} /></span>}
                  <div className="bas"><h3 style={{ margin: 0, fontSize: '0.86rem' }}>{j.n}</h3><span className="petit" style={{ color: '#ddd' }}>{j.y || ''}</span></div>
                </>} />
              </article>
            );
          }
          if (r.vue === 'lignes') {
            return (
              <article key={j.n} className={`panneau ligne-jeu${sel(j)}`} data-testid="carte-jeu">
                <div onClick={() => ouvrir(j)} role="button" tabIndex={0} aria-label={lot ? `Choisir ${j.n}` : `Ouvrir la fiche de ${j.n}`} onKeyDown={(e) => e.key === 'Enter' && ouvrir(j)}>
                  <Jaquette jeu={j} />
                </div>
                <div className="pile" style={{ gap: 6, minWidth: 0 }}>
                  <h3 onClick={() => ouvrir(j)}>{j.n}</h3>
                  <div className="petit"><span className="mono">{j.y || ''}</span> · {ctx.donnees.genres[j.g]}{statutVisible(j)}</div>
                  <div className="ligne"><NiveauPastille jeu={j} /><Metacritic jeu={j} /></div>
                  <AffichePrix jeu={j} compact />
                  <BoutonsStatut jeu={j} compact />
                  <div className="ligne" style={{ gap: 6 }}>
                    <a className="btn mini gris" href={lienGameplay(j)} target="_blank" rel="noopener noreferrer" aria-label={`Voir le gameplay de ${j.n}`}>▶ Gameplay</a>
                    <button className="btn mini gris" onClick={() => setSimDe(j)} aria-label={`Jeux similaires à ${j.n}`}>≈ Similaires</button>
                  </div>
                  <div className="ligne entre"><ChampPrix jeu={j} />{remettre(j)}</div>
                </div>
              </article>
            );
          }
          return (
            <article key={j.n} className={`panneau carte-jeu${sel(j)}`} data-testid="carte-jeu">
              <button onClick={() => ouvrir(j)} style={{ all: 'unset', display: 'block', width: '100%', cursor: 'pointer' }} aria-label={`Ouvrir la fiche de ${j.n}`}>
                <Jaquette jeu={j} titre={false} />
              </button>
              <div className="corps">
                <h3 style={{ margin: 0 }}>{j.n}</h3>
                <LigneInfos jeu={j} />
                <div className="ligne"><NiveauPastille jeu={j} /><Metacritic jeu={j} /><Pastilles jeu={j} /></div>
                <AffichePrix jeu={j} />
                {j.d && <p className="petit" style={{ margin: 0 }}>{j.d}</p>}
                <BoutonsStatut jeu={j} />
                <div className="ligne"><a className="btn mini gris" href={lienGameplay(j)} target="_blank" rel="noopener noreferrer" aria-label={`Voir le gameplay de ${j.n}`}>▶ Gameplay</a><button className="btn mini gris" onClick={() => setSimDe(j)} aria-label={`Jeux similaires à ${j.n}`}>≈ Similaires</button></div>
                <div className="ligne entre"><ChampPrix jeu={j} />{remettre(j)}</div>
              </div>
            </article>
          );
  };

  return (
    <div className="ecran">
      <div className="entete-collant">
        <div className="ligne entre" style={{ flexWrap: 'nowrap' }}>
          <h1 className="titre-neon" style={{ fontSize: '1.45rem' }}>Ma liste</h1>
          <div className="segment" role="group" aria-label="Affichage" style={{ flex: 'none' }}>
            {([['rangees', 'rangees', 'Rangées par genre'], ['grille', 'collection', 'Grille'], ['lignes', 'liste', 'Lignes'], ['grandes', 'cartes', 'Grandes cartes']] as const).map(([v, i, l]) => (
              <button key={v} aria-pressed={r.vue === v} aria-label={l} title={l} onClick={() => maj({ vue: v, gd: '' })} style={{ padding: '0 10px' }}><Ico n={i} taille={18} /></button>
            ))}
          </div>
        </div>
        <div className="onglets-liste" role="tablist" aria-label="Onglets de ma liste">
          {ONGLETS.map((o) => (
            <button key={o.id} role="tab" aria-selected={r.onglet === o.id} className={`btn ${r.onglet === o.id ? 'actif' : 'gris'}`} onClick={() => { maj({ onglet: o.id }); window.scrollTo(0, 0); }}>
              {o.label} <span className="chiffre">{c[o.id]}</span>
            </button>
          ))}
        </div>
        <div className="ligne" style={{ flexWrap: 'nowrap' }}>
          <input className="champ" type="search" placeholder="Chercher dans tous les jeux" aria-label="Chercher un jeu" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
          <button className={`btn mini ${filtresActifs ? 'actif-cyan' : 'gris'}`} onClick={() => setFiltresOuverts((v) => !v)} aria-expanded={filtresOuverts}>Plus{filtresActifs ? ` ${filtresActifs}` : ''}</button>
          <button className={`btn mini ${lot ? 'actif' : 'gris'}`} onClick={() => setLot(lot ? null : new Set())} aria-pressed={!!lot} title="Choisir plusieurs jeux">Lot</button>
          <button className="btn mini gris" onClick={() => setAjout((v) => !v)} aria-label="Ajouter un jeu" title="Ajouter un jeu">＋</button>
        </div>
      </div>

      {filtresOuverts && (
        <div className="panneau pile">
          <div className="filtres">
            <select className="champ" aria-label="Façon de jouer" value={r.mode} onChange={(e) => maj({ mode: e.target.value })}>
              <option value="">Toutes les façons de jouer</option>
              {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button className={`btn mini ${r.depuis2020 ? 'actif-cyan' : 'gris'}`} aria-pressed={r.depuis2020} onClick={() => maj({ depuis2020: !r.depuis2020 })}>Depuis 2020</button>
          </div>
          <div className="filtres">
            <select className="champ" aria-label="Origine" value={r.origine} onChange={(e) => maj({ origine: e.target.value as Reglages['origine'] })}>
              <option value="">Tous les jeux</option>
              <option value="miens">Seulement ma liste</option>
              <option value="decouvertes">Seulement les découvertes</option>
            </select>
            {tags.length > 0 && (
              <select className="champ" aria-label="Collection" value={r.tag} onChange={(e) => maj({ tag: e.target.value })}>
                <option value="">Toutes les collections</option>
                {tags.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
          </div>
        </div>
      )}

      {/* Toujours visibles : catégories avec leur nombre, filtres rapides, tri */}
      {!enRecherche && (
        <div className="puces" role="group" aria-label="Catégories">
          <button className={`btn mini ${!r.genre ? 'actif-cyan' : 'gris'}`} aria-pressed={!r.genre} onClick={() => maj({ genre: '' })}>Toutes <span className="chiffre">{avantGenre.length}</span></button>
          {Object.entries(ctx.donnees.genres).filter(([k]) => parGenre[k] || r.genre === k).map(([k, v]) => (
            <button key={k} className={`btn mini ${r.genre === k ? 'actif-cyan' : 'gris'}`} aria-pressed={r.genre === k} onClick={() => maj({ genre: r.genre === k ? '' : k })}>{v} <span className="chiffre">{parGenre[k] ?? 0}</span></button>
          ))}
        </div>
      )}
      <div className="puces" role="group" aria-label="Filtres rapides">
        {NOTES_MIN.map((n) => (
          <button key={n} className={`btn mini ${r.noteMin === n ? 'actif-cyan' : 'gris'}`} aria-pressed={r.noteMin === n} onClick={() => maj({ noteMin: r.noteMin === n ? 0 : n })}>Note {n}+</button>
        ))}
        {PRIX_MAX.map((n) => (
          <button key={n} className={`btn mini ${r.prixMax === n ? 'actif-cyan' : 'gris'}`} aria-pressed={r.prixMax === n} onClick={() => maj({ prixMax: r.prixMax === n ? 0 : n })}>≤ {n} €</button>
        ))}
        <button className={`btn mini ${r.sansPlus ? 'actif-cyan' : 'gris'}`} aria-pressed={r.sansPlus} onClick={() => maj({ sansPlus: !r.sansPlus })}>Sans PS Plus</button>
        {r.gd && <button className="btn mini actif-cyan" aria-pressed onClick={() => maj({ gd: '', vue: 'rangees' })}>{GENRES_DETAIL.find((g) => g.id === r.gd)?.label} ✕</button>}
        {nbVisibles > 0 && <button className="btn mini gris" onClick={() => maj({ gd: '', genre: '', mode: '', sansPlus: false, depuis2020: false, origine: '', tag: '', noteMin: 0, prixMax: 0 })}>Tout effacer</button>}
      </div>
      <div className="puces" role="group" aria-label="Trier par">
        <span className="petit" style={{ alignSelf: 'center', flex: 'none' }}>Trier :</span>
        {TRIS.map((t) => (
          <button key={t.id} className={`btn mini ${r.tri === t.id ? 'actif' : 'gris'}`} aria-pressed={r.tri === t.id} onClick={() => maj({ tri: t.id })}>{t.label}</button>
        ))}
      </div>

      <div className="ligne entre petit">
        <span>{enRecherche ? 'Recherche dans tous les jeux · ' : ''}<span className="mono">{liste.length}</span> jeu{liste.length > 1 ? 'x' : ''}</span>
      </div>

      {ajout && <AjoutJeu fermer={() => setAjout(false)} />}
      {liste.length === 0 && <EtatVide icone="vide" texte={enRecherche ? 'Aucun jeu à ce nom.' : 'Rien ici pour l’instant.'} />}

      {enRangees && (
        <div className="rangees">
          {aimes.map(({ j, l }) => rangee(`aime-${j.n}`, <>Parce que tu aimes <i>{j.n}</i></>, l))}
          {rangees.map((g) => rangee(g.id, g.label, g.jeux, () => { maj({ gd: g.id, vue: 'lignes' }); window.scrollTo(0, 0); }))}
        </div>
      )}
      {!enRangees && <div className={`liste-jeux ${r.vue === 'rangees' ? 'grille' : r.vue}`}>
        {liste.slice(0, limite).map((j, i, l) => {
          const st = statutDe(ctx, j);
          const titre = r.tri === 'categorie' && !enRecherche && (i === 0 || l[i - 1].g !== j.g)
            ? <h2 key={`t-${j.g}`} className="titre-categorie">{ctx.donnees.genres[j.g] ?? j.g} <span className="chiffre">{liste.filter((x) => x.g === j.g).length}</span></h2>
            : null;
          return [titre, carte(j, st)];
        })}
      </div>}
      {!enRangees && liste.length > limite && (
        <div ref={sentinelle}>
          <button className="btn plein" onClick={() => setLimite((n) => n + PAS)}>Voir plus ({liste.length - limite})</button>
        </div>
      )}
      {lot && (
        <div className="panneau barre-lot" role="region" aria-label="Modifier plusieurs jeux">
          <b className="mono">{lot.size}</b><span className="petit">choisi(s)</span>
          <button className="btn mini gris" onClick={() => setLot(new Set(liste.slice(0, limite).map((j) => j.n)))}>Tout ({Math.min(limite, liste.length)})</button>
          <select className="champ" style={{ width: 'auto', minHeight: 34 }} aria-label="Genre pour le lot" value="" disabled={!lot.size} onChange={(e) => e.target.value && appliquerLot({ corr: { g: e.target.value } }, 'Genre changé')}>
            <option value="">Genre…</option>{Object.entries(ctx.donnees.genres).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="champ" style={{ width: 'auto', minHeight: 34 }} aria-label="Niveau pour le lot" value="" disabled={!lot.size} onChange={(e) => e.target.value !== '' && appliquerLot({ corr: { t: Number(e.target.value) } }, 'Niveau changé')}>
            <option value="">Niveau…</option>{[3, 2, 1, 0, -2].map((k) => <option key={k} value={k}>{ctx.donnees.niveaux[String(k)]}</option>)}
          </select>
          <select className="champ" style={{ width: 'auto', minHeight: 34 }} aria-label="Statut pour le lot" value="-" disabled={!lot.size} onChange={(e) => e.target.value !== '-' && appliquerLot({ statut: (e.target.value || null) as Statut | null, maj: new Date().toISOString() }, 'Statut changé')}>
            <option value="-">Statut…</option><option value="">Sans statut</option>{(Object.keys(STATUTS) as Exclude<Statut, ''>[]).map((k) => <option key={k} value={k}>{STATUTS[k].label}</option>)}
          </select>
          <button className="btn mini" onClick={() => setLot(null)}>Terminé</button>
        </div>
      )}
      <CreditRawg />
      {hautVisible && <button className="btn icone rose haut-de-page" aria-label="Revenir en haut" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>}
      {simDe && (
        <div className="voile-modal" role="dialog" aria-modal="true" aria-label={`Jeux similaires à ${simDe.n}`} onClick={() => setSimDe(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="poignee" aria-hidden />
            <div className="ligne entre" style={{ flexWrap: 'nowrap' }}>
              <b>Comme {simDe.n}</b>
              <button className="btn icone gris" onClick={() => setSimDe(null)} aria-label="Fermer"><Ico n="croix" /></button>
            </div>
            <p className="petit" style={{ margin: '4px 0 8px' }}>Même catégorie, genres RAWG proches, pas encore triés.</p>
            {listeSim.length === 0 && <EtatVide icone="vide" texte="Aucun jeu proche à trier." />}
            <div className="pile" style={{ gap: 2 }} data-testid="liste-similaires">
              {listeSim.map((x) => (
                <button key={x.n} className="ligne resultat" onClick={() => setFiche(x)}>
                  <Jaquette jeu={x} className="vignette-mini" titre={false} />
                  <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}><b>{x.n}</b><span className="petit" style={{ display: 'block' }}>{[x.y || null, ctx.donnees.genres[x.g]].filter(Boolean).join(' · ')}</span></span>
                  <NiveauPastille jeu={x} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
