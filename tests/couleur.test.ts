import { describe, expect, it } from 'vitest';
import { accentDepuisPixels } from '../src/couleur';

const remplir = (rgb: [number, number, number][], n = 64) => {
  const px: number[] = [];
  for (let i = 0; i < n; i++) { const [r, g, b] = rgb[i % rgb.length]; px.push(r, g, b, 255); }
  return px;
};
const teinte = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return { r, g, b };
};

describe('couleur tirée de la jaquette', () => {
  it('jaquette rouge → accent rouge, clair sur style sombre', () => {
    const a = accentDepuisPixels(remplir([[200, 30, 30]]), false)!;
    const { r, g, b } = teinte(a.c);
    expect(r).toBeGreaterThan(g); expect(r).toBeGreaterThan(b);
    expect(a.texte).toBe('#0b0d12');
  });
  it('la couleur la plus présente gagne, le gris ne compte pas', () => {
    const px = remplir([[30, 60, 200], [30, 60, 200], [30, 60, 200], [200, 30, 30], [128, 128, 128], [128, 128, 128]]);
    const { r, b } = teinte(accentDepuisPixels(px, false)!.c);
    expect(b).toBeGreaterThan(r);
  });
  it('jaquette grise ou noire → pas d’accent (on garde celui du style)', () => {
    expect(accentDepuisPixels(remplir([[120, 120, 120], [5, 5, 5]]), false)).toBeNull();
  });
  it('style clair → accent foncé avec texte blanc', () => {
    const a = accentDepuisPixels(remplir([[30, 180, 60]]), true)!;
    expect(a.texte).toBe('#ffffff');
    const { r, g, b } = teinte(a.c);
    expect((r + g + b) / 3).toBeLessThan(130);
  });
});
