// Messung (kein Gate): Bildrate in der echten Pyramide von innen (#234 P11; die echten Zahlen kommen vom Tablet, Anleitung
// docs/games/pyramide-messen.md). Öffnet die fertige Seite (dist/, vorher `npm run build`) mit `?entwickler=sand&innen=1`
// in Chromium (3D mit Software-WebGL wie in der Pipeline; mit `TWO_D=1` ohne WebGL in 2D), Seed 1, Tablet-Größe
// 1024 × 768, und misst an drei Stellen je 10 s im Stand und 10 s im Gehen (alle 0,5 s ein Schritt vor, vor einer Wand
// eine Vierteldrehung nach rechts): in der Halle hinter der Tür, an der Ankunft im Irrgarten und in der Grabkammer vor dem
// Pharao. Gemessen werden der Abstand der Bilder (requestAnimationFrame: Bilder je Sekunde, Median, 95 %, längstes)
// und in 2D die Zeit je Bild im Zeichnen (`Renderer.draw`, hier umwickelt; in 3D zeichnet drinnen die eigene Szene). Mit `WALLS=einfach` der
// Elternschalter „Feine Wände drinnen: aus“, mit `CALM=1` „Kamera bewegen: aus“ (3D von oben), mit `STORY=1` ist die
// Geschichte geschafft (drei helle Spiegel mit ihren Strahlen, die Sonne, der Lichtschacht: die meisten Körper).
// Aufruf: `taskset -c 0,1 node scripts/measure-pyramide.ts` (2 CPUs wie gates:ci). Ergebnis als Tabelle; die Zahlen
// stehen in docs/games/pyramide-innen.md.
import { spawn } from 'node:child_process';
import { chromium, type Page } from '@playwright/test';

const PORT = 4343;
const BASE = `http://localhost:${PORT}`;
const TWO_D = !!process.env.TWO_D;
const MS = 10_000;
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';

type Point = [number, number];
type Stats = { frames: number; ms: number; maxMs: number };
type El = HTMLElement & {
  gl3d: { stats: Stats } | null;
  state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown>; tick: number };
  world: {
    insides: Map<string, { landing: Point[]; inward: string; stairs: Map<string, { to: Point; dir: string }> }>;
  };
  renderer: { draw(...a: unknown[]): unknown };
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

/**
 * Die Figur an eine Stelle drinnen stellen: `halle` hinter der Tür, `irrgarten` an der Ankunft der Treppe, deren Feld der
 * Tür am nächsten liegt, `grabkammer` vier Felder vor dem Pharao
 */
async function place(page: Page, spot: string) {
  await page.locator('larmic-mitwachsen').evaluate(
    (node, [spot, story]) => {
      const el = node as unknown as El;
      const way = el.world.insides.get('pyramide')!;
      const door = way.landing[0]!;
      const d = (p: Point) => Math.hypot(p[0] - door[0], p[1] - door[1]);
      const stairs = [...way.stairs.entries()].map(([k, v]) => ({ at: k.split(',').map(Number) as Point, ...v }));
      const up = [...stairs].sort((a, b) => d(a.at) - d(b.at))[0]!;
      // die Grabkammer: vier Felder vor dem Pharao (sein Körper steht im Bild, gleich auf welcher Etage die Figur ist)
      const ph = (el as unknown as { rides: { id: string; x: number; y: number }[] }).rides.find(
        (r) => r.id === 'innen:pharao',
      ) as { x: number; y: number; dir: 'n' | 's' | 'e' | 'w' } | undefined;
      const D = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      const back = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
      const [fx, fy] = ph ? D[ph.dir] : [0, 1];
      const p =
        spot === 'halle'
          ? { x: door[0], y: door[1], dir: way.inward }
          : spot === 'irrgarten'
            ? { x: up.to[0], y: up.to[1], dir: up.dir }
            : { x: Math.round(ph!.x) + fx * 4, y: Math.round(ph!.y) + fy * 4, dir: back[ph!.dir] };
      const packs = story
        ? { ...el.state.packs, pyramide: { sonne: { hell: ['halle', 'irrgarten', 'grabkammer'], sonne: 0 } } }
        : el.state.packs;
      el.state = { ...el.state, packs, player: p };
      el.lift();
    },
    [spot, !!process.env.STORY] as const,
  );
}

