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
// (leer) nur ohne Probe. Mit `SPOT=morgen` (Aufgabe 10, `?entwickler=sand&erdmaennchen=1`) misst sie den Morgen der
// Öffnung am Lichtungsbett (Sandhügel, drei Erdmännchen ploppen und buddeln, der Segler kommt hervor), zum Vergleich mit
// `STILL=1` derselbe Morgen mit schlafenden Erdmännchen (`&abend=1`: der Segler steht, nichts bewegt sich). Mit
// `SPOT=tor` (Aufgabe 10) steigt sie in den Segler und misst ab dem Halt vor dem Sandtor das Ritual (Kamel, Erdmännchen,
// drei Güsse von selbst, die gebaute Öffnung); mit `STILL=1` steht sie zum Vergleich ohne Ritual auf demselben Feld
// vor dem offenen Sandtor (`?entwickler=sand&tor=1`). Mit `SPOT=pyramide` (Aufgabe 11) steht sie auf dem Vorplatz fünf
// Felder vor der Tür der Pyramide und schaut zu ihr (Pyramide, Sturmglocke, Feuerschalen im Bild); `FACKELN=n` zündet
// vorher die ersten n Schalen an (`packs.sand.fackeln`, mit 6 ist der Sturm fort). Mit `SPOT=platte` (Aufgabe 11c) steht
// sie auf der goldenen Pyramidenplatte neun Felder vor der Tür: Die Kamera dreht in 3D zum Eingang (Treppe, Vorhalle,
// Bildstreifen, drei Katzen, die herschauen und blinzeln). Die Probe der Sturmglocke gibt es seit
// Aufgabe 11 nicht mehr (die echte Glocke steht im Spiel); `PROBES=,sturm` misst sie nur noch auf einem älteren Build.
// Mit `WIND=1` (Aufgabe 12) steht der Tag mitten in einem sanften Sandwind (Körner und Schleier um die Figur; gesucht
// im Spiel selbst: der erste Abschnitt, in dem Körner zu sehen sind), an jedem Ort; mit `NIGHT=1` schläft die Figur im
// Zeltbett (Sternenhimmel, leuchtendes Zelt, gemessen ab dem Ende der guten Nacht). Mit `SPOT=echse` (#217 Review D)
// steht sie mitten im größten freien Sand der Wüste (das Feld mit dem meisten freien Sand bis 6 Felder ringsum), wo
// seit Review D Echsen liegen und ab und zu den Kopf heben; vorher derselbe leere Sand.
// Ergebnis als Tabelle; die Zahlen stehen im Plan.
import { spawn } from 'node:child_process';
import { chromium, type Page } from '@playwright/test';

const PORT = 4341;
const BASE = `http://localhost:${PORT}`;
const TWO_D = !!process.env.TWO_D;
const RUNS = Number(process.env.RUNS ?? 1);
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';
const PROBES = (process.env.PROBES ?? '').split(',');
const SPOT = process.env.SPOT ?? 'bett';
const STILL_MS = 12_000;

type Stats = { frames: number; ms: number; maxMs: number };
type Cell = { deco: string | null; solid: boolean; ground: string; trail?: true; ride?: string; swell?: number };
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
 * Mit `SPOT=echse`: die Figur mitten in den größten freien Sand stellen (Sand der Wüste ohne Ding, Weg, Gleis und Düne;
 * das Feld mit den meisten solchen Feldern bis 6 ringsum, bei Gleichstand das nördlichste, dann das westlichste)
 */
