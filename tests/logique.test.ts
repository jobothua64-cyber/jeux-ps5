import { describe, expect, it } from 'vitest';
import brut from '../data/jeux-ps5-donnees.json';
import type { Donnees, MesChoix } from '../src/types';
import * as L from '../src/logique';
import { chargerChoix, nettoyerAjout, lireSauvegarde, creerSauvegarde, rappelExport, CLE_EXPORT, type Stockage } from '../src/sauvegarde';

const d = brut as unknown as Donnees;
const AVANT = new Date('2026-12-16T20:00:00Z');
const APRES = new Date('2026-12-22T01:00:00Z');
const ctx = (choix: MesChoix = d.mesChoix, maintenant = AVANT): L.Contexte => ({ donnees: d, choix, maintenant });
const jeu = (n: string) => d.jeux.find((j) => j.n === n)!;

function memoire(): Stockage & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}

describe('gid', () => {
  it('suit la règle', () => {
    expect(L.gid('STALKER 2: Heart of Chornobyl')).toBe('stalker-2-heart-of-chornobyl');
    expect(L.gid('God of War Ragnarök')).toBe('god-of-war-ragnarok');
    expect(L.gid("Tom Clancy's The Division")).toBe('tom-clancy-s-the-division');
    expect(L.gid('  --Œuvre été!! ')).toBe('uvre-ete');
    expect(L.gid('Warhammer 40,000: Darktide')).toBe('warhammer-40-000-darktide');
  });
  it('donne un identifiant unique à chaque jeu', () => {
    expect(new Set(d.jeux.map((j) => L.gid(j.n))).size).toBe(d.jeux.length);
  });
});

describe('chargement des données', () => {
  it('373 jeux et 186 choix (120 non, 59 veux, 7 aie)', () => {
    expect(d.jeux).toHaveLength(373);
    const c = Object.values(d.mesChoix);
    expect(c).toHaveLength(186);
    const n = (s: string) => c.filter((x) => x.statut === s).length;
    expect([n('non'), n('veux'), n('aie'), n('fini')]).toEqual([120, 59, 7, 0]);
  });
  it('aucun choix orphelin', () => {
    const ids = new Set(d.jeux.map((j) => L.gid(j.n)));
    expect(Object.keys(d.mesChoix).filter((k) => !ids.has(k))).toEqual([]);
  });
  it('les jeux possédés existent tous', () => {
    const noms = new Set(d.jeux.map((j) => j.n));
    expect(d.dejaAMoi.filter((n) => !noms.has(n))).toEqual([]);
  });
});

describe('statuts', () => {
  it('un jeu possédé est « aie », ou « fini » s’il est marqué fini', () => {
    const j = jeu('God of War');
    expect(L.statutDe(ctx({}), j)).toBe('aie');
    expect(L.statutDe(ctx({ [L.gid(j.n)]: { statut: 'non' } }), j)).toBe('aie');
    expect(L.statutDe(ctx({ [L.gid(j.n)]: { statut: 'fini' } }), j)).toBe('fini');
  });
  it('sinon le statut enregistré ou vide', () => {
    expect(L.statutDe(ctx(), jeu('Starfield'))).toBe('veux');
    expect(L.statutDe(ctx({}), jeu('Starfield'))).toBe('');
  });
  it('un jeu possédé garde son statut de jeu à toi (En cours, Fini…)', () => {
    const j = jeu('God of War');
    expect(L.statutDe(ctx({ [L.gid(j.n)]: { statut: 'encours' } }), j)).toBe('encours');
    expect(L.statutDe(ctx({ [L.gid(j.n)]: { statut: 'veux' } }), j)).toBe('aie');
  });
  it('onglets', () => {
    const c = L.compteurs(ctx());
    // 3 jeux marqués « veux » sont dans dejaAMoi : ils comptent comme « à toi »
    expect(c.veux).toBe(56);
    expect(c.amoi).toBe(10);
    expect(c.non).toBe(120);
    expect(c.trier).toBe(L.pioche(ctx()).length);
    expect(c.trier).toBe(373 - 186);
  });
});

