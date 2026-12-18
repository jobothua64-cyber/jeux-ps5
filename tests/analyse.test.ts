import { describe, expect, it } from 'vitest';
import brut from '../data/jeux-ps5-donnees.json';
import type { Donnees, InfoRawg, Jeu, MesChoix } from '../src/types';
import * as L from '../src/logique';
import * as A from '../src/analyse';
import * as S from '../src/sauvegarde';
// @ts-expect-error script Node sans types
import { detailsDe } from '../scripts/enrichir-rawg.mjs';

const d = brut as unknown as Donnees;
const MAINT = new Date('2026-12-16T20:00:00Z');
const id = (n: string) => L.gid(n);
const ctx = (choix: MesChoix = d.mesChoix): L.Contexte => ({ donnees: d, choix, maintenant: MAINT });
const jeu = (n: string) => d.jeux.find((j) => j.n === n)!;
const sansInfo: A.Info = () => undefined;
const infos = (m: Record<string, Partial<InfoRawg>>): A.Info => (j: Jeu) => (m[j.n] ? ({ slug: 'x', image: null, captures: [], metacritic: null, released: null, ...m[j.n] } as InfoRawg) : undefined);

describe('recherche en phrase', () => {
  const g = d.genres;
  it('comprend plateforme, prix, statut, coop', () => {
    const r = A.lireRequete('mes jeux PS5 pas commencés sous 20 €', g);
    expect(r.plateforme).toBe('PS5');
    expect(r.prixMax).toBe(20);
    expect(r.statuts).toEqual(['aie']);
    expect(r.mots).toEqual([]);
    const r2 = A.lireRequete('coop moins de 10 h horreur', g);
    expect(r2.avec).toBe('coop');
    expect(r2.dureeMax).toBe(10);
    expect(r2.prixMax).toBeUndefined();
    expect(r2.genre).toBe('horreur');
  });
  it('un nom de jeu reste un nom', () => {
    const r = A.lireRequete('starfield', g);
    expect(r.compris).toEqual([]);
    expect(r.mots).toEqual(['starfield']);
  });
  it('filtre vraiment', () => {
    const c: MesChoix = { [id('Starfield')]: { statut: 'aie', prix: 15 }, [id('Returnal')]: { statut: 'aie', prix: 35 } };
    const r = A.lireRequete('ps5 pas commencés sous 20 €', g);
    const res = d.jeux.filter((j) => A.correspond(ctx(c), sansInfo, j, r)).map((j) => j.n);
    expect(res).toContain('Starfield');
    expect(res).not.toContain('Returnal');
  });
});

describe('conseils', () => {
  it('oubliés, surcharge, incohérences, sous la cible', () => {
    const c: MesChoix = {
      [id('Starfield')]: { statut: 'aie', achat: ['2026-10-01T10:00:00Z', 30] },
      [id('Returnal')]: { statut: 'fini', avance: 60 },
      [id('Atomfall')]: { statut: 'veux', prix: 10, cible: 15 },
    };
    for (const n of ['Mad Max', 'Rage 2', 'Fallout 76', 'Grounded', 'Dying Light 2 Stay Human']) c[id(n)] = { statut: 'encours', maj: '2026-12-15T10:00:00Z' };
    const l = A.conseils(ctx(c), sansInfo);
    const par = (i: string) => l.find((x) => x.id === i)?.jeux.map((j) => j.n) ?? [];
    expect(par('oublies')).toEqual(['Starfield']);
    expect(par('surcharge')).toHaveLength(5);
    expect(par('incoherents')).toContain('Returnal');
    expect(par('cible')).toEqual(['Atomfall']);
    expect(l[0].ton).toBe('alerte');
  });
});

