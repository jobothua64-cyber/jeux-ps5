import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useEtat } from '../etat';
import { AffichePrix, BoutonsStatut, ChampPrix, CreditRawg, Fiche, Jaquette, LigneInfos, Metacritic, NiveauPastille, Pastilles, LIBELLE_STATUT } from '../composants';
import { a, compareNom, compteurs, dansOnglet, gid, MODES, ONGLETS, pioche, prixNombre, statutDe, type Onglet } from '../logique';
import type { Jeu } from '../types';

const TRIS = [
  { id: 'meilleurs', label: 'Les meilleurs' },
  { id: 'moins', label: 'Moins cher' },
  { id: 'plus', label: 'Plus cher' },
  { id: 'recents', label: 'Plus récents' },
  { id: 'az', label: 'De A à Z' },
] as const;
type Tri = (typeof TRIS)[number]['id'];

const CLE_REGLAGES = 'ta-liste-ps5:reglages-liste';
interface Reglages { onglet: Onglet; genre: string; mode: string; sansPlus: boolean; depuis2020: boolean; tri: Tri; vue: 'compacte' | 'grande' }
const DEFAUT: Reglages = { onglet: 'veux', genre: '', mode: '', sansPlus: false, depuis2020: false, tri: 'meilleurs', vue: 'compacte' };

function lireReglages(): Reglages {
  try { return { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE_REGLAGES) || '{}') }; } catch { return DEFAUT; }
}

function normalise(t: string) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const PAS = 30;

