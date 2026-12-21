import { useRef, useState } from 'react';
import { useEtat } from '../etat';
import { ACCENTS, THEMES, useReglages } from '../reglages';
import { Barres, CreditRawg, exporterSauvegarde, Section, telecharger, useCopier } from '../composants';
import { bilanAnnee, defis, estDecouverte, estPossede, euros, gid, niveau, pourcent, profilJoueur, rang, statutDe, texteBilan, texteClaude, texteCSV, texteJeVeux, XP_PAR_NIVEAU } from '../logique';
import { creerSauvegarde, diffChoix, lireCopies, lireJours, lireSauvegarde, noterExport, rappelExport } from '../sauvegarde';
import { imageCarteJoueur } from '../fiche-extras';
import { STATUTS } from '../logique';

const STATUTS_LIB = (s: string) => (s ? STATUTS[s as keyof typeof STATUTS]?.label ?? s : 'sans statut');
import type { Jeu, MesChoix } from '../types';
import { Diagnostic } from './Diagnostic';
import { Ico } from '../icones';

export function ProfilEcran() {
  const { ctx, choix, profil: p, trophees, xp, remplacerChoix, remplacerAjouts, notifier, catalogue, infoRawg, journalVersion, enleves } = useEtat();
  const [annee, setAnnee] = useState(() => new Date().getFullYear());
  const [horsLigne, setHorsLigne] = useState<string>('');
  const { r, maj } = useReglages();
  const { copier, modal } = useCopier();
  const [diag, setDiag] = useState(false);
  const [texteRestaure, setTexteRestaure] = useState('');
  const [apercu, setApercu] = useState<{ choix: MesChoix; date: string | null; ajouts: Jeu[]; integre?: boolean | null } | null>(null);
  const [erreur, setErreur] = useState('');
  const fichier = useRef<HTMLInputElement>(null);
  const [, forcer] = useState(0);

  if (diag) return <Diagnostic fermer={() => setDiag(false)} />;

  const niv = niveau(xp);
  const texteSauvegarde = () => JSON.stringify(creerSauvegarde(choix), null, 1);
  const ids = new Set(ctx.donnees.jeux.map((j) => gid(j.n)));

  const exporter = async () => {
    if (await exporterSauvegarde(choix)) forcer((n) => n + 1);
  };
  const pj = profilJoueur(p);
  const bilan = bilanAnnee(ctx, annee);
  const lesDefis = defis(ctx, lireJours(localStorage));
  void journalVersion;
  // Ta pile : jeux à toi pas finis × durée moyenne RAWG
  const pile = ctx.donnees.jeux.filter((j) => ['aie', 'encours', 'rejouer'].includes(statutDe(ctx, j)));
  const heuresPile = pile.reduce((h, j) => h + Math.max(0, (infoRawg(j)?.duree ?? 0) - (ctx.choix[gid(j.n)]?.heures ?? 0)), 0);
  const sansDuree = pile.filter((j) => !infoRawg(j)?.duree).length;
  const garderHorsLigne = async () => {
    // Le navigateur garde les images qu'il a déjà chargées : on charge celles de tes jeux une fois.
    const jeux = ctx.donnees.jeux.filter((j) => !estDecouverte(j) || statutDe(ctx, j) === 'veux' || estPossede(statutDe(ctx, j)));
    const urls = [...new Set(jeux.map((j) => infoRawg(j)?.image).filter(Boolean) as string[])];
    let ok = 0;
    for (let i = 0; i < urls.length; i += 6) {
      await Promise.all(urls.slice(i, i + 6).map((u) => fetch(u, { mode: 'no-cors' }).then(() => { ok++; }).catch(() => {})));
      setHorsLigne(`${ok} / ${urls.length} jaquettes…`);
    }
    setHorsLigne(`${ok} jaquettes gardées sur cet appareil.`);
  };
  const partagerCarte = async () => {
    const tops = ctx.donnees.jeux.filter((j) => estPossede(statutDe(ctx, j))).sort((x, y) => (ctx.choix[gid(y.n)]?.perso ?? 0) - (ctx.choix[gid(x.n)]?.perso ?? 0) || y.t - x.t).slice(0, 4);
    const b = await imageCarteJoueur({ titre: pj.titre, rang: `${rang(niv)} · niveau ${niv}`, stats: [[p.possedes, 'à toi'], [p.fini, 'finis'], [p.veux, 'envies']], images: tops.map((j) => infoRawg(j)?.image ?? null) }).catch(() => null);
    if (!b) { notifier('Carte joueur', 'Impossible de dessiner l’image sur cet appareil.'); return; }
    const f = new File([b], 'ma-carte-joueur.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { navigator.share({ files: [f], title: 'Ma carte joueur' }).catch(() => {}); return; }
    const u = URL.createObjectURL(b);
    const lien = document.createElement('a');
    lien.href = u; lien.download = 'ma-carte-joueur.png'; lien.click();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  };
  const preparer = (texte: string) => {
    const res = lireSauvegarde(texte);
    if (!res) { setApercu(null); setErreur('Je ne reconnais pas cette sauvegarde.'); return; }
    setErreur('');
    setApercu(res);
  };
  const valider = () => {
    if (!apercu) return;
    remplacerChoix(apercu.choix);
    if (apercu.ajouts.length) remplacerAjouts(apercu.ajouts);
    notifier('Sauvegarde', `${Object.keys(apercu.choix).length} choix restaurés${apercu.ajouts.length ? ` et ${apercu.ajouts.length} jeux ajoutés` : ''}`);
    setApercu(null);
    setTexteRestaure('');
    if (fichier.current) fichier.current.value = '';
  };
  const compte = (c: MesChoix) => {
    const v = Object.values(c);
    const n = (s: string) => v.filter((x) => x.statut === s).length;
    return `${v.length} choix : ${n('veux')} Je veux, ${n('non')} écartés, ${v.filter((x) => ['aie', 'encours', 'fini', 'abandon', 'rejouer', 'vendre', 'prete'].includes(x.statut ?? '')).length} à toi`;
  };

  return (
    <div className="ecran colonnes">
      <h1 className="titre-neon large">Profil</h1>

      <section className="panneau accent large">
        <div className="ligne entre">
          <div className="ligne" style={{ gap: 12 }}>
            <span className="mono" style={{ fontSize: '1.9rem', fontWeight: 700, color: 'var(--accent)' }}>{niv}</span>
            <div><b>{rang(niv)}</b><div className="petit mono">{xp} XP</div></div>
          </div>
          <div className="grille3" style={{ gap: 6, textAlign: 'center' }}>
            <div><b className="mono">{p.veux}</b><div className="petit">veux</div></div>
            <div><b className="mono">{p.possedes}</b><div className="petit">à toi</div></div>
            <div><b className="mono">{p.fini}</b><div className="petit">finis</div></div>
          </div>
        </div>
        <div className="barre" style={{ marginTop: 10 }}><i style={{ width: `${((xp % XP_PAR_NIVEAU) / XP_PAR_NIVEAU) * 100}%` }} /></div>
        <div style={{ marginTop: 10 }} data-testid="profil-joueur"><b>{pj.titre}</b><div className="petit">{pj.detail}</div></div>
      </section>

      <div className="grille3 large" style={{ gap: 8 }}>
        <button className="panneau cliquable pile tuile" onClick={() => { location.hash = 'labo'; }}><Ico n="labo" taille={26} /><b>Labo</b><span className="petit">Conseils, temps, argent, goûts</span></button>
        <button className="panneau cliquable pile tuile" onClick={() => { location.hash = 'mur'; }}><Ico n="musee" taille={26} /><b>Musée 3D</b><span className="petit">Mur, musée, finis</span></button>
        <button className="panneau cliquable pile tuile" onClick={partagerCarte}><Ico n="carteId" taille={26} /><b>Ma carte joueur</b><span className="petit">Image à partager</span></button>
      </div>

      <Section titre="Apparence">
        <div className="pile">
          <div className="choix-theme" role="group" aria-label="Style">
            {THEMES.map((t) => (
              <button key={t.id} aria-pressed={r.theme === t.id} onClick={() => maj({ theme: t.id })}>
                <span className="pastilles" aria-hidden>{t.apercu.map((c) => <i key={c} style={{ background: c }} />)}</span>
                {t.label}
              </button>
            ))}
          </div>
          <label className="interrupteur">
            <span>Jour / nuit automatique<div className="petit">Clair le jour, ton style la nuit (suit ton téléphone)</div></span>
            <input type="checkbox" checked={r.jourNuit} onChange={(e) => maj({ jourNuit: e.target.checked })} />
          </label>
          <div className="petit">Taille du texte</div>
          <div className="segment" role="group" aria-label="Taille du texte">
            {([['petit', 'A−'], ['normal', 'A'], ['grand', 'A+']] as const).map(([v, l]) => <button key={v} aria-pressed={r.texte === v} onClick={() => maj({ texte: v })}>{l}</button>)}
          </div>
          <div className="petit">Animations</div>
          <div className="segment" role="group" aria-label="Animations">
            {([['auto', 'Auto'], ['oui', 'Oui'], ['non', 'Non']] as const).map(([v, l]) => <button key={v} aria-pressed={r.animations === v} onClick={() => maj({ animations: v })}>{l}</button>)}
          </div>
          <div className="petit">Espacement</div>
          <div className="segment" role="group" aria-label="Espacement">
            {([['aeree', 'Aéré'], ['serree', 'Serré']] as const).map(([v, l]) => <button key={v} aria-pressed={r.densite === v} onClick={() => maj({ densite: v })}>{l}</button>)}
          </div>
          <div className="petit">Couleur d’accent · la palette suit la jaquette de ton jeu du moment</div>
          <div className="choix-accent" role="group" aria-label="Couleur d’accent">
            {ACCENTS.map((a) => (
              <button key={a.id} aria-pressed={r.accent === a.id} aria-label={a.label} title={a.label} onClick={() => maj({ accent: a.id })} style={{ background: a.c || (a.id === 'auto' ? 'var(--panneau2)' : 'conic-gradient(var(--accent) 0 50%, var(--accent2) 0)'), display: 'grid', placeItems: 'center', color: 'var(--accent)' }}>{a.id === 'auto' && <Ico n="palette" taille={16} />}</button>
            ))}
          </div>
          <label className="interrupteur">
            <span>Mode une main<div className="petit">Recherche et filtres en bas de l’écran, plus gros boutons</div></span>
            <input type="checkbox" checked={r.uneMain} onChange={(e) => maj({ uneMain: e.target.checked })} />
          </label>
          <label className="interrupteur">
            <span>Choisir sans influence<div className="petit">Cache les notes de la presse et des joueurs</div></span>
            <input type="checkbox" checked={r.sansNotes} onChange={(e) => maj({ sansNotes: e.target.checked })} />
          </label>
          <label className="interrupteur">
            <span>Fond jaquette<div className="petit">La jaquette de ton jeu du moment, floutée derrière l’appli</div></span>
            <input type="checkbox" checked={r.vitrine} onChange={(e) => maj({ vitrine: e.target.checked })} />
          </label>
        </div>
      </Section>

      <Section titre="Défis du moment">
        <div className="pile">
          {lesDefis.map((d) => (
            <div key={d.id} className="pile" style={{ gap: 3 }}>
              <div className="ligne entre petit"><span style={{ color: 'var(--texte)' }}><Ico n={d.reussi ? 'coche' : 'vide'} taille={15} /> {d.nom}</span><span className="mono">{d.actuel}/{d.cible}</span></div>
              <div className="barre cyan" style={{ height: 5 }}><i style={{ width: `${(d.actuel / d.cible) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </Section>

      <Section titre={`Bilan ${annee}`} action={<div className="ligne" style={{ gap: 4 }}><button className="btn mini gris" onClick={() => setAnnee((a) => a - 1)} aria-label="Année précédente">‹</button><button className="btn mini gris" onClick={() => setAnnee((a) => a + 1)} aria-label="Année suivante" disabled={annee >= new Date().getFullYear()}>›</button></div>}>
        <div className="pile">
          <div className="grille3">
            <div className="panneau plat compteur cyan"><b>{bilan.finis.length}</b><span>finis</span></div>
            <div className="panneau plat compteur rose"><b>{bilan.achetes.length}</b><span>achetés</span></div>
            <div className="panneau plat compteur"><b style={{ fontSize: '1.05rem' }}>{euros(bilan.depense)}</b><span>dépensés</span></div>
          </div>
          <p className="petit" style={{ margin: 0 }}>{[bilan.heures ? `${bilan.heures} h de jeu notées` : '', bilan.genre ? `genre le plus fini : ${bilan.genre}` : '', `${bilan.veux} Je veux · ${bilan.non} Non`].filter(Boolean).join(' · ')}</p>
          <button className="btn mini gris" onClick={() => copier(texteBilan(bilan), 'Ton bilan est copié.')}>Copier mon bilan</button>
        </div>
      </Section>

      <Section titre="Ta pile">
        <p style={{ margin: 0 }}><b className="mono">{pile.length}</b> jeux à toi pas finis · il te faut <b className="mono">≈ {heuresPile} h</b> pour tout finir</p>
        <p className="petit" style={{ margin: '4px 0 0' }}>Durée moyenne RAWG moins tes heures notées{sansDuree ? ` · ${sansDuree} jeu(x) sans durée connue` : ''}.</p>
      </Section>

      <button className="panneau cliquable ligne entre" style={{ textAlign: 'left', width: '100%', color: 'inherit', font: 'inherit' }} onClick={() => { location.hash = 'pote'; }}>
        <span><b style={{ fontSize: '1.05rem' }}>Avec un pote</b><div className="petit">Jeux en commun, coops pour jouer à deux, prêts possibles</div></span>
        <span aria-hidden style={{ fontSize: '1.4rem' }}>›</span>
      </button>

      <Section titre="Tes goûts">
        <div className="pile">
          <div className="ligne entre"><span>Taux de oui</span><b className="mono">{pourcent(p.taux)}</b></div>
          {p.ouiPlus.length > 0 && <div><span className="petit">Tu dis oui plus souvent à</span><div className="ligne" style={{ marginTop: 4 }}>{p.ouiPlus.map((g) => <span key={g.code} className="pastille rose">{g.label}</span>)}</div></div>}
          {p.presqueNon.length > 0 && <div><span className="petit">Tu dis presque toujours non à</span><div className="ligne" style={{ marginTop: 4 }}>{p.presqueNon.map((g) => <span key={g.code} className="pastille">{g.label}</span>)}</div></div>}
          <div className="petit ligne"><span style={{ color: 'var(--oui)' }}>■ gardés</span><span>■ écartés</span></div>
          {p.genres.filter((g) => g.veux + g.non > 0).map((g) => (
            <div key={g.code} className="pile" style={{ gap: 3 }}>
              <div className="ligne entre petit"><span style={{ color: 'var(--texte)' }}>{g.label}</span><span className="mono">{g.veux} / {g.veux + g.non}</span></div>
              <div className="duo"><i className="o" style={{ width: `${(g.veux / (g.veux + g.non)) * 100}%` }} /><i className="x" style={{ width: `${(g.non / (g.veux + g.non)) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </Section>

      <Section titre="Ta façon de choisir">
        <table className="simple">
          <tbody>
            <tr><td>Je veux sortis depuis 2020</td><td className="n">{pourcent(p.facon.recentsVeux)}</td></tr>
            <tr><td>Écartés sortis depuis 2020</td><td className="n">{pourcent(p.facon.recentsNon)}</td></tr>
            <tr><td>Je veux jouables en solo</td><td className="n">{pourcent(p.facon.soloVeux)}</td></tr>
            <tr><td>Je veux incontournables</td><td className="n">{pourcent(p.facon.incontournables)}</td></tr>
            <tr><td>Je veux au moins très bons</td><td className="n">{pourcent(p.facon.tresBons)}</td></tr>
            <tr><td>Zombies ou fantasy gardés / écartés</td><td className="n">{p.facon.zfVeux} / {p.facon.zfNon}</td></tr>
            <tr><td>Panier : {p.facon.prixConnus} prix connus</td><td className="n">{euros(p.facon.totalPrix)}</td></tr>
            <tr><td>Prix moyen</td><td className="n">{euros(p.facon.moyennePrix)}</td></tr>
            {p.depensesConnues > 0 && <tr><td>Prix tapés de tes jeux à toi</td><td className="n">{euros(p.depensesConnues)}</td></tr>}
          </tbody>
        </table>
      </Section>

      <Section titre="Ta collection">
        <div className="pile">
          <Barres donnees={p.parStatut.map((s) => ({ label: s.label, n: s.n }))} />
          <div className="petit" style={{ marginTop: 6 }}>Par plateforme</div>
          <Barres donnees={p.parPlateforme} />
          <div className="petit" style={{ marginTop: 6 }}>Par époque</div>
          <Barres donnees={p.parDecennie} />
        </div>
      </Section>

      <Section titre="Trophées" className="large" action={<span className="petit mono">{trophees.filter((t) => t.debloque).length}/{trophees.length}</span>}>
        <div className="trophees">
          {trophees.map((t) => (
            <div key={t.id} className={`trophee ${t.debloque ? '' : 'bloque'}`} data-testid="trophee" title={t.condition}>
              <div className={`medaille m-${t.niveau}`} aria-hidden>{t.niveau.slice(0, 2).toUpperCase()}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="nom" style={{ fontWeight: 600, fontSize: '0.88rem' }}>{t.nom}</div>
                <div className="petit" style={{ fontSize: '0.72rem' }}>{t.condition}</div>
                {!t.debloque && <div className="barre cyan" style={{ height: 5, marginTop: 4 }}><i style={{ width: `${(t.actuel / Math.max(1, t.cible)) * 100}%` }} /></div>}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section titre="Copier et exporter">
        <div className="pile">
          <button className="btn second" onClick={() => copier(texteJeVeux(ctx), 'Ton panier est copié.')}>Copier mes Je veux</button>
          <button className="btn rose" onClick={() => copier(texteClaude(ctx, enleves.map((e) => e.jeu)), 'Tout est copié pour Claude.')}>Copier tout pour Claude</button>
          <button className="btn" onClick={() => telecharger(`ta-liste-ps5-${new Date().toISOString().slice(0, 10)}.csv`, texteCSV(ctx), 'text/csv;charset=utf-8')}>Exporter en tableur (Excel)</button>
        </div>
      </Section>

      <Section titre="Sauvegarde">
        <div className="pile">
          <p className="petit" style={{ margin: 0 }}>Tes choix restent sur cet appareil. Pour passer de l'iPhone au PC : « Copier ma sauvegarde » ici, puis colle-la là-bas dans « Restaurer ».</p>
          {rappelExport(localStorage) && <p style={{ margin: 0, color: 'var(--alerte)' }}>Ta dernière sauvegarde date de plus de 14 jours.</p>}
          <div className="grille2">
            <button className="btn" onClick={exporter}>Exporter ma sauvegarde</button>
            <button className="btn" onClick={() => { copier(texteSauvegarde(), 'Ta sauvegarde est copiée.'); noterExport(localStorage); forcer((n) => n + 1); }}>Copier ma sauvegarde</button>
          </div>
          <details className="repli">
            <summary>Restaurer</summary>
            <div className="pile">
              {lireCopies(localStorage).length > 0 && (
                <div className="pile" style={{ gap: 4 }}>
                  <span className="petit">Copies automatiques (une par jour, dans cet appareil) :</span>
                  {lireCopies(localStorage).map((c) => (
                    <button key={c.date} className="btn mini gris" onClick={() => preparer(c.texte)}>{new Date(c.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {c.nb} choix</button>
                  ))}
                </div>
              )}
              <label className="btn gris">
                Choisir un fichier
                <input ref={fichier} type="file" accept="application/json,.json,.txt" className="visuellement-cache" aria-label="Fichier de sauvegarde" onChange={async (e) => { const f = e.target.files?.[0]; if (f) preparer(await f.text()); }} />
              </label>
              <textarea className="champ" placeholder="…ou colle ta sauvegarde ici" aria-label="Texte de sauvegarde" value={texteRestaure} onChange={(e) => setTexteRestaure(e.target.value)} style={{ minHeight: 80 }} />
              <button className="btn gris" onClick={() => preparer(texteRestaure)} disabled={!texteRestaure.trim()}>Lire le texte collé</button>
            </div>
          </details>
          {erreur && <p style={{ margin: 0, color: 'var(--alerte)' }}>{erreur}</p>}
          {apercu && (
            <div className="panneau alerte pile" data-testid="apercu-restauration">
              <b>Aperçu</b>
              <span>Sauvegarde : {compte(apercu.choix)}{apercu.date ? ` · du ${new Date(apercu.date).toLocaleDateString('fr-FR')}` : ''}.</span>
              {(() => { const inconnus = Object.keys(apercu.choix).filter((k) => !ids.has(k)).length; return inconnus ? <span className="petit">{inconnus} choix concernent des jeux absents ici (découvertes pas encore chargées) : ils sont gardés.</span> : null; })()}
              {apercu.integre === true && <span className="petit" style={{ color: 'var(--oui)' }}>✓ Sauvegarde intacte (empreinte vérifiée)</span>}
              {apercu.integre === false && <span className="petit" style={{ color: 'var(--alerte)' }}>⚠ L’empreinte ne correspond pas : le fichier a été modifié ou abîmé. Vérifie avant de restaurer.</span>}
              {(() => {
                const d = diffChoix(choix, apercu.choix);
                const nom = (id: string) => ctx.donnees.jeux.find((j) => gid(j.n) === id)?.n ?? id;
                return (
                  <div className="pile petit" style={{ gap: 2 }} data-testid="diff-sauvegarde">
                    <span><b>{d.statuts.length}</b> statut(s) changent · <b>{d.nouveaux.length}</b> jeu(x) en plus · <b>{d.perdus.length}</b> en moins · {d.autres} autre(s) détail(s)</span>
                    {d.statuts.slice(0, 6).map((x) => <span key={x.id}>{nom(x.id)} : {STATUTS_LIB(x.de)} → {STATUTS_LIB(x.a)}</span>)}
                    {d.perdus.length > 0 && <span style={{ color: 'var(--alerte)' }}>Perdus si tu restaures : {d.perdus.slice(0, 5).map(nom).join(', ')}{d.perdus.length > 5 ? '…' : ''}</span>}
                  </div>
                );
              })()}
              <span className="petit">Maintenant : {compte(choix)}. Tes choix actuels seront remplacés.</span>
              <div className="grille2">
                <button className="btn gris" onClick={() => setApercu(null)}>Annuler</button>
                <button className="btn rose" onClick={valider}>Restaurer</button>
              </div>
            </div>
          )}
        </div>
      </Section>

      <Section titre="Hors ligne">
        <div className="pile">
          <p className="petit" style={{ margin: 0 }}>L’appli marche sans réseau. Pour avoir aussi les jaquettes de tes jeux (pas toutes les découvertes), charge-les une fois en Wi-Fi.</p>
          <button className="btn" onClick={garderHorsLigne} disabled={horsLigne.endsWith('…')}>Garder les jaquettes hors ligne</button>
          {horsLigne && <span className="petit" aria-live="polite">{horsLigne}</span>}
        </div>
      </Section>

      <Section titre="Ta bibliothèque">
        <details className="repli">
          <summary>{ctx.donnees.bibliotheque.length} jeux notés à la main</summary>
          <ul style={{ margin: 0, paddingLeft: 18 }} className="petit">
            {ctx.donnees.bibliotheque.map((b) => <li key={b} style={{ color: 'var(--texte)' }}>{b}</li>)}
          </ul>
        </details>
      </Section>

      <Section titre="Données RAWG">
        <div className="pile">
          <p className="petit" style={{ margin: 0 }}>
            Jaquettes, captures, notes et dates « RAWG » viennent de rawg.io.{' '}
            {catalogue?.jeux?.length ? <>Découvertes : <span className="mono">{catalogue.jeux.length}</span> jeux ({catalogue.regle}).</> : 'Découvertes pas encore chargées.'}
          </p>
          <button className="btn plein" onClick={() => setDiag(true)}>Diagnostic (jeux enlevés par le tri, jaquettes, santé des données)</button>
        </div>
      </Section>
      <div className="large"><CreditRawg /></div>
      {modal}
    </div>
  );
}
