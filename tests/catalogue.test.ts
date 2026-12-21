import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error script Node sans types
import { appliquerDesc, corrigerGenre, entreeIndex, prefixeConnu, utileIndex, convertir, drapeauxAuto, resume, garder, genreAuto, gid, modesAuto, niveauAuto, VOTES_MIN, cleSelection, trouverSelection, repecher } from '../scripts/catalogue-rawg.mjs';
import { gid as gidAppli } from '../src/logique';

const tags = (...l: string[]) => l.map((slug) => ({ slug }));
const ids = { ps4: 18, ps5: 187 };

describe('catalogue RAWG (jeux ≥ 5/10)', () => {
  it('même gid que l’appli', () => {
    for (const n of ['God of War Ragnarök', "Assassin's Creed Mirage", 'STALKER 2: Heart of Chornobyl']) expect(gid(n)).toBe(gidAppli(n));
  });
  it('règle : Metacritic ≥ 50, ou joueurs ≥ 2,5/5 avec assez de votes', () => {
    expect(garder({ metacritic: 50 })).toBe(true);
    expect(garder({ metacritic: 49, rating: 2, ratings_count: 500 })).toBe(false);
    expect(garder({ metacritic: null, rating: 2.5, ratings_count: VOTES_MIN })).toBe(true);
    expect(garder({ metacritic: null, rating: 4.8, ratings_count: VOTES_MIN - 1 })).toBe(false);
  });
  it('niveau déduit de la note', () => {
    // Presse ET joueurs : on prend la plus basse des deux
    expect(niveauAuto({ metacritic: 92, rating: 4.6, ratings_count: 500 })).toBe(3);
    expect(niveauAuto({ metacritic: 92, rating: 4.0, ratings_count: 500 })).toBe(2); // joueurs 80/100
    expect(niveauAuto({ metacritic: 74, rating: 4.5, ratings_count: 500 })).toBe(1);
    expect(niveauAuto({ metacritic: 60, rating: 4.5, ratings_count: 500 })).toBe(0);
    // Une seule note connue : au mieux « Bon » (ex. un JRPG noté 84 par la presse et 1 seul avis)
    expect(niveauAuto({ metacritic: 84, rating: 5, ratings_count: 1 })).toBe(1);
    expect(niveauAuto({ metacritic: null, rating: 4.3, ratings_count: 100 })).toBe(1);
    expect(niveauAuto({ metacritic: null, rating: 4.3, ratings_count: 3 })).toBe(-1);
  });
  it('genre, modes et drapeaux depuis les étiquettes RAWG', () => {
    expect(genreAuto({ genres: tags('action'), tags: tags('survival-horror') })).toBe('horreur');
    expect(genreAuto({ genres: tags('shooter'), tags: [] })).toBe('tir');
    expect(genreAuto({ genres: tags('role-playing-games-rpg'), tags: [] })).toBe('rpg');
    expect(genreAuto({ genres: [], tags: [] })).toBe('aventure');
    expect(modesAuto({ tags: tags('singleplayer', 'online-co-op', 'split-screen') })).toBe('slc');
    expect(modesAuto({ tags: [] })).toBe('s');
    expect(drapeauxAuto({ tags: tags('zombies', 'dark-fantasy') })).toBe('zf');
    expect(drapeauxAuto({ tags: [] })).toBeUndefined();
  });
  it('conversion au format de l’appli, marquée RAWG, sans texte inventé', () => {
    const j = convertir({
      name: 'Jeu Test', slug: 'jeu-test', released: '2024-03-01', metacritic: 81, rating: 4, ratings_count: 300, playtime: 12,
      background_image: 'https://media.rawg.io/a.jpg', short_screenshots: [{ image: 'https://media.rawg.io/a.jpg' }, { image: 'https://media.rawg.io/b.jpg' }],
      platforms: [{ platform: { id: 18 } }, { platform: { id: 187 } }], genres: [{ name: 'Action', slug: 'action' }], tags: tags('singleplayer'),
    }, ids);
    expect(j).toMatchObject({ n: 'Jeu Test', y: 2024, p: 'PS4/PS5', t: 2, d: '', src: 'rawg' });
    expect(j.rawg.captures).toEqual(['https://media.rawg.io/b.jpg']);
    expect(j.rawg.note).toBe(4);
    expect(j.rawg.duree).toBe(12);
  });
});

