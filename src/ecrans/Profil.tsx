import { useRef, useState } from 'react';
import { useEtat } from '../etat';
import { THEMES, useReglages } from '../reglages';
import { Barres, CreditRawg, Section, telecharger, useCopier } from '../composants';
import { euros, gid, niveau, pourcent, rang, texteClaude, texteCSV, texteJeVeux, XP_PAR_NIVEAU } from '../logique';
import { creerSauvegarde, lireSauvegarde, nomFichierSauvegarde, noterExport, rappelExport } from '../sauvegarde';
import type { MesChoix } from '../types';
import { Diagnostic } from './Diagnostic';

export function ProfilEcran() {
  const { ctx, choix, profil: p, trophees, xp, remplacerChoix, notifier, catalogue } = useEtat();
  const { r, maj } = useReglages();
  const { copier, modal } = useCopier();
  const [diag, setDiag] = useState(false);
  const [texteRestaure, setTexteRestaure] = useState('');
  const [apercu, setApercu] = useState<{ choix: MesChoix; date: string | null } | null>(null);
  const [erreur, setErreur] = useState('');
  const fichier = useRef<HTMLInputElement>(null);
  const [, forcer] = useState(0);

  if (diag) return <Diagnostic fermer={() => setDiag(false)} />;

  const niv = niveau(xp);
  const texteSauvegarde = () => JSON.stringify(creerSauvegarde(choix), null, 1);
  const ids = new Set(ctx.donnees.jeux.map((j) => gid(j.n)));

  const exporter = () => {
    telecharger(nomFichierSauvegarde(), texteSauvegarde(), 'application/json');
    noterExport(localStorage);
    forcer((n) => n + 1);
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
    notifier('Sauvegarde', `${Object.keys(apercu.choix).length} choix restaurés`);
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
      </section>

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
        </div>
      </Section>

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
          <button className="btn rose" onClick={() => copier(texteClaude(ctx), 'Tout est copié pour Claude.')}>Copier tout pour Claude</button>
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
              <span className="petit">Maintenant : {compte(choix)}. Tes choix actuels seront remplacés.</span>
              <div className="grille2">
                <button className="btn gris" onClick={() => setApercu(null)}>Annuler</button>
                <button className="btn rose" onClick={valider}>Restaurer</button>
              </div>
            </div>
          )}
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
          <button className="btn plein" onClick={() => setDiag(true)}>Diagnostic RAWG</button>
        </div>
      </Section>
      <div className="large"><CreditRawg /></div>
      {modal}
    </div>
  );
}
