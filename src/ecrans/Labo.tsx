import { useMemo, useState } from 'react';
import { useEtat } from '../etat';
import { Barres, CreditRawg, EtatVide, Fiche, Section, telecharger } from '../composants';
import { Rangee } from './Accueil';
import { aLaDate, anglesMorts, argent, conseils, divergences, frise, projection, ps4ps5, records, rythme, studios, tempsPile, texteArchive, variete, zeroAchat, type Conseil } from '../analyse';
import { euros, pourcent } from '../logique';
import type { Jeu } from '../types';
import { Ico } from '../icones';

type Onglet = 'conseils' | 'temps' | 'argent' | 'gouts' | 'frise';
const ONGLETS: [Onglet, string][] = [['conseils', 'Conseils'], ['temps', 'Temps'], ['argent', 'Argent'], ['gouts', 'Goûts'], ['frise', 'Frise']];
const CLE_H = 'ta-liste-ps5:heures-semaine';
const CLE_ZERO = 'ta-liste-ps5:zero-achat';

/** Radar des genres (SVG, sans bibliothèque). */
function Radar({ axes }: { axes: { label: string; n: number }[] }) {
  const max = Math.max(1, ...axes.map((a) => a.n));
  const N = axes.length;
  const pt = (i: number, r: number) => { const a = (Math.PI * 2 * i) / N - Math.PI / 2; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; };
  const poly = axes.map((a, i) => pt(i, 8 + (a.n / max) * 34).join(',')).join(' ');
  return (
    <svg viewBox="-12 -6 124 112" className="radar" role="img" aria-label={`Tes genres : ${axes.map((a) => `${a.label} ${a.n}`).join(', ')}`}>
      {[0.33, 0.66, 1].map((k) => <polygon key={k} points={axes.map((_, i) => pt(i, 8 + k * 34).join(',')).join(' ')} className="radar-grille" />)}
      <polygon points={poly} className="radar-forme" />
      {axes.map((a, i) => { const [x, y] = pt(i, 47); return <text key={a.label} x={x} y={y} textAnchor={x < 45 ? 'end' : x > 55 ? 'start' : 'middle'} dominantBaseline="middle">{a.label.split(' ')[0]} {a.n}</text>; })}
    </svg>
  );
}

function ListeConseil({ c, ouvrir }: { c: Conseil; ouvrir: (j: Jeu) => void }) {
  return (
    <details className={`repli conseil ${c.ton}`} data-testid="conseil">
      <summary><Ico n={c.icone} taille={18} className={`ton-${c.ton}`} /> <b>{c.titre}</b> <span className="pastille">{c.jeux.length}</span></summary>
      <p className="petit" style={{ margin: '0 0 6px' }}>{c.detail}</p>
      <Rangee jeux={c.jeux.slice(0, 20)} ouvrir={ouvrir} />
    </details>
  );
}

