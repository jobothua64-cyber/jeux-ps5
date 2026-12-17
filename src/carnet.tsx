import { useState } from 'react';
import { Ico, type NomIcone } from './icones';
import { useEtat } from './etat';
import { Segment } from './composants';
import { CourbePrix } from './fiche-extras';
import { estPossede, euros, statutDe } from './logique';
import { HUMEURS, ORIGINES, statsSessions, verdict } from './analyse';
import type { Choix, Jeu } from './types';

const nombre = (t: string) => { const n = parseFloat(t.replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };
const RESSENTIS: [number, NomIcone, string][] = [[1, 'triste', 'Bof'], [2, 'bof', 'Bien'], [3, 'super', 'Génial']];

/** Avis d'achat expliqué (jamais de pourcentage : décision du 16/12/2026). */
export function BlocVerdict({ jeu }: { jeu: Jeu }) {
  const { ctx, infoRawg, profil } = useEtat();
  const v = verdict(ctx, jeu, infoRawg, profil);
  if (!v || !v.raisons.length) return null;
  const couleur = v.mot === 'Fonce' ? 'var(--oui)' : v.mot === 'Passe' ? 'var(--doux)' : 'var(--alerte)';
  return (
    <div className="panneau plat pile verdict" data-testid="verdict" style={{ gap: 4, borderLeft: `4px solid ${couleur}` }}>
      <div className="ligne entre"><b>Mon avis : <span style={{ color: couleur }}>{v.mot}</span></b><span className="petit">d’après tes choix</span></div>
      <ul className="petit" style={{ margin: 0, paddingLeft: 16 }}>{v.raisons.map((r) => <li key={r}>{r}</li>)}</ul>
    </div>
  );
}

/** Carnet d'un jeu : reprise, sessions, souvenirs, installé, origine, pause, revente réelle. */
export function Carnet({ jeu, c }: { jeu: Jeu; c: Choix }) {
  const { ctx, modifierChoix, notifier } = useEtat();
  const st = statutDe(ctx, jeu);
  const aMoi = estPossede(st);
  const [reprise, setReprise] = useState(c.reprise ?? '');
  const [pourquoi, setPourquoi] = useState(c.pourquoi ?? '');
  const [souvenir, setSouvenir] = useState('');
  const [min, setMin] = useState(60);
  const [frais, setFrais] = useState(c.frais != null ? String(c.frais).replace('.', ',') : '');
  const [vendu, setVendu] = useState(c.vendu ? String(c.vendu[1]).replace('.', ',') : '');
  const s = statsSessions(c);

  const session = (ressenti: number | null) => {
    const maintenant = new Date().toISOString();
    const heures = Math.round(((c.heures ?? 0) + min / 60) * 10) / 10;
    const p: Partial<Choix> = { sessions: [...(c.sessions ?? []), [maintenant, min, ressenti, c.avance ?? null]].slice(-200) as Choix['sessions'], heures, maj: maintenant };
    if (st === 'aie') { p.statut = 'encours'; p.debut = c.debut ?? maintenant; }
    if (c.pause) p.pause = undefined;
    modifierChoix(jeu, p);
    notifier('Session notée', `${min} min sur ${jeu.n} · ${heures} h au total`);
  };

  if (!aMoi) {
    return (
      <details className="repli">
        <summary>Pourquoi ce choix ?{c.pourquoi ? ' ✎' : ''}</summary>
        <textarea className="champ" style={{ minHeight: 60, fontFamily: 'var(--corps)' }} placeholder="Ex. : trop cher pour sa durée, j’attends une version complète…" aria-label="Pourquoi ce choix" value={pourquoi} onChange={(e) => setPourquoi(e.target.value)} onBlur={() => modifierChoix(jeu, { pourquoi: pourquoi.trim() || undefined })} />
      </details>
    );
  }

  const cout = (c.achat?.[1] ?? 0) + (c.frais ?? 0) - (c.vendu?.[1] ?? 0);
  return (
    <div className="panneau plat pile carnet" data-testid="carnet">
      <div className="ligne entre"><b className="ligne" style={{ gap: 6 }}><Ico n="carnet" taille={18} />Carnet</b>{s.n > 0 && <span className="petit mono">{s.n} sessions · {Math.round(s.minutes / 6) / 10} h</span>}</div>

      <label className="petit pile" style={{ gap: 4 }}>
        La prochaine fois
        <textarea className="champ" style={{ minHeight: 52, fontFamily: 'var(--corps)' }} placeholder="Où tu en es, quoi faire en reprenant (ex. : chapitre 4, aller voir le marchand)" aria-label="La prochaine fois" value={reprise} onChange={(e) => setReprise(e.target.value)} onBlur={() => modifierChoix(jeu, { reprise: reprise.trim() || undefined })} />
      </label>

      <div className="pile" style={{ gap: 6 }}>
        <span className="petit">J’ai joué</span>
        <div className="segment" role="group" aria-label="Durée de la session">
          {[15, 30, 60, 120, 180].map((m) => <button key={m} aria-pressed={min === m} onClick={() => setMin(m)}>{m < 60 ? `${m} min` : `${m / 60} h`}</button>)}
        </div>
        <div className="grille3" style={{ gap: 6 }}>
          {RESSENTIS.map(([v, e, l]) => <button key={v} className="btn gris" onClick={() => session(v)} aria-label={`Noter la session : ${l}`}><Ico n={e} /> {l}</button>)}
        </div>
        {s.ressenti != null && <span className="petit">Ressenti moyen : {s.ressenti >= 2.5 ? 'génial' : s.ressenti >= 1.5 ? 'bien' : 'bof'} · session moyenne {s.moyenne} min{s.derniere ? ` · dernière le ${new Date(s.derniere).toLocaleDateString('fr-FR')}` : ''}</span>}
        {s.progression.length > 1 && <CourbePrix points={s.progression} titre="Avancement à chaque session" unite="%" />}
      </div>

      {st === 'encours' && (
        <button className={`btn mini ${c.pause ? 'actif-cyan' : 'gris'}`} onClick={() => modifierChoix(jeu, { pause: c.pause ? undefined : new Date().toISOString() })}>
          <Ico n="pause" taille={16} />{c.pause ? `En pause depuis le ${new Date(c.pause).toLocaleDateString('fr-FR')} · reprendre` : 'Mettre en pause'}
        </button>
      )}

      <Segment label="Installé sur" valeur={c.installe ?? null} changer={(v) => modifierChoix(jeu, { installe: (v as 'ps4' | 'ps5' | null) ?? undefined })} options={[{ v: 'ps5', l: 'PS5' }, { v: 'ps4', l: 'PS4' }]} />

      <div className="petit">Ambiance</div>
      <div className="puces">
        {HUMEURS.map((h) => {
          const on = c.humeurs?.includes(h.id);
          return <button key={h.id} className={`btn mini ${on ? 'actif-cyan' : 'gris'}`} aria-pressed={!!on} onClick={() => modifierChoix(jeu, { humeurs: on ? c.humeurs!.filter((x) => x !== h.id) : [...(c.humeurs ?? []), h.id] })}><Ico n={h.icone} taille={16} /> {h.label}</button>;
        })}
      </div>

      <div className="petit">Souvenirs, fins obtenues, astuces</div>
      {(c.souvenirs ?? []).map((x, i) => (
        <div key={i} className="ligne entre" style={{ flexWrap: 'nowrap' }}>
          <span>★ {x}</span>
          <button className="btn icone gris" aria-label={`Retirer le souvenir ${x}`} onClick={() => modifierChoix(jeu, { souvenirs: c.souvenirs!.filter((_, k) => k !== i) })}><Ico n="croix" taille={16} /></button>
        </div>
      ))}
      <div className="ligne" style={{ flexWrap: 'nowrap' }}>
        <input className="champ" placeholder="Ex. : fin secrète débloquée" aria-label="Nouveau souvenir" value={souvenir} onChange={(e) => setSouvenir(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && souvenir.trim()) { modifierChoix(jeu, { souvenirs: [...(c.souvenirs ?? []), souvenir.trim()] }); setSouvenir(''); } }} />
        <button className="btn mini" disabled={!souvenir.trim()} onClick={() => { modifierChoix(jeu, { souvenirs: [...(c.souvenirs ?? []), souvenir.trim()] }); setSouvenir(''); }}>Ajouter</button>
      </div>

      <details className="repli">
        <summary>Argent : origine, frais, revente</summary>
        <div className="pile">
          <Segment label="Origine" valeur={c.origine ?? null} changer={(v) => modifierChoix(jeu, { origine: (v as Choix['origine']) ?? undefined })} options={Object.entries(ORIGINES).map(([v, l]) => ({ v, l: l.replace('Acheté neuf', 'Neuf') }))} />
          <label className="champ-prix petit">Frais en plus (port, DLC)<input inputMode="decimal" placeholder="0" value={frais} aria-label="Frais en plus" onChange={(e) => setFrais(e.target.value)} onBlur={() => modifierChoix(jeu, { frais: nombre(frais) ?? undefined })} />€</label>
          {(st === 'vendre' || c.vendu) && (
            <label className="champ-prix petit">Vendu pour<input inputMode="decimal" placeholder="0" value={vendu} aria-label="Prix de vente réel" onChange={(e) => setVendu(e.target.value)} onBlur={() => { const n = nombre(vendu); modifierChoix(jeu, { vendu: n != null ? [c.vendu?.[0] ?? new Date().toISOString(), n] : undefined }); }} />€</label>
          )}
          {c.achat?.[1] != null && <span className="petit">Coût réel : <b className="mono">{euros(Math.round(cout * 100) / 100)}</b> (achat + frais − revente){c.heures ? ` · ${euros(Math.round((cout / c.heures) * 100) / 100)}/h` : ''}</span>}
        </div>
      </details>

      <details className="repli">
        <summary>Pourquoi ce choix ?{c.pourquoi ? ' ✎' : ''}</summary>
        <textarea className="champ" style={{ minHeight: 60, fontFamily: 'var(--corps)' }} placeholder="Ex. : acheté pour jouer avec Paul, abandonné car trop répétitif" aria-label="Pourquoi ce choix" value={pourquoi} onChange={(e) => setPourquoi(e.target.value)} onBlur={() => modifierChoix(jeu, { pourquoi: pourquoi.trim() || undefined })} />
      </details>
    </div>
  );
}
