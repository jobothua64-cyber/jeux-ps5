import { describe, expect, it } from 'vitest';
import { cleEdition, garderMeilleurs, groupeDe, raisonTri } from '../scripts/tri.mjs';

const j = (n: string, y = 2020, g = 'aventure') => ({ n, y, g });

describe('tri du 18/12/2026', () => {
  it('séries enlevées, sauf Yakuza 0 et F1 25', () => {
    for (const n of ['Final Fantasy XVI', 'Devil May Cry 5', 'Doom Eternal', 'FIFA 22', 'EA Sports FC 26', 'eFootball PES 2021', 'Mega Man 11', 'BlazBlue: Central Fiction', 'Jetpack Joyride', "Demon's Souls (2020)", 'Sekiro: Shadows Die Twice', 'Lies of P', 'Yakuza Kiwami', 'Like a Dragon: Infinite Wealth', 'F1 2020', 'F1 24']) {
      expect(raisonTri(j(n), {}), n).not.toBeNull();
    }
    expect(raisonTri(j('Yakuza 0', 2018), {})).toBeNull();
    expect(raisonTri(j('F1 25', 2025, 'course'), {})).toBeNull();
    expect(raisonTri(j('Doom'), {})).toBe('Doom');
    // Les meilleurs cités le 19/12 restent toujours
    expect(raisonTri(j('Elden Ring', 2022), { tags: ['souls-like'] })).toBeNull();
    expect(raisonTri(j("Baldur's Gate III", 2023), { genres: ['RPG'], tags: ['turn-based'] })).toBeNull();
    expect(raisonTri(j('The Witcher 3: Wild Hunt', 2015), {})).toBeNull();
    // Vieux jeux PS2 ressortis sur PS4 : enlevés ; la version refaite (Definitive Edition) reste
    // Vieux jeux (avant 2013) : seuls les meilleurs restent ; la version refaite remplace l'ancienne (doublon)
    expect(raisonTri(j('Grand Theft Auto: Vice City', 2002), { metacritic: 94 })).toBeNull();
    expect(raisonTri(j('Syphon Filter', 1999), { metacritic: 80 })).toMatch(/ancien/);
    expect([...garderMeilleurs([{ jeu: { n: 'Grand Theft Auto: San Andreas', y: 2004 }, info: { metacritic: 95 } }, { jeu: { n: 'Grand Theft Auto: San Andreas – The Definitive Edition', y: 2021 }, info: { metacritic: 60 } }]).keys()]).toEqual(['Grand Theft Auto: San Andreas']);
    expect(raisonTri(j('Grand Theft Auto: San Andreas – The Definitive Edition', 2021), { metacritic: 75 })).toBeNull();
  });
  it('horreur : toute enlevée (tu as dit Non même à Resident Evil 4 et Silent Hill 2)', () => {
    expect(raisonTri(j('Resident Evil 2', 2019, 'horreur'), { metacritic: 91 })).toBe('horreur');
    expect(raisonTri(j('Resident Evil 7', 2017, 'horreur'), { metacritic: 85 })).toMatch(/horreur/);
    expect(raisonTri(j('Dead Space', 2023, 'horreur'), { metacritic: null, note: 4.33, votes: 371 })).toMatch(/horreur/);
    // Découvertes : il faut horreur + survival/psychological horror, et pas un jeu de tir (étiquettes RAWG peu fiables)
    expect(raisonTri(j('Zombies', 2020, 'horreur'), { tags: ['horror', 'survival-horror'], metacritic: 70 }, { decouverte: true })).toMatch(/horreur/);
    expect(raisonTri(j('Batman', 2015, 'horreur'), { tags: ['horror'], metacritic: 81 }, { decouverte: true })).toBeNull();
    expect(raisonTri(j('Metro 2033 Redux', 2014, 'tir'), { tags: ['horror', 'survival-horror'], genres: ['Shooter'], metacritic: 88 }, { decouverte: true })).toBeNull();
    // Depuis le 19/12 au soir : jeux de tir d'horreur aussi, et horreur repérée au nom (vampires, loups-garous, zombies…)
    expect(raisonTri(j('Dead Island 2', 2023, 'tir'), { tags: ['horror', 'survival-horror'], genres: ['Shooter'], metacritic: 73 }, { decouverte: true })).toBe('horreur');
    expect(raisonTri(j('Vampyr', 2018, 'aventure'), { metacritic: 72 }, { decouverte: true })).toBe('horreur');
    expect(raisonTri(j('Vampire: The Masquerade – Swansong', 2022, 'rpg'), { metacritic: 60 })).toBe('horreur');
    expect(raisonTri(j('Werewolf: The Apocalypse - Earthblood', 2021, 'aventure'), {}, { decouverte: true })).toBe('horreur');
    // Tes jeux : seul ton genre « horreur » compte, pas l'étiquette RAWG
    expect(raisonTri(j('Days Gone', 2019, 'postapo'), { tags: ['horror', 'survival-horror'], metacritic: 74 })).toBeNull();
  });
  it('animé, JRPG, tour par tour, vue de dessus, rétro, puzzle, mobile, ancien', () => {
    expect(raisonTri(j('A'), { tags: ['anime', 'jrpg'] })).toMatch(/animé/);
    expect(raisonTri(j('Tekken 8'), { tags: ['anime'] })).toBeNull(); // « anime » seul : étiquette peu fiable
    expect(raisonTri(j('God of War', 2018), { tags: ['souls-like'], metacritic: 94 })).toBeNull(); // souls-like : noms seulement
    expect(raisonTri(j('Forza Horizon 5', 2021), { genres: ['Racing', 'Arcade'], mobile: true })).toBeNull();
    expect(raisonTri(j('B'), { tags: ['turn-based'], genres: ['RPG'] })).toBe('RPG tour par tour');
    expect(raisonTri(j('XCOM-like'), { tags: ['turn-based'], genres: ['Strategy'] })).toMatch(/stratégie/);
    expect(raisonTri(j('Madden NFL 22'), { genres: ['Strategy', 'Sports'] })).toBeNull(); // sport : pas de la stratégie
    expect(raisonTri(j('Hades'), { tags: ['roguelike'], metacritic: 93 })).toMatch(/roguelike/);
    expect(raisonTri(j('Firewatch'), { tags: ['walking-simulator'], metacritic: 81 })).toMatch(/balade/);
    expect(raisonTri(j('The Witcher 3: Wild Hunt – Blood and Wine'), { metacritic: 92 })).toMatch(/DLC/);
    expect(raisonTri(j('Valorant'), { genres: ['Shooter'] }, { decouverte: true })).toBeNull();
    expect(raisonTri({ n: 'Jeu gratuit', y: 2020, g: 'tir', k: 'F' }, { genres: ['Shooter'] }, { decouverte: true })).toMatch(/gratuit/);
    expect(raisonTri(j('C'), { tags: ['top-down'] })).toBe('vue de dessus');
    expect(raisonTri(j('D'), { tags: ['pixel-graphics'], metacritic: 75 })).toMatch(/rétro/);
    expect(raisonTri(j('Celeste'), { tags: ['pixel-graphics'], metacritic: 92 })).toBe('graphismes rétro'); // rétro : tout enlevé (tu as dit Non à Celeste, Undertale, Shovel Knight)
    expect(raisonTri(j('E'), { genres: ['Adventure', 'Puzzle'] })).toMatch(/puzzle/);
    expect(raisonTri(j('Unpacking'), { genres: ['Casual'] })).toBeNull(); // casual sur console seulement : reste
    expect(raisonTri(j('G'), { genres: ['Casual'], mobile: true })).toBe('jeu mobile');
    expect(raisonTri(j('Gros jeu aussi sur iPhone'), { genres: ['Action'], mobile: true })).toBeNull();
    expect(raisonTri(j('Jeu VR'), { tags: ['vr'] })).toBeNull();
    expect(raisonTri(j('Machinarium', 2009), { genres: ['Family', 'Indie', 'Adventure'], metacritic: 85 })).toMatch(/ancien/);
    expect(raisonTri(j('Child of Light', 2011), { metacritic: 80 })).toMatch(/ancien/);
    expect(raisonTri(j('Red Dead Redemption', 2010), { metacritic: 95 })).toBeNull(); // avant 2013 : les meilleurs restent
  });
  it('Découvertes : DLC enlevés ; un jeu peu noté reste (plus de minimum d’avis)', () => {
    expect(raisonTri(j('H'), { votes: 10 }, { decouverte: true })).toBeNull();
    expect(raisonTri(j('I'), { votes: 500, parents: 1 }, { decouverte: true })).toMatch(/DLC/);
    expect(raisonTri(j('Ghost of Yōtei', 2025, 'aventure'), { metacritic: 87, votes: 500, genres: ['Action'] }, { decouverte: true })).toBeNull();
  });
  it('19/12 : animés, soirée, rythme, enfants, The Evil Within, démos', () => {
    // Animés / jeux japonais et puzzle : tous enlevés (tu as dit Non à Persona 5, NieR, Ōkami, Tetris Effect…)
    for (const n of ['Persona 5 Royal', 'Naruto Shippuden', 'Disgaea 5', 'The Alliance Alive HD', 'Ōkami HD']) {
      expect(raisonTri(j(n), { metacritic: 95 }), n).toMatch(/animé/);
    }
    expect(raisonTri(j('Tetris Effect'), { genres: ['Puzzle'], metacritic: 89 })).toBe('puzzle');
    for (const n of ['The Jackbox Party Pack 3', "Let's Sing Queen", 'Just Dance 2024', 'The Evil Within 2', 'Metal Gear Solid V', 'The Walking Dead: Season Two', 'Resident Evil 2 (1-Shot Demo)']) {
      expect(raisonTri(j(n), { metacritic: 95 }), n).not.toBeNull();
    }
    expect(raisonTri(j('Skylanders Imaginators'), { metacritic: 80 })).toMatch(/enfants/);
    expect(raisonTri(j('Ratchet & Clank: Rift Apart'), { metacritic: 88 })).toBeNull(); // les meilleurs restent
    // Pas de faux amis : Hellblade (« Saga »), Risk of Rain, Assassin's Creed (« Creed »), Forza Horizon
    for (const n of ["Senua's Saga: Hellblade II", 'Risk of Rain 2', "Assassin's Creed Mirage", 'Forza Horizon 5', 'Project CARS 3']) {
      expect(raisonTri(j(n, 2022), { metacritic: 80 }), n).toBeNull();
    }
  });
  it('un seul par catégorie : le mieux noté récent, tes jeux d’abord', () => {
    expect(groupeDe(j('WRC 10'), {})?.cle).toBe('rallye');
    expect(groupeDe(j('Madden NFL 24'), {})?.cle).toBe('nfl');
    expect(groupeDe(j("Assassin's Creed Valhalla"), {})).toBeNull();
    expect(groupeDe(j('Gran Turismo 7'), { genres: ['Racing'] })?.cle).toBe('auto');
    const it = (n: string, y: number, mc: number, protege = false) => ({ jeu: { n, y }, info: { metacritic: mc }, protege });
    const r = garderMeilleurs([it('WRC 9', 2020, 82), it('WRC 10', 2021, 80), it('DiRT Rally 2.0', 2019, 84), it('Sébastien Loeb Rally', 2014, 90)]);
    expect([...r.keys()].sort()).toEqual(['Sébastien Loeb Rally', 'WRC 10', 'WRC 9']); // Loeb trop vieux pour la fenêtre de 6 ans
    const m = garderMeilleurs([it("Marvel's Spider-Man 2", 2023, 90), it("Marvel's Spider-Man: Miles Morales", 2020, 85, true)]);
    expect(m.has("Marvel's Spider-Man 2")).toBe(true); // tu as déjà un Marvel : c'est lui qui compte
    expect(cleEdition('The Witcher 3 Wild Hunt - Complete Edition')).toBe(cleEdition('The Witcher 3: Wild Hunt'));
    expect(cleEdition('Valhalla Hills')).not.toBe(cleEdition('Ultimate Chicken Horse'));
    const e = garderMeilleurs([it('Diablo III', 2014, 80), it('Diablo III: Eternal Collection', 2018, 85)]);
    expect([...e.keys()]).toEqual(['Diablo III']);
  });
  it('2D : tous enlevés, même les meilleurs (19/12 au soir)', () => {
    expect(raisonTri(j('Jeu 2D', 2021, 'inde'), { tags: ['2d'], metacritic: 92 }, { decouverte: true })).toBe('jeu en 2D');
  });
});
