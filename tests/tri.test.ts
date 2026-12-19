import { describe, expect, it } from 'vitest';
import { raisonTri } from '../scripts/tri.mjs';

const j = (n: string, y = 2020, g = 'aventure') => ({ n, y, g });

describe('tri du 18/12/2026', () => {
  it('séries enlevées, sauf Yakuza 0 et F1 25', () => {
    for (const n of ['Final Fantasy XVI', 'Devil May Cry 5', 'Doom Eternal', 'FIFA 22', 'EA Sports FC 26', 'eFootball PES 2021', 'Mega Man 11', 'BlazBlue: Central Fiction', 'Jetpack Joyride', "Demon's Souls (2020)", 'Elden Ring', 'Sekiro: Shadows Die Twice', 'Lies of P', 'Yakuza Kiwami', 'Like a Dragon: Infinite Wealth', 'F1 2020', 'F1 24']) {
      expect(raisonTri(j(n), {}), n).not.toBeNull();
    }
    expect(raisonTri(j('Yakuza 0', 2018), {})).toBeNull();
    expect(raisonTri(j('F1 25', 2025, 'course'), {})).toBeNull();
    expect(raisonTri(j('Doom'), {})).toBe('Doom');
  });
  it('horreur : seuls les meilleurs (presse ≥ 88, sinon joueurs ≥ 4,4 avec 100 avis)', () => {
    expect(raisonTri(j('Resident Evil 2', 2019, 'horreur'), { metacritic: 91 })).toBeNull();
    expect(raisonTri(j('Resident Evil 7', 2017, 'horreur'), { metacritic: 85 })).toMatch(/horreur/);
    expect(raisonTri(j('Resident Evil 4', 2023, 'horreur'), { metacritic: null, note: 4.57, votes: 659 })).toBeNull();
    expect(raisonTri(j('Dead Space', 2023, 'horreur'), { metacritic: null, note: 4.33, votes: 371 })).toMatch(/horreur/);
    // Découvertes : il faut horreur + survival/psychological horror, et pas un jeu de tir (étiquettes RAWG peu fiables)
    expect(raisonTri(j('Zombies', 2020, 'horreur'), { tags: ['horror', 'survival-horror'], metacritic: 70 }, { decouverte: true })).toMatch(/horreur/);
    expect(raisonTri(j('Batman', 2015, 'horreur'), { tags: ['horror'], metacritic: 81 }, { decouverte: true })).toBeNull();
    expect(raisonTri(j('Metro', 2019, 'horreur'), { tags: ['horror', 'survival-horror'], genres: ['Shooter'], metacritic: 81 }, { decouverte: true })).toBeNull();
    // Tes jeux : seul ton genre « horreur » compte, pas l'étiquette RAWG
    expect(raisonTri(j('Days Gone', 2019, 'postapo'), { tags: ['horror', 'survival-horror'], metacritic: 74 })).toBeNull();
  });
  it('animé, JRPG, tour par tour, vue de dessus, rétro, puzzle, mobile, ancien', () => {
    expect(raisonTri(j('A'), { tags: ['anime', 'jrpg'] })).toBe('style animé / JRPG');
    expect(raisonTri(j('Tekken 8'), { tags: ['anime'] })).toBeNull(); // « anime » seul : étiquette peu fiable
    expect(raisonTri(j('God of War', 2018), { tags: ['souls-like'], metacritic: 94 })).toBeNull(); // souls-like : noms seulement
    expect(raisonTri(j('Forza Horizon 5', 2021), { genres: ['Racing', 'Arcade'], mobile: true })).toBeNull();
    expect(raisonTri(j('B'), { tags: ['turn-based'], genres: ['RPG'] })).toBe('RPG tour par tour');
    expect(raisonTri(j('XCOM-like'), { tags: ['turn-based'], genres: ['Strategy'] })).toBeNull();
    expect(raisonTri(j('C'), { tags: ['top-down'] })).toBe('vue de dessus');
    expect(raisonTri(j('D'), { tags: ['pixel-graphics'], metacritic: 75 })).toMatch(/rétro/);
    expect(raisonTri(j('Celeste'), { tags: ['pixel-graphics'], metacritic: 92 })).toBeNull(); // rétro : les meilleurs restent
    expect(raisonTri(j('E'), { genres: ['Adventure', 'Puzzle'] })).toBe('puzzle');
    expect(raisonTri(j('Unpacking'), { genres: ['Casual'] })).toBeNull(); // casual sur console seulement : reste
    expect(raisonTri(j('G'), { genres: ['Casual'], mobile: true })).toBe('jeu mobile');
    expect(raisonTri(j('Gros jeu aussi sur iPhone'), { genres: ['Action'], mobile: true })).toBeNull();
    expect(raisonTri(j('Jeu VR'), { tags: ['vr'] })).toBeNull();
    expect(raisonTri(j('Machinarium', 2009), { genres: ['Family', 'Indie', 'Adventure'], metacritic: 85 })).toMatch(/ancien/);
    expect(raisonTri(j('Red Dead Redemption', 2010), { metacritic: 95 })).toBeNull(); // avant 2013 : les meilleurs restent
  });
  it('Découvertes : DLC enlevés ; un jeu peu noté reste (plus de minimum d’avis)', () => {
    expect(raisonTri(j('H'), { votes: 10 }, { decouverte: true })).toBeNull();
    expect(raisonTri(j('I'), { votes: 500, parents: 1 }, { decouverte: true })).toMatch(/DLC/);
    expect(raisonTri(j('Ghost of Yōtei', 2025, 'aventure'), { metacritic: 87, votes: 500, genres: ['Action'] }, { decouverte: true })).toBeNull();
  });
});
