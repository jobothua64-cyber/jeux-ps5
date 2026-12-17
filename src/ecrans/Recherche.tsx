import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEtat } from '../etat';
import { Fiche, Jaquette, NiveauPastille, nomStatut } from '../composants';
import { cleFranchise, statutDe } from '../logique';
import type { Jeu, Statut } from '../types';

const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Recherche globale : par nom, genre, série, année ou statut. Touche « / » sur PC. */
export function Recherche({ fermer }: { fermer: () => void }) {
  const { ctx } = useEtat();
  const [q, setQ] = useState('');
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => {
    champ.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !fiche && fermer();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [fermer, fiche]);

  const res = useMemo(() => {
    const mots = norm(q).split(/\s+/).filter(Boolean);
    if (!mots.length) return [];
    return ctx.donnees.jeux
      .map((j) => {
        const st = statutDe(ctx, j);
        const texte = norm([j.n, ctx.donnees.genres[j.g], cleFranchise(j.n), j.y, st ? nomStatut(st as Statut) : '', j.rawg?.genres?.join(' ') ?? ''].join(' '));
        if (!mots.every((m) => texte.includes(m))) return null;
        const nom = norm(j.n);
        const score = (nom.startsWith(mots[0]) ? 3 : nom.includes(mots[0]) ? 2 : 0) + (st ? 1 : 0) + j.t / 10;
        return { j, st, score };
      })
      .filter(Boolean)
      .sort((a, b) => b!.score - a!.score)
      .slice(0, 50) as { j: Jeu; st: string; score: number }[];
  }, [q, ctx]);

  return createPortal(
    <>
    <div style={fiche ? { display: 'none' } : undefined} className="voile-modal recherche" role="dialog" aria-modal="true" aria-label="Recherche" onClick={fermer}>
      <div className="feuille" onClick={(e) => e.stopPropagation()}>
        <div className="ligne" style={{ flexWrap: 'nowrap' }}>
          <input ref={champ} className="champ" type="search" placeholder="Nom, genre, série, année…" aria-label="Rechercher partout" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn mini gris" onClick={fermer}>Fermer</button>
        </div>
        <div className="petit" style={{ margin: '6px 2px' }}>{q ? `${res.length}${res.length === 50 ? '+' : ''} résultat(s)` : `${ctx.donnees.jeux.length} jeux`}</div>
        <div className="pile" style={{ gap: 2 }}>
          {res.map(({ j, st }) => (
            <button key={j.n} className="ligne resultat" onClick={() => setFiche(j)} data-testid="resultat-recherche">
              <Jaquette jeu={j} className="vignette-mini" titre={false} />
              <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                <b>{j.n}</b>
                <span className="petit" style={{ display: 'block' }}>{[j.y || null, ctx.donnees.genres[j.g]].filter(Boolean).join(' · ')}</span>
              </span>
              {st ? <span className="pastille">{nomStatut(st as Statut)}</span> : <NiveauPastille jeu={j} />}
            </button>
          ))}
        </div>
      </div>
    </div>
    {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </>,
    document.body,
  );
}
