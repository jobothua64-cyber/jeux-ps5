import { useMemo, useState, type ReactNode } from 'react';
import { useEtat } from '../etat';
import { useReglages, WIDGETS, type Widget } from '../reglages';
import { AffichePrix, CompteARebours, CreditRawg, exporterSauvegarde, Fiche, Jaquette, Section } from '../composants';
import { LigneActu } from './Actus';
import { actusPourMoi, compteurs, euros, franchises, gid, miensATrier, niveau, pioche, prochainAchat, rang, recommandations, soldesActives, statutDe, veuxEnSoldes, XP_PAR_NIVEAU } from '../logique';
import { CLE_OBJECTIF, jourLocal, lireJournal, lireJours, rappelExport, serie } from '../sauvegarde';
import type { Jeu } from '../types';
import type { Ecran } from '../App';
import { argent, conseils, derniereActivite, records, rythme, tempsPile, variete } from '../analyse';
import { Ico, type NomIcone } from '../icones';

/** Étagère façon console : jaquettes en rangée qui défile, légende courte dessous */
export function Rangee({ jeux, ouvrir, legende, rang = false }: { jeux: Jeu[]; ouvrir: (j: Jeu) => void; legende?: (j: Jeu) => ReactNode; rang?: boolean }) {
  return (
    <div className="etagere" role="list">
      {jeux.map((j, i) => (
        <button key={j.n} role="listitem" className="etagere-jeu" onClick={() => ouvrir(j)} aria-label={j.n}>
          <Jaquette jeu={j} titre={false} enfants={<>
            {rang && <span className="etagere-rang mono">{i + 1}</span>}
            <span className="etagere-nom">{j.n}</span>
          </>} />
          {legende && <span className="etagere-legende">{legende(j)}</span>}
        </button>
      ))}
    </div>
  );
}

