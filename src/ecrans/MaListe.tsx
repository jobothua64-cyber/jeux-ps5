import { useDeferredValue, useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { AffichePrix, BoutonsStatut, ChampPrix, CreditRawg, Fiche, Jaquette, LigneInfos, NiveauPastille, Pastilles } from '../composants';
import { a, compareNom, compteurs, dansOnglet, gid, MODES, ONGLETS, pioche, prixNombre, type Onglet } from '../logique';
import type { Jeu } from '../types';

const TRIS = [
  { id: 'meilleurs', label: 'Les meilleurs' },
  { id: 'moins', label: 'Moins cher' },
  { id: 'plus', label: 'Plus cher' },
  { id: 'recents', label: 'Plus récents' },
  { id: 'az', label: 'De A à Z' },
] as const;
type Tri = (typeof TRIS)[number]['id'];

function normalise(t: string) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function MaListe() {
  const { ctx, definirStatut } = useEtat();
  const [onglet, setOnglet] = useState<Onglet>('veux');
  const [recherche, setRecherche] = useState('');
  const rech = useDeferredValue(recherche);
  const [genre, setGenre] = useState('');
  const [mode, setMode] = useState('');
  const [sansPlus, setSansPlus] = useState(false);
  const [depuis2020, setDepuis2020] = useState(false);
  const [tri, setTri] = useState<Tri>('meilleurs');
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [limite, setLimite] = useState(40);

  const c = useMemo(() => compteurs(ctx), [ctx]);
  const piocheIds = useMemo(() => new Set(pioche(ctx).map((j) => gid(j.n))), [ctx]);

  const liste = useMemo(() => {
    const q = normalise(rech.trim());
    let l = ctx.donnees.jeux.filter((j) => {
      if (sansPlus && !a(j.k, 'n')) return false;
      if (depuis2020 && j.y < 2020) return false;
      if (q) return normalise(j.n).includes(q); // la recherche fouille tous les jeux
      if (!dansOnglet(ctx, j, onglet, piocheIds)) return false;
      if (genre && j.g !== genre) return false;
      if (mode && !j.m.includes(mode)) return false;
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
    l = l.sort(f[tri]);
    return l;
  }, [ctx, rech, onglet, genre, mode, sansPlus, depuis2020, tri, piocheIds]);

  return (
    <div className="ecran">
      <h1 className="titre-neon">Ma liste</h1>
      <div className="onglets-liste" role="tablist" aria-label="Onglets de ma liste">
        {ONGLETS.map((o) => (
          <button key={o.id} role="tab" aria-selected={onglet === o.id} className={`btn ${onglet === o.id ? 'actif' : 'gris'}`} onClick={() => { setOnglet(o.id); setLimite(40); }}>
            {o.label} <span className="chiffre">{c[o.id]}</span>
          </button>
        ))}
      </div>

      <input
        className="champ"
        type="search"
        placeholder="Chercher dans tous les jeux"
        aria-label="Chercher un jeu"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
      />
      {recherche.trim() && <p className="petit" style={{ margin: 0 }}>Recherche dans tous les jeux, quel que soit l’onglet.</p>}

      <div className="grille2">
        <select className="champ" aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
          <option value="">Tous les genres</option>
          {Object.entries(ctx.donnees.genres).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="champ" aria-label="Façon de jouer" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="">Toutes les façons de jouer</option>
          {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="filtres">
        <button className={`btn mini ${sansPlus ? 'actif-cyan' : 'gris'}`} aria-pressed={sansPlus} onClick={() => setSansPlus((v) => !v)}>Sans PS Plus</button>
        <button className={`btn mini ${depuis2020 ? 'actif-cyan' : 'gris'}`} aria-pressed={depuis2020} onClick={() => setDepuis2020((v) => !v)}>Depuis 2020</button>
        <select className="champ" style={{ width: 'auto' }} aria-label="Trier" value={tri} onChange={(e) => setTri(e.target.value as Tri)}>
          {TRIS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>

      <p className="petit" style={{ margin: 0 }}><span className="mono">{liste.length}</span> jeu{liste.length > 1 ? 'x' : ''}</p>

      {liste.length === 0 && <div className="panneau doux">Rien ici pour l’instant.</div>}

      {liste.slice(0, limite).map((j) => (
        <article key={j.n} className="panneau carte-jeu viseur" data-testid="carte-jeu">
          <button onClick={() => setFiche(j)} style={{ all: 'unset', display: 'block', width: '100%', cursor: 'pointer' }} aria-label={`Ouvrir la fiche de ${j.n}`}>
            <Jaquette jeu={j} titre={false} />
          </button>
          <div className="corps">
            <h3 style={{ margin: 0 }}>{j.n}</h3>
            <LigneInfos jeu={j} />
            <div className="ligne"><NiveauPastille t={j.t} /><Pastilles jeu={j} /></div>
            <AffichePrix jeu={j} />
            <p className="petit" style={{ margin: 0, color: '#d6d1ee' }}>{j.d}</p>
            <BoutonsStatut jeu={j} />
            <div className="ligne entre">
              <ChampPrix jeu={j} />
              {onglet === 'non' && !rech.trim() && (
                <button className="btn mini rose" onClick={() => definirStatut(j, '')}>Remettre en jeu</button>
              )}
            </div>
          </div>
        </article>
      ))}
      {liste.length > limite && (
        <button className="btn plein" onClick={() => setLimite((n) => n + 40)}>Voir plus ({liste.length - limite} restants)</button>
      )}
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
