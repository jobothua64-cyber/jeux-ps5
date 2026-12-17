import { describe, expect, it } from 'vitest';
import brut from '../data/jeux-ps5-donnees.json';
import type { Donnees, MesChoix } from '../src/types';
import * as L from '../src/logique';
import * as S from '../src/sauvegarde';
// @ts-expect-error script Node sans types
import { autreConsole, categorie, index, jeuxCites, lireFlux } from '../scripts/actus.mjs';

const d = brut as unknown as Donnees;
const MAINT = new Date('2026-12-16T20:00:00Z');
const ctx = (choix: MesChoix = d.mesChoix): L.Contexte => ({ donnees: d, choix, maintenant: MAINT });
const jeu = (n: string) => d.jeux.find((j) => j.n === n)!;
const id = (n: string) => L.gid(n);
const memoire = (): S.Stockage & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }; };

describe('swipe : ordre et « Revoir mes Non »', () => {
  it('ordres', () => {
    const note = L.pioche(ctx(), 'tout', { ordre: 'note' });
    for (let i = 1; i < note.length; i++) expect(note[i - 1].t).toBeGreaterThanOrEqual(note[i].t);
    const rec = L.pioche(ctx(), 'tout', { ordre: 'recent' });
    for (let i = 1; i < rec.length; i++) expect(rec[i - 1].y).toBeGreaterThanOrEqual(rec[i].y);
    const h1 = L.pioche(ctx(), 'tout', { ordre: 'hasard', graine: 42 }).map((j) => j.n);
    expect(L.pioche(ctx(), 'tout', { ordre: 'hasard', graine: 42 }).map((j) => j.n)).toEqual(h1);
    expect(new Set(h1)).toEqual(new Set(L.pioche(ctx()).map((j) => j.n)));
  });
  it('revoir mes Non = les 120 écartés', () => {
    expect(L.pioche(ctx(), 'non')).toHaveLength(120);
  });
});

describe('argent et bilan', () => {
  const c: MesChoix = {
    ...d.mesChoix,
    [id('Starfield')]: { statut: 'aie', achat: ['2026-12-03T10:00:00Z', 30] },
    [id('Atomfall')]: { statut: 'fini', achat: ['2026-12-05T10:00:00Z', null], fin: '2026-12-10T10:00:00Z', heures: 12, maj: '2026-12-10T10:00:00Z' },
    [id('Returnal')]: { statut: 'aie', achat: ['2025-11-05T10:00:00Z', 20] },
  };
  it('dépenses du mois', () => {
    const m = L.depensesMois(ctx(c));
    expect(m.total).toBe(30);
    expect(m.jeux).toHaveLength(2);
    expect(m.sansPrix).toBe(1);
  });
  it('bilan de l’année', () => {
    const b = L.bilanAnnee(ctx(c), 2026);
    expect(b.finis.map((j) => j.n)).toEqual(['Atomfall']);
    expect(b.achetes).toHaveLength(2);
    expect(b.depense).toBe(30);
    expect(b.heures).toBe(12);
    expect(L.texteBilan(b)).toContain('1 jeu(x) fini(s) : Atomfall');
  });
  it('défis', () => {
    const df = L.defis(ctx(c), { '2026-12-14': 60, '2026-12-16': 50 }, MAINT);
    expect(df.find((x) => x.id === 'finir')!.reussi).toBe(true);
    expect(df.find((x) => x.id === 'trier')!.actuel).toBe(100);
    expect(df.find((x) => x.id === 'sobre')!.reussi).toBe(false);
  });
  it('annonce et cadeaux', () => {
    expect(L.texteAnnonce(jeu('Starfield'), 25, 'physique')).toContain('Prix : 25,00');
    const t = L.texteCadeaux(ctx());
    expect(t.split('\n').filter((l) => /^(★ |- )/.test(l) && !l.includes(' = '))).toHaveLength(56);
  });
});

describe('profil, proches, pote', () => {
  it('profil de joueur', () => {
    const pj = L.profilJoueur(L.profil(ctx()));
    expect(pj.titre.length).toBeGreaterThan(3);
    expect(pj.detail).toMatch(/^Plutôt exigeant · 32 % de oui · 93 % de solo/);
    expect(pj.titre).toMatch(/^Aventurier solo · fan de /);
  });
  it('jeux proches : même genre, pas triés', () => {
    const j = jeu('Starfield');
    for (const x of L.similaires(ctx(), j)) { expect(x.g).toBe(j.g); expect(L.aTrier(ctx(), x)).toBe(true); }
  });
  it('comparer avec un pote', () => {
    const gow = jeu('God of War');
    const moi = { ...d.mesChoix };
    const pote: MesChoix = { [id(gow.n)]: { statut: 'aie' }, [id('Starfield')]: { statut: 'veux' } };
    const r = L.comparerPote(ctx(moi), pote);
    expect(r.enCommun.map((j) => j.n)).toContain('God of War');
    expect(r.vousVoulez.map((j) => j.n)).toEqual(L.statutDe(ctx(), jeu('Starfield')) === 'veux' ? ['Starfield'] : []);
  });
});

