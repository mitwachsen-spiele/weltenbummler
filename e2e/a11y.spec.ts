// Barrierefreiheit des Spiels: axe-core prüft die Spielseite nach WCAG 2.2 A/AA (die Seiten ohne Spiel: e2e/site.spec.ts).
// Das Gate fällt bei jedem Verstoß; die Liste nennt Regel, Wirkung und betroffene Elemente.
// Geprüft wird die ruhende Seite (reduzierte Bewegung): Mitten im Einblenden misst axe Mischfarben als Kontrast.
import { expect, test } from '@playwright/test';
import {
  diagnoseOnFailure,
  gotoGame,
  holdLock,
  openGame,
  openMenu,
  render,
  settled,
  ticks,
  violations,
} from './helpers';

// Bei Fehlschlag: wie weit das Spiel kam, Seed, Pakete, offene Anfragen und Konsole ins Log (#68)
diagnoseOnFailure();

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('Barrierefrei: Spiel mit Hinweis für Eltern und danach', async ({ page }) => {
  await gotoGame(page);
  await settled(page);
  await expect(page.locator('dialog.mw-info')).toHaveJSProperty('open', true);
  // Stand des Builds für Eltern (#309): Zeit in deutscher Zeit und kurzer Commit (ohne git „lokal“), sichtbar im Hinweis.
  // In der Pipeline (GITHUB_SHA gesetzt) muss genau der gebaute Commit dastehen, nie stillschweigend „lokal“
  const version = page.locator('dialog.mw-info .mw-version');
  const sha = process.env.GITHUB_SHA?.trim().toLowerCase().slice(0, 7);
  await expect(version).toBeVisible();
  await expect(version).toHaveText(
    new RegExp(`^Stand: \\d{2}\\.\\d{2}\\.\\d{4}, \\d{2}:\\d{2} · ${sha ? sha : '([0-9a-f]{7}|lokal)'}$`),
  );
  expect(await violations(page)).toEqual([]);
  await page.getByRole('button', { name: /Verstanden/ }).click();
  await expect(page.locator('dialog.mw-info')).toHaveJSProperty('open', false);
  expect(await violations(page)).toEqual([]);
});

// Je Zustand des Schalters ein Test: Laden, Menü und zwei Prüfungen mit axe sprengten auf dem Runner die 30 s eines Tests
test('Barrierefrei: Menü für Eltern mit den Schaltern für Ton, Kamera und Höhle', async ({ page }) => {
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  await expect(menu.getByRole('button', { name: 'Kamera bewegen: an' })).toHaveAttribute('aria-pressed', 'true');
  // seit #234 P11 (Pyramide freigeschaltet) heißt der Schalter „Dunkle Orte hell“, gedrückt heißt hell
  await expect(menu.getByRole('button', { name: 'Dunkle Orte hell: aus' })).toHaveAttribute('aria-pressed', 'false');
  expect(await violations(page)).toEqual([]);
});

test('Barrierefrei: Menü für Eltern, Schalter „Kamera bewegen“ und „Dunkle Orte hell“ umgelegt', async ({ page }) => {
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  await menu.getByRole('button', { name: 'Kamera bewegen: an' }).click();
  await expect(menu.getByRole('button', { name: 'Kamera bewegen: aus' })).toHaveAttribute('aria-pressed', 'false');
  await menu.getByRole('button', { name: 'Dunkle Orte hell: aus' }).click();
  await expect(menu.getByRole('button', { name: 'Dunkle Orte hell: an' })).toHaveAttribute('aria-pressed', 'true');
  expect(await violations(page)).toEqual([]);
});

