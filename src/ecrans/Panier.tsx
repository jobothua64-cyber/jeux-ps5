import { useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { Rangee } from './Accueil';
import { EtatVide, Fiche, Jaquette, NiveauPastille, Section, telecharger, useCopier } from '../composants';
import { budget, BUDGET_MAX, dateFr, depensesMois, estDecouverte, euros, prixParHeure, statutDe, texteCadeaux, texteICS, panier, prixDe, SOURCES_BUDGET, texteJeVeux, veuxEnSoldes, type SourceBudget, type TriPanier } from '../logique';
import type { Jeu } from '../types';
import { Ico } from '../icones';

const PRIO = { 1: 'Vite', 2: 'Normal', 3: 'Un jour' } as const;

/** Panier = tes « Je veux » (décision du 16/12/2026). L'ancien panier Amazon est passé dans le swipe. */
export function Panier() {
  const { ctx, modifierChoix, infoRawg, notifier } = useEtat();
  const { copier, modal } = useCopier();
  const [tri, setTri] = useState<TriPanier | 'heure'>('prix');
  const lignes = useMemo(() => {
    if (tri !== 'heure') return panier(ctx, tri);
    // Prix par heure (durée RAWG) : les plus rentables d'abord, les inconnus à la fin
    const pph = (l: ReturnType<typeof panier>[number]) => prixParHeure(l.prix, infoRawg(l.jeu)?.duree) ?? Infinity;
    return panier(ctx, 'prix').sort((a, b) => pph(a) - pph(b));
  }, [ctx, tri, infoRawg]);
  const [budgetMois, setBudgetMois] = useState(() => localStorage.getItem('ta-liste-ps5:budget-mois') ?? '');
  const mois = useMemo(() => depensesMois(ctx), [ctx]);
  const plafond = parseFloat(budgetMois.replace(',', '.')) || 0;
  const calendrier = () => {
    const l: { nom: string; date: string; detail?: string }[] = [];
    for (const [d, nom, phrase] of ctx.donnees.sorties2027) { const iso = dateFr(d); if (iso) l.push({ nom, date: iso, detail: phrase }); }
    for (const j of ctx.donnees.jeux) {
      const r = infoRawg(j)?.released;
      if (r && Date.parse(r) > ctx.maintenant.getTime() && ['veux', 'plustard', ''].includes(statutDe(ctx, j)) && !estDecouverte(j) && !l.some((x) => x.nom === j.n)) l.push({ nom: j.n, date: r, detail: 'Date RAWG, à revérifier' });
    }
    telecharger('sorties-ps5.ics', texteICS(l), 'text/calendar;charset=utf-8');
    notifier('Calendrier', `${l.length} sorties : ouvre le fichier pour les ajouter à ton agenda.`);
  };
  const [somme, setSomme] = useState('100');
  const [source, setSource] = useState<SourceBudget>('panier');
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const euro = Math.min(BUDGET_MAX, Math.max(0, parseFloat(somme.replace(',', '.')) || 0));
  const res = useMemo(() => budget(ctx, euro, source), [ctx, euro, source]);
  const connus = lignes.filter((l) => l.prix != null);
  const total = Math.round(connus.reduce((s, l) => s + (l.prix ?? 0), 0) * 100) / 100;
  const bonsPlans = lignes.filter((l) => l.sousCible);
  const soldes = veuxEnSoldes(ctx);
  // Durée moyenne RAWG des jeux du panier (quand elle est connue)
  const heures = lignes.reduce((h, l) => h + (infoRawg(l.jeu)?.duree ?? 0), 0);

  const swiperPanier = () => {
    localStorage.setItem('ta-liste-ps5:swipe', JSON.stringify({ mode: 'panier', f: {} }));
    location.hash = 'swipe';
  };

  return (
    <div className="ecran colonnes">
      <div className="large ligne entre">
        <h1 className="titre-neon">Mon panier</h1>
        <div className="ligne">
          <button className="btn mini" onClick={swiperPanier} disabled={!lignes.length}>Revoir en swipe</button>
          <button className="btn mini gris" onClick={() => copier(texteJeVeux(ctx), 'Ton panier est copié.')} disabled={!lignes.length}>Copier</button>
          <button className="btn mini gris" onClick={() => copier(texteCadeaux(ctx), 'Ta liste de cadeaux est copiée : colle-la dans un message.')} disabled={!lignes.length}><Ico n="cadeau" taille={16} /> Cadeaux</button>
          <button className="btn mini gris" onClick={calendrier}><Ico n="calendrier" taille={16} /> Sorties</button>
        </div>
      </div>

      <div className="large grille3">
        <div className="panneau compteur rose"><b>{lignes.length}</b><span>jeux{heures > 0 ? ` · ≈ ${heures} h` : ''}</span></div>
        <div className="panneau compteur cyan"><b style={{ fontSize: '1.15rem' }}>{euros(total)}</b><span>{connus.length} prix connus</span></div>
        <div className="panneau compteur jaune"><b>{bonsPlans.length + soldes.length}</b><span>bons plans</span></div>
      </div>

      {(bonsPlans.length > 0 || soldes.length > 0) && (
        <Section titre="Bons plans" className="alerte large">
          <Rangee
            jeux={[...bonsPlans.map((l) => l.jeu), ...soldes.filter((j) => !bonsPlans.some((l) => l.jeu === j))]}
            ouvrir={setFiche}
            legende={(j) => {
              const bp = bonsPlans.find((l) => l.jeu === j);
              return bp
                ? <span className="mono" style={{ color: 'var(--accent2)' }}>{euros(bp.prix)} <small>≤ cible</small></span>
                : <span className="mono" style={{ color: 'var(--alerte)' }}>{euros(ctx.donnees.soldesPSStore.prix[j.n][0])}</span>;
            }}
          />
        </Section>
      )}

      <section className="panneau large" aria-label="Jeux du panier">
        <div className="ligne entre" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>Je veux</h2>
          <div className="segment" role="group" aria-label="Trier le panier">
            {([['prix', 'Prix'], ['prio', 'Priorité'], ['niveau', 'Niveau'], ['heure', '€/h']] as const).map(([v, l]) => (
              <button key={v} aria-pressed={tri === v} onClick={() => setTri(v)} style={{ padding: '0 12px' }}>{l}</button>
            ))}
          </div>
        </div>
        {lignes.length === 0 ? (
          <EtatVide icone="coeur" texte="Ton panier est vide. Glisse des jeux à droite dans le swipe." />
        ) : (
          <div className="pile" style={{ gap: 0 }}>
            {lignes.map((l) => {
              const p = prixDe(ctx, l.jeu).principal;
              return (
                <div key={l.jeu.n} data-testid="ligne-panier" className="ligne" style={{ flexWrap: 'nowrap', alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid var(--ligne)' }}>
                  <div className="cliquable" onClick={() => setFiche(l.jeu)}><Jaquette jeu={l.jeu} className="vignette-panier" titre={false} /></div>
                  <div className="pile" style={{ gap: 4, flex: 1, minWidth: 0 }}>
                    <b className="cliquable" onClick={() => setFiche(l.jeu)}>{l.jeu.n}</b>
                    <div className="ligne"><NiveauPastille jeu={l.jeu} />{l.sousCible && <span className="pastille jaune">Sous ta cible</span>}</div>
                    <div className="segment" role="group" aria-label={`Priorité de ${l.jeu.n}`} style={{ maxWidth: 260 }}>
                      {([1, 2, 3] as const).map((n) => (
                        <button key={n} aria-pressed={l.prio === n} onClick={() => modifierChoix(l.jeu, { prio: n })} style={{ minHeight: 32, fontSize: '0.75rem' }}>{PRIO[n]}</button>
                      ))}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="prix-principal">{euros(l.prix)}</div>
                    {p && <div className="petit">{p.libelle}</div>}
                    {l.cible != null && <div className="petit">cible {euros(l.cible)}</div>}
                    {prixParHeure(l.prix, infoRawg(l.jeu)?.duree) != null && <div className="petit mono" title="Prix divisé par la durée moyenne RAWG">{euros(prixParHeure(l.prix, infoRawg(l.jeu)?.duree))}/h</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Section titre="Ce mois-ci" className="large">
        <div className="pile">
          <div className="ligne entre" style={{ flexWrap: 'nowrap' }}>
            <span><b className="mono" style={{ fontSize: '1.3rem' }}>{euros(mois.total)}</b> <span className="petit">dépensés ({mois.jeux.length} achat{mois.jeux.length > 1 ? 's' : ''}{mois.sansPrix ? `, ${mois.sansPrix} sans prix` : ''})</span></span>
            <label className="ligne petit" style={{ flex: 'none' }}>Budget
              <input className="champ mono" style={{ width: 80 }} inputMode="decimal" placeholder="—" value={budgetMois} aria-label="Budget du mois en euros" onChange={(e) => { setBudgetMois(e.target.value); localStorage.setItem('ta-liste-ps5:budget-mois', e.target.value); }} />€
            </label>
          </div>
          {plafond > 0 && (
            <div className={`barre ${mois.total > plafond ? 'rose' : 'cyan'}`} role="progressbar" aria-label="Budget du mois" aria-valuenow={mois.total} aria-valuemin={0} aria-valuemax={plafond}><i style={{ width: `${Math.min(100, (mois.total / plafond) * 100)}%` }} /></div>
          )}
          <p className="petit" style={{ margin: 0 }}>{plafond > 0 ? (mois.total > plafond ? `Dépassé de ${euros(Math.round((mois.total - plafond) * 100) / 100)}.` : `Il te reste ${euros(Math.round((plafond - mois.total) * 100) / 100)}.`) : 'Un achat est noté quand tu passes un jeu à « Je l’ai », avec le prix connu à ce moment-là.'}</p>
        </div>
      </Section>

      <Section titre="Budget" className="accent large">
        <div className="pile">
          <div className="ligne" style={{ flexWrap: 'nowrap' }}>
            <label className="ligne" style={{ flex: 'none' }}>
              J'ai
              <input className="champ mono" style={{ width: 110 }} inputMode="decimal" value={somme} aria-label="Mon budget en euros" onChange={(e) => setSomme(e.target.value)} />
              €
            </label>
            <select className="champ" aria-label="Jeux pris en compte" value={source} onChange={(e) => setSource(e.target.value as SourceBudget)}>
              {SOURCES_BUDGET.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="grille2">
            <div className="panneau plat compteur rose"><b style={{ fontSize: '1.2rem' }}>{euros(res.total)}</b><span>Total</span></div>
            <div className="panneau plat compteur"><b style={{ fontSize: '1.2rem' }}>{euros(res.reste)}</b><span>Reste</span></div>
          </div>
          {res.jeux.length === 0 ? (
            <p className="doux" style={{ margin: 0 }}>Aucun jeu ne rentre dans ce budget.</p>
          ) : (
            <table className="simple">
              <tbody>
                {res.jeux.map((x) => {
                  const p = prixDe(ctx, x.jeu).principal!;
                  return <tr key={x.jeu.n}><td>{x.jeu.n}<div className="petit">{p.libelle}</div></td><td className="n">{euros(x.prix)}</td></tr>;
                })}
              </tbody>
            </table>
          )}
          <p className="petit" style={{ margin: 0 }}>Le meilleur lot pour ton argent, au centime près (jusqu’à {BUDGET_MAX} €). Tes priorités comptent. <span className="mono">{res.jeux.length}</span> jeux sur <span className="mono">{res.candidats}</span>.</p>
        </div>
      </Section>
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
      {modal}
    </div>
  );
}
