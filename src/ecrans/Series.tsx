import { useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { CreditRawg, EtatVide, Fiche, Jaquette, nomStatut } from '../composants';
import { franchises, statutDe } from '../logique';
import type { Jeu } from '../types';

/** Séries regroupées d'après le nom des jeux : approché, à vérifier. Ordre de sortie seulement. */
export function Series({ retour }: { retour: () => void }) {
  const { ctx } = useEtat();
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [q, setQ] = useState('');
  const liste = useMemo(() => franchises(ctx).filter((f) => f.nom.toLowerCase().includes(q.toLowerCase())), [ctx, q]);
  return (
    <div className="ecran">
      <button className="btn mini gris rond retour-doublon" style={{ alignSelf: 'flex-start' }} onClick={retour}>‹ Accueil</button>
      <h1 className="titre-neon">Mes séries</h1>
      <p className="petit" style={{ margin: 0 }}>Regroupées d'après le nom des jeux, par ordre de sortie. Approché : une série peut manquer ou être coupée en deux.</p>
      <input className="champ" type="search" placeholder="Chercher une série" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher une série" />
      {liste.length === 0 && <EtatVide icone="series" texte="Aucune série trouvée." />}
      {liste.slice(0, 80).map((f) => (
        <section key={f.cle} className="panneau">
          <div className="ligne entre">
            <h3 style={{ margin: 0 }}>{f.nom}</h3>
            <span className="petit"><span className="mono">{f.possedes}</span>/{f.jeux.length} à toi · <span className="mono">{f.finis}</span> finis</span>
          </div>
          <div className="barre cyan" style={{ margin: '8px 0' }}><i style={{ width: `${(f.possedes / f.jeux.length) * 100}%` }} /></div>
          <div className="carrousel" style={{ gap: 10 }}>
            {f.jeux.map((j) => {
              const st = statutDe(ctx, j);
              return (
                <div key={j.n} className="cliquable" style={{ flex: '0 0 120px' }} onClick={() => setFiche(j)}>
                  <Jaquette jeu={j} titre={false} />
                  <div className="petit" style={{ marginTop: 4, color: 'var(--texte)', lineHeight: 1.2 }}>{j.n}</div>
                  <div className="petit"><span className="mono">{j.y || '?'}</span>{st ? ` · ${nomStatut(st)}` : ''}</div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
