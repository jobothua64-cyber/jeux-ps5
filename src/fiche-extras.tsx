import { useMemo, useState } from 'react';
import { useEtat } from './etat';
import { useCopier } from './composants';
import { estPossede, euros, gid, noteSur100, prixNombre, prixParHeure, similaires, statutDe, texteAnnonce } from './logique';
import type { Choix, Jeu } from './types';

const nombre = (t: string) => { const n = parseFloat(t.replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

/** Petite courbe des prix que tu as tapés. */
export function CourbePrix({ points, titre = 'Prix que tu as vus', unite = '€' }: { points: [string, number][]; titre?: string; unite?: '€' | '%' }) {
  const f = (v: number) => (unite === '%' ? `${v} %` : euros(v));
  if (points.length < 2) return null;
  const p = points.map(([, v]) => v);
  const min = Math.min(...p);
  const max = Math.max(...p);
  const pts = p.map((v, i) => `${(i / (p.length - 1)) * 100},${max === min ? 50 : 90 - ((v - min) / (max - min)) * 80}`).join(' ');
  return (
    <div className="panneau plat pile" style={{ gap: 4 }}>
      <div className="ligne entre petit"><span>{titre}</span><span>min <b className="mono">{f(min)}</b> · max <b className="mono">{f(max)}</b></span></div>
      <svg className="courbe" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`${titre} : ${p.map(f).join(', ')}`}><polyline points={pts} /></svg>
      <div className="ligne entre petit"><span>{new Date(points[0][0]).toLocaleDateString('fr-FR')}</span><span>{new Date(points[points.length - 1][0]).toLocaleDateString('fr-FR')}</span></div>
    </div>
  );
}

/** Liens pour chercher le prix ailleurs (s'ouvrent déjà sur le jeu). */
export function LiensPrix({ jeu }: { jeu: Jeu }) {
  const q = encodeURIComponent(jeu.n);
  const q5 = encodeURIComponent(`${jeu.n} ${jeu.p === 'PS4' ? 'PS4' : 'PS5'}`);
  return (
    <div className="ligne petit" style={{ gap: 6 }}>
      <span>Chercher le prix :</span>
      <a className="btn mini gris" target="_blank" rel="noopener noreferrer" href={`https://www.amazon.fr/s?k=${q5}`}>Amazon</a>
      <a className="btn mini gris" target="_blank" rel="noopener noreferrer" href={`https://store.playstation.com/fr-fr/search/${q}`}>PS Store</a>
      <a className="btn mini gris" target="_blank" rel="noopener noreferrer" href={`https://www.dealabs.com/search?q=${q5}`}>Dealabs</a>
      <a className="btn mini gris" target="_blank" rel="noopener noreferrer" href={`https://www.leboncoin.fr/recherche?text=${q5}`}>Occasion</a>
    </div>
  );
}

/** Pour un jeu à toi : temps de jeu, avancement, prêt, revente. */
export function BlocPossede({ jeu, c }: { jeu: Jeu; c: Choix }) {
  const { ctx, modifierChoix, infoRawg } = useEtat();
  const { copier, modal } = useCopier();
  const st = statutDe(ctx, jeu);
  const [h, setH] = useState(c.heures != null ? String(c.heures) : '');
  const [qui, setQui] = useState(c.pretA ?? '');
  const [rv, setRv] = useState(c.revente != null ? String(c.revente).replace('.', ',') : '');
  if (!estPossede(st)) return null;
  const duree = infoRawg(jeu)?.duree;
  return (
    <div className="panneau plat pile">
      <b>Ma partie</b>
      <div className="ligne" style={{ flexWrap: 'nowrap' }}>
        <label className="champ-prix petit">Joué<input inputMode="decimal" placeholder="0" value={h} aria-label="Heures jouées" onChange={(e) => setH(e.target.value)} onBlur={() => modifierChoix(jeu, { heures: nombre(h) ?? undefined })} />h</label>
        {duree ? <span className="petit">sur ≈ {duree} h (RAWG)</span> : null}
      </div>
      <label className="petit pile" style={{ gap: 4 }}>
        <span>Avancement : <b className="mono">{c.avance ?? 0} %</b></span>
        <input type="range" min={0} max={100} step={5} value={c.avance ?? 0} aria-label="Avancement en pourcentage" onChange={(e) => modifierChoix(jeu, { avance: Number(e.target.value) })} />
      </label>
      {st === 'prete' && (
        <label className="champ-prix petit" style={{ width: '100%' }}>Prêté à
          <input style={{ flex: 1, textAlign: 'left' }} placeholder="Prénom" value={qui} aria-label="Prêté à" onChange={(e) => setQui(e.target.value)} onBlur={() => modifierChoix(jeu, { pretA: qui.trim() || undefined })} />
          {c.pretLe && <span>depuis le {new Date(c.pretLe).toLocaleDateString('fr-FR')}</span>}
        </label>
      )}
      {st === 'vendre' && (
        <>
          <label className="champ-prix petit">Je le vends
            <input inputMode="decimal" placeholder="0,00" value={rv} aria-label="Prix de revente" onChange={(e) => setRv(e.target.value)} onBlur={() => modifierChoix(jeu, { revente: nombre(rv) ?? undefined })} />€
          </label>
          {c.achat?.[1] != null && <span className="petit">Acheté {euros(c.achat[1])}</span>}
          <button className="btn mini" onClick={() => copier(texteAnnonce(jeu, nombre(rv), c.support), 'Annonce copiée : colle-la sur Leboncoin ou Vinted.')}>Copier l’annonce</button>
        </>
      )}
      {modal}
    </div>
  );
}

/** « Jeux comme celui-ci » : même genre, pas encore triés. */
export function Similaires({ jeu, ouvrir }: { jeu: Jeu; ouvrir: (j: Jeu) => void }) {
  const { ctx, infoRawg } = useEtat();
  const l = useMemo(() => similaires(ctx, jeu, (x) => infoRawg(x)?.genres ?? [], 8), [ctx, jeu, infoRawg]);
  if (!l.length) return null;
  return (
    <details className="repli">
      <summary>Jeux comme celui-ci ({l.length})</summary>
      <div className="pile" style={{ gap: 2 }}>
        {l.map((x) => (
          <button key={x.n} className="ligne resultat" onClick={() => ouvrir(x)}>
            <span style={{ flex: 1, textAlign: 'left' }}><b>{x.n}</b> <span className="petit">{x.y || ''}</span></span>
            <span className="pastille">{ctx.donnees.niveaux[String(x.t)]}</span>
          </button>
        ))}
      </div>
    </details>
  );
}

/** Comparer deux jeux côte à côte. */
export function Comparer({ jeu }: { jeu: Jeu }) {
  const { ctx, infoRawg } = useEtat();
  const [nom, setNom] = useState('');
  const autre = ctx.donnees.jeux.find((x) => x.n.toLowerCase() === nom.trim().toLowerCase() && x.n !== jeu.n);
  const id = `comparer-${gid(jeu.n)}`;
  const ligne = (label: string, f: (j: Jeu) => number | null, txt: (v: number | null) => string, plusPetitMieux = false) => {
    const a = f(jeu);
    const b = autre ? f(autre) : null;
    const mieux = a != null && b != null && a !== b ? ((a < b) === plusPetitMieux ? 0 : 1) : -1;
    return <tr><td>{label}</td><td className={mieux === 0 ? 'mieux' : ''}>{txt(a)}</td><td className={mieux === 1 ? 'mieux' : ''}>{txt(b)}</td></tr>;
  };
  return (
    <details className="repli">
      <summary>Comparer avec un autre jeu</summary>
      <div className="pile">
        <input className="champ" list={id} placeholder="Nom de l’autre jeu" aria-label="Jeu à comparer" value={nom} onChange={(e) => setNom(e.target.value)} />
        <datalist id={id}>{ctx.donnees.jeux.filter((x) => x.n !== jeu.n && (!x.src || statutDe(ctx, x))).map((x) => <option key={x.n} value={x.n} />)}</datalist>
        {autre && (
          <table className="tableau-comparer" data-testid="tableau-comparer">
            <thead><tr><th /><th>{jeu.n}</th><th>{autre.n}</th></tr></thead>
            <tbody>
              {ligne('Niveau', (j) => j.t, (v) => (v == null ? '—' : ctx.donnees.niveaux[String(v)]))}
              {ligne('Note presse / joueurs', (j) => noteSur100({ ...j, rawg: infoRawg(j) }) || null, (v) => (v == null ? '—' : `${Math.round(v)}/100`))}
              {ligne('Prix', (j) => prixNombre(ctx, j), (v) => euros(v), true)}
              {ligne('Durée (RAWG)', (j) => infoRawg(j)?.duree ?? null, (v) => (v == null ? '—' : `${v} h`))}
              {ligne('Prix par heure', (j) => prixParHeure(prixNombre(ctx, j), infoRawg(j)?.duree), (v) => (v == null ? '—' : `${euros(v)}/h`), true)}
              {ligne('Année', (j) => j.y || null, (v) => (v == null ? '—' : String(v)))}
              <tr><td>Genre</td><td>{ctx.donnees.genres[jeu.g]}</td><td>{ctx.donnees.genres[autre.g]}</td></tr>
              <tr><td>Façon de jouer</td><td>{jeu.m.includes('l') || jeu.m.includes('c') ? 'Coop' : 'Solo'}</td><td>{autre.m.includes('l') || autre.m.includes('c') ? 'Coop' : 'Solo'}</td></tr>
            </tbody>
          </table>
        )}
      </div>
    </details>
  );
}

/** Image de la fiche à partager (dessinée dans le téléphone). */
export async function imageFiche(jeu: Jeu, image: string | null | undefined, niveau: string, note: string, perso: number | null | undefined): Promise<Blob | null> {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  if (!g) return null;
  let h = 0;
  for (const ch of jeu.n) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const fond = g.createLinearGradient(0, 0, W, H);
  fond.addColorStop(0, `hsl(${h},60%,30%)`); fond.addColorStop(1, '#0b0d12');
  g.fillStyle = fond; g.fillRect(0, 0, W, H);
  if (image) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = image;
      await img.decode();
      const r = Math.max(W / img.width, 900 / img.height);
      g.drawImage(img, (W - img.width * r) / 2, 0, img.width * r, img.height * r);
      cv.toDataURL(); // lève une erreur si l'image ne peut pas être partagée
    } catch {
      g.fillStyle = fond; g.fillRect(0, 0, W, H);
    }
  }
  const voile = g.createLinearGradient(0, 500, 0, H);
  voile.addColorStop(0, 'rgba(11,13,18,0)'); voile.addColorStop(0.45, 'rgba(11,13,18,.92)'); voile.addColorStop(1, '#0b0d12');
  g.fillStyle = voile; g.fillRect(0, 500, W, H - 500);
  g.fillStyle = '#fff';
  g.font = '700 76px system-ui, sans-serif';
  const mots = jeu.n.split(' ');
  const lignes: string[] = [];
  let cur = '';
  for (const m of mots) { const t = cur ? `${cur} ${m}` : m; if (g.measureText(t).width > W - 120 && cur) { lignes.push(cur); cur = m; } else cur = t; }
  lignes.push(cur);
  let y = 1000 - (lignes.length - 1) * 84;
  for (const l of lignes.slice(0, 3)) { g.fillText(l, 60, y); y += 84; }
  g.font = '500 40px system-ui, sans-serif';
  g.fillStyle = '#c8cbe0';
  g.fillText([jeu.y || null, jeu.p, niveau, note].filter(Boolean).join(' · '), 60, y + 10);
  if (perso) { g.fillStyle = '#ffd166'; g.font = '700 48px system-ui, sans-serif'; g.fillText(`Ma note : ${perso}/10`, 60, y + 90); }
  g.fillStyle = '#8b90a3'; g.font = '500 32px system-ui, sans-serif';
  g.fillText('Ta liste PS5', 60, H - 50);
  return new Promise((ok) => cv.toBlob((b) => ok(b), 'image/png'));
}

