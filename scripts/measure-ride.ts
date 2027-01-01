// Messung (kein Gate): Hält die 3D-Ansicht mit, wenn der Zug fährt? Konzept „Gleisbauer und Höhlen-Welt“, Schritt 6:
// 3D bei 8 Feldern je Sekunde, sonst 6. Öffnet die fertige Seite (dist/, vorher `npm run build`) in Chromium mit WebGL
// (ohne Grafikkarte: Software-WebGL wie in der Pipeline), lässt den Zug per Entwickler-Schalter (`?entwickler=bahn&bau=1`,
// Seed 1) live vom Bahnhof Bär bis zum Prellbock fahren, je Lauf mit festem Tempo (`ride.speed`, Felder je Takt), und
// misst dabei: Abstand der Bilder (requestAnimationFrame, mit GPU), Zeit in `render` und beim Bauen der Stücke
// (`World3D.stats` in mitwachsen-3d.ts) und Bilder mit Loch (ein Stück um das Ziel fehlt noch). Dazu ein Lauf im Stand.
// Aufruf: `node scripts/measure-ride.ts` (mit `taskset -c 0,1` auf 2 CPUs wie gates:ci). Ergebnis als Tabelle;
// die Zahlen stehen in der Spec (Abschnitt „Tok und die Bahn“, Messen). Mit `FLY=1` statt des Zugs Glitzis Flug aus der
// Grotte zum Wolkentor (#65, erster Flug, `?entwickler=wolken&drache=1&bett=hoehle`, Seed 1, sein eigenes Tempo; bis #175 D7
// mit `&tor=1` bis zum Wolkenbett, dort liegt Glitzi seit #33 als Begleiter schlafend und nicht als Tier), dazu ein Lauf
// im Stand; `SPEEDS` zählt dann nicht. Mit `KRONE=1` eine Runde der Eichelgondel der Wald-Welt (#147 Aufgabe 6,
// `?entwickler=wald,fahrt`, Seed 1, ihr eigenes Tempo): dazu die Länge der Runde in Feldern (Felder, über die die Figur
// in den Regeln fährt) und ihre Dauer; ebenso mit einem Lauf im Stand. Mit `NATURAL=1` fährt der Zug sein eigenes
// Tempo (seit #175 Aufgabe D2 ohne feste Dauer, langsamer in Kurven) statt der festen `SPEEDS`; mit `TWO_D=1` zeichnet
// das Spiel in 2D (`--disable-3d-apis` wie das Projekt `game` der Browser-Tests): dann nur der Abstand der Bilder. Mit
// `GRUBE=1` eine Runde des Grubenbähnchens Funkel (#175 Aufgabe D3, `?entwickler=grube`, Seed 1, sein eigenes Tempo):
// vom Bahnsteig eingestiegen, einmal herum bis zum Aussteigen; dazu ein Lauf im Stand. Mit `RAUPE=1` eine Runde der
// Schneeraupe (#175 Aufgabe D4, `?entwickler=eis`, Seed 1, ihr eigenes Tempo, ihre Piste als feine Quader längs des
// Bogens): neben ihren Halt getreten, sobald der goldene Tritt da ist hineingelaufen, einmal herum; dazu ein Lauf im Stand
// neben dem Halt (die Piste im Bild). Mit `RIDE=ballon`, `RIDE=blase` oder `RIDE=schlitten` (#175 Aufgabe D7, je auf dem
// Bogen-Modul seit D4 bis D6): der Glutballon von der Bucht der Lava-Welt auf die Lichtung (`?entwickler=lava,fahrt`,
// Lavator offen), die Glitzerblase eine Runde in der Wolkenwelt (`?entwickler=wolken`) oder der Schlitten vom Schneebett
// (`?entwickler=eis`, Eistor offen, Schlitten bereit): neben den Sitz getreten und hineingelaufen, gefahren bis zum
// Aussteigen; dazu ein Lauf im Stand neben dem Sitz. Mit `RIDE=dattelbahn` (#217 Aufgabe 8) die Dattelbahn der Wüste
// (`?entwickler=sand`): am Halt der Oase eingestiegen, einmal herum samt Halten an Rutsche und Vorplatz. Mit
// `RIDE=segler` (#217 Aufgabe 9) der Sandsegler (`?entwickler=sand&tor=1`): vom Halt in der Oase auf die Lichtung. Mit
// `RIDE=muschelboot` (#235 W10b) das Muschelboot (`?entwickler=wasser&tor=1`): vom Halt am Strand auf die Lichtung. Mit
// `RIDE=schnirkel` (#298 PZ10) Schnecke Schnirkel (`?entwickler=pilze&tor=1`): vom Halt am Vorplatz auf die Lichtung.
// Mit `RIDE=schirmchen` (#352 F6) der Schirmchenflug (`?entwickler=pilze`): vom großen Pustepilz auf den Weltenpilz.
// Mit `RIDE=…` dazu das Tempo (`speedOf` in measure-board.ts): Reisetempo, langsamste Stelle unterwegs ohne An- und
// Abfahren und wo sie liegt. `SEED=<n>` misst in einer anderen Welt als Seed 1 (#298 PZ10 Review: Schnirkels engste
// Ecken, Seeds 24 und 83).
import { spawn } from 'node:child_process';
import { chromium, type Page } from '@playwright/test';
import { BOARD, board, speedOf } from './measure-board.ts';

