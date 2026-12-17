import { useState } from 'react';
import { useEtat } from '../etat';
import { gid } from '../logique';
import { nettoyerAjout } from '../sauvegarde';
import type { Statut } from '../types';

/** Ajouter un jeu toi-même (gardé dans le téléphone et dans ta sauvegarde). */
export function AjoutJeu({ fermer }: { fermer: () => void }) {
  const { ctx, ajouterJeu, ajouts, retirerAjout, definirStatut, notifier } = useEtat();
  const [n, setN] = useState('');
  const [y, setY] = useState(String(new Date().getFullYear()));
  const [p, setP] = useState('PS5');
  const [g, setG] = useState('aventure');
  const [t, setT] = useState(-1);
  const [m, setM] = useState('s');
  const [st, setSt] = useState<Statut | ''>('veux');
  const existe = n.trim() ? ctx.donnees.jeux.find((j) => gid(j.n) === gid(n.trim())) : undefined;
  const valider = () => {
    const j = nettoyerAjout({ n, y: Number(y), p, g, m, t });
    if (!j || existe) return;
    ajouterJeu(j);
    if (st) setTimeout(() => definirStatut(j, st), 0);
    notifier('Jeu ajouté', j.n);
    setN('');
  };
  return (
    <section className="panneau pile" aria-label="Ajouter un jeu">
      <div className="ligne entre"><b>Ajouter un jeu</b><button className="btn mini gris" onClick={fermer}>Fermer</button></div>
      <input className="champ" placeholder="Nom exact du jeu" aria-label="Nom du jeu" value={n} onChange={(e) => setN(e.target.value)} />
      {existe && <span className="petit" style={{ color: 'var(--alerte)' }}>Déjà dans la liste : « {existe.n} ».</span>}
      <div className="grille2">
        <input className="champ mono" inputMode="numeric" aria-label="Année de sortie" value={y} onChange={(e) => setY(e.target.value)} />
        <select className="champ" aria-label="Console" value={p} onChange={(e) => setP(e.target.value)}>{['PS5', 'PS4', 'PS4/PS5'].map((x) => <option key={x}>{x}</option>)}</select>
        <select className="champ" aria-label="Genre" value={g} onChange={(e) => setG(e.target.value)}>{Object.entries(ctx.donnees.genres).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="champ" aria-label="Niveau" value={t} onChange={(e) => setT(Number(e.target.value))}>{[3, 2, 1, 0, -2, -1].map((k) => <option key={k} value={k}>{ctx.donnees.niveaux[String(k)]}</option>)}</select>
        <select className="champ" aria-label="Façon de jouer" value={m} onChange={(e) => setM(e.target.value)}>
          <option value="s">Solo</option><option value="sl">Solo + coop canapé</option><option value="sc">Solo + coop en ligne</option><option value="se">Solo + multi en ligne</option><option value="ce">Coop et multi en ligne</option>
        </select>
        <select className="champ" aria-label="Statut de départ" value={st} onChange={(e) => setSt(e.target.value as Statut | '')}>
          <option value="veux">Je veux</option><option value="">À trier</option><option value="aie">Je l’ai</option><option value="encours">En cours</option>
        </select>
      </div>
      <button className="btn" onClick={valider} disabled={n.trim().length < 2 || !!existe}>Ajouter</button>
      <p className="petit" style={{ margin: 0 }}>Pas de jaquette pour ces jeux (RAWG n’est appelé que par GitHub). Pour l’avoir avec sa jaquette, ajoute-le aussi au fichier de données.</p>
      {ajouts.length > 0 && (
        <details className="repli">
          <summary>Tes jeux ajoutés ({ajouts.length})</summary>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="pile">
            {ajouts.map((j) => <li key={j.n} className="ligne entre"><span>{j.n}</span><button className="btn mini gris" onClick={() => retirerAjout(j.n)} aria-label={`Retirer ${j.n}`}>Retirer</button></li>)}
          </ul>
        </details>
      )}
    </section>
  );
}
