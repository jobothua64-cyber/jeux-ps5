import { useEffect, useMemo, useRef, useState } from 'react';
import { useEtat } from '../etat';
import { CreditRawg, EtatVide, Fiche, Jaquette } from '../composants';
import { compareNom, estPossede, gid, statutDe } from '../logique';
import type { Jeu } from '../types';

type Vue = 'mur' | 'musee' | 'finis';
type Filtre = 'amoi' | 'finis' | 'panier' | 'tries';
type Tri = 'nom' | 'annee' | 'note' | 'recent';

/** Mur de jaquettes, musée en 3D et galerie des jeux finis. */
export function Mur({ retour }: { retour: () => void }) {
  const { ctx } = useEtat();
  const [vue, setVue] = useState<Vue>('mur');
  const [filtre, setFiltre] = useState<Filtre>('amoi');
  const [tri, setTri] = useState<Tri>('recent');
  const [taille, setTaille] = useState(110);
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const ch = (j: Jeu) => ctx.choix[gid(j.n)] ?? {};

  const jeux = useMemo(() => {
    const ok = (j: Jeu) => {
      const s = statutDe(ctx, j);
      return filtre === 'amoi' ? estPossede(s) : filtre === 'finis' ? s === 'fini' : filtre === 'panier' ? s === 'veux' : !!s && s !== 'non';
    };
    const date = (j: Jeu) => { const c = ch(j); return c.fin ?? c.achat?.[0] ?? c.maj ?? ''; };
    const f: Record<Tri, (a: Jeu, b: Jeu) => number> = {
      nom: (a, b) => compareNom(a.n, b.n),
      annee: (a, b) => (b.y || 0) - (a.y || 0) || compareNom(a.n, b.n),
      note: (a, b) => (ch(b).perso ?? 0) - (ch(a).perso ?? 0) || b.t - a.t || compareNom(a.n, b.n),
      recent: (a, b) => date(b).localeCompare(date(a)) || compareNom(a.n, b.n),
    };
    return ctx.donnees.jeux.filter(ok).sort(f[tri]);
  }, [ctx, filtre, tri]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="ecran">
      <button className="btn mini gris rond retour-doublon" style={{ alignSelf: 'flex-start' }} onClick={retour}>‹ Retour</button>
      <h1 className="titre-neon">Ma collection</h1>
      <div className="segment" role="tablist" aria-label="Vue">
        {([['mur', 'Mur'], ['musee', 'Musée 3D'], ['finis', 'Finis']] as [Vue, string][]).map(([v, l]) => <button key={v} role="tab" aria-selected={vue === v} aria-pressed={vue === v} onClick={() => setVue(v)}>{l}</button>)}
      </div>

      {vue !== 'finis' && (
        <div className="ligne" style={{ gap: 6 }}>
          <select className="champ" style={{ width: 'auto', flex: 1 }} aria-label="Quels jeux" value={filtre} onChange={(e) => setFiltre(e.target.value as Filtre)}>
            <option value="amoi">À moi</option><option value="finis">Finis</option><option value="panier">Panier</option><option value="tries">Tout ce que j’ai trié</option>
          </select>
          <select className="champ" style={{ width: 'auto', flex: 1 }} aria-label="Ordre" value={tri} onChange={(e) => setTri(e.target.value as Tri)}>
            <option value="recent">Récents</option><option value="note">Ma note</option><option value="annee">Année</option><option value="nom">A → Z</option>
          </select>
          {vue === 'mur' && <input type="range" min={70} max={180} step={10} value={taille} onChange={(e) => setTaille(Number(e.target.value))} aria-label="Taille des jaquettes" style={{ flex: 1 }} />}
        </div>
      )}

      {vue === 'mur' && (jeux.length ? (
        <div className="mur" style={{ ['--t' as string]: `${taille}px` }} data-testid="mur">
          {jeux.map((j) => (
            <button key={j.n} className="mur-case" onClick={() => setFiche(j)} aria-label={j.n} title={j.n}>
              <Jaquette jeu={j} titre />
              {ch(j).perso ? <span className="mur-note mono">{ch(j).perso}</span> : null}
            </button>
          ))}
        </div>
      ) : <EtatVide icone="cartes" texte="Aucun jeu dans cette vue." />)}

      {vue === 'musee' && <Musee jeux={jeux.slice(0, 24)} ouvrir={setFiche} />}

      {vue === 'finis' && <GalerieFinis ouvrir={setFiche} />}
      <p className="petit" style={{ margin: 0 }}>{vue === 'finis' ? '' : `${jeux.length} jeux${vue === 'musee' && jeux.length > 24 ? ' · les 24 premiers dans le musée' : ''}`}</p>
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}

/** Carrousel en 3D : glisse pour tourner, touche une jaquette pour ouvrir sa fiche. */
function Musee({ jeux, ouvrir }: { jeux: Jeu[]; ouvrir: (j: Jeu) => void }) {
  const [angle, setAngle] = useState(0);
  const glisse = useRef<{ x: number; a: number; bouge: boolean } | null>(null);
  const n = Math.max(jeux.length, 1);
  const pas = 360 / n;
  const rayon = Math.round(Math.max(200, (n * 140) / (2 * Math.PI)));
  const auto = useRef(true);
  const aBouge = useRef(false);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.anim === 'non') return;
    const t = setInterval(() => { if (auto.current && !glisse.current) setAngle((a) => a - 0.25); }, 30);
    return () => clearInterval(t);
  }, []);
  if (!jeux.length) return <EtatVide icone="musee" texte="Aucun jeu à exposer." />;
  const face = (((Math.round(-angle / pas) % n) + n) % n);
  return (
    <div className="pile" style={{ alignItems: 'center' }}>
      <div
        className="musee"
        data-testid="musee"
        onPointerDown={(e) => { auto.current = false; aBouge.current = false; glisse.current = { x: e.clientX, a: angle, bouge: false }; }}
        onPointerMove={(e) => { const g = glisse.current; if (!g) return; if (Math.abs(e.clientX - g.x) > 4) g.bouge = true; setAngle(g.a + (e.clientX - g.x) * 0.4); }}
        onPointerUp={() => { const g = glisse.current; glisse.current = null; aBouge.current = !!g?.bouge; if (g?.bouge) setAngle((a) => Math.round(a / pas) * pas); }}
        onPointerLeave={() => { glisse.current = null; }}
      >
        <div className="musee-anneau" style={{ transform: `translateZ(-${rayon}px) rotateX(-8deg) rotateY(${angle}deg)` }}>
          {jeux.map((j, i) => (
            <button key={j.n} className="musee-tableau" style={{ transform: `rotateY(${i * pas}deg) translateZ(${rayon}px)` }} onClick={() => { if (!aBouge.current) ouvrir(j); }} aria-label={j.n}>
              <Jaquette jeu={j} titre />
            </button>
          ))}
        </div>
      </div>
      <b>{jeux[face]?.n}</b>
      <div className="ligne">
        <button className="btn mini gris" onClick={() => { auto.current = false; setAngle((a) => Math.round(a / pas) * pas + pas); }} aria-label="Tableau précédent">‹</button>
        <button className="btn mini" onClick={() => ouvrir(jeux[face])}>Ouvrir</button>
        <button className="btn mini gris" onClick={() => { auto.current = false; setAngle((a) => Math.round(a / pas) * pas - pas); }} aria-label="Tableau suivant">›</button>
      </div>
    </div>
  );
}