describe('pioche (tout dans le swipe, à la suite)', () => {
  const p = L.pioche(ctx());
  it('contient tous les jeux sans statut et pas à toi, sans plafond', () => {
    expect(p.length).toBe(187);
    for (const j of p) {
      expect(L.statutDe(ctx(), j)).toBe('');
      expect(d.dejaAMoi).not.toContain(j.n);
    }
    expect(L.pioche(ctx({})).length).toBe(373 - 10);
  });
  it('ordre : ex-panier Amazon, puis sans zombies ni fantasy, puis avec, puis découvertes', () => {
    const g = (j: (typeof p)[0]) => (L.estDecouverte(j) ? 3 : j.s === 'p' ? 0 : L.a(j.k, 'z') || L.a(j.k, 'f') ? 2 : 1);
    for (let i = 1; i < p.length; i++) {
      const x = p[i - 1], y = p[i];
      expect(g(x) < g(y) || (g(x) === g(y) && (x.t > y.t || (x.t === y.t && (x.y >= y.y || L.noteSur100(x) !== L.noteSur100(y))))), `${x.n} avant ${y.n}`).toBe(true);
    }
    expect(p[0].s).toBe('p');
  });
  it('les découvertes passent après tes jeux', () => {
    const decouverte = { n: 'Jeu Découverte Test', y: 2024, p: 'PS5' as const, g: 'tir', m: 's', t: 3, d: '', src: 'rawg' as const, rawg: { slug: 'x', image: null, captures: [], metacritic: 95, released: null } };
    const dd = { ...d, jeux: [...d.jeux, decouverte] };
    const pp = L.pioche({ donnees: dd, choix: d.mesChoix, maintenant: AVANT });
    expect(pp[pp.length - 1].n).toBe('Jeu Découverte Test');
    expect(L.pioche({ donnees: dd, choix: d.mesChoix, maintenant: AVANT }, 'decouvertes').map((j) => j.n)).toEqual(['Jeu Découverte Test']);
  });
  it('modes : ex-panier Amazon, revoir le panier, filtres', () => {
    const amazon = L.pioche(ctx(), 'amazon');
    expect(amazon.every((j) => j.s === 'p')).toBe(true);
    expect(L.pioche(ctx(), 'panier')).toHaveLength(56);
    expect(L.pioche(ctx(), 'tout', { genre: 'tir' }).every((j) => j.g === 'tir')).toBe(true);
    expect(L.pioche(ctx(), 'tout', { depuis2020: true }).every((j) => j.y >= 2020)).toBe(true);
  });
});

describe('prix', () => {
  it('le prix tapé passe en premier', () => {
    const j = jeu('Atomfall');
    const r = L.prixDe(ctx({ [L.gid(j.n)]: { statut: null, prix: 12 } }), j);
    expect(r.principal).toMatchObject({ prix: 12, source: 'tape' });
    expect(r.autres.length).toBeGreaterThan(0);
  });
  it('sinon le moins cher des sources', () => {
    const r = L.prixDe(ctx(), jeu('Mortal Kombat 1'));
    expect(r.principal).toMatchObject({ prix: 13.42, source: 'alerte' });
    expect(r.autres.map((o) => o.source)).toContain('soldes');
  });
  it('les soldes disparaissent après finLe', () => {
    const j = jeu('Fallout 4');
    expect(L.prixDe(ctx(d.mesChoix, AVANT), j).principal?.source).toBe('soldes');
    const apres = L.prixDe(ctx(d.mesChoix, APRES), j);
    expect([apres.principal, ...apres.autres].some((o) => o?.source === 'soldes')).toBe(false);
    expect(L.soldesActives(d, new Date('2026-12-22T00:58:59Z'))).toBe(true);
    expect(L.soldesActives(d, new Date('2026-12-22T00:59:00Z'))).toBe(false);
  });
});

describe('panier = mes Je veux', () => {
  it('contient exactement les Je veux, triés par prix, inconnus en dernier', () => {
    const l = L.panier(ctx());
    expect(l).toHaveLength(56);
    const prix = l.map((x) => x.prix);
    const connus = prix.filter((x) => x != null) as number[];
    expect(connus).toEqual([...connus].sort((a, b) => a - b));
    expect(prix.slice(connus.length).every((x) => x == null)).toBe(true);
  });
  it('prix cible et priorité', () => {
    const j = jeu('Starfield');
    const c = { ...d.mesChoix, [L.gid(j.n)]: { statut: 'veux' as const, prix: 20, cible: 25, prio: 1 as const } };
    const l = L.panier(ctx(c), 'prio');
    expect(l[0].jeu.n).toBe('Starfield');
    expect(l[0].sousCible).toBe(true);
  });
});