const PORT = 4339;
const BASE = `http://localhost:${PORT}`;
/** Tempo je Lauf in Feldern je Sekunde (0: im Stand, so lange wie die Fahrt bei 6) */
const SPEEDS = (process.env.SPEEDS ?? '0,6,8,10').split(',').map(Number);
const FLY = !!process.env.FLY;
const KRONE = !!process.env.KRONE;
const GRUBE = !!process.env.GRUBE;
const RAUPE = !!process.env.RAUPE;
const NATURAL = !!process.env.NATURAL;
const TWO_D = !!process.env.TWO_D;
/** Seed der Welt (`SEED=24`, #298 PZ10 Review: die engsten Ecken von Schnirkel), sonst 1 */
const SEED = Number(process.env.SEED) || 1;
/** Eines der Fahrzeuge aus `BOARD` (`RIDE=ballon` …) */
const RIDE = process.env.RIDE ?? '';
/** Ausgewählt, sobald die Ansicht fertig ist: in 3D mit Klasse `three` */
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';
/** Tempo „wie es fährt“ (`NATURAL`): nicht überschrieben */
const OWN = -1;

type Stats = {
  frames: number;
  ms: number;
  maxMs: number;
  built: number;
  buildMs: number;
  maxBuildMs: number;
  holes: number;
};
type El = {
  state: {
    player: { x: number; y: number; dir: string };
    animals: { id: string; x: number; y: number }[];
    ride?: { id: string; speed: number; pos: number; phase: string };
  };
  world: { cell(x: number, y: number): { stop?: string } };
  rides: { id: string; x: number; y: number }[];
  gl3d: { stats: Stats } | null;
  r3d: unknown;
  apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
};

/**
 * Eigene Bildschleife der Messung im Fenster; `__cells`: verschiedene Felder, auf denen die Figur bei einem Bild in der
 * Eichelgondel saß (schräg fährt sie je Takt bis zwei Felder weit, dann fehlt eins: eine untere Grenze der Länge)
 */
type Probe = { __gaps: number[]; __stop: boolean; __until: number; __cells?: number };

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

