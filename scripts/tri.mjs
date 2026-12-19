/**
 * Tri des jeux (décision de Joakim du 18/12/2026) : ce qui ne doit plus apparaître dans l'appli.
 * Une seule liste de règles, utilisée par l'appli (tes jeux) et par la publication (Découvertes).
 * Chaque jeu enlevé a sa raison, visible dans Moi → Diagnostic.
 *
 * jeu  : { n, y, g }  (nom, année, genre de l'appli)
 * info : { metacritic, note, votes, genres[], tags[], mobile, parents }  (RAWG, peut manquer)
 * opts : { decouverte }  true pour les jeux du catalogue (règles en plus)
 */

export const VERSION_TRI = 1; // ne change que si de nouvelles données RAWG sont nécessaires

/** Les seuls gardés dans leur série : le meilleur Yakuza et le dernier F1 */
export const GARDES = ['Yakuza 0', 'F1 25'];

/** Horreur : seuls les « meilleurs meilleurs » restent : note presse Metacritic ≥ 88,
 *  ou, si RAWG n'a pas de note presse, note des joueurs ≥ 4,4/5 (= 88/100) avec au moins 100 avis */
export const HORREUR_MIN = 88;
export const HORREUR_JOUEURS_MIN = 4.4;
/** Jeux d'avant cette année : « jeux d'anciens temps », seuls les meilleurs restent (19/12) */
export const ANNEE_MIN = 2013;
/** (18/12, soir) Plus de minimum d'avis : la règle « quasi inconnu » enlevait 432 Découvertes sans que Joakim l'ait demandé */
export const AVIS_MIN = 0;

const SERIES = [
  [/final fantasy/i, 'Final Fantasy'],
  [/devil may cry|\bdmc\b/i, 'Devil May Cry'],
  [/\bdoom\b/i, 'Doom'],
  [/\bfifa\b|ea sports fc|\bea fc\b/i, 'FIFA / EA FC'],
  [/\bpes\b|pro evolution soccer|efootball|winning eleven/i, 'PES'],
  [/mega ?man|rockman/i, 'Mega Man'],
  [/blazblue/i, 'BlazBlue'],
  [/jetpack joyride/i, 'jeu mobile'],
  [/yakuza|like a dragon|ryu ga gotoku|judgment\b|lost judgment/i, 'Yakuza (seul Yakuza 0 reste)'],
  [/^f1\b|^f1[\s®™]|formula ?1|formula one/i, 'F1 (seul F1 25 reste)'],
  [/demon'?s souls|dark souls|elden ring/i, 'Souls'],
  [/sekiro|bloodborne|\blies of p\b|\bnioh\b|lords of the fallen|mortal shell|salt and (sanctuary|sacrifice)|wo long|code vein|the surge|thymesia|black myth|wuchang|\bremnant\b|steelrising/i, 'genre Elden Ring'],
];
/*
 * 19/12 : les étiquettes RAWG sont remplies par les joueurs et souvent fausses
 * (God of War « souls-like », Days Gone ou Batman « horreur », Tekken « animé », Forza « mobile »…).
 * On ne s'en sert plus que là où elles sont fiables, et toujours à plusieurs :
 * - genre Elden Ring : liste de noms seulement ;
 * - animé / JRPG : « jrpg » ET (« anime » ou tour par tour) ;
 * - horreur : ton genre « horreur » pour tes jeux ; pour les Découvertes, horreur + survival/psychological horror, hors jeux de tir.
 */

const TAGS = [
  [['top-down'], 'vue de dessus'],
];
const TAGS_ANIME = ['anime', 'jrpg', 'visual-novel', 'souls-like', 'soulslike'];
const TAGS_HORREUR = ['horror', 'survival-horror', 'psychological-horror'];
const TAGS_RETRO = ['retro', 'pixel-graphics', '8-bit', '16-bit'];
const TAGS_TOUR = ['turn-based', 'turn-based-combat', 'turn-based-tactics'];
// Gardés dans les fichiers publiés pour pouvoir remettre la règle VR si besoin
const TAGS_VR = ['vr', 'virtual-reality', 'vr-only', 'vr-support-only'];
const GENRES_MOBILE = ['Casual', 'Educational', 'Card', 'Board Games'];

/** Les tags RAWG utiles au tri (on ne garde que ceux-là dans les fichiers publiés) */
export const TAGS_UTILES = [...new Set([...TAGS.flatMap(([t]) => t), ...TAGS_ANIME, ...TAGS_HORREUR, ...TAGS_RETRO, ...TAGS_TOUR, ...TAGS_VR])];

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const GARDES_N = new Set(GARDES.map(norm));

/** Raison pour laquelle le jeu est enlevé, ou null s'il reste. */
export function raisonTri(jeu, info, opts = {}) {
  const nom = String(jeu?.n ?? '');
  if (GARDES_N.has(norm(nom))) return null;
  for (const [re, raison] of SERIES) if (re.test(nom)) return raison;
  const tags = new Set(info?.tags ?? []);
  const genres = new Set(info?.genres ?? []);
  const mc = info?.metacritic ?? null;
  // « Les meilleurs » : presse ≥ 88, sinon joueurs ≥ 4,4/5 avec 100 avis (même barre pour horreur, rétro, avant 2013)
  const meilleur = mc != null ? mc >= HORREUR_MIN : (info?.note ?? 0) >= HORREUR_JOUEURS_MIN && (info?.votes ?? 0) >= 100;
  const horreur = opts.decouverte
    ? tags.has('horror') && (tags.has('survival-horror') || tags.has('psychological-horror')) && !genres.has('Shooter')
    : jeu?.g === 'horreur';
  if (horreur && !meilleur) return `horreur (sous ${HORREUR_MIN}/100)`;
  if (TAGS_RETRO.some((t) => tags.has(t)) && !meilleur) return `graphismes rétro (sous ${HORREUR_MIN}/100)`;
  for (const [ts, raison] of TAGS) if (ts.some((t) => tags.has(t))) return raison;
  const tour = TAGS_TOUR.some((t) => tags.has(t));
  if (tags.has('jrpg') && (tags.has('anime') || tour)) return 'style animé / JRPG';
  if (genres.has('RPG') && tour) return 'RPG tour par tour';
  if (genres.has('Puzzle')) return 'puzzle';
  // Jeu mobile : sorti aussi sur téléphone ET petit jeu (casual, cartes…). Les gros jeux sortis sur iPhone restent.
  if (info?.mobile && GENRES_MOBILE.some((g) => genres.has(g))) return 'jeu mobile';
  if (jeu?.y && jeu.y < ANNEE_MIN && !meilleur) return `ancien jeu (avant ${ANNEE_MIN}, sous ${HORREUR_MIN}/100)`;
  if (opts.decouverte) {
    if ((info?.parents ?? 0) > 0) return 'extension (DLC)';
  }
  return null;
}