/** Carte joueur à partager : titre, rang, chiffres et 4 jaquettes. */
export async function imageCarteJoueur(d: { titre: string; rang: string; stats: [number, string][]; images: (string | null)[] }): Promise<Blob | null> {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  if (!g) return null;
  const fond = g.createLinearGradient(0, 0, W, H);
  fond.addColorStop(0, '#2b1f5c'); fond.addColorStop(1, '#0b0d12');
  g.fillStyle = fond; g.fillRect(0, 0, W, H);
  // 4 jaquettes en haut
  const lw = (W - 60 * 2 - 30 * 3) / 4;
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * (lw + 30), y = 90, h = lw * 1.33;
    g.fillStyle = `hsl(${(i * 70 + 250) % 360},45%,25%)`;
    g.fillRect(x, y, lw, h);
    const u = d.images[i];
    if (!u) continue;
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = u;
      await img.decode();
      const r = Math.max(lw / img.width, h / img.height);
      g.save(); g.beginPath(); g.rect(x, y, lw, h); g.clip();
      g.drawImage(img, x + (lw - img.width * r) / 2, y + (h - img.height * r) / 2, img.width * r, img.height * r);
      g.restore();
      cv.toDataURL();
    } catch {
      g.fillStyle = `hsl(${(i * 70 + 250) % 360},45%,25%)`; g.fillRect(x, y, lw, h);
    }
  }
  g.fillStyle = '#ffffff';
  g.font = '700 70px system-ui, sans-serif';
  g.fillText('Ma carte joueur', 60, 640);
  g.font = '600 46px system-ui, sans-serif';
  g.fillStyle = '#ffd166';
  g.fillText(d.titre.slice(0, 38), 60, 720);
  g.fillStyle = '#c8cbe0';
  g.font = '500 40px system-ui, sans-serif';
  g.fillText(d.rang, 60, 790);
  d.stats.forEach(([n, l], i) => {
    const x = 60 + i * 330;
    g.fillStyle = '#ffffff'; g.font = '700 110px system-ui, sans-serif'; g.fillText(String(n), x, 1000);
    g.fillStyle = '#8b90a3'; g.font = '500 40px system-ui, sans-serif'; g.fillText(l, x, 1060);
  });
  g.fillStyle = '#8b90a3'; g.font = '500 32px system-ui, sans-serif';
  g.fillText('Ta liste PS5 · jaquettes RAWG', 60, H - 50);
  return new Promise((ok) => cv.toBlob((b) => ok(b), 'image/png'));
}