/** Labo : analyse de ta collection, calculée dans l'appareil. */
export function Labo({ retour }: { retour: () => void }) {
  const { ctx, infoRawg } = useEtat();
  const [onglet, setOnglet] = useState<Onglet>(() => (location.hash.split('?')[1] as Onglet) || 'conseils');
  const [fiche, setFiche] = useState<Jeu | null>(null);
  const [hSemaine, setHSemaine] = useState(() => Number(localStorage.getItem(CLE_H)) || 8);
  const [zero, setZero] = useState(() => localStorage.getItem(CLE_ZERO));
  const [date, setDate] = useState(() => new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10));
  const lesConseils = useMemo(() => conseils(ctx, infoRawg), [ctx, infoRawg]);
  const r = useMemo(() => rythme(ctx), [ctx]);
  const t = useMemo(() => tempsPile(ctx, infoRawg, hSemaine), [ctx, infoRawg, hSemaine]);
  const ar = useMemo(() => argent(ctx), [ctx]);
  const rec = useMemo(() => records(ctx, infoRawg), [ctx, infoRawg]);
  const z = zero ? zeroAchat(ctx, zero) : null;

  return (
    <div className="ecran labo">
      <div className="ligne entre sans-impression">
        <button className="btn mini gris rond retour-doublon" onClick={retour}>‹ Retour</button>
        <div className="ligne" style={{ gap: 6 }}>
          <button className="btn mini gris" onClick={() => window.print()} title="Imprimer ou enregistrer en PDF"><Ico n="imprimer" taille={16} /> PDF</button>
          <button className="btn mini gris" onClick={() => telecharger(`ma-collection-${new Date().toISOString().slice(0, 10)}.html`, texteArchive(ctx, infoRawg), 'text/html;charset=utf-8')} title="Fichier qui s'ouvre sans l'appli"><Ico n="archive" taille={16} /> Archive</button>
        </div>
      </div>
      <h1 className="titre-neon">Labo</h1>
      <div className="segment sans-impression" role="tablist" aria-label="Analyses">
        {ONGLETS.map(([id, l]) => <button key={id} role="tab" aria-selected={onglet === id} aria-pressed={onglet === id} onClick={() => setOnglet(id)}>{l}</button>)}
      </div>

      {onglet === 'conseils' && (
        <Section titre="Conseils de la semaine">
          {lesConseils.length === 0 ? <EtatVide icone="etincelle" texte="Rien à signaler : ta collection est nickel." /> : <div className="pile">{lesConseils.map((c) => <ListeConseil key={c.id} c={c} ouvrir={setFiche} />)}</div>}
          <p className="petit" style={{ margin: '8px 0 0' }}>Calculé sur tes dates, prix et statuts notés dans l’appli.</p>
        </Section>
      )}

      {onglet === 'temps' && (
        <>
          <Section titre="Ta pile">
            <label className="ligne petit" style={{ gap: 8 }}>
              Je joue environ
              <select className="champ" style={{ width: 'auto' }} aria-label="Heures de jeu par semaine" value={hSemaine} onChange={(e) => { const v = Number(e.target.value); setHSemaine(v); localStorage.setItem(CLE_H, String(v)); }}>
                {[2, 4, 6, 8, 10, 15, 20, 30].map((h) => <option key={h} value={h}>{h} h</option>)}
              </select>
              par semaine
            </label>
            <div className="grille3" style={{ marginTop: 10 }}>
              <div className="panneau plat compteur"><b>{t.total}</b><span>heures à jouer</span></div>
              <div className="panneau plat compteur jaune"><b>{t.semaines ?? '—'}</b><span>semaines</span></div>
              <div className="panneau plat compteur cyan"><b>{t.finissables3Mois}</b><span>finissables en 3 mois</span></div>
            </div>
            <p className="petit" style={{ margin: '8px 0 0' }}>{t.pile} jeux à toi pas finis. Durée moyenne RAWG moins ton avancement{t.sansDuree ? ` · ${t.sansDuree} sans durée connue` : ''}.</p>
          </Section>
          <Section titre="Ton rythme (6 derniers mois)">
            <table className="simple"><tbody>
              <tr><td>Achats par mois</td><td className="n">{r.achatsParMois}</td></tr>
              <tr><td>Jeux finis par mois</td><td className="n">{r.finsParMois}</td></tr>
              <tr><td>Jeux pas commencés</td><td className="n">{r.pasCommences}</td></tr>
              <tr><td>Pour les finir à ce rythme</td><td className="n">{r.saturation != null ? `${r.saturation} mois` : '—'}</td></tr>
            </tbody></table>
            <p style={{ margin: '8px 0 0' }}>Tendance : <b>{r.tendance}</b>.</p>
            <div className="grille2" style={{ marginTop: 8 }}>
              {[6, 12].map((m) => { const p = projection(ctx, r, m); return <div key={m} className="panneau plat pile" style={{ gap: 2 }}><b>Dans {m} mois</b><span className="petit">{p.possedes} jeux à toi · {p.finis} finis · {p.pasCommences} pas commencés</span></div>; })}
            </div>
            <p className="petit" style={{ margin: '6px 0 0' }}>Projection : ton rythme actuel prolongé, pas une prévision.</p>
          </Section>
        </>
      )}

      {onglet === 'argent' && (
        <>
          <Section titre="Ce que t’ont coûté tes jeux">
            <div className="grille3">
              <div className="panneau plat compteur"><b style={{ fontSize: '1.1rem' }}>{euros(ar.total)}</b><span>{ar.nbAchats} achats notés</span></div>
              <div className="panneau plat compteur cyan"><b style={{ fontSize: '1.1rem' }}>{euros(ar.revendu)}</b><span>récupérés</span></div>
              <div className="panneau plat compteur rose"><b style={{ fontSize: '1.1rem' }}>{euros(ar.net)}</b><span>coût net</span></div>
            </div>
            <table className="simple" style={{ marginTop: 8 }}><tbody>
              <tr><td>Argent qui dort ({ar.nbDormants} pas commencés ou abandonnés)</td><td className="n">{euros(ar.dormant)}</td></tr>
              <tr><td>Économies (prix payé sous le plus haut prix que tu avais vu)</td><td className="n">{euros(ar.economies)}</td></tr>
              <tr><td>À revendre ({ar.revente.jeux.length} jeux{ar.revente.sansPrix ? `, ${ar.revente.sansPrix} sans prix` : ''})</td><td className="n">{euros(ar.revente.total)}</td></tr>
            </tbody></table>
            {ar.sansPrix > 0 && <p className="petit" style={{ margin: '6px 0 0' }}>{ar.sansPrix} achat(s) sans prix : non comptés.</p>}
          </Section>
          <Section titre="12 derniers mois (€)"><Barres donnees={ar.parMois} /></Section>
          <Section titre="Par genre">
            <table className="simple"><tbody>
              {ar.parGenre.map((g) => <tr key={g.label}><td>{g.label} <span className="petit">({g.n})</span></td><td className="n">{g.euros} €{g.parHeure != null ? ` · ${euros(g.parHeure)}/h` : ''}</td></tr>)}
            </tbody></table>
            <div className="petit" style={{ marginTop: 8 }}>Par saison</div>
            <Barres donnees={ar.saisons} />
            {ar.origines.length > 0 && <><div className="petit" style={{ marginTop: 8 }}>D’où viennent tes jeux</div><Barres donnees={ar.origines} /></>}
          </Section>
          <Section titre="Défi zéro achat">
            {z ? (
              <div className="pile">
                <p style={{ margin: 0 }}><b className="mono">{z.jours}</b> jours depuis le {new Date(zero!).toLocaleDateString('fr-FR')} · <b>{z.achats}</b> achat(s) ({euros(z.depense)})</p>
                <p style={{ margin: 0 }}>Argent pas dépensé (estimation sur ta moyenne de {euros(z.moyenneMois)}/mois) : <b className="mono" style={{ color: 'var(--oui)' }}>{euros(z.evite)}</b></p>
                <button className="btn mini gris" onClick={() => { localStorage.removeItem(CLE_ZERO); setZero(null); }}>Arrêter le défi</button>
              </div>
            ) : (
              <button className="btn" onClick={() => { const d = new Date().toISOString(); localStorage.setItem(CLE_ZERO, d); setZero(d); }}>Lancer le défi : plus aucun achat</button>
            )}
          </Section>
        </>
      )}

      {onglet === 'gouts' && <Gouts ouvrir={setFiche} />}

      {onglet === 'frise' && (
        <>
          <Section titre="Machine à remonter le temps">
            <input className="champ" type="date" aria-label="Date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
            {(() => {
              const a = aLaDate(ctx, date);
              return (
                <div className="pile" style={{ marginTop: 8 }}>
                  <p style={{ margin: 0 }}>Le {new Date(date).toLocaleDateString('fr-FR')} : <b>{a.possedes.length}</b> jeux achetés, <b>{a.finis.length}</b> finis, <b>{a.enCours.length}</b> en cours.</p>
                  {a.enCours.length > 0 && <Rangee jeux={a.enCours} ouvrir={setFiche} />}
                  <p className="petit" style={{ margin: 0 }}>D’après les dates notées dans l’appli{a.plusVieilleDate ? ` (la plus ancienne : ${new Date(a.plusVieilleDate).toLocaleDateString('fr-FR')})` : ''}.</p>
                </div>
              );
            })()}
          </Section>
          <Section titre="Records">
            {rec.length ? (
              <div className="pile" style={{ gap: 4 }}>
                {rec.map((x) => <button key={x.titre} className="ligne entre resultat" onClick={() => setFiche(x.jeu)}><span style={{ textAlign: 'left' }}><span className="petit">{x.titre}</span><br /><b>{x.jeu.n}</b></span><span className="mono">{x.valeur}</span></button>)}
              </div>
            ) : <p className="petit">Note tes heures, prix et notes pour voir tes records.</p>}
          </Section>
          <Section titre="Ta frise">
            <Frise ouvrir={setFiche} />
          </Section>
        </>
      )}
      <CreditRawg />
      {fiche && <Fiche jeu={fiche} fermer={() => setFiche(null)} />}
    </div>
  );
}

