// Messung (kein Gate): See-Probe der Wasserwelt (#235 W0, Plan docs/games/wasserwelt.md, „Bildrate“). Läuft ein großer
// See flüssig, bevor W1 ihn baut und W3 ihn schimmern lässt? Öffnet die fertige Seite (dist/, vorher `npm run build`) in
// Chromium (3D mit Software-WebGL wie in der Pipeline; mit `TWO_D=1` ohne WebGL in 2D), Seed 1, die Figur im Bett der
// Lichtung, und misst im Stand je Lauf 12 s den Abstand der Bilder (requestAnimationFrame) und in 3D die Zeit in
// `render` (`World3D.stats`, in 2D in `Renderer.draw`): ohne Probe (`?entwickler=wasser`), mit dem See allein (`&probe=see`) und mit See, Glanz
// und Schaum (`&probe=glanz`; worlds/wasser/mitwachsen-wasser-probe.ts). Aufruf: `taskset -c 0,1 node
// scripts/measure-wasser.ts` (2 CPUs wie gates:ci); `RUNS=2` misst jede Probe zweimal. Ergebnis als Tabelle; die Zahlen
// stehen im Plan. Mit `SHOTS=<ordner>` ein Bild je Probe. `PROBES=` (leer) misst nur ohne Probe. Mit `SPOT=rand` (W2)
// steht die Figur statt am Bett vor der hohen Klippe des Riffs im Norden (zwei Reihen vor dem nördlichsten Feld der
// Wasserwelt, auf dem man steht). Muster: die Messung der Wüste (scripts/measure-sand.ts).
import { spawn } from 'node:child_process';
import { chromium, type Page } from '@playwright/test';

const PORT = 4344;
const BASE = `http://localhost:${PORT}`;
const TWO_D = !!process.env.TWO_D;
const RUNS = Number(process.env.RUNS ?? 1);
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';
const PROBES = (process.env.PROBES ?? ',see,glanz').split(',');
const SPOT = process.env.SPOT ?? 'bett';
const STILL_MS = 12_000;

type Stats = { frames: number; ms: number; maxMs: number };
type Cell = { solid: boolean; ground: string };
type El = {
  gl3d: { stats: Stats } | null;
  renderer: { draw(...a: unknown[]): unknown };
  apply(cmd: { type: 'move'; dir: string }): void;
  state: { player: { x: number; y: number; dir: string } };
  world: {
    cell(x: number, y: number): Cell;
    realm(x: number, y: number): string;
    gates: Map<string, { out: readonly [number, number] }>;
    homes: Record<string, { bed: readonly [number, number] }>;
  };
  lift(): void;
};
type Probe = { __gaps: number[]; __stop: boolean; __draw: Stats };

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

/** Ein Lauf im Stand am Bett der Lichtung, mit oder ohne Probe: Abstand der Bilder und Zeit in `render` */
async function run(page: Page, probe: string) {
  await page.goto(`${BASE}/?entwickler=wasser${probe ? `&probe=${probe}` : ''}`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  // `SPOT=rand`: vor die hohe Klippe im Norden (zwei Reihen vor dem nördlichsten Feld, auf dem man steht)
  if (SPOT === 'rand') {
    await game.evaluate((node) => {
      const el = node as unknown as El;
      const out = el.world.gates.get('wasser')!.out;
      const bed = el.world.homes.wasser!.bed;
      let [best, at] = [-Infinity, [0, 0]];
      for (let y = bed[1] - 110; y <= bed[1] + 110; y++)
        for (let x = bed[0] - 110; x <= bed[0] + 110; x++) {
          const c = el.world.cell(x, y);
          const t = x * out[0] + y * out[1];
          if (!c.solid && c.ground !== 'water' && el.world.realm(x, y) === 'wasser' && t > best)
            [best, at] = [t, [x - 2 * out[0], y - 2 * out[1]]];
        }
      el.state = { ...el.state, player: { x: at[0]!, y: at[1]!, dir: 's' } };
      el.lift();
    });
    await page.waitForTimeout(1500);
  }
  await game.evaluate((node) => {
    const el = node as unknown as El;
    if (el.gl3d) Object.assign(el.gl3d.stats, { frames: 0, ms: 0, maxMs: 0 });
    const w = window as unknown as Probe;
    // 2D: Zeit in `Renderer.draw` je Bild (wie `World3D.stats` in 3D)
    w.__draw = { frames: 0, ms: 0, maxMs: 0 };
    if (!el.gl3d) {
      const r = el.renderer;
      const draw = r.draw.bind(r);
      r.draw = (...a: unknown[]) => {
        const t0 = performance.now();
        const out = draw(...a);
        const ms = performance.now() - t0;
        if (!w.__stop)
          Object.assign(w.__draw, {
            frames: w.__draw.frames + 1,
            ms: w.__draw.ms + ms,
            maxMs: Math.max(w.__draw.maxMs, ms),
          });
        return out;
      };
    }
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
    const st = el.gl3d?.stats ?? w.__draw;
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
      // mit `SHOTS=<ordner>`: ein Bild je Probe nach dem Messen, zum Ansehen
      if (process.env.SHOTS && n === 0)
        await page.screenshot({
          path: `${process.env.SHOTS}/see-${TWO_D ? '2d' : '3d'}-${SPOT}-${probe || 'ohne'}.png`,
        });
      await ctx.close();
    }
  await browser.close();
  console.table(rows);
} finally {
  server.kill();
}
