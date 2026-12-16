import { useEtat } from '../etat';
import { CreditRawg, Section } from '../composants';
import { gid } from '../logique';

export function Diagnostic({ fermer }: { fermer: () => void }) {
  const { rawg, ctx } = useEtat();
  const r = rawg?.rapport;
  const avecImage = ctx.donnees.jeux.filter((j) => rawg?.jeux[gid(j.n)]?.image).length;
  return (
    <div className="ecran">
      <div className="ligne entre">
        <h1 className="titre-neon">Diagnostic RAWG</h1>
        <button className="btn mini gris" onClick={fermer}>Retour</button>
      </div>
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
            <span className="petit">Pour corriger une jaquette : ajoute le jeu dans data/rawg-corrections.json (voir le mode d’emploi).</span>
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
    </div>
  );
}
