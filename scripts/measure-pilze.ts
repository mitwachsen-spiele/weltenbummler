// Messung (kein Gate): Pilz-Probe des Pilzwalds (#298 PZ0, Plan docs/games/pilzwelt.md, „Bildrate“). Laufen viele
// Riesenpilze flüssig, bevor PZ4 sie baut? Öffnet die fertige Seite (dist/, vorher `npm run build`) in Chromium (3D mit
// Software-WebGL wie in der Pipeline; mit `TWO_D=1` ohne WebGL in 2D), Seed 1, und misst im Stand je Lauf 12 s den
// Abstand der Bilder und die Zeit im Zeichnen (scripts/measure-still-kit.ts): am Zeltbett der Wüste
// (`?entwickler=sand`, die Messlatte des Konzepts: „3D am Pilzbett mindestens so schnell wie am Zeltbett der Wüste“), am
// Bett der Lichtung ohne Probe (`?entwickler=pilze`), mit dem Hain in geplanter Dichte (`&probe=pilze`) und doppelt so
// dicht mit kleinen Pilzen (`&probe=dicht`; worlds/pilze/mitwachsen-pilze-probe.ts). Aufruf: `taskset -c 0,1 node
// scripts/measure-pilze.ts` (2 CPUs wie gates:ci); `RUNS=2` misst jede Probe zweimal; `PROBES=pilze,dicht` wählt.
// Ergebnis als Tabelle; die Zahlen stehen im Plan. Mit `SHOTS=<ordner>` ein Bild je Probe. Muster: die See-Probe der
// Wasserwelt (scripts/measure-wasser.ts, #235 W0).
import { chromium, type Page } from '@playwright/test';
import { seedOne, serve, still } from './measure-still-kit.ts';

const PORT = 4345;
const BASE = `http://localhost:${PORT}`;
const TWO_D = !!process.env.TWO_D;
const RUNS = Number(process.env.RUNS ?? 1);
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';
/** Was gemessen wird: `zelt` das Zeltbett der Wüste, leer der Pilzwald ohne Probe, sonst die Probe */
const PROBES = (process.env.PROBES ?? 'zelt,,pilze,dicht').split(',');
const STILL_MS = 12_000;

/** Die Adresse je Probe */
const urlOf = (probe: string) =>
  probe === 'zelt' ? `${BASE}/?entwickler=sand` : `${BASE}/?entwickler=pilze${probe ? `&probe=${probe}` : ''}`;

/** Ein Lauf im Stand am Bett, mit oder ohne Probe */
async function run(page: Page, probe: string) {
  await page.goto(urlOf(probe));
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  await page
    .locator('larmic-mitwachsen')
    .evaluate((node) =>
      (node as unknown as { apply(c: { type: 'move'; dir: string }): void }).apply({ type: 'move', dir: 's' }),
    ); // aufwachen
  return still(page, STILL_MS);
}

const stop = await serve(PORT);
try {
  const browser = await chromium.launch(TWO_D ? { args: ['--disable-3d-apis'] } : {});
  const rows: Record<string, unknown>[] = [];
  for (let n = 0; n < RUNS; n++)
    for (const probe of PROBES) {
      const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
      await seedOne(ctx);
      const page = await ctx.newPage();
      rows.push({ ansicht: TWO_D ? '2D' : '3D', probe: probe || 'ohne', ...(await run(page, probe)) });
      // mit `SHOTS=<ordner>`: ein Bild je Probe nach dem Messen, zum Ansehen
      if (process.env.SHOTS && n === 0)
        await page.screenshot({ path: `${process.env.SHOTS}/pilze-${TWO_D ? '2d' : '3d'}-${probe || 'ohne'}.png` });
      await ctx.close();
    }
  await browser.close();
  console.table(rows);
} finally {
  stop();
}
