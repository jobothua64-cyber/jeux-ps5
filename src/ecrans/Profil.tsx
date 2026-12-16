import { useRef, useState } from 'react';
import { useEtat } from '../etat';
import { CreditRawg, Section, useCopier } from '../composants';
import { euros, niveau, pourcent, rang, texteClaude, texteJeVeux, XP_PAR_NIVEAU } from '../logique';
import { creerSauvegarde, lireSauvegarde, nomFichierSauvegarde, noterExport, rappelExport } from '../sauvegarde';
import type { MesChoix } from '../types';
import { Diagnostic } from './Diagnostic';

export function ProfilEcran() {
  const { ctx, choix, profil: p, trophees, xp, remplacerChoix, notifier } = useEtat();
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

  const exporter = () => {
    const blob = new Blob([texteSauvegarde()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = nomFichierSauvegarde();
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    noterExport(localStorage);
    forcer((n) => n + 1);
  };

  const preparer = (texte: string) => {
    const r = lireSauvegarde(texte);
    if (!r) { setApercu(null); setErreur('Je ne reconnais pas cette sauvegarde.'); return; }
    setErreur('');
    setApercu(r);
  };

  const lireFichier = async (f: File | undefined) => {
    if (!f) return;
    preparer(await f.text());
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
    return `${v.length} choix : ${n('veux')} Je veux, ${n('non')} écartés, ${n('aie')} à toi, ${n('fini')} finis`;
  };

  return (
    <div className="ecran">
      <h1 className="titre-neon">Profil</h1>

      <section className="panneau rose viseur">
        <div className="ligne entre">
          <div><span className="mono" style={{ fontSize: '1.6rem', color: 'var(--rose)' }}>Niv. {niv}</span> · <b>{rang(niv)}</b></div>
          <span className="mono">{xp} XP</span>
        </div>
        <div className="barre" style={{ marginTop: 8 }}><i style={{ width: `${((xp % XP_PAR_NIVEAU) / XP_PAR_NIVEAU) * 100}%` }} /></div>
      </section>

      <Section titre="Tes stats">
        <div className="grille2">
          <div className="panneau compteur rose"><b>{pourcent(p.taux)}</b><span>Taux de oui</span></div>
          <div className="panneau compteur"><b>{p.veux}</b><span>Je veux</span></div>
          <div className="panneau compteur"><b>{p.non}</b><span>Écartés</span></div>
          <div className="panneau compteur"><b>{p.aie + p.fini}</b><span>À toi (dont {p.fini} finis)</span></div>
        </div>
        {p.ouiPlus.length > 0 && <p><b>Tu dis oui plus souvent à :</b> {p.ouiPlus.map((g) => `${g.label} (${pourcent(g.taux)})`).join(', ')}</p>}
        {p.presqueNon.length > 0 && <p><b>Tu dis presque toujours non à :</b> {p.presqueNon.map((g) => `${g.label} (${pourcent(g.taux)})`).join(', ')}</p>}
        <table className="simple">
          <thead><tr><th>Genre</th><th style={{ textAlign: 'right' }}>Gardés</th><th style={{ textAlign: 'right' }}>Écartés</th></tr></thead>
          <tbody>
            {p.genres.map((g) => (
              <tr key={g.code}><td>{g.label}</td><td className="n">{g.veux}</td><td className="n">{g.non}</td></tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section titre="Ta façon de choisir">
        <table className="simple">
          <tbody>
            <tr><td>Je veux sortis depuis 2020</td><td className="n">{pourcent(p.facon.recentsVeux)}</td></tr>
            <tr><td>Écartés sortis depuis 2020</td><td className="n">{pourcent(p.facon.recentsNon)}</td></tr>
            <tr><td>Je veux jouables en solo</td><td className="n">{pourcent(p.facon.soloVeux)}</td></tr>
            <tr><td>Je veux incontournables</td><td className="n">{pourcent(p.facon.incontournables)}</td></tr>
            <tr><td>Je veux au moins très bons</td><td className="n">{pourcent(p.facon.tresBons)}</td></tr>
            <tr><td>Zombies ou fantasy gardés</td><td className="n">{p.facon.zfVeux}</td></tr>
            <tr><td>Zombies ou fantasy écartés</td><td className="n">{p.facon.zfNon}</td></tr>
            <tr><td>Prix connus de tes Je veux ({p.facon.prixConnus})</td><td className="n">{euros(p.facon.totalPrix)}</td></tr>
            <tr><td>Prix moyen</td><td className="n">{euros(p.facon.moyennePrix)}</td></tr>
          </tbody>
        </table>
      </Section>

      <Section titre="Trophées">
        <p className="petit" style={{ margin: 0 }}><span className="mono">{trophees.filter((t) => t.debloque).length}</span> / {trophees.length} débloqués</p>
        {trophees.map((t) => (
          <div key={t.id} className={`trophee ${t.debloque ? '' : 'bloque'}`} data-testid="trophee">
            <div className={`medaille m-${t.niveau}`} aria-hidden>{t.niveau.slice(0, 2).toUpperCase()}</div>
            <div>
              <div className="nom" style={{ fontWeight: 600 }}>{t.nom} <span className="petit">· {t.niveau}</span></div>
              <div className="petit">{t.condition}</div>
              {!t.debloque && (
                <div className="ligne" style={{ flexWrap: 'nowrap' }}>
                  <div className="barre cyan" style={{ flex: 1 }}><i style={{ width: `${(t.actuel / Math.max(1, t.cible)) * 100}%` }} /></div>
                  <span className="petit mono">{t.actuel} / {t.cible}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </Section>

      <Section titre="Copier">
        <div className="pile">
          <button className="btn cyan" onClick={() => copier(texteJeVeux(ctx), 'Tes Je veux sont copiés.')}>Copier mes Je veux</button>
          <button className="btn rose" onClick={() => copier(texteClaude(ctx), 'Tout est copié pour Claude.')}>Copier tout pour Claude</button>
        </div>
      </Section>

      <Section titre="Sauvegarde">
        <div className="pile">
          <p className="petit" style={{ margin: 0 }}>Tes choix restent sur ce téléphone. Fais une sauvegarde de temps en temps.</p>
          {rappelExport(localStorage) && <p style={{ margin: 0, color: 'var(--jaune)' }}>Ta dernière sauvegarde date de plus de 14 jours.</p>}
          <button className="btn" onClick={exporter}>Exporter ma sauvegarde</button>
          <button className="btn" onClick={() => { copier(texteSauvegarde(), 'Ta sauvegarde est copiée.'); noterExport(localStorage); forcer((n) => n + 1); }}>Copier ma sauvegarde</button>
          <h3 style={{ marginTop: 8 }}>Restaurer</h3>
          <label className="btn gris">
            Choisir un fichier
            <input ref={fichier} type="file" accept="application/json,.json,.txt" className="visuellement-cache" aria-label="Fichier de sauvegarde" onChange={(e) => lireFichier(e.target.files?.[0])} />
          </label>
          <textarea className="champ" placeholder="…ou colle ta sauvegarde ici" aria-label="Texte de sauvegarde" value={texteRestaure} onChange={(e) => setTexteRestaure(e.target.value)} style={{ minHeight: 90 }} />
          <button className="btn gris" onClick={() => preparer(texteRestaure)} disabled={!texteRestaure.trim()}>Lire le texte collé</button>
          {erreur && <p style={{ margin: 0, color: 'var(--jaune)' }}>{erreur}</p>}
          {apercu && (
            <div className="panneau alerte pile" data-testid="apercu-restauration">
              <b>Aperçu</b>
              <span>Sauvegarde : {compte(apercu.choix)}{apercu.date ? ` · du ${new Date(apercu.date).toLocaleDateString('fr-FR')}` : ''}.</span>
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
        <p className="petit" style={{ margin: '0 0 6px' }}>Les jeux que tu as déjà.</p>
        <ul style={{ margin: 0, paddingLeft: 18 }} className="petit">
          {ctx.donnees.bibliotheque.map((b) => <li key={b} style={{ color: 'var(--texte)' }}>{b}</li>)}
        </ul>
      </Section>

      <Section titre="RAWG">
        <p className="petit" style={{ margin: '0 0 8px' }}>Les jaquettes, captures, notes Metacritic et dates de sortie affichées viennent de RAWG.</p>
        <button className="btn plein" onClick={() => setDiag(true)}>Diagnostic RAWG</button>
      </Section>
      <CreditRawg />
      {modal}
    </div>
  );
}