describe('calendrier, santé, actus', () => {
  it('dates françaises et fichier .ics', () => {
    expect(L.dateFr('19 janv. 2027')).toBe('2027-01-19');
    expect(L.dateFr('1er mai 2027')).toBe('2027-05-01');
    expect(L.dateFr('Printemps 2027')).toBeNull();
    const ics = L.texteICS([{ nom: 'Jeu, test', date: '2027-03-12' }, { nom: 'Flou', date: '2027' }], MAINT);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270312');
    expect(ics).toContain('DTEND;VALUE=DATE:20270313');
    expect(ics).toContain('SUMMARY:Sortie : Jeu\\, test');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });
  it('santé des données', () => {
    const s = L.santeDonnees(ctx(), () => false);
    expect(s.sansImage.length).toBe(373);
    expect(s.veuxSansPrix.length).toBeLessThan(56);
  });
  it('flux RSS et Atom', () => {
    const rss = '<rss><channel><item><title><![CDATA[God of War : la suite annoncée]]></title><link>https://ex.fr/a</link><pubDate>Tue, 15 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Sans lien</title></item></channel></rss>';
    const atom = '<feed><entry><title>PlayStation Plus : les jeux de janvier</title><link href="https://ex.fr/b"/><updated>2026-12-15T10:00:00Z</updated></entry></feed>';
    expect(lireFlux(rss)).toEqual([{ titre: 'God of War : la suite annoncée', lien: 'https://ex.fr/a', date: '2026-12-15T10:00:00.000Z' }]);
    expect(lireFlux(atom)[0].lien).toBe('https://ex.fr/b');
    expect(categorie('PlayStation Plus : les jeux de janvier', { type: 'actu' })).toBe('psplus');
  });
  it('jeux cités dans un titre (mots entiers)', () => {
    const idx = index(d.jeux);
    expect(jeuxCites('God of War : la suite annoncée', idx)).toContain('God of War');
    expect(jeuxCites('Un nouveau jeu de controle parental', idx)).toEqual([]);
    expect(jeuxCites('The Tomb Raider & Soul Reaver Remastered Bundle', idx)).toEqual([]);
    expect(autreConsole('Harvest Moon sur Nintendo Switch 2')).toBe(true);
    expect(autreConsole('Planet of Lana 2 sur PS5')).toBe(false);
    expect(autreConsole('BioShock sur Xbox One, PS4 & PC')).toBe(false);
  });
  it('actus : tes Je veux comptent le plus', () => {
    const veux = d.jeux.find((j) => L.statutDe(ctx(), j) === 'veux')!;
    const r = L.actusPourMoi(ctx(), [{ jeux: [veux.n], date: null }, { jeux: [], date: null }]);
    expect(r[0].score).toBe(3);
    expect(r[1].score).toBe(0);
  });
});

describe('sauvegarde : jeux ajoutés, copies, série', () => {
  it('un jeu ajouté est vérifié et repart dans la sauvegarde', () => {
    expect(S.nettoyerAjout({ n: 'Mon Jeu', y: 2025, p: 'PS5', g: 'tir', m: 'sc', t: 2 })).toMatchObject({ n: 'Mon Jeu', src: 'perso', t: 2 });
    expect(S.nettoyerAjout({ n: 'X' })).toBeNull();
    expect(S.nettoyerAjout({ n: 'Bizarre', g: '<b>', p: 'Switch', t: 9 })).toMatchObject({ g: 'aventure', p: 'PS5', t: -1 });
    const t = JSON.stringify(S.creerSauvegarde({ a: { statut: 'veux' } }, MAINT, [S.nettoyerAjout({ n: 'Mon Jeu' })!]));
    expect(S.lireSauvegarde(t)!.ajouts.map((j) => j.n)).toEqual(['Mon Jeu']);
  });
  it('nouveaux champs gardés', () => {
    const r = S.nettoyer({ a: { statut: 'prete', pretA: 'Paul', pretLe: '2026-12-01T00:00:00Z', heures: 12, avance: 140, revente: 15, achat: ['2026-12-01T00:00:00Z', 30] } });
    expect(r.a).toMatchObject({ pretA: 'Paul', heures: 12, avance: 100, revente: 15, achat: ['2026-12-01T00:00:00Z', 30] });
  });
  it('une copie automatique par jour, 7 gardées', () => {
    const s = memoire();
    expect(S.prendreCopie(s, { a: { statut: 'veux' } }, new Date('2026-12-01T10:00:00Z'))).toBe(true);
    expect(S.prendreCopie(s, { a: { statut: 'veux' } }, new Date('2026-12-01T18:00:00Z'))).toBe(false);
    for (let i = 2; i <= 10; i++) S.prendreCopie(s, { a: { statut: 'non' } }, new Date(`2026-12-${String(i).padStart(2, '0')}T10:00:00Z`));
    const l = S.lireCopies(s);
    expect(l).toHaveLength(7);
    expect(S.lireSauvegarde(l[0].texte)!.choix.a.statut).toBe('non');
  });
  it('série de jours d’objectif', () => {
    const j = { '2026-12-14': 20, '2026-12-15': 25, '2026-12-16': 3 };
    expect(S.serie(j, 20, new Date(2026, 11, 16, 12))).toBe(2);
    expect(S.serie({ ...j, '2026-12-16': 20 }, 20, new Date(2026, 11, 16, 12))).toBe(3);
    expect(S.serie(j, 20, new Date(2026, 11, 18, 12))).toBe(0);
  });
});
