import { useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { Fiche, Section } from '../composants';
import { comparerPote } from '../logique';
import { lireSauvegarde } from '../sauvegarde';
import type { Jeu, MesChoix } from '../types';
import { Rangee } from './Accueil';

const CLE = 'ta-liste-ps5:pote';

/** Comparer avec un pote : il t'envoie sa sauvegarde (texte), tu vois vos jeux en commun et les coops possibles. */
export function Pote({ retour }: { retour: () => void }) {
  const { ctx } = useEtat();
  const [texte, setTexte] = useState('');
  const [nom, setNom] = useState(() => localStorage.getItem(CLE + ':nom') ?? '');
  const [pote, setPote] = useState<MesChoix | null>(() => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { return null; } });
  const [erreur, setErreur] = useState('');
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const r = useMemo(() => (pote ? comparerPote(ctx, pote) : null), [ctx, pote]);
  const lire = () => {
    const s = lireSauvegarde(texte);
    if (!s) { setErreur('Texte illisible : demande-lui « Profil → Copier ma sauvegarde ».'); return; }
    setErreur('');
    setPote(s.choix);
    localStorage.setItem(CLE, JSON.stringify(s.choix));
    localStorage.setItem(CLE + ':nom', nom);
    setTexte('');
  };
  const qui = nom || 'ton pote';
  const bloc = (titre: string, l: Jeu[], vide: string) => (
    <Section titre={`${titre} (${l.length})`}>{l.length ? <Rangee jeux={l} ouvrir={setFiche} /> : <p className="petit" style={{ margin: 0 }}>{vide}</p>}</Section>
  );
  return (
    <div className="ecran">
      <div className="ligne entre"><button className="btn mini gris rond retour-doublon" onClick={retour} aria-label="Retour">‹ Profil</button></div>
      <h1 className="titre-neon">Avec un pote</h1>
      <section className="panneau pile">
        <p className="petit" style={{ margin: 0 }}>Ton pote ouvre l’appli → Profil → <b>Copier ma sauvegarde</b>, et te l’envoie. Colle-la ici : rien n’est envoyé nulle part.</p>
        <input className="champ" placeholder="Son prénom" aria-label="Prénom du pote" value={nom} onChange={(e) => setNom(e.target.value)} />
        <textarea className="champ" placeholder="Colle sa sauvegarde ici" aria-label="Sauvegarde du pote" value={texte} onChange={(e) => setTexte(e.target.value)} style={{ minHeight: 80 }} />
        <div className="ligne">
          <button className="btn" onClick={lire} disabled={!texte.trim()}>Comparer</button>
          {pote && <button className="btn gris" onClick={() => { setPote(null); localStorage.removeItem(CLE); }}>Oublier</button>}
        </div>
        {erreur && <p className="petit" style={{ color: 'var(--oui)', margin: 0 }}>{erreur}</p>}
      </section>
      {r && (
        <>
          {bloc('Soirée à deux : coop que vous avez tous les deux', r.coop, 'Aucun jeu coop en commun pour l’instant.')}
          {bloc('Vous avez tous les deux', r.enCommun, 'Aucun jeu en commun.')}
          {bloc(`Vous voulez tous les deux`, r.vousVoulez, 'Rien en commun dans vos envies.')}
          {bloc(`${qui} l’a, tu le veux (à emprunter ?)`, r.ilATuVeux, 'Rien à lui emprunter.')}
          {bloc(`Tu l’as, ${qui} le veut (à prêter ?)`, r.tuAsIlVeut, 'Rien à lui prêter.')}
        </>
      )}
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
