import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEtat } from '../etat';
import { AffichePrix, CreditRawg, Fiche, Jaquette, LigneInfos, Metacritic, NiveauPastille, Pastilles, fondSecours, vibrer } from '../composants';
import { gid, niveau, pioche, pourcent, statGenreTexte } from '../logique';
import type { Choix, Jeu, Statut } from '../types';

interface Coup { index: number; jeu: Jeu; avant: Choix | undefined; statut: Statut | null }

export function Swipe() {
  const etat = useEtat();
  const { ctx, choix, definirStatut, remplacerChoix, profil, xp, infoRawg } = etat;
  // La pioche est figée à l'ouverture du swipe.
  const [deck, setDeck] = useState<Jeu[]>(() => pioche(ctx));
  const [i, setI] = useState(0);
  const [hist, setHist] = useState<Coup[]>([]);
  const [session, setSession] = useState({ oui: 0, non: 0 });
  const [combo, setCombo] = useState(0);
  const [bulles, setBulles] = useState<{ id: number; texte: string }[]>([]);
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [tuto, setTuto] = useState(() => !localStorage.getItem('ta-liste-ps5:tuto-swipe'));
  const fermerTuto = () => { localStorage.setItem('ta-liste-ps5:tuto-swipe', '1'); setTuto(false); };
  const occupe = useRef(false);
  const idBulle = useRef(0);
  const choixRef = useRef(choix);
  choixRef.current = choix;

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const lueurOui = useTransform(x, [0, 140], [0, 1]);
  const lueurNon = useTransform(x, [-140, 0], [1, 0]);

  const jeu = deck[i];
  const suivant = deck[i + 1];

  const decider = useCallback(async (s: Statut | null) => {
    if (!jeu || occupe.current) return;
    occupe.current = true;
    const dir = s === 'veux' ? 1 : s === 'non' ? -1 : s ? 0 : -0.001;
    if (dir !== 0) await animate(x, dir > 0 ? 520 : -520, { duration: 0.22 });
    const avant = choixRef.current[gid(jeu.n)];
    setHist((h) => [...h, { index: i, jeu, avant: avant ? { ...avant } : undefined, statut: s }]);
    if (s) {
      definirStatut(jeu, s);
      const gain = 10 + (s === 'fini' ? 15 : 0);
      const id = ++idBulle.current;
      setBulles((b) => [...b, { id, texte: `+${gain} XP` }]);
      setTimeout(() => setBulles((b) => b.filter((x) => x.id !== id)), 900);
      if (s === 'veux') setSession((v) => ({ ...v, oui: v.oui + 1 }));
      if (s === 'non') setSession((v) => ({ ...v, non: v.non + 1 }));
      setCombo((c) => c + 1);
      vibrer(s === 'veux' ? 18 : 10);
    } else {
      setCombo(0);
    }
    setI((n) => n + 1);
    x.set(0);
    occupe.current = false;
  }, [jeu, i, x, definirStatut]);

  const annuler = useCallback(() => {
    const dernier = hist[hist.length - 1];
    if (!dernier || occupe.current) return;
    setHist((h) => h.slice(0, -1));
    if (dernier.statut) {
      const id = gid(dernier.jeu.n);
      const n = { ...choixRef.current };
      if (dernier.avant) n[id] = dernier.avant; else delete n[id];
      remplacerChoix(n);
      if (dernier.statut === 'veux') setSession((v) => ({ ...v, oui: Math.max(0, v.oui - 1) }));
      if (dernier.statut === 'non') setSession((v) => ({ ...v, non: Math.max(0, v.non - 1) }));
    }
    setCombo(0);
    setI(dernier.index);
    x.set(0);
  }, [hist, remplacerChoix, x]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (fiche || tuto) return;
      if (e.key === 'ArrowRight') decider('veux');
      if (e.key === 'ArrowLeft') decider('non');
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [decider, fiche, tuto]);

  const image = jeu ? infoRawg(jeu)?.image : null;
  const stat = useMemo(() => (jeu ? statGenreTexte(profil, jeu.g) : ''), [profil, jeu]);

  return (
    <div className="swipe">
      <div className="fond-flou" style={{ backgroundImage: image ? `url("${image}")` : jeu ? fondSecours(jeu.n) : undefined }} aria-hidden />
      <div className="panneau bandeau" aria-live="polite">
        <div>
          <span className="mono">Niv. {niveau(xp)}</span> · <span className="mono">{xp} XP</span>
          <div className="petit">Taux de oui : <span className="mono">{pourcent(profil.taux)}</span></div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div>Cette session : <span className="mono">{session.oui}</span> oui · <span className="mono">{session.non}</span> non</div>
          {combo >= 3 && <div className="combo">Combo ×{combo}</div>}
        </div>
      </div>
      <div className="barre cyan progression-pioche" role="progressbar" aria-label="Avancement de la pioche" aria-valuenow={i} aria-valuemin={0} aria-valuemax={deck.length}>
        <i style={{ width: `${deck.length ? (Math.min(i, deck.length) / deck.length) * 100 : 100}%` }} />
      </div>

      <div className="pile-cartes">
        {tuto && jeu && (
          <div className="tuto" role="dialog" aria-label="Comment trier">
            <h2>Comment trier</h2>
            <div className="fleches">
              <div className="panneau"><b style={{ color: '#d0cce4' }}>← Glisse à gauche</b><div className="petit">Je prends pas</div></div>
              <div className="panneau rose"><b style={{ color: 'var(--rose)' }}>Glisse à droite →</b><div className="petit">Je veux</div></div>
            </div>
            <p className="petit" style={{ margin: 0 }}>Touche la carte pour voir la fiche, les captures et la vidéo. « Annuler le dernier » répare une erreur.</p>
            <button className="btn rose" onClick={fermerTuto}>C’est parti</button>
          </div>
        )}
        <AnimatePresence>
          {bulles.map((b) => (
            <motion.div key={b.id} className="xp-flottant" initial={{ opacity: 0, y: 0, x: '-50%' }} animate={{ opacity: 1, y: -70 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
              {b.texte}
            </motion.div>
          ))}
        </AnimatePresence>
        {!jeu ? (
          <div className="panneau pile" style={{ marginTop: 40, textAlign: 'center' }}>
            <h2>Pioche vide</h2>
            <p style={{ margin: 0 }}>Tu as tout vu pour cette fois. Bravo !</p>
            <button className="btn rose" onClick={() => { setDeck(pioche(ctx)); setI(0); setHist([]); }}>Recharger la pioche</button>
          </div>
        ) : (
          <>
            {suivant && (
              <div className="carte-swipe dessous" aria-hidden>
                <Jaquette jeu={suivant} />
              </div>
            )}
            <motion.article
              key={jeu.n}
              className="carte-swipe viseur"
              data-testid="carte-swipe"
              aria-label={jeu.n}
              style={{ x, rotate }}
              drag="x"
              dragElastic={0.9}
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x > 110 || info.velocity.x > 700) decider('veux');
                else if (info.offset.x < -110 || info.velocity.x < -700) decider('non');
              }}
              onTap={() => setFiche(jeu)}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <motion.div className="lueur" style={{ opacity: lueurOui, boxShadow: 'inset 0 0 60px rgba(255,42,157,.9)' }} />
              <motion.div className="lueur" style={{ opacity: lueurNon, boxShadow: 'inset 0 0 60px rgba(160,156,180,.8)' }} />
              <motion.div className="tampon oui" style={{ opacity: lueurOui }}>Je veux</motion.div>
              <motion.div className="tampon non" style={{ opacity: lueurNon }}>Je prends pas</motion.div>
              <Jaquette jeu={jeu} priorite />
              <div className="infos">
                <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{jeu.n}</h3>
                <LigneInfos jeu={jeu} />
                <div className="ligne"><NiveauPastille t={jeu.t} /><Metacritic jeu={jeu} /></div>
                <AffichePrix jeu={jeu} />
                <p className="desc" style={{ margin: 0 }}>{jeu.d}</p>
                <div className="petit" style={{ color: 'var(--cyan)' }}>{stat}</div>
                <Pastilles jeu={jeu} />
              </div>
            </motion.article>
          </>
        )}
      </div>

      <div className="actions-swipe">
        <button className="btn gris" onClick={() => decider('non')} disabled={!jeu}>Je prends pas</button>
        <button className="btn" onClick={() => decider('aie')} disabled={!jeu}>Je l'ai</button>
        <button className="btn cyan" onClick={() => decider('fini')} disabled={!jeu}>Fini</button>
        <button className="btn rose" onClick={() => decider('veux')} disabled={!jeu}>Je veux</button>
      </div>
      <div className="actions-2">
        <button className="btn gris mini" onClick={annuler} disabled={!hist.length}>Annuler le dernier</button>
        <button className="btn gris mini" onClick={() => decider(null)} disabled={!jeu}>Passer</button>
      </div>
      <div className="petit" style={{ textAlign: 'center', marginTop: 4 }}>
        <span className="mono">{Math.min(i + 1, deck.length)}</span> / <span className="mono">{deck.length}</span> · touche la carte pour la fiche
      </div>
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
