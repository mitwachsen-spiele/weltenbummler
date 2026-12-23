// Messung (kein Gate): Bildrate der Wüstenwelt (#217, Plan docs/games/wuestenwelt.md, „Bildrate“). Öffnet die fertige
// Seite (dist/, vorher `npm run build`) in Chromium (3D mit Software-WebGL wie in der Pipeline; mit `TWO_D=1` ohne WebGL
// in 2D), Seed 1, die Figur im Zeltbett der Oase (seit Aufgabe 2), und misst im Stand je Lauf 12 s den Abstand der
// Bilder (requestAnimationFrame) und die Zeit je Bild im Zeichnen: in 3D in `render` (`World3D.stats`), in 2D in
// `Renderer.draw` (hier umwickelt: Der Abstand der Bilder hängt in 2D an 60 je s fest und zeigt keine Kosten). Ohne
// Probe (`?entwickler=sand`) und mit der Probe der Sturmglocke (`&probe=sturm`, worlds/sand/mitwachsen-sand-probe.ts; die
// Probe der Sandfahnen ersetzt seit Aufgabe 2b die echte Fahne auf den Sandbergen). Mit `SPOT=rand` steht die Figur
// statt am Bett vor den Sandbergen im Norden neben der Pyramide (Aufgabe 2b: Dünen und Fahnen im Bild). Mit
// `SPOT=tiere` (Aufgabe 4) steht sie am Sandsteinfelsen, dem Lieblingsort des Klippschliefers, und alle Tiere der Wüste
// stehen dicht um sie herum (ein voller Lieblingsort, der schlimmste Fall; ohne Tiere, vor Aufgabe 4, nur der Ort). Mit
// `SPOT=kruege` (Aufgabe 5) steht sie neben dem mittleren Klangkrug und tippt ihn alle 1,3 s an: Sand hüpft, das
// Chamäleon wechselt die Farbe (vor Aufgabe 5 dasselbe Feld ohne Krüge). Mit `SPOT=rutsche` (Aufgabe 6, mit der
// Fahr-Engine `?entwickler=sand,fahrt`) steht sie oben auf dem Gipfel der großen Düne vor der Palmblatt-Schale und
// rutscht immer wieder hinab (ist sie unten ausgestiegen, steht sie gleich wieder oben und steigt ein); vor Aufgabe 6
// steht sie dort auf dem Gipfel ohne Rutsche (mit `STILL=1` auch danach: nur im Stand vor der Schale). Aufruf:
// `taskset -c 0,1 node scripts/measure-sand.ts` (2 CPUs wie gates:ci); `RUNS=2` misst jede Probe zweimal, `PROBES=`
// (leer) nur ohne Probe. Ergebnis als Tabelle; die Zahlen stehen im Plan.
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
  renderer: { draw(...a: unknown[]): unknown };
};
type Probe = {
  __gaps: number[];
  __go: number[];
  __stop: boolean;
  __draw: { frames: number; ms: number; maxMs: number };
};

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

/**
 * Mit `SPOT=tiere`: die Figur auf ein freies Feld gleich südlich am Sandsteinfelsen stellen (Lieblingsort des
 * Klippschliefers) und alle Tiere der Wüste auf die freien Felder ringsum, je näher, desto früher (bis 7 Felder weit)
 */
async function toHaunt(page: Page) {
  await page.locator('larmic-mitwachsen').evaluate((node) => {
    const el = node as unknown as El & { state: { animals: { id: string; x: number; y: number }[] } };
    const { x: px, y: py } = el.state.player;
    const free = (x: number, y: number) => {
      const c = el.world.cell(x, y);
      return !c.solid && c.ground !== 'water' && el.world.realm(x, y) === 'sand';
    };
    let rock: [number, number] | null = null;
    for (let y = py - 100; y <= py + 100 && !rock; y++)
      for (let x = px - 60; x <= px + 60 && !rock; x++)
        if (el.world.cell(x, y).deco === 'sandfels' && free(x, y + 1)) rock = [x, y + 1];
    if (!rock) throw new Error('kein Sandsteinfelsen');
    const [rx, ry] = rock;
    const ring: [number, number][] = [];
    for (let y = ry - 7; y <= ry + 7; y++)
      for (let x = rx - 7; x <= rx + 7; x++) if ((x !== rx || y !== ry) && free(x, y)) ring.push([x, y]);
    ring.sort((a, b) => Math.hypot(a[0] - rx, a[1] - ry) - Math.hypot(b[0] - rx, b[1] - ry));
    let i = 0;
    const animals = el.state.animals.map((a) => {
      if (!a.id.startsWith('sand:')) return a;
      const [x, y] = ring[i++]!;
      return { ...a, x, y };
    });
    el.state = { ...el.state, animals, player: { x: rx, y: ry, dir: 'n' } };
    el.lift();
  });
}

/**
 * Mit `SPOT=kruege`: die Figur gleich neben den mittleren Klangkrug stellen, das Chamäleon auf die andere Seite; ohne
 * Krüge (vor Aufgabe 5) an den Lieblingsort des Chamäleons. Liefert die Richtung zum Krug (zum Antippen)
 */
