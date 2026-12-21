/**
 * Tri des jeux (décisions de Joakim des 18 et 19/12/2026) : ce qui ne doit plus apparaître dans l'appli.
 * Une seule liste de règles, utilisée par l'appli (tes jeux) et par la publication (Découvertes).
 * Chaque jeu enlevé a sa raison, visible dans Moi → Diagnostic, avec un bouton « Remettre ».
 * Tes jeux à toi (possédés, en cours, finis…) et tes « Je veux » ne sont jamais enlevés : c'est l'appli qui s'en charge.
 *
 * jeu  : { n, y, g }  (nom, année, genre de l'appli)
 * info : { metacritic, note, votes, genres[], tags[], mobile, parents }  (RAWG, peut manquer)
 * opts : { decouverte }  true pour les jeux du catalogue (règles en plus)
 *
 * Les étiquettes RAWG sont remplies par les joueurs et souvent fausses (God of War « souls-like »,
 * Batman « horreur », Tekken « animé »…) : on s'appuie d'abord sur les noms et les genres,
 * et une étiquette ne sert que là où elle est fiable (2D, pixel art, vue de dessus, tour par tour).
 */

// 2 : ajout des étiquettes 2D ; 3 : roguelike et « walking simulator » (les Découvertes sont relues une fois sur RAWG)
// 4 : isométrique, zombies, vikings, vampires, fantasy, dragons (20/12/2026)
// 5 : tous les jeux PS4/PS5 de RAWG, réserve « selon tes goûts » (20/12/2026)
export const VERSION_TRI = 6; // 6 (21/12) : x = 2 pour les jeux à ne jamais proposer (extensions, doublons, VR…)

/** Toujours gardés (demandés par Joakim) : le meilleur Yakuza, le dernier F1, et les « meilleurs » cités le 19/12 */
// 20/12 : Baldur's Gate III et The Witcher 3 retirés (tu les as mis en Non, et plus de RPG fantasy)
export const GARDES = ['Yakuza 0', 'F1 25', 'Elden Ring'];
const GARDES_RE = [/^elden ring$/i];

/** « Les meilleurs » : note presse Metacritic ≥ 88, ou, si RAWG n'a pas de note presse,
 *  note des joueurs ≥ 4,4/5 (= 88/100) avec au moins 100 avis */
export const HORREUR_MIN = 88;
export const HORREUR_JOUEURS_MIN = 4.4;
/** Jeux d'avant cette année : « jeux d'anciens temps », seuls les meilleurs restent (GTA Vice City compris, décision du 19/12 après-midi) */
export const ANNEE_MIN = 2013;
/** Plus de minimum d'avis (la règle « quasi inconnu » enlevait 432 Découvertes sans demande) */
export const AVIS_MIN = 0;
/** Découvertes : note minimum (la plus basse de presse et joueurs), décision du 20/12/2026 */
export const NOTE_MIN_DECOUVERTE = 60; // 20/12 soir : « 60 sur 100 min » (avant : 75)

