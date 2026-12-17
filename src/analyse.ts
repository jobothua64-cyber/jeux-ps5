/**
 * Analyses de ta collection (v4) : tout est calculé dans l'appareil, à partir de tes choix
 * et des données RAWG. Rien n'est inventé : une donnée absente reste absente.
 */
import type { Choix, InfoRawg, Jeu, Statut } from './types';
import type { NomIcone } from './icones';
import { aTrier, compareNom, estPossede, gid, noteSur100, prixNombre, statutDe, STATUTS, type Contexte, type Profil } from './logique';

export type Info = (j: Jeu) => InfoRawg | undefined;
const JOUR = 86400000;
const arr = (n: number) => Math.round(n * 100) / 100;
const joursDepuis = (d: string | null | undefined, m: Date) => (d ? Math.floor((m.getTime() - Date.parse(d)) / JOUR) : null);
const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ch = (ctx: Contexte, j: Jeu): Choix => ctx.choix[gid(j.n)] ?? {};
const note = (j: Jeu, info: Info) => noteSur100({ ...j, rawg: info(j) ?? j.rawg });

/* ---------- Ambiances ---------- */

export const HUMEURS = [
  { id: 'detente', label: 'Détente', icone: 'feuille', genres: ['course', 'inde', 'coop'] },
  { id: 'intense', label: 'Intense', icone: 'flamme', genres: ['tir', 'course', 'aventure'] },
  { id: 'histoire', label: 'Histoire', icone: 'livre', genres: ['aventure', 'rpg', 'sf'] },
  { id: 'rire', label: 'Rigoler', icone: 'rire', genres: ['coop', 'inde'] },
  { id: 'frissons', label: 'Frissons', icone: 'fantome', genres: ['horreur', 'postapo'] },
  { id: 'reflexion', label: 'Réfléchir', icone: 'ampoule', genres: ['inde', 'rpg'] },
] as const satisfies readonly { id: string; label: string; icone: NomIcone; genres: readonly string[] }[];

/** 2 = tu as noté cette ambiance sur le jeu, 1 = son genre s'y prête (approché), 0 = non. */
export function collerHumeur(j: Jeu, c: Choix, h: string): 0 | 1 | 2 {
  if (c.humeurs?.includes(h)) return 2;
  const def = HUMEURS.find((x) => x.id === h);
  return def && (def.genres as readonly string[]).includes(j.g) ? 1 : 0;
}

/* ---------- Dernière activité ---------- */

export function derniereActivite(c: Choix): string | null {
  const d = [c.maj, c.debut, c.sessions?.[c.sessions.length - 1]?.[0]].filter(Boolean) as string[];
  return d.length ? d.sort().at(-1)! : null;
}

/* ---------- Conseils de la semaine ---------- */

export interface Conseil { id: string; icone: NomIcone; titre: string; detail: string; jeux: Jeu[]; ton: 'alerte' | 'info' | 'bien' }

export function conseils(ctx: Contexte, info: Info): Conseil[] {
  const m = ctx.maintenant;
  const jeux = ctx.donnees.jeux;
  const st = new Map(jeux.map((j) => [j, statutDe(ctx, j)]));
  const de = (s: Statut) => jeux.filter((j) => st.get(j) === s);
  const out: Conseil[] = [];
  const add = (c: Conseil) => { if (c.jeux.length) out.push(c); };

  const enCours = de('encours');
  const actifs = enCours.filter((j) => !ch(ctx, j).pause);
  add({ id: 'oublies', icone: 'boite', ton: 'alerte', titre: 'Achetés, jamais lancés', detail: 'Achetés il y a plus de 30 jours, toujours pas commencés.', jeux: de('aie').filter((j) => (joursDepuis(ch(ctx, j).achat?.[0], m) ?? -1) >= 30) });
  add({ id: 'trainent', icone: 'sablier', ton: 'info', titre: 'En cours… depuis longtemps', detail: 'Rien de noté depuis 45 jours : on reprend ou on met en pause ?', jeux: actifs.filter((j) => (joursDepuis(derniereActivite(ch(ctx, j)), m) ?? 0) >= 45) });
  if (actifs.length > 4) add({ id: 'surcharge', icone: 'pile', ton: 'alerte', titre: `${actifs.length} jeux en cours en même temps`, detail: 'Au-delà de 4, on finit moins. Mets-en quelques-uns en pause.', jeux: actifs });
  add({ id: 'pause', icone: 'pause', ton: 'info', titre: 'En pause', detail: 'À reprendre quand tu veux.', jeux: enCours.filter((j) => ch(ctx, j).pause) });
  add({ id: 'reprendre', icone: 'reprendre', ton: 'info', titre: 'Abandonnés qui méritent une 2e chance', detail: 'Tu les avais bien notés, ou ils sont très bons.', jeux: de('abandon').filter((j) => (ch(ctx, j).perso ?? 0) >= 7 || j.t >= 2) });
  add({ id: 'cible', icone: 'cible', ton: 'bien', titre: 'Sous ton prix cible', detail: 'Le prix connu est sous le prix que tu t’es fixé.', jeux: de('veux').filter((j) => { const c = ch(ctx, j); const p = prixNombre(ctx, j); return c.cible != null && p != null && p <= c.cible; }) });
  add({ id: 'sorties', icone: 'calendrier', ton: 'info', titre: 'Sortent dans moins de 30 jours', detail: 'Dans ton panier, date RAWG.', jeux: de('veux').filter((j) => { const r = info(j)?.released; if (!r) return false; const d = (Date.parse(r) - m.getTime()) / JOUR; return d >= 0 && d <= 30; }) });
  add({ id: 'prets', icone: 'echange', ton: 'alerte', titre: 'Prêtés depuis plus de 30 jours', detail: 'Pense à les récupérer.', jeux: de('prete').filter((j) => (joursDepuis(ch(ctx, j).pretLe, m) ?? 0) > 30) });
  add({ id: 'incoherents', icone: 'alerte', ton: 'alerte', titre: 'Fiches qui se contredisent', detail: 'Fini mais avancement sous 100 %, ou heures notées sur un jeu qui n’est pas à toi.', jeux: jeux.filter((j) => { const c = ch(ctx, j); const s = st.get(j)!; return (s === 'fini' && c.avance != null && c.avance < 100) || (!!c.heures && !estPossede(s)); }) });
  add({ id: 'sansprix', icone: 'recu', ton: 'info', titre: 'Achats sans prix', detail: 'Ajoute le prix payé pour des bilans justes.', jeux: jeux.filter((j) => estPossede(st.get(j)!) && ch(ctx, j).achat && ch(ctx, j).achat![1] == null) });
  add({ id: 'annonce', icone: 'etiquette', ton: 'info', titre: 'À vendre sans prix', detail: 'Fixe ton prix de revente.', jeux: de('vendre').filter((j) => ch(ctx, j).revente == null) });
  add({ id: 'noter', icone: 'etoile', ton: 'info', titre: 'Finis sans ta note', detail: 'Ta note aide les conseils et le musée.', jeux: de('fini').filter((j) => !ch(ctx, j).perso) });
  const mois = m.toISOString().slice(0, 7);
  add({ id: 'bravo', icone: 'trophee', ton: 'bien', titre: 'Finis ce mois-ci', detail: 'Bien joué.', jeux: jeux.filter((j) => ch(ctx, j).fin?.startsWith(mois)) });
  const ordre = { alerte: 0, info: 1, bien: 2 };
  return out.sort((x, y) => ordre[x.ton] - ordre[y.ton]);
}