describe('budget', () => {
  it('ne dépasse jamais le budget et n’inclut que des jeux sans statut, voulus ou mis de côté', () => {
    for (const s of L.SOURCES_BUDGET) {
      const r = L.budget(ctx(), 100, s.id);
      expect(r.total).toBeLessThanOrEqual(100);
      expect(Math.round((r.total + r.reste) * 100)).toBe(10000);
      for (const x of r.jeux) expect(['', 'veux', 'plustard']).toContain(L.statutDe(ctx(), x.jeu));
    }
  });
  it('trouve l’optimum exact (comparé à une recherche complète)', () => {
    const c = L.candidatsBudget(ctx(), 'panier').filter((i) => i.valeur > 0).slice(0, 14);
    const noms = new Set(c.map((i) => i.jeu.n));
    const sous = { ...d, jeux: d.jeux.filter((j) => noms.has(j.n)) };
    const cx = { donnees: sous, choix: d.mesChoix, maintenant: AVANT };
    for (const b of [10, 37.5, 60, 123.45]) {
      let best = 0;
      for (let m = 0; m < 1 << c.length; m++) {
        let cout = 0, val = 0;
        c.forEach((it, i) => { if (m & (1 << i)) { cout += Math.round(it.prix * 100); val += it.valeur; } });
        if (cout <= Math.round(b * 100) && val > best) best = val;
      }
      expect(L.budget(cx, b, 'panier').valeur).toBe(best);
    }
  });
  it('valeurs et plafond de 2000 €', () => {
    expect(L.budget(ctx(), 999999, 'tous').budget).toBe(2000);
    const j = jeu('Starfield');
    expect(L.valeurJeu(ctx(), j)).toBe(L.VALEUR_NIVEAU[j.t] + 4 + (j.s === 'p' ? 1 : 0));
  });
});

describe('XP, niveaux et trophées', () => {
  it('XP', () => {
    const j = jeu('Starfield');
    expect(L.xp(ctx({}))).toBe(d.dejaAMoi.length * 10);
    expect(L.xp(ctx({ [L.gid(j.n)]: { statut: 'fini', prix: 9 } }))).toBe(d.dejaAMoi.length * 10 + 10 + 15 + 5);
    expect(L.xp(ctx())).toBe(186 * 10);
  });
  it('niveaux et rangs', () => {
    expect(L.niveau(0)).toBe(1);
    expect(L.niveau(149)).toBe(1);
    expect(L.niveau(150)).toBe(2);
    expect(L.niveau(1860)).toBe(13);
    expect(L.rang(1)).toBe('Recrue');
    expect(L.rang(4)).toBe('Recrue');
    expect(L.rang(5)).toBe('Chasseur de pépites');
    expect(L.rang(13)).toBe('Expert du tri');
    expect(L.rang(20)).toBe('Élite');
    expect(L.rang(42)).toBe('Légende');
  });
  it('trophées', () => {
    const t = Object.fromEntries(L.trophees(ctx()).map((x) => [x.id, x]));
    expect(Object.keys(t)).toHaveLength(15);
    expect(t.premier.debloque && t.commence.debloque && t.exigeant.debloque && t.collection.debloque).toBe(true);
    expect(t.marche.debloque).toBe(false);
    expect(t.centurion.debloque && t.grosse.debloque && t.pitie.debloque).toBe(true);
    expect(t.parfait.debloque).toBe(false);
    expect(t.platine.debloque).toBe(false);
    expect(t.platine.cible).toBe(14);
    expect(t.manette.debloque).toBe(false);
    const vide = Object.fromEntries(L.trophees(ctx({})).map((x) => [x.id, x]));
    expect(vide.collection.debloque).toBe(true);
    expect(vide.exigeant.debloque).toBe(false);
  });
});

