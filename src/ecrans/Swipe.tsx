import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEtat } from '../etat';
import { AffichePrix, CreditRawg, Fiche, Jaquette, Metacritic, NiveauPastille, Pastilles, fondSecours, lienGameplay, nomStatut, vibrer } from '../composants';
import { aTrier, gid, libelleModes, libellePlateforme, MODES_PIOCHE, niveau, ORDRES_PIOCHE, pioche, pourcent, statGenreTexte, type FiltresPioche, type ModePioche } from '../logique';
import type { Choix, Jeu, Statut } from '../types';
import { Ico } from '../icones';

interface Coup { index: number; jeu: Jeu; avant: Choix | undefined; statut: Statut | null }
const CLE = 'ta-liste-ps5:swipe';

function lireMode(): { mode: ModePioche; f: FiltresPioche } {
  try { return { mode: 'tout', f: {}, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { mode: 'tout', f: {} }; }
}

export function Swipe() {
  const { ctx, choix, definirStatut, remplacerChoix, profil, xp, infoRawg, reserveGouts, remettreMasques } = useEtat();
  const [{ mode, f }, setReglage] = useState(lireMode);
  // La pioche est figée à l'ouverture ; elle se refait seulement si tu changes de catégorie.
  const [deck, setDeck] = useState<Jeu[]>(() => pioche(ctx, mode, f));
  const [i, setI] = useState(0);
  const [hist, setHist] = useState<Coup[]>([]);
  const [session, setSession] = useState({ oui: 0, non: 0 });
  const [combo, setCombo] = useState(0);
  const [bulles, setBulles] = useState<{ id: number; texte: string }[]>([]);
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [reglerOuvert, setReglerOuvert] = useState(false);
  const [tuto, setTuto] = useState(() => !localStorage.getItem('ta-liste-ps5:tuto-swipe'));
  const occupe = useRef(false);
  const idBulle = useRef(0);
  const choixRef = useRef(choix);
  choixRef.current = choix;
  const nbJeux = ctx.donnees.jeux.length;
  // Découvertes moins bien classées, mises à part le 31/12 (encore à trier)
  const nbMasquesRestants = useMemo(() => (ctx.masques ? ctx.donnees.jeux.filter((j) => ctx.masques!.has(gid(j.n)) && aTrier(ctx, j)).length : 0), [ctx]);
  // Nombre de jeux de chaque swipe, affiché sur sa puce
  const nbParMode = useMemo(() => Object.fromEntries(MODES_PIOCHE.map((m) => [m.id, pioche(ctx, m.id, {}).length])) as Record<ModePioche, number>, [ctx]);

  const changer = (m: ModePioche, nf: FiltresPioche) => {
    setReglage({ mode: m, f: nf });
    localStorage.setItem(CLE, JSON.stringify({ mode: m, f: nf }));
    setDeck(pioche(ctx, m, nf));
    setI(0);
    setHist([]);
  };
  // Les découvertes arrivent après l'ouverture : on les ajoute si tu n'as pas encore commencé.
  useEffect(() => {
    if (i === 0 && hist.length === 0) setDeck(pioche(ctx, mode, f));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nbJeux]);

  // La catégorie choisie reste visible dans la rangée de puces
  useEffect(() => {
    document.querySelector('[aria-label="Catégories du swipe"] [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [mode]);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-12, 12]);
  const lueurOui = useTransform(x, [0, 140], [0, 1]);
  const lueurNon = useTransform(x, [-140, 0], [1, 0]);
  const lueurTard = useTransform(y, [-140, 0], [1, 0]);

  const jeu = deck[i];
  const suivant = deck[i + 1];
  const modeRevoir = mode === 'panier' || mode === 'plustard' || mode === 'non';
  // Diaporama des captures sur la carte
  const [vueImg, setVueImg] = useState(0);
  useEffect(() => setVueImg(0), [i, deck]);

  const decider = useCallback(async (s: Statut | null) => {
    if (!jeu || occupe.current) return;
    occupe.current = true;
    if (s === 'veux') await animate(x, 520, { duration: 0.2 });
    else if (s === 'non') await animate(x, -520, { duration: 0.2 });
    else if (s === 'plustard') await animate(y, -700, { duration: 0.2 });
    else if (!s) await animate(y, 700, { duration: 0.2 });
    const avant = choixRef.current[gid(jeu.n)];
    setHist((h) => [...h, { index: i, jeu, avant: avant ? { ...avant } : undefined, statut: s }]);
    if (s) {
      definirStatut(jeu, s);
      const gain = (avant?.statut ? 0 : 10) + (s === 'fini' ? 15 : 0);
      if (gain) {
        const id = ++idBulle.current;
        setBulles((b) => [...b, { id, texte: `+${gain} XP` }]);
        setTimeout(() => setBulles((b) => b.filter((v) => v.id !== id)), 900);
      }
      if (s === 'veux') setSession((v) => ({ ...v, oui: v.oui + 1 }));
      if (s === 'non') setSession((v) => ({ ...v, non: v.non + 1 }));
      setCombo((c) => c + 1);
      vibrer(s === 'veux' ? 18 : 10);
    } else setCombo(0);
    setI((n) => n + 1);
    x.set(0);
    y.set(0);
    occupe.current = false;
  }, [jeu, i, x, y, definirStatut]);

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
    y.set(0);
  }, [hist, remplacerChoix, x, y]);

  // Clavier (PC) : ← non, → veux, ↑ plus tard, ↓ passer, Retour arrière annuler, Espace fiche
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (fiche || tuto || (e.target as HTMLElement).closest('input, textarea, select')) return;
      const t: Record<string, () => void> = {
        ArrowRight: () => decider('veux'), ArrowLeft: () => decider('non'), ArrowUp: () => decider('plustard'),
        ArrowDown: () => decider(null), Backspace: annuler, ' ': () => jeu && setFiche(jeu),
      };
      if (t[e.key]) { e.preventDefault(); t[e.key](); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [decider, annuler, fiche, tuto, jeu]);

  const info = jeu ? infoRawg(jeu) : undefined;
  // La couleur de l'appli suit la jaquette de la carte affichée
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('jaquette-swipe', { detail: info?.image ? { image: info.image, teinte: info.teinte ?? null } : null }));
  }, [info?.image, info?.teinte]);
  useEffect(() => () => { window.dispatchEvent(new CustomEvent('jaquette-swipe', { detail: null })); }, []);
  const images = info ? ([info.image, ...(info.captures ?? [])].filter(Boolean) as string[]) : [];
  const image = images[vueImg % Math.max(1, images.length)] ?? null;
  const stat = useMemo(() => (jeu ? statGenreTexte(profil, jeu.g) : ''), [profil, jeu]);
  const actuel = jeu ? (choix[gid(jeu.n)]?.statut ?? '') : '';

  return (
    <div className="swipe">
      <div className="fond-flou" style={{ backgroundImage: image ? `url("${image}")` : jeu ? fondSecours(jeu.n) : undefined }} aria-hidden />

      <div className="panneau bandeau" aria-live="polite">
        {combo >= 3
          ? <span className="combo">Combo ×{combo}</span>
          : <span><span className="mono">Niv. {niveau(xp)}</span> · oui <span className="mono">{pourcent(profil.taux)}</span></span>}
        <span>Cette session : <span className="mono">{session.oui}</span> oui · <span className="mono">{session.non}</span> non</span>
      </div>

      <div className="puces" style={{ marginTop: 8 }} role="group" aria-label="Catégories du swipe">
        {MODES_PIOCHE.map((m) => (
          <button key={m.id} className={`btn mini ${mode === m.id ? 'actif' : 'gris'}`} aria-pressed={mode === m.id} onClick={() => changer(m.id, f)}>{m.label} <span className="mono">{nbParMode[m.id]}</span></button>
        ))}
        <button className={`btn mini ${Object.values(f).some(Boolean) ? 'actif-cyan' : 'gris'}`} onClick={() => setReglerOuvert((v) => !v)} aria-expanded={reglerOuvert}>Filtres</button>
      </div>
      {reglerOuvert && (
        <div className="panneau pile" style={{ marginTop: 8, padding: 10 }}>
          <div className="puces" aria-label="Genre">
            <button className={`btn mini ${!f.genre ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, genre: '' })}>Tous genres</button>
            {Object.entries(ctx.donnees.genres).map(([k, v]) => (
              <button key={k} className={`btn mini ${f.genre === k ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, genre: f.genre === k ? '' : k })}>{v}</button>
            ))}
          </div>
          <div className="puces">
            <button className={`btn mini ${f.jeu === 'solo' ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, jeu: f.jeu === 'solo' ? '' : 'solo' })}>Solo</button>
            <button className={`btn mini ${f.jeu === 'coop' ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, jeu: f.jeu === 'coop' ? '' : 'coop' })}>Coop</button>
            <button className={`btn mini ${f.sansPlus ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, sansPlus: !f.sansPlus })}>Sans PS Plus</button>
            <button className={`btn mini ${f.depuis2020 ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, depuis2020: !f.depuis2020 })}>Depuis 2020</button>
            <button className={`btn mini ${f.top ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, top: !f.top })}>Très bons seulement</button>
            <button className={`btn mini ${f.ps5 ? 'actif-cyan' : 'gris'}`} onClick={() => changer(mode, { ...f, ps5: !f.ps5 })}>Sur PS5</button>
          </div>
          <div className="puces" role="group" aria-label="Ordre du swipe">
            {ORDRES_PIOCHE.map((o) => (
              <button key={o.id} className={`btn mini ${(f.ordre ?? 'conseil') === o.id ? 'actif-cyan' : 'gris'}`} aria-pressed={(f.ordre ?? 'conseil') === o.id} onClick={() => changer(mode, { ...f, ordre: o.id === 'conseil' ? undefined : o.id, graine: o.id === 'hasard' ? Date.now() % 100000 : undefined })}>{o.label}</button>
            ))}
          </div>
        </div>
      )}

      {(mode === 'panier' || mode === 'plustard') && <p className="petit" data-testid="aide-revoir" style={{ textAlign: 'center', margin: '6px 0 0' }}>Droite → je le veux toujours · Gauche ← non finalement · Haut ↑ plus tard</p>}
      <div className="barre cyan progression-pioche" role="progressbar" aria-label="Avancement" aria-valuenow={i} aria-valuemin={0} aria-valuemax={deck.length}>
        <i style={{ width: `${deck.length ? (Math.min(i, deck.length) / deck.length) * 100 : 100}%` }} />
      </div>

      <div className="pile-cartes">
        <AnimatePresence>
          {bulles.map((b) => (
            <motion.div key={b.id} className="xp-flottant" initial={{ opacity: 0, y: 0, x: '-50%' }} animate={{ opacity: 1, y: -70 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>{b.texte}</motion.div>
          ))}
        </AnimatePresence>
        {tuto && jeu && (
          <div className="tuto" role="dialog" aria-label="Comment trier">
            <h2>Comment trier</h2>
            <div className="fleches">
              <div className="panneau"><b>← Gauche</b><div className="petit">Je prends pas</div></div>
              <div className="panneau accent"><b style={{ color: 'var(--oui)' }}>Droite →</b><div className="petit">Je veux (panier)</div></div>
              <div className="panneau"><b>↑ Haut</b><div className="petit">Plus tard</div></div>
              <div className="panneau"><b>Toucher</b><div className="petit">La fiche</div></div>
            </div>
            <button className="btn rose" onClick={() => { localStorage.setItem('ta-liste-ps5:tuto-swipe', '1'); setTuto(false); }}>C’est parti</button>
          </div>
        )}
        {!jeu ? (
          <div className="panneau vide-etat" style={{ marginTop: 40 }}>
            <span className="gros-ico" aria-hidden><Ico n="coche" taille={40} /></span>
            <p style={{ margin: '0 0 10px' }}>{deck.length ? 'Tout est trié ici. Bravo !' : 'Rien à trier dans cette catégorie.'}</p>
            {reserveGouts > 0 && <p className="petit" data-testid="reserve-gouts" style={{ margin: '0 0 10px' }}>Encore <b>{reserveGouts}</b> jeux PS4/PS5 possibles selon tes goûts, après les 300 du swipe.</p>}
            {mode !== 'panier' && nbParMode.panier > 0 && <button className="btn rose" style={{ margin: '0 4px 8px' }} onClick={() => changer('panier', {})}>Trier mes Je veux ({nbParMode.panier})</button>}
            {mode !== 'plustard' && nbParMode.plustard > 0 && <button className="btn" style={{ margin: '0 4px 8px' }} onClick={() => changer('plustard', {})}>Trier mes Plus tard ({nbParMode.plustard})</button>}
            {(mode === 'tout' || mode === 'decouvertes') && nbMasquesRestants > 0 && <p className="petit" data-testid="masques" style={{ margin: '0 0 10px' }}>Il ne restait que les 50 meilleures découvertes selon tes goûts. <b>{nbMasquesRestants}</b> autres, moins bien classées, sont mises de côté. <button className="btn mini gris" onClick={() => { remettreMasques(); changer(mode, f); }}>Les remettre</button></p>}
            {mode === 'tout' && reserveGouts > 0 && <button className="btn gris" style={{ margin: '0 4px 8px' }} onClick={() => changer('tout', {})}>300 de plus selon tes goûts</button>}
            {mode !== 'tout' && nbParMode.tout > 0 && <button className="btn gris" style={{ margin: '0 4px 8px' }} onClick={() => changer('tout', {})}>À trier ({nbParMode.tout})</button>}
          </div>
        ) : (
          <>
            {suivant && <div className="carte-swipe dessous" aria-hidden><Jaquette jeu={suivant} /></div>}
            <motion.article
              key={jeu.n + i}
              className="carte-swipe"
              data-testid="carte-swipe"
              aria-label={jeu.n}
              style={{ x, y, rotate }}
              drag
              dragElastic={0.9}
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              onDragEnd={(_, info) => {
                const { offset: o, velocity: v } = info;
                if (Math.abs(o.x) >= Math.abs(o.y)) {
                  if (o.x > 110 || v.x > 700) decider('veux');
                  else if (o.x < -110 || v.x < -700) decider('non');
                } else if (o.y < -120 || v.y < -800) decider('plustard');
              }}
              onTap={(ev, t) => {
                // Toucher le haut de la carte à gauche / à droite : image précédente / suivante. Ailleurs : la fiche.
                const el = (ev.target as HTMLElement).closest('article');
                const b = el?.getBoundingClientRect();
                if (b && images.length > 1 && t.point.y - window.scrollY - b.top < b.height * 0.55) {
                  const x0 = (t.point.x - window.scrollX - b.left) / b.width;
                  if (x0 < 0.33) { setVueImg((v) => (v - 1 + images.length) % images.length); return; }
                  if (x0 > 0.67) { setVueImg((v) => (v + 1) % images.length); return; }
                }
                setFiche(jeu);
              }}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <motion.div className="lueur" style={{ opacity: lueurOui, boxShadow: 'inset 0 0 70px var(--oui)' }} />
              <motion.div className="lueur" style={{ opacity: lueurNon, boxShadow: 'inset 0 0 70px rgba(150,150,165,.85)' }} />
              <motion.div className="tampon oui" style={{ opacity: lueurOui }}>Je veux</motion.div>
              <motion.div className="tampon non" style={{ opacity: lueurNon }}>Non</motion.div>
              <motion.div className="tampon tard" style={{ opacity: lueurTard }}>Plus tard</motion.div>
              {images.length > 1 && <div className="diapo-points" aria-hidden>{images.slice(0, 6).map((u, k) => <i key={u} className={k === vueImg % images.length ? 'on' : ''} />)}</div>}
              <a className="btn-video" href={lienGameplay(jeu)} target="_blank" rel="noopener noreferrer" aria-label={`Voir le gameplay de ${jeu.n}`} onPointerDownCapture={(e) => e.stopPropagation()}>▶ Gameplay</a>
              <Jaquette jeu={jeu} src={image} nom={jeu.n} priorite titre={false} enfants={
                <div className="titre-carte">
                  <h3>{jeu.n}</h3>
                  <div className="petit">{[jeu.y || null, ctx.donnees.genres[jeu.g], libellePlateforme(jeu.p)].filter(Boolean).join(' · ')}</div>
                </div>
              } />
              <div className="infos">
                <div className="ligne">
                  <NiveauPastille jeu={jeu} /><Metacritic jeu={jeu} />
                  <span className="pastille">{libelleModes(jeu.m)}</span>
                  {modeRevoir && actuel && <span className="pastille rose">{nomStatut(actuel as Statut)}</span>}
                </div>
                <AffichePrix jeu={jeu} compact />
                {ctx.selection?.[jeu.n] ? <p className="selon-gouts" data-testid="selection-claude"><b>Sélection Claude</b> · {ctx.selection[jeu.n]}</p> : ctx.repris?.[jeu.n] ? <p className="selon-gouts" data-testid="repris"><b>Repêché</b> · caché pour « {ctx.repris[jeu.n]} », parmi les mieux notés de cette catégorie</p> : ctx.gouts?.[jeu.n] && <p className="selon-gouts" data-testid="selon-gouts"><b>Selon tes goûts</b> · {ctx.gouts[jeu.n]}</p>}
                {jeu.d ? <p className="desc">{jeu.d}</p> : (() => {
                  // Découverte : pas de texte inventé, la description et les faits RAWG
                  const r = infoRawg(jeu);
                  const faits = [r?.genres?.join(', '), r?.duree ? `≈ ${r.duree} h de jeu` : null, r?.age].filter(Boolean);
                  return <>
                    {r?.desc && <p className="desc"><small>{r.descFr ? 'RAWG, traduit en français : ' : 'RAWG, en anglais : '}</small><span lang={r.descFr ? undefined : 'en'}>{r.desc}</span></p>}
                    {faits.length > 0 && <p className="desc petit">{faits.join(' · ')} <small>(RAWG)</small></p>}
                  </>;
                })()}
                {stat && <div className="petit" style={{ color: 'var(--accent2)' }}>{stat}</div>}
                <Pastilles jeu={jeu} />
              </div>
            </motion.article>
          </>
        )}
      </div>

      <div className="actions-swipe">
        <button className="btn icone gris" onClick={annuler} disabled={!hist.length} aria-label="Annuler le dernier" title="Annuler le dernier (retour arrière)"><Ico n="annuler" taille={24} /></button>
        <button className="btn icone gros-non" onClick={() => decider('non')} disabled={!jeu} aria-label="Je prends pas" title="Je prends pas (←)"><Ico n="croix" taille={24} /></button>
        <button className="btn icone" onClick={() => decider('plustard')} disabled={!jeu} aria-label="Plus tard" title="Plus tard (↑)"><Ico n="pause" taille={24} /></button>
        <button className="btn icone" onClick={() => decider('aie')} disabled={!jeu} aria-label="Je l'ai" title="Je l'ai"><Ico n="coche" taille={24} /></button>
        <button className="btn icone gros-oui" onClick={() => decider('veux')} disabled={!jeu} aria-label="Je veux" title="Je veux (→)"><Ico n="coeur" taille={24} /></button>
        <button className="btn icone gris" onClick={() => decider(null)} disabled={!jeu} aria-label="Passer" title="Passer (↓)"><Ico n="suivant" taille={24} /></button>
      </div>
      <div className="petit" style={{ textAlign: 'center', marginTop: 6 }}>
        <span className="mono">{Math.min(i + 1, deck.length)}</span> / <span className="mono">{deck.length}</span>
      </div>
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