/* ---------- Temps ---------- */

/** Heures restantes d'un jeu : durée RAWG × (1 − avancement), sinon durée − heures jouées. */
export function heuresRestantes(j: Jeu, c: Choix, info: Info): number | null {
  const d = info(j)?.duree;
  if (!d) return null;
  if (c.avance != null && c.avance > 0) return Math.max(0, Math.round(d * (1 - c.avance / 100)));
  return Math.max(0, d - (c.heures ?? 0));
}

export function tempsPile(ctx: Contexte, info: Info, hSemaine: number) {
  const pile = ctx.donnees.jeux.filter((j) => ['aie', 'encours', 'rejouer'].includes(statutDe(ctx, j)));
  const l = pile.map((j) => ({ jeu: j, h: heuresRestantes(j, ch(ctx, j), info) }));
  const connus = l.filter((x) => x.h != null) as { jeu: Jeu; h: number }[];
  const total = connus.reduce((t, x) => t + x.h, 0);
  // Capacité : les plus courts d'abord, sur 3 mois
  const capa = hSemaine * 13;
  let cumul = 0;
  const finissables = [...connus].sort((a, b) => a.h - b.h).filter((x) => (cumul += x.h) <= capa);
  return { pile: pile.length, total, sansDuree: l.length - connus.length, semaines: hSemaine > 0 ? Math.ceil(total / hSemaine) : null, finissables3Mois: finissables.length };
}

/** Rythme sur les derniers mois (dates d'achat et de fin notées). */
export function rythme(ctx: Contexte, mois = 6) {
  const depuis = new Date(ctx.maintenant);
  depuis.setMonth(depuis.getMonth() - mois);
  const d = depuis.toISOString();
  const v = Object.values(ctx.choix);
  const achats = v.filter((c) => c.achat && c.achat[0] >= d).length;
  const fins = v.filter((c) => c.fin && c.fin >= d).length;
  const pasCommences = ctx.donnees.jeux.filter((j) => statutDe(ctx, j) === 'aie').length;
  const achatsParMois = arr(achats / mois);
  const finsParMois = arr(fins / mois);
  return {
    mois, achats, fins, achatsParMois, finsParMois, pasCommences,
    /** Mois qu'il faudrait pour finir tes jeux pas commencés à ton rythme */
    saturation: finsParMois > 0 ? Math.ceil(pasCommences / finsParMois) : null,
    tendance: achatsParMois > finsParMois ? 'pile qui monte' : achatsParMois < finsParMois ? 'pile qui baisse' : 'pile stable',
  };
}

export function projection(ctx: Contexte, r: ReturnType<typeof rythme>, moisPlus: number) {
  const possedes = ctx.donnees.jeux.filter((j) => estPossede(statutDe(ctx, j))).length;
  const finis = ctx.donnees.jeux.filter((j) => statutDe(ctx, j) === 'fini').length;
  return { possedes: Math.round(possedes + r.achatsParMois * moisPlus), finis: Math.round(finis + r.finsParMois * moisPlus), pasCommences: Math.max(0, Math.round(r.pasCommences + (r.achatsParMois - r.finsParMois) * moisPlus)) };
}