/** 10 s messen; `walk`: dabei alle 0,5 s einen Schritt vor (vor einer Wand eine Vierteldrehung nach rechts) */
async function measure(page: Page, walk: boolean) {
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => {
    const el = node as unknown as El;
    const w = window as unknown as Probe;
    w.__draw = { frames: 0, ms: 0, maxMs: 0 };
    w.__gaps = [];
    w.__stop = false;
    const r = el.renderer as El['renderer'] & { __wrapped?: true };
    if (!r.__wrapped) {
      r.__wrapped = true; // einmal umwickeln, jede Messung setzt nur die Zähler zurück
      const draw = r.draw.bind(r);
      r.draw = (...a: unknown[]) => {
        const t0 = performance.now();
        const out = draw(...a);
        const dt = performance.now() - t0;
        w.__draw.frames++;
        w.__draw.ms += dt;
        w.__draw.maxMs = Math.max(w.__draw.maxMs, dt);
        return out;
      };
    }
    let last = performance.now();
    const loop = (t: number) => {
      w.__gaps.push(t - last);
      last = t;
      if (!w.__stop) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  const t0 = Date.now();
  let was = '';
  while (Date.now() - t0 < MS) {
    if (walk) {
      const now = await game.evaluate((node) => {
        const p = (node as unknown as El).state.player;
        return `${p.x},${p.y}`;
      });
      await page.keyboard.press(now === was ? 'ArrowRight' : 'ArrowUp');
      was = now;
    }
    await page.waitForTimeout(500);
  }
  const secs = (Date.now() - t0) / 1000;
  return game.evaluate((node, s) => {
    const el = node as unknown as El;
    const w = window as unknown as Probe;
    w.__stop = true;
    const gaps = w.__gaps.slice(2).sort((a, b) => a - b);
    const q = (p: number) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))] ?? 0;
    // in 3D zeichnet drinnen die Szene des Innenraums mit eigener Statistik: dort zählt der Abstand der Bilder
    const st = el.gl3d ? null : w.__draw;
    return {
      fps: +(gaps.length / s).toFixed(1),
      p50: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      max: +(gaps.at(-1) ?? 0).toFixed(1),
      renderMs: st ? +(st.ms / Math.max(1, st.frames)).toFixed(2) : '–',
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
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  await ctx.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/?entwickler=sand&innen=1`);
  await page.locator(SETTLED).waitFor({ timeout: 120_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible().catch(() => false)) await ok.click();
  await page.locator('larmic-mitwachsen').evaluate(
    (node, [walls, calm]) => {
      const host = (node.closest('.mw') ?? node.querySelector('.mw') ?? node) as HTMLElement;
      if (walls) host.dataset.walls = walls;
      if (calm) node.setAttribute('data-calm', '1');
    },
    [process.env.WALLS ?? '', process.env.CALM ?? ''] as const,
  );
  const rows: Record<string, unknown>[] = [];
  const view = TWO_D ? '2D' : process.env.CALM ? '3D oben' : '3D Schulter';
  for (const spot of ['halle', 'irrgarten', 'grabkammer'])
    for (const walk of [false, true]) {
      await place(page, spot);
      await page.waitForTimeout(2000); // Kamera und Bild kommen an
      rows.push({
        ansicht: view,
        wände: process.env.WALLS ?? 'fein',
        ort: spot,
        gehen: walk,
        ...(await measure(page, walk)),
      });
    }
  await browser.close();
  console.table(rows);
} finally {
  server.kill();
}
