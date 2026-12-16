import { useMemo, useState } from 'react';
import type { Jeu } from '../types';
import { useEtat } from '../etat';
import { AffichePrix, CompteARebours, CreditRawg, Fiche, Jaquette, Section } from '../composants';
import { compteurs, niveau, prochainAchat, rang, soldesActives, veuxEnSoldes, verdictsPanier, XP_PAR_NIVEAU, euros } from '../logique';
import type { Ecran } from '../App';
import { rappelExport } from '../sauvegarde';

export function Accueil({ aller }: { aller: (e: Ecran) => void }) {
  const { ctx, xp, trophees } = useEtat();
  const c = useMemo(() => compteurs(ctx), [ctx]);
  const aRetirer = useMemo(() => verdictsPanier(ctx).filter((v) => v.verdict === 'r').length, [ctx]);
  const niv = niveau(xp);
  const dans = xp % XP_PAR_NIVEAU;
  const faits = trophees.filter((t) => t.debloque).length;
  const soldes = soldesActives(ctx.donnees, ctx.maintenant);
  const veuxSoldes = veuxEnSoldes(ctx);
  const achat = prochainAchat(ctx);
  const rappel = rappelExport(localStorage, ctx.maintenant);
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const nbTries = c.veux + c.aie + c.non;
  const prochain = trophees.filter((t) => !t.debloque && t.id !== 'platine').sort((x, y) => y.actuel / y.cible - x.actuel / x.cible)[0];

  return (
    <div className="ecran">
      <header className="ligne entre">
        <h1 className="titre-neon glitch">Ta liste PS5</h1>
      </header>

      <section className="panneau rose viseur" aria-label="Ton niveau">
        <div className="ligne entre">
          <div>
            <div className="petit">Niveau</div>
            <div className="mono" style={{ fontSize: '2rem', color: 'var(--rose)', textShadow: '0 0 12px var(--rose)' }}>{niv}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--titre)', fontWeight: 700, fontSize: '1.15rem' }}>{rang(niv)}</div>
            <div className="petit"><span className="mono">{faits}</span> / {trophees.length} trophées</div>
          </div>
        </div>
        <div className="barre" role="progressbar" aria-label="XP vers le niveau suivant" aria-valuenow={dans} aria-valuemin={0} aria-valuemax={XP_PAR_NIVEAU} style={{ marginTop: 8 }}>
          <i style={{ width: `${(dans / XP_PAR_NIVEAU) * 100}%` }} />
        </div>
        <div className="petit mono" style={{ marginTop: 4 }}>{xp} XP · encore {XP_PAR_NIVEAU - dans} XP pour le niveau {niv + 1}</div>
        {prochain && (
          <div className="prochain-trophee">
            <span className="petit" style={{ flex: 'none' }}>Prochain trophée : <b style={{ color: 'var(--texte)' }}>{prochain.nom}</b></span>
            <div className="barre cyan" style={{ flex: 1 }}><i style={{ width: `${(prochain.actuel / prochain.cible) * 100}%` }} /></div>
            <span className="petit mono">{prochain.actuel}/{prochain.cible}</span>
          </div>
        )}
      </section>

      <div className="grille2">
        <div className="panneau compteur rose"><b>{c.veux}</b><span>Je veux</span></div>
        <div className="panneau compteur"><b>{c.aie}</b><span>À toi</span></div>
        <div className="panneau compteur"><b>{c.trier}</b><span>À trier</span></div>
        <div className="panneau compteur jaune"><b>{aRetirer}</b><span>À retirer du panier</span></div>
      </div>

      <button className="btn gros" onClick={() => aller('swipe')}>Lancer le swipe</button>
      <div className="petit" style={{ textAlign: 'center', marginTop: -6 }}>
        <span className="mono">{c.trier}</span> jeux t’attendent · <span className="mono">{nbTries}</span> déjà triés sur <span className="mono">{ctx.donnees.jeux.length}</span>
      </div>

      {rappel && (
        <div className="panneau petit" role="note">
          Ta dernière sauvegarde date de plus de 14 jours. <button className="btn mini gris" onClick={() => aller('profil')}>Sauvegarder</button>
        </div>
      )}

      {soldes && (
        <section className="panneau alerte">
          <h2 style={{ color: 'var(--jaune)', textShadow: '0 0 10px rgba(232,255,58,.5)' }}>Soldes PS Store</h2>
          <p style={{ margin: '0 0 6px' }}>
            {Object.keys(ctx.donnees.soldesPSStore.prix).length} jeux de ta liste sont en soldes
            {veuxSoldes.length ? `, dont ${veuxSoldes.length} de tes Je veux` : ''}.
          </p>
          <CompteARebours finLe={ctx.donnees.soldesPSStore.finLe} />
          {veuxSoldes.length > 0 && (
            <ul className="petit" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
              {veuxSoldes.slice(0, 6).map((j) => (
                <li key={j.n}>{j.n} : {euros(ctx.donnees.soldesPSStore.prix[j.n][0])}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Section titre="Prochain achat">
        {achat.length === 0 ? (
          <p className="doux" style={{ margin: 0 }}>Aucun de tes Je veux n’a de prix pour l’instant.</p>
        ) : (
          <div className="pile">
            {achat.map(({ jeu }, i) => (
              <div key={jeu.n} className="ligne cliquable" style={{ flexWrap: 'nowrap', alignItems: 'stretch' }} onClick={() => setFiche(jeu)}>
                <Jaquette jeu={jeu} className="vignette" titre={false} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}><span className="mono" style={{ color: 'var(--rose)' }}>{i + 1}.</span> {jeu.n}</div>
                  <AffichePrix jeu={jeu} compact />
                  <div className="petit">{ctx.donnees.niveaux[String(jeu.t)]}</div>
                </div>
              </div>
            ))}
            <p className="petit" style={{ margin: 0 }}>Classement : le meilleur niveau pour le prix le plus doux.</p>
          </div>
        )}
      </Section>

      <Section titre="Sorties 2027">
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="pile">
          {ctx.donnees.sorties2027.map(([date, nom, phrase, lien]) => (
            <li key={nom + date} style={{ borderBottom: '1px solid rgba(139,92,255,.2)', paddingBottom: 6 }}>
              <span className="mono" style={{ color: 'var(--cyan)' }}>{date}</span> · <b>{lien ? <a href={lien} target="_blank" rel="noopener noreferrer">{nom}</a> : nom}</b>
              <div className="petit">{phrase}</div>
            </li>
          ))}
        </ul>
      </Section>
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}
