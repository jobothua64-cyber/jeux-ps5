import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useEtat } from '../etat';
import { AffichePrix, BoutonsStatut, ChampPrix, CreditRawg, EtatVide, Fiche, Jaquette, LigneInfos, Metacritic, NiveauPastille, Pastilles, nomStatut, useChangerStatut } from '../composants';
import { compareNom, compteurs, dansOnglet, estDecouverte, filtreOk, gid, MODES, noteSur100, ONGLETS, prixNombre, statutDe, STATUTS, type Onglet } from '../logique';
import type { Jeu, Statut } from '../types';
import { AjoutJeu } from './AjoutJeu';
import { Ico } from '../icones';

const TRIS = [
  { id: 'meilleurs', label: 'Les meilleurs' },
  { id: 'note', label: 'Mieux notés (RAWG)' },
  { id: 'moins', label: 'Moins cher' },
  { id: 'plus', label: 'Plus cher' },
  { id: 'recents', label: 'Plus récents' },
  { id: 'modifies', label: 'Derniers changés' },
  { id: 'az', label: 'De A à Z' },
] as const;
type Tri = (typeof TRIS)[number]['id'];
type Vue = 'grille' | 'lignes' | 'grandes';

const CLE_REGLAGES = 'ta-liste-ps5:reglages-liste';
interface Reglages { onglet: Onglet; genre: string; mode: string; sansPlus: boolean; depuis2020: boolean; tri: Tri; vue: Vue; origine: '' | 'miens' | 'decouvertes'; tag: string }
const DEFAUT: Reglages = { onglet: 'veux', genre: '', mode: '', sansPlus: false, depuis2020: false, tri: 'meilleurs', vue: 'lignes', origine: '', tag: '' };

function lireReglages(): Reglages {
  try {
    const r = { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE_REGLAGES) || '{}') } as Reglages;
    if (!ONGLETS.some((o) => o.id === r.onglet)) r.onglet = 'veux';
    if (!['grille', 'lignes', 'grandes'].includes(r.vue)) r.vue = 'lignes';
    return r;
  } catch { return DEFAUT; }
}

const normalise = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PAS = 36;

