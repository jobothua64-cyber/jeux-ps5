#!/usr/bin/env node
// Ajoute à chaque jeu sa jaquette, ses captures, sa note Metacritic et sa date RAWG.
// Node 20. Seule dépendance facultative : jpeg-js (couleur des jaquettes ; absente → on s'en passe). Lancé par GitHub Actions avec le secret RAWG_KEY.
// Sans clé ou si RAWG ne répond pas : on écrit quand même public/rawg.json (avec le cache),
// et le site se publie avec ses visuels néon de secours.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { teinteDepuisPixels } from './teinte.mjs';
import { TAGS_UTILES } from './tri.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const F_DONNEES = join(RACINE, 'data/jeux-ps5-donnees.json');
const F_CACHE = join(RACINE, 'data/rawg-cache.json');
const F_CORR = join(RACINE, 'data/rawg-corrections.json');
const F_SORTIE = join(RACINE, 'public/rawg.json');

const CLE = (process.env.RAWG_KEY || '').trim();
const BASE = (process.env.RAWG_BASE || 'https://api.rawg.io/api').replace(/\/$/, '');
const MAX_REQUETES = Number(process.env.RAWG_MAX_REQUETES || 900); // par lancement, très en dessous du forfait gratuit
const PAUSE_MS = Number(process.env.RAWG_PAUSE_MS ?? 250);
const REESSAI_INTROUVABLE_JOURS = 30;
// Version de la recherche : quand elle s'améliore, les jeux douteux ou non trouvés sont recherchés à nouveau.
const VERSION_RECHERCHE = 2;