describe('profil', () => {
  const p = L.profil(ctx());
  it('taux de oui et genres', () => {
    expect(p.veux).toBe(56);
    expect(p.non).toBe(120);
    expect(p.taux).toBeCloseTo(56 / 176);
    expect(p.genres.reduce((s, g) => s + g.veux, 0)).toBe(56);
    expect(p.genres.reduce((s, g) => s + g.non, 0)).toBe(120);
    for (const g of p.ouiPlus) {
      expect(g.veux + g.non).toBeGreaterThanOrEqual(3);
      expect(g.taux!).toBeGreaterThanOrEqual(p.taux! * 1.25);
    }
    for (const g of p.presqueNon) expect(g.taux!).toBeLessThanOrEqual(p.taux! * 0.6);
  });
  it('stat du genre sur la carte', () => {
    const g = p.genres.find((x) => x.code === 'postapo')!;
    expect(L.statGenreTexte(p, 'postapo')).toBe(`Tes choix · ${g.label} : ${g.veux} / ${g.veux + g.non} gardés`);
  });
  it('textes à copier', () => {
    expect(L.texteClaude(ctx()).trim().endsWith('sans reprendre ceux de ces trois listes.')).toBe(true);
    expect(L.texteJeVeux(ctx())).toContain('Total des prix connus');
  });
  it('export pour Claude : aussi tes choix sur les jeux cachés par le tri (21/12)', () => {
    const cache = { n: 'Jeu Caché Test', y: 2020, p: 'PS5' as const, g: 'inde', m: 's', t: 2, d: '' };
    const c = ctx({ ...d.mesChoix, [L.gid(cache.n)]: { statut: 'non', prix: null } });
    expect(L.texteClaude(c)).not.toContain('Jeu Caché Test');
    const t = L.texteClaude(c, [cache]);
    expect(t.slice(t.indexOf('Ce que je ne veux pas'))).toContain('Jeu Caché Test (2020');
  });
  it('prochain achat : 3 Je veux avec un prix', () => {
    const r = L.prochainAchat(ctx());
    expect(r).toHaveLength(3);
    for (const x of r) expect(L.statutDe(ctx(), x.jeu)).toBe('veux');
    expect(r[0].score).toBeGreaterThanOrEqual(r[1].score);
  });
});

describe('corrections et filtres', () => {
  it('ta correction de genre et de niveau prime, valeurs fausses ignorées', () => {
    const j = jeu('Starfield');
    const id = L.gid(j.n);
    const dd = L.appliquerCorrections(d, { ...d.mesChoix, [id]: { statut: null, corr: { g: 'horreur', t: 0 } } });
    const jc = dd.jeux.find((x) => x.n === j.n)!;
    expect(jc).toMatchObject({ g: 'horreur', t: 0, corr: true });
    expect(L.appliquerCorrections(d, { [id]: { corr: { g: 'nimporte', t: 9 } } }).jeux.find((x) => x.n === j.n)).toMatchObject({ g: j.g, t: j.t });
    expect(L.appliquerCorrections(d, d.mesChoix)).toBe(d);
  });
  it('filtres « très bons » et « sur PS5 »', () => {
    expect(L.pioche(ctx(), 'tout', { top: true }).every((j) => j.t >= 2)).toBe(true);
    expect(L.pioche(ctx(), 'tout', { ps5: true }).every((j) => j.p.includes('PS5'))).toBe(true);
  });
  it('prix par heure', () => {
    expect(L.prixParHeure(30, 12)).toBe(2.5);
    expect(L.prixParHeure(null, 12)).toBeNull();
    expect(L.prixParHeure(30, 0)).toBeNull();
  });
});

describe('outils', () => {
  it('quel jeu jouer : seulement tes jeux à toi, en cours d’abord', () => {
    const gow = jeu('God of War');
    const c = { ...d.mesChoix, [L.gid(gow.n)]: { statut: 'encours' as const } };
    const r = L.quelJeuJouer(ctx(c), { temps: 'soiree', genre: '', avec: '' });
    expect(r[0].jeu.n).toBe('God of War');
    for (const x of r) expect(['encours', 'aie', 'rejouer']).toContain(L.statutDe(ctx(c), x.jeu));
  });
  it('séries regroupées par nom', () => {
    expect(L.cleFranchise('Dying Light 2 Stay Human')).toBe(L.cleFranchise('Dying Light'));
    expect(L.cleFranchise('Far Cry New Dawn')).toBe(L.cleFranchise('Far Cry 5'));
    expect(L.cleFranchise('God of War Ragnarök')).toBe(L.cleFranchise('God of War'));
    expect(L.cleFranchise("Assassin's Creed Mirage")).toBe(L.cleFranchise("Assassin's Creed Shadows"));
    expect(L.cleFranchise('God of War Ragnarök')).not.toBe(L.cleFranchise('Ghost of Tsushima'));
    const f = L.franchises(ctx());
    expect(f.length).toBeGreaterThan(5);
    for (const x of f) expect(x.jeux.length).toBeGreaterThanOrEqual(2);
  });
  it('recommandations expliquées, jamais un jeu déjà trié', () => {
    const r = L.recommandations(ctx(), L.profil(ctx()));
    for (const x of r) { expect(L.statutDe(ctx(), x.jeu)).toBe(''); expect(x.raisons.length).toBeGreaterThan(0); }
  });
  it('export tableur', () => {
    const t = L.texteCSV(ctx());
    expect(t.split('\r\n')).toHaveLength(1 + 186);
    expect(t).toContain('Nom;Année');
  });
});

