import { useMemo, useState, type ReactNode } from 'react';
import { useEtat } from '../etat';
import { useReglages, WIDGETS, type Widget } from '../reglages';
import { AffichePrix, CompteARebours, CreditRawg, Fiche, Jaquette, Section } from '../composants';
import { compteurs, euros, franchises, miensATrier, niveau, prochainAchat, rang, recommandations, soldesActives, statutDe, veuxEnSoldes, XP_PAR_NIVEAU } from '../logique';
import { lireJournal, rappelExport } from '../sauvegarde';
import type { Jeu } from '../types';
import type { Ecran } from '../App';

export function Rangee({ jeux, ouvrir, legende }: { jeux: Jeu[]; ouvrir: (j: Jeu) => void; legende?: (j: Jeu) => ReactNode }) {
  return (
    <div className="carrousel" style={{ gap: 10 }}>
      {jeux.map((j) => (
        <div key={j.n} className="cliquable" style={{ flex: '0 0 132px' }} onClick={() => ouvrir(j)}>
          <Jaquette jeu={j} titre={false} className="" enfants={<div className="bas" style={{ position: 'absolute', left: 8, right: 8, bottom: 6, zIndex: 2, color: '#fff', fontSize: '0.78rem', fontWeight: 600, lineHeight: 1.2 }}>{j.n}</div>} />
          {legende && <div className="petit" style={{ marginTop: 4 }}>{legende(j)}</div>}
        </div>
      ))}
    </div>
  );
}

export function Accueil({ aller }: { aller: (e: Ecran) => void }) {
  const { ctx, xp, trophees, profil, catalogue, journalVersion } = useEtat();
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

  const blocs: Record<Widget, ReactNode> = {
    niveau: (
      <section className="panneau accent" aria-label="Ton niveau">
        <div className="ligne entre">
          <div className="ligne" style={{ gap: 12 }}>
            <div className="mono" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)' }}>{niv}</div>
            <div><b>{rang(niv)}</b><div className="petit mono">{xp} XP</div></div>
          </div>
          <button className="btn mini gris" onClick={() => aller('profil')}><span className="mono">{faits}/{trophees.length}</span> 🏆</button>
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
        <span><b style={{ fontSize: '1.05rem' }}>🎮 Quel jeu jouer maintenant ?</b><div className="petit">Selon ton temps et ton envie</div></span>
        <span aria-hidden style={{ fontSize: '1.4rem' }}>›</span>
      </button>
    ),
    encours: enCours.length ? (
      <Section titre="En cours"><Rangee jeux={enCours} ouvrir={setFiche} /></Section>
    ) : null,
    soldes: soldes ? (
      <Section titre="Soldes PS Store" className="alerte">
        <p style={{ margin: '0 0 6px' }}><span className="mono">{Object.keys(ctx.donnees.soldesPSStore.prix).length}</span> jeux en soldes{veuxSoldes.length ? <>, dont <b>{veuxSoldes.length}</b> dans ton panier</> : ''}.</p>
        <CompteARebours finLe={ctx.donnees.soldesPSStore.finLe} />
        {veuxSoldes.length > 0 && <div style={{ marginTop: 10 }}><Rangee jeux={veuxSoldes} ouvrir={setFiche} legende={(j) => <span className="mono" style={{ color: 'var(--alerte)' }}>{euros(ctx.donnees.soldesPSStore.prix[j.n][0])}</span>} /></div>}
      </Section>
    ) : null,
    achat: achat.length ? (
      <Section titre="Prochain achat">
        <div className="pile">
          {achat.map(({ jeu }, i) => (
            <div key={jeu.n} className="ligne cliquable" style={{ flexWrap: 'nowrap' }} onClick={() => setFiche(jeu)}>
              <span className="mono" style={{ color: 'var(--accent)', fontWeight: 700, width: 18 }}>{i + 1}</span>
              <Jaquette jeu={jeu} className="vignette-panier" titre={false} />
              <div style={{ flex: 1, minWidth: 0 }}><b>{jeu.n}</b><AffichePrix jeu={jeu} compact /></div>
            </div>
          ))}
        </div>
      </Section>
    ) : null,
    decouvertes: (
      <Section titre="Découvertes">
        {catalogue?.jeux?.length ? (
          <div className="pile" style={{ gap: 8 }}>
            <div className="grille3" style={{ gap: 8 }}>
              <div className="panneau plat compteur"><b>{catalogue.jeux.length}</b><span>ajoutés</span></div>
              <div className="panneau plat compteur jaune"><b>{decouvertes}</b><span>à trier</span></div>
              <div className="panneau plat compteur rose"><b>{ctx.donnees.jeux.filter((j) => j.src === 'rawg' && statutDe(ctx, j) === 'veux').length}</b><span>Je veux</span></div>
            </div>
            <button className="btn" onClick={() => { localStorage.setItem('ta-liste-ps5:swipe', JSON.stringify({ mode: 'decouvertes', f: {} })); aller('swipe'); }}>Swiper les découvertes</button>
            <div className="petit">Mis à jour le {catalogue.genere ? new Date(catalogue.genere).toLocaleDateString('fr-FR') : '—'} · {catalogue.regle ?? 'RAWG'}</div>
          </div>
        ) : (
          <p className="petit" style={{ margin: 0 }}>{catalogue?.message ?? 'Pas encore de découvertes.'} Elles arrivent à la prochaine publication du site.</p>
        )}
      </Section>
    ),
    reco: reco.length ? (
      <Section titre="Pour toi">
        <Rangee jeux={reco.map((x) => x.jeu)} ouvrir={setFiche} legende={(j) => reco.find((x) => x.jeu === j)?.raisons[0]} />
      </Section>
    ) : null,
    sorties: (
      <Section titre="Sorties à venir">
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
    activite: journal.length ? (
      <Section titre="Activité récente">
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
        <span><b style={{ fontSize: '1.05rem' }}>📚 Mes séries</b><div className="petit"><span className="mono">{series.length}</span> séries repérées dans tes jeux</div></span>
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

      {rappelExport(localStorage, ctx.maintenant) && (
        <div className="panneau alerte ligne entre petit" role="note">
          <span>Pense à sauvegarder tes choix.</span>
          <button className="btn mini" onClick={() => aller('profil')}>Sauvegarder</button>
        </div>
      )}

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