const lire = (f, defaut) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return defaut; } };
const masquer = (t) => (CLE ? String(t).split(CLE).join('***') : String(t));
const log = (...a) => console.log(...a.map(masquer));
const dort = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Règles de noms (même gid que l'appli) ----------
export function gid(n) {
  return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
const ROMAINS = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10' };
export function normalise(n) {
  return n
    .replace(/\([^)]*\)/g, ' ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ').filter(Boolean)
    .map((m) => ROMAINS[m] ?? m)
    .filter((m) => !['the', 'edition', 'remastered', 'definitive', 'complete', 'deluxe'].includes(m))
    .join(' ');
}
function bigrammes(s) {
  const r = new Map();
  const t = s.replace(/ /g, '');
  for (let i = 0; i < t.length - 1; i++) { const b = t.slice(i, i + 2); r.set(b, (r.get(b) || 0) + 1); }
  return r;
}
export function ressemblance(a, b) {
  const x = normalise(a), y = normalise(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const A = bigrammes(x), B = bigrammes(y);
  let inter = 0, na = 0, nb = 0;
  for (const v of A.values()) na += v;
  for (const v of B.values()) nb += v;
  for (const [k, v] of A) inter += Math.min(v, B.get(k) || 0);
  const dice = na + nb ? (2 * inter) / (na + nb) : 0;
  // bonus si tous les mots de l'un sont dans l'autre (ex. sous-titre en plus)
  const mx = new Set(x.split(' ')), my = new Set(y.split(' '));
  const petit = mx.size <= my.size ? mx : my, grand = petit === mx ? my : mx;
  const inclus = [...petit].every((m) => grand.has(m));
  return Math.min(1, inclus ? Math.max(dice, 0.85) : dice);
}

// Choisit le meilleur résultat : nom qui ressemble le plus, année à un an près.
export function choisir(jeu, resultats) {
  const notes = resultats
    .map((r) => {
      const annee = r.released ? Number(r.released.slice(0, 4)) : null;
      // un jeu pas encore sorti n'a souvent pas de date sur RAWG
      const proche = annee != null ? Math.abs(annee - jeu.y) <= 1 : !!r.tba || jeu.y >= 2026;
      return { r, annee, proche, score: ressemblance(jeu.n, r.name || '') };
    })
    .filter((x) => x.score >= 0.5);
  // nom qui ressemble le plus, avec un bonus pour l'année à un an près
  notes.sort((a, b) => b.score + (b.proche ? 0.2 : 0) - (a.score + (a.proche ? 0.2 : 0)) || (b.r.added ?? 0) - (a.r.added ?? 0));
  const meilleur = notes[0];
  if (!meilleur) return null;
  const douteux = !meilleur.proche || meilleur.score < 0.8;
  return { ...meilleur, douteux };
}

// ---------- Appels RAWG ----------
let requetes = 0;
class Limite extends Error {}

async function appel(chemin, params = {}) {
  if (requetes >= MAX_REQUETES) throw new Limite('limite de requêtes atteinte pour ce lancement');
  const u = new URL(BASE + chemin);
  u.searchParams.set('key', CLE);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  for (let essai = 0; essai < 4; essai++) {
    requetes++;
    let rep;
    try {
      rep = await fetch(u, { headers: { 'User-Agent': 'ta-liste-ps5 (site perso)' }, signal: AbortSignal.timeout(20000) });
    } catch (e) {
      if (essai === 3) throw new Error('RAWG ne répond pas : ' + masquer(e?.cause?.code || e?.message || e));
      await dort(1000 * 2 ** essai);
      continue;
    }
    if (rep.status === 429 || rep.status >= 500) {
      if (essai === 3) throw new Error(`RAWG répond ${rep.status}`);
      await dort(2000 * 2 ** essai);
      continue;
    }
    if (rep.status === 401 || rep.status === 403) throw new Error(`RAWG refuse la clé (${rep.status})`);
    // 404 ou autre refus sur un seul appel : on passe au suivant sans tout arrêter
    if (!rep.ok) { log(`RAWG répond ${rep.status} sur ${chemin}`); return null; }
    if (PAUSE_MS) await dort(PAUSE_MS);
    return rep.json();
  }
}

async function plateformes() {
  const ids = {};
  let page = 1;
  while (page && page < 6) {
    const r = await appel('/platforms', { page_size: 50, page });
    for (const p of r?.results ?? []) {
      if (p.slug === 'playstation5') ids.ps5 = p.id;
      if (p.slug === 'playstation4') ids.ps4 = p.id;
    }
    if (ids.ps4 && ids.ps5) break;
    page = r?.next ? page + 1 : 0;
  }
  if (!ids.ps4 || !ids.ps5) throw new Error('identifiants PS4/PS5 introuvables dans /platforms');
  return ids;
}

const resume = (r, captures) => ({
  slug: r.slug,
  nomRawg: r.name ?? null,
  image: r.background_image ?? null,
  captures: (captures ?? []).map((c) => c.image).filter(Boolean).filter((c) => c !== r.background_image).slice(0, 6),
  metacritic: r.metacritic ?? null,
  released: r.released ?? null,
});

/** Correction : un nom RAWG (slug) ou une liste essayée dans l'ordre. Rien ne marche → null. */
async function parCorrection(corr) {
  for (const slug of [].concat(corr)) {
    const r = await appel(`/games/${encodeURIComponent(slug)}`);
    if (!r) { log(`Correction : « ${slug} » inconnu sur RAWG, essai suivant.`); continue; }
    const s = await appel(`/games/${encodeURIComponent(slug)}/screenshots`, { page_size: 7 });
    return resume(r, s?.results ?? []);
  }
  return null;
}

// Noms de secours : sans parenthèses, sans sous-titre, sans mots d'édition.
export function variantes(n) {
  const v = new Set();
  const sansPar = n.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  v.add(sansPar);
  v.add(sansPar.replace(/\b(Remastered|Remake|Definitive Edition|Complete Edition|Enhanced|Edition complète|Director's Cut|Game of the Year Edition|GOTY|Deluxe Edition|Ultimate Edition|Collection)\b/gi, ' ').replace(/\s+/g, ' ').trim());
  if (sansPar.includes(':')) v.add(sansPar.split(':')[0].trim());
  if (/\s[-–]\s/.test(sansPar)) v.add(sansPar.split(/\s[-–]\s/)[0].trim());
  return [...v].filter((x) => x && x.length > 1);
}

function slugsDevines(n) {
  return [...new Set([n, ...variantes(n)].map(gid))].filter(Boolean);
}

const bon = (c) => c && !c.douteux;

async function parRecherche(jeu, idsPlateformes) {
  const vus = new Map();
  const ajoute = (liste) => { for (const r of liste ?? []) if (r?.slug && !vus.has(r.slug)) vus.set(r.slug, r); };
  const meilleur = () => choisir(jeu, [...vus.values()]);

  // 1. recherche précise sur PS4/PS5
  ajoute((await appel('/games', { search: jeu.n, search_precise: 'true', platforms: idsPlateformes, page_size: 5 }))?.results);
  // 2. recherche large sur PS4/PS5, avec les noms de secours
  if (!bon(meilleur())) {
    for (const nom of [jeu.n, ...variantes(jeu.n)].slice(0, 3)) {
      ajoute((await appel('/games', { search: nom, platforms: idsPlateformes, page_size: 10 }))?.results);
      if (bon(meilleur())) break;
    }
  }
  // 3. sans filtre de plateforme (certaines fiches RAWG oublient la PS5)
  if (!bon(meilleur())) {
    ajoute((await appel('/games', { search: variantes(jeu.n)[0] ?? jeu.n, page_size: 10 }))?.results);
  }
  // 4. adresse RAWG devinée à partir du nom
  if (!bon(meilleur())) {
    for (const slug of slugsDevines(jeu.n).slice(0, 3)) {
      if (vus.has(slug)) continue;
      const r = await appel(`/games/${encodeURIComponent(slug)}`);
      if (r?.slug) { vus.set(r.slug, r); if (bon(meilleur())) break; }
    }
  }
  const c = meilleur();
  if (!c) return { trouve: null, version: VERSION_RECHERCHE };
  let captures = c.r.short_screenshots;
  if (!captures) captures = (await appel(`/games/${encodeURIComponent(c.r.slug)}/screenshots`, { page_size: 7 }))?.results ?? [];
  return { trouve: resume(c.r, captures), score: c.score, douteux: c.douteux, annee: c.annee, version: VERSION_RECHERCHE };
}

/** Compléments d'une fiche RAWG (durée, genres, studios…) : un appel par jeu, une seule fois. */
export const detailsDe = (r) => ({
  duree: r.playtime || null,
  genres: (r.genres ?? []).map((g) => g.name).slice(0, 3),
  devs: (r.developers ?? []).map((d) => d.name).slice(0, 3),
  editeurs: (r.publishers ?? []).map((d) => d.name).slice(0, 2),
  note: r.rating || null,
  votes: r.ratings_count ?? 0,
  age: r.esrb_rating?.name ?? null,
  // Pour le tri du 18/12/2026
  tags: (r.tags ?? []).map((t) => t.slug).filter((t) => TAGS_UTILES.includes(t)),
  mobile: (r.parent_platforms ?? []).some((p) => ['ios', 'android'].includes(p.platform?.slug)),
  v: VERSION_DETAILS,
});
/** Version des compléments : quand elle change, les fiches sont relues une fois (ici : ajout des tags pour le tri) */
export const VERSION_DETAILS = 5; // 5 : étiquettes isométrique, zombies, vikings, vampires, fantasy (20/12/2026)

// Réduit les images (640 px) si RAWG le permet.
export function reduire(url) {
  return url ? url.replace('https://media.rawg.io/media/', 'https://media.rawg.io/media/resize/640/-/') : url;
}
async function reductionMarche(url) {
  try {
    const rep = await fetch(reduire(url), { method: 'HEAD', signal: AbortSignal.timeout(15000) });
    return rep.ok && (rep.headers.get('content-type') || '').startsWith('image/');
  } catch { return false; }
}

/**
 * Couleur dominante de chaque jaquette (teinte 0–359), pour la couleur « Jaquette du moment ».
 * Image réduite à 80 px, une fois par image (gardée en cache). Pas d'appel à l'API RAWG : pas de clé utilisée.
 */
export async function teintes(cache, urls) {
  let jpeg;
  try { jpeg = (await import('jpeg-js')).default; } catch { log('Couleurs des jaquettes : module jpeg-js absent, étape sautée.'); return; }
  cache.teintes ??= {};
  const maintenant = Date.now();
  const aFaire = [...new Set(urls)].filter((u) => {
    const t = cache.teintes[u];
    return !t || (t.h == null && maintenant - new Date(t.le) > 30 * 86400000);
  });
  let ok = 0;
  const une = async (u) => {
    let h = null;
    try {
      const rep = await fetch(u.replace(/https:\/\/media\.rawg\.io\/media\/(resize\/\d+\/-\/)?/, 'https://media.rawg.io/media/resize/80/-/'), { signal: AbortSignal.timeout(15000) });
      if (rep.ok) {
        const img = jpeg.decode(Buffer.from(await rep.arrayBuffer()), { useTArray: true, maxMemoryUsageInMB: 64 });
        h = teinteDepuisPixels(img.data);
        if (h != null) ok++;
      }
    } catch { /* image illisible (pas un JPEG, réseau) : on réessaiera dans 30 jours */ }
    cache.teintes[u] = { h, le: new Date().toISOString() };
  };
  for (let i = 0; i < aFaire.length; i += 8) await Promise.all(aFaire.slice(i, i + 8).map(une));
  if (aFaire.length) log(`Couleurs des jaquettes : ${ok} / ${aFaire.length} lues.`);
}

// ---------- Programme ----------
async function principal() {
  const donnees = lire(F_DONNEES, null);
  if (!donnees) throw new Error('fichier de données introuvable');
  const cache = lire(F_CACHE, {}) || {};
  cache.jeux ??= {};
  const corrections = lire(F_CORR, {}) || {};
  const maintenant = new Date();
  let message = '';

  if (!CLE) {
    message = 'Pas de clé RAWG : jaquettes reprises du cache seulement.';
    log(message);
  } else {
    try {
      cache.plateformes ??= null;
      if (!cache.plateformes || !cache.plateformesLe || maintenant - new Date(cache.plateformesLe) > 30 * 86400000) {
        cache.plateformes = await plateformes();
        cache.plateformesLe = maintenant.toISOString();
      }
      const ids = `${cache.plateformes.ps4},${cache.plateformes.ps5}`;
      log(`Plateformes RAWG : PS4 = ${cache.plateformes.ps4}, PS5 = ${cache.plateformes.ps5}`);
      let faits = 0;
      for (const jeu of donnees.jeux) {
        const id = gid(jeu.n);
        const e = cache.jeux[id];
        const corr = corrections[jeu.n];
        const aJour =
          e && e.n === jeu.n &&
          (corr ? JSON.stringify(e.correction) === JSON.stringify(corr) : !e.correction) &&
          (e.trouve ? !e.douteux || e.version === VERSION_RECHERCHE
                    : e.version === VERSION_RECHERCHE && maintenant - new Date(e.le) < REESSAI_INTROUVABLE_JOURS * 86400000);
        if (aJour) continue;
        const t = corr ? await parCorrection(corr) : null;
        if (t) {
          cache.jeux[id] = { n: jeu.n, le: maintenant.toISOString(), correction: corr, trouve: t, score: 1, douteux: false, annee: t?.released ? Number(t.released.slice(0, 4)) : null };
        } else {
          // Pas de correction, ou aucune ne marche : recherche normale (la jaquette actuelle n'est jamais perdue pour rien)
          const r = await parRecherche(jeu, ids);
          cache.jeux[id] = { n: jeu.n, le: maintenant.toISOString(), ...(corr ? { correction: corr } : {}), ...r };
        }
        faits++;
        if (faits % 25 === 0) log(`${faits} jeux cherchés…`);
      }
      log(`${faits} jeux cherchés sur RAWG, ${requetes} requêtes.`);
      // Compléments (durée, genres, studios) pour tes jeux : une fois par jeu, dans la limite du lancement
      let complets = 0;
      for (const jeu of donnees.jeux) {
        const e = cache.jeux[gid(jeu.n)];
        if (!e?.trouve || (e.trouve.details && (e.trouve.details.manque || e.trouve.details.v === VERSION_DETAILS))) continue;
        if (requetes >= MAX_REQUETES - 10) { log('Compléments : suite au prochain lancement.'); break; }
        const r = await appel(`/games/${encodeURIComponent(e.trouve.slug)}`);
        e.trouve.details = r ? detailsDe(r) : { manque: true };
        complets++;
      }
      if (complets) log(`${complets} fiches complétées (durée, genres, studios).`);
    } catch (e) {
      message = e instanceof Limite
        ? 'Limite de requêtes atteinte : la suite sera cherchée à la prochaine publication.'
        : `RAWG indisponible (${masquer(e.message)}) : jaquettes reprises du cache.`;
      log(message);
    }
  }

  // Taille réduite des images, vérifiée une fois.
  const exemple = Object.values(cache.jeux).find((e) => e?.trouve?.image)?.trouve.image;
  if (exemple && (cache.reductionLe == null || maintenant - new Date(cache.reductionLe) > 7 * 86400000)) {
    cache.reduction = await reductionMarche(exemple);
    cache.reductionLe = maintenant.toISOString();
    log(cache.reduction ? 'Images réduites à 640 px : OK.' : 'Images réduites indisponibles : on garde les originales.');
  }
  const img = (u) => (cache.reduction ? reduire(u) : u);
  try {
    await teintes(cache, Object.values(cache.jeux).map((e) => e?.trouve?.image).filter(Boolean));
  } catch (e) { log('Couleurs des jaquettes : étape sautée,', e?.message || e); }
  const teinteDe = (u) => cache.teintes?.[u]?.h ?? null;

  const sortie = { jeux: {}, rapport: { genere: maintenant.toISOString(), message, douteux: [], introuvables: [], requetes } };
  for (const jeu of donnees.jeux) {
    const e = cache.jeux[gid(jeu.n)];
    if (!e || e.n !== jeu.n) continue;
    if (!e.trouve) { sortie.rapport.introuvables.push(jeu.n); continue; }
    const t = e.trouve;
    sortie.jeux[gid(jeu.n)] = { nom: jeu.n, slug: t.slug, image: img(t.image), captures: t.captures.map(img), metacritic: t.metacritic, released: t.released, ...(teinteDe(t.image) != null ? { teinte: teinteDe(t.image) } : {}), ...(t.details && !t.details.manque ? t.details : {}) };
    if (e.douteux) sortie.rapport.douteux.push({ n: jeu.n, trouve: t.nomRawg ?? t.slug, slug: t.slug, score: Math.round((e.score ?? 0) * 100) / 100, annee: e.annee ?? null });
  }
  const pasCherches = donnees.jeux.filter((j) => !cache.jeux[gid(j.n)] || cache.jeux[gid(j.n)].n !== j.n).length;
  if (pasCherches) sortie.rapport.message = `${message ? message + ' ' : ''}${pasCherches} jeux pas encore cherchés.`.trim();

  // Liste lisible dans le journal GitHub Actions, pour corriger à la main.
  if (sortie.rapport.douteux.length) {
    log('--- Correspondances douteuses (ton nom → trouvé sur RAWG) ---');
    for (const d of sortie.rapport.douteux) log(`DOUTEUX | ${d.n} → ${d.trouve} | ${d.slug} | ${d.annee ?? '?'} | ${Math.round(d.score * 100)} %`);
  }
  if (sortie.rapport.introuvables.length) {
    log('--- Jeux non trouvés ---');
    for (const n of sortie.rapport.introuvables) log(`INTROUVABLE | ${n}`);
  }
  writeFileSync(F_CACHE, JSON.stringify(cache) + '\n');
  if (!existsSync(dirname(F_SORTIE))) mkdirSync(dirname(F_SORTIE), { recursive: true });
  writeFileSync(F_SORTIE, JSON.stringify(sortie) + '\n');
  log(`Jaquettes : ${Object.keys(sortie.jeux).length} / ${donnees.jeux.length} · douteux : ${sortie.rapport.douteux.length} · non trouvés : ${sortie.rapport.introuvables.length}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal().catch((e) => {
    // Le site doit se publier quand même.
    console.log('Enrichissement RAWG arrêté :', masquer(e?.message || e));
    process.exitCode = 0;
  });
}