export function MaListe() {
  const { ctx, choix, modifierPlusieurs, notifier } = useEtat();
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

  const liste = useMemo(() => {
    const q = normalise(rech.trim());
    const l = ctx.donnees.jeux.filter((j) => {
      // « Sans PS Plus » et « Depuis 2020 » restent actifs pendant la recherche
      if (!filtreOk(j, { sansPlus: r.sansPlus, depuis2020: r.depuis2020 })) return false;
      if (q) return normalise(j.n).includes(q); // la recherche fouille tous les jeux, quel que soit l'onglet
      if (!dansOnglet(ctx, j, r.onglet)) return false;
      if (r.genre && j.g !== r.genre) return false;
      if (r.mode && !j.m.includes(r.mode)) return false;
      if (r.origine === 'miens' && estDecouverte(j)) return false;
      if (r.origine === 'decouvertes' && !estDecouverte(j)) return false;
      if (r.tag && !(choix[gid(j.n)]?.tags ?? []).includes(r.tag)) return false;
      return true;
    });
    const px = (j: Jeu) => prixNombre(ctx, j);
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
      moins: parPrix(1),
      plus: parPrix(-1),
      recents: (x, y) => y.y - x.y || y.t - x.t || compareNom(x.n, y.n),
      modifies: (x, y) => maj_(y).localeCompare(maj_(x)) || compareNom(x.n, y.n),
      az: (x, y) => compareNom(x.n, y.n),
    };
    return l.sort(f[r.tri]);
  }, [ctx, rech, r, choix]);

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

  const filtresActifs = [r.genre, r.mode, r.sansPlus, r.depuis2020, r.origine, r.tag].filter(Boolean).length;
  const statutVisible = (j: Jeu) => {
    const st = statutDe(ctx, j);
    return enRecherche && st ? <b style={{ color: 'var(--oui)' }}> · {nomStatut(st)}</b> : null;
  };
  const remettre = (j: Jeu) => r.onglet === 'non' && !enRecherche && (
    <button className="btn mini rose" onClick={() => changerStatut(j, '')}>Remettre en jeu</button>
  );

  return (
    <div className="ecran">
      <div className="entete-collant">
        <div className="ligne entre" style={{ flexWrap: 'nowrap' }}>
          <h1 className="titre-neon" style={{ fontSize: '1.45rem' }}>Ma liste</h1>
          <div className="segment" role="group" aria-label="Affichage" style={{ flex: 'none' }}>
            {([['grille', 'collection', 'Grille'], ['lignes', 'liste', 'Lignes'], ['grandes', 'cartes', 'Grandes cartes']] as const).map(([v, i, l]) => (
              <button key={v} aria-pressed={r.vue === v} aria-label={l} title={l} onClick={() => maj({ vue: v })} style={{ padding: '0 12px' }}><Ico n={i} taille={18} /></button>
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
          <button className={`btn mini ${filtresActifs ? 'actif-cyan' : 'gris'}`} onClick={() => setFiltresOuverts((v) => !v)} aria-expanded={filtresOuverts}>Filtres{filtresActifs ? ` ${filtresActifs}` : ''}</button>
          <button className={`btn mini ${lot ? 'actif' : 'gris'}`} onClick={() => setLot(lot ? null : new Set())} aria-pressed={!!lot} title="Choisir plusieurs jeux">Lot</button>
          <button className="btn mini gris" onClick={() => setAjout((v) => !v)} aria-label="Ajouter un jeu" title="Ajouter un jeu">＋</button>
        </div>
      </div>

      {filtresOuverts && (
        <div className="panneau pile">
          <div className="puces" aria-label="Genres">
            <button className={`btn mini ${!r.genre ? 'actif-cyan' : 'gris'}`} onClick={() => maj({ genre: '' })}>Tous</button>
            {Object.entries(ctx.donnees.genres).map(([k, v]) => (
              <button key={k} className={`btn mini ${r.genre === k ? 'actif-cyan' : 'gris'}`} aria-pressed={r.genre === k} onClick={() => maj({ genre: r.genre === k ? '' : k })}>{v}</button>
            ))}
          </div>
          <div className="filtres">
            <select className="champ" aria-label="Façon de jouer" value={r.mode} onChange={(e) => maj({ mode: e.target.value })}>
              <option value="">Toutes les façons de jouer</option>
              {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button className={`btn mini ${r.sansPlus ? 'actif-cyan' : 'gris'}`} aria-pressed={r.sansPlus} onClick={() => maj({ sansPlus: !r.sansPlus })}>Sans PS Plus</button>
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
          {filtresActifs > 0 && <button className="btn mini gris" onClick={() => maj({ genre: '', mode: '', sansPlus: false, depuis2020: false, origine: '', tag: '' })}>Effacer les filtres</button>}
        </div>
      )}

      <div className="ligne entre petit">
        <span>{enRecherche ? 'Recherche dans tous les jeux · ' : ''}<span className="mono">{liste.length}</span> jeu{liste.length > 1 ? 'x' : ''}</span>
        <select className="champ" style={{ width: 'auto', minHeight: 36, padding: '4px 10px' }} aria-label="Trier" value={r.tri} onChange={(e) => maj({ tri: e.target.value as Tri })}>
          {TRIS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>

      {ajout && <AjoutJeu fermer={() => setAjout(false)} />}
      {liste.length === 0 && <EtatVide icone="vide" texte={enRecherche ? 'Aucun jeu à ce nom.' : 'Rien ici pour l’instant.'} />}

      <div className={`liste-jeux ${r.vue}`}>
        {liste.slice(0, limite).map((j) => {
          const st = statutDe(ctx, j);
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
                <div className="ligne entre"><ChampPrix jeu={j} />{remettre(j)}</div>
              </div>
            </article>
          );
        })}
      </div>
      {liste.length > limite && (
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
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