/* ---------- Sessions ---------- */

export function statsSessions(c: Choix) {
  const s = c.sessions ?? [];
  const minutes = s.reduce((t, x) => t + x[1], 0);
  const humeurs = s.map((x) => x[2]).filter((x): x is number => x != null);
  return {
    n: s.length,
    minutes,
    moyenne: s.length ? Math.round(minutes / s.length) : 0,
    ressenti: humeurs.length ? arr(humeurs.reduce((t, x) => t + x, 0) / humeurs.length) : null,
    progression: s.filter((x) => x[3] != null).map((x) => [x[0], x[3]] as [string, number]),
    derniere: s.at(-1)?.[0] ?? null,
  };
}

/* ---------- Argent ---------- */

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function argent(ctx: Contexte) {
  const jeux = ctx.donnees.jeux;
  const achetes = jeux.map((j) => ({ jeu: j, c: ch(ctx, j) })).filter((x) => x.c.achat);
  const paye = (c: Choix) => (c.achat?.[1] ?? 0) + (c.frais ?? 0);
  const total = arr(achetes.reduce((t, x) => t + paye(x.c), 0));
  const revendu = arr(jeux.reduce((t, j) => t + (ch(ctx, j).vendu?.[1] ?? 0), 0));
  const dormants = achetes.filter((x) => ['aie', 'abandon'].includes(statutDe(ctx, x.jeu)));
  // Économies : prix payé comparé au plus haut prix que tu avais noté avant l'achat
  const economies = achetes
    .map(({ jeu, c }) => {
      const p = c.achat?.[1];
      const avant = (c.prixVus ?? []).filter(([d]) => d <= (c.achat?.[0] ?? '')).map(([, v]) => v);
      const ref = avant.length ? Math.max(...avant) : null;
      return p != null && ref != null && ref > p ? { jeu, gain: arr(ref - p), ref, p } : null;
    })
    .filter(Boolean) as { jeu: Jeu; gain: number; ref: number; p: number }[];
  // 12 derniers mois
  const parMois: { label: string; n: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(ctx.maintenant.getFullYear(), ctx.maintenant.getMonth() - i, 1);
    const cle = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    parMois.push({ label: `${MOIS_COURTS[d.getMonth()]}${d.getMonth() === 0 || i === 11 ? ` ${String(d.getFullYear()).slice(2)}` : ''}`, n: Math.round(achetes.filter((x) => x.c.achat![0].slice(0, 7) === cle).reduce((t, x) => t + paye(x.c), 0)) });
  }
  const parGenre = new Map<string, { euros: number; heures: number; n: number }>();
  for (const { jeu, c } of achetes) {
    const g = parGenre.get(jeu.g) ?? { euros: 0, heures: 0, n: 0 };
    g.euros += paye(c); g.n++;
    if (c.heures && c.achat?.[1] != null) g.heures += c.heures;
    parGenre.set(jeu.g, g);
  }
  const saisons = { Hiver: 0, Printemps: 0, Été: 0, Automne: 0 };
  for (const { c } of achetes) {
    const mo = Number(c.achat![0].slice(5, 7));
    saisons[mo <= 2 || mo === 12 ? 'Hiver' : mo <= 5 ? 'Printemps' : mo <= 8 ? 'Été' : 'Automne'] += paye(c);
  }
  const aVendre = jeux.filter((j) => statutDe(ctx, j) === 'vendre');
  const origines = new Map<string, number>();
  for (const j of jeux) { const o = ch(ctx, j).origine; if (o) origines.set(o, (origines.get(o) ?? 0) + 1); }
  return {
    total, revendu, net: arr(total - revendu), nbAchats: achetes.length, sansPrix: achetes.filter((x) => x.c.achat![1] == null).length,
    dormant: arr(dormants.reduce((t, x) => t + paye(x.c), 0)), nbDormants: dormants.length,
    economies: arr(economies.reduce((t, x) => t + x.gain, 0)), detailEconomies: economies.sort((a, b) => b.gain - a.gain),
    parMois,
    parGenre: [...parGenre.entries()].map(([g, v]) => ({ label: ctx.donnees.genres[g] ?? g, euros: Math.round(v.euros), n: v.n, parHeure: v.heures ? arr(v.euros / v.heures) : null })).sort((a, b) => b.euros - a.euros),
    saisons: Object.entries(saisons).map(([label, n]) => ({ label, n: Math.round(n) })),
    revente: { jeux: aVendre, total: arr(aVendre.reduce((t, j) => t + (ch(ctx, j).revente ?? 0), 0)), sansPrix: aVendre.filter((j) => ch(ctx, j).revente == null).length },
    origines: [...origines.entries()].map(([k, n]) => ({ label: ORIGINES[k as keyof typeof ORIGINES] ?? k, n })),
  };
}

export const ORIGINES = { achat: 'Acheté neuf', occasion: 'Occasion', cadeau: 'Cadeau', psplus: 'PS Plus', gratuit: 'Gratuit' } as const;

