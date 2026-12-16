import { describe, expect, it } from 'vitest';
import brut from '../data/jeux-ps5-donnees.json';
import type { Donnees, MesChoix } from '../src/types';
import * as L from '../src/logique';
import { chargerChoix, lireSauvegarde, creerSauvegarde, rappelExport, CLE_EXPORT, type Stockage } from '../src/sauvegarde';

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
  it('onglets', () => {
    const c = L.compteurs(ctx());
    // 3 jeux marqués « veux » sont dans dejaAMoi : ils comptent comme « aie »
    expect(c.veux).toBe(56);
    expect(c.aie).toBe(10);
    expect(c.non).toBe(120);
    expect(c.aie).toBe(d.jeux.filter((j) => ['aie', 'fini'].includes(L.statutDe(ctx(), j))).length);
    expect(c.trier).toBe(L.pioche(ctx()).length);
  });
});

describe('pioche', () => {
  const p = L.pioche(ctx());
  it('ne contient que des jeux sans statut, pas possédés, qui remplissent une condition', () => {
    for (const j of p) {
      expect(L.statutDe(ctx(), j)).toBe('');
      expect(d.dejaAMoi).not.toContain(j.n);
      const zf = L.a(j.k, 'z') || L.a(j.k, 'f');
      expect(j.s === 'p' || j.t >= 2 || (j.t >= 1 && !zf) || (j.t === -1 && j.y >= 2026)).toBe(true);
    }
    const hors = d.jeux.filter((j) => !p.includes(j) && L.eligiblePioche(ctx(), j));
    expect(hors).toEqual([]);
    expect(p.length).toBe(181);
  });
  it('ordre : panier, puis sans z/f, puis z/f ; t, y, nom', () => {
    const g = (j: (typeof p)[0]) => (j.s === 'p' ? 0 : L.a(j.k, 'z') || L.a(j.k, 'f') ? 2 : 1);
    for (let i = 1; i < p.length; i++) {
      const x = p[i - 1], y = p[i];
      const cle = (j: typeof x) => [g(j), -j.t, -j.y];
      const [a1, a2, a3] = cle(x), [b1, b2, b3] = cle(y);
      const ok = a1 < b1 || (a1 === b1 && (a2 < b2 || (a2 === b2 && (a3 < b3 || (a3 === b3 && L.compareNom(x.n, y.n) <= 0)))));
      expect(ok, `${x.n} avant ${y.n}`).toBe(true);
    }
    expect(p[0].s).toBe('p');
  });
  it('200 jeux maximum', () => {
    const vide = L.pioche(ctx({}));
    expect(L.PIOCHE_MAX).toBe(200);
    expect(vide.length).toBeLessThanOrEqual(200);
    expect(d.jeux.filter((j) => L.eligiblePioche(ctx({}), j)).length).toBeGreaterThan(200);
    expect(vide).toHaveLength(200);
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
    const j = jeu('Mortal Kombat 1');
    const r = L.prixDe(ctx(), j);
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

describe('panier', () => {
  it('un jeu écarté, possédé ou fini passe en Retirer', () => {
    const v = L.verdictsPanier(ctx());
    expect(v).toHaveLength(47);
    for (const x of v) {
      const st = x.jeu ? L.statutDe(ctx(), x.jeu) : '';
      if (['non', 'aie', 'fini'].includes(st)) expect(x.verdict).toBe('r');
      else expect(x.verdict).toBe(x.ligne.v);
    }
    const j = jeu('Metro Exodus');
    const v2 = L.verdictsPanier(ctx({ [L.gid(j.n)]: { statut: 'non' } })).find((x) => x.ligne.n === j.n)!;
    if (v2) expect(v2.verdict).toBe('r');
  });
  it('trié par prix croissant, inconnus en dernier', () => {
    const p = L.verdictsPanier(ctx()).map((x) => x.ligne.p);
    const connus = p.filter((x) => x != null) as number[];
    expect(connus).toEqual([...connus].sort((a, b) => a - b));
    expect(p.slice(connus.length).every((x) => x == null)).toBe(true);
  });
});

describe('budget', () => {
  it('ne dépasse jamais le budget et exclut aie, fini, non, sans prix', () => {
    for (const s of L.SOURCES_BUDGET) {
      const r = L.budget(ctx(), 100, s.id);
      expect(r.total).toBeLessThanOrEqual(100);
      expect(Math.round((r.total + r.reste) * 100)).toBe(10000);
      for (const x of r.jeux) expect(['', 'veux']).toContain(L.statutDe(ctx(), x.jeu));
    }
  });
  it('trouve l’optimum exact (comparé à une recherche complète)', () => {
    const c = L.candidatsBudget(ctx(), 'veux').filter((i) => i.valeur > 0).slice(0, 14);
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
      expect(L.budget(cx, b, 'veux').valeur).toBe(best);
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
    expect(Object.keys(t)).toHaveLength(13);
    expect(t.premier.debloque && t.commence.debloque && t.exigeant.debloque && t.collection.debloque).toBe(true);
    expect(t.marche.debloque).toBe(false);
    expect(t.centurion.debloque && t.grosse.debloque && t.pitie.debloque).toBe(true);
    expect(t.parfait.debloque).toBe(false);
    expect(t.platine.debloque).toBe(false);
    expect(t.platine.cible).toBe(12);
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
  it('prochain achat : 3 Je veux avec un prix', () => {
    const r = L.prochainAchat(ctx());
    expect(r).toHaveLength(3);
    for (const x of r) expect(L.statutDe(ctx(), x.jeu)).toBe('veux');
    expect(r[0].score).toBeGreaterThanOrEqual(r[1].score);
  });
});

describe('sauvegarde', () => {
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