describe('argent, temps, records', () => {
  const c: MesChoix = {
    [id('Starfield')]: { statut: 'aie', achat: ['2026-12-03T10:00:00Z', 30], prixVus: [['2026-11-01T10:00:00Z', 50], ['2026-12-01T10:00:00Z', 30]], frais: 5 },
    [id('Returnal')]: { statut: 'vendre', achat: ['2026-06-05T10:00:00Z', 20], heures: 10, revente: 15, vendu: ['2026-12-10T10:00:00Z', 12] },
  };
  it('coût net, argent qui dort, économies', () => {
    const a = A.argent(ctx(c));
    expect(a.total).toBe(55);
    expect(a.revendu).toBe(12);
    expect(a.net).toBe(43);
    expect(a.dormant).toBe(35);
    expect(a.economies).toBe(20);
    expect(a.revente.total).toBe(15);
    expect(a.parMois.at(-1)!.n).toBe(35);
  });
  it('heures restantes et pile', () => {
    const inf = infos({ Starfield: { duree: 40 } });
    expect(A.heuresRestantes(jeu('Starfield'), { avance: 25 }, inf)).toBe(30);
    expect(A.heuresRestantes(jeu('Starfield'), { heures: 10 }, inf)).toBe(30);
    const t = A.tempsPile(ctx(c), inf, 10);
    expect(t.total).toBe(40);
    expect(t.semaines).toBe(4);
  });
  it('records', () => {
    const r = A.records(ctx(c), sansInfo);
    expect(r.find((x) => x.titre === 'Le plus cher')?.jeu.n).toBe('Starfield');
    expect(r.find((x) => x.titre === 'Meilleur prix par heure')?.valeur).toBe('2 €/h');
  });
  it('défi zéro achat', () => {
    const z = A.zeroAchat(ctx(c), '2026-12-01T00:00:00Z');
    expect(z.jours).toBe(15);
    expect(z.achats).toBe(1);
    expect(z.moyenneMois).toBeCloseTo(20 / 6, 2);
  });
});

describe('avis d’achat (sans pourcentage)', () => {
  it('Attends quand le prix a déjà été plus bas', () => {
    const c: MesChoix = { [id('Returnal')]: { statut: 'veux', prix: 40, prixVus: [['2026-10-01T10:00:00Z', 25], ['2026-12-01T10:00:00Z', 40]] } };
    const v = A.verdict(ctx(c), jeu('Returnal'), sansInfo, L.profil(ctx(c)))!;
    expect(v.mot).toBe('Attends');
    expect(v.raisons.join(' ')).toMatch(/25/);
  });
  it('rien pour un jeu à toi', () => {
    expect(A.verdict(ctx({ [id('Returnal')]: { statut: 'fini' } }), jeu('Returnal'), sansInfo, L.profil(ctx()))).toBeNull();
  });
});

describe('frise et machine à remonter le temps', () => {
  const c: MesChoix = { [id('Starfield')]: { statut: 'fini', achat: ['2026-01-10T10:00:00Z', 30], debut: '2026-02-01T10:00:00Z', fin: '2026-03-01T10:00:00Z' } };
  it('frise par mois, du plus récent', () => {
    const f = A.frise(ctx(c));
    expect(f.map((m) => m.mois)).toEqual(['2026-03', '2026-02', '2026-01']);
  });
  it('à une date', () => {
    const a = A.aLaDate(ctx(c), '2026-02-15');
    expect(a.possedes.map((j) => j.n)).toEqual(['Starfield']);
    expect(a.enCours.map((j) => j.n)).toEqual(['Starfield']);
    expect(a.finis).toHaveLength(0);
  });
});

describe('sauvegarde v4', () => {
  it('le carnet survit à la sauvegarde', () => {
    const c: MesChoix = { [id('Starfield')]: { statut: 'encours', reprise: 'Chapitre 4', sessions: [['2026-12-01T10:00:00Z', 60, 3, 20]], installe: 'ps5', origine: 'cadeau', souvenirs: ['Fin secrète'], humeurs: ['histoire'], frais: 4, pause: '2026-12-02T10:00:00Z' } };
    const f = S.creerSauvegarde(c, MAINT, []);
    const lu = S.lireSauvegarde(JSON.stringify(f, null, 1))!;
    expect(lu.integre).toBe(true);
    expect(lu.choix[id('Starfield')]).toMatchObject({ reprise: 'Chapitre 4', installe: 'ps5', origine: 'cadeau', souvenirs: ['Fin secrète'], humeurs: ['histoire'], frais: 4 });
    expect(lu.choix[id('Starfield')].sessions).toEqual([['2026-12-01T10:00:00Z', 60, 3, 20]]);
  });
  it('empreinte : détecte une modification', () => {
    const f = S.creerSauvegarde({ [id('Starfield')]: { statut: 'veux' } }, MAINT, []);
    const abime = JSON.stringify(f).replace('"veux"', '"non"');
    expect(S.lireSauvegarde(abime)!.integre).toBe(false);
  });
  it('différences avant restauration', () => {
    const x = S.diffChoix({ a: { statut: 'veux' }, b: { statut: 'aie' }, c: { statut: 'non', note: 'x' } }, { a: { statut: 'fini' }, c: { statut: 'non', note: 'y' }, d: { statut: 'veux' } });
    expect(x.statuts).toEqual([{ id: 'a', de: 'veux', a: 'fini' }]);
    expect(x.perdus).toEqual(['b']);
    expect(x.nouveaux).toEqual(['d']);
    expect(x.autres).toBe(1);
  });
});