async function toJugs(page: Page): Promise<string | null> {
  return page.locator('larmic-mitwachsen').evaluate((node) => {
    const el = node as unknown as El & { state: { animals: { id: string; x: number; y: number; mode: string }[] } };
    const { x: px, y: py } = el.state.player;
    const D = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] } as const;
    const cham = el.state.animals.find((a) => a.id.startsWith('sand:chamaeleon'));
    for (let y = py - 100; y <= py + 100; y++)
      for (let x = px - 100; x <= px + 100; x++) {
        const c = el.world.cell(x, y) as Cell & { note?: number };
        if (c.deco !== 'klangkrug' || c.note !== 2) continue;
        for (const [d, [dx, dy]] of Object.entries(D)) {
          const f = el.world.cell(x - dx, y - dy);
          if (f.solid || f.deco || f.ground === 'water') continue;
          const animals = el.state.animals.map((a) =>
            a === cham ? { ...a, x: x + dx, y: y + dy, mode: 'wander' } : a,
          );
          el.state = { ...el.state, animals, player: { x: x - dx, y: y - dy, dir: d } };
          el.lift();
          return d;
        }
      }
    if (cham) el.state = { ...el.state, player: { x: cham.x - 1, y: cham.y, dir: 'e' } };
    el.lift();
    return null;
  });
}

/**
 * Mit `SPOT=rutsche`: die Figur oben auf den Gipfel der großen Düne vor den Startplatz der Dünenrutsche stellen, ohne
 * Tiere ringsum, und immer wieder hinabrutschen lassen (alle 0,5 s: fährt sie nicht, steht sie gleich wieder oben und
 * steigt ein). Ohne Rutsche (vor Aufgabe 6) auf den Gipfel (`note` 2), am nächsten an seiner Mitte
 */
async function toSlide(page: Page) {
  await page.locator('larmic-mitwachsen').evaluate((node, still) => {
    type C = Cell & { note?: number; h: number };
    const el = node as unknown as El & {
      state: { animals: { x: number; y: number }[]; ride?: unknown };
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    };
    const { x: px, y: py } = el.state.player;
    const cells: [number, number, number][] = [];
    const summit: [number, number][] = [];
    for (let y = py - 100; y <= py + 100; y++)
      for (let x = px - 100; x <= px + 100; x++) {
        const c = el.world.cell(x, y) as C;
        if (c.deco === 'duenenrutsche') cells.push([x, y, c.note ?? 0]);
        if (!c.deco && c.note === 2 && !c.solid) summit.push([x, y]);
      }
    cells.sort((a, b) => a[2] - b[2]);
    const [a, b] = cells;
    const top: [number, number] = a && b ? [2 * a[0] - b[0], 2 * a[1] - b[1]] : summit[Math.floor(summit.length / 2)]!;
    const dx = a ? Math.sign(a[0] - top[0]) : 0;
    const dy = a ? Math.sign(a[1] - top[1]) : 1;
    const dir = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
    const place = () => {
      const animals = el.state.animals.filter((t) => Math.hypot(t.x - top[0], t.y - top[1]) > 8);
      el.state = { ...el.state, animals, player: { x: top[0], y: top[1], dir } };
      el.lift();
    };
    place();
    if (!a || still) return;
    const again = () => {
      if ((window as unknown as Probe).__stop) return;
      if (!el.state.ride) {
        place();
        el.apply({ type: 'move', dir, fresh: true });
      }
      setTimeout(again, 500);
    };
    setTimeout(again, 1500); // erst die Fahr-Engine nachladen lassen
  }, !!process.env.STILL);
}

/** Ein Lauf im Stand am Zeltbett (oder vor den Sandbergen), mit oder ohne Probe: Abstand der Bilder und Zeit in `render` */
async function run(page: Page, probe: string) {
  const dev = process.env.DEV ?? (SPOT === 'rutsche' ? 'sand,fahrt' : 'sand'); // `DEV`: anderer Schalter (#217 Aufgabe 9: `sand&tor=1`, der Sandsegler steht in der Oase)
  await page.goto(`${BASE}/?entwickler=${dev}${probe ? `&probe=${probe}` : ''}`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  if (SPOT === 'rand') await toRim(page);
  if (SPOT === 'tiere') await toHaunt(page);
  if (SPOT === 'rutsche') await toSlide(page);
  const tap = SPOT === 'kruege' ? await toJugs(page) : null;
  await game.evaluate((node, dir) => {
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
    w.__go = []; // Abstand der Bilder, während die Figur rutscht (`SPOT=rutsche`)
    w.__stop = false;
    if (dir) {
      // den Krug alle 1,3 s antippen, solange gemessen wird
      const knock = () => {
        if (w.__stop) return;
        el.apply({ type: 'move', dir, fresh: true } as { type: 'move'; dir: string });
        setTimeout(knock, 1300);
      };
      knock();
    }
    let last = performance.now();
    const loop = (t: number) => {
      w.__gaps.push(t - last);
      if ((el.state as { ride?: { phase: string } }).ride?.phase === 'go') w.__go.push(t - last);
      last = t;
      if (!w.__stop) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }, tap);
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
      // nur die Bilder, während sie rutscht: wie viele, das schlechteste von 20 und das längste
      ...(w.__go.length && {
        rutschBilder: w.__go.length,
        rutschP95: +([...w.__go].sort((a, b) => a - b)[Math.floor(0.95 * w.__go.length)] ?? 0).toFixed(1),
        rutschMax: +Math.max(...w.__go.slice(1)).toFixed(1),
      }),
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