describe('sauvegarde', () => {
  it('garde les nouveaux champs et refuse les valeurs fausses', async () => {
    const { nettoyer } = await import('../src/sauvegarde');
    const r = nettoyer({ d: { corr: { g: 'tir', t: 2 } }, e: { corr: { g: 'X<script>', t: 7 } }, a: { statut: 'encours', prio: 1, cible: 20, perso: 8, tags: ['Avec Paul'], support: 'physique' }, b: { statut: 'nimporte', prix: -3 }, c: { statut: 'prete' } });
    expect(r.a).toMatchObject({ statut: 'encours', prio: 1, cible: 20, perso: 8, tags: ['Avec Paul'], support: 'physique' });
    expect(r.b).toBeUndefined();
    expect(r.c.statut).toBe('prete');
    expect(r.d.corr).toEqual({ g: 'tir', t: 2 });
    expect(r.e).toBeUndefined();
  });
  it('importe le fichier seulement au premier lancement', () => {
    const s = memoire();
    const a = chargerChoix(s, d.mesChoix);
    expect(a.premierLancement).toBe(true);
    expect(Object.keys(a.choix)).toHaveLength(186);
    const b = chargerChoix(s, { autre: { statut: 'veux', prix: null } });
    expect(b.premierLancement).toBe(false);
    expect(Object.keys(b.choix)).toHaveLength(186);
  });
  it('relit une sauvegarde exportée', () => {
    const r = lireSauvegarde(JSON.stringify(creerSauvegarde(d.mesChoix)));
    expect(Object.keys(r!.choix)).toHaveLength(186);
    expect(lireSauvegarde('pas du json')).toBeNull();
  });
  it('rappel après 14 jours', () => {
    const s = memoire();
    s.setItem(CLE_EXPORT, '2026-12-01T00:00:00Z');
    expect(rappelExport(s, new Date('2026-12-10T00:00:00Z'))).toBe(false);
    expect(rappelExport(s, new Date('2026-12-16T00:00:00Z'))).toBe(true);
  });
});

describe('recherche hors liste et rangées par genre', () => {
  it('jeu de l’index → jeu de l’appli (image remise en entier)', () => {
    const j = L.depuisIndex({ n: 'Jeu Test', y: 2021, p: 'PS5', g: 'tir', m: 's', t: 1, s: 'jeu-test', i: 'games/a/b.jpg', c: 81, e: ['Shooter'] }, 'https://media.rawg.io/media/');
    expect(j.rawg?.image).toBe('https://media.rawg.io/media/games/a/b.jpg');
    expect(j.rawg?.metacritic).toBe(81);
    expect(j.src).toBe('rawg');
  });

  it('genres détaillés : plusieurs par jeu, coop ajoutée, repli sur ta catégorie', () => {
    const base = { n: 'X', y: 2020, p: 'PS5' as const, d: '', t: 1 };
    expect(L.genresDetail({ ...base, g: 'rpg', m: 'sc' }, ['Action', 'RPG'])).toEqual(['action', 'rpg', 'coop']);
    expect(L.genresDetail({ ...base, g: 'course', m: 's' }, [])).toEqual(['course']);
    expect(L.genresDetail({ ...base, g: 'inde', m: 's' }, ['Casual'])).toEqual(['detente']);
  });

  it('recherche par nom : tous les mots, sans accents ni ponctuation', () => {
    expect(L.nomCorrespond('Marvel’s Spider-Man 2', 'spider man')).toBe(true);
    expect(L.nomCorrespond('Pokémon', 'pokemon')).toBe(true);
    expect(L.nomCorrespond('Elden Ring', 'ring zelda')).toBe(false);
    expect(L.nomCorrespond('Elden Ring', '  ')).toBe(false);
  });

  it('jeu ajouté depuis la recherche : sa fiche RAWG est gardée, rien d’autre', () => {
    const j = nettoyerAjout({ n: 'Jeu Test', y: 2021, p: 'PS5', g: 'tir', m: 's', t: 1, rawg: { slug: 'jeu-test', image: 'https://media.rawg.io/media/x.jpg', metacritic: 81, genres: ['Shooter'], pirate: 'x' } });
    expect(j?.rawg).toMatchObject({ slug: 'jeu-test', image: 'https://media.rawg.io/media/x.jpg', metacritic: 81, genres: ['Shooter'] });
    expect(j?.rawg).not.toHaveProperty('pirate');
    expect(nettoyerAjout({ n: 'Autre', rawg: { slug: 'a', image: 'https://exemple.com/x.jpg' } })?.rawg?.image).toBeNull();
  });
});
