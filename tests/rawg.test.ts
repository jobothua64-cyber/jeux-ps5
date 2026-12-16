import { describe, expect, it } from 'vitest';
// @ts-expect-error script Node sans types
import { choisir, gid, reduire, ressemblance } from '../scripts/enrichir-rawg.mjs';
import { gid as gidAppli } from '../src/logique';
import brut from '../data/jeux-ps5-donnees.json';

describe('script RAWG', () => {
  it('même gid que l’appli', () => {
    for (const j of (brut as { jeux: { n: string }[] }).jeux) expect(gid(j.n)).toBe(gidAppli(j.n));
  });
  it('ressemblance des noms', () => {
    expect(ressemblance('God of War Ragnarök', 'God of War: Ragnarok')).toBe(1);
    expect(ressemblance('Final Fantasy VII Rebirth', 'Final Fantasy 7 Rebirth')).toBe(1);
    expect(ressemblance('Fallout 4', 'Fallout Shelter')).toBeLessThan(0.8);
  });
  it('choisit le bon résultat, année à un an près', () => {
    const jeu = { n: 'Dead Space', y: 2023 };
    const c = choisir(jeu, [
      { name: 'Dead Space', released: '2008-10-13', slug: 'dead-space-2008' },
      { name: 'Dead Space', released: '2023-01-27', slug: 'dead-space-2' },
    ]);
    expect(c.r.slug).toBe('dead-space-2');
    expect(c.douteux).toBe(false);
    expect(choisir(jeu, [{ name: 'Tetris', released: '2023-01-01' }])).toBeNull();
    expect(choisir(jeu, [{ name: 'Dead Space', released: '2008-01-01', slug: 'x' }]).douteux).toBe(true);
  });
  it('réduit les images', () => {
    expect(reduire('https://media.rawg.io/media/games/a/b.jpg')).toBe('https://media.rawg.io/media/resize/640/-/games/a/b.jpg');
  });
});

describe('script RAWG, recherche améliorée', () => {
  it('un bon nom à une autre date bat un mauvais nom à la bonne date', () => {
    const c = choisir({ n: 'Doom (2016)', y: 2016 }, [
      { name: 'Doom Slayers Collection', released: '2016-08-01', slug: 'a' },
      { name: 'DOOM', released: '2016-05-13', slug: 'doom' },
    ]);
    expect(c.r.slug).toBe('doom');
    expect(c.douteux).toBe(false);
  });
  it('un jeu pas encore sorti sans date n’est pas douteux', () => {
    const c = choisir({ n: 'Marvel 1943', y: 2027 }, [{ name: 'Marvel 1943: Rise of Hydra', released: null, slug: 'm' }]);
    expect(c.douteux).toBe(false);
  });
  it('noms de secours', async () => {
    // @ts-expect-error script Node sans types
    const { variantes } = await import('../scripts/enrichir-rawg.mjs');
    expect(variantes('Horizon Zero Dawn Remastered')).toContain('Horizon Zero Dawn');
    expect(variantes('STALKER 2: Heart of Chornobyl')).toContain('STALKER 2');
    expect(variantes('Doom (2016)')).toContain('Doom');
  });
});