export function MaListe() {
  const { ctx, definirStatut, notifier } = useEtat();
  const [r, setR] = useState<Reglages>(lireReglages);
  const maj = (p: Partial<Reglages>) => setR((v) => ({ ...v, ...p }));
  useEffect(() => { localStorage.setItem(CLE_REGLAGES, JSON.stringify(r)); }, [r]);
  const [recherche, setRecherche] = useState('');
  const rech = useDeferredValue(recherche);
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [limite, setLimite] = useState(PAS);
  const [hautVisible, setHautVisible] = useState(false);
  const sentinelle = useRef<HTMLDivElement>(null);

  const c = useMemo(() => compteurs(ctx), [ctx]);
  const piocheIds = useMemo(() => new Set(pioche(ctx).map((j) => gid(j.n))), [ctx]);
  const enRecherche = !!rech.trim();

  const liste = useMemo(() => {
    const q = normalise(rech.trim());
    const l = ctx.donnees.jeux.filter((j) => {
      if (r.sansPlus && !a(j.k, 'n')) return false;
      if (r.depuis2020 && j.y < 2020) return false;
      if (q) return normalise(j.n).includes(q); // la recherche fouille tous les jeux
      if (!dansOnglet(ctx, j, r.onglet, piocheIds)) return false;
      if (r.genre && j.g !== r.genre) return false;
      if (r.mode && !j.m.includes(r.mode)) return false;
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
    const f: Record<Tri, (x: Jeu, y: Jeu) => number> = {
      meilleurs: (x, y) => y.t - x.t || y.y - x.y || compareNom(x.n, y.n),
      moins: parPrix(1),
      plus: parPrix(-1),
      recents: (x, y) => y.y - x.y || y.t - x.t || compareNom(x.n, y.n),
      az: (x, y) => compareNom(x.n, y.n),
    };
    return l.sort(f[r.tri]);
  }, [ctx, rech, r, piocheIds]);

  useEffect(() => { setLimite(PAS); }, [r.onglet, r.genre, r.mode, r.sansPlus, r.depuis2020, r.tri, rech]);

  // Chargement au défilement
  useEffect(() => {
    const el = sentinelle.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) setLimite((n) => n + PAS); }, { rootMargin: '600px' });
    o.observe(el);
    return () => o.disconnect();
  }, [liste.length]);

  useEffect(() => {
    const f = () => setHautVisible(window.scrollY > 900);
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  const remettre = (j: Jeu) => {
    definirStatut(j, '');
    notifier(j.n, 'Remis en jeu', { label: 'Annuler', faire: () => definirStatut(j, 'non') });
  };

  const filtresActifs = [r.genre, r.mode, r.sansPlus, r.depuis2020].filter(Boolean).length;

  return (
    <div className="ecran">
      <div className="entete-collant">
        <div className="ligne entre">
          <h1 className="titre-neon" style={{ fontSize: '1.5rem' }}>Ma liste</h1>
          <button className="btn mini gris" onClick={() => maj({ vue: r.vue === 'compacte' ? 'grande' : 'compacte' })} aria-label={r.vue === 'compacte' ? 'Passer en grandes cartes' : 'Passer en vue compacte'}>
            {r.vue === 'compacte' ? 'Grandes cartes' : 'Vue compacte'}
          </button>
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
          {recherche && <button className="btn mini gris" onClick={() => setRecherche('')}>Effacer</button>}
        </div>
      </div>

      {enRecherche && <p className="petit" style={{ margin: 0 }}>Recherche dans tous les jeux, quel que soit l’onglet.</p>}

      <div className="puces" aria-label="Genres">
        <button className={`btn mini ${!r.genre ? 'actif-cyan' : 'gris'}`} onClick={() => maj({ genre: '' })}>Tous</button>
        {Object.entries(ctx.donnees.genres).map(([k, v]) => (
          <button key={k} className={`btn mini ${r.genre === k ? 'actif-cyan' : 'gris'}`} aria-pressed={r.genre === k} onClick={() => maj({ genre: r.genre === k ? '' : k })}>{v}</button>
        ))}
      </div>
      <div className="filtres">
        <select className="champ" style={{ width: 'auto' }} aria-label="Façon de jouer" value={r.mode} onChange={(e) => maj({ mode: e.target.value })}>
          <option value="">Toutes les façons de jouer</option>
          {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className={`btn mini ${r.sansPlus ? 'actif-cyan' : 'gris'}`} aria-pressed={r.sansPlus} onClick={() => maj({ sansPlus: !r.sansPlus })}>Sans PS Plus</button>
        <button className={`btn mini ${r.depuis2020 ? 'actif-cyan' : 'gris'}`} aria-pressed={r.depuis2020} onClick={() => maj({ depuis2020: !r.depuis2020 })}>Depuis 2020</button>
        <select className="champ" style={{ width: 'auto' }} aria-label="Trier" value={r.tri} onChange={(e) => maj({ tri: e.target.value as Tri })}>
          {TRIS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>

      <div className="ligne entre petit">
        <span><span className="mono">{liste.length}</span> jeu{liste.length > 1 ? 'x' : ''}</span>
        {filtresActifs > 0 && <button className="btn mini gris" onClick={() => maj({ genre: '', mode: '', sansPlus: false, depuis2020: false })}>Effacer les filtres ({filtresActifs})</button>}
      </div>

      {liste.length === 0 && <div className="panneau doux">Rien ici pour l’instant.</div>}

      {liste.slice(0, limite).map((j) => {
        const st = statutDe(ctx, j);
        const remettreBtn = r.onglet === 'non' && !enRecherche && (
          <button className="btn mini rose" onClick={() => remettre(j)}>Remettre en jeu</button>
        );
        if (r.vue === 'compacte') {
          return (
            <article key={j.n} className="panneau ligne-jeu" data-testid="carte-jeu">
              <div onClick={() => setFiche(j)} role="button" tabIndex={0} aria-label={`Ouvrir la fiche de ${j.n}`} onKeyDown={(e) => e.key === 'Enter' && setFiche(j)}>
                <Jaquette jeu={j} />
              </div>
              <div className="pile" style={{ gap: 5, minWidth: 0 }}>
                <h3 onClick={() => setFiche(j)}>{j.n}</h3>
                <div className="petit">
                  <span className="mono">{j.y}</span> · {ctx.donnees.genres[j.g]}
                  {enRecherche && st && <> · <b style={{ color: 'var(--rose)' }}>{LIBELLE_STATUT[st]}</b></>}
                </div>
                <div className="ligne"><NiveauPastille t={j.t} /><Metacritic jeu={j} />{j.s === 'p' && <span className="pastille cyan">Panier</span>}</div>
                <AffichePrix jeu={j} compact />
                <BoutonsStatut jeu={j} compact />
                <div className="ligne entre"><ChampPrix jeu={j} />{remettreBtn}</div>
              </div>
            </article>
          );
        }
        return (
          <article key={j.n} className="panneau carte-jeu viseur" data-testid="carte-jeu">
            <button onClick={() => setFiche(j)} style={{ all: 'unset', display: 'block', width: '100%', cursor: 'pointer' }} aria-label={`Ouvrir la fiche de ${j.n}`}>
              <Jaquette jeu={j} titre={false} />
            </button>
            <div className="corps">
              <h3 style={{ margin: 0 }}>{j.n}</h3>
              <LigneInfos jeu={j} />
              <div className="ligne"><NiveauPastille t={j.t} /><Metacritic jeu={j} /><Pastilles jeu={j} /></div>
              <AffichePrix jeu={j} />
              <p className="petit" style={{ margin: 0, color: '#d6d1ee' }}>{j.d}</p>
              <BoutonsStatut jeu={j} />
              <div className="ligne entre">
                <ChampPrix jeu={j} />
                {remettreBtn}
              </div>
            </div>
          </article>
        );
      })}
      {liste.length > limite && (
        <div ref={sentinelle}>
          <button className="btn plein" onClick={() => setLimite((n) => n + PAS)}>Voir plus ({liste.length - limite} restants)</button>
        </div>
      )}
      <CreditRawg />
      {hautVisible && <button className="btn cyan haut-de-page" aria-label="Revenir en haut" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>}
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
