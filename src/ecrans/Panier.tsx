import { useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { Fiche, Jaquette, Section } from '../composants';
import type { Jeu } from '../types';
import { budget, BUDGET_MAX, euros, prixDe, SOURCES_BUDGET, VERDICTS, verdictsPanier, type SourceBudget } from '../logique';

const COULEUR: Record<string, string> = { r: 'jaune', v: 'cyan', o: '', g: 'rose' };

export function Panier() {
  const { ctx } = useEtat();
  const lignes = useMemo(() => verdictsPanier(ctx), [ctx]);
  const [somme, setSomme] = useState('100');
  const [source, setSource] = useState<SourceBudget>('veuxPanier');
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [filtre, setFiltre] = useState<'tout' | 'r' | 'garder'>('tout');
  const euro = Math.min(BUDGET_MAX, Math.max(0, parseFloat(somme.replace(',', '.')) || 0));
  const res = useMemo(() => budget(ctx, euro, source), [ctx, euro, source]);
  const total = lignes.reduce((s, l) => s + (l.ligne.p ?? 0), 0);
  const aRetirer = lignes.filter((l) => l.verdict === 'r').length;

  return (
    <div className="ecran">
      <h1 className="titre-neon">Mon panier Amazon</h1>
      <p className="petit" style={{ margin: 0 }}>
        <span className="mono">{lignes.length}</span> lignes, du moins cher au plus cher · <span className="mono">{aRetirer}</span> à retirer · total affiché <span className="mono">{euros(Math.round(total * 100) / 100)}</span>
      </p>
      <div className="puces" role="group" aria-label="Filtrer le panier">
        <button className={`btn mini ${filtre === 'tout' ? 'actif-cyan' : 'gris'}`} onClick={() => setFiltre('tout')}>Tout ({lignes.length})</button>
        <button className={`btn mini ${filtre === 'r' ? 'actif-cyan' : 'gris'}`} onClick={() => setFiltre('r')}>À retirer ({aRetirer})</button>
        <button className={`btn mini ${filtre === 'garder' ? 'actif-cyan' : 'gris'}`} onClick={() => setFiltre('garder')}>À garder ou vérifier ({lignes.length - aRetirer})</button>
      </div>
      <section className="panneau" aria-label="Lignes du panier">
        <table className="simple">
          <thead>
            <tr><th>Jeu</th><th style={{ textAlign: 'right' }}>Prix</th></tr>
          </thead>
          <tbody>
            {lignes.filter((l) => filtre === 'tout' || (filtre === 'r' ? l.verdict === 'r' : l.verdict !== 'r')).map((l) => {
              const mieux = l.jeu ? prixDe(ctx, l.jeu).principal : null;
              return (
                <tr key={l.ligne.n} data-testid="ligne-panier">
                  <td>
                    <div className="ligne" style={{ flexWrap: 'nowrap', alignItems: 'flex-start', cursor: l.jeu ? 'pointer' : undefined }} onClick={() => l.jeu && setFiche(l.jeu)}>
                      <Jaquette jeu={l.jeu} nom={l.ligne.n} className="vignette-panier" titre={false} />
                      <div style={{ fontWeight: 600 }}>{l.ligne.n}</div>
                    </div>
                    <div className="ligne" style={{ marginTop: 4 }}>
                      <span className={`pastille ${COULEUR[l.verdict]}`}>{VERDICTS[l.verdict]}</span>
                      {l.change && <span className="petit">(au départ : {VERDICTS[l.ligne.v]})</span>}
                    </div>
                    <div className="petit">{l.explication}</div>
                    {mieux && l.ligne.p != null && mieux.prix < l.ligne.p && (
                      <div className="petit" style={{ color: mieux.source === 'soldes' ? 'var(--jaune)' : undefined }}>
                        Moins cher : {euros(mieux.prix)} ({mieux.libelle}{mieux.detail ? `, ${mieux.detail}` : ''})
                      </div>
                    )}
                  </td>
                  <td className="n">{euros(l.ligne.p)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <Section titre="Budget" className="rose">
        <div className="pile">
          <label className="ligne">
            J'ai
            <input className="champ mono" style={{ width: 120 }} inputMode="decimal" value={somme} aria-label="Mon budget en euros" onChange={(e) => setSomme(e.target.value)} />
            €
          </label>
          <select className="champ" aria-label="Jeux pris en compte" value={source} onChange={(e) => setSource(e.target.value as SourceBudget)}>
            {SOURCES_BUDGET.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <p className="petit" style={{ margin: 0 }}>
            Le meilleur lot de jeux pour ton argent, calculé au centime près (jusqu’à {BUDGET_MAX} €). Les jeux que tu as, que tu as finis ou écartés, et ceux sans prix, ne comptent pas.
          </p>
          <div className="grille2">
            <div className="panneau compteur rose"><b>{euros(res.total)}</b><span>Total</span></div>
            <div className="panneau compteur"><b>{euros(res.reste)}</b><span>Reste</span></div>
          </div>
          {res.jeux.length === 0 ? (
            <p className="doux" style={{ margin: 0 }}>Aucun jeu ne rentre dans ce budget.</p>
          ) : (
            <table className="simple">
              <tbody>
                {res.jeux.map((x) => {
                  const p = prixDe(ctx, x.jeu).principal!;
                  return (
                    <tr key={x.jeu.n}>
                      <td>{x.jeu.n}<div className="petit">{p.libelle}{p.detail ? ` · ${p.detail}` : ''}</div></td>
                      <td className="n">{euros(x.prix)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <p className="petit" style={{ margin: 0 }}><span className="mono">{res.jeux.length}</span> jeux choisis parmi <span className="mono">{res.candidats}</span> possibles.</p>
        </div>
      </Section>
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
