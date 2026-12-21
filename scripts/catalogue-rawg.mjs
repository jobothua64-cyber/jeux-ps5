#!/usr/bin/env node
// Catalogue « Découvertes » : tous les jeux PS4/PS5 notés au moins 5/10 sur RAWG.
// Règle (décision du 16/12/2026) : note presse Metacritic ≥ 50, OU note des joueurs RAWG ≥ 2,5/5
// avec au moins 20 votes (pour écarter les jeux notés par 2 ou 3 personnes).
// Node 20, sans dépendance. Lancé par GitHub Actions avec RAWG_KEY.
// Sans clé ou si RAWG ne répond pas : on garde le dernier catalogue (cache), le site se publie quand même.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleSerie, cleVariante, estVR, estVarianteDe, PAS_REPECHABLE, NOTE_MIN_DECOUVERTE, noteTri, raisonDesc, raisonMolle, raisonTri, TAGS_UTILES, VERSION_TRI } from './tri.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const F_DONNEES = join(RACINE, 'data/jeux-ps5-donnees.json');
const F_CACHE = join(RACINE, 'data/catalogue-cache.json');
const F_SORTIE = join(RACINE, 'public/catalogue.json');
const F_RAWG = join(RACINE, 'public/rawg.json');
const F_FR = join(RACINE, 'data/descriptions-fr.json');
const F_INDEX = join(RACINE, 'public/index-jeux.json');
const F_SELECTION = join(RACINE, 'data/selection-claude.json');

const CLE = (process.env.RAWG_KEY || '').trim();
const BASE = (process.env.RAWG_BASE || 'https://api.rawg.io/api').replace(/\/$/, '');
const MAX_PAGES = Number(process.env.CATALOGUE_MAX_PAGES || 110); // 40 jeux par page
// 20/12 : « trier tous les jeux qui existent » : tous les jeux PS4/PS5 de RAWG (s'arrête à la dernière page)
const TOUT_PAGES = Number(process.env.CATALOGUE_TOUT_PAGES || 400);
const PAUSE_MS = Number(process.env.RAWG_PAUSE_MS ?? 250);
const RAFRAICHIR_JOURS = 7;
export const VOTES_MIN = 20;
/** Descriptions lues sur RAWG par publication (une fiche = 1 requête ; gardées en cache ensuite) */
const DESC_MAX = Number(process.env.CATALOGUE_DESC_MAX || 600);

/** Résumé d'une description RAWG : le texte anglais seulement (RAWG ajoute parfois une version espagnole), 2 à 3 phrases, 320 caractères au plus. */
export function resume(texte) {
  let t = String(texte ?? '').split(/\n\s*(Español|Espanol|Spanish|Français|Deutsch)\b/i)[0].replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const phrases = t.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [t];
  let r = '';
  for (const p of phrases) { if ((r + p).length > 320) break; r += p; }
  if (!r) r = t.slice(0, 317).replace(/\s+\S*$/, '') + '…';
  return r.trim();
}

/**
 * Description affichée : la traduction française (data/descriptions-fr.json) si elle existe,
 * rien si la traduction est vide (texte RAWG sans intérêt : contenu d'édition, offre de précommande),
 * sinon le résumé anglais de RAWG.
 */
export function appliquerDesc(rawg, en, fr) {
  if (!rawg) return;
  delete rawg.desc; delete rawg.descFr;
  if (fr && rawg.slug in fr) { if (fr[rawg.slug]) { rawg.desc = fr[rawg.slug]; rawg.descFr = true; } return; }
  if (en) rawg.desc = en;
}

const lire = (f, d) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return d; } };
const masquer = (t) => (CLE ? String(t).split(CLE).join('***') : String(t));
const log = (...a) => console.log(...a.map(masquer));
const dort = (ms) => new Promise((r) => setTimeout(r, ms));