/** Défi « zéro achat » : jours tenus et estimation de l'argent pas dépensé. */
export function zeroAchat(ctx: Contexte, debut: string) {
  const d0 = Date.parse(debut);
  const v = Object.values(ctx.choix);
  const depuis = v.filter((c) => c.achat && Date.parse(c.achat[0]) >= d0);
  const avant6 = new Date(d0); avant6.setMonth(avant6.getMonth() - 6);
  const avant = v.filter((c) => c.achat && Date.parse(c.achat[0]) < d0 && Date.parse(c.achat[0]) >= avant6.getTime());
  const moyenneMois = arr(avant.reduce((t, c) => t + (c.achat![1] ?? 0), 0) / 6);
  const jours = Math.max(0, Math.floor((ctx.maintenant.getTime() - d0) / JOUR));
  const depense = arr(depuis.reduce((t, c) => t + (c.achat![1] ?? 0), 0));
  return { jours, achats: depuis.length, depense, moyenneMois, evite: Math.max(0, arr((moyenneMois * jours) / 30 - depense)) };
}

/* ---------- Records ---------- */

export function records(ctx: Contexte, info: Info) {
  const miens = ctx.donnees.jeux.filter((j) => estPossede(statutDe(ctx, j))).map((j) => ({ j, c: ch(ctx, j) }));
  const max = <T,>(l: T[], f: (x: T) => number | null | undefined) => l.filter((x) => f(x) != null).sort((a, b) => f(b)! - f(a)!)[0];
  const min = <T,>(l: T[], f: (x: T) => number | null | undefined) => l.filter((x) => f(x) != null).sort((a, b) => f(a)! - f(b)!)[0];
  const r: { titre: string; jeu: Jeu; valeur: string }[] = [];
  const push = (titre: string, x: { j: Jeu } | undefined, valeur: (x: { j: Jeu; c: Choix }) => string) => { if (x) r.push({ titre, jeu: x.j, valeur: valeur(x as { j: Jeu; c: Choix }) }); };
  push('Le plus joué', max(miens, (x) => x.c.heures || null), (x) => `${x.c.heures} h`);
  push('Le plus cher', max(miens, (x) => x.c.achat?.[1] || null), (x) => `${x.c.achat![1]} €`);
  push('Le moins cher (payant)', min(miens, (x) => x.c.achat?.[1] || null), (x) => `${x.c.achat![1]} €`);
  push('Meilleur prix par heure', min(miens, (x) => (x.c.heures && x.c.achat?.[1] ? x.c.achat[1] / x.c.heures : null)), (x) => `${arr(x.c.achat![1]! / x.c.heures!)} €/h`);
  push('Ta meilleure note', max(miens, (x) => x.c.perso), (x) => `${x.c.perso}/10`);
  push('Le plus ancien', min(miens, (x) => x.j.y || null), (x) => String(x.j.y));
  push('Le mieux noté par la presse', max(miens, (x) => note(x.j, info) || null), (x) => `${Math.round(note(x.j, info))}/100`);
  push('Le plus long (RAWG)', max(miens, (x) => info(x.j)?.duree), (x) => `${info(x.j)!.duree} h`);
  push('Le plus de sessions', max(miens, (x) => x.c.sessions?.length || null), (x) => `${x.c.sessions!.length} sessions`);
  return r;
}

/* ---------- Goûts ---------- */

const aime = (ctx: Contexte, j: Jeu) => { const s = statutDe(ctx, j); return s === 'veux' || estPossede(s); };

/** Genres où tu n'as (presque) rien, alors que les découvertes en ont de très bons. */
export function anglesMorts(ctx: Contexte, info: Info) {
  return Object.entries(ctx.donnees.genres)
    .map(([g, label]) => {
      const miens = ctx.donnees.jeux.filter((j) => j.g === g && aime(ctx, j)).length;
      const bons = ctx.donnees.jeux.filter((j) => j.g === g && aTrier(ctx, j) && note(j, info) >= 80).sort((a, b) => note(b, info) - note(a, info));
      return { g, label, miens, bons: bons.length, exemples: bons.slice(0, 8) };
    })
    .filter((x) => x.bons >= 3)
    .sort((a, b) => a.miens - b.miens || b.bons - a.bons)
    .slice(0, 3);
}

/** Jeux où ta note et celle de la presse/joueurs s'écartent le plus. */
export function divergences(ctx: Contexte, info: Info) {
  const l = ctx.donnees.jeux
    .map((j) => ({ jeu: j, perso: ch(ctx, j).perso ?? null, n: note(j, info) }))
    .filter((x) => x.perso && x.n > 0)
    .map((x) => ({ ...x, ecart: Math.round(x.perso! * 10 - x.n) }));
  return { plus: l.filter((x) => x.ecart >= 10).sort((a, b) => b.ecart - a.ecart).slice(0, 5), moins: l.filter((x) => x.ecart <= -10).sort((a, b) => a.ecart - b.ecart).slice(0, 5), n: l.length };
}

/** Studios de tes jeux (RAWG), les plus présents et les mieux notés par toi. */
export function studios(ctx: Contexte, info: Info) {
  const m = new Map<string, { jeux: Jeu[]; notes: number[] }>();
  for (const j of ctx.donnees.jeux) {
    if (!aime(ctx, j)) continue;
    for (const d of info(j)?.devs ?? []) {
      const e = m.get(d) ?? { jeux: [], notes: [] };
      e.jeux.push(j);
      const p = ch(ctx, j).perso;
      if (p) e.notes.push(p);
      m.set(d, e);
    }
  }
  return [...m.entries()]
    .map(([nom, e]) => ({ nom, jeux: e.jeux, moyenne: e.notes.length ? arr(e.notes.reduce((t, x) => t + x, 0) / e.notes.length) : null }))
    .filter((x) => x.jeux.length >= 2)
    .sort((a, b) => b.jeux.length - a.jeux.length || (b.moyenne ?? 0) - (a.moyenne ?? 0))
    .slice(0, 10);
}