/* ---------- 1. Enlevés quel que soit le jeu ---------- */
const SERIES = [
  [/final fantasy/i, 'Final Fantasy'],
  [/devil may cry|\bdmc\b/i, 'Devil May Cry'],
  [/\bdoom\b/i, 'Doom'],
  [/\bfifa\b|ea sports fc|\bea fc\b/i, 'FIFA / EA FC'],
  [/\bpes\b|pro evolution soccer|efootball|winning eleven/i, 'PES'],
  [/mega ?man|rockman/i, 'Mega Man'],
  [/blazblue/i, 'BlazBlue'],
  [/jetpack joyride/i, 'jeu mobile'],
  [/yakuza|like a dragon|ryu ga gotoku|\bjudgment\b/i, 'Yakuza (seul Yakuza 0 reste)'],
  [/^f1\b|^f1[\s®™]|formula ?1|formula one/i, 'F1 (seul F1 25 reste)'],
  [/demon'?s souls|dark souls|elden ring/i, 'Souls'],
  [/sekiro|bloodborne|\blies of p\b|\bnioh\b|lords of the fallen|mortal shell|salt and (sanctuary|sacrifice)|wo long|code vein|the surge|thymesia|black myth|wuchang|\bremnant\b|steelrising/i, 'genre Elden Ring'],
  [/metal gear/i, 'Metal Gear'],
  [/walking dead/i, 'The Walking Dead'],
  // Rythme, karaoké, danse
  [/let'?s sing|amplitude|singstar|we sing|just dance|dance central|rock band|guitar hero|beat saber|taiko|fuser|dj hero|rocksmith|sing party|karaoke|everybody dance|zumba|hatsune|thumper|avicii|metronomicon|synth riders|pistol whip|necrodancer|chime sharp|audica|parappa|no straight roads|soundfall|aaero|stray gods/i, 'karaoké / danse / rythme'],
  // Jeux de soirée et de société (genre Let's Sing : « c'est mort »)
  [/jackbox|trivial pursuit|quiplash|drawful|use your words|that's you|\buno\b|monopoly|risk urban|ticket to ride|chess ultra|poker|hold'em|casino|papa's quiz|clicker heroes|adventure capitalist|hungry shark/i, 'jeu de soirée / société'],
  // Démos et bandes-annonces jouables
  [/\bdemo\b|teaser|playstation vr worlds/i, 'démo'],
  // Cités en exemple par Joakim
  [/evil within/i, 'The Evil Within'],
  [/five nights at freddy|freddy fazbear|ultimate custom night/i, 'Five Nights at Freddy\'s'],
  [/resident evil (code|\(2002\)|revelations|7 (not a hero|end of zoe))|end of zoe|castlevania requiem|ghosts 'n goblins|wonder boy|bubble bobble|arcade game series|space invaders|gunbarich|double dragon|bomberman|dragon'?s dogma: dark arisen/i, 'vieux jeu Capcom / arcade ressorti'],
];

/* ---------- Animés et jeux japonais : seuls les meilleurs (le meilleur One Piece est choisi à part) ---------- */
const ANIME = /naruto|yu-?gi-?oh|boruto|dragon ball|attack on titan|shingeki|\bsnk\b|king of fighters|samurai shodown|metal slug|fatal fury|garou|neo ?geo|demon slayer|kimetsu|jujutsu|my hero|bleach|sword art online|jojo|saint seiya|fairy tail|black clover|one punch|hunter ?x ?hunter|kill la kill|jump force|gundam|persona|tales of|\bys\b|\bys [ivx\d]|atelier|neptunia|danganronpa|trails (of|in|through|beyond)|legend of heroes|kiseki|star ocean|dragon quest|disgaea|alliance alive|ni no kuni|shin megami|soul hackers|octopath|triangle strategy|bravely|kingdom hearts|digimon|\.hack|god eater|toukiden|utawarerumono|sakura wars|rune factory|story of seasons|harvest moon|granblue|genshin|honkai|wuthering waves|zenless|tower of fantasy|scarlet nexus|tokyo xanadu|valkyria|labyrinth of|nights of azure|omega quintet|akiba|senran kagura|dead or alive|guilty gear|under night|melty blood|arcana heart|nier|monster hunter stories|azur lane|blue reflection|mary skelter|death end re|fate\/|ar nosurge|exist archive|arc of alchemist|caligula|lost dimension|the caligula|mana\b|trials of mana|secret of mana|visions of mana|eiyuden|chained echoes|cris tales|edge of eternity|sea of stars|i am setsuna|lost sphear|oninaki|world of final|ff[ivx]+\b|chocobo|xenoblade|fire emblem|grandia|wild arms|suikoden|romancing saga|saga frontier|unicorn overlord|13 sentinels|odin sphere|dragon's crown|muramasa|code geass|tokyo ghoul|evangelion|hatsune|miku|idolm@ster|idolmaster|love live|steins;?gate|robotics;notes|chaos;child|zero escape|ace attorney|professor layton|yo-?kai|inazuma|captain tsubasa|haikyu|kuroko|one piece|clannad|\b428\b|date a live|spirit hunter|somnium|gnosia|world ends with you|catherine|fantasian|sakuna|gunvolt|puyo|momodora|ender lili|saga scarlet|aokana|lodoss|grand kingdom|samurai warriors|warriors orochi|dynasty warriors|warriors all-stars|arslan|berserk|fist of the north star|yumeutsutsu|zanki zero|re:zero|shining resonance|demon gaze|dragon star varnir|brigandine|nobunaga|conception|crystar|onechanbara|psycho-pass|hatoful|nekopara|root letter|silver case|death come true|fatal frame|hundred knight|damascus gear|mitsurugi|touhou|cladun|disaster report|zone of the enders|no more heroes|travis strikes|let it die|gungrave|katana kami|shenmue|okami|ninja gaiden|bayonetta|liar princess|birthdays the beginning|doki doki|rwby|metaphor|umihara|panzer dragoon|ninja senki|raiden|r-type|fighting ex|mighty no|gravity rush|pier solar|cosmic star heroine/i;

/* ---------- Extensions vendues à part (RAWG ne les marque pas toujours comme DLC) ---------- */
/** Horreur repérée au nom (décision du 19/12 au soir : « horreur, vampires, etc. ») */
/** Vampires, loups-garous : tous enlevés (20/12) */
const VAMPIRES_NOM = /vampire|vampyr|dracula|werewolf|bloodhunt/i;
const VIKINGS_NOM = /viking|valhalla|midgard|\bnorse|ragnar|valheim|jotun|northgard/i;
const DRAGONS_NOM = /(?<!like a )dragon(?! ball)/i;
const HORREUR_NOM = /\bzombi|resident evil|silent hill|dead space|outlast|amnesia|layers of fear|until dawn|the quarry|dark pictures|man of medan|little hope|house of ashes|the devil in me|evil within|five nights at freddy|poppy playtime|dead by daylight|friday the 13th|texas chain saw|the callisto|alien: isolation|blair witch|the medium\b|visage\b|scorn\b|the mortuary/i;
const DLC = /blood and wine|hearts of stone|left behind|taken king|iceborne|reaper of souls|afterbirth|burial at sea|the following\b|mooncrash|freedom cry|far harbor|nuka-world|automatron|wasteland workshop|shadowkeep|forsaken|beyond light|warmind|curse of osiris|rise of iron|house of wolves|the dark below|trespasser|phantom liberty|the consequence|the executioner|the assignment|not a hero|end of zoe|in the name of the tsar|they shall not pass|second assault|naval strike|lost on mars|legacy of the first blade|peril on gorgon|heist of the handsome|elsweyr|greymoor|summerset|baba yaga|cold darkness|bad blood|the foundation|the heist|turf wars|silver lining|city that never sleeps|delicious last course/i;

/* ---------- Jeux pour enfants (genre Skylanders, Darksiders) : seuls les meilleurs (ex. Ratchet & Clank) ---------- */
const ENFANTS = /skylanders|darksiders|disney|paw patrol|pj masks|spongebob|bob l'eponge|nickelodeon|minions|toy story|kung fu panda|peppa|bluey|my little pony|hot wheels|\blego\b|sackboy|ratchet|knack|crash bandicoot|crash team|spyro|sonic|rayman|yooka|kao the kangaroo|smurfs|schtroumpfs|astérix|asterix|gigantosaurus|ben 10|teenage mutant|tmnt|looney|scooby|trolls|shrek|madagascar|how to train your dragon|jumanji|ninjago|playmobil|barbie|monster high|transformers|minecraft|plants vs\.? zombies|peanuts|ice age|dreamworks|adventure time|steven universe|rabbids|toejam|lucky's tale|skylar & plux|ape escape|jak and daxter|\bsly\b|tearaway|costume quest|power rangers|g\.i\. joe|the last tinker|knights and bikes|portal knights/i;

/* ---------- 2. Thrillers à choix (films interactifs) : seuls les meilleurs ---------- */
const THRILLERS = /telltale|game of thrones|wolf among us|tales from the borderlands|heavy rain|beyond: two souls|beyond two souls|detroit: become human|until dawn|the quarry|dark pictures|man of medan|little hope|house of ashes|devil in me|directive 8020|life is strange|tell me why|twin mirror|as dusk falls|erica\b|hidden agenda|casting of frank stone|late shift|the complex|immortality|road 96|the council|murdered: soul suspect|fahrenheit|indigo prophecy|five dates/i;

/* ---------- 3. Robots et monstres : seuls les meilleurs ---------- */
const ROBOTS_MONSTRES = /armored core|daemon x machina|titanfall|override|pacific rim|mechwarrior|war robots|\bmechs?\b|\bmecha\b|robot|monster hunter|wild hearts|dauntless|kaiju|earth defense force|zoids|megaton musashi|horizon (zero|forbidden|call of the mountain)|monster sanctuary|godzilla|ultraman|colossus|the riftbreaker|brigador|hawken|lost planet|vanquish|exoprimal|monster jam|monster truck/i;

/* ---------- 4. Remasters (« remaster Capcom ») : seuls les meilleurs ---------- */
const REMASTERS = /remaster|\bhd\b|collection|anniversary|arcade stadium|n\.? ?sane|reignited|classics|\bredux\b|trilogy/i;

/* ---------- Étiquettes RAWG fiables ---------- */
const TAGS_HORREUR = ['horror', 'survival-horror', 'psychological-horror'];
const TAGS_RETRO = ['retro', 'pixel-graphics', '8-bit', '16-bit'];
const TAGS_2D = ['2d', '2d-platformer', 'side-scroller', 'sidescroller', '2d-fighter'];
const TAGS_TOUR = ['turn-based', 'turn-based-combat', 'turn-based-tactics'];
const TAGS_ROGUE = ['roguelike', 'roguelite', 'rogue-lite', 'roguelike-deckbuilder'];
const TAGS_BALADE = ['walking-simulator'];
const TAGS_ANIME = ['anime', 'jrpg', 'visual-novel', 'souls-like', 'soulslike'];
const TAGS_VR = ['vr', 'virtual-reality', 'vr-only', 'vr-support-only'];
const TAGS_ISO = ['isometric'];
const TAGS_ZOMBIES = ['zombies', 'zombie'];
const TAGS_VIKINGS = ['vikings', 'viking', 'norse-mythology'];
const TAGS_VAMPIRES = ['vampire', 'vampires', 'werewolves', 'werewolf'];
// « medieval » seul n'est pas de la fantasy (Kingdom Come) : pas compté
const TAGS_FANTASY = ['fantasy', 'dark-fantasy', 'high-fantasy', 'dragons', 'dragon', 'sword-and-sorcery'];
const GENRES_MOBILE = ['Casual', 'Educational', 'Card', 'Board Games'];

/** Les tags RAWG utiles au tri (on ne garde que ceux-là dans les fichiers publiés) */
export const TAGS_UTILES = [...new Set(['top-down', ...TAGS_ANIME, ...TAGS_HORREUR, ...TAGS_RETRO, ...TAGS_2D, ...TAGS_TOUR, ...TAGS_VR, ...TAGS_ROGUE, ...TAGS_BALADE, ...TAGS_ISO, ...TAGS_ZOMBIES, ...TAGS_VIKINGS, ...TAGS_VAMPIRES, ...TAGS_FANTASY])];

const sansAccents = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const GARDES_N = new Set(GARDES.map(norm));

/** Note sur 100 pour comparer : la plus basse de presse et joueurs (joueurs comptés à partir de 50 avis). */
export function noteTri(info) {
  const presse = info?.metacritic ?? null;
  const joueurs = info?.note && (info?.votes ?? 0) >= 50 ? info.note * 20 : null;
  if (presse == null && joueurs == null) return 0;
  return Math.min(presse ?? Infinity, joueurs ?? Infinity);
}

/** Un des meilleurs : presse ≥ 88, sinon joueurs ≥ 4,4/5 avec 100 avis. */
export function estMeilleur(info) {
  const mc = info?.metacritic ?? null;
  return mc != null ? mc >= HORREUR_MIN : (info?.note ?? 0) >= HORREUR_JOUEURS_MIN && (info?.votes ?? 0) >= 100;
}

/** Raison pour laquelle le jeu est enlevé, ou null s'il reste. */
export function raisonTri(jeu, info, opts = {}) {
  const nom = sansAccents(jeu?.n);
  if (GARDES_N.has(norm(nom)) || (GARDES_RE.some((re) => re.test(nom)) && !DLC.test(nom))) return null;
  if (groupeDe(jeu, info)?.cle === 'onepiece') return null; // le meilleur One Piece est choisi plus loin
  for (const [re, raison] of SERIES) if (re.test(nom)) return raison;
  const tags = new Set(info?.tags ?? []);
  const genres = new Set(info?.genres ?? []);
  const meilleur = estMeilleur(info);
  const sauf = `sauf les meilleurs`;
  // Découvertes : horreur + survival/psychological horror (les jeux de tir aussi depuis le 19/12 au soir) ; tes jeux : ton genre « horreur »
  const horreur = opts.decouverte
    ? tags.has('horror') && (tags.has('survival-horror') || tags.has('psychological-horror')) && !/^metro\b/i.test(nom) // Metro : ta série (Metro Exodus dans tes Je veux)
    : jeu?.g === 'horreur';
  // Décisions du 19/12 au soir, d'après tes « Non » du swipe (tu as écarté même les meilleurs de ces genres)
  if (VAMPIRES_NOM.test(nom) || TAGS_VAMPIRES.some((t) => tags.has(t))) return 'vampires / loups-garous';
  // Horreur, zombies, vikings : seuls les meilleurs restent (20/12 : « à part le meilleur »)
  if ((horreur || HORREUR_NOM.test(nom)) && !meilleur) return `horreur (${sauf})`;
  const zombies = (/z/.test(jeu?.k ?? '') || TAGS_ZOMBIES.some((t) => tags.has(t))) && !/call of duty/i.test(nom); // CoD : mode zombies seulement
  if (zombies && !meilleur) return `zombies (${sauf})`;
  if ((VIKINGS_NOM.test(nom) || TAGS_VIKINGS.some((t) => tags.has(t))) && !meilleur) return `vikings (${sauf})`;
  if (jeu?.y && jeu.y < 2010) return 'jeu d\'avant 2010 (graphismes datés)';
  if (DRAGONS_NOM.test(nom)) return 'dragons';
  if (genres.has('RPG') && (/f/.test(jeu?.k ?? '') || TAGS_FANTASY.some((t) => tags.has(t)))) return 'RPG fantasy';
  // Réalité virtuelle : jeux VR (le nom, ou l'étiquette sur un jeu qui n'est ni une course ni un très bon jeu avec mode VR)
  if (/\bvr\b/i.test(nom) || (TAGS_VR.some((t) => tags.has(t)) && !genres.has('Racing') && noteTri(info) < 80)) return 'réalité virtuelle';
  if (TAGS_ISO.some((t) => tags.has(t))) return 'vue isométrique';
  if (ANIME.test(nom)) return 'animé / jeu japonais';
  if (DLC.test(nom)) return 'extension (DLC)';
  if (ENFANTS.test(nom) && !meilleur) return `jeu pour enfants, genre Skylanders (${sauf})`;
  if (THRILLERS.test(nom) && !meilleur) return `thriller à choix (${sauf})`;
  if (ROBOTS_MONSTRES.test(nom) && !meilleur) return `robots / monstres (${sauf})`;
  if (REMASTERS.test(nom) && !meilleur) return `remaster d'un vieux jeu (${sauf})`;
  if (genres.has('Fighting')) return 'jeu de combat';
  // « Arcade » sur RAWG est mis partout (Little Nightmares III…) : seulement les vrais petits jeux d'arcade
  if (genres.has('Arcade') && !['Racing', 'Adventure', 'RPG', 'Sports', 'Strategy', 'Simulation'].some((g) => genres.has(g))) return 'jeu d\'arcade';
  if (TAGS_RETRO.some((t) => tags.has(t))) return 'graphismes rétro';
  if (TAGS_ROGUE.some((t) => tags.has(t))) return 'roguelike (genre Hades, Dead Cells)';
  if (TAGS_BALADE.some((t) => tags.has(t))) return 'jeu de balade / narratif (genre Firewatch)';
  if (TAGS_2D.some((t) => tags.has(t))) return 'jeu en 2D'; // tous, même les meilleurs (19/12 au soir)
  if (tags.has('top-down')) return 'vue de dessus';
  const tour = TAGS_TOUR.some((t) => tags.has(t));
  if (tags.has('jrpg') && (tags.has('anime') || tour) && !meilleur) return `animé / jeu japonais (${sauf})`;
  if (genres.has('RPG') && tour) return 'RPG tour par tour';
  if (genres.has('Puzzle')) return 'puzzle';
  if (genres.has('Strategy') && !['Action', 'Shooter', 'Sports', 'Racing'].some((g) => genres.has(g))) return 'stratégie (genre XCOM, Civilization)';
  if (opts.decouverte && /F/.test(jeu?.k ?? '') && genres.has('Shooter')) return 'jeu de tir gratuit en ligne (genre Valorant, Warzone)';
  // Jeu mobile : sorti aussi sur téléphone ET petit jeu (casual, cartes…). Les gros jeux sortis sur iPhone restent.
  if (info?.mobile && GENRES_MOBILE.some((g) => genres.has(g))) return 'jeu mobile';
  if (jeu?.y && jeu.y < ANNEE_MIN && !meilleur) return `ancien jeu (avant ${ANNEE_MIN}, ${sauf})`;
  if (opts.decouverte && (info?.parents ?? 0) > 0) return 'extension (DLC)';
  if (opts.decouverte && noteTri(info) < NOTE_MIN_DECOUVERTE) return `note sous ${NOTE_MIN_DECOUVERTE}/100`;
  return null;
}

/* ---------- 5. Un seul par catégorie : le mieux noté ---------- */
const GROUPES = [
  // Licences : le meilleur de chacune
  ['batman', 'licence Batman', /batman|arkham|gotham knights/i],
  ['marvel', 'licence Marvel', /marvel|spider-?man|avengers|deadpool|guardians of the galaxy|wolverine|x-men|iron man|midnight suns/i],
  ['dc', 'licence DC', /\bdc\b|suicide squad|injustice|justice league|superman|aquaman|wonder woman|teen titans|the flash\b/i],
  ['harrypotter', 'licence Harry Potter', /harry potter|hogwarts|quidditch/i],
  ['starwars', 'licence Star Wars', /star wars/i],
  ['onepiece', 'One Piece', /one piece/i],
  ['lotr', 'licence Seigneur des anneaux', /middle-earth|lord of the rings|\blotr\b/i],
  ['indiana', 'licence Indiana Jones', /indiana jones/i],
  // Sports et courses : 1 par sport
  ['rallye', 'rallye', /\bwrc\b|rally|loeb/i],
  ['moto', 'moto', /motogp|^ride( \d)?\b|mxgp|supercross|tt isle of man|isle of man tt|trials (rising|fusion|of the blood)|moto racer|mx vs\.? atv|monster energy/i],
  ['nfl', 'foot américain (NFL)', /madden|\bnfl\b|college football/i],
  ['nba', 'basket', /nba ?2k|nba live|basketball/i],
  ['nhl', 'hockey', /\bnhl\b|hockey/i],
  ['mlb', 'baseball', /\bmlb\b|baseball/i],
  ['golf', 'golf', /\bpga\b|golf(?! club: wasteland)/i],
  ['tennis', 'tennis', /tennis|top ?spin|matchpoint/i],
  ['mma', 'MMA / UFC', /\bufc\b|\bmma\b/i],
  ['boxe', 'boxe', /boxing|undisputed|fight night|creed: rise|creed champions/i],
  ['catch', 'catch', /\bwwe\b|wrestling|\baew\b/i],
  ['skate', 'skate', /skate|tony hawk|skater xl|session:/i],
  ['glisse', 'glisse (ski, snow)', /\bsteep\b|riders republic|shredders|snowboard|\bski\b|\bsx\d/i],
  ['velo', 'vélo', /tour de france|pro cycling|cyclist|descenders|bmx/i],
  ['rugby', 'rugby', /rugby/i],
  ['cricket', 'cricket', /cricket/i],
  ['foot', 'football (hors FIFA / PES)', /football manager|soccer|\bufl\b|rematch/i],
  ['billard', 'billard', /\bpool\b|billiard|snooker/i],
  ['peche', 'pêche', /fishing|pêche/i],
  ['ferme', 'simulateur de ferme', /farming simulator|pure farming|farm(ing)? together/i],
  ['simu', 'simulateur de métier', /mechanic simulator|thief simulator|cooking simulator|pc building simulator|house flipper|bee simulator|goat simulator|surgeon simulator|powerwash|car mechanic/i],
  ['camion', 'camion / simulateur de conduite', /truck simulator|euro truck|american truck|snowrunner|mudrunner|expeditions: a mudrunner/i],
];

const LICENCES = new Set(['batman', 'marvel', 'dc', 'harrypotter', 'starwars', 'onepiece', 'lotr', 'indiana']);

/** Groupe « un seul par catégorie » du jeu, ou null. Les courses auto (genre Racing) forment un groupe à part. */
export function groupeDe(jeu, info) {
  const nom = sansAccents(jeu?.n);
  for (const [cle, libelle, re] of GROUPES) if (re.test(nom)) return { cle, libelle };
  // Course auto : genre Racing, sauf les jeux de tir avec des véhicules (Rage 2)
  if ((info?.genres ?? []).includes('Racing') && !(info?.genres ?? []).includes('Shooter') && !/^f1\b|^f1[\s®™]|formula/i.test(nom)) return { cle: 'auto', libelle: 'course auto' };
  return null;
}

const EDITIONS = /\b(remastered|remaster|(definitive|complete|enhanced|ultimate|special|deluxe|gold|classic|game of the year|goty|premier|landmark|valhalla|unstoppable|slayer|console|spacer'?s choice|crimewave|full clip|season pass|ultimate evil) edition|director'?s cut|eternal collection|20 year celebration|re-?elected|re-?reckoning)\b.*$/i;
/** Nom de base d'un jeu sans sa version : « The Witcher 3 Wild Hunt - Complete Edition » → « the witcher 3 wild hunt » */
export function cleEdition(nom) {
  return norm(sansAccents(nom)).replace(/\(\d{4}\)/g, '').replace(EDITIONS, '').replace(/[^a-z0-9]+/g, ' ').replace(/( the)? *$/, '').trim() || norm(nom);
}

/**
 * Garde le meilleur de chaque groupe :
 * - si tu as déjà un jeu du groupe (à toi, ou remis à la main), c'est lui qui compte, les autres partent ;
 * - sinon, si tu as mis « Je veux » sur un ou plusieurs, ce sont eux qui restent ;
 * - sinon le mieux noté parmi les sorties des 4 dernières années du groupe (pas un NBA 2K de 2014),
 *   à égalité le plus récent ; une version VR n'est prise que s'il n'y a rien d'autre.
 * liste : [{ jeu, info, protege, choisi, mien, refuse }] → Map(nom → raison) des jeux à enlever
 */
export function garderMeilleurs(liste) {
  const groupes = new Map();
  // Un jeu que tu as mis en Non ne prend jamais la place des autres (20/12 : Batman Arkham Knight en Non)
  liste = liste.filter((x) => !x.refuse);
  for (const x of liste) {
    const g = groupeDe(x.jeu, x.info);
    if (!g) continue;
    if (!groupes.has(g.cle)) groupes.set(g.cle, { libelle: g.libelle, jeux: [] });
    groupes.get(g.cle).jeux.push(x);
  }
  // Même jeu en plusieurs versions (Remastered, Definitive, Complete…) : une seule reste
  for (const x of liste) {
    if (groupeDe(x.jeu, x.info)) continue;
    const cle = 'edition:' + cleEdition(x.jeu.n);
    if (!groupes.has(cle)) groupes.set(cle, { libelle: 'même jeu en plusieurs versions', jeux: [] });
    groupes.get(cle).jeux.push(x);
  }
  const enleves = new Map();
  for (const [cle, { libelle, jeux }] of groupes) {
    if (jeux.length < 2) continue;
    const proteges = jeux.filter((x) => x.protege);
    const choisis = jeux.filter((x) => x.choisi);
    let gardes;
    if (proteges.length) gardes = proteges;
    else if (choisis.length) gardes = choisis; // tu as mis « Je veux » sur l'un d'eux : c'est ton choix qui reste
    else {
      // Doublon (versions, nom français / anglais) : celui de ta liste d'abord
      const doublon = cle.startsWith('edition:') || cle === 'indiana';
      const miens = doublon ? jeux.filter((x) => x.mien) : [];
      const tous = miens.length ? miens : jeux;
      const sansVR = tous.filter((x) => !/\bvr\b/i.test(x.jeu.n));
      const base = sansVR.length ? sansVR : tous;
      const licence = LICENCES.has(cle) || cle.startsWith('edition:');
      // Sport : sorties des 6 dernières années ; licence : depuis 2013 (pas un vieux portage)
      const depuis = licence ? ANNEE_MIN : Math.max(...base.map((x) => x.jeu.y || 0)) - 6;
      const fenetre = base.filter((x) => (x.jeu.y || 0) >= depuis);
      const pool = fenetre.length ? fenetre : base;
      const notes = pool.filter((x) => noteTri(x.info) > 0);
      // Sans aucune note : le plus récent
      const choix = notes.length
        ? notes.sort((a, b) => noteTri(b.info) - noteTri(a.info) || (b.jeu.y ?? 0) - (a.jeu.y ?? 0))
        : pool.sort((a, b) => (b.jeu.y ?? 0) - (a.jeu.y ?? 0));
      gardes = [choix[0]];
    }
    const noms = gardes.map((x) => x.jeu.n).join(', ');
    for (const x of jeux) if (!gardes.includes(x)) enleves.set(x.jeu.n, `${libelle} : seul le meilleur reste (${noms})`);
  }
  return enleves;
}

/* =========================================================
   Selon tes goûts (20/12/2026 : « selon mes goûts tout simplement, tu vois bien tous les jeux que j'ai »)
   Un jeu enlevé pour une raison « molle » (remaster, jeu pour enfants, un seul par catégorie…) revient
   dans le swipe s'il est de la même série, ou du même studio, que des jeux que tu as ou que tu veux.
   Tes refus fermes du 20/12 (horreur, zombies, vikings, vampires, VR, 2D, isométrique, vue de dessus,
   arcade, avant 2010, dragons, RPG fantasy, animé, note sous 60) et les séries que tu as écartées
   par leur nom ne reviennent jamais.
   ========================================================= */

const RAISONS_FERMES = /^(vampires|horreur|zombies|vikings|jeu d'avant 2010|dragons|RPG fantasy|réalité virtuelle|vue isométrique|vue de dessus|jeu en 2D|jeu d'arcade|animé|note sous|extension|démo|jeu mobile|même jeu en plusieurs versions|One Piece|licence Indiana Jones|graphismes rétro)/; // Indiana Jones : même jeu en français et en anglais
const RAISONS_SERIES = new Set(SERIES.map(([, r]) => r));

/** La raison peut-elle être levée par tes goûts ? (non pour tes refus fermes et les séries écartées par leur nom) */
export function raisonMolle(raison) {
  return !!raison && !RAISONS_FERMES.test(raison) && !RAISONS_SERIES.has(raison);
}

const MOTS_VIDES = new Set(['the', 'a', 'an', 'of', 'de', 'la', 'le', 'les', 'marvel', 'marvels', 'tom', 'clancy', 'clancys', 'sid', 'meiers', 'ea', 'sports', 'lego']);
const MOTS_COMMUNS = new Set(['dead', 'super', 'little', 'shadow', 'shadows', 'final', 'world', 'star', 'call', 'grand', 'red', 'god', 'need', 'dark', 'black', 'new', 'last', 'lost', 'space', 'ghost', 'mass', 'just', 'battle', 'death', 'age', 'night', 'city', 'war', 'wars', 'rise', 'legend', 'tales', 'dragon', 'monster', 'kingdom', 'outer', 'sea', 'blood', 'iron', 'fire', 'king', 'the', 'one', 'deep', 'sleeping', 'beyond', 'days', 'heavy', 'gran', 'metal', 'crash', 'project', 'journey', 'escape', 'legends', 'heroes', 'trials', 'stories', 'planet', 'island', 'house', 'zero', 'alien', 'hidden']);

/** Clé de série : « Marvel's Spider-Man 2 » → « spider man », « Far Cry 4 » → « far cry », « Metro Redux » → « metro » */
export function cleSerie(nom) {
  const mots = sansAccents(nom).toLowerCase().split(/:| - |[–—(]/)[0]
    .replace(/'s\b/g, 's').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
    .filter((m) => m && !MOTS_VIDES.has(m) && !/^(\d+|[ivx]+|part|remastered|redux|remake|edition)$/.test(m));
  if (!mots.length) return '';
  return mots[0].length >= 5 && !MOTS_COMMUNS.has(mots[0]) ? mots[0] : mots.slice(0, 2).join(' ');
}

const PORTAGES = /nixxes|aspyr|virtuos|bluepoint|panic button|iron galaxy|abstraction|saber interactive|sumo digital|feral|lab42|d3t|engine software|shiny shoe/i;
/** Studio principal (développeur RAWG, hors studios de portage) */
export function studioDe(info) {
  return ((info?.devs ?? []).find((d) => !PORTAGES.test(d)) ?? '').toLowerCase().replace(/\b(games|studios?|entertainment|inc\.?|ltd\.?|llc|sie|software)\b/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Raison de remettre le jeu selon tes goûts, ou null.
 * refs : [{ jeu, info, aime }] tes jeux triés (aime = à toi ou Je veux ; sinon Non).
 * - même série : au moins un jeu aimé de la série, et pas plus de Non que d'aimés ;
 * - même studio : au moins 2 jeux aimés du studio, et au moins deux fois plus d'aimés que de Non ;
 * une série que tu as écartée (plus de Non que d'aimés) bloque aussi le studio.
 */
export function selonGouts(jeu, info, refs) {
  const serie = cleSerie(jeu?.n);
  const studio = studioDe(info);
  const id = norm(jeu?.n);
  const s = { aimes: [], non: 0 };
  const st = { aimes: [], non: 0 };
  for (const r of refs) {
    if (norm(r.jeu.n) === id) continue;
    if (serie && cleSerie(r.jeu.n) === serie) r.aime ? s.aimes.push(r.jeu.n) : s.non++;
    if (studio && studioDe(r.info) === studio) r.aime ? st.aimes.push(r.jeu.n) : st.non++;
  }
  if (s.non > s.aimes.length) return null;
  if (s.aimes.length) return `même série que ${s.aimes.slice(0, 2).join(' et ')}`;
  if (st.aimes.length >= 2 && st.aimes.length >= 2 * st.non) return `même studio que ${st.aimes.slice(0, 2).join(' et ')}`;
  return null;
}

const ROMAINS = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8' };
/** Clé d'un jeu sans son édition, chiffres romains en chiffres : « Helldivers II » = « Helldivers 2 » */
export function cleVariante(nom) {
  const n = sansAccents(nom).toLowerCase().replace(/\b(ii|iii|iv|vi|vii|viii)\b/g, (m) => ROMAINS[m]).replace(/[’']/g, '');
  const avecSep = n.replace(EDITIONS, '').replace(/\(\d{4}\)/g, '').replace(/[^a-z0-9:\- ]+/g, ' ').replace(/\s+/g, ' ').replace(/[\s:-]+$/, '').replace(/ the$/, '').trim();
  return avecSep;
}

/**
 * Les n jeux qui collent le mieux à tes goûts (20/12 : « remets les 300 meilleurs selon mes goûts »).
 * cands : [{ jeu, info, q, molle }] jeux pas encore triés (q : note de tri sur 100 ; molle : enlevé avant pour une
 *   raison tirée de tes Non, genre puzzle ou stratégie : passe après, sauf série aimée) ; refs : comme selonGouts.
 * Score : ton taux de oui dans le genre de l'appli (40 %), dans ses genres RAWG (30 %), la note (20 %),
 * la date de sortie (10 %, tu dis plus souvent oui aux jeux récents) ; une série que tu aimes passe devant,
 * une série que tu as écartée est exclue.
 * Rend [{ jeu, raison, score }] du meilleur au moins bon ; raison = phrase courte pour la carte.
 */
export function classerGouts(cands, refs, n, libellesGenres = {}) {
  const parG = new Map();
  const parGenre = new Map();
  const parSerie = new Map();
  const compte = (m, k, aime) => { const c = m.get(k) ?? { oui: 0, tot: 0 }; c.tot++; if (aime) c.oui++; m.set(k, c); };
  for (const r of refs) {
    compte(parG, r.jeu.g, r.aime);
    for (const g of r.info?.genres ?? []) compte(parGenre, g, r.aime);
    const s = cleSerie(r.jeu.n);
    if (s) { const c = parSerie.get(s) ?? { oui: 0, non: 0, noms: [] }; if (r.aime) { c.oui++; if (c.noms.length < 2) c.noms.push(r.jeu.n); } else c.non++; parSerie.set(s, c); }
  }
  const taux = (c) => ((c?.oui ?? 0) + 1) / ((c?.tot ?? 0) + 2);
  // Extensions et autres éditions d'un jeu déjà trié : « Metro Exodus: Sam's Story », « Helldivers II »… exclues
  const bases = new Set(refs.map((r) => cleVariante(r.jeu.n)));
  const variante = (n) => estVarianteDe(n, bases);
  const vues = new Set();
  const res = [];
  for (const { jeu, info, q, molle } of [...cands].sort((a, b) => (b.q ?? 0) - (a.q ?? 0))) {
    const k = cleVariante(jeu.n);
    if (variante(jeu.n) || vues.has(k)) continue;
    vues.add(k);
    const serie = parSerie.get(cleSerie(jeu.n));
    if (serie && serie.non > serie.oui) continue;
    const tg = taux(parG.get(jeu.g));
    const genres = info?.genres ?? [];
    const tr = genres.length ? genres.reduce((a, g) => a + taux(parGenre.get(g)), 0) / genres.length : 0.3;
    const y = jeu.y ?? 0;
    const score = 0.4 * tg + 0.3 * tr + 0.2 * ((q ?? 0) / 100) + 0.1 * (y >= 2018 ? 1 : y >= 2014 ? 0.5 : 0) + (serie?.oui ? 0.5 : molle ? -0.2 : 0);
    const cg = parG.get(jeu.g);
    const raison = serie?.oui
      ? `même série que ${serie.noms.join(' et ')}`
      : `${libellesGenres[jeu.g] ?? jeu.g} : tu en as gardé ${cg?.oui ?? 0} sur ${cg?.tot ?? 0}`;
    res.push({ jeu, raison, score });
  }
  return res.sort((a, b) => b.score - a.score || String(a.jeu.n).localeCompare(String(b.jeu.n))).slice(0, n);
}

/* Description RAWG (anglais) : extensions et horreur que les étiquettes ne disent pas (20/12 soir :
   « Metro Exodus: Sam's Story is a story DLC », Reanimal « co-op horror »). */
const DESC_DLC = /\b(dlc|expansion pass|season pass|downloadable content|story expansion|expansion \d|first expansion|second expansion|an expansion|latest expansion|new expansion)\b/i;
const DESC_HORREUR = /\b(survival|psychological|co-?op|cosmic|folk) horror\b|\bhorror (game|adventure|experience)\b/i;
export function raisonDesc(desc, info) {
  if (!desc) return null;
  if (DESC_DLC.test(desc)) return 'extension (DLC)';
  if (DESC_HORREUR.test(desc) && !estMeilleur(info)) return 'horreur (sauf les meilleurs)';
  return null;
}

/** Extension ou autre édition d'un jeu connu : « Metro Exodus: Sam's Story », « Helldivers II » (nom = un jeu connu, ou jeu connu + « : » / « - » + sous-titre non numéroté) */
export function estVarianteDe(nom, bases) {
  const k = cleVariante(nom);
  if (bases.has(k)) return true;
  const i = k.search(/ ?: | - /);
  return i > 0 && bases.has(k.slice(0, i).trim()) && !/^[\s:-]*(\d|[ivx]+\b)/.test(k.slice(i));
}

/** Raisons du tri qui ne font jamais un jeu à repêcher : ce ne sont pas d'autres jeux, ou ils ne se jouent pas sans casque ou téléphone */
export const PAS_REPECHABLE = /plusieurs versions|extension|démo|réalité virtuelle|jeu mobile/i;

/** Jeu en réalité virtuelle (casque obligatoire) : jamais repêché, même très bien noté (Beat Saber) */
export function estVR(nom, info) {
  const tags = new Set(info?.tags ?? []);
  return /\bvr\b/i.test(nom ?? '') || TAGS_VR.some((t) => tags.has(t));
}
