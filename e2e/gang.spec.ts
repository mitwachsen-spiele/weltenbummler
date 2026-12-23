// Test-Gang der Pyramide (#234 P0, Projekte `game` und `3d` in playwright.config.ts): Nur der Entwickler-Schalter
// `?entwickler=pyramide` öffnet ihn; ohne ihn lädt die Seite nichts davon. Mit 3D: ein paar Schritte, Vierteldrehungen,
// dann der goldene Raus-Knopf, und das Spiel läuft wieder, die Figur steht, wo sie stand. Ohne WebGL (Projekt `game`)
// zeigt der Gang nur einen Hinweis, und Raus führt genauso zurück. Gewartet wird auf Zustände (Feld, Richtung), nie auf
// Uhrzeit: Gehen und Drehen laufen nach `performance.now()`, auch wenn die Pipeline langsam zeichnet.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { hasWebGL, openGame, watchErrors } from './helpers';

type Game = { state: { sleeping: boolean; player: { x: number; y: number } }; aside: boolean };
const player = (game: Locator) => game.evaluate((el) => ({ ...(el as unknown as Game).state.player }));

/** Pfeil antippen und warten, bis der Gang `attr` = `value` meldet und still steht */
async function tap(page: Page, gang: Locator, key: string, attr: string, value: string) {
  await page.keyboard.press(key);
  await expect(gang).toHaveAttribute(attr, value);
  await expect(gang).toHaveAttribute('data-busy', 'false');
}

test(
  'Test-Gang der Pyramide: gehen, Vierteldrehung, umdrehen, Raus führt zurück ins Spiel, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { dev: 'pyramide' });
    const gang = page.locator('.mw-gang');
    await expect(gang).toHaveCount(1);
    const before = await player(game);
    expect(await game.evaluate((el) => (el as unknown as Game).aside)).toBe(true);
    if (await hasWebGL(page)) {
      await expect(gang).toHaveAttribute('data-ready', '1');
      await expect(gang).toHaveAttribute('data-cell', '2,16');
      await expect(gang).toHaveAttribute('data-dir', 'n');
      await tap(page, gang, 'ArrowUp', 'data-cell', '2,15');
      await tap(page, gang, 'ArrowUp', 'data-cell', '2,14');
      await tap(page, gang, 'ArrowRight', 'data-dir', 'e');
      await tap(page, gang, 'ArrowUp', 'data-cell', '3,14');
      await tap(page, gang, 'ArrowDown', 'data-dir', 'w');
      await tap(page, gang, 'ArrowLeft', 'data-dir', 's');
      // die großen Pfeile tun dasselbe
      await gang.getByRole('button', { name: 'Rechts drehen' }).click();
      await expect(gang).toHaveAttribute('data-dir', 'w');
      await expect(gang).toHaveAttribute('data-busy', 'false');
      await gang.getByRole('button', { name: 'Vor' }).click();
      await expect(gang).toHaveAttribute('data-cell', '2,14');
      // das Spiel darunter hat von alledem nichts bekommen
      expect(await player(game)).toEqual(before);
    } else await expect(gang.getByText('Dieses Gerät kann kein 3D.')).toBeVisible();
    await gang.getByRole('button', { name: 'Raus' }).click();
    await expect(gang).toHaveCount(0);
    expect(await game.evaluate((el) => (el as unknown as Game).aside)).toBe(false);
    expect(await player(game)).toEqual(before);
    // das Spiel läuft wieder: Ein Pfeil weckt die Figur
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => game.evaluate((el) => (el as unknown as Game).state.sleeping)).toBe(false);
    expect(errors).toEqual([]);
  },
);

test('ohne Schalter kein Test-Gang: nichts davon geladen, nichts zu sehen', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (r) => {
    if (/mitwachsen-gang/.test(r.url())) loaded.push(r.url());
  });
  const game = await openGame(page);
  await expect(page.locator('.mw-gang')).toHaveCount(0);
  expect(await game.evaluate((el) => (el as unknown as Game).aside)).toBe(false);
  expect(loaded).toEqual([]);
});
