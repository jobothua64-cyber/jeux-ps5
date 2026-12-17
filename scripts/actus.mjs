// Fil d'actus : lit les flux RSS publics de sites de jeux, dans GitHub Actions seulement.
// On garde titre, lien, date et source (jamais l'article). Un flux en panne est ignoré :
// le site se publie toujours.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const F_DONNEES = join(RACINE, 'data/jeux-ps5-donnees.json');
const F_CATALOGUE = join(RACINE, 'public/catalogue.json');
const F_SORTIE = join(RACINE, 'public/actus.json');

/** Sources : id, nom affiché, adresse du flux, type (actu ou bon plan). Pas contrôlées d'avance : le rapport dit lesquelles marchent. */
export const SOURCES = [
  { id: 'psblog', nom: 'Blog PlayStation', url: 'https://blog.fr.playstation.com/feed/', type: 'actu' },
  { id: 'jvc', nom: 'Jeuxvideo.com', url: 'https://www.jeuxvideo.com/rss/rss-ps5.xml', type: 'actu' },
  { id: 'gamekult', nom: 'Gamekult', url: 'https://www.gamekult.com/feed.xml', type: 'actu' },
  { id: 'actugaming', nom: 'ActuGaming', url: 'https://www.actugaming.net/feed/', type: 'actu' },
  { id: 'dealabs', nom: 'Dealabs', url: 'https://www.dealabs.com/rss/groupe/jeux-video', type: 'deal' },
];

const MAX_PAR_SOURCE = 40;
const JOURS_MAX = 21;

export function normaliser(t) {
  return ` ${String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
}

const decoder = (s) => String(s ?? '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

const balise = (bloc, nom) => {
  const m = bloc.match(new RegExp(`<${nom}(?:\\s[^>]*)?>([\\s\\S]*?)</${nom}>`, 'i'));
  return m ? decoder(m[1]) : '';
};

/** Lit un flux RSS ou Atom sans dépendance. */
export function lireFlux(xml) {
  const items = [...String(xml).matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  return items.map((b) => {
    let lien = balise(b, 'link');
    if (!lien) lien = (b.match(/<link[^>]*href="([^"]+)"/i) ?? [])[1] ?? '';
    const date = balise(b, 'pubDate') || balise(b, 'published') || balise(b, 'updated') || balise(b, 'dc:date');
    const t = Date.parse(date);
    return { titre: balise(b, 'title'), lien: lien.trim(), date: Number.isNaN(t) ? null : new Date(t).toISOString() };
  }).filter((x) => x.titre && /^https:\/\//.test(x.lien));
}

/** Noms de jeux cherchés dans les titres : assez longs pour éviter les faux amis. */
export function index(jeux) {
  return jeux
    // Nom complet (sans parenthèses) : « Tomb Raider: Definitive Survivor Trilogy » ne capte pas tous les Tomb Raider
    .map((j) => ({ n: j.n, cle: normaliser(j.n.replace(/\([^)]*\)/g, ' ')) }))
    .filter((x) => x.cle.trim().length >= 4);
}

export function jeuxCites(titre, idx) {
  const t = normaliser(titre);
  const brut = ` ${String(titre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, ' ')} `;
  const trouves = idx.filter((x) => {
    if (!t.includes(x.cle)) return false;
    // Nom d'un seul mot (« Gris », « Valley ») : il faut la même casse, pour éviter les mots ordinaires
    const mots = x.cle.trim().split(' ');
    if (mots.length === 1) {
      const nom = x.n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim();
      return brut.includes(` ${nom} `);
    }
    return true;
  });
  // On garde le nom le plus précis : « Hollow Knight: Silksong » plutôt que « Hollow Knight »
  const cles = new Set();
  return trouves
    .sort((a, b) => b.cle.length - a.cle.length)
    .filter((x) => !trouves.some((y) => y !== x && y.cle.length > x.cle.length && y.cle.includes(x.cle)) && !cles.has(x.cle) && cles.add(x.cle))
    .map((x) => x.n)
    .slice(0, 3);
}

/** Titre qui parle d'une autre console (Switch, Xbox, PC) sans parler de PlayStation : écarté. */
export function autreConsole(titre) {
  const t = normaliser(titre);
  return /\b(switch|xbox|pc|steam|nintendo)\b/.test(t) && !/\b(ps4|ps5|playstation)\b/.test(t);
}

export function categorie(titre, source) {
  if (source.type === 'deal') return 'deal';
  return /playstation plus|ps plus|psplus/i.test(titre) ? 'psplus' : 'actu';
}

async function principal() {
  const donnees = JSON.parse(readFileSync(F_DONNEES, 'utf8'));
  let catalogue = { jeux: [] };
  try { catalogue = JSON.parse(readFileSync(F_CATALOGUE, 'utf8')); } catch { /* pas de catalogue */ }
  const idx = index([...donnees.jeux, ...(catalogue.jeux ?? [])]);
  const limite = Date.now() - JOURS_MAX * 86400000;
  const rapport = [];
  const items = [];
  for (const s of SOURCES) {
    try {
      const rep = await fetch(s.url, { headers: { 'User-Agent': 'ta-liste-ps5 (site perso, lecture RSS)' }, signal: AbortSignal.timeout(20000) });
      if (!rep.ok) throw new Error(`réponse ${rep.status}`);
      const lus = lireFlux(await rep.text()).filter((x) => !x.date || Date.parse(x.date) >= limite).slice(0, MAX_PAR_SOURCE);
      // Que PlayStation : une actu ou un bon plan qui ne parle que de Xbox, Switch ou PC est écarté
      for (const x of lus.filter((y) => !autreConsole(y.titre))) items.push({ ...x, source: s.nom, cat: categorie(x.titre, s), jeux: jeuxCites(x.titre, idx) });
      rapport.push({ source: s.nom, ok: true, n: lus.length });
    } catch (e) {
      rapport.push({ source: s.nom, ok: false, n: 0, erreur: String(e?.message || e).slice(0, 120) });
    }
  }
  const vus = new Set();
  const uniques = items.filter((x) => !vus.has(x.lien) && vus.add(x.lien)).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  writeFileSync(F_SORTIE, JSON.stringify({ genere: new Date().toISOString(), rapport, items: uniques }) + '\n');
  for (const r of rapport) console.log(`${r.ok ? 'OK ' : 'KO '} ${r.source} : ${r.n}${r.erreur ? ` (${r.erreur})` : ''}`);
  console.log(`Actus publiées : ${uniques.length}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal().catch((e) => { console.log('Actus arrêtées :', e?.message || e); });
}