/** Tes jeux PS4 contre tes jeux PS5. */
export function ps4ps5(ctx: Contexte, info: Info) {
  const bloc = (f: (j: Jeu) => boolean) => {
    const l = ctx.donnees.jeux.filter((j) => aime(ctx, j) && f(j));
    const notes = l.map((j) => note(j, info)).filter((x) => x > 0);
    const genres = new Map<string, number>();
    for (const j of l) genres.set(j.g, (genres.get(j.g) ?? 0) + 1);
    const top = [...genres.entries()].sort((a, b) => b[1] - a[1])[0];
    return { n: l.length, note: notes.length ? Math.round(notes.reduce((t, x) => t + x, 0) / notes.length) : null, annee: l.length ? Math.round(l.reduce((t, j) => t + (j.y || 0), 0) / l.filter((j) => j.y).length || 0) : null, genre: top ? ctx.donnees.genres[top[0]] : null };
  };
  return { ps4: bloc((j) => j.p === 'PS4'), ps5: bloc((j) => j.p !== 'PS4') };
}

/** Variété : genres touchés et part du genre dominant (tes jeux gardés). */
export function variete(ctx: Contexte) {
  const l = ctx.donnees.jeux.filter((j) => aime(ctx, j));
  const m = new Map<string, number>();
  for (const j of l) m.set(j.g, (m.get(j.g) ?? 0) + 1);
  const tri = [...m.entries()].sort((a, b) => b[1] - a[1]);
  return {
    total: Object.keys(ctx.donnees.genres).length,
    touches: m.size,
    dominant: tri[0] ? { label: ctx.donnees.genres[tri[0][0]], part: l.length ? tri[0][1] / l.length : 0 } : null,
    axes: Object.entries(ctx.donnees.genres).map(([g, label]) => ({ label, n: m.get(g) ?? 0 })),
  };
}

/* ---------- Découvrir ---------- */

const bonsATrier = (ctx: Contexte, info: Info, seuil = 80) => ctx.donnees.jeux.filter((j) => aTrier(ctx, j) && note(j, info) >= seuil);

/** Jeu mystère : un très bon jeu pas encore trié, choisi au hasard (graine). */
export function mystere(ctx: Contexte, info: Info, graine: number): Jeu | null {
  const l = bonsATrier(ctx, info).sort((a, b) => compareNom(a.n, b.n));
  return l.length ? l[Math.abs(Math.floor(graine)) % l.length] : null;
}

/** Le contraire de tes goûts : très bien notés dans les genres que tu écartes le plus. */
export function contraire(ctx: Contexte, info: Info, p: Profil) {
  const genres = (p.presqueNon.length ? p.presqueNon : [...p.genres].filter((g) => g.taux != null).sort((a, b) => a.taux! - b.taux!).slice(0, 2)).map((g) => g.code);
  return {
    genres: genres.map((g) => ctx.donnees.genres[g]),
    jeux: bonsATrier(ctx, info, 85).filter((j) => genres.includes(j.g)).sort((a, b) => note(b, info) - note(a, info)).slice(0, 12),
  };
}

/** Passerelle : jeux qui ont quelque chose de chacun des deux jeux choisis. */
export function passerelle(ctx: Contexte, info: Info, x: Jeu, y: Jeu) {
  const traits = (j: Jeu) => new Set([`g:${j.g}`, ...(info(j)?.genres ?? []).map((g) => `r:${g}`), ...(/[lc]/.test(j.m) ? ['coop'] : []), ...(j.m.includes('s') ? ['solo'] : [])]);
  const tx = traits(x), ty = traits(y);
  return ctx.donnees.jeux
    .filter((j) => j.n !== x.n && j.n !== y.n && aTrier(ctx, j))
    .map((j) => {
      const t = traits(j);
      const ax = [...t].filter((k) => tx.has(k) && k !== 'solo').length;
      const ay = [...t].filter((k) => ty.has(k) && k !== 'solo').length;
      return { j, ax, ay, s: Math.min(ax, ay) * 3 + ax + ay + note(j, info) / 40 };
    })
    .filter((v) => v.ax > 0 && v.ay > 0)
    .sort((a, b) => b.s - a.s || compareNom(a.j.n, b.j.n))
    .slice(0, 10)
    .map((v) => v.j);
}

/** Jeux courts (durée RAWG) : à trier, ou à toi pas finis. */
export function courts(ctx: Contexte, info: Info, maxH: number, aMoi: boolean) {
  return ctx.donnees.jeux
    .filter((j) => { const d = info(j)?.duree; return d != null && d > 0 && d <= maxH; })
    .filter((j) => (aMoi ? ['aie', 'rejouer'].includes(statutDe(ctx, j)) : aTrier(ctx, j) && note(j, info) >= 75))
    .sort((a, b) => note(b, info) - note(a, info))
    .slice(0, 20);
}