/** Les jeux finis, du plus récent au plus ancien, avec ta note et tes souvenirs. */
function GalerieFinis({ ouvrir }: { ouvrir: (j: Jeu) => void }) {
  const { ctx } = useEtat();
  const l = ctx.donnees.jeux.filter((j) => statutDe(ctx, j) === 'fini').map((j) => ({ j, c: ctx.choix[gid(j.n)] ?? {} })).sort((a, b) => (b.c.fin ?? '').localeCompare(a.c.fin ?? '') || compareNom(a.j.n, b.j.n));
  if (!l.length) return <EtatVide icone="drapeau" texte="Pas encore de jeu fini. Le premier ira ici." />;
  return (
    <div className="galerie-finis" data-testid="galerie-finis">
      {l.map(({ j, c }) => (
        <article key={j.n} className="panneau ligne cliquable" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }} onClick={() => ouvrir(j)}>
          <Jaquette jeu={j} className="vignette-panier" titre={false} />
          <div className="pile" style={{ gap: 2, minWidth: 0 }}>
            <b>{j.n}</b>
            <span className="petit">{c.fin ? `Fini le ${new Date(c.fin).toLocaleDateString('fr-FR')}` : 'Date de fin inconnue'}{c.heures ? ` · ${c.heures} h` : ''}</span>
            {c.perso ? <span className="mono" style={{ color: 'var(--alerte)' }}>{'★'.repeat(Math.round(c.perso / 2))} {c.perso}/10</span> : null}
            {c.souvenirs?.[0] && <span className="petit">« {c.souvenirs[0]} »</span>}
          </div>
        </article>
      ))}
    </div>
  );
}