/** Ein Lauf: einsteigen, Tempo setzen, bis zur Ankunft fahren (bzw. im Stand warten), Messwerte */
async function run(page: Page, speed: number, stillMs: number) {
  await page.goto(`${BASE}/?entwickler=bahn&bau=1`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  await page.waitForFunction(() => {
    const el = document.querySelector('larmic-mitwachsen') as unknown as El;
    return el.rides.some((r) => r.id === 'ride:hoehle:mid');
  });
  await game.evaluate(
    (node, [v, ms]) => {
      const el = node as unknown as El;
      const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
      const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const [dir, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(mx - dx, my - dy).stop === 'hoehle')!;
      el.state = { ...el.state, animals: [], player: { x: mx - dx, y: my - dy, dir: 's' } };
      if (v) el.apply({ type: 'move', dir, fresh: true });
      const ride = el.state.ride;
      if (ride && v > 0) el.state = { ...el.state, ride: { ...ride, speed: v / 10 } }; // Felder je Takt (0,1 s)
      if (el.gl3d)
        Object.assign(el.gl3d.stats, { frames: 0, ms: 0, maxMs: 0, built: 0, buildMs: 0, maxBuildMs: 0, holes: 0 });
      // Abstand der Bilder samt GPU: eigene Bildschleife neben der des Spiels
      const w = window as unknown as Probe;
      w.__gaps = [];
      w.__stop = false;
      w.__until = v ? Infinity : performance.now() + ms;
      let last = performance.now();
      const loop = (t: number) => {
        w.__gaps.push(t - last);
        last = t;
        if (!w.__stop) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    [speed, stillMs] as const,
  );
  return finish(page);
}

/** Warten, bis die Figur ausgestiegen ist (im Stand: die Zeit ist um), dann die Messwerte */
async function finish(page: Page) {
  const game = page.locator('larmic-mitwachsen');
  const t0 = Date.now();
  // warten auf einen Zustand: die Figur ist ausgestiegen (im Stand: die Zeit ist um)
  await page.waitForFunction(
    () => {
      const el = document.querySelector('larmic-mitwachsen') as unknown as El;
      const w = window as unknown as Probe;
      return w.__until === Infinity ? !el.state.ride : performance.now() >= w.__until;
    },
    undefined,
    { timeout: 120_000, polling: 200 },
  );
  const secs = (Date.now() - t0) / 1000;
  return game.evaluate((node, s) => {
    const el = node as unknown as El;
    const w = window as unknown as Probe;
    w.__stop = true;
    const gaps = w.__gaps.slice(2).sort((a, b) => a - b);
    const q = (p: number) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))] ?? 0;
    const st = el.gl3d?.stats ?? { frames: 0, ms: 0, maxMs: 0, built: 0, buildMs: 0, maxBuildMs: 0, holes: 0 };
    return {
      s: +s.toFixed(1),
      fps: +(gaps.length / s).toFixed(1),
      p50: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      max: +(gaps.at(-1) ?? 0).toFixed(1),
      over50: gaps.filter((g) => g > 50).length,
      renderMs: +(st.ms / Math.max(1, st.frames)).toFixed(2),
      maxRenderMs: +st.maxMs.toFixed(1),
      built: st.built,
      buildMsPerChunk: +(st.buildMs / Math.max(1, st.built)).toFixed(1),
      maxBuildMs: +st.maxBuildMs.toFixed(1),
      holes: st.holes,
    };
  }, secs);
}

