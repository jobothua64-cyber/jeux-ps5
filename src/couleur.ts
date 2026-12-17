/**
 * Couleur d'accent tirée d'une jaquette : la teinte la plus vive et la plus présente,
 * remise à une clarté lisible sur le style choisi (sombre ou clair).
 */

import { teinteDepuisPixels } from '../scripts/teinte.mjs';

export interface Accent { c: string; texte: string }

function versHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Teinte (0–359) → accent lisible : clair sur fond sombre, foncé sur fond clair */
export function accentDeTeinte(h: number, clair: boolean): Accent {
  return { c: clair ? versHex(h, 0.7, 0.4) : versHex(h, 0.85, 0.66), texte: clair ? '#ffffff' : '#0b0d12' };
}

/** Pixels RGBA → accent. null si l'image est grise (rien de vif à prendre). */
export function accentDepuisPixels(px: ArrayLike<number>, clair: boolean): Accent | null {
  const h = teinteDepuisPixels(px);
  return h == null ? null : accentDeTeinte(h, clair);
}

/** Charge la jaquette (réduite) et en tire l'accent. null si l'image ne se lit pas. */
export async function accentDeJaquette(url: string, clair: boolean): Promise<Accent | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = 32; cv.height = 32;
    const g = cv.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(img, 0, 0, 32, 32);
    return accentDepuisPixels(g.getImageData(0, 0, 32, 32).data, clair);
  } catch {
    return null; // image bloquée ou illisible : on garde la couleur du style
  }
}
