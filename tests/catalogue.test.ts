import { describe, expect, it } from 'vitest';
// @ts-expect-error script Node sans types
import { convertir, drapeauxAuto, resume, garder, genreAuto, gid, modesAuto, niveauAuto, VOTES_MIN } from '../scripts/catalogue-rawg.mjs';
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