async function toOpenSand(page: Page) {
  await page.locator('larmic-mitwachsen').evaluate((node) => {
    const el = node as unknown as El;
    const w = el.world;
    const free = (x: number, y: number, c = w.cell(x, y)) =>
      w.realm(x, y) === 'sand' && c.ground === 'sand' && !c.solid && !c.deco && !c.trail && !c.ride && !c.swell;
    const { x: px, y: py } = el.state.player;
    let best: [number, number, number] | null = null;
    for (let y = py - 100; y <= py + 100; y++)
      for (let x = px - 60; x <= px + 60; x++) {
        if (!free(x, y)) continue;
        let n = 0;
        for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) n += +free(x + dx, y + dy);
        if (!best || n > best[2]) best = [x, y, n];
      }
    if (!best) throw new Error('kein freier Sand');
    el.state = { ...el.state, player: { x: best[0], y: best[1], dir: 's' } };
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

/**
 * Mit `SPOT=tor`: in den Segler am Lichtungsbett steigen und warten, bis er vor dem Sandtor hält und das
 * Ritual beginnt; mit `STILL=1` statt dessen die Figur ohne Ritual auf das Feld stellen, auf dem der Segler dort hält
 * (zwei Reihen vor der Torplatte neben ihr, das Sandtor offen)
 */
async function toGate(page: Page) {
  const game = page.locator('larmic-mitwachsen');
  if (process.env.STILL) {
    await game.evaluate((node) => {
      type G = { mid: [number, number]; out: [number, number] };
      const el = node as unknown as El & { world: { gates: Map<string, G> } };
      const g = el.world.gates.get('sand')!;
      const [t, u] = [-5, 2];
      const p: [number, number] = [g.mid[0] + g.out[0] * t - g.out[1] * u, g.mid[1] + g.out[1] * t + g.out[0] * u];
      el.state = { ...el.state, player: { x: p[0], y: p[1], dir: 's' } };
      el.lift();
    });
    return;
  }
  await page.waitForFunction(
    () => {
      const el = document.querySelector('larmic-mitwachsen') as unknown as { rides: { id: string }[] };
      return el.rides.some((r) => r.id === 'ride:segler');
    },
    undefined,
    { timeout: 60_000 },
  );
  // der Morgen: Die Erdmännchen buddeln den Segler aus (gut 6 s)
  await page.waitForFunction((until) => Date.now() >= until, Date.now() + 7000, { polling: 200 });
  // neben den Segler stellen (begehbar, in seiner Gegend) und hineinlaufen
  await game.evaluate((node) => {
    type B = { id: string; x: number; y: number };
    const el = node as unknown as El & { rides: B[]; apply(c: unknown): void };
    const b = el.rides.find((r) => r.id === 'ride:segler')!;
    const [x, y] = [Math.round(b.x), Math.round(b.y)];
    const dirs: [string, number, number][] = [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ];
    for (const [dir, dx, dy] of dirs) {
      const c = el.world.cell(x - dx, y - dy);
      if (c.solid || (c.deco && c.deco !== 'flower') || el.world.realm(x - dx, y - dy) !== el.world.realm(x, y))
        continue;
      el.state = { ...el.state, player: { x: x - dx, y: y - dy, dir } };
      el.lift();
      el.apply({ type: 'move', dir, fresh: true });
      return;
    }
  });
  await page.waitForFunction(
    () => {
      const el = document.querySelector('larmic-mitwachsen') as unknown as { state: { heave?: { gate: string } } };
      return el.state.heave?.gate === 'sand';
    },
    undefined,
    { timeout: 180_000, polling: 100 },
  );
}

/**
 * Mit `SPOT=pyramide`: die Figur fünf Felder vor die Tür der Pyramide auf den Vorplatz stellen, Blick zur Tür, ohne Tiere
 * ringsum; mit `SPOT=platte` neun Felder davor auf die goldene Platte (Aufgabe 11c); mit `FACKELN=n` brennen die ersten
 * n Feuerschalen
 */
async function toPyramid(page: Page, far = 5) {
  await page.locator('larmic-mitwachsen').evaluate(
    (node, [lit, far]) => {
      type C = Cell & { note?: number };
      type G = { out: [number, number] };
      const el = node as unknown as El & {
        world: { gates: Map<string, G> };
        state: { animals: { x: number; y: number }[]; packs: Record<string, unknown> };
      };
      const g = el.world.gates.get('sand')!;
      const { x: px, y: py } = el.state.player;
      let door: [number, number] | null = null;
      for (let y = py - 140; y <= py + 140 && !door; y++)
        for (let x = px - 140; x <= px + 140 && !door; x++) {
          const c = el.world.cell(x, y) as C;
          if (c.deco === 'pyramide' && c.note === 1 && el.world.realm(x, y) === 'sand') door = [x, y];
        }
      if (!door) throw new Error('keine Pyramide');
      const [fx, fy] = [-g.out[0], -g.out[1]];
      const [x, y] = [door[0] + far * fx, door[1] + far * fy];
      const dir = fx > 0 ? 'w' : fx < 0 ? 'e' : fy > 0 ? 'n' : 's';
      const animals = el.state.animals.filter((a) => Math.hypot(a.x - x, a.y - y) > 8);
      const fackeln = Array.from({ length: lit }, (_, i) => i);
      const packs = { ...el.state.packs, sand: { ...(el.state.packs.sand as object), fackeln } };
      el.state = { ...el.state, animals, packs, player: { x, y, dir } };
      el.lift();
    },
    [Number(process.env.FACKELN ?? 0), far] as const,
  );
}

/**
 * Mit `WIND=1`: den Tag in den ersten Abschnitt mit sanftem Sandwind stellen (nur das Wetter rechnet damit); gesucht im
 * Spiel selbst, Abschnitt für Abschnitt, bis Körner zu sehen sind
 */
async function toWind(page: Page) {
  const found = await page.locator('larmic-mitwachsen').evaluate(async (node) => {
    const el = node as unknown as El & { state: { tick: number; dayStart: number }; rides: { key: string }[] };
    for (let b = 1; b < 60; b++) {
      el.state = { ...el.state, dayStart: el.state.tick - (b * 3000 + 400) };
      for (let f = 0; f < 3; f++) await new Promise((r) => requestAnimationFrame(r));
      if (el.rides.some((r) => r.key.startsWith('sand:korn'))) return b;
    }
    return 0;
  });
  if (!found) throw new Error('kein Sandwind');
}

/** Mit `NIGHT=1`: die Figur ins Zeltbett legen und die gute Nacht abwarten (gut 7 s) */
async function toNight(page: Page) {
  await page.locator('larmic-mitwachsen').evaluate((node) => {
    const el = node as unknown as Omit<El, 'state'> & {
      world: { homes: { sand: { bed: [number, number] } } };
      state: Record<string, unknown>;
    };
    const [bx, by] = el.world.homes.sand.bed;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await page.waitForFunction((until) => Date.now() >= until, Date.now() + 7500, { polling: 200 });
}

/**
 * Welcher Schalter: `DEV` (#217 Aufgabe 9: `sand&tor=1`, der Sandsegler steht in der Oase), sonst je Ort; Aufgabe 10: der
 * Morgen und das Ritual der Öffnung mit den Erdmännchen, mit `STILL=1` zum Vergleich ohne
 */
function devOf(): string {
  if (process.env.DEV) return process.env.DEV;
  if (SPOT === 'morgen') return process.env.STILL ? 'sand&erdmaennchen=1&abend=1' : 'sand&erdmaennchen=1';
  if (SPOT === 'tor') return process.env.STILL ? 'sand&tor=1' : 'sand&erdmaennchen=1';
  return SPOT === 'rutsche' ? 'sand,fahrt' : 'sand';
}

/** An den Ort (`SPOT`), dazu Sandwind (`WIND`) und Nacht (`NIGHT`) */
async function toSpot(page: Page) {
  if (SPOT === 'rand') await toRim(page);
  if (SPOT === 'tiere') await toHaunt(page);
  if (SPOT === 'echse') await toOpenSand(page);
  if (SPOT === 'rutsche') await toSlide(page);
  if (SPOT === 'tor') await toGate(page);
  if (SPOT === 'pyramide') await toPyramid(page);
  if (SPOT === 'platte') await toPyramid(page, 9);
  if (process.env.WIND) await toWind(page);
  if (process.env.NIGHT) await toNight(page);
}

/** Ein Lauf im Stand am Zeltbett (oder vor den Sandbergen), mit oder ohne Probe: Abstand der Bilder und Zeit in `render` */
async function run(page: Page, probe: string) {
  await page.goto(`${BASE}/?entwickler=${devOf()}${probe ? `&probe=${probe}` : ''}`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  await toSpot(page);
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
      const ort = `${SPOT}${process.env.WIND ? '+wind' : ''}${process.env.NIGHT ? '+nacht' : ''}`;
      rows.push({ ansicht: TWO_D ? '2D' : '3D', ort, probe: probe || 'ohne', ...(await run(page, probe)) });
      await ctx.close();
    }
  await browser.close();
  console.table(rows);
} finally {
  server.kill();
}
