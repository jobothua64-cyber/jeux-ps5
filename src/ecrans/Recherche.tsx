import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEtat } from '../etat';
import { Fiche, Jaquette, NiveauPastille, nomStatut } from '../composants';
import { cleFranchise, gid, nomCorrespond, statutDe } from '../logique';
import { correspond, lireRequete } from '../analyse';
import { THEMES, useReglages } from '../reglages';
import { exporterSauvegarde } from '../composants';
import type { Jeu, Statut } from '../types';

const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Recherche globale : par nom, genre, série, année ou statut. Touche « / » sur PC. */
export function Recherche({ fermer }: { fermer: () => void }) {
  const { ctx, infoRawg, choix, notifier, enleves, indexJeux, chargerIndex } = useEtat();
  useEffect(() => { chargerIndex(); }, [chargerIndex]);
  const { maj } = useReglages();
  const [q, setQ] = useState('');
  const aller = (e: string) => { location.hash = e; fermer(); };
  // Palette d'actions : tape un mot (« labo », « clair », « sauvegarde »…)
  const ACTIONS: { mots: string; label: string; faire: () => void }[] = [
    { mots: 'labo conseils analyse stats statistiques', label: 'Ouvrir le Labo', faire: () => aller('labo') },
    { mots: 'temps pile heures rythme', label: 'Labo : le temps de ta pile', faire: () => { location.hash = 'labo?temps'; fermer(); } },
    { mots: 'argent depenses budget economies', label: 'Labo : ton argent', faire: () => { location.hash = 'labo?argent'; fermer(); } },
    { mots: 'explorer mystere decouvrir courts parcours', label: 'Explorer', faire: () => aller('explorer') },
    { mots: 'mur musee collection jaquettes finis', label: 'Ma collection (mur, musée 3D)', faire: () => aller('mur') },
    { mots: 'jouer ce soir quel jeu', label: 'Quel jeu jouer ?', faire: () => aller('jouer') },
    { mots: 'swipe trier', label: 'Lancer le swipe', faire: () => aller('swipe') },
    { mots: 'panier achat', label: 'Mon panier', faire: () => aller('panier') },
    { mots: 'actus news actualites', label: 'Actus', faire: () => aller('actus') },
    { mots: 'pote ami deux', label: 'Avec un pote', faire: () => aller('pote') },
    { mots: 'series franchises sagas', label: 'Mes séries', faire: () => aller('series') },
    { mots: 'sauvegarde exporter backup', label: 'Exporter ma sauvegarde', faire: async () => { if (await exporterSauvegarde(choix)) notifier('Sauvegarde', 'Fichier prêt.'); fermer(); } },
    ...THEMES.map((t) => ({ mots: `theme style ${norm(t.label)}`, label: `Style ${t.label}`, faire: () => { maj({ theme: t.id, jourNuit: false }); fermer(); } })),
  ];
  const actions = useMemo(() => {
    const m = norm(q).trim();
    if (m.length < 3) return [];
    return ACTIONS.filter((a) => norm(a.label).includes(m) || a.mots.split(' ').some((x) => x.startsWith(m))).slice(0, 4);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const requete = useMemo(() => lireRequete(q, ctx.donnees.genres), [q, ctx.donnees.genres]);
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => {
    champ.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !fiche && fermer();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [fermer, fiche]);

  // Phrase comprise (ex. « mes jeux ps5 pas commencés sous 20 € ») : filtres. Rien trouvé → recherche par nom.
  const resPhrase = useMemo(() => (requete.compris.length
    ? ctx.donnees.jeux
      .filter((j) => correspond(ctx, infoRawg, j, requete))
      .map((j) => ({ j, st: statutDe(ctx, j) as string, score: (statutDe(ctx, j) ? 2 : 0) + j.t / 10 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 80)
    : []), [ctx, infoRawg, requete]);
  const resNom = useMemo(() => {
    const mots = norm(q).split(/\s+/).filter(Boolean);
    if (!mots.length || resPhrase.length) return [];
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
  }, [q, ctx, resPhrase.length]);
  const res = resPhrase.length ? resPhrase : resNom;
  // Hors de ta liste : jeux enlevés par le tri + tous les autres jeux PS4/PS5 vus sur RAWG
  const autres = useMemo(() => {
    if (norm(q).trim().length < 2 || resPhrase.length) return [];
    const dans = new Set(ctx.donnees.jeux.map((j) => gid(j.n)));
    const vus = new Set<string>();
    const premier = norm(q).trim().split(/\s+/)[0];
    return [...enleves.map((e) => ({ j: e.jeu, raison: e.raison as string | null })), ...(indexJeux ?? []).map((j) => ({ j, raison: null }))]
      .filter(({ j }) => { const id = gid(j.n); if (dans.has(id) || vus.has(id) || !nomCorrespond(j.n, q)) return false; vus.add(id); return true; })
      .map((x) => ({ ...x, score: (norm(x.j.n).startsWith(premier) ? 3 : 0) + x.j.t + (x.j.rawg?.metacritic ?? 0) / 100 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 30);
  }, [q, resPhrase.length, ctx.donnees.jeux, enleves, indexJeux]);

  return createPortal(
    <>
    <div style={fiche ? { display: 'none' } : undefined} className="voile-modal recherche" role="dialog" aria-modal="true" aria-label="Recherche" onClick={fermer}>
      <div className="feuille" onClick={(e) => e.stopPropagation()}>
        <div className="ligne" style={{ flexWrap: 'nowrap' }}>
          <input ref={champ} className="champ" type="search" placeholder="Nom, ou une phrase : « ps5 coop sous 20 € »" aria-label="Rechercher partout" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn mini gris" onClick={fermer}>Fermer</button>
        </div>
        {resPhrase.length > 0 && (
          <div className="ligne" style={{ gap: 4, margin: '6px 2px 0' }} data-testid="compris">
            <span className="petit">Compris :</span>
            {requete.compris.map((c) => <span key={c} className="pastille cyan">{c}</span>)}
            {requete.mots.length > 0 && <span className="pastille">« {requete.mots.join(' ')} »</span>}
          </div>
        )}
        {actions.length > 0 && (
          <div className="pile" style={{ gap: 2, margin: '6px 0' }}>
            {actions.map((a) => <button key={a.label} className="ligne resultat" onClick={a.faire} data-testid="action-recherche"><b>{a.label}</b></button>)}
          </div>
        )}
        <div className="petit" style={{ margin: '6px 2px' }}>{q ? `${res.length}${res.length >= 50 ? '+' : ''} dans ta liste${autres.length ? ` · ${autres.length}${autres.length >= 30 ? '+' : ''} hors de ta liste` : ''}` : `${ctx.donnees.jeux.length} jeux dans ta liste${indexJeux?.length ? ` + ${indexJeux.length} autres jeux PS4/PS5` : ''} · essaie « jeux courts pas commencés » ou « labo »`}</div>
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
        {autres.length > 0 && (
          <>
            <h3 className="petit" style={{ margin: '12px 2px 4px', textTransform: 'uppercase', letterSpacing: '.06em' }}>Hors de ta liste · tous les jeux PS4/PS5 (RAWG)</h3>
            <div className="pile" style={{ gap: 2 }} data-testid="autres-jeux">
              {autres.map(({ j, raison }) => (
                <button key={j.n} className="ligne resultat" onClick={() => setFiche(j)} data-testid="resultat-hors-liste">
                  <Jaquette jeu={j} className="vignette-mini" titre={false} />
                  <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                    <b>{j.n}</b>
                    <span className="petit" style={{ display: 'block' }}>{[j.y || null, j.p, raison ? `enlevé par le tri : ${raison}` : 'pas dans ta liste'].filter(Boolean).join(' · ')}</span>
                  </span>
                  <NiveauPastille jeu={j} />
                </button>
              ))}
            </div>
          </>
        )}
        {q.trim().length >= 2 && indexJeux === null && !resPhrase.length && <p className="petit">Chargement de tous les jeux PS4/PS5…</p>}
      </div>
    </div>
    {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </>,
    document.body,
  );
}