function Frise({ ouvrir }: { ouvrir: (j: Jeu) => void }) {
  const { ctx } = useEtat();
  const f = useMemo(() => frise(ctx), [ctx]);
  if (!f.length) return <p className="petit">Rien encore : achats, débuts et fins s’ajoutent ici automatiquement.</p>;
  return (
    <ol className="frise">
      {f.slice(0, 24).map((m) => (
        <li key={m.mois}>
          <b>{new Date(`${m.mois}-15`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</b>
          <ul>{m.moments.map((x, i) => <li key={i}><button className="lien" onClick={() => ouvrir(x.jeu)}><Ico n={x.icone} taille={15} /> {x.jeu.n}</button> <span className="petit">{x.quoi}</span></li>)}</ul>
        </li>
      ))}
    </ol>
  );
}

function Gouts({ ouvrir }: { ouvrir: (j: Jeu) => void }) {
  const { ctx, infoRawg } = useEtat();
  const v = useMemo(() => variete(ctx), [ctx]);
  const am = useMemo(() => anglesMorts(ctx, infoRawg), [ctx, infoRawg]);
  const dv = useMemo(() => divergences(ctx, infoRawg), [ctx, infoRawg]);
  const st = useMemo(() => studios(ctx, infoRawg), [ctx, infoRawg]);
  const gen = useMemo(() => ps4ps5(ctx, infoRawg), [ctx, infoRawg]);
  return (
    <>
      <Section titre="Ton ADN de joueur">
        <Radar axes={v.axes} />
        <p style={{ margin: 0 }}><b>{v.touches}</b> genres sur {v.total}{v.dominant ? <> · <b>{v.dominant.label}</b> fait {pourcent(v.dominant.part)} de tes jeux gardés</> : ''}.</p>
      </Section>
      <Section titre="Tes angles morts">
        {am.length ? am.map((a) => (
          <div key={a.g} className="pile" style={{ gap: 4, marginBottom: 10 }}>
            <span><b>{a.label}</b> <span className="petit">: {a.miens} chez toi, {a.bons} très bien notés à découvrir</span></span>
            <Rangee jeux={a.exemples} ouvrir={ouvrir} />
          </div>
        )) : <p className="petit">Pas d’angle mort net.</p>}
      </Section>
      <Section titre="Toi contre la presse">
        {dv.n === 0 ? <p className="petit">Mets ta note (sur 10) dans la fiche de tes jeux pour voir où tu n’es pas d’accord.</p> : (
          <div className="grille2">
            <div className="pile" style={{ gap: 4 }}><span className="petit">Tu aimes plus qu’eux</span>{dv.plus.map((x) => <button key={x.jeu.n} className="lien" onClick={() => ouvrir(x.jeu)}>{x.jeu.n} <span className="mono">+{x.ecart}</span></button>)}{!dv.plus.length && <span className="petit">—</span>}</div>
            <div className="pile" style={{ gap: 4 }}><span className="petit">Tu aimes moins</span>{dv.moins.map((x) => <button key={x.jeu.n} className="lien" onClick={() => ouvrir(x.jeu)}>{x.jeu.n} <span className="mono">{x.ecart}</span></button>)}{!dv.moins.length && <span className="petit">—</span>}</div>
          </div>
        )}
        <p className="petit" style={{ margin: '6px 0 0' }}>Écart entre ta note × 10 et la note RAWG sur 100.</p>
      </Section>
      <Section titre="Tes studios">
        {st.length ? (
          <table className="simple"><tbody>{st.map((s) => <tr key={s.nom}><td>{s.nom}</td><td className="n">{s.jeux.length} jeux{s.moyenne != null ? ` · ${s.moyenne}/10` : ''}</td></tr>)}</tbody></table>
        ) : <p className="petit">Les studios arrivent avec la prochaine mise à jour RAWG du site.</p>}
      </Section>
      <Section titre="PS4 contre PS5">
        <table className="simple"><thead><tr><th /><th>PS4</th><th>PS5</th></tr></thead><tbody>
          <tr><td>Jeux gardés</td><td className="n">{gen.ps4.n}</td><td className="n">{gen.ps5.n}</td></tr>
          <tr><td>Note moyenne (RAWG)</td><td className="n">{gen.ps4.note ?? '—'}</td><td className="n">{gen.ps5.note ?? '—'}</td></tr>
          <tr><td>Année moyenne</td><td className="n">{gen.ps4.annee || '—'}</td><td className="n">{gen.ps5.annee || '—'}</td></tr>
          <tr><td>Genre n° 1</td><td className="n">{gen.ps4.genre ?? '—'}</td><td className="n">{gen.ps5.genre ?? '—'}</td></tr>
        </tbody></table>
      </Section>
    </>
  );
}