export function gid(n) {
  return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/* ---------- Règles de conversion RAWG → format de l'appli ---------- */

export function garder(r) {
  const mc = r.metacritic ?? 0;
  const votes = r.ratings_count ?? 0;
  return mc >= 50 || ((r.rating ?? 0) >= 2.5 && votes >= VOTES_MIN);
}

/**
 * Niveau déduit (décision du 18/12/2026 : plus sévère, presse ET joueurs doivent être d'accord).
 * On prend la plus basse des deux notes (presse Metacritic, joueurs RAWG ramenée sur 100, si au moins 50 avis).
 * Une seule des deux connue : au mieux « Bon ».
 */
export function niveauAuto(r) {
  const presse = r.metacritic ?? null;
  const joueurs = r.rating && (r.ratings_count ?? 0) >= 50 ? r.rating * 20 : null;
  if (presse == null && joueurs == null) return -1;
  const note = Math.min(presse ?? Infinity, joueurs ?? Infinity);
  const niveau = note >= 88 ? 3 : note >= 80 ? 2 : note >= 70 ? 1 : note >= 55 ? 0 : -2;
  return presse == null || joueurs == null ? Math.min(niveau, 1) : niveau;
}

const slugs = (l) => new Set((l ?? []).map((x) => x.slug));

export function genreAuto(r) {
  const g = slugs(r.genres), t = slugs(r.tags);
  if (t.has('horror') || t.has('survival-horror') || t.has('psychological-horror')) return 'horreur';
  if (t.has('post-apocalyptic') || t.has('survival')) return 'postapo';
  if (g.has('shooter') || t.has('fps') || t.has('first-person-shooter')) return 'tir';
  if (t.has('sci-fi') || t.has('space') || t.has('science-fiction')) return 'sf';
  if (g.has('role-playing-games-rpg') || t.has('open-world')) return 'rpg';
  if (g.has('racing') || g.has('sports') || g.has('fighting')) return 'course';
  if (g.has('massively-multiplayer') || (t.has('online-co-op') && !t.has('singleplayer'))) return 'coop';
  if (g.has('indie')) return 'inde';
  return 'aventure';
}

/**
 * Genre corrigé (19/12/2026 au soir) : l'étiquette « horror » ou « survival » de RAWG classait des jeux de sport
 * ou de tir en Horreur / Post-apo (NBA 2K21, Call of Duty: WWII, Black Ops 4…). Le genre RAWG passe devant.
 */
export function corrigerGenre(g, genresRawg = []) {
  const gr = new Set(genresRawg);
  if (['horreur', 'postapo', 'sf', 'coop', 'inde', 'aventure'].includes(g) && ['Sports', 'Racing', 'Fighting'].some((x) => gr.has(x))) return 'course';
  if (g === 'horreur' && gr.has('Shooter')) return 'tir';
  // Post-apo gardé pour les aventures (The Last of Us Part II) ; Black Ops 4, Apex… : du tir pur
  if (g === 'postapo' && gr.has('Shooter') && !gr.has('Adventure') && !gr.has('RPG')) return 'tir';
  return g;
}

export function modesAuto(r) {
  const t = slugs(r.tags);
  let m = '';
  if (t.has('singleplayer') || !t.size) m += 's';
  if (t.has('local-co-op') || t.has('split-screen') || t.has('local-multiplayer')) m += 'l';
  if (t.has('online-co-op') || t.has('co-op') || t.has('cooperative')) m += 'c';
  if (t.has('multiplayer') || t.has('online-multiplayer') || t.has('pvp') || t.has('online-pvp')) m += 'e';
  if (!t.has('singleplayer') && (t.has('massively-multiplayer') || slugs(r.genres).has('massively-multiplayer'))) m += 'o';
  return m || 's';
}

export function drapeauxAuto(r) {
  const t = slugs(r.tags);
  let k = '';
  if (t.has('zombies') || t.has('zombie')) k += 'z';
  if (t.has('fantasy') || t.has('medieval') || t.has('dark-fantasy')) k += 'f';
  if (t.has('mythology') || t.has('greek-mythology') || t.has('norse-mythology')) k += 'm';
  if (t.has('free-to-play')) k += 'F';
  return k || undefined;
}

export function plateformeAuto(r, ids) {
  const p = new Set((r.platforms ?? []).map((x) => x.platform?.id));
  const a4 = p.has(ids.ps4), a5 = p.has(ids.ps5);
  return a4 && a5 ? 'PS4/PS5' : a5 ? 'PS5' : 'PS4';
}

export function convertir(r, ids) {
  const annee = r.released ? Number(r.released.slice(0, 4)) : null;
  return {
    n: r.name,
    y: annee ?? 0,
    p: plateformeAuto(r, ids),
    g: corrigerGenre(genreAuto(r), (r.genres ?? []).map((x) => x.name)),
    m: modesAuto(r),
    t: niveauAuto(r),
    k: drapeauxAuto(r),
    d: '',
    src: 'rawg',
    rawg: {
      slug: r.slug,
      image: r.background_image ?? null,
      captures: (r.short_screenshots ?? []).map((s) => s.image).filter((u) => u && u !== r.background_image).slice(0, 4),
      metacritic: r.metacritic ?? null,
      released: r.released ?? null,
      note: r.rating && (r.ratings_count ?? 0) >= VOTES_MIN ? r.rating : null,
      votes: r.ratings_count ?? 0,
      duree: r.playtime || null,
      age: r.esrb_rating?.name ?? null,
      genres: (r.genres ?? []).map((g) => g.name).slice(0, 3),
      tags: (r.tags ?? []).map((t) => t.slug).filter((t) => TAGS_UTILES.includes(t)),
      mobile: (r.parent_platforms ?? []).some((p) => ['ios', 'android'].includes(p.platform?.slug)),
      parents: r.parents_count ?? 0,
    },
  };
}

/** Préfixe des images RAWG, retiré dans l'index de recherche pour l'alléger (remis par l'appli). */
export const PREFIXE_IMAGE = 'https://media.rawg.io/media/';

/**
 * Entrée compacte de l'index de recherche (tous les jeux PS4/PS5 vus sur RAWG, même ceux enlevés par le tri).
 * Clés courtes : n nom, y année, p plateforme, g genre, m modes, t niveau, s fiche RAWG, i image, c presse, r joueurs, e genres RAWG, h durée.
 */
export function entreeIndex(j) {
  const r = j.rawg ?? {};
  const e = { n: j.n, y: j.y, p: j.p, g: j.g, m: j.m, t: j.t, s: r.slug };
  if (r.image?.startsWith(PREFIXE_IMAGE)) e.i = r.image.slice(PREFIXE_IMAGE.length);
  if (r.metacritic) e.c = r.metacritic;
  if (r.note) e.r = r.note;
  if (r.genres?.length) e.e = r.genres;
  if (r.duree) e.h = r.duree;
  // Pour le swipe « selon tes goûts » : note de tri (q) et refus ferme (x) calculés ici, avec les étiquettes RAWG
  const q = Math.round(noteTri(r));
  if (q) e.q = q;
  const raison = raisonTri(j, r, { decouverte: true });
  // x = 2 : jamais proposé (extension, doublon, VR, démo, jeu mobile) ; x = 1 : refus ferme tiré de tes Non (horreur, 2D…), seulement dans le « top 200 »
  if ((raison && PAS_REPECHABLE.test(raison)) || estVR(j.n, r)) e.x = 2;
  else if (raison && !raisonMolle(raison) && !raison.startsWith('note sous')) e.x = 1;
  else if (raisonMolle(raison)) e.w = 1; // raison « molle » (puzzle, stratégie…) : passe après dans le swipe
  return e;
}

/** Jeu assez connu pour l'index (recherche et swipe « selon tes goûts ») */
/** « metro exodus: sams story » → « metro exodus » est connu, et le sous-titre n'est pas un numéro */
export function prefixeConnu(k, connus) {
  const i = k.search(/ ?: | - /);
  return i > 0 && connus.has(k.slice(0, i).trim()) && !/^[\s:-]*(\d|[ivx]+\b)/.test(k.slice(i));
}

export function utileIndex(x) {
  return !!x?.metacritic || (x?.ratings_count ?? 0) >= 5 || (x?.added ?? 0) >= 50;
}

/* ---------- Sélection Claude (20/12/2026) ---------- */

/** Clé de comparaison des noms de la sélection : sans ponctuation, sans « Tom Clancy's » ni « Marvel's » devant */
export function cleSelection(nom) {
  return cleVariante(nom).replace(/^(tom clancys|marvels|sid meiers) /, '').replace(/[^a-z0-9]/g, '');
}

/** Le jeu RAWG qui porte ce nom parmi des résultats de recherche (le plus suivi s'il y en a plusieurs), sinon null */
export function trouverSelection(nom, resultats) {
  const k = cleSelection(nom);
  const ok = (resultats ?? []).filter((x) => x?.name && cleSelection(x.name) === k);
  return ok.sort((a, b) => (b.added ?? 0) - (a.added ?? 0))[0] ?? null;
}


/**
 * Les mieux notés de chaque catégorie enlevée (au plus parCat par raison, total au plus max), du mieux noté au moins bon.
 * retires : [{ j, raison }] ; ok(j) : jeu acceptable (pas dans ta liste…). Rend des jeux avec rep = raison.
 */
export function repecher(retires, ok = () => true, parCat = 8, max = 200) {
  const vus = new Set(), parRaison = {}, out = [];
  const tries = [...retires].filter((r) => r?.j?.n && !PAS_REPECHABLE.test(r.raison) && !estVR(r.j.n, r.j.rawg) && ok(r.j))
    .sort((a, b) => noteTri(b.j.rawg) - noteTri(a.j.rawg) || (b.j.rawg?.votes ?? 0) - (a.j.rawg?.votes ?? 0));
  for (const { j, raison } of tries) {
    const k = cleSelection(j.n), serie = 'serie:' + cleSerie(j.n); // un seul jeu par série (pas deux Persona)
    if (vus.has(k) || vus.has(serie) || (parRaison[raison] ?? 0) >= parCat || !noteTri(j.rawg)) continue;
    vus.add(k); vus.add(serie); parRaison[raison] = (parRaison[raison] ?? 0) + 1;
    out.push({ ...j, rawg: { ...j.rawg }, rep: raison });
    if (out.length >= max) break;
  }
  return out;
}

/* ---------- Appels ---------- */

let requetes = 0;
async function appel(chemin, params) {
  const u = new URL(BASE + chemin);
  u.searchParams.set('key', CLE);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  for (let essai = 0; essai < 4; essai++) {
    requetes++;
    try {
      const rep = await fetch(u, { headers: { 'User-Agent': 'ta-liste-ps5 (site perso)' }, signal: AbortSignal.timeout(25000) });
      if (rep.status === 429 || rep.status >= 500) { await dort(2000 * 2 ** essai); continue; }
      if (rep.status === 404) return null;
      if (!rep.ok) throw new Error(`RAWG répond ${rep.status}`);
      if (PAUSE_MS) await dort(PAUSE_MS);
      return rep.json();
    } catch (e) {
      if (essai === 3) throw new Error(masquer(e?.message || e));
      await dort(1000 * 2 ** essai);
    }
  }
  throw new Error('RAWG ne répond pas');
}

async function parcourir(params, pagesMax, garde, tous) {
  const r = [];
  for (let page = 1; page <= pagesMax; page++) {
    let j;
    // Une page qui échoue en cours de route arrête ce parcours, sans perdre les pages déjà lues
    try { j = await appel('/games', { ...params, page_size: 40, page }); } catch (e) { if (page === 1) throw e; log(`Parcours arrêté page ${page} (${masquer(e.message)})`); break; }
    for (const x of j?.results ?? []) { if (tous && x.slug && !tous.has(x.slug)) tous.set(x.slug, x); if (garde(x)) r.push(x); }
    if (!j?.next) break;
  }
  return r;
}

async function principal() {
  const donnees = lire(F_DONNEES, { jeux: [] });
  const cache = lire(F_CACHE, {}) || {};
  const maintenant = new Date();
  const recent = cache.le && maintenant - new Date(cache.le) < RAFRAICHIR_JOURS * 86400000;
  let message = '';

  if (!CLE) message = 'Pas de clé RAWG : catalogue repris du cache.';
  else if (recent && cache.jeux?.length && cache.index?.length && cache.versionTri === VERSION_TRI && !process.env.CATALOGUE_FORCER) message = 'Catalogue de moins de 7 jours : repris du cache.';
  else {
    try {
      // identifiants PS4/PS5 vérifiés sur /platforms
      const ids = {};
      for (let page = 1; page < 6 && !(ids.ps4 && ids.ps5); page++) {
        const p = await appel('/platforms', { page_size: 50, page });
        for (const x of p?.results ?? []) {
          if (x.slug === 'playstation4') ids.ps4 = x.id;
          if (x.slug === 'playstation5') ids.ps5 = x.id;
        }
        if (!p?.next) break;
      }
      if (!ids.ps4 || !ids.ps5) throw new Error('identifiants PS4/PS5 introuvables');
      cache.ids = ids;
      const plateformes = `${ids.ps4},${ids.ps5}`;
      const vus = new Map();
      const tous = new Map(); // tout ce que RAWG renvoie, gardé ou non : pour la recherche
      const ajoute = (l) => { for (const x of l) if (x.slug && !vus.has(x.slug)) vus.set(x.slug, x); };
      // 1. presse ≥ 50
      ajoute(await parcourir({ platforms: plateformes, metacritic: '50,100', ordering: '-metacritic' }, Math.ceil(MAX_PAGES * 0.55), garder, tous));
      // 2. joueurs ≥ 2,5/5 avec assez de votes : les plus suivis d'abord
      ajoute(await parcourir({ platforms: plateformes, ordering: '-added' }, TOUT_PAGES, garder, tous));
      // 3. sorties à venir sur PS5 (pour le calendrier), sans filtre de note
      const futur = new Date(maintenant.getTime() + 400 * 86400000).toISOString().slice(0, 10);
      const aVenir = await parcourir({ platforms: String(ids.ps5), dates: `${maintenant.toISOString().slice(0, 10)},${futur}`, ordering: '-added' }, 2, () => true);
      cache.jeux = [...vus.values()].map((x) => convertir(x, ids));
      // Index : les jeux connus (note presse, ou au moins 5 avis, ou 50 joueurs qui les suivent) ; pas les milliers de jeux sans aucun avis
      cache.index = [...tous.values()].filter(utileIndex).map((x) => entreeIndex(convertir(x, ids)));
      cache.aVenir = aVenir.map((x) => ({ n: x.name, date: x.released, slug: x.slug, image: x.background_image ?? null, suivis: x.added ?? 0 }));
      cache.le = maintenant.toISOString();
      cache.versionTri = VERSION_TRI;
      // nouvelle lecture complète : on recherche à nouveau les jeux de la sélection pas trouvés la dernière fois
      for (const [n, v] of Object.entries(cache.selection ?? {})) if (!v) delete cache.selection[n];
      message = `${cache.jeux.length} jeux récupérés sur RAWG (${requetes} requêtes).`;
    } catch (e) {
      message = `RAWG indisponible (${masquer(e.message)}) : catalogue repris du cache.`;
    }
  }
  log(message);

  // On retire les jeux déjà dans ta liste (même nom ou même fiche RAWG).
  const rawg = lire(F_RAWG, { jeux: {} });
  const miens = new Set(donnees.jeux.map((j) => gid(j.n)));
  const slugsMiens = new Set(Object.values(rawg.jeux ?? {}).map((x) => x.slug));
  const ids = new Set();
  const enleves = {};
  const retires = []; // jeux enlevés par le tri, avec la raison : pour les « repêchés »
  for (const j of cache.jeux ?? []) j.g = corrigerGenre(j.g, j.rawg?.genres);
  for (const e of cache.index ?? []) e.g = corrigerGenre(e.g, e.e);
  const jeux = (cache.jeux ?? []).filter((j) => {
    const id = gid(j.n);
    if (!id || miens.has(id) || slugsMiens.has(j.rawg.slug) || ids.has(id)) return false;
    ids.add(id);
    // Tri du 18/12/2026 : séries, horreur, rétro, animé, puzzle, mobile, quasi inconnus… (raison gardée)
    const raison = raisonTri(j, j.rawg, { decouverte: true });
    if (raison) { enleves[raison] = (enleves[raison] ?? 0) + 1; retires.push({ j, raison }); return false; }
    return true;
  });
  // Sélection Claude : jeux choisis à la main d'après tes listes, cherchés une fois sur RAWG (PS4/PS5 seulement),
  // puis gardés dans le cache ; ils ne passent pas par le tri (même vieux, mal notés ou sans note)
  const choixClaude = lire(F_SELECTION, { jeux: [] }).jeux ?? [];
  cache.selection ??= {};
  // d'abord les jeux déjà lus dans le catalogue (marche aussi sans clé)
  for (const c of choixClaude) if (!cache.selection[c.n]) { const d = (cache.jeux ?? []).find((j) => cleSelection(j.n) === cleSelection(c.n)); if (d) cache.selection[c.n] = d; }
  if (CLE && choixClaude.some((c) => !(c.n in cache.selection))) {
    try {
      if (!cache.ids?.ps4 || !cache.ids?.ps5) {
        const p = await appel('/platforms', { page_size: 50 });
        const ids = {};
        for (const x of p?.results ?? []) { if (x.slug === 'playstation4') ids.ps4 = x.id; if (x.slug === 'playstation5') ids.ps5 = x.id; }
        if (ids.ps4 && ids.ps5) cache.ids = ids;
      }
      if (cache.ids?.ps4 && cache.ids?.ps5) {
        for (const c of choixClaude.filter((x) => !(x.n in cache.selection))) {
          const r = await appel('/games', { search: c.n, search_precise: true, platforms: `${cache.ids.ps4},${cache.ids.ps5}`, page_size: 10 });
          const x = trouverSelection(c.n, r?.results);
          cache.selection[c.n] = x ? convertir(x, cache.ids) : null;
          if (!x) log(`Sélection : « ${c.n} » pas trouvé sur PS4/PS5 (RAWG propose : ${(r?.results ?? []).slice(0, 3).map((y) => y.name).join(' ; ') || 'rien'})`);
        }
      }
    } catch (e) {
      log(`Sélection : recherche arrêtée (${masquer(e.message)}), la suite à la prochaine publication.`);
    }
  }
  const selection = [];
  const idsSel = new Set();
  // un jeu déjà dans ta liste de base (souvent caché par le tri, jamais montré) garde son nom de ta liste :
  // l'appli le reconnaît et le remet en tête
  const baseParCle = new Map(donnees.jeux.map((j) => [cleSelection(j.n), j]));
  const baseParSlug = new Map(Object.entries(rawg.jeux ?? {}).map(([k, x]) => [x.slug, donnees.jeux.find((j) => gid(j.n) === k)]));
  for (const c of choixClaude) {
    const j = cache.selection[c.n];
    const base = baseParCle.get(cleSelection(c.n)) ?? (j && (baseParCle.get(cleSelection(j.n)) ?? baseParSlug.get(j.rawg?.slug)));
    const pub = base ? { ...base, sel: c.pourquoi } : j ? { ...j, rawg: { ...j.rawg }, sel: c.pourquoi } : null;
    if (!pub || idsSel.has(gid(pub.n))) continue;
    idsSel.add(gid(pub.n));
    selection.push(pub);
  }
  log(`Sélection Claude : ${selection.length} jeux publiés sur ${choixClaude.length} choisis.`);
  // Descriptions (anglais, RAWG, traduites ensuite si possible) des Découvertes gardées : lues une fois, puis gardées dans le cache
  cache.descriptions ??= {};
  if (CLE) {
    const avance = repecher(retires, (j) => !miens.has(gid(j.n)) && !slugsMiens.has(j.rawg?.slug));
    const manquent = [...selection.filter((j) => j.src === 'rawg'), ...avance, ...jeux].filter((j) => j.rawg?.slug && !(j.rawg.slug in cache.descriptions)).slice(0, DESC_MAX);
    let lues = 0;
    for (const j of manquent) {
      try {
        const r = await appel(`/games/${j.rawg.slug}`, {});
        cache.descriptions[j.rawg.slug] = resume(r?.description_raw);
        lues++;
      } catch (e) {
        log(`Descriptions arrêtées (${masquer(e.message)}) : la suite à la prochaine publication.`);
        break;
      }
    }
    log(`Descriptions : ${lues} lues sur RAWG, ${jeux.filter((j) => cache.descriptions[j.rawg?.slug]).length} en tout.`);
  }
  // Extensions et éditions d'un jeu connu (ta liste ou un autre jeu du catalogue), puis ce que dit la description
  const basesListe = new Set(donnees.jeux.map((j) => cleVariante(j.n)));
  // tous les jeux connus : ta liste, le catalogue et l'index (« Little Nightmares » n'est que dans l'index)
  const nomsCatalogue = new Set([...jeux.map((j) => cleVariante(j.n)), ...(cache.index ?? []).map((e) => cleVariante(e.n))]);
  const retirer = (j, raison) => { enleves[raison] = (enleves[raison] ?? 0) + 1; retires.push({ j, raison }); return false; };
  const gardes = jeux.filter((j) => {
    const k = cleVariante(j.n);
    if (basesListe.has(k)) return retirer(j, 'même jeu en plusieurs versions');
    const autres = new Set([...basesListe, ...[...nomsCatalogue].filter((x) => x !== k)]);
    if (estVarianteDe(j.n, autres)) return retirer(j, 'extension (DLC)');
    const r = raisonDesc(cache.descriptions[j.rawg?.slug], j.rawg);
    return r ? retirer(j, r) : true;
  });
  jeux.length = 0;
  // un jeu de la sélection n'est publié qu'une fois (« Assassin's Creed III: Remastered » = « Assassin’s Creed III »)
  const clesSel = new Set(selection.map((j) => cleSelection(j.n)));
  jeux.push(...gardes.filter((j) => !idsSel.has(gid(j.n)) && !clesSel.has(cleSelection(j.n))));
  // Repêchés (20/12 soir) : les mieux notés de chaque catégorie enlevée, pour vérifier que tu ne rates rien ;
  // l'appli en montre 50 que tu n'as pas encore triés. Pas les extensions, doublons, démos, VR ni jeux mobiles.
  // pas les extensions d'un jeu connu (« Elden Ring: Shadow of the Erdtree », « Bloodborne: The Old Hunters ») ni celles que dit la description
  const connusRep = new Set([...basesListe, ...nomsCatalogue]);
  const extension = (j) => { const k = cleVariante(j.n); return estVarianteDe(j.n, new Set([...connusRep].filter((x) => x !== k))) || raisonDesc(cache.descriptions[j.rawg?.slug], { metacritic: 100 }) === 'extension (DLC)'; };
  const repeche = repecher(retires, (j) => !clesSel.has(cleSelection(j.n)) && !miens.has(gid(j.n)) && !slugsMiens.has(j.rawg?.slug) && !extension(j));
  log(`Repêchés : ${repeche.length} jeux proposés (les mieux notés de ${new Set(repeche.map((j) => j.rep)).size} catégories enlevées).`);
  const fr = lire(F_FR, {});
  for (const j of [...jeux, ...selection.filter((x) => x.src === 'rawg'), ...repeche]) appliquerDesc(j.rawg, cache.descriptions[j.rawg?.slug], fr);
  log(`Descriptions en français : ${jeux.filter((j) => j.rawg?.descFr).length} sur ${jeux.length}.`);
  log(`Tri : ${Object.values(enleves).reduce((a, b) => a + b, 0)} découvertes enlevées`, JSON.stringify(enleves));
  writeFileSync(F_CACHE, JSON.stringify(cache) + '\n');
  writeFileSync(F_SORTIE, JSON.stringify({ genere: cache.le ?? null, message, regle: 'Metacritic ≥ 50, ou note des joueurs RAWG ≥ 2,5/5 avec au moins 20 votes, puis tri du 18/12/2026', enleves, jeux, selection, repeche, aVenir: cache.aVenir ?? [] }) + '\n');
  log(`Catalogue publié : ${jeux.length} jeux (hors tes ${donnees.jeux.length}).`);
  // Index de recherche : tous les autres jeux PS4/PS5 vus sur RAWG (ni dans ta liste, ni dans le catalogue publié)
  const pris = new Set([...miens, ...jeux.map((j) => gid(j.n)), ...idsSel]);
  const vusIndex = new Set();
  const index = [...(cache.index ?? []), ...(cache.jeux ?? []).map(entreeIndex)].filter((e) => {
    const id = gid(e.n ?? '');
    if (!id || pris.has(id) || slugsMiens.has(e.s) || vusIndex.has(id) || clesSel.has(cleSelection(e.n ?? ''))) return false;
    vusIndex.add(id);
    return true;
  });
  // Extensions et éditions d'un autre jeu connu : jamais dans le swipe (restent cherchables)
  const tousNoms = [...basesListe, ...jeux.map((j) => cleVariante(j.n)), ...index.map((e) => cleVariante(e.n))];
  const connus = new Set(tousNoms);
  const cleCatalogue = new Set(jeux.map((j) => cleVariante(j.n)));
  const meilleure = new Map(); // même jeu plusieurs fois dans l'index : on garde la mieux notée
  for (const e of index) { const k = cleVariante(e.n); if (!meilleure.has(k) || (e.q ?? 0) > (meilleure.get(k).q ?? 0)) meilleure.set(k, e); }
  for (const e of index) {
    if (e.x === 2) continue;
    const k = cleVariante(e.n);
    // même nom qu'un autre jeu (ta liste, une Découverte, un autre jeu de l'index) ou jeu connu + sous-titre
    const doublon = basesListe.has(k) || cleCatalogue.has(k) || meilleure.get(k) !== e;
    if (doublon || prefixeConnu(k, connus)) { e.x = 2; delete e.w; }
  }
  writeFileSync(F_INDEX, JSON.stringify({ genere: cache.le ?? null, prefixeImage: PREFIXE_IMAGE, jeux: index }) + '\n');
  log(`Index de recherche : ${index.length} autres jeux PS4/PS5.`);
  const reserve = index.filter((e) => !e.x && (e.q ?? 0) >= NOTE_MIN_DECOUVERTE && (e.y ?? 0) >= 2010);
  log(`Réserve « selon tes goûts » : ${reserve.length} jeux sans refus ferme, note ≥ ${NOTE_MIN_DECOUVERTE}, depuis 2010.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal().catch((e) => { console.log('Catalogue arrêté :', masquer(e?.message || e)); });
}
