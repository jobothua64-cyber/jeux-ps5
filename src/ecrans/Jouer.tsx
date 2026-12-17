import { useMemo, useState } from 'react';
import { Ico } from '../icones';
import { useEtat } from '../etat';
import { CreditRawg, EtatVide, Fiche, Jaquette, NiveauPastille, useChangerStatut } from '../composants';
import { quelJeuJouer, statutDe, type Envie, type Temps } from '../logique';
import type { Jeu } from '../types';
import { collerHumeur, HUMEURS } from '../analyse';
import { gid } from '../logique';

/** « Quel jeu jouer maintenant ? » : parmi tes jeux (en cours, pas commencés, à rejouer). */
export function Jouer({ retour }: { retour: () => void }) {
  const { ctx } = useEtat();
  const changer = useChangerStatut();
  const [e, setE] = useState<Envie>({ temps: 'soiree', genre: '', avec: '' });
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [humeur, setHumeur] = useState('');
  const bonus = useMemo(() => (humeur ? (j: Jeu) => {
    const h = HUMEURS.find((x) => x.id === humeur)!;
    const k = collerHumeur(j, ctx.choix[gid(j.n)] ?? {}, humeur);
    return k === 2 ? { s: 6, raison: `Tu l’as noté « ${h.label} »` } : k === 1 ? { s: 2, raison: `Son genre colle à « ${h.label} »` } : { s: -3 };
  } : undefined), [humeur, ctx.choix]);
  const res = useMemo(() => quelJeuJouer(ctx, e, 3, bonus), [ctx, e, bonus]);
  // Double programme : un court pour ce soir + un long pour le week-end
  const duo = useMemo(() => {
    const c = quelJeuJouer(ctx, { ...e, temps: 'court' }, 1, bonus)[0]?.jeu;
    const l = quelJeuJouer(ctx, { ...e, temps: 'long' }, 2, bonus).map((x) => x.jeu).find((x) => x !== c);
    return c && l ? [c, l] : null;
  }, [ctx, e, bonus]);
  // Tirage au sort parmi tes jeux à toi pas finis
  const pasFinis = ctx.donnees.jeux.filter((j) => ['aie', 'encours', 'rejouer'].includes(statutDe(ctx, j)));
  const [tire, setTire] = useState<Jeu | null>(null);
  const tirer = () => setTire(pasFinis.length ? pasFinis[Math.floor(Math.random() * pasFinis.length)] : null);
  const T: [Temps, string][] = [['court', '30 min'], ['soiree', 'Une soirée'], ['long', 'Un week-end']];
  return (
    <div className="ecran">
      <div className="ligne entre">
        <button className="btn mini gris rond" onClick={retour} aria-label="Retour">‹ Accueil</button>
      </div>
      <h1 className="titre-neon">Quel jeu jouer ?</h1>
      <section className="panneau pile">
        <div className="petit">J'ai</div>
        <div className="segment" role="group" aria-label="Temps disponible">
          {T.map(([v, l]) => <button key={v} aria-pressed={e.temps === v} onClick={() => setE({ ...e, temps: v })}>{l}</button>)}
        </div>
        <div className="petit">Je joue</div>
        <div className="segment" role="group" aria-label="Avec qui">
          {([['', 'Peu importe'], ['solo', 'Seul'], ['coop', 'À plusieurs']] as const).map(([v, l]) => <button key={v} aria-pressed={e.avec === v} onClick={() => setE({ ...e, avec: v })}>{l}</button>)}
        </div>
        <div className="petit">Humeur</div>
        <div className="puces" role="group" aria-label="Humeur">
          {HUMEURS.map((h) => <button key={h.id} className={`btn mini ${humeur === h.id ? 'actif-cyan' : 'gris'}`} aria-pressed={humeur === h.id} onClick={() => setHumeur(humeur === h.id ? '' : h.id)}><Ico n={h.icone} taille={16} /> {h.label}</button>)}
        </div>
        <label className="ligne petit" style={{ gap: 6 }}><input type="checkbox" checked={!!e.installe} onChange={() => setE({ ...e, installe: !e.installe })} style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} />Seulement les jeux installés</label>
        <div className="petit">Genre</div>
        <div className="puces" aria-label="Envie">
          <button className={`btn mini ${!e.genre ? 'actif-cyan' : 'gris'}`} onClick={() => setE({ ...e, genre: '' })}>Toutes envies</button>
          {Object.entries(ctx.donnees.genres).map(([k, v]) => (
            <button key={k} className={`btn mini ${e.genre === k ? 'actif-cyan' : 'gris'}`} onClick={() => setE({ ...e, genre: e.genre === k ? '' : k })}>{v}</button>
          ))}
        </div>
      </section>
      <div className="ligne" style={{ flexWrap: 'nowrap' }}>
        <button className="btn" style={{ flex: 1 }} onClick={tirer} disabled={!pasFinis.length}><Ico n="de" /> Au hasard parmi mes {pasFinis.length} jeux pas finis</button>
        <button className="btn gris" onClick={() => { location.hash = 'pote'; }} title="Jeux coop en commun avec un pote"><Ico n="pote" /> À deux</button>
      </div>
      {tire && (
        <article className="panneau accent ligne" style={{ flexWrap: 'nowrap' }} data-testid="tirage">
          <div className="cliquable" onClick={() => setFiche(tire)}><Jaquette jeu={tire} className="vignette" titre={false} /></div>
          <div className="pile" style={{ gap: 4, flex: 1 }}>
            <span className="petit">Le sort a choisi</span>
            <b style={{ fontSize: '1.15rem' }}>{tire.n}</b>
            <div className="ligne">
              {statutDe(ctx, tire) !== 'encours' && <button className="btn mini" onClick={() => changer(tire, 'encours')}>▶ Je lance</button>}
              <button className="btn mini gris" onClick={tirer}>Relancer</button>
            </div>
          </div>
        </article>
      )}
      {duo && (
        <div className="panneau plat ligne" style={{ flexWrap: 'nowrap', gap: 8 }} data-testid="double-programme">
          <Ico n="film" taille={22} />
          <span className="petit">Double programme : <button className="lien" onClick={() => setFiche(duo[0])}><b>{duo[0].n}</b></button> pour une petite session, <button className="lien" onClick={() => setFiche(duo[1])}><b>{duo[1].n}</b></button> pour quand tu as du temps.</span>
        </div>
      )}
      {res.length === 0 ? (
        <EtatVide icone="manette" texte="Marque d'abord des jeux « Je l'ai » ou « En cours »." />
      ) : (
        res.map((s, i) => (
          <article key={s.jeu.n} className={`panneau ${i === 0 ? 'accent' : ''}`} data-testid="suggestion">
            <div className="ligne" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <div className="cliquable" onClick={() => setFiche(s.jeu)}><Jaquette jeu={s.jeu} className="vignette" titre={false} /></div>
              <div className="pile" style={{ gap: 4, flex: 1 }}>
                <b style={{ fontSize: i === 0 ? '1.15rem' : '1rem' }}>{i === 0 ? '→ ' : ''}{s.jeu.n}</b>
                <NiveauPastille jeu={s.jeu} />
                <ul className="petit" style={{ margin: 0, paddingLeft: 16 }}>{s.raisons.map((r) => <li key={r}>{r}</li>)}</ul>
                {statutDe(ctx, s.jeu) !== 'encours' && <button className="btn mini" onClick={() => changer(s.jeu, 'encours')}>▶ Je lance</button>}
              </div>
            </div>
          </article>
        ))
      )}
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