/** Parcours en 3 jeux d'un genre : un court, un moyen, un long. */
export function parcours(ctx: Contexte, info: Info, genre: string) {
  const l = ctx.donnees.jeux.filter((j) => j.g === genre && (aTrier(ctx, j) || statutDe(ctx, j) === 'aie') && note(j, info) >= 75 && info(j)?.duree);
  const best = (f: (h: number) => boolean) => l.filter((j) => f(info(j)!.duree!)).sort((a, b) => note(b, info) - note(a, info))[0] ?? null;
  return [
    { etape: 'Pour commencer (moins de 10 h)', jeu: best((h) => h < 10) },
    { etape: 'Ensuite (10 à 25 h)', jeu: best((h) => h >= 10 && h <= 25) },
    { etape: 'Le gros morceau (plus de 25 h)', jeu: best((h) => h > 25) },
  ];
}

/* ---------- Avis sur un jeu à acheter (pas de pourcentage) ---------- */

export interface Verdict { mot: 'Fonce' | 'Attends' | 'Passe' | 'À voir'; raisons: string[] }

export function verdict(ctx: Contexte, j: Jeu, info: Info, p: Profil): Verdict | null {
  const s = statutDe(ctx, j);
  if (estPossede(s)) return null;
  const c = ch(ctx, j);
  const raisons: string[] = [];
  let pts = 0;
  let attendre = false;
  const g = p.genres.find((x) => x.code === j.g);
  if (g && g.veux + g.non >= 3 && g.taux != null && p.taux != null) {
    if (g.taux >= p.taux) { pts++; raisons.push(`Tu gardes ${g.veux} ${g.label} sur ${g.veux + g.non}`); }
    else { pts--; raisons.push(`Tu écartes souvent ce genre (${g.veux} gardés sur ${g.veux + g.non})`); }
  }
  if (j.t === 3) { pts += 2; raisons.push('Incontournable'); } else if (j.t === 2) pts++; else if (j.t === 0 || j.t === -2) pts--;
  const n = note(j, info);
  if (n >= 85) { pts++; raisons.push(`Note ${Math.round(n)}/100 (RAWG)`); } else if (n > 0 && n < 70) { pts--; raisons.push(`Note moyenne : ${Math.round(n)}/100 (RAWG)`); }
  const prix = prixNombre(ctx, j);
  if (prix != null && c.cible != null) {
    if (prix <= c.cible) { pts += 2; raisons.push(`Sous ton prix cible (${c.cible} €)`); }
    else { attendre = true; raisons.push(`${arr(prix - c.cible)} € au-dessus de ta cible`); }
  }
  const vus = (c.prixVus ?? []).map(([, v]) => v);
  if (prix != null && vus.length && Math.min(...vus) <= prix * 0.85) { attendre = true; raisons.push(`Déjà vu à ${Math.min(...vus)} € : il redescendra sûrement`); }
  const sortie = info(j)?.released;
  if (sortie && Date.parse(sortie) > ctx.maintenant.getTime()) { attendre = true; raisons.push(`Pas encore sorti (${new Date(sortie).toLocaleDateString('fr-FR')}, RAWG)`); }
  const pile = ctx.donnees.jeux.filter((x) => statutDe(ctx, x) === 'aie').length;
  if (pile >= 10) { pts--; raisons.push(`Tu as déjà ${pile} jeux pas commencés`); }
  const mot: Verdict['mot'] = attendre && pts >= 0 ? 'Attends' : pts >= 3 ? 'Fonce' : pts <= -1 ? 'Passe' : 'À voir';
  return { mot, raisons: raisons.slice(0, 4) };
}

/* ---------- Recherche en phrase ---------- */

export interface Requete {
  plateforme?: 'PS4' | 'PS5';
  prixMax?: number;
  dureeMax?: number;
  dureeMin?: number;
  statuts?: (Statut | 'amoi' | 'atrier')[];
  genre?: string;
  avec?: 'solo' | 'coop';
  anneeMin?: number;
  anneeMax?: number;
  noteMin?: number;
  installe?: boolean;
  mots: string[];
  compris: string[];
}

const VIDES = new Set(['mes', 'les', 'des', 'jeux', 'jeu', 'de', 'du', 'a', 'et', 'en', 'sur', 'la', 'le', 'un', 'une', 'qui', 'que', 'j', 'ai', 'je', 'avec', 'pour', 'mon', 'ma', 'sont', 'est', 'euros', 'euro', 'e', 'h', 'heures', 'heure']);

