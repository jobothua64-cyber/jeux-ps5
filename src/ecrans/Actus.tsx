import { useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { EtatVide, Fiche, Segment } from '../composants';
import { actusPourMoi } from '../logique';
import type { Actu, Jeu } from '../types';

type Vue = 'moi' | 'tout' | 'psplus' | 'deal';

export function dateCourte(d: string | null) {
  if (!d) return '';
  const j = Math.floor((Date.now() - Date.parse(d)) / 86400000);
  return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : j < 7 ? `il y a ${j} j` : new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function LigneActu({ a, ouvrir }: { a: Actu & { score?: number }; ouvrir: (n: string) => void }) {
  return (
    <article className="actu" data-testid="actu">
      <div style={{ flex: 1, minWidth: 0 }}>
        <a href={a.lien} target="_blank" rel="noopener noreferrer">{a.titre}</a>
        <div className="ligne petit" style={{ marginTop: 4, gap: 6 }}>
          <span className="pastille-source">{a.source} · {dateCourte(a.date)}</span>
          {a.jeux.map((n) => <button key={n} className={`pastille ${a.score && a.score >= 2 ? 'rose' : ''}`} onClick={() => ouvrir(n)}>{n}</button>)}
        </div>
      </div>
    </article>
  );
}

/** Fil d'actus : titres et liens des sites (lus par GitHub chaque matin), tes jeux d'abord. */
export function Actus({ retour }: { retour: () => void }) {
  const { ctx, actus } = useEtat();
  const [vue, setVue] = useState<Vue>('moi');
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const items = useMemo(() => actusPourMoi(ctx, actus?.items ?? []), [ctx, actus]);
  const liste = items.filter((a) =>
    vue === 'moi' ? a.score > 0 && a.cat !== 'deal' : vue === 'tout' ? a.cat !== 'deal' : a.cat === vue,
  ).sort((a, b) => (vue === 'moi' ? b.score - a.score : 0) || (b.date ?? '').localeCompare(a.date ?? ''));
  const ouvrir = (n: string) => { const j = ctx.donnees.jeux.find((x) => x.n === n); if (j) setFiche(j); };

  return (
    <div className="ecran">
      <div className="ligne entre">
        <button className="btn mini gris rond" onClick={retour} aria-label="Retour">‹ Accueil</button>
      </div>
      <h1 className="titre-neon">Actus</h1>
      <Segment label="Quelles actus" valeur={vue} changer={(v) => setVue((v as Vue) || 'moi')} options={[{ v: 'moi', l: 'Tes jeux' }, { v: 'tout', l: 'Tout' }, { v: 'psplus', l: 'PS Plus' }, { v: 'deal', l: 'Bons plans' }]} />
      {!actus?.items?.length ? (
        <EtatVide icone="actus" texte="Pas encore d’actus : elles arrivent à la prochaine publication du site (chaque matin)." />
      ) : liste.length ? (
        <section className="panneau">{liste.slice(0, 80).map((a) => <LigneActu key={a.lien} a={a} ouvrir={ouvrir} />)}</section>
      ) : (
        <EtatVide icone="chercher" texte={vue === 'moi' ? 'Aucune actu ne cite tes jeux en ce moment.' : 'Rien dans cette rubrique pour l’instant.'} />
      )}
      {actus?.genere && (
        <details className="repli">
          <summary>Sources (mis à jour {dateCourte(actus.genere)})</summary>
          <ul className="petit">
            {actus.rapport.map((r) => <li key={r.source}>{r.ok ? '✓' : '✕'} {r.source} : {r.ok ? `${r.n} titres` : 'indisponible'}</li>)}
          </ul>
          <p className="petit">Seuls les titres et les liens sont repris ; l’article reste sur le site d’origine.</p>
        </details>
      )}
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
