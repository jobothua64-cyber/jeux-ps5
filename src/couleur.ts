/**
 * Couleur d'accent tirée d'une jaquette : la teinte la plus vive et la plus présente,
 * remise à une clarté lisible sur le style choisi (sombre ou clair).
 */

export interface Accent { c: string; texte: string }

function versHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function versHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Pixels RGBA → accent. null si l'image est grise (rien de vif à prendre). */
export function accentDepuisPixels(px: Uint8ClampedArray | number[], clair: boolean): Accent | null {
  // 12 cases de teinte, chacune pesée par la saturation (le gris ne compte pas)
  const poids = new Array(12).fill(0), sx = new Array(12).fill(0), sy = new Array(12).fill(0);
  for (let i = 0; i + 3 < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const [h, s, l] = versHsl(px[i], px[i + 1], px[i + 2]);
    if (s < 0.25 || l < 0.12 || l > 0.92) continue;
    const w = s * (1 - Math.abs(l - 0.5));
    const c = Math.floor(h / 30) % 12;
    poids[c] += w; sx[c] += Math.cos((h * Math.PI) / 180) * w; sy[c] += Math.sin((h * Math.PI) / 180) * w;
  }
  let best = -1;
  poids.forEach((w, i) => { if (w > 0 && (best < 0 || w > poids[best])) best = i; });
  const total = poids.reduce((a, b) => a + b, 0);
  if (best < 0 || total < 0.5) return null;
  const h = ((Math.atan2(sy[best], sx[best]) * 180) / Math.PI + 360) % 360;
  // Clarté fixée pour rester lisible : claire sur fond sombre, foncée sur fond clair
  const c = clair ? versHex(h, 0.7, 0.4) : versHex(h, 0.85, 0.66);
  return { c, texte: clair ? '#ffffff' : '#0b0d12' };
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
