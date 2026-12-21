// Messung (kein Gate): Bildrate der Wüstenwelt (#217, Plan docs/games/wuestenwelt.md, „Bildrate“). Öffnet die fertige
// Seite (dist/, vorher `npm run build`) in Chromium (3D mit Software-WebGL wie in der Pipeline; mit `TWO_D=1` ohne WebGL
// in 2D), Seed 1, die Figur im Zeltbett der Oase (seit Aufgabe 2), und misst im Stand je Lauf 12 s den Abstand der
// Bilder (requestAnimationFrame) und in 3D die Zeit in `render` (`World3D.stats`): ohne Probe (`?entwickler=sand`) und
// mit der Probe der Sturmglocke (`&probe=sturm`, worlds/sand/mitwachsen-sand-probe.ts; die Probe der Sandfahnen ersetzt
// seit Aufgabe 2b die echte Fahne auf den Sandbergen). Mit `SPOT=rand` steht die Figur statt am Bett vor den Sandbergen
// im Norden neben der Pyramide (Aufgabe 2b: Dünen und Fahnen im Bild). Aufruf: `taskset -c 0,1 node
// scripts/measure-sand.ts` (2 CPUs wie gates:ci); `RUNS=2` misst jede Probe zweimal, `PROBES=` (leer) nur ohne Probe.
// Ergebnis als Tabelle; die Zahlen stehen im Plan.
import { spawn } from 'node:child_process';
import { chromium, type Page } from '@playwright/test';

const PORT = 4341;
const BASE = `http://localhost:${PORT}`;
const TWO_D = !!process.env.TWO_D;
const RUNS = Number(process.env.RUNS ?? 1);
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';
const PROBES = (process.env.PROBES ?? ',sturm').split(',');
const SPOT = process.env.SPOT ?? 'bett';
const STILL_MS = 12_000;

type Stats = { frames: number; ms: number; maxMs: number };
type Cell = { deco: string | null; solid: boolean; ground: string };
type El = {
  gl3d: { stats: Stats } | null;
  apply(cmd: { type: 'move'; dir: string }): void;
  state: { player: { x: number; y: number; dir: string } };
  world: { cell(x: number, y: number): Cell; realm(x: number, y: number): string };
  lift(): void;
};
type Probe = { __gaps: number[]; __stop: boolean };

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

/**
 * Mit `SPOT=rand`: die Figur auf das freie Feld der Wüste stellen, das am weitesten im Norden vor den Sandbergen liegt
 * (neben der Pyramide, Blick auf die höchsten Dünen)
 */
async function toRim(page: Page) {
  await page.locator('larmic-mitwachsen').evaluate((node) => {
    const el = node as unknown as El;
    const { x: px, y: py } = el.state.player;
    let best: [number, number] | null = null;
    for (let y = py - 100; y <= py + 100; y++)
      for (let x = px - 60; x <= px + 60; x++) {
        const c = el.world.cell(x, y);
        if (c.solid || c.ground === 'water' || el.world.realm(x, y) !== 'sand') continue;
        if (el.world.cell(x, y - 1).deco !== 'sandberg') continue;
        if (!best || y < best[1] || (y === best[1] && Math.abs(x - px) < Math.abs(best[0] - px))) best = [x, y];
      }
    if (!best) throw new Error('kein Feld vor den Sandbergen');
    el.state = { ...el.state, player: { x: best[0], y: best[1], dir: 'n' } };
    el.lift();
  });
}

/** Ein Lauf im Stand am Zeltbett (oder vor den Sandbergen), mit oder ohne Probe: Abstand der Bilder und Zeit in `render` */
async function run(page: Page, probe: string) {
  await page.goto(`${BASE}/?entwickler=sand${probe ? `&probe=${probe}` : ''}`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  if (SPOT === 'rand') await toRim(page);
  await game.evaluate((node) => {
    const el = node as unknown as El;
    if (el.gl3d) Object.assign(el.gl3d.stats, { frames: 0, ms: 0, maxMs: 0 });
    const w = window as unknown as Probe;
    w.__gaps = [];
    w.__stop = false;
    let last = performance.now();
    const loop = (t: number) => {
      w.__gaps.push(t - last);
      last = t;
      if (!w.__stop) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  const t0 = Date.now();
  await page.waitForFunction((until) => Date.now() >= until, t0 + STILL_MS, { polling: 200, timeout: 60_000 });
  const secs = (Date.now() - t0) / 1000;
  return game.evaluate((node, s) => {
    const el = node as unknown as El;
    const w = window as unknown as Probe;
    w.__stop = true;
    const gaps = w.__gaps.slice(2).sort((a, b) => a - b);
    const q = (p: number) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))] ?? 0;
    const st = el.gl3d?.stats ?? { frames: 0, ms: 0, maxMs: 0 };
    return {
      fps: +(gaps.length / s).toFixed(1),
      p50: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      max: +(gaps.at(-1) ?? 0).toFixed(1),
      renderMs: +(st.ms / Math.max(1, st.frames)).toFixed(2),
      maxRenderMs: +st.maxMs.toFixed(1),
    };
  }, secs);
}

const server = spawn(process.execPath, ['e2e/serve.ts'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
try {
  await waitServer();
  const browser = await chromium.launch(TWO_D ? { args: ['--disable-3d-apis'] } : {});
  const rows: Record<string, unknown>[] = [];
  for (let n = 0; n < RUNS; n++)
    for (const probe of PROBES) {
      const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
      // Seed 1: die erste neue Welt bekommt den Seed aus crypto.getRandomValues
      await ctx.addInitScript(() => {
        const real = crypto.getRandomValues.bind(crypto);
        const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
          a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
        Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
      });
      const page = await ctx.newPage();
      rows.push({ ansicht: TWO_D ? '2D' : '3D', ort: SPOT, probe: probe || 'ohne', ...(await run(page, probe)) });
      await ctx.close();
    }
  await browser.close();
  console.table(rows);
} finally {
  server.kill();
}
