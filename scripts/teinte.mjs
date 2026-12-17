/**
 * Teinte dominante d'une image (pixels RGBA) : la couleur vive la plus présente.
 * Partagé entre la publication du site (GitHub Actions) et l'appli (secours dans le navigateur).
 * Renvoie un angle 0–359, ou null si l'image est grise (rien de vif à prendre).
 */
export function teinteDepuisPixels(px) {
  const poids = new Array(12).fill(0), sx = new Array(12).fill(0), sy = new Array(12).fill(0);
  for (let i = 0; i + 3 < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) continue;
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (s < 0.25 || l < 0.12 || l > 0.92) continue;
    const h = 60 * (max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
    const w = s * (1 - Math.abs(l - 0.5));
    const c = Math.floor(h / 30) % 12;
    poids[c] += w; sx[c] += Math.cos((h * Math.PI) / 180) * w; sy[c] += Math.sin((h * Math.PI) / 180) * w;
  }
  let best = -1;
  poids.forEach((w, i) => { if (w > 0 && (best < 0 || w > poids[best])) best = i; });
  const total = poids.reduce((a, b) => a + b, 0);
  if (best < 0 || total < 0.5) return null;
  return Math.round(((Math.atan2(sy[best], sx[best]) * 180) / Math.PI + 360) % 360);
}