// Elternschalter „Feine Wände drinnen“ (#234 P6): nur mit Innenraum zu sehen; je Zustand ein Test (wie oben)
test('Barrierefrei: Menü für Eltern mit Innenraum, Schalter „Feine Wände drinnen“ an', async ({ page }) => {
  await openGame(page, { clock: true, dev: 'sand&innen=1' });
  const menu = await openMenu(page);
  await expect(menu.getByRole('button', { name: 'Feine Wände drinnen: an' })).toHaveAttribute('aria-pressed', 'true');
  // mit Innenraum heißt der Schalter allgemein „Dunkle Orte hell“ (#234 P8, seit #255 K1), gedrückt heißt hell
  await expect(menu.getByRole('button', { name: 'Dunkle Orte hell: aus' })).toHaveAttribute('aria-pressed', 'false');
  // in der Liste der Orte (#255 K1) verliert nur die Pyramide ihr „(noch im Bau)“, die anderen sieben behalten es
  // (#255 X7: das Lichternetz kommt dazu, vorher sechs)
  await expect(menu.locator('[data-place="pyramide"] .mw-place-soon')).toBeHidden();
  await expect(menu.locator('[data-place]:not([data-place="pyramide"]) .mw-place-soon:visible')).toHaveCount(7);
  expect(await violations(page)).toEqual([]);
});

test('Barrierefrei: Menü für Eltern mit Innenraum, Schalter „Feine Wände drinnen“ umgelegt', async ({ page }) => {
  await openGame(page, { clock: true, dev: 'sand&innen=1' });
  const menu = await openMenu(page);
  await menu.getByRole('button', { name: 'Feine Wände drinnen: an' }).click();
  await expect(menu.getByRole('button', { name: 'Feine Wände drinnen: aus' })).toHaveAttribute('aria-pressed', 'false');
  expect(await violations(page)).toEqual([]);
});

// Sperre der Spielstufe (#234 P2): je Schritt ein Test (Ring zum Halten, dann Zifferntasten), aus demselben Grund wie oben.
// Das Spiel hat nur eine Farbgebung (kein Dunkelmodus), ein Lauf je Schritt prüft also alle Kontraste
test('Barrierefrei: Menü für Eltern, Sperre der Spielstufe im Schritt „Halten“', async ({ page }) => {
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  await menu.getByRole('button', { name: /^ab 4/ }).click();
  const lock = menu.locator('.mw-lock');
  await expect(lock.getByRole('button', { name: 'Halten' })).toBeFocused();
  expect(await violations(page)).toEqual([]);
});

test('Barrierefrei: Menü für Eltern, Sperre der Spielstufe bei der Rechenaufgabe', async ({ page }) => {
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  await menu.getByRole('button', { name: /^ab 4/ }).click();
  const lock = menu.locator('.mw-lock');
  await holdLock(page, lock);
  await expect(lock.getByRole('button', { name: '1', exact: true })).toBeFocused();
  expect(await violations(page)).toEqual([]);
});

test('Barrierefrei: „Noch nicht“ am Eistor sagt die Live-Region, was fehlt', async ({ page }) => {
  type Game = {
    world: { gates: Map<string, { mid: [number, number]; out: [number, number] }> };
    state: { player: { x: number; y: number; dir: string }; sleeping: boolean; still: number; garden: unknown[] };
    lift(): void;
  };
  const game = await openGame(page, { clock: true });
  const say = page.locator('.mw-say');
  await expect(say).toHaveAttribute('role', 'status');
  await expect(say).toHaveText('');
  // Die Figur steht wach mitten auf der Torplatte des Eistors, auf der Wiese wohnt noch niemand: nach 1 s Stehen
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { mid, out } = el.world.gates.get('eis')!;
    const player = { x: mid[0] - 2 * out[0], y: mid[1] - 2 * out[1], dir: 'n' };
    el.state = { ...el.state, player, sleeping: false, still: 0, garden: [] };
    el.lift();
  });
  await ticks(page, 10);
  // Gezeigt wird je Bild, Bild und Ton kommen beim ersten Mal nach (mitwachsen-hint-look.ts)
  await expect
    .poll(async () => {
      await render(page);
      return say.textContent();
    })
    .toBe('Noch nicht. Es fehlt noch: Hase');
  expect(await violations(page)).toEqual([]);
});
