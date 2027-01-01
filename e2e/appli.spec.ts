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

const nav = (page: Page, nom: string) => page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: new RegExp(`^${nom}\\b`) }).click();
/** Collection en affichage « Lignes » (l'affichage de départ est en rangées par genre) */
const collectionLignes = async (page: Page) => { await nav(page, 'Collection'); await page.getByRole('button', { name: 'Lignes', exact: true }).click(); };

test('navigation entre les 5 onglets', async ({ page }) => {
  await nav(page, 'Swipe');
  await expect(page.getByTestId('carte-swipe')).toBeVisible();
  await nav(page, 'Collection');
  await expect(page.getByRole('heading', { name: 'Ma liste' })).toBeVisible();
  await nav(page, 'Panier');
  await expect(page.getByRole('heading', { name: 'Mon panier' })).toBeVisible();
  // Le panier = mes « Je veux »
  await expect(page.getByTestId('ligne-panier')).toHaveCount(56);
  await nav(page, 'Moi');
  await expect(page.getByRole('heading', { name: 'Profil' })).toBeVisible();
  await expect(page.getByTestId('trophee')).toHaveCount(15);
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
  await expect(page.getByRole('progressbar', { name: 'Avancement' })).toHaveAttribute('aria-valuenow', '4');
});

test('« Remettre en jeu »', async ({ page }) => {
  await collectionLignes(page);
  const onglet = page.getByRole('tab', { name: /Écartés/ });
  await onglet.click();
  await expect(onglet).toContainText('82');
  const carte = page.getByTestId('carte-jeu').first();
  const nom = await carte.getByRole('heading').textContent();
  await carte.getByRole('button', { name: 'Remettre en jeu' }).click();
  await expect(onglet).toContainText('81');
  await expect(page.getByTestId('carte-jeu').getByRole('heading', { name: nom!, exact: true })).toHaveCount(0);
});

test('annuler un changement de statut depuis la notification', async ({ page }) => {
  await collectionLignes(page);
  const onglet = page.getByRole('tab', { name: /Je veux/ });
  await expect(onglet).toContainText('56');
  await page.getByTestId('carte-jeu').first().getByRole('button', { name: 'Je prends pas' }).click();
  await expect(onglet).toContainText('55');
  await page.locator('.toast').getByRole('button', { name: 'Annuler' }).click();
  await expect(onglet).toContainText('56');
});

