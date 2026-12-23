// Test-Gang der Pyramide (#234 P0, Projekte `game` und `3d` in playwright.config.ts): Nur der Entwickler-Schalter
// `?entwickler=pyramide` öffnet ihn; ohne ihn lädt die Seite nichts davon. Mit 3D: ein paar Schritte, Vierteldrehungen,
// dann der goldene Raus-Knopf, und das Spiel läuft wieder, die Figur steht, wo sie stand. Ohne WebGL (Projekt `game`)
// zeigt der Gang nur einen Hinweis, und Raus führt genauso zurück. Gewartet wird auf Zustände (Feld, Richtung), nie auf
// Uhrzeit: Gehen und Drehen laufen nach `performance.now()`, auch wenn die Pipeline langsam zeichnet.
// Mit Software-WebGL (Pipeline) kostet jedes Bild viel: Die feinen Wände füllen das ganze Bild mit Mustern, bei 960 × 540
// auf einem Kern gut 130 ms je Bild, viermal so viel wie einfache Wände und doppelt so viel wie das Spiel draußen. Der
// Gang zeichnet, solange er offen ist, ohne Pause (er misst ja die Bilder je Sekunde), und jede Anfrage des Tests an die
// Seite wartet auf diese Bilder: Bei #237 brauchte der Test darum in der Pipeline 27,5 s, auf main über 30 s. Deshalb
// ein kleineres Fenster als im Projekt `3d` (die Einstellungen bleiben, wie der Vater sie vorfindet: fein, mit Decke,
// Pixel 1), und jeder Schritt prüft seinen ganzen Zustand in einem Blick (`still`) statt Feld, Richtung und Ruhe
// nacheinander.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { diagnoseOnFailure, hasWebGL, openGame, watchErrors } from './helpers';

diagnoseOnFailure();
test.use({ viewport: { width: 640, height: 360 } });

type Game = { state: { sleeping: boolean; player: { x: number; y: number } }; aside: boolean };
/** Figur des Spiels darunter und ob es ruht, in einer Anfrage */
const under = (game: Locator) =>
  game.evaluate((el) => {
    const g = el as unknown as Game;
    return { player: { ...g.state.player }, aside: g.aside };
  });

/** Der Gang steht still auf Feld `cell` mit Blick `dir` (ein Locator, also ein Blick auf den ganzen Zustand) */
const still = (page: Page, cell: string, dir: string) =>
  page.locator(`.mw-gang[data-ready="1"][data-cell="${cell}"][data-dir="${dir}"][data-busy="false"]`);

/** Pfeil antippen und warten, bis der Gang auf `cell` mit Blick `dir` still steht */
async function tap(page: Page, key: string, cell: string, dir: string) {
  await page.keyboard.press(key);
  await expect(still(page, cell, dir)).toHaveCount(1);
}

/** Gang offen über dem ruhenden Spiel; liefert die Figur des Spiels und ob es 3D gibt */
async function openGang(page: Page) {
  const game = await openGame(page, { dev: 'pyramide' });
  await expect(page.locator('.mw-gang')).toHaveCount(1);
  const before = await under(game);
  expect(before.aside).toBe(true);
  return { game, before: before.player, webgl: await hasWebGL(page) };
}

/** Raus hat gewirkt: Gang weg, das Spiel läuft wieder, die Figur steht, wo sie stand, und ein Pfeil weckt sie */
async function backInGame(page: Page, game: Locator, before: { x: number; y: number }) {
  await expect(page.locator('.mw-gang')).toHaveCount(0);
  expect(await under(game)).toEqual({ player: before, aside: false });
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => game.evaluate((el) => (el as unknown as Game).state.sleeping)).toBe(false);
}

test(
  'Test-Gang der Pyramide: gehen, Vierteldrehung, umdrehen, Raus führt zurück ins Spiel, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const { game, before, webgl } = await openGang(page);
    const gang = page.locator('.mw-gang');
    if (webgl) {
      await expect(still(page, '2,16', 'n')).toHaveCount(1);
      await tap(page, 'ArrowUp', '2,15', 'n');
      await tap(page, 'ArrowUp', '2,14', 'n');
      await tap(page, 'ArrowRight', '2,14', 'e');
      await tap(page, 'ArrowUp', '3,14', 'e');
      await tap(page, 'ArrowDown', '3,14', 'w');
      await tap(page, 'ArrowLeft', '3,14', 's');
      // die großen Pfeile tun dasselbe
      await gang.getByRole('button', { name: 'Rechts drehen' }).click();
      await expect(still(page, '3,14', 'w')).toHaveCount(1);
      await gang.getByRole('button', { name: 'Vor' }).click();
      await expect(still(page, '2,14', 'w')).toHaveCount(1);
      // das Spiel darunter hat von alledem nichts bekommen
      expect((await under(game)).player).toEqual(before);
    } else await expect(gang.getByText('Dieses Gerät kann kein 3D.')).toBeVisible();
    await gang.getByRole('button', { name: 'Raus' }).click();
    await backInGame(page, game, before);
    expect(errors).toEqual([]);
  },
);

// Raus aus jedem Zustand (Spec „Raus“): mit 3D mitten in der Messung „Alle messen“, in der die Figur von selbst läuft
// (sie dauert über eine Minute, Raus bricht sie ab), ohne 3D mit Escape. Danach steht das Spiel wie vorher
test(
  'Test-Gang der Pyramide: Raus mitten in der Messung, Escape ebenso, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const { game, before, webgl } = await openGang(page);
    const gang = page.locator('.mw-gang');
    if (webgl) {
      await gang.getByText('Test-Gang ⚙').click();
      await gang.getByRole('button', { name: 'Alle messen' }).click();
      await expect(gang).not.toHaveAttribute('data-steps', '0');
      await gang.getByRole('button', { name: 'Raus' }).click();
    } else await page.keyboard.press('Escape');
    await backInGame(page, game, before);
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
