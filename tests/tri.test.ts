import { describe, expect, it } from 'vitest';
import { classerGouts, cleEdition, cleSerie, estVarianteDe, garderMeilleurs, groupeDe, raisonDesc, raisonMolle, raisonTri, selonGouts, studioDe } from '../scripts/tri.mjs';

const j = (n: string, y = 2020, g = 'aventure', k?: string) => ({ n, y, g, k });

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
    expect(raisonTri(j("Baldur's Gate III", 2023), { genres: ['RPG'], tags: ['turn-based'] })).not.toBeNull(); // 20/12 : plus gardé d'office
    expect(raisonTri(j('The Witcher 3: Wild Hunt', 2015, 'rpg', 'f'), { genres: ['RPG'] })).toBe('RPG fantasy');
    // Vieux jeux PS2 ressortis sur PS4 : enlevés ; la version refaite (Definitive Edition) reste
    // Vieux jeux (avant 2013) : seuls les meilleurs restent ; la version refaite remplace l'ancienne (doublon)
    expect(raisonTri(j('Grand Theft Auto: Vice City', 2002), { metacritic: 94 })).toMatch(/avant 2010/); // 20/12 : avant 2010 tout enlevé (tes Je veux restent, via l'appli)
    expect(raisonTri(j('Syphon Filter', 1999), { metacritic: 80 })).toMatch(/avant 2010/);
    expect([...garderMeilleurs([{ jeu: { n: 'Grand Theft Auto: San Andreas', y: 2004 }, info: { metacritic: 95 } }, { jeu: { n: 'Grand Theft Auto: San Andreas – The Definitive Edition', y: 2021 }, info: { metacritic: 60 } }]).keys()]).toEqual(['Grand Theft Auto: San Andreas']);
    expect(raisonTri(j('Grand Theft Auto: San Andreas – The Definitive Edition', 2021), { metacritic: 75 })).toBeNull();
  });
  it('horreur, zombies, vikings : seuls les meilleurs restent (20/12) ; vampires : tous enlevés', () => {
    expect(raisonTri(j('Resident Evil 2', 2019, 'horreur'), { metacritic: 91 })).toBeNull();
    expect(raisonTri(j('Resident Evil 7', 2017, 'horreur'), { metacritic: 85 })).toMatch(/horreur/);
    expect(raisonTri(j('Dead Space', 2023, 'horreur'), { metacritic: null, note: 4.33, votes: 371 })).toMatch(/horreur/);
    // Découvertes : il faut horreur + survival/psychological horror, et pas un jeu de tir (étiquettes RAWG peu fiables)
    expect(raisonTri(j('Zombies', 2020, 'horreur'), { tags: ['horror', 'survival-horror'], metacritic: 70 }, { decouverte: true })).toMatch(/horreur/);
    expect(raisonTri(j('Batman', 2015, 'horreur'), { tags: ['horror'], metacritic: 81 }, { decouverte: true })).toBeNull();
    expect(raisonTri(j('Metro 2033 Redux', 2014, 'tir'), { tags: ['horror', 'survival-horror'], genres: ['Shooter'], metacritic: 88 }, { decouverte: true })).toBeNull();
    // Depuis le 19/12 au soir : jeux de tir d'horreur aussi, et horreur repérée au nom (vampires, loups-garous, zombies…)
    expect(raisonTri(j('Dead Island 2', 2023, 'tir'), { tags: ['horror', 'survival-horror'], genres: ['Shooter'], metacritic: 73 }, { decouverte: true })).toMatch(/horreur/);
    expect(raisonTri(j('Vampyr', 2018, 'aventure'), { metacritic: 72 }, { decouverte: true })).toBe('vampires / loups-garous');
    expect(raisonTri(j('Vampire: The Masquerade – Swansong', 2022, 'rpg'), { metacritic: 60 })).toBe('vampires / loups-garous');
    expect(raisonTri(j('Werewolf: The Apocalypse - Earthblood', 2021, 'aventure'), {}, { decouverte: true })).toBe('vampires / loups-garous');
    expect(raisonTri(j('World War Z', 2019, 'tir', 'z'), { metacritic: 70 }, { decouverte: true })).toMatch(/zombies/);
    expect(raisonTri(j('Call of Duty: Vanguard', 2021, 'tir', 'z'), { metacritic: 80 }, { decouverte: true })).toBeNull(); // mode zombies seulement
    expect(raisonTri(j('Vikings - Wolves of Midgard', 2017), { metacritic: 66 }, { decouverte: true })).toMatch(/vikings/);
    expect(raisonTri(j('Dragon’s Dogma 2', 2024), { metacritic: 86, genres: ['RPG'] }, { decouverte: true })).toBe('dragons');
    expect(raisonTri(j('Like a Dragon: Infinite Wealth', 2024), { metacritic: 89 })).not.toBe('dragons');
    expect(raisonTri(j('Pillars of Eternity II', 2018, 'rpg', 'f'), { metacritic: 88, genres: ['RPG'] }, { decouverte: true })).toBe('RPG fantasy');
    expect(raisonTri(j('Jeu iso', 2020), { tags: ['isometric'], metacritic: 90 })).toBe('vue isométrique');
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
    expect(raisonTri(j('Valorant'), { genres: ['Shooter'], metacritic: 80 }, { decouverte: true })).toBeNull();
    expect(raisonTri({ n: 'Jeu gratuit', y: 2020, g: 'tir', k: 'F' }, { genres: ['Shooter'] }, { decouverte: true })).toMatch(/gratuit/);
    expect(raisonTri(j('C'), { tags: ['top-down'] })).toBe('vue de dessus');
    expect(raisonTri(j('D'), { tags: ['pixel-graphics'], metacritic: 75 })).toMatch(/rétro/);
    expect(raisonTri(j('Celeste'), { tags: ['pixel-graphics'], metacritic: 92 })).toBe('graphismes rétro'); // rétro : tout enlevé (tu as dit Non à Celeste, Undertale, Shovel Knight)
    expect(raisonTri(j('E'), { genres: ['Adventure', 'Puzzle'] })).toMatch(/puzzle/);
    expect(raisonTri(j('Unpacking'), { genres: ['Casual'] })).toBeNull(); // casual sur console seulement : reste
    expect(raisonTri(j('G'), { genres: ['Casual'], mobile: true })).toBe('jeu mobile');
    expect(raisonTri(j('Gros jeu aussi sur iPhone'), { genres: ['Action'], mobile: true })).toBeNull();
    expect(raisonTri(j('Jeu VR'), { tags: ['vr'] })).toBe('réalité virtuelle');
    expect(raisonTri(j('SUPERHOT VR'), { metacritic: 85 })).toBe('réalité virtuelle');
    expect(raisonTri(j('Course avec casque en option'), { tags: ['vr'], genres: ['Racing'] })).toBeNull();
    expect(raisonTri(j('Machinarium', 2009), { genres: ['Family', 'Indie', 'Adventure'], metacritic: 85 })).toMatch(/avant 2010/);
    expect(raisonTri(j('Child of Light', 2011), { metacritic: 80 })).toMatch(/ancien/);
    expect(raisonTri(j('Red Dead Redemption', 2010), { metacritic: 95 })).toBeNull(); // avant 2013 : les meilleurs restent
  });
  it('Découvertes : DLC enlevés ; note minimum 60/100 (20/12 soir)', () => {
    expect(raisonTri(j('H'), { votes: 10 }, { decouverte: true })).toBe('note sous 60/100');
    expect(raisonTri(j('H2'), { metacritic: 59 }, { decouverte: true })).toBe('note sous 60/100');
    expect(raisonTri(j('H2b'), { metacritic: 60 }, { decouverte: true })).toBeNull();
    expect(raisonTri(j('H3'), { metacritic: 82, note: 2.9, votes: 400 }, { decouverte: true })).toBe('note sous 60/100'); // joueurs 58 : la plus basse compte
    expect(raisonTri(j('H4'), { metacritic: 74 })).toBeNull(); // ta liste : pas de minimum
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

describe('selon tes goûts (20/12)', () => {
  const r = (n: string, aime: boolean, devs: string[] = []) => ({ jeu: { n }, info: { devs }, aime });
  it('clé de série', () => {
    expect(cleSerie("Marvel's Spider-Man 2")).toBe(cleSerie("Marvel's Spider-Man Remastered"));
    expect(cleSerie('Far Cry 4')).toBe('far cry');
    expect(cleSerie('Metro Redux')).toBe(cleSerie('Metro Exodus'));
    expect(cleSerie('Dead Island 2')).not.toBe(cleSerie('Dead Space'));
  });
  it('studio sans les studios de portage', () => {
    expect(studioDe({ devs: ['Nixxes software', 'Insomniac Games'] })).toBe('insomniac');
  });
  it('même série qu\'un jeu que tu as : remis', () => {
    expect(selonGouts({ n: "Marvel's Spider-Man 2" }, {}, [r("Marvel's Spider-Man Remastered", true)])).toMatch(/même série que Marvel's Spider-Man Remastered/);
  });
  it('série que tu as écartée : pas remis', () => {
    expect(selonGouts({ n: 'Wolfenstein II: The New Colossus' }, { devs: ['MachineGames'] }, [r('Wolfenstein: The New Order', false, ['MachineGames']), r('Indiana Jones and the Great Circle', true, ['MachineGames']), r('Indiana Jones et le Cercle ancien', true, ['MachineGames'])])).toBeNull();
  });
  it('même studio : 2 jeux aimés minimum, deux fois plus que de Non', () => {
    const a = r('Ghost of Tsushima', true, ['Sucker Punch Productions']);
    expect(selonGouts({ n: 'inFAMOUS Second Son' }, { devs: ['Sucker Punch Productions'] }, [a])).toBeNull();
    expect(selonGouts({ n: 'inFAMOUS Second Son' }, { devs: ['Sucker Punch Productions'] }, [a, r('Ghost of Yotei', true, ['Sucker Punch Productions'])])).toMatch(/même studio/);
    expect(selonGouts({ n: 'inFAMOUS Second Son' }, { devs: ['Sucker Punch Productions'] }, [a, r('Ghost of Yotei', true, ['Sucker Punch Productions']), r('Sly 2', false, ['Sucker Punch Productions']), r('Sly 3', false, ['Sucker Punch Productions'])])).toBeNull();
  });
  it('tes refus fermes ne reviennent jamais', () => {
    for (const x of ['zombies (sauf les meilleurs)', 'horreur (sauf les meilleurs)', 'jeu en 2D', 'RPG fantasy', 'réalité virtuelle', 'note sous 60/100', 'Doom', "jeu d'avant 2010 (graphismes datés)", 'même jeu en plusieurs versions : seul le meilleur reste (X)', 'licence Indiana Jones : seul le meilleur reste (X)']) expect(raisonMolle(x)).toBe(false);
    for (const x of ["remaster d'un vieux jeu (sauf les meilleurs)", 'licence Marvel : seul le meilleur reste (X)', 'robots / monstres (sauf les meilleurs)']) expect(raisonMolle(x)).toBe(true);
  });
  it('un jeu en Non ne prend pas la place des autres', () => {
    const r2 = garderMeilleurs([{ jeu: { n: 'Batman: Arkham Knight', y: 2015 }, info: { metacritic: 87 }, refuse: true }, { jeu: { n: 'Batman: Return to Arkham', y: 2016 }, info: { metacritic: 75 } }]);
    expect(r2.size).toBe(0);
  });
  it('Rage 2 n\'est pas une course auto', () => {
    expect(groupeDe({ n: 'Rage 2' }, { genres: ['Action', 'Shooter', 'Racing'] })).toBeNull();
  });
});

describe('les 300 meilleurs selon tes goûts (20/12)', () => {
  const ref = (n: string, g: string, aime: boolean, genres: string[] = []) => ({ jeu: { n, g }, info: { genres }, aime });
  const refs = [ref('Tir A', 'tir', true, ['Shooter']), ref('Tir B', 'tir', true, ['Shooter']), ref('Course A', 'course', false, ['Racing']), ref('Course B', 'course', false, ['Racing']), ref('Wolfenstein: The New Order', 'tir', false, ['Shooter']), ref('Metro Exodus', 'postapo', true, ['Shooter'])];
  const c = (n: string, g: string, genres: string[], q = 80, y = 2020) => ({ jeu: { n, g, y }, info: { genres }, q });
  it('ton genre préféré passe devant celui que tu refuses', () => {
    const r = classerGouts([c('Vroum', 'course', ['Racing']), c('Tir C', 'tir', ['Shooter'])], refs, 10, { tir: 'Tir' });
    expect(r.map((x) => x.jeu.n)).toEqual(['Tir C', 'Vroum']);
    expect(r[0].raison).toBe('Tir : tu en as gardé 2 sur 3');
  });
  it('une série que tu aimes passe devant, une série écartée est exclue', () => {
    const r = classerGouts([c('Tir C', 'tir', ['Shooter']), c('Metro Redux', 'postapo', ['Shooter'], 76, 2014), c('Wolfenstein II', 'tir', ['Shooter'], 90)], refs, 10);
    expect(r.map((x) => x.jeu.n)).toEqual(['Metro Redux', 'Tir C']);
    expect(r[0].raison).toBe('même série que Metro Exodus');
  });
  it('limité à n', () => {
    expect(classerGouts(Array.from({ length: 5 }, (_, k) => c(`Jeu ${k}`, 'tir', ['Shooter'])), refs, 3)).toHaveLength(3);
  });
});

describe('extensions et éditions d’un jeu déjà trié (20/12)', () => {
  const refs = [{ jeu: { n: 'Metro Exodus', g: 'postapo' }, info: { genres: ['Shooter'] }, aime: true }, { jeu: { n: 'Helldivers 2', g: 'coop' }, info: {}, aime: true }, { jeu: { n: 'Horizon Zero Dawn Remastered', g: 'postapo' }, info: {}, aime: true }];
  const c = (n: string) => ({ jeu: { n, g: 'postapo', y: 2020 }, info: { genres: ['Shooter'] }, q: 80 });
  it('exclues ; les suites numérotées restent', () => {
    const r = classerGouts([c("Metro Exodus: Sam's Story"), c('Helldivers II'), c('Horizon Zero Dawn Complete Edition'), c('Horizon Zero Dawn: The Frozen Wilds'), c('Metro Exodus 2: Suite')], refs, 10);
    expect(r.map((x) => x.jeu.n)).toEqual(['Metro Exodus 2: Suite']);
  });
  it('deux éditions du même jeu à trier : une seule', () => {
    expect(classerGouts([c('Far Cry 4'), c('Far Cry 4 Gold Edition')], refs, 10)).toHaveLength(1);
  });
});

describe('description RAWG : extensions et horreur (20/12 soir)', () => {
  it('raisonDesc', () => {
    expect(raisonDesc("Sam's Story is an upcoming story DLC for Metro Exodus.", {})).toBe('extension (DLC)');
    expect(raisonDesc('In this co-op horror adventure game, you play as a brother & sister', { metacritic: 80 })).toMatch(/horreur/);
    expect(raisonDesc('A co-op horror classic', { metacritic: 92 })).toBeNull(); // les meilleurs restent
    expect(raisonDesc('Explore a vast open world with your friends.', {})).toBeNull();
    expect(estVarianteDe('Ghost of Tsushima - Iki Island', new Set(['ghost of tsushima']))).toBe(true);
  });
  it('Yu-Gi-Oh, Trivial Pursuit, Amplitude, Game of Thrones (Telltale) enlevés', () => {
    expect(raisonTri(j('Yu-Gi-Oh! Legacy of the Duelist', 2015), {})).toMatch(/animé/);
    expect(raisonTri(j('Trivial Pursuit Live!', 2019), {})).toMatch(/soirée/);
    expect(raisonTri(j('Amplitude', 2016), {})).toMatch(/rythme/);
    expect(raisonTri(j('Game of Thrones - Episode 1', 2014), {})).toMatch(/thriller/);
  });
});