/** Glitzis Flug (`FLY`): aufwachen, ihn wecken, aufsitzen, fliegen bis zum Absteigen (bzw. im Stand warten), Messwerte */
async function flight(page: Page, still: boolean, stillMs: number) {
  await page.goto(`${BASE}/?entwickler=wolken&drache=1&bett=hoehle`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  // neben ihn treten und gegen ihn laufen: erst weckt es ihn (er liegt mit Sattel), dann sitzt die Figur auf
  const into = (which: 'drache' | 'sattel') =>
    game.evaluate((node, w) => {
      const el = node as unknown as El;
      const d =
        w === 'drache'
          ? el.state.animals.find((a) => a.id === 'wolken:drache')
          : el.rides.find((b) => b.id === 'ride:wolken');
      if (!d) return false;
      const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      for (const [dir, [dx, dy]] of Object.entries(steps)) {
        const [x, y] = [Math.round(d.x) - dx, Math.round(d.y) - dy];
        const c = el.world.cell(x, y) as { solid?: boolean; ground?: string };
        if (c.solid || c.ground === 'water' || el.state.animals.some((a) => a.x === x && a.y === y)) continue;
        el.state = { ...el.state, player: { x, y, dir } };
        (el as unknown as { lift(): void }).lift(); // Nebel wie beim Gehen
        el.apply({ type: 'move', dir, fresh: true });
        return true;
      }
      return false;
    }, which);
  await page.waitForFunction(() => {
    const el = document.querySelector('larmic-mitwachsen') as unknown as El;
    return el.state.animals.some((a) => a.id === 'wolken:drache');
  });
  await into('drache');
  if (!still)
    for (let i = 0; i < 100 && !(await game.evaluate((n) => !!(n as unknown as El).state.ride)); i++) {
      await into('sattel');
      await page.waitForTimeout(300);
    }
  await game.evaluate((node, ms) => {
    const el = node as unknown as El;
    Object.assign(el.gl3d!.stats, { frames: 0, ms: 0, maxMs: 0, built: 0, buildMs: 0, maxBuildMs: 0, holes: 0 });
    const w = window as unknown as Probe;
    w.__gaps = [];
    w.__stop = false;
    w.__until = el.state.ride ? Infinity : performance.now() + ms;
    let last = performance.now();
    const loop = (t: number) => {
      w.__gaps.push(t - last);
      last = t;
      if (!w.__stop) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }, stillMs);
  return finish(page);
}

/**
 * Eine Runde der Eichelgondel (`KRONE`): aufwachen im Waldbett, neben die Station treten und hineinlaufen, fahren bis
 * zum Aussteigen (bzw. im Stand warten); dazu die Länge der Runde (gezählte Wechsel des Felds der Figur)
 */
async function gondel(page: Page, still: boolean, stillMs: number) {
  await page.goto(`${BASE}/?entwickler=wald,fahrt`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  await page.waitForFunction(() => {
    const el = document.querySelector('larmic-mitwachsen') as unknown as El;
    return el.rides.some((r) => r.id === 'ride:krone');
  });
  await game.evaluate(
    (node, [s, ms]) => {
      const el = node as unknown as El;
      const g = el.rides.find((r) => r.id === 'ride:krone')!;
      const [gx, gy] = [Math.round(g.x), Math.round(g.y)];
      const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      for (const [dir, [dx, dy]] of Object.entries(steps)) {
        const [x, y] = [gx - dx, gy - dy];
        const c = el.world.cell(x, y) as { solid?: boolean; ground?: string };
        if (c.solid || c.ground === 'water') continue;
        el.state = { ...el.state, animals: [], player: { x, y, dir } };
        (el as unknown as { lift(): void }).lift(); // Nebel wie beim Gehen
        if (!s) el.apply({ type: 'move', dir, fresh: true });
        break;
      }
      Object.assign(el.gl3d!.stats, { frames: 0, ms: 0, maxMs: 0, built: 0, buildMs: 0, maxBuildMs: 0, holes: 0 });
      const w = window as unknown as Probe;
      w.__gaps = [];
      w.__stop = false;
      w.__cells = 0;
      w.__until = el.state.ride ? Infinity : performance.now() + ms;
      let last = performance.now();
      const seen = new Set<string>(); // die Runde ist geschlossen und kreuzt sich nicht: jedes Feld einmal
      const loop = (t: number) => {
        w.__gaps.push(t - last);
        last = t;
        if (el.state.ride?.id === 'krone') seen.add(`${el.state.player.x},${el.state.player.y}`);
        w.__cells = seen.size;
        if (!w.__stop) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    [still, stillMs] as const,
  );
  const out = await finish(page);
  const cells = await page.evaluate(() => (window as unknown as Probe).__cells ?? 0);
  return { felder: cells, ...out };
}

/**
 * Eine Runde des Grubenbähnchens Funkel (`GRUBE`): aufwachen im Höhlenbett, auf den Bahnsteig neben den Sitz treten und
 * hineinlaufen, fahren bis zum Aussteigen (bzw. im Stand warten)
 */
async function funkel(page: Page, still: boolean, stillMs: number) {
  await page.goto(`${BASE}/?entwickler=grube`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  await page.waitForFunction(() => {
    const el = document.querySelector('larmic-mitwachsen') as unknown as El;
    return el.rides.some((r) => r.id === 'ride:grube:seat');
  });
  await game.evaluate(
    (node, [s, ms]) => {
      const el = node as unknown as El;
      const g = el.rides.find((r) => r.id === 'ride:grube:seat')!;
      const [gx, gy] = [Math.round(g.x), Math.round(g.y)];
      const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      for (const [dir, [dx, dy]] of Object.entries(steps)) {
        const [x, y] = [gx - dx, gy - dy];
        if (el.world.cell(x, y).stop !== 'grube') continue;
        el.state = { ...el.state, animals: [], player: { x, y, dir } };
        (el as unknown as { lift(): void }).lift(); // Nebel wie beim Gehen
        if (!s) el.apply({ type: 'move', dir, fresh: true });
        break;
      }
      Object.assign(el.gl3d?.stats ?? {}, {
        frames: 0,
        ms: 0,
        maxMs: 0,
        built: 0,
        buildMs: 0,
        maxBuildMs: 0,
        holes: 0,
      });
      const w = window as unknown as Probe;
      w.__gaps = [];
      w.__stop = false;
      w.__until = el.state.ride ? Infinity : performance.now() + ms;
      let last = performance.now();
      const loop = (t: number) => {
        w.__gaps.push(t - last);
        last = t;
        if (!w.__stop) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    [still, stillMs] as const,
  );
  return finish(page);
}

/**
 * Eine Runde der Schneeraupe (`RAUPE`): aufwachen am Schneebett, neben ihren Halt treten, warten, bis die Fahr-Engine
 * da ist (goldener Tritt), hineinlaufen, fahren bis zum Aussteigen (bzw. im Stand neben dem Halt warten)
 */
async function raupe(page: Page, still: boolean, stillMs: number) {
  await page.goto(`${BASE}/?entwickler=eis`);
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as El).apply({ type: 'move', dir: 's' })); // aufwachen
  await page.waitForFunction(() => {
    const el = document.querySelector('larmic-mitwachsen') as unknown as El;
    return el.rides.some((r) => r.id === 'ride:raupe');
  });
  const dir = await game.evaluate((node) => {
    const el = node as unknown as El & { lift(): void };
    const b = el.rides.find((r) => r.id === 'ride:raupe')!;
    const [x, y] = [Math.round(b.x), Math.round(b.y)];
    const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
    for (const [d, [dx, dy]] of Object.entries(steps)) {
      const c = el.world.cell(x - dx, y - dy) as { ride?: string; solid?: boolean; deco?: string | null };
      if (c.ride || c.solid || c.deco) continue;
      el.state = { ...el.state, animals: [], player: { x: x - dx, y: y - dy, dir: d } };
      el.lift(); // Nebel wie beim Gehen
      return d;
    }
    return 's';
  });
  await page.waitForFunction(() => {
    const el = document.querySelector('larmic-mitwachsen') as unknown as { rides: { id: string; key?: string }[] };
    return el.rides.some((r) => r.id === 'ride:raupe' && /:.10$/.test(r.key ?? ''));
  });
  await game.evaluate(
    (node, [d, s, ms]) => {
      const el = node as unknown as El;
      if (!s) el.apply({ type: 'move', dir: d, fresh: true });
      Object.assign(el.gl3d?.stats ?? {}, {
        frames: 0,
        ms: 0,
        maxMs: 0,
        built: 0,
        buildMs: 0,
        maxBuildMs: 0,
        holes: 0,
      });
      const w = window as unknown as Probe;
      w.__gaps = [];
      w.__stop = false;
      w.__until = el.state.ride ? Infinity : performance.now() + ms;
      let last = performance.now();
      const loop = (t: number) => {
        w.__gaps.push(t - last);
        last = t;
        if (!w.__stop) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    [dir, still, stillMs] as const,
  );
  return finish(page);
}

const server = spawn(process.execPath, ['e2e/serve.ts'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
try {
  await waitServer();
  const browser = await chromium.launch(TWO_D ? { args: ['--disable-3d-apis'] } : {});
  const rows: Record<string, unknown>[] = [];
  const boarded = BOARD[RIDE];
  if (RIDE && !boarded) throw new Error(`RIDE=${RIDE}: eins von ${Object.keys(BOARD).join(', ')}`);
  for (const v of FLY || KRONE || GRUBE || RAUPE || boarded ? [0, 1, 1] : NATURAL ? [0, OWN, OWN] : SPEEDS) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    // Seed 1 (wie der Browser-Test des Zugs), sonst `SEED`: die erste neue Welt bekommt den Seed aus crypto.getRandomValues
    await ctx.addInitScript((seed) => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(seed) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    }, SEED);
    const page = await ctx.newPage();
    rows.push(
      boarded
        ? {
            fahrt: v ? boarded.name : 'Stand',
            ...(await board(page, boarded, !v, 12_000, { base: BASE, settled: SETTLED, finish })),
            ...(await speedOf(page)),
          }
        : RAUPE
          ? { fahrt: v ? 'Schneeraupe, eine Runde' : 'Stand', ...(await raupe(page, !v, 12_000)) }
          : GRUBE
            ? { fahrt: v ? 'Funkel, eine Runde' : 'Stand', ...(await funkel(page, !v, 12_000)) }
            : KRONE
              ? { fahrt: v ? 'Eichelgondel, eine Runde' : 'Stand', ...(await gondel(page, !v, 12_000)) }
              : FLY
                ? { flug: v ? 'Glitzi Grotte → Wolkentor' : 'Stand', ...(await flight(page, !v, 12_000)) }
                : { tempo: v === OWN ? 'eigenes' : v ? `${v} Felder/s` : 'Stand', ...(await run(page, v, 12_000)) },
    );
    await ctx.close();
  }
  await browser.close();
  console.table(rows);
} finally {
  server.kill();
}
