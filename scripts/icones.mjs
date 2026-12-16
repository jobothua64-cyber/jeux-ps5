// Dessine l'icône néon originale (liste + coche) en PNG, sans dépendance.
// Lance : npm run icones
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const ROSE = [255, 42, 157], CYAN = [25, 240, 255], VIOLET = [139, 92, 255], FOND = [7, 6, 13];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function bloc(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', deflateSync(raw, { level: 9 })), bloc('IEND', Buffer.alloc(0))]);
}

// Distances signées (coordonnées de 0 à 1)
const sdOctogone = (x, y, r, c) => { // carré de demi-côté r aux coins coupés de c
  const ax = Math.abs(x - 0.5), ay = Math.abs(y - 0.5);
  return Math.max(ax - r, ay - r, (ax + ay - (2 * r - c)) / Math.SQRT2);
};
const sdSegment = (x, y, ax, ay, bx, by) => {
  const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - dx * t, py - dy * t);
};

function pixel(x, y) {
  let col = [...FOND];
  const ajoute = (c, a) => { for (let i = 0; i < 3; i++) col[i] = Math.min(255, col[i] + c[i] * a); };
  // grille en perspective discrète en bas
  if (y > 0.62) { const gy = (y - 0.62) / 0.38; const ligne = Math.abs(((x - 0.5) / (0.2 + gy)) * 6 % 1); if (ligne < 0.05) ajoute(VIOLET, 0.18 * gy); }
  // cadre aux coins coupés
  const dC = Math.abs(sdOctogone(x, y, 0.36, 0.14));
  ajoute(ROSE, Math.exp(-((dC / 0.035) ** 2)) * 0.55); // halo
  if (dC < 0.012) col = [...ROSE];
  // trois lignes de liste
  const lignes = [0.38, 0.5, 0.62];
  for (const ly of lignes) {
    const d = sdSegment(x, y, 0.44, ly, 0.68, ly);
    ajoute(CYAN, Math.exp(-((d / 0.03) ** 2)) * 0.45);
    if (d < 0.018) col = [...CYAN];
  }
  // coche
  const dk = Math.min(sdSegment(x, y, 0.27, 0.38, 0.31, 0.42), sdSegment(x, y, 0.31, 0.42, 0.38, 0.32));
  ajoute([232, 255, 58], Math.exp(-((dk / 0.03) ** 2)) * 0.45);
  if (dk < 0.017) col = [232, 255, 58];
  for (const ly of [0.5, 0.62]) { const d = Math.hypot(x - 0.32, y - ly); if (d < 0.022) col = [...VIOLET]; }
  return col;
}

function dessine(taille) {
  const buf = Buffer.alloc(taille * taille * 4);
  const ss = 3;
  for (let py = 0; py < taille; py++) for (let px = 0; px < taille; px++) {
    let r = 0, g = 0, b = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const c = pixel((px + (sx + 0.5) / ss) / taille, (py + (sy + 0.5) / ss) / taille);
      r += c[0]; g += c[1]; b += c[2];
    }
    const i = (py * taille + px) * 4, n = ss * ss;
    buf[i] = r / n; buf[i + 1] = g / n; buf[i + 2] = b / n; buf[i + 3] = 255;
  }
  return png(taille, taille, buf);
}

for (const [t, nom] of [[192, 'icone-192.png'], [512, 'icone-512.png'], [180, 'apple-touch-icon.png']]) {
  writeFileSync(new URL(`../public/${nom}`, import.meta.url), dessine(t));
  console.log('icône écrite :', nom);
}
