// Messung und Bilder (kein Gate): Test-Gang der Pyramide (#234 P0, Spec: Abschnitt „Test-Gang der Pyramide“). Öffnet
// die fertige Seite (dist/, vorher `npm run build`) mit `?entwickler=pyramide` in Chromium (3D mit Software-WebGL wie in
// der Pipeline; die echten Zahlen kommen vom Tablet) in Tablet-Größe 1024 × 768, startet im Eltern-Feld „Alle messen“
// (16 Einstellungen je 4,5 s mit Probelauf) und gibt das Ergebnis aus, so wie „Ergebnis kopieren“ es liefert. Mit
// `SHOTS=<Ordner>` macht es vorher Bilder: über die Schulter und in Ich-Sicht am Start, Wände fein und einfach, ohne
// Decke, die Rampe, die Kammer mit dem dösenden Wesen, die Messanzeige. Aufruf: `taskset -c 0,1 node scripts/measure-gang.ts`.
// Endet mit Fehler, wenn eine Zeile des Durchlaufs keine Messung der Eingabe hat („n 0“).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Locator, type Page } from '@playwright/test';

const PORT = 4342;
const BASE = `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS ?? '';
const SWEEP = process.env.SWEEP !== '0';

async function waitServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      /* noch nicht da */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Server kommt nicht');
}

/** Pfeil antippen und warten, bis der Gang `attr` = `value` meldet und still steht */
async function key(page: Page, gang: Locator, k: string, attr: string, value: string) {
  await page.keyboard.press(k);
  await gang.and(page.locator(`[${attr}="${value}"][data-busy="false"]`)).waitFor({ timeout: 20_000 });
}

/** n Schritte vor, je Schritt warten, bis das nächste Feld erreicht ist */
async function walk(page: Page, gang: Locator, n: number) {
  for (let i = 0; i < n; i++) {
    const [x, y] = ((await gang.getAttribute('data-cell')) ?? '0,0').split(',').map(Number) as [number, number];
    const dir = await gang.getAttribute('data-dir');
    const [dx, dy] = dir === 'n' ? [0, -1] : dir === 's' ? [0, 1] : dir === 'e' ? [1, 0] : [-1, 0];
    await key(page, gang, 'ArrowUp', 'data-cell', `${x + dx},${y + dy}`);
  }
}

/** Schalter im Eltern-Feld setzen (Beschriftung in der Reihe `label`) */
async function set(gang: Locator, label: string, value: string) {
  await gang
    .locator('.row', { hasText: `${label}:` })
    .getByRole('button', { name: value, exact: true })
    .click();
}

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  await page.waitForTimeout(1500); // Glitzi und Kamera kommen zur Ruhe (Messung, kein Test)
  await page.screenshot({ path: join(SHOTS, `${name}.png`) });
}

async function shots(page: Page, gang: Locator) {
  mkdirSync(SHOTS, { recursive: true });
  await shot(page, '01-schulter-start');
  await set(gang, 'Ansicht', 'Ich');
  await shot(page, '02-ich-start');
  await set(gang, 'Ansicht', 'Schulter');
  await walk(page, gang, 6);
  await shot(page, '03-schulter-gang-fein');
  await set(gang, 'Wände', 'einfach');
  await shot(page, '04-schulter-gang-einfach');
  await set(gang, 'Wände', 'fein');
  await set(gang, 'Decke', 'aus');
  await shot(page, '05-schulter-ohne-decke');
  await set(gang, 'Decke', 'an');
  await set(gang, 'Ansicht', 'oben');
  await shot(page, '06-von-oben');
  await set(gang, 'Ansicht', 'Schulter');
  await walk(page, gang, 8);
  await key(page, gang, 'ArrowRight', 'data-dir', 'e');
  await shot(page, '07a-schulter-ecke');
  await walk(page, gang, 5);
  await shot(page, '07-schulter-rampe');
  await set(gang, 'Ansicht', 'Ich');
  await shot(page, '08-ich-rampe');
  await set(gang, 'Ansicht', 'Schulter');
  await walk(page, gang, 7);
  await key(page, gang, 'ArrowRight', 'data-dir', 's');
  await walk(page, gang, 10);
  await key(page, gang, 'ArrowRight', 'data-dir', 'w');
  await shot(page, '09-schulter-kammer');
  await set(gang, 'Ansicht', 'Ich');
  await shot(page, '10-ich-kammer');
  await set(gang, 'Ansicht', 'Schulter');
  await gang.locator('summary').click();
  await shot(page, '11-raus-knopf-ohne-feld');
  await gang.locator('summary').click();
}

const server = spawn(process.execPath, ['e2e/serve.ts'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
try {
  await waitServer();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto(`${BASE}/?entwickler=pyramide`);
  await page.locator('larmic-mitwachsen.settled').waitFor({ timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const gang = page.locator('.mw-gang[data-ready="1"]');
  await gang.waitFor({ timeout: 60_000 });
  await gang.locator('summary').click(); // Eltern-Feld auf: Schalter und Messung
  if (SHOTS) await shots(page, gang);
  if (SWEEP) {
    await gang.getByRole('button', { name: 'Alle messen' }).click();
    await page.locator('.mw-gang[data-sweep="fertig"]').waitFor({ timeout: 300_000 });
    await shot(page, '12-messanzeige');
    const out = (await gang.locator('output').textContent()) ?? '';
    console.log(out);
    // jede Zeile des Durchlaufs hat Messungen der Eingabe (der Probelauf wartet, bis Figur und Kamera stehen)
    const empty = out.split('\n').filter((l) => l.startsWith('- ') && l.includes('(n 0)'));
    if (empty.length) {
      console.error(`${empty.length} Zeile(n) ohne Messung der Eingabe:\n${empty.join('\n')}`);
      process.exitCode = 1;
    }
  }
  await browser.close();
} finally {
  server.kill();
}