export function Accueil({ aller }: { aller: (e: Ecran) => void }) {
  const { ctx, xp, trophees, profil, catalogue, journalVersion, actus, annuler, nbAnnulables, notifier, choix, infoRawg } = useEtat();
  const lesConseils = useMemo(() => conseils(ctx, infoRawg), [ctx, infoRawg]);
  // « Le savais-tu ? » : une stat exacte de ta collection, qui change chaque jour
  const savais = useMemo(() => {
    const f: string[] = [];
    const v = variete(ctx);
    if (v.dominant) f.push(`${v.dominant.label} fait ${Math.round(v.dominant.part * 100)} % de tes jeux gardés.`);
    for (const x of records(ctx, infoRawg)) f.push(`${x.titre} de ta collection : ${x.jeu.n} (${x.valeur}).`);
    const t = tempsPile(ctx, infoRawg, 8);
    if (t.total) f.push(`Il te faudrait ≈ ${t.total} h pour finir tous tes jeux pas finis.`);
    const a = argent(ctx);
    if (a.economies > 0) f.push(`Tu as économisé ${euros(a.economies)} en achetant sous les prix que tu avais vus.`);
    if (a.dormant > 0) f.push(`${euros(a.dormant)} dorment dans des jeux pas commencés ou abandonnés.`);
    const r = rythme(ctx);
    if (r.saturation) f.push(`À ton rythme, tes jeux pas commencés seraient finis dans ${r.saturation} mois.`);
    f.push(`${catalogue?.jeux?.length ?? 0} découvertes RAWG t’attendent dans le swipe.`);
    const d = ctx.maintenant;
    return f.length ? f[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % f.length] : null;
  }, [ctx, infoRawg, catalogue]);
  const [objectif, setObjectif] = useState(() => Number(localStorage.getItem(CLE_OBJECTIF)) || 20);
  const [, rafraichir] = useState(0);
  const jours = useMemo(() => lireJours(localStorage), [journalVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const auj = jours[jourLocal(ctx.maintenant)] ?? 0;
  const suite = serie(jours, objectif, ctx.maintenant);
  const actusMoi = useMemo(() => actusPourMoi(ctx, actus?.items ?? []).filter((a) => a.cat !== 'deal'), [ctx, actus]);
  const actusTop = [...actusMoi].sort((a, b) => b.score - a.score || (b.date ?? '').localeCompare(a.date ?? '')).slice(0, 4);
  const prets = ctx.donnees.jeux.filter((j) => statutDe(ctx, j) === 'prete');
  const { r, maj } = useReglages();
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [edition, setEdition] = useState(false);
  const c = useMemo(() => compteurs(ctx), [ctx]);
  const reco = useMemo(() => recommandations(ctx, profil, 10), [ctx, profil]);
  const series = useMemo(() => franchises(ctx), [ctx]);
  const journal = useMemo(() => lireJournal(localStorage).slice(0, 6), [journalVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const niv = niveau(xp);
  const dans = xp % XP_PAR_NIVEAU;
  const faits = trophees.filter((t) => t.debloque).length;
  const prochain = trophees.filter((t) => !t.debloque && t.id !== 'platine').sort((x, y) => y.actuel / y.cible - x.actuel / x.cible)[0];
  const soldes = soldesActives(ctx.donnees, ctx.maintenant);
  const veuxSoldes = veuxEnSoldes(ctx);
  const achat = prochainAchat(ctx);
  const enCours = ctx.donnees.jeux.filter((j) => statutDe(ctx, j) === 'encours');
  const mesATrier = miensATrier(ctx);
  const decouvertes = c.trier - mesATrier;
  // Bloc Découvertes : à trier + jeux remis selon tes goûts, le même nombre que le swipe « Découvertes »
  const aSwiperDecouvertes = pioche(ctx, 'decouvertes').length;

  const voir = (e: Ecran) => aller(e);
  const NOUV: [NomIcone, string, () => void][] = [
    ['manette', 'Jouer', () => voir('jouer')],
    ['explorer', 'Explorer', () => voir('explorer')],
    ['labo', 'Labo', () => voir('labo')],
    ['musee', 'Musée', () => voir('mur')],
    ['actus', 'Actus', () => voir('actus')],
    ['series', 'Séries', () => voir('series')],
    ['pote', 'Pote', () => voir('pote')],
    ['chercher', 'Chercher', () => window.dispatchEvent(new Event('ouvrir-recherche'))],
  ];
  // À la une : le jeu à reprendre, sinon le prochain achat, sinon un conseil pour toi
  const une = useMemo(() => {
    const ch = (j: Jeu) => ctx.choix[gid(j.n)] ?? {};
    const actif = enCours.filter((j) => !ch(j).pause).sort((x, y) => (derniereActivite(ch(y)) ?? '').localeCompare(derniereActivite(ch(x)) ?? ''))[0];
    if (actif) { const c = ch(actif); return { jeu: actif, sur: 'Reprendre', detail: c.reprise ?? (c.avance ? `${c.avance} % fait` : 'En cours'), action: 'jouer' as const }; }
    if (achat[0]) return { jeu: achat[0].jeu, sur: 'Prochain achat', detail: '', action: 'fiche' as const };
    if (reco[0]) return { jeu: reco[0].jeu, sur: 'Pour toi', detail: reco[0].raisons[0] ?? '', action: 'fiche' as const };
    return null;
  }, [ctx, enCours, achat, reco]); // eslint-disable-line react-hooks/exhaustive-deps
  const blocs: Record<Widget, ReactNode> = {
    une: une ? (
      <section className="une cliquable" onClick={() => setFiche(une.jeu)} aria-label={`À la une : ${une.jeu.n}`} data-testid="une">
        <Jaquette jeu={une.jeu} titre={false} priorite />
        <div className="une-texte">
          <span className="une-sur">{une.sur}</span>
          <b className="une-titre">{une.jeu.n}</b>
          {une.detail && <span className="une-detail">{une.detail}</span>}
          {une.action === 'fiche' && <AffichePrix jeu={une.jeu} compact />}
          <div className="ligne" style={{ marginTop: 6 }}>
            <button className="btn mini" onClick={(e) => { e.stopPropagation(); setFiche(une.jeu); }}>{une.action === 'jouer' ? <><Ico n="carnet" taille={16} /> Carnet</> : 'Voir'}</button>
          </div>
        </div>
      </section>
    ) : null,
    nouveautes: (
      <nav className="raccourcis" aria-label="Raccourcis">
        {NOUV.map(([i, t, f]) => (
          <button key={t} className="raccourci" onClick={f}><span className="rond-ico"><Ico n={i} taille={22} /></span>{t}</button>
        ))}
      </nav>
    ),
    conseil: lesConseils.length ? (
      <Section titre="Conseil du jour" icone="ampoule" action={<button className="btn mini gris" onClick={() => aller('labo')}>Labo ›</button>}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="pile">
          {lesConseils.slice(0, 3).map((x) => (
            <li key={x.id} className="ligne entre cliquable" style={{ flexWrap: 'nowrap' }} onClick={() => aller('labo')}>
              <span className="ligne" style={{ gap: 8, flexWrap: 'nowrap' }}><Ico n={x.icone} taille={18} className={`ton-${x.ton}`} />{x.titre}</span>
              <span className="pastille">{x.jeux.length}</span>
            </li>
          ))}
        </ul>
      </Section>
    ) : null,
    savais: savais ? (
      <div className="panneau plat ligne" style={{ flexWrap: 'nowrap' }} data-testid="savais">
        <Ico n="etincelle" taille={22} className="ton-info" />
        <span><b>Le savais-tu ?</b><div className="petit">{savais}</div></span>
      </div>
    ) : null,
    niveau: (
      <section className="panneau accent" aria-label="Ton niveau">
        <div className="ligne entre">
          <div className="ligne" style={{ gap: 12 }}>
            <div className="mono" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)' }}>{niv}</div>
            <div><b>{rang(niv)}</b><div className="petit mono">{xp} XP</div></div>
          </div>
          <button className="btn mini gris" onClick={() => aller('profil')}><span className="mono">{faits}/{trophees.length}</span> <Ico n="trophee" taille={15} /></button>
        </div>
        <div className="barre" role="progressbar" aria-label="XP vers le niveau suivant" aria-valuenow={dans} aria-valuemin={0} aria-valuemax={XP_PAR_NIVEAU} style={{ marginTop: 10 }}><i style={{ width: `${(dans / XP_PAR_NIVEAU) * 100}%` }} /></div>
        {prochain && (
          <div className="ligne petit" style={{ marginTop: 8, flexWrap: 'nowrap' }}>
            <span style={{ flex: 'none' }}>Prochain : <b style={{ color: 'var(--texte)' }}>{prochain.nom}</b></span>
            <div className="barre cyan" style={{ flex: 1 }}><i style={{ width: `${(prochain.actuel / prochain.cible) * 100}%` }} /></div>
            <span className="mono">{prochain.actuel}/{prochain.cible}</span>
          </div>
        )}
      </section>
    ),
    compteurs: (
      <div className="grille4" style={{ gap: 8 }}>
        <div className="panneau compteur rose" onClick={() => aller('panier')}><b>{c.veux}</b><span>Je veux</span></div>
        <div className="panneau compteur cyan"><b>{c.amoi}</b><span>À toi</span></div>
        <div className="panneau compteur"><b>{c.encours}</b><span>En cours</span></div>
        <div className="panneau compteur jaune" onClick={() => aller('swipe')}><b>{mesATrier}</b><span>À trier</span></div>
      </div>
    ),
    swipe: (
      <div className="pile" style={{ gap: 6 }}>
        <button className="btn gros" onClick={() => aller('swipe')}>Lancer le swipe</button>
        <div className="petit" style={{ textAlign: 'center' }}>
          <span className="mono">{mesATrier}</span> de ta liste{decouvertes > 0 && <> · <span className="mono">{decouvertes}</span> découvertes</>}
        </div>
      </div>
    ),
    jouer: (
      <button className="panneau cliquable ligne entre" style={{ textAlign: 'left', width: '100%', color: 'inherit', font: 'inherit' }} onClick={() => aller('jouer')}>
        <span className="ligne" style={{ gap: 10, flexWrap: 'nowrap' }}><span className="rond-ico"><Ico n="manette" taille={22} /></span><span><b style={{ fontSize: '1.02rem' }}>Quel jeu jouer maintenant ?</b><div className="petit">Selon ton temps et ton envie</div></span></span>
        <span aria-hidden style={{ fontSize: '1.4rem' }}>›</span>
      </button>
    ),
    encours: enCours.length ? (
      <Section titre="En cours" icone="lecture"><Rangee jeux={enCours} ouvrir={setFiche} legende={(j) => { const c = ctx.choix[gid(j.n)] ?? {}; return c.pause ? 'en pause' : c.reprise ? c.reprise : c.avance ? `${c.avance} %` : c.installe ? `installé ${c.installe.toUpperCase()}` : null; }} /></Section>
    ) : null,
    soldes: soldes ? (
      <Section titre="Soldes PS Store" icone="etiquette" className="alerte">
        <p style={{ margin: '0 0 6px' }}><span className="mono">{Object.keys(ctx.donnees.soldesPSStore.prix).length}</span> jeux en soldes{veuxSoldes.length ? <>, dont <b>{veuxSoldes.length}</b> dans ton panier</> : ''}.</p>
        <CompteARebours finLe={ctx.donnees.soldesPSStore.finLe} />
        {veuxSoldes.length > 0 && <div style={{ marginTop: 10 }}><Rangee jeux={veuxSoldes} ouvrir={setFiche} legende={(j) => <span className="mono" style={{ color: 'var(--alerte)' }}>{euros(ctx.donnees.soldesPSStore.prix[j.n][0])}</span>} /></div>}
      </Section>
    ) : null,
    achat: achat.length ? (
      <Section titre="Prochain achat" icone="panier" action={<button className="btn mini gris" onClick={() => aller('panier')}>Panier ›</button>}>
        <Rangee jeux={achat.map((x) => x.jeu)} ouvrir={setFiche} rang legende={(j) => <AffichePrix jeu={j} compact />} />
      </Section>
    ) : null,
    decouvertes: (
      <Section titre="Découvertes" icone="explorer">
        {catalogue?.jeux?.length || catalogue?.selection?.length ? (
          <div className="pile" style={{ gap: 8 }}>
            <div className="grille3" style={{ gap: 8 }}>
              <div className="panneau plat compteur"><b>{(catalogue.jeux?.length ?? 0) + (catalogue.selection?.length ?? 0)}</b><span>ajoutés</span></div>
              <div className="panneau plat compteur jaune"><b>{aSwiperDecouvertes}</b><span>à trier</span></div>
              <div className="panneau plat compteur rose"><b>{ctx.donnees.jeux.filter((j) => j.src === 'rawg' && statutDe(ctx, j) === 'veux').length}</b><span>Je veux</span></div>
            </div>
            {!!ctx.selection && Object.keys(ctx.selection).length > 0 && <p className="petit" style={{ margin: 0 }} data-testid="info-selection"><b>Sélection Claude</b> : {Object.keys(ctx.selection).filter((n) => pioche(ctx, 'decouvertes').some((j) => j.n === n)).length} pépites choisies à la main d’après tes listes, en tête du swipe.</p>}
            {!!ctx.repris && Object.keys(ctx.repris).length > 0 && <p className="petit" style={{ margin: 0 }} data-testid="info-repris"><b>Repêchés</b> : {Object.keys(ctx.repris).length} jeux parmi les mieux notés des catégories cachées (horreur, 2D, fantasy…), pour vérifier que tu ne rates rien.</p>}
            <button className="btn" onClick={() => { localStorage.setItem('ta-liste-ps5:swipe', JSON.stringify({ mode: 'decouvertes', f: {} })); aller('swipe'); }}>Swiper les découvertes</button>
            <div className="petit">Mis à jour le {catalogue.genere ? new Date(catalogue.genere).toLocaleDateString('fr-FR') : '—'} · {catalogue.regle ?? 'RAWG'}</div>
          </div>
        ) : (
          <p className="petit" style={{ margin: 0 }}>{catalogue?.message ?? 'Pas encore de découvertes.'} Elles arrivent à la prochaine publication du site.</p>
        )}
      </Section>
    ),
    reco: reco.length ? (
      <Section titre="Pour toi" icone="etincelle">
        <Rangee jeux={reco.map((x) => x.jeu)} ouvrir={setFiche} legende={(j) => reco.find((x) => x.jeu === j)?.raisons[0]} />
      </Section>
    ) : null,
    sorties: (
      <Section titre="Sorties à venir" icone="calendrier">
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="pile">
          {ctx.donnees.sorties2027.slice(0, 8).map(([date, nom, phrase, lien]) => (
            <li key={nom + date} className="ligne" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <span className="mono petit" style={{ width: 92, flex: 'none', color: 'var(--accent2)' }}>{date}</span>
              <span><b>{lien ? <a href={lien} target="_blank" rel="noopener noreferrer">{nom}</a> : nom}</b><div className="petit">{phrase}</div></span>
            </li>
          ))}
        </ul>
        {!!catalogue?.aVenir?.length && (
          <details className="repli" style={{ marginTop: 6 }}>
            <summary>Les plus attendues sur PS5 (RAWG)</summary>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="pile">
              {catalogue.aVenir.slice(0, 15).map((x) => (
                <li key={x.slug} className="ligne" style={{ flexWrap: 'nowrap' }}>
                  <span className="mono petit" style={{ width: 92, flex: 'none' }}>{x.date ? new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'à venir'}</span>
                  <a href={`https://rawg.io/games/${x.slug}`} target="_blank" rel="noopener noreferrer">{x.n}</a>
                </li>
              ))}
            </ul>
            <p className="petit">Dates RAWG, à revérifier. Mis à jour le {catalogue.genere ? new Date(catalogue.genere).toLocaleDateString('fr-FR') : '—'}.</p>
          </details>
        )}
      </Section>
    ),
    sauvegarde: rappelExport(localStorage, ctx.maintenant) ? (
      <div className="panneau alerte ligne entre" role="note">
        <span><b>Sauvegarde à faire</b><div className="petit">Plus de 14 jours sans copie de tes choix hors de l’appli.</div></span>
        <button className="btn mini" onClick={async () => { if (await exporterSauvegarde(choix)) { notifier('Sauvegarde', 'Fichier prêt, range-le dans Fichiers ou iCloud.'); rafraichir((x) => x + 1); } }}>Enregistrer</button>
      </div>
    ) : null,
    objectif: (
      <Section titre="Objectif du jour" icone="cible" action={<select className="champ" style={{ width: 'auto', minHeight: 30, padding: '2px 8px' }} aria-label="Objectif de tri par jour" value={objectif} onChange={(e) => { const v = Number(e.target.value); setObjectif(v); localStorage.setItem(CLE_OBJECTIF, String(v)); }}>{[10, 20, 30, 50, 100].map((n) => <option key={n} value={n}>{n} / jour</option>)}</select>}>
        <div className="ligne entre" style={{ flexWrap: 'nowrap' }}>
          <div style={{ flex: 1 }}>
            <div className="ligne entre petit"><span><b className="mono" style={{ color: 'var(--texte)' }}>{Math.min(auj, objectif)}</b> / {objectif} jeux triés</span><span>{suite > 0 ? `${suite} jour${suite > 1 ? 's' : ''} d’affilée` : 'Lance ta série !'}</span></div>
            <div className="barre" role="progressbar" aria-label="Objectif du jour" aria-valuenow={Math.min(auj, objectif)} aria-valuemin={0} aria-valuemax={objectif} style={{ marginTop: 6 }}><i style={{ width: `${Math.min(100, (auj / objectif) * 100)}%` }} /></div>
          </div>
          <button className="btn mini" onClick={() => aller('swipe')} style={{ flex: 'none' }}>{auj >= objectif ? 'Fait' : 'Trier'}</button>
        </div>
      </Section>
    ),
    actus: actus?.items?.length ? (
      <Section titre="Actus" icone="actus" action={<button className="btn mini gris" onClick={() => aller('actus')}>Tout voir</button>}>
        {actusTop.map((a) => <LigneActu key={a.lien} a={a} ouvrir={(n) => { const j = ctx.donnees.jeux.find((x) => x.n === n); if (j) setFiche(j); }} />)}
      </Section>
    ) : (
      <button className="panneau cliquable ligne entre" style={{ textAlign: 'left', width: '100%', color: 'inherit', font: 'inherit' }} onClick={() => aller('actus')}>
        <span className="ligne" style={{ gap: 10, flexWrap: 'nowrap' }}><span className="rond-ico"><Ico n="actus" taille={22} /></span><span><b style={{ fontSize: '1.02rem' }}>Actus</b><div className="petit">Les nouvelles de tes jeux, chaque matin</div></span></span>
        <span aria-hidden style={{ fontSize: '1.4rem' }}>›</span>
      </button>
    ),
    prets: prets.length ? (
      <Section titre="Jeux prêtés" icone="echange">
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="pile">
          {prets.map((j) => {
            const c = ctx.choix[gid(j.n)] ?? {};
            const jours = c.pretLe ? Math.floor((ctx.maintenant.getTime() - Date.parse(c.pretLe)) / 86400000) : null;
            return (
              <li key={j.n} className="ligne entre cliquable" style={{ flexWrap: 'nowrap' }} onClick={() => setFiche(j)}>
                <span><b>{j.n}</b><div className="petit">{c.pretA ? `à ${c.pretA}` : 'à qui ? (touche pour noter)'}</div></span>
                <span className={`pastille ${jours != null && jours > 30 ? 'jaune' : ''}`}>{jours == null ? '—' : jours > 30 ? `${jours} j : à récupérer ?` : `${jours} j`}</span>
              </li>
            );
          })}
        </ul>
      </Section>
    ) : null,
    activite: journal.length ? (
      <Section titre="Activité récente" icone="horloge" action={nbAnnulables > 0 ? <button className="btn mini gris" onClick={() => { const q = annuler(); if (q) notifier('Annulé', `Retour en arrière : ${q}`); }}>↶ Annuler ({nbAnnulables})</button> : undefined}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="pile petit">
          {journal.map((e, i) => (
            <li key={i} className="ligne entre" style={{ flexWrap: 'nowrap' }}>
              <span style={{ color: 'var(--texte)' }}>{e.n}</span>
              <span style={{ flex: 'none' }}>{e.a} · {new Date(e.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
            </li>
          ))}
        </ul>
      </Section>
    ) : null,
    franchises: series.length ? (
      <button className="panneau cliquable ligne entre" style={{ textAlign: 'left', width: '100%', color: 'inherit', font: 'inherit' }} onClick={() => aller('series')}>
        <span className="ligne" style={{ gap: 10, flexWrap: 'nowrap' }}><span className="rond-ico"><Ico n="series" taille={22} /></span><span><b style={{ fontSize: '1.02rem' }}>Mes séries</b><div className="petit"><span className="mono">{series.length}</span> séries repérées dans tes jeux</div></span></span>
        <span aria-hidden style={{ fontSize: '1.4rem' }}>›</span>
      </button>
    ) : null,
  };

  const deplacer = (i: number, d: -1 | 1) => {
    const w = [...r.widgets];
    const j = i + d;
    if (j < 0 || j >= w.length) return;
    [w[i], w[j]] = [w[j], w[i]];
    maj({ widgets: w });
  };

  return (
    <div className="ecran">
      <header className="ligne entre">
        <h1 className="titre-neon glitch">Ta liste PS5</h1>
        <button className="btn mini gris rond" onClick={() => setEdition((v) => !v)} aria-pressed={edition}>{edition ? 'Terminé' : 'Personnaliser'}</button>
      </header>

      {edition ? (
        <Section titre="Blocs de l'accueil">
          <div className="pile">
            {r.widgets.map((w, i) => (
              <div key={w.id} className="ligne entre" style={{ flexWrap: 'nowrap' }}>
                <label className="ligne" style={{ flex: 1 }}>
                  <input type="checkbox" checked={w.visible} onChange={() => maj({ widgets: r.widgets.map((x) => (x.id === w.id ? { ...x, visible: !x.visible } : x)) })} style={{ width: 22, height: 22, accentColor: 'var(--accent)' }} />
                  {WIDGETS.find((x) => x.id === w.id)?.label}
                </label>
                <button className="btn icone gris" onClick={() => deplacer(i, -1)} disabled={i === 0} aria-label="Monter">↑</button>
                <button className="btn icone gris" onClick={() => deplacer(i, 1)} disabled={i === r.widgets.length - 1} aria-label="Descendre">↓</button>
              </div>
            ))}
          </div>
        </Section>
      ) : (
        <div className="ecran colonnes">
          {r.widgets.filter((w) => w.visible && blocs[w.id]).map((w) => (
            <div key={w.id} className={['niveau', 'compteurs', 'swipe', 'reco', 'soldes'].includes(w.id) ? 'large' : ''}>{blocs[w.id]}</div>
          ))}
        </div>
      )}
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}