describe('découvrir', () => {
  it('humeurs : ta note prime sur le genre', () => {
    expect(A.collerHumeur(jeu('Starfield'), { humeurs: ['rire'] }, 'rire')).toBe(2);
    expect(A.collerHumeur(jeu('Starfield'), {}, 'histoire')).toBe(1);
    expect(A.collerHumeur(jeu('Starfield'), {}, 'frissons')).toBe(0);
  });
  it('parcours : court, moyen, long', () => {
    const p = A.parcours(ctx({}), (j) => ({ slug: 'x', image: null, captures: [], metacritic: 90, released: null, duree: j.n.length }), 'sf');
    expect(p).toHaveLength(3);
    for (const e of p) if (e.jeu) expect(L.aTrier(ctx({}), e.jeu)).toBe(true);
  });
});

describe('compléments RAWG', () => {
  it('detailsDe garde durée, genres, studios', () => {
    expect(detailsDe({ playtime: 12, genres: [{ name: 'Action' }], developers: [{ name: 'Studio A' }], publishers: [{ name: 'Éditeur' }], rating: 4.2, ratings_count: 300, esrb_rating: { name: 'Mature' } }))
      .toEqual({ duree: 12, genres: ['Action'], devs: ['Studio A'], editeurs: ['Éditeur'], note: 4.2, votes: 300, age: 'Mature', tags: [], mobile: false, v: 2 });
    expect(detailsDe({ tags: [{ slug: 'anime' }, { slug: 'singleplayer' }], parent_platforms: [{ platform: { slug: 'ios' } }] })).toMatchObject({ tags: ['anime'], mobile: true });
    expect(detailsDe({}).duree).toBeNull();
  });
});

describe('rythme, sessions, pause', () => {
  it('rythme sur 6 mois et projection', () => {
    const c: MesChoix = {
      [id('Starfield')]: { statut: 'aie', achat: ['2026-10-01T10:00:00Z', 30] },
      [id('Returnal')]: { statut: 'aie', achat: ['2026-11-01T10:00:00Z', 20] },
      [id('Atomfall')]: { statut: 'fini', fin: '2026-11-20T10:00:00Z', achat: ['2026-09-01T10:00:00Z', 10] },
    };
    const r = A.rythme(ctx(c));
    expect(r.achats).toBe(3);
    expect(r.fins).toBe(1);
    expect(r.tendance).toBe('pile qui monte');
    expect(r.saturation).toBe(Math.ceil(r.pasCommences / r.finsParMois));
    const p = A.projection(ctx(c), r, 6);
    expect(p.pasCommences).toBe(Math.round(r.pasCommences + (r.achatsParMois - r.finsParMois) * 6));
  });
  it('sessions : total, moyenne, ressenti, progression', () => {
    const s = A.statsSessions({ sessions: [['2026-12-01T10:00:00Z', 60, 3, 10], ['2026-12-02T10:00:00Z', 30, 1, 20]] });
    expect(s).toMatchObject({ n: 2, minutes: 90, moyenne: 45, ressenti: 2, derniere: '2026-12-02T10:00:00Z' });
    expect(s.progression).toEqual([['2026-12-01T10:00:00Z', 10], ['2026-12-02T10:00:00Z', 20]]);
  });
  it('un jeu en pause sort de la surcharge et va dans « En pause »', () => {
    const c: MesChoix = {};
    for (const n of ['Mad Max', 'Rage 2', 'Fallout 76', 'Grounded']) c[id(n)] = { statut: 'encours', maj: '2026-12-15T10:00:00Z' };
    c[id('Starfield')] = { statut: 'encours', pause: '2026-12-01T10:00:00Z' };
    const l = A.conseils(ctx(c), sansInfo);
    expect(l.find((x) => x.id === 'surcharge')).toBeUndefined();
    expect(l.find((x) => x.id === 'pause')?.jeux.map((j) => j.n)).toEqual(['Starfield']);
  });
});