test('les réglages de la liste sont gardés', async ({ page }) => {
  await nav(page, 'Collection');
  await page.getByRole('tab', { name: /Écartés/ }).click();
  await page.getByRole('button', { name: 'Grandes cartes' }).click();
  await page.reload();
  await nav(page, 'Collection');
  await expect(page.getByRole('tab', { name: /Écartés/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Grandes cartes' })).toHaveAttribute('aria-pressed', 'true');
});

test('recherche globale depuis l’onglet Je veux', async ({ page }) => {
  await nav(page, 'Collection');
  await page.getByRole('tab', { name: /Je veux/ }).click();
  await page.getByRole('searchbox', { name: 'Chercher un jeu' }).fill('god of war');
  await expect(page.getByTestId('carte-jeu').getByRole('heading', { name: /god of war/i }).first()).toBeVisible();
});

test('exportation puis restauration de la sauvegarde', async ({ page }) => {
  await nav(page, 'Moi');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter ma sauvegarde' }).click(),
  ]);
  expect(dl.suggestedFilename()).toMatch(/^ta-liste-ps5-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/);
  const chemin = await dl.path();

  // On change un choix, puis on restaure.
  await collectionLignes(page);
  await page.getByRole('tab', { name: /Écartés/ }).click();
  await page.getByTestId('carte-jeu').first().getByRole('button', { name: 'Remettre en jeu' }).click();
  await expect(page.getByRole('tab', { name: /Écartés/ })).toContainText('81');

  await nav(page, 'Moi');
  await page.getByText('Restaurer', { exact: true }).click();
  await page.getByLabel('Fichier de sauvegarde').setInputFiles(chemin);
  const apercu = page.getByTestId('apercu-restauration');
  await expect(apercu).toContainText('186 choix');
  await apercu.getByRole('button', { name: 'Restaurer' }).click();
  await expect(page.getByText('186 choix restaurés')).toBeVisible();

  await nav(page, 'Collection');
  await page.getByRole('tab', { name: /Écartés/ }).click();
  await expect(page.getByRole('tab', { name: /Écartés/ })).toContainText('82');
});

test('changer de style et garder le choix', async ({ page }) => {
  await nav(page, 'Moi');
  for (const [nom, id] of [['Clair', 'clair'], ['Néon', 'neon'], ['Noir OLED', 'oled'], ['Sobre', 'sobre']]) {
    await page.getByRole('group', { name: 'Style' }).getByRole('button', { name: nom }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', id);
  }
  await page.getByRole('group', { name: 'Style' }).getByRole('button', { name: 'Clair' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'clair');
});

test('catégories du swipe : mes Je veux', async ({ page }) => {
  await nav(page, 'Swipe');
  const tuto = page.getByRole('button', { name: 'C’est parti' });
  if (await tuto.isVisible()) await tuto.click();
  await page.getByRole('group', { name: 'Catégories du swipe' }).getByRole('button', { name: /^Mes Je veux/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Avancement' })).toHaveAttribute('aria-valuemax', '56');
  await page.getByRole('group', { name: 'Catégories du swipe' }).getByRole('button', { name: /^Ex-panier Amazon/ }).click();
  await expect(page.getByTestId('carte-swipe')).toBeVisible();
});

test('quel jeu jouer ce soir', async ({ page }) => {
  await page.getByRole('button', { name: /Quel jeu jouer/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Quel jeu jouer ?' })).toBeVisible();
  await expect(page.getByTestId('suggestion').first()).toBeVisible();
});

test('sur ordinateur : rail de navigation à gauche', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 860 });
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  const b = (await nav.boundingBox())!;
  expect(b.x).toBeLessThan(10);
  expect(b.width).toBeLessThan(140);
  expect(b.height).toBeGreaterThan(600);
});

test('découvertes : bloc d’accueil, swipe et correction du niveau', async ({ page }) => {
  const jeu = (n: string, mc: number) => ({ n, y: 2024, p: 'PS5', g: 'aventure', m: 's', t: 2, d: '', src: 'rawg', rawg: { slug: n.toLowerCase().replace(/ /g, '-'), image: null, captures: [], metacritic: mc, released: '2024-01-01', note: null, votes: 500, duree: 20, age: null, genres: ['Action'] } });
  await page.route('**/catalogue.json', (r) => r.fulfill({ json: { genere: '2026-12-16T10:00:00Z', message: 'ok', regle: 'Metacritic ≥ 50', jeux: [jeu('Zeta Test Quest', 80), jeu('Alpha Test Saga', 70)], aVenir: [] } }));
  await page.reload();
  const bloc = page.locator('section', { has: page.getByRole('heading', { name: 'Découvertes' }) });
  await expect(bloc).toContainText('2ajoutés');
  await bloc.getByRole('button', { name: 'Swiper les découvertes' }).click();
  const tuto = page.getByRole('button', { name: 'C’est parti' });
  if (await tuto.isVisible()) await tuto.click();
  const carte = page.getByTestId('carte-swipe');
  // Tout est classé selon tes goûts (20/12) : on passe les cartes jusqu'à la Découverte du test
  await expect(carte.getByTestId('selon-gouts')).toBeVisible();
  for (let k = 0; k < 80 && await carte.getAttribute('aria-label') !== 'Zeta Test Quest'; k++) {
    const avant = await carte.getAttribute('aria-label');
    await page.getByRole('button', { name: 'Plus tard', exact: true }).click();
    await expect(carte).not.toHaveAttribute('aria-label', avant!);
  }
  await expect(carte).toHaveAttribute('aria-label', 'Zeta Test Quest');
  await expect(carte).toContainText('auto');
  await expect(carte).toContainText('≈ 20 h de jeu');
  await carte.click();
  await page.getByText('Corriger le genre ou le niveau').click();
  await page.getByLabel('Niveau corrigé').selectOption('3');
  await expect(page.getByRole('dialog', { name: 'Fiche de Zeta Test Quest' })).toContainText('Incontournable ✎');
});

test('Sélection Claude : en tête du swipe, même vieux et sans note', async ({ page }) => {
  const sel = { n: 'Omega Pick Test', y: 2005, p: 'PS4', g: 'tir', m: 's', t: -1, d: '', src: 'rawg', sel: 'tu as les deux premiers', rawg: { slug: 'omega-pick-test', image: null, captures: [], metacritic: null, released: '2005-01-01', note: null, votes: 0, duree: null, age: null, genres: ['Shooter'] } };
  const rep = { ...sel, n: 'Repeche Test Horreur', y: 2019, sel: undefined, rep: 'horreur (sauf les meilleurs)', rawg: { ...sel.rawg, slug: 'repeche-test-horreur', metacritic: 99, released: '2019-01-01' } };
  await page.route('**/catalogue.json', (r) => r.fulfill({ json: { genere: '2026-12-20T10:00:00Z', message: 'ok', jeux: [], selection: [sel], repeche: [rep], aVenir: [] } }));
  await page.reload();
  const bloc = page.locator('section', { has: page.getByRole('heading', { name: 'Découvertes' }) });
  await expect(bloc.getByTestId('info-selection')).toContainText('Sélection Claude : 1 pépites');
  await bloc.getByRole('button', { name: 'Swiper les découvertes' }).click();
  const tuto = page.getByRole('button', { name: 'C’est parti' });
  if (await tuto.isVisible()) await tuto.click();
  const carte = page.getByTestId('carte-swipe');
  await expect(carte).toHaveAttribute('aria-label', 'Omega Pick Test');
  await expect(carte.getByTestId('selection-claude')).toContainText('Sélection Claude · tu as les deux premiers');
  // puis les repêchés : les mieux notés des catégories cachées
  await page.getByRole('button', { name: 'Plus tard', exact: true }).click();
  await expect(carte).toHaveAttribute('aria-label', 'Repeche Test Horreur');
  await expect(carte.getByTestId('repris')).toContainText('Repêché · caché pour « horreur »');
});

test('recherche globale (bouton loupe et touche /)', async ({ page }) => {
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByLabel('Rechercher partout').fill('god of war');
  await expect(page.getByTestId('resultat-recherche').first()).toContainText('God of War');
  await page.getByTestId('resultat-recherche').first().click();
  await expect(page.getByRole('dialog', { name: /Fiche de God of War/ })).toBeVisible();
  await page.getByRole('button', { name: 'Fermer la fiche' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Rechercher partout')).toHaveCount(0);
  await page.keyboard.press('/');
  await expect(page.getByLabel('Rechercher partout')).toBeFocused();
});

test('corriger en lot puis annuler (Ctrl+Z)', async ({ page }) => {
  await collectionLignes(page);
  await page.getByRole('button', { name: 'Lot' }).click();
  const cartes = page.getByTestId('carte-jeu');
  await cartes.nth(0).getByRole('button', { name: /^Choisir / }).click();
  await cartes.nth(1).getByRole('button', { name: /^Choisir / }).click();
  await expect(page.getByRole('region', { name: 'Modifier plusieurs jeux' })).toContainText('2');
  await page.getByLabel('Statut pour le lot').selectOption('plustard');
  await expect(page.getByRole('tab', { name: /Je veux/ })).toContainText('54');
  await page.getByRole('button', { name: 'Terminé' }).click();
  await page.locator('body').click({ position: { x: 5, y: 400 } });
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('tab', { name: /Je veux/ })).toContainText('56');
});

test('ajouter un jeu soi-même', async ({ page }) => {
  await nav(page, 'Collection');
  await page.getByRole('button', { name: 'Ajouter un jeu' }).click();
  await page.getByLabel('Nom du jeu').fill('Mon Jeu Perso Test');
  await page.getByRole('region', { name: 'Ajouter un jeu' }).getByRole('button', { name: 'Ajouter', exact: true }).click();
  await expect(page.getByRole('tab', { name: /Je veux/ })).toContainText('57');
  await page.reload();
  await nav(page, 'Collection');
  await expect(page.getByRole('tab', { name: /Je veux/ })).toContainText('57');
});

test('actus : tes jeux d’abord', async ({ page }) => {
  await page.route('**/actus.json', (r) => r.fulfill({ json: { genere: new Date().toISOString(), rapport: [{ source: 'Test', ok: true, n: 2 }], items: [
    { titre: 'Une actu sans rapport', lien: 'https://ex.fr/1', date: new Date().toISOString(), source: 'Test', cat: 'actu', jeux: [] },
    { titre: 'God of War : grosse annonce', lien: 'https://ex.fr/2', date: new Date().toISOString(), source: 'Test', cat: 'actu', jeux: ['God of War'] },
  ] } }));
  await page.reload();
  await page.getByRole('button', { name: 'Tout voir' }).click();
  await expect(page.getByRole('heading', { name: 'Actus' })).toBeVisible();
  await expect(page.getByTestId('actu')).toHaveCount(1);
  await expect(page.getByTestId('actu')).toContainText('God of War');
  await page.getByRole('group', { name: 'Quelles actus' }).getByRole('button', { name: 'Tout' }).click();
  await expect(page.getByTestId('actu')).toHaveCount(2);
});

test('fiche : comparer deux jeux', async ({ page }) => {
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByLabel('Rechercher partout').fill('starfield');
  await page.getByTestId('resultat-recherche').first().click();
  await page.getByText('Comparer avec un autre jeu').click();
  await page.getByLabel('Jeu à comparer').fill('God of War');
  await expect(page.getByTestId('tableau-comparer')).toContainText('Prix par heure');
});

test('panier : tri prix par heure, budget du mois', async ({ page }) => {
  await nav(page, 'Panier');
  await page.getByRole('group', { name: 'Trier le panier' }).getByRole('button', { name: '€/h' }).click();
  await expect(page.getByTestId('ligne-panier')).toHaveCount(56);
  await page.getByLabel('Budget du mois en euros').fill('60');
  await expect(page.getByText('Il te reste 60,00')).toBeVisible();
});

test('profil : bilan, défis, avec un pote, une main', async ({ page }) => {
  await nav(page, 'Moi');
  await expect(page.getByTestId('profil-joueur')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Bilan 20/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Défis du moment' })).toBeVisible();
  await page.getByLabel('Mode une main').check();
  await expect(page.locator('html')).toHaveAttribute('data-une-main', 'oui');
  await page.getByRole('group', { name: 'Couleur d’accent' }).getByRole('button', { name: 'Vert' }).click();
  await page.getByRole('button', { name: /Avec un pote/ }).click();
  await page.getByLabel('Sauvegarde du pote').fill(JSON.stringify({ appli: 'ta-liste-ps5', version: 1, date: '2026-12-01', choix: { 'god-of-war': { statut: 'aie' } } }));
  await page.getByRole('button', { name: 'Comparer' }).click();
  await expect(page.getByRole('heading', { name: /Vous avez tous les deux \(\d+\)/ })).toBeVisible();
});

test('swipe : ordre « Meilleurs d’abord » et revoir mes Non', async ({ page }) => {
  await nav(page, 'Swipe');
  const tuto = page.getByRole('button', { name: 'C’est parti' });
  if (await tuto.isVisible()) await tuto.click();
  await page.getByRole('button', { name: 'Filtres' }).click();
  await page.getByRole('group', { name: 'Ordre du swipe' }).getByRole('button', { name: 'Meilleurs d’abord' }).click();
  await expect(page.getByTestId('carte-swipe')).toContainText('Incontournable');
  await page.getByRole('group', { name: 'Catégories du swipe' }).getByRole('button', { name: /^Revoir mes Non/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Avancement' })).toHaveAttribute('aria-valuemax', /\d+/);
});

test('ancien accueil : « À la une » puis les raccourcis en haut, nouveaux blocs remontés', async ({ page }) => {
  const anciens = ['niveau', 'compteurs', 'swipe', 'jouer', 'encours', 'soldes', 'achat', 'reco', 'sorties', 'activite', 'franchises', 'decouvertes', 'sauvegarde', 'objectif', 'actus', 'prets'];
  await page.evaluate((w) => localStorage.setItem('ta-liste-ps5:reglages', JSON.stringify({ theme: 'neon', widgets: w.map((id) => ({ id, visible: true })) })), anciens);
  await page.reload();
  const raccourcis = page.getByRole('navigation', { name: 'Raccourcis' });
  await expect(raccourcis).toBeVisible();
  const ordre = await page.locator('h2').allTextContents();
  // Le bloc Soldes n'existe que pendant des soldes : on ne compare l'ordre que s'il est affiché
  const iSoldes = ordre.findIndex((t) => /soldes/i.test(t));
  expect(ordre.findIndex((t) => /objectif/i.test(t))).toBeGreaterThan(-1);
  if (iSoldes >= 0) expect(ordre.findIndex((t) => /objectif/i.test(t))).toBeLessThan(iSoldes);
  await raccourcis.getByRole('button', { name: 'Chercher' }).click();
  await expect(page.getByLabel('Rechercher partout')).toBeVisible();
});

test('sous-onglets : Collection (Liste · Mur · Séries) et Moi (Profil · Labo · Pote)', async ({ page }) => {
  await nav(page, 'Collection');
  const sous = page.getByRole('navigation', { name: 'Sous-rubriques' });
  await sous.getByRole('button', { name: 'Mur' }).click();
  await expect(page.getByRole('tab', { name: /Musée 3D/ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: 'Collection' })).toHaveAttribute('aria-current', 'page');
  await sous.getByRole('button', { name: 'Séries' }).click();
  await expect(page.getByRole('heading', { name: /séries/i }).first()).toBeVisible();
  await nav(page, 'Moi');
  await sous.getByRole('button', { name: 'Labo' }).click();
  await expect(page.getByRole('heading', { name: 'Labo' })).toBeVisible();
});

test('tri : jeux enlevés visibles dans Diagnostic, et « Remettre » les fait revenir', async ({ page }) => {
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByLabel('Rechercher partout').fill('Doom Eternal');
  await expect(page.getByTestId('resultat-recherche').filter({ hasText: 'Doom Eternal' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await nav(page, 'Moi');
  await page.getByRole('button', { name: /Diagnostic/ }).click();
  const tri = page.getByTestId('tri');
  await expect(tri).toContainText('Doom Eternal');
  await tri.locator('li', { hasText: 'Doom Eternal' }).getByRole('button', { name: 'Remettre' }).click();
  await expect(tri).toContainText('Remis à la main : 1');
  await page.getByRole('button', { name: 'Retour' }).click();
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByLabel('Rechercher partout').fill('Doom Eternal');
  await expect(page.getByTestId('resultat-recherche').filter({ hasText: 'Doom Eternal' }).first()).toBeVisible();
});

/* ---------- v4 ---------- */

const ouvrirJeu = async (page: Page, nom: string) => {
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByLabel('Rechercher partout').fill(nom);
  await page.getByTestId('resultat-recherche').filter({ hasText: nom }).first().click();
  await expect(page.getByRole('dialog', { name: new RegExp(`Fiche de ${nom}`) })).toBeVisible();
};

test('carnet : session, « la prochaine fois », gardés après rechargement', async ({ page }) => {
  await ouvrirJeu(page, 'Assassin’s Creed Odyssey'.replace('’', "'"));
  const carnet = page.getByTestId('carnet');
  await expect(carnet).toBeVisible();
  await carnet.getByLabel('La prochaine fois').fill('Chapitre 4, aller à Athènes');
  await carnet.getByRole('button', { name: '1 h' }).click();
  await carnet.getByRole('button', { name: /Génial/ }).click();
  await expect(page.getByText('Session notée')).toBeVisible();
  await carnet.getByRole('button', { name: /Histoire/ }).click();
  await carnet.getByLabel('Nouveau souvenir').fill('Fin du culte débloquée');
  await carnet.getByRole('button', { name: 'Ajouter' }).click();
  await expect(carnet).toContainText('★ Fin du culte débloquée');
  await page.reload();
  await ouvrirJeu(page, "Assassin's Creed Odyssey");
  await expect(page.getByTestId('carnet').getByLabel('La prochaine fois')).toHaveValue('Chapitre 4, aller à Athènes');
  await expect(page.getByTestId('carnet')).toContainText('1 sessions');
});

test('fiche : avis d’achat expliqué sur un jeu du panier', async ({ page }) => {
  await ouvrirJeu(page, 'Death Stranding 2: On the Beach');
  await expect(page.getByTestId('verdict')).toContainText(/Mon avis : (Fonce|Attends|Passe|À voir)/);
  await expect(page.getByTestId('verdict')).not.toContainText('%');
});

test('recherche en phrase et palette d’actions', async ({ page }) => {
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByLabel('Rechercher partout').fill('ps5 pas commencés');
  await expect(page.getByTestId('compris')).toContainText('PS5');
  await expect(page.getByTestId('compris')).toContainText('pas commencés');
  await expect(page.getByTestId('resultat-recherche').first()).toBeVisible();
  await page.getByLabel('Rechercher partout').fill('battlefield 2042');
  await expect(page.getByTestId('compris')).toHaveCount(0);
  await page.getByLabel('Rechercher partout').fill('labo');
  await page.getByTestId('action-recherche').first().click();
  await expect(page.getByRole('heading', { name: 'Labo' })).toBeVisible();
});

test('Labo : les 5 analyses s’affichent', async ({ page }) => {
  await page.goto('/#labo');
  await expect(page.getByRole('heading', { name: 'Labo' })).toBeVisible();
  await expect(page.getByTestId('conseil').first().or(page.getByText('Rien à signaler'))).toBeVisible();
  await page.getByRole('tab', { name: 'Temps' }).click();
  await expect(page.getByText('heures à jouer')).toBeVisible();
  await page.getByRole('tab', { name: 'Argent' }).click();
  await expect(page.getByText('coût net')).toBeVisible();
  await page.getByRole('button', { name: /Lancer le défi/ }).click();
  await expect(page.getByText(/jours depuis le/)).toBeVisible();
  await page.getByRole('tab', { name: 'Goûts' }).click();
  await expect(page.getByRole('img', { name: /Tes genres/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Frise' }).click();
  await expect(page.getByRole('heading', { name: 'Machine à remonter le temps' })).toBeVisible();
  const telechargement = page.waitForEvent('download');
  await page.getByRole('button', { name: /Archive/ }).click();
  expect((await telechargement).suggestedFilename()).toMatch(/^ma-collection-.*\.html$/);
});

test('Explorer et Ma collection (mur, musée 3D, finis)', async ({ page }) => {
  await page.goto('/#explorer');
  await expect(page.getByRole('heading', { name: 'Explorer' })).toBeVisible();
  await page.getByRole('group', { name: 'Durée maximale' }).getByRole('button', { name: '≤ 20 h' }).click();
  await page.getByLabel('Cacher les notes partout').check();
  await expect(page.locator('html')).toHaveAttribute('data-sans-notes', 'oui');
  await page.goto('/#mur');
  await expect(page.getByTestId('mur')).toBeVisible();
  await page.getByRole('tab', { name: /Musée/ }).click();
  await expect(page.getByTestId('musee')).toBeVisible();
  await page.getByRole('button', { name: 'Ouvrir' }).click();
  await expect(page.getByRole('dialog', { name: /Fiche de/ })).toBeVisible();
  await page.getByRole('button', { name: 'Fermer la fiche' }).click();
  await page.getByRole('tab', { name: /Finis/ }).click();
  await expect(page.getByText(/Pas encore de jeu fini|Fini le|Date de fin/).first()).toBeVisible();
});

test('quel jeu jouer : humeur et jeux installés', async ({ page }) => {
  await page.goto('/#jouer');
  await page.getByRole('group', { name: 'Humeur' }).getByRole('button', { name: /Histoire/ }).click();
  await expect(page.getByTestId('suggestion').first()).toBeVisible();
  await page.getByLabel('Seulement les jeux installés').check();
  await expect(page.getByTestId('suggestion')).toHaveCount(0);
});

test('ma liste : tri visible, catégories comptées, titres par catégorie', async ({ page }) => {
  await collectionLignes(page);
  await expect(page.getByRole('heading', { name: 'Ma liste' })).toBeVisible();
  const cats = page.getByRole('group', { name: 'Catégories' });
  await expect(cats.getByRole('button', { name: /^Toutes \d+/ })).toBeVisible();
  await page.getByRole('group', { name: 'Trier par' }).getByRole('button', { name: 'Catégorie' }).click();
  await expect(page.locator('.titre-categorie').first()).toBeVisible();
  await page.getByRole('group', { name: 'Filtres rapides' }).getByRole('button', { name: 'Note 90+' }).click();
  await expect(page.getByRole('button', { name: 'Tout effacer' })).toBeVisible();
});

test('bouton Gameplay : vidéos YouTube du jeu dans le navigateur', async ({ page }) => {
  await nav(page, 'Swipe');
  const tuto = page.getByRole('button', { name: 'C’est parti' });
  if (await tuto.isVisible()) await tuto.click();
  const lien = page.getByTestId('carte-swipe').getByRole('link', { name: /Voir le gameplay de/ });
  await expect(lien).toHaveAttribute('href', /youtube\.com\/results\?search_query=.*gameplay/);
  await expect(lien).toHaveAttribute('target', '_blank');
});

test('Collection : rangées par genre, « Parce que tu aimes », Similaires', async ({ page }) => {
  await nav(page, 'Collection');
  await expect(page.getByTestId('rangee').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Action \d+/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Parce que tu aimes/ }).first()).toBeVisible();
  // « Tout voir » : la liste filtrée sur ce genre, puis retour aux rangées
  await page.getByTestId('rangee').filter({ has: page.getByRole('heading', { name: /^Action \d+/ }) }).getByRole('button', { name: 'Tout voir' }).click();
  await expect(page.getByRole('button', { name: 'Action ✕' })).toBeVisible();
  await page.getByRole('button', { name: 'Action ✕' }).click();
  await expect(page.getByTestId('rangee').first()).toBeVisible();
  // Bouton Similaires sur chaque jeu (vue Lignes)
  await page.getByRole('button', { name: 'Lignes', exact: true }).click();
  await page.getByTestId('carte-jeu').first().getByRole('button', { name: /^Jeux similaires à / }).click();
  await expect(page.getByRole('dialog', { name: /^Jeux similaires à / })).toBeVisible();
});

test('recherche : jeux hors de ta liste (index RAWG), ajout à la liste', async ({ page }) => {
  await page.route(/index-jeux\.json/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ genere: null, prefixeImage: 'https://media.rawg.io/media/', jeux: [{ n: 'Zorblax Quest Test', y: 2022, p: 'PS5', g: 'rpg', m: 's', t: 1, s: 'zorblax', c: 77, e: ['RPG'], x: 2 }] }) }));
  await page.reload(); // l'index est chargé dès l'ouverture (swipe selon tes goûts)
  await page.getByRole('button', { name: 'Rechercher' }).click();
  await page.getByLabel('Rechercher partout').fill('zorblax');
  const res = page.getByTestId('resultat-hors-liste');
  await expect(res).toHaveCount(1);
  await res.click();
  await expect(page.getByTestId('hors-liste')).toBeVisible();
  await page.getByRole('button', { name: 'Ajouter · Je veux' }).click();
  await expect(page.getByTestId('hors-liste')).toHaveCount(0);
  await page.getByRole('button', { name: 'Fermer la fiche' }).click();
  await page.getByLabel('Rechercher partout').fill('zorblax quest');
  await expect(page.getByTestId('resultat-recherche')).toHaveCount(1);
  await expect(page.getByTestId('resultat-hors-liste')).toHaveCount(0);
});

test('swipe : les jeux remis selon tes goûts passent en premier', async ({ page }) => {
  await nav(page, 'Swipe');
  const carte = page.getByTestId('carte-swipe');
  await expect(carte).toBeVisible();
  await expect(carte.getByTestId('selon-gouts')).toContainText(/Selon tes goûts · même (série|studio) que/);
  await expect(carte).not.toHaveAttribute('aria-label', 'Indiana Jones and the Great Circle');
});


test('swipe : les meilleurs jeux de l’index selon tes goûts, puis le top 200 de tout le reste (21/12)', async ({ page }) => {
  const e = (n: string, extra: object) => ({ n, y: 2021, p: 'PS5', g: 'tir', m: 's', t: 2, s: n.toLowerCase().replace(/ /g, '-'), e: ['Shooter'], c: 86, q: 86, ...extra });
  await page.route('**/index-jeux.json', (r) => r.fulfill({ json: { genere: '2026-12-20T10:00:00Z', prefixeImage: 'https://media.rawg.io/media/', jeux: [e('Zorg Tir Ultime', {}), e('Pixel Refus', { x: 1 }), e('Petite Note', { q: 55 }), e('Extension Jamais', { x: 2 })] } }));
  await page.reload();
  // Dans ta liste (swipe) : le bon jeu, puis dans le top 200 la note basse ; jamais les catégories cachées (x = 1, depuis le 31/12) ni l'extension (x = 2)
  await page.getByRole('button', { name: 'Rechercher' }).click();
  const champ = page.getByLabel('Rechercher partout');
  for (const n of ['zorg tir', 'petite note']) {
    await champ.fill(n);
    await expect(page.getByTestId('resultat-recherche')).toHaveCount(1);
  }
  for (const n of ['extension jamais', 'pixel refus']) {
    await champ.fill(n);
    await expect(page.getByTestId('resultat-hors-liste')).toHaveCount(1);
  }
  await page.keyboard.press('Escape');
  await nav(page, 'Swipe');
  const tuto = page.getByRole('button', { name: 'C’est parti' });
  if (await tuto.isVisible()) await tuto.click();
  const carte = page.getByTestId('carte-swipe');
  await expect(carte.getByTestId('selon-gouts')).toBeVisible();
  for (let k = 0; k < 80 && await carte.getAttribute('aria-label') !== 'Zorg Tir Ultime'; k++) {
    const n = (await carte.getAttribute('aria-label'))!;
    await page.getByRole('button', { name: 'Plus tard', exact: true }).click();
    await expect(carte).not.toHaveAttribute('aria-label', n);
  }
  await expect(carte).toHaveAttribute('aria-label', 'Zorg Tir Ultime');
});

test('Découvertes : seulement les 50 meilleures selon tes goûts, le reste mis de côté une fois pour toutes (31/12)', async ({ page }) => {
  const e = (k: number) => ({ n: `Zorb Tir ${k}`, y: 2021, p: 'PS5', g: 'tir', m: 's', t: 2, s: `zorb-tir-${k}`, e: ['Shooter'], c: 86, q: 86 });
  await page.route('**/index-jeux.json', (r) => r.fulfill({ json: { genere: '2026-12-31T10:00:00Z', prefixeImage: 'https://media.rawg.io/media/', jeux: Array.from({ length: 120 }, (_, k) => e(k)) } }));
  await page.evaluate(() => localStorage.removeItem('ta-liste-ps5:decouvertes-masquees'));
  await page.reload();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ta-liste-ps5:decouvertes-masquees') ?? 'null')?.gids?.length ?? -1)).toBeGreaterThan(0);
  await nav(page, 'Swipe');
  const tuto = page.getByRole('button', { name: 'C’est parti' });
  if (await tuto.isVisible()) await tuto.click();
  const nbSel = await page.evaluate(() => fetch('catalogue.json').then((r) => r.json()).then((c) => (c.selection ?? []).length));
  const puce = await page.getByRole('group', { name: 'Catégories du swipe' }).getByRole('button', { name: /^Découvertes/ }).innerText();
  expect(Number(puce.replace(/\D/g, ''))).toBeLessThanOrEqual(50 + nbSel);
});