describe('description RAWG résumée', () => {
  it('garde l’anglais, 320 caractères au plus, phrases entières', () => {
    expect(resume('A great game. You fight monsters.\n\nEspañol\nUn gran juego.')).toBe('A great game. You fight monsters.');
    const long = 'This sentence is long. '.repeat(30);
    expect(resume(long).length).toBeLessThanOrEqual(320);
    expect(resume(long).endsWith('.')).toBe(true);
    expect(resume('x'.repeat(400)).length).toBeLessThanOrEqual(320);
    expect(resume(null)).toBe('');
  });
});

describe('descriptions en français', () => {
  it('traduction si elle existe, rien si elle est vide, sinon l’anglais', () => {
    const fr = { a: 'Un jeu.', b: '' };
    const ra: Record<string, unknown> = { slug: 'a' };
    appliquerDesc(ra, 'A game.', fr);
    expect(ra).toMatchObject({ desc: 'Un jeu.', descFr: true });
    const rb: Record<string, unknown> = { slug: 'b', desc: 'old' };
    appliquerDesc(rb, 'Pre-order bonus.', fr);
    expect(rb.desc).toBeUndefined();
    const rc: Record<string, unknown> = { slug: 'c' };
    appliquerDesc(rc, 'A game.', fr);
    expect(rc).toEqual({ slug: 'c', desc: 'A game.' });
  });

  it('fichier de traductions propre', () => {
    const fr = JSON.parse(readFileSync(new URL('../data/descriptions-fr.json', import.meta.url), 'utf8')) as Record<string, string>;
    expect(Object.keys(fr).length).toBeGreaterThan(800);
    for (const [slug, t] of Object.entries(fr)) {
      expect(typeof t, slug).toBe('string');
      expect(t, slug).not.toMatch(/###|https?:|<\/?[a-z]|\t/i);
      expect(t.length, slug).toBeLessThanOrEqual(400);
    }
  });
});

describe('index de recherche', () => {
  it('entrée compacte : préfixe d’image retiré, champs vides omis', () => {
    const e = entreeIndex({ n: 'A', y: 2020, p: 'PS5', g: 'tir', m: 's', t: 1, rawg: { slug: 'a', image: 'https://media.rawg.io/media/games/x.jpg', metacritic: null, note: 4.1, genres: ['Shooter'], duree: 0 } });
    expect(e).toEqual({ n: 'A', y: 2020, p: 'PS5', g: 'tir', m: 's', t: 1, s: 'a', i: 'games/x.jpg', r: 4.1, e: ['Shooter'] });
  });
});

describe('genres corrigés', () => {
  it('le genre RAWG passe devant les étiquettes « horror » / « survival »', () => {
    expect(corrigerGenre('horreur', ['Simulation', 'Sports'])).toBe('course'); // NBA 2K21
    expect(corrigerGenre('horreur', ['Shooter'])).toBe('tir'); // Call of Duty: WWII
    expect(corrigerGenre('postapo', ['Shooter', 'Action'])).toBe('tir'); // Black Ops 4
    expect(corrigerGenre('horreur', ['Action', 'Adventure'])).toBe('horreur');
    expect(corrigerGenre('sf', ['Shooter'])).toBe('sf');
  });
});

describe('index : tous les jeux PS4/PS5 connus (20/12)', () => {
  it('garde les jeux avec une note presse, 5 avis ou 50 joueurs ; pas les inconnus', () => {
    expect(utileIndex({ metacritic: 70 })).toBe(true);
    expect(utileIndex({ ratings_count: 5 })).toBe(true);
    expect(utileIndex({ added: 50 })).toBe(true);
    expect(utileIndex({ ratings_count: 1, added: 3 })).toBe(false);
  });
  it('refus ferme (x) et raison molle (w) notés dans l’index', () => {
    const base = { y: 2020, p: 'PS5', g: 'inde', m: 's', t: 1 };
    expect(entreeIndex({ ...base, n: 'Pixel', rawg: { slug: 'p', genres: ['Indie'], tags: ['2d'], metacritic: 85 } }).x).toBe(1);
    expect(entreeIndex({ ...base, n: 'Casse-tête', rawg: { slug: 'c', genres: ['Puzzle'], tags: [], metacritic: 85 } }).w).toBe(1);
    expect(entreeIndex({ ...base, n: 'Bon jeu', rawg: { slug: 'b', genres: ['Shooter'], tags: [], metacritic: 85 } })).toMatchObject({ q: 85 });
  });
});

describe('extensions repérées par le nom et la description (20/12 soir)', () => {
  it('prefixeConnu', () => {
    expect(prefixeConnu("metro exodus: sams story", new Set(['metro exodus']))).toBe(true);
    expect(prefixeConnu('metro exodus 2: suite', new Set(['metro exodus']))).toBe(false);
    expect(prefixeConnu('far cry: 4', new Set(['far cry']))).toBe(false);
  });
});

describe('Sélection Claude (20/12)', () => {
  it('compare les noms sans ponctuation ni « Marvel’s »', () => {
    expect(cleSelection("Marvel's Spider-Man 2")).toBe(cleSelection('Spider-Man 2'));
    expect(cleSelection('Red Faction Guerrilla Re-Mars-tered')).toBe(cleSelection('Red Faction: Guerrilla Re-Mars-tered'));
    expect(cleSelection('Metro Redux')).not.toBe(cleSelection('Metro Exodus'));
  });
  it('prend le jeu au même nom, le plus suivi, jamais un autre', () => {
    const r = [{ name: 'Days Gone 2', added: 900 }, { name: 'Days Gone', added: 500 }, { name: 'Days Gone', added: 50 }];
    expect(trouverSelection('Days Gone', r)).toEqual({ name: 'Days Gone', added: 500 });
    expect(trouverSelection('Titanfall 2', r)).toBeNull();
    expect(trouverSelection('Titanfall 2', undefined)).toBeNull();
  });
  it('aucun jeu de la liste de Claude déjà refusé dans ton fichier de départ (erreur du 21/12)', () => {
    const l = JSON.parse(readFileSync('data/selection-claude.json', 'utf8')).jeux as { n: string }[];
    const d = JSON.parse(readFileSync('data/jeux-ps5-donnees.json', 'utf8'));
    expect(l.filter((x) => d.mesChoix[gid(x.n)]?.statut).map((x) => x.n)).toEqual([]);
  });
  it('la liste de Claude a un pourquoi pour chaque jeu, sans doublon', () => {
    const l = JSON.parse(readFileSync('data/selection-claude.json', 'utf8')).jeux as { n: string; pourquoi: string }[];
    expect(l.length).toBeGreaterThan(30);
    expect(new Set(l.map((x) => cleSelection(x.n))).size).toBe(l.length);
    for (const x of l) expect(x.pourquoi.length).toBeGreaterThan(5);
  });
});

describe('Repêchés (20/12 soir)', () => {
  const jeu = (n: string, mc: number) => ({ n, y: 2016, rawg: { metacritic: mc, note: null, votes: 100 } });
  it('les mieux notés de chaque catégorie, pas les extensions ni la VR, au plus parCat par raison', () => {
    const r = repecher([
      { j: jeu('Alpha Peur', 90), raison: 'horreur (sauf les meilleurs)' }, { j: jeu('Brume Noire', 85), raison: 'horreur (sauf les meilleurs)' },
      { j: jeu('Cave Sombre', 80), raison: 'horreur (sauf les meilleurs)' }, { j: jeu('Fantasy A', 70), raison: 'RPG fantasy' },
      { j: jeu('DLC A', 95), raison: 'extension (DLC)' }, { j: jeu('VR A', 95), raison: 'réalité virtuelle' }, { j: { n: 'Sabre Rythme', y: 2019, rawg: { metacritic: 96, votes: 100, tags: ['vr'] } }, raison: 'karaoké / danse / rythme' },
    ], () => true, 2);
    expect(r.map((x: { n: string }) => x.n)).toEqual(['Alpha Peur', 'Brume Noire', 'Fantasy A']);
    expect(r[0].rep).toBe('horreur (sauf les meilleurs)');
  });
  it('un seul jeu par série', () => {
    const r = repecher([{ j: jeu('Persona 5', 90), raison: 'animé / jeu japonais' }, { j: jeu('Persona 4 Golden', 89), raison: 'animé / jeu japonais' }]);
    expect(r.map((x: { n: string }) => x.n)).toEqual(['Persona 5']);
  });
  it('respecte le filtre (tes jeux) et ne prend pas les jeux sans note', () => {
    const r = repecher([{ j: jeu('Mien', 90), raison: 'puzzle' }, { j: { n: 'Sans note', y: 2020, rawg: {} }, raison: 'puzzle' }], (j: { n: string }) => j.n !== 'Mien');
    expect(r).toEqual([]);
  });
});