export function lireRequete(q: string, genres: Record<string, string>): Requete {
  let t = ` ${norm(q).replace(/[’']/g, ' ').replace(/€/g, ' euros ')} `;
  const r: Requete = { mots: [], compris: [] };
  const prend = (re: RegExp, f: (m: RegExpMatchArray) => void) => { const m = t.match(re); if (m) { f(m); t = t.replace(re, ' '); } };
  prend(/\b(?:sous|moins de|max|maxi|<)\s*(\d+)\s*(?:h|heures?)\b/, (m) => { r.dureeMax = +m[1]; r.compris.push(`≤ ${m[1]} h`); });
  prend(/\b(?:plus de|au moins|>)\s*(\d+)\s*(?:h|heures?)\b/, (m) => { r.dureeMin = +m[1]; r.compris.push(`≥ ${m[1]} h`); });
  prend(/\b(?:sous|moins de|max|maxi|<|a)\s*(\d+(?:[.,]\d+)?)\s*(?:euros?|e)\b/, (m) => { r.prixMax = +m[1].replace(',', '.'); r.compris.push(`≤ ${m[1]} €`); });
  prend(/\bps5\b/, () => { r.plateforme = 'PS5'; r.compris.push('PS5'); });
  prend(/\bps4\b/, () => { r.plateforme = 'PS4'; r.compris.push('PS4'); });
  const st = (re: RegExp, s: NonNullable<Requete['statuts']>[number], l: string) => prend(re, () => { r.statuts = [...(r.statuts ?? []), s]; r.compris.push(l); });
  st(/\b(?:jamais|pas encore|pas|non)\s+(?:commences?|lances?)\b/, 'aie', 'pas commencés');
  st(/\ben cours\b/, 'encours', 'en cours');
  st(/\b(?:finis?|termines?)\b/, 'fini', 'finis');
  st(/\babandonn?es?\b/, 'abandon', 'abandonnés');
  st(/\b(?:panier|je veux|envies?)\b/, 'veux', 'panier');
  st(/\ba vendre\b/, 'vendre', 'à vendre');
  st(/\bpretes?\b/, 'prete', 'prêtés');
  st(/\ba rejouer\b/, 'rejouer', 'à rejouer');
  st(/\b(?:plus tard|de cote)\b/, 'plustard', 'plus tard');
  st(/\b(?:a moi|possedes?|que j ai|ma collection)\b/, 'amoi', 'à toi');
  st(/\b(?:a trier|pas tries?|decouvertes?)\b/, 'atrier', 'à trier');
  prend(/\binstalles?\b/, () => { r.installe = true; r.compris.push('installés'); });
  prend(/\b(?:coop|a plusieurs|a deux|multi(?:joueur)?)\b/, () => { r.avec = 'coop'; r.compris.push('à plusieurs'); });
  prend(/\b(?:solo|seul)\b/, () => { r.avec = 'solo'; r.compris.push('solo'); });
  prend(/\bcourts?\b/, () => { r.dureeMax ??= 12; r.compris.push('courts'); });
  prend(/\blongs?\b/, () => { r.dureeMin ??= 30; r.compris.push('longs'); });
  prend(/\b(?:depuis|apres)\s+((?:19|20)\d{2})\b/, (m) => { r.anneeMin = +m[1]; r.compris.push(`depuis ${m[1]}`); });
  prend(/\bavant\s+((?:19|20)\d{2})\b/, (m) => { r.anneeMax = +m[1] - 1; r.compris.push(`avant ${m[1]}`); });
  prend(/\b((?:19|20)\d{2})\b/, (m) => { r.anneeMin = r.anneeMax = +m[1]; r.compris.push(m[1]); });
  prend(/\b(?:bien notes?|tres bons?|meilleurs?|top|incontournables?)\b/, () => { r.noteMin = 85; r.compris.push('très bien notés'); });
  for (const [code, label] of Object.entries(genres)) {
    const mots = norm(label).split(/[^a-z]+/).filter((m) => m.length >= 3 && !['et', 'tres', 'beaux', 'mondes', 'ouverts', 'espace', 'action', 'sport', 'combat', 'survie', 'multi'].includes(m));
    const re = new RegExp(`\\b(?:${[code, ...mots].join('|')})s?\\b`);
    if (!r.genre && re.test(t)) { r.genre = code; r.compris.push(label); t = t.replace(re, ' '); }
  }
  r.mots = t.split(/\s+/).filter((m) => m && !VIDES.has(m) && !/^\d+$/.test(m));
  return r;
}

export function correspond(ctx: Contexte, info: Info, j: Jeu, r: Requete): boolean {
  if (r.plateforme === 'PS5' && !j.p.includes('PS5')) return false;
  if (r.plateforme === 'PS4' && !j.p.includes('PS4')) return false;
  if (r.genre && j.g !== r.genre) return false;
  if (r.avec === 'coop' && !/[lc]/.test(j.m)) return false;
  if (r.avec === 'solo' && !j.m.includes('s')) return false;
  if (r.anneeMin && (!j.y || j.y < r.anneeMin)) return false;
  if (r.anneeMax && (!j.y || j.y > r.anneeMax)) return false;
  const c = ch(ctx, j);
  if (r.installe && !c.installe) return false;
  if (r.statuts?.length) {
    const s = statutDe(ctx, j);
    if (!r.statuts.some((x) => (x === 'amoi' ? estPossede(s) : x === 'atrier' ? aTrier(ctx, j) : s === x))) return false;
  }
  if (r.dureeMax != null || r.dureeMin != null) {
    const d = info(j)?.duree;
    if (d == null || d <= 0) return false;
    if (r.dureeMax != null && d > r.dureeMax) return false;
    if (r.dureeMin != null && d < r.dureeMin) return false;
  }
  if (r.prixMax != null) {
    const p = c.achat?.[1] ?? prixNombre(ctx, j);
    if (p == null || p > r.prixMax) return false;
  }
  if (r.noteMin != null && note(j, info) < r.noteMin) return false;
  if (r.mots.length) {
    const texte = norm([j.n, ctx.donnees.genres[j.g], j.y, ...(info(j)?.genres ?? []), ...(info(j)?.devs ?? [])].join(' '));
    if (!r.mots.every((m) => texte.includes(m))) return false;
  }
  return true;
}

/* ---------- Frise et machine à remonter le temps ---------- */

export interface Moment { d: string; jeu: Jeu; quoi: string; icone: NomIcone }

