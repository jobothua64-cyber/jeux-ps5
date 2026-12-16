import { expect, test, type Page } from '@playwright/test';

let erreurs: string[] = [];
test.beforeEach(async ({ page }) => {
  erreurs = [];
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ta liste PS5' })).toBeVisible();
});
test.afterEach(() => {
  expect(erreurs, 'erreurs dans la console').toEqual([]);
});

const nav = (page: Page, nom: string) => page.getByRole('navigation').getByRole('button', { name: nom }).click();

test('navigation entre les 5 onglets', async ({ page }) => {
  await nav(page, 'Swipe');
  await expect(page.getByTestId('carte-swipe')).toBeVisible();
  await nav(page, 'Ma liste');
  await expect(page.getByRole('heading', { name: 'Ma liste' })).toBeVisible();
  await nav(page, 'Panier');
  await expect(page.getByRole('heading', { name: 'Mon panier Amazon' })).toBeVisible();
  await expect(page.getByTestId('ligne-panier')).toHaveCount(47);
  await nav(page, 'Profil');
  await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible();
  await expect(page.getByTestId('trophee')).toHaveCount(13);
  await nav(page, 'Accueil');
  await expect(page.getByRole('button', { name: 'Lancer le swipe' })).toBeVisible();
});

test('5 swipes puis « Annuler »', async ({ page }) => {
  await page.getByRole('button', { name: 'Lancer le swipe' }).click();
  await page.getByRole('button', { name: 'C’est parti' }).click();
  const noms: string[] = [];
  for (let i = 0; i < 5; i++) {
    const carte = page.getByTestId('carte-swipe');
    await expect(carte).toBeVisible();
    noms.push((await carte.getAttribute('aria-label'))!);
    const b = (await carte.boundingBox())!;
    const y = b.y + b.height / 2;
    const dx = i % 2 === 0 ? 260 : -260;
    await page.mouse.move(b.x + b.width / 2, y);
    await page.mouse.down();
    for (let s = 1; s <= 8; s++) await page.mouse.move(b.x + b.width / 2 + (dx * s) / 8, y);
    await page.mouse.up();
    await expect(page.getByTestId('carte-swipe')).not.toHaveAttribute('aria-label', noms[i]);
  }
  await expect(page.getByText('Cette session :')).toContainText('3 oui · 2 non');
  await expect(page.getByText('Combo ×5')).toBeVisible();
  await page.getByRole('button', { name: 'Annuler le dernier' }).click();
  await expect(page.getByTestId('carte-swipe')).toHaveAttribute('aria-label', noms[4]);
  await expect(page.getByText('Cette session :')).toContainText('2 oui · 2 non');
  await expect(page.getByText('5 / 181')).toBeVisible();
});

test('« Remettre en jeu »', async ({ page }) => {
  await nav(page, 'Ma liste');
  const onglet = page.getByRole('tab', { name: /Écartés/ });
  await onglet.click();
  await expect(onglet).toContainText('120');
  const carte = page.getByTestId('carte-jeu').first();
  const nom = await carte.getByRole('heading').textContent();
  await carte.getByRole('button', { name: 'Remettre en jeu' }).click();
  await expect(onglet).toContainText('119');
  await expect(page.getByTestId('carte-jeu').getByRole('heading', { name: nom!, exact: true })).toHaveCount(0);
});

test('annuler un changement de statut depuis la notification', async ({ page }) => {
  await nav(page, 'Ma liste');
  const onglet = page.getByRole('tab', { name: /Je veux/ });
  await expect(onglet).toContainText('56');
  await page.getByTestId('carte-jeu').first().getByRole('button', { name: 'Non' }).click();
  await expect(onglet).toContainText('55');
  await page.locator('.toast').getByRole('button', { name: 'Annuler' }).click();
  await expect(onglet).toContainText('56');
});

test('les réglages de la liste sont gardés', async ({ page }) => {
  await nav(page, 'Ma liste');
  await page.getByRole('tab', { name: /Écartés/ }).click();
  await page.getByRole('button', { name: 'Grandes cartes' }).click();
  await page.reload();
  await nav(page, 'Ma liste');
  await expect(page.getByRole('tab', { name: /Écartés/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Vue compacte' })).toBeVisible();
});

test('recherche globale depuis l’onglet Je veux', async ({ page }) => {
  await nav(page, 'Ma liste');
  await page.getByRole('tab', { name: /Je veux/ }).click();
  await page.getByRole('searchbox', { name: 'Chercher un jeu' }).fill('doom');
  await expect(page.getByTestId('carte-jeu').getByRole('heading', { name: /doom/i }).first()).toBeVisible();
});

test('exportation puis restauration de la sauvegarde', async ({ page }) => {
  await nav(page, 'Profil');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter ma sauvegarde' }).click(),
  ]);
  expect(dl.suggestedFilename()).toMatch(/^ta-liste-ps5-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/);
  const chemin = await dl.path();

  // On change un choix, puis on restaure.
  await nav(page, 'Ma liste');
  await page.getByRole('tab', { name: /Écartés/ }).click();
  await page.getByTestId('carte-jeu').first().getByRole('button', { name: 'Remettre en jeu' }).click();
  await expect(page.getByRole('tab', { name: /Écartés/ })).toContainText('119');

  await nav(page, 'Profil');
  await page.getByLabel('Fichier de sauvegarde').setInputFiles(chemin);
  const apercu = page.getByTestId('apercu-restauration');
  await expect(apercu).toContainText('186 choix');
  await apercu.getByRole('button', { name: 'Restaurer' }).click();
  await expect(page.getByText('186 choix restaurés')).toBeVisible();

  await nav(page, 'Ma liste');
  await page.getByRole('tab', { name: /Écartés/ }).click();
  await expect(page.getByRole('tab', { name: /Écartés/ })).toContainText('120');
});
