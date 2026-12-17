import { useEtat } from '../etat';
import { CreditRawg, Section, useCopier } from '../composants';
import { gid, santeDonnees } from '../logique';
import { Ico } from '../icones';

export function Diagnostic({ fermer }: { fermer: () => void }) {
  const { rawg, ctx, infoRawg } = useEtat();
  const sante = santeDonnees(ctx, (j) => !!infoRawg(j)?.image);
  const r = rawg?.rapport;
  const { copier, modal } = useCopier();
  const texte = () => [
    'Corrige les jaquettes RAWG de mon appli « Ta liste PS5 » (fichier data/rawg-corrections.json).',
    '',
    'Douteux (mon nom → trouvé sur RAWG, slug, année) :',
    ...(r?.douteux ?? []).map((d) => `- ${d.n} → ${d.trouve} (${d.slug}, ${d.annee ?? '?'})`),
    '',
    'Non trouvés :',
    ...(r?.introuvables ?? []).map((n) => `- ${n}`),
  ].join('\n');
  const avecImage = ctx.donnees.jeux.filter((j) => rawg?.jeux[gid(j.n)]?.image).length;
  return (
    <div className="ecran">
      <div className="ligne entre">
        <h1 className="titre-neon">Diagnostic</h1>
        <button className="btn mini gris" onClick={fermer}>Retour</button>
      </div>
      <Section titre="Santé des données">
        <div className="pile">
          {([
            ['Tes jeux sans jaquette', sante.sansImage.map((j) => j.n)],
            ['Je veux sans aucun prix', sante.veuxSansPrix.map((j) => j.n)],
            ['Noms qui se ressemblent (doublons ?)', sante.doublons.map((l) => l.join(' / '))],
            ['Jeux sans avis (niveau « ? »)', sante.sansAvis.map((j) => j.n)],
            ['Jeux corrigés par toi', sante.corriges.map((j) => j.n)],
          ] as [string, string[]][]).map(([t, l]) => (
            <details key={t} className="repli" data-testid="sante">
              <summary><Ico n={l.length ? 'alerte' : 'coche'} taille={16} /> {t} : <span className="mono">{l.length}</span></summary>
              {l.length > 0 && <ul className="petit" style={{ margin: 0, paddingLeft: 18 }}>{l.slice(0, 60).map((x) => <li key={x}>{x}</li>)}{l.length > 60 && <li>… et {l.length - 60} autres</li>}</ul>}
            </details>
          ))}
        </div>
      </Section>
      <Section titre="Résumé">
        {!rawg ? (
          <p style={{ margin: 0 }}>Le rapport n’est pas encore chargé.</p>
        ) : (
          <div className="pile">
            <span>Jeux avec une jaquette : <span className="mono">{avecImage}</span> / <span className="mono">{ctx.donnees.jeux.length}</span></span>
            <span>Correspondances douteuses : <span className="mono">{r?.douteux.length ?? 0}</span></span>
            <span>Jeux non trouvés : <span className="mono">{r?.introuvables.length ?? 0}</span></span>
            {r?.genere && <span className="petit">Mis à jour le {new Date(r.genere).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}</span>}
            {r?.message && <span className="petit">{r.message}</span>}
            <span className="petit">Pour corriger une jaquette : ajoute le jeu dans data/rawg-corrections.json (voir le mode d’emploi), ou copie la liste et envoie-la à Claude.</span>
            {r && (r.douteux.length > 0 || r.introuvables.length > 0) && (
              <button className="btn cyan" onClick={() => copier(texte(), 'Liste copiée : colle-la à Claude.')}>Copier la liste pour Claude</button>
            )}
          </div>
        )}
      </Section>
      {r && r.douteux.length > 0 && (
        <Section titre="À vérifier">
          <table className="simple">
            <thead><tr><th>Ton jeu</th><th>Trouvé sur RAWG</th></tr></thead>
            <tbody>
              {r.douteux.map((d) => (
                <tr key={d.n}>
                  <td>{d.n}</td>
                  <td><a href={`https://rawg.io/games/${d.slug}`} target="_blank" rel="noopener noreferrer">{d.trouve}</a><div className="petit">{d.annee ?? '—'} · ressemblance {Math.round(d.score * 100)} %</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
      {r && r.introuvables.length > 0 && (
        <Section titre="Non trouvés">
          <ul className="petit" style={{ margin: 0, paddingLeft: 18 }}>
            {r.introuvables.map((n) => <li key={n} style={{ color: 'var(--texte)' }}>{n}</li>)}
          </ul>
        </Section>
      )}
      <CreditRawg />
      {modal}
    </div>
  );
}