export function frise(ctx: Contexte): { mois: string; moments: Moment[] }[] {
  const l: Moment[] = [];
  for (const j of ctx.donnees.jeux) {
    const c = ctx.choix[gid(j.n)];
    if (!c) continue;
    if (c.achat) l.push({ d: c.achat[0], jeu: j, quoi: `Acheté${c.achat[1] != null ? ` ${c.achat[1]} €` : ''}`, icone: 'panier' });
    if (c.debut) l.push({ d: c.debut, jeu: j, quoi: 'Commencé', icone: 'lecture' });
    if (c.fin) l.push({ d: c.fin, jeu: j, quoi: `Fini${c.perso ? ` · ${c.perso}/10` : ''}`, icone: 'drapeau' });
    if (c.vendu) l.push({ d: c.vendu[0], jeu: j, quoi: `Vendu ${c.vendu[1]} €`, icone: 'billet' });
    if (c.pause) l.push({ d: c.pause, jeu: j, quoi: 'Mis en pause', icone: 'pause' });
  }
  const m = new Map<string, Moment[]>();
  for (const x of l.sort((a, b) => b.d.localeCompare(a.d))) m.set(x.d.slice(0, 7), [...(m.get(x.d.slice(0, 7)) ?? []), x]);
  return [...m.entries()].map(([mois, moments]) => ({ mois, moments }));
}

/** Ta collection à une date donnée, d'après les dates notées dans l'appli. */
export function aLaDate(ctx: Contexte, date: string) {
  const fin = `${date}T23:59:59`;
  const v = ctx.donnees.jeux.map((j) => ({ j, c: ch(ctx, j) }));
  return {
    possedes: v.filter((x) => x.c.achat && x.c.achat[0] <= fin && !(x.c.vendu && x.c.vendu[0] <= fin)).map((x) => x.j),
    finis: v.filter((x) => x.c.fin && x.c.fin <= fin).map((x) => x.j),
    enCours: v.filter((x) => x.c.debut && x.c.debut <= fin && !(x.c.fin && x.c.fin <= fin)).map((x) => x.j),
    plusVieilleDate: v.flatMap((x) => [x.c.achat?.[0], x.c.debut, x.c.fin].filter(Boolean) as string[]).sort()[0] ?? null,
  };
}

/* ---------- Archive autonome (fichier HTML) ---------- */

const echap = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function texteArchive(ctx: Contexte, info: Info, maintenant = new Date()): string {
  const jeux = ctx.donnees.jeux.filter((j) => statutDe(ctx, j)).sort((a, b) => compareNom(a.n, b.n));
  const groupes = (Object.keys(STATUTS) as Exclude<Statut, ''>[]).map((s) => ({ s, l: jeux.filter((j) => statutDe(ctx, j) === s) })).filter((g) => g.l.length && g.s !== 'non');
  const carte = (j: Jeu) => {
    const c = ch(ctx, j);
    const img = info(j)?.image;
    const lignes = [
      [j.y || '', j.p, ctx.donnees.genres[j.g]].filter(Boolean).join(' · '),
      c.perso ? `Ma note : ${c.perso}/10` : '',
      c.heures ? `${c.heures} h jouées` : '',
      c.achat ? `Acheté le ${new Date(c.achat[0]).toLocaleDateString('fr-FR')}${c.achat[1] != null ? ` · ${c.achat[1]} €` : ''}` : '',
      c.fin ? `Fini le ${new Date(c.fin).toLocaleDateString('fr-FR')}` : '',
      c.reprise ? `La prochaine fois : ${c.reprise}` : '',
      c.note ?? '',
      ...(c.souvenirs ?? []).map((s) => `★ ${s}`),
    ].filter(Boolean);
    return `<article>${img ? `<img src="${echap(img)}" alt="" loading="lazy">` : '<div class="vide"></div>'}<div><h3>${echap(j.n)}</h3>${lignes.map((l) => `<p>${echap(String(l))}</p>`).join('')}</div></article>`;
  };
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ma collection PS4/PS5 · ${maintenant.toLocaleDateString('fr-FR')}</title>
<style>body{font-family:system-ui,sans-serif;background:#101218;color:#e8e9ef;margin:0;padding:16px;max-width:1100px;margin:auto}h1{font-size:1.6rem}h2{margin-top:28px;border-bottom:1px solid #333;padding-bottom:6px}section{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}article{display:flex;gap:10px;background:#1b1e27;border-radius:12px;padding:8px}img,.vide{width:84px;height:112px;object-fit:cover;border-radius:8px;flex:none;background:#2a2e3b}h3{margin:0 0 4px;font-size:1rem}p{margin:2px 0;font-size:.82rem;color:#b9bccb}footer{margin-top:30px;font-size:.75rem;color:#888}@media print{body{background:#fff;color:#000}article{background:#f3f3f3}p{color:#333}}</style></head><body>
<h1>Ma collection PS4/PS5</h1><p>${jeux.length} jeux triés · archive du ${maintenant.toLocaleDateString('fr-FR')} · s'ouvre sans l'appli.</p>
${groupes.map((g) => `<h2>${echap(STATUTS[g.s].label)} (${g.l.length})</h2><section>${g.l.map(carte).join('')}</section>`).join('\n')}
<footer>Jaquettes et données : RAWG (rawg.io). Les images s'affichent avec Internet.</footer></body></html>`;
}
