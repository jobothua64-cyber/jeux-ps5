import { useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { useReglages } from '../reglages';
import { CreditRawg, EtatVide, Fiche, Jaquette, Section, useChangerStatut } from '../composants';
import { Rangee } from './Accueil';
import { contraire, courts, mystere, parcours, passerelle } from '../analyse';
import { estPossede, noteSur100, statutDe } from '../logique';
import type { Jeu } from '../types';
import { Ico } from '../icones';

/** Explorer : des façons originales de trouver ton prochain jeu. */
export function Explorer({ retour }: { retour: () => void }) {
  const { ctx, infoRawg, profil } = useEtat();
  const { r, maj } = useReglages();
  const changer = useChangerStatut();
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [graine, setGraine] = useState(() => Math.floor(Math.random() * 100000));
  const [revele, setRevele] = useState(false);
  const [maxH, setMaxH] = useState(10);
  const [aMoi, setAMoi] = useState(false);
  const [genre, setGenre] = useState(() => Object.keys(ctx.donnees.genres)[0]);
  const [nomA, setNomA] = useState('');
  const [nomB, setNomB] = useState('');
  const mys = useMemo(() => mystere(ctx, infoRawg, graine), [ctx, infoRawg, graine]);
  const ctr = useMemo(() => contraire(ctx, infoRawg, profil), [ctx, infoRawg, profil]);
  const crt = useMemo(() => courts(ctx, infoRawg, maxH, aMoi), [ctx, infoRawg, maxH, aMoi]);
  const prc = useMemo(() => parcours(ctx, infoRawg, genre), [ctx, infoRawg, genre]);
  const references = useMemo(() => ctx.donnees.jeux.filter((j) => { const s = statutDe(ctx, j); return s === 'veux' || estPossede(s); }), [ctx]);
  const ja = references.find((j) => j.n.toLowerCase() === nomA.trim().toLowerCase());
  const jb = references.find((j) => j.n.toLowerCase() === nomB.trim().toLowerCase());
  const pass = useMemo(() => (ja && jb ? passerelle(ctx, infoRawg, ja, jb) : []), [ctx, infoRawg, ja, jb]);
  const info = mys ? infoRawg(mys) : undefined;

  return (
    <div className="ecran">
      <div className="ligne entre">
        <button className="btn mini gris rond" onClick={retour}>‹ Accueil</button>
        <label className="ligne petit" style={{ gap: 6 }}><input type="checkbox" checked={r.sansNotes} onChange={() => maj({ sansNotes: !r.sansNotes })} style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} />Cacher les notes partout</label>
      </div>
      <h1 className="titre-neon">Explorer</h1>

      <Section titre="Jeu mystère" icone="cadeau">
        {mys ? (
          <div className="ligne" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }} data-testid="mystere">
            <div className={`mystere ${revele ? 'revele' : ''}`} onClick={() => revele && setFiche(mys)}><Jaquette jeu={mys} className="vignette" titre={false} /></div>
            <div className="pile" style={{ gap: 4, flex: 1 }}>
              <b style={{ fontSize: '1.1rem' }}>{revele ? mys.n : '???'}</b>
              <span className="petit">{ctx.donnees.genres[mys.g]} · {mys.y || 'année ?'}{info?.duree ? ` · ≈ ${info.duree} h` : ''}</span>
              {info?.genres?.length ? <span className="petit">Genres RAWG : {info.genres.join(', ')}</span> : null}
              <span className="petit">Très bien noté ({Math.round(noteSur100({ ...mys, rawg: info }))}/100, RAWG), jamais trié par toi.</span>
              <div className="ligne">
                {!revele ? <button className="btn mini" onClick={() => setRevele(true)}>Révéler</button> : <button className="btn mini" onClick={() => changer(mys, 'veux')}><Ico n="coeur" taille={16} /> Je veux</button>}
                <button className="btn mini gris" onClick={() => { setGraine((g) => g + 7919); setRevele(false); }}>Un autre</button>
              </div>
            </div>
          </div>
        ) : <p className="petit">Les découvertes arrivent après la mise à jour RAWG du site.</p>}
      </Section>

      <Section titre="Entre deux jeux" icone="lien">
        <p className="petit" style={{ margin: '0 0 6px' }}>Choisis deux jeux que tu aimes : voici ceux qui ont un peu des deux.</p>
        <div className="grille2">
          <input className="champ" list="ref-jeux" placeholder="1er jeu" aria-label="Premier jeu" value={nomA} onChange={(e) => setNomA(e.target.value)} />
          <input className="champ" list="ref-jeux" placeholder="2e jeu" aria-label="Deuxième jeu" value={nomB} onChange={(e) => setNomB(e.target.value)} />
        </div>
        <datalist id="ref-jeux">{references.map((j) => <option key={j.n} value={j.n} />)}</datalist>
        {ja && jb && (pass.length ? <div style={{ marginTop: 8 }}><Rangee jeux={pass} ouvrir={setFiche} /></div> : <p className="petit">Rien en commun entre ces deux-là.</p>)}
      </Section>

      <Section titre="Jeux courts" icone="chrono">
        <div className="segment" role="group" aria-label="Durée maximale">
          {[5, 10, 15, 20].map((h) => <button key={h} aria-pressed={maxH === h} onClick={() => setMaxH(h)}>≤ {h} h</button>)}
        </div>
        <div className="segment" role="group" aria-label="Parmi" style={{ marginTop: 6 }}>
          <button aria-pressed={!aMoi} onClick={() => setAMoi(false)}>À découvrir</button>
          <button aria-pressed={aMoi} onClick={() => setAMoi(true)}>Déjà à moi</button>
        </div>
        {crt.length ? <div style={{ marginTop: 8 }}><Rangee jeux={crt} ouvrir={setFiche} legende={(j) => `≈ ${infoRawg(j)?.duree} h`} /></div> : <p className="petit">Aucun jeu avec une durée RAWG connue sous {maxH} h.</p>}
      </Section>

      <Section titre="Parcours en 3 jeux" icone="route">
        <select className="champ" aria-label="Genre du parcours" value={genre} onChange={(e) => setGenre(e.target.value)}>
          {Object.entries(ctx.donnees.genres).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <ol className="parcours">
          {prc.map((p) => (
            <li key={p.etape}>
              <span className="petit">{p.etape}</span>
              {p.jeu ? <button className="lien" onClick={() => setFiche(p.jeu!)}><b>{p.jeu.n}</b> <span className="petit">≈ {infoRawg(p.jeu)?.duree} h</span></button> : <span className="petit">— rien de connu</span>}
            </li>
          ))}
        </ol>
      </Section>

      <Section titre="Le contraire de tes goûts" icone="melanger">
        {ctr.jeux.length ? (
          <>
            <p className="petit" style={{ margin: '0 0 6px' }}>Les meilleurs jeux des genres que tu écartes le plus : {ctr.genres.join(', ')}.</p>
            <Rangee jeux={ctr.jeux} ouvrir={setFiche} />
          </>
        ) : <EtatVide icone="melanger" texte="Trie encore quelques jeux pour que je repère ce que tu écartes." />}
      </Section>
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
