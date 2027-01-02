// Messung (kein Gate): Pilz-Probe des Pilzwalds (#298 PZ0, Plan docs/games/pilzwelt.md, „Bildrate“). Laufen viele
// Riesenpilze flüssig, bevor PZ4 sie baut? Öffnet die fertige Seite (dist/, vorher `npm run build`) in Chromium (3D mit
// Software-WebGL wie in der Pipeline; mit `TWO_D=1` ohne WebGL in 2D), Seed 1, und misst im Stand je Lauf 12 s den
// Abstand der Bilder und die Zeit im Zeichnen (scripts/measure-still-kit.ts): am Zeltbett der Wüste
// (`?entwickler=sand`, die Messlatte des Konzepts: „3D am Pilzbett mindestens so schnell wie am Zeltbett der Wüste“), am
// Bett der Lichtung ohne Probe (`?entwickler=pilze`), mit dem Hain in geplanter Dichte (`&probe=pilze`) und doppelt so
// dicht mit kleinen Pilzen (`&probe=dicht`; worlds/pilze/mitwachsen-pilze-probe.ts). Seit PZ4 (echte Riesenpilze und
// kleine Pilze der Fläche, ohne Probe) zwei Stellen mehr: `dicht-echt` stellt die Figur ins dichteste Stück Riesenpilze
// (die meisten Stiele im Umkreis 8 ums Feld), `unter` gleich vor den Stiel des Riesenpilzes, der dem Bett am nächsten
// steht, unter seinen Hut. Seit PZ5 (Review) `weltenpilz`: die Figur auf der Rampe des Weltenpilzes, an ihrem Stück
// gleich vor der Kamera, der ganze Hut im Bild. Aufruf: `taskset -c 0,1 node scripts/measure-pilze.ts` (2 CPUs wie
// gates:ci); `RUNS=2` misst jede Probe zweimal; `PROBES=pilze,dicht` wählt, `PROBES=zelt,,dicht-echt,unter` ist die
// Messung aus PZ4, `PROBES=zelt,,weltenpilz` die aus PZ5. Seit PZ12 (Review) `abend`: die Figur an der Stelle von
// `dicht-echt` zur „Ins Bett“-Zeit (alle Hüte glimmen), `nacht`: die Figur schläft im Pilzbett (Leuchten und Sporen);
// `PROBES=zelt,,abend,nacht` ist die Messung aus PZ12. Seit PZ13 `fest`: der Morgen des Festes auf der Lichtung
// (`&pilzfest=1`, die Boten auf ihren Plätzen, Glitzi hängt die Wimpelkette auf), dazu je Probe die Ladezeit bis zum
// ersten ruhigen Bild (`laden`, ms); zum Vergleich `alle`: dieselben Pakete aller Welten am Lichtungsbett ohne Fest
// (`&schnecke=1`); `PROBES=zelt,alle,fest` ist die Messung aus PZ13. Seit PZ15 (Schalter an) `fahrt`: die Figur steigt
// neben Schnirkel ins Blattwägelchen (`&tor=1`), gemessen wird während der Fahrt (`RIDE_MS`, die Fahrt dauert länger);
// `PROBES=,weltenpilz,fahrt` ist die Messung aus PZ15 (Pilzbett, Weltenpilz, Blattwägelchen). Seit #255 X7d (Review)
// `ring`: die Stelle von `weltenpilz` mit dem Schalter des Lichternetzes (`&innen=1`), die Geschichte drinnen erzählt und
// in der Nacht (die Figur schläft auf der Rampe): Der Fadenring des Andenkens leuchtet mit seinen Knoten um den Fuß;
// `PROBES=weltenpilz,ring` vergleicht ihn mit dem Pilzwald ohne Schalter.
// Ergebnis als Tabelle; die Zahlen stehen im Plan. Mit `SHOTS=<ordner>` ein Bild je Probe. Muster: die See-Probe der
// Wasserwelt (scripts/measure-wasser.ts, #235 W0).
import { chromium, type Page } from '@playwright/test';
import { seedOne, serve, still } from './measure-still-kit.ts';

const PORT = 4345;
const BASE = `http://localhost:${PORT}`;
const TWO_D = !!process.env.TWO_D;
const RUNS = Number(process.env.RUNS ?? 1);
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';
/**
 * Was gemessen wird: `zelt` das Zeltbett der Wüste, leer der Pilzwald ohne Probe am Bett, `dicht-echt` und `unter` der
 * Pilzwald ohne Probe an einer Stelle der Fläche (`SPOTS`), sonst die Probe am Bett
 */
const PROBES = (process.env.PROBES ?? 'zelt,,pilze,dicht').split(',');
const STILL_MS = 12_000;
/** Messzeit während der Fahrt im Blattwägelchen (`fahrt`, PZ15): kürzer als jede Fahrt vom Vorplatz auf die Lichtung */
const RIDE_MS = 8_000;

/** Stellen in der Fläche des Pilzwalds (PZ4, `weltenpilz` PZ5): Dort steht die Figur beim Messen statt am Bett */
const SPOTS = ['dicht-echt', 'unter', 'weltenpilz', 'abend', 'nacht', 'ring'];

/** Die Adresse je Probe */
const urlOf = (probe: string) =>
  probe === 'zelt'
    ? `${BASE}/?entwickler=sand`
    : probe === 'fest'
      ? `${BASE}/?entwickler=pilze&pilzfest=1`
      : probe === 'alle'
        ? `${BASE}/?entwickler=pilze&schnecke=1`
        : probe === 'fahrt'
          ? `${BASE}/?entwickler=pilze&tor=1`
          : probe === 'ring'
            ? `${BASE}/?entwickler=pilze&innen=1`
            : `${BASE}/?entwickler=pilze${probe && !SPOTS.includes(probe) ? `&probe=${probe}` : ''}`;

type Game = {
  world: {
    homes: { pilze: { bed: [number, number] } };
    cell(x: number, y: number): { deco?: string | null; solid: boolean; ground: string; h?: number };
    realm(x: number, y: number): string;
  };
  state: { tick: number };
  lift?: () => void;
};

/**
 * Die Figur an die Stelle `spot` stellen (`dicht-echt`: Feld mit den meisten Stielen im Umkreis 8; `unter`: gleich vor
 * dem Stiel, der dem Bett am nächsten steht; `weltenpilz`: auf der Rampe, auf dem Feld, das der Kamera am nächsten ist);
 * liefert die Stelle und, bei `dicht-echt`, die Zahl der Stiele (bei `weltenpilz` die Felder des Huts)
 */
async function standAt(page: Page, spot: string): Promise<readonly number[]> {
  if (spot === 'weltenpilz') return standOnRamp(page);
  if (spot === 'ring') {
    const at = await standOnRamp(page);
    await page.locator('larmic-mitwachsen').evaluate((node) => {
      // die Geschichte drinnen erzählt (Takte aus „einem früheren Laden“), das Andenken gemerkt, Nacht: Die Figur schläft
      const el = node as unknown as {
        state: Record<string, unknown> & { tick: number; packs: Record<string, unknown> };
        lift?: () => void;
      };
      const done = 1e9;
      const innen = { ...(el.state.packs.innen as object), wach: ['lichternetz'], andenken: ['lichternetz'] };
      const knoten = { 'knoten-1': done, 'knoten-2': done, 'knoten-3': done };
      const lichternetz = { geschichte: { knoten, fertig: done, herz: done } };
      const packs = { ...el.state.packs, innen, lichternetz };
      el.state = { ...el.state, packs, sleeping: true, sleptAt: el.state.tick - 60 };
      el.lift?.();
    });
    return at;
  }
  if (spot === 'nacht') return sleepInBed(page);
  if (spot === 'abend') {
    const at = await standAt(page, 'dicht-echt');
    await page.locator('larmic-mitwachsen').evaluate((node) => {
      // 26 Minuten gespielt: die „Ins Bett“-Zeit, alle Hüte glimmen (wie `&abend=1`, nur ohne Umzug ins Bett)
      (node as unknown as { tired: unknown }).tired = { played: 26 * 60_000, seen: Date.now(), told: 99 };
    });
    return at;
  }
  return page.locator('larmic-mitwachsen').evaluate((node, spot) => {
    const el = node as unknown as Game & { state: Record<string, unknown> };
    const w = el.world;
    const [bx, by] = w.homes.pilze.bed;
    const stand = (x: number, y: number) => {
      const c = w.cell(x, y);
      return w.realm(x, y) === 'pilze' && !c.solid && c.ground !== 'water';
    };
    const stems: [number, number][] = [];
    for (let y = by - 90; y <= by + 90; y++)
      for (let x = bx - 90; x <= bx + 90; x++) if (w.cell(x, y).deco === 'riesenpilz') stems.push([x, y]);
    let best: [number, number, number] = [bx, by + 1, 0];
    if (spot === 'unter') {
      const near = (p: [number, number]) => Math.hypot(p[0] - bx, p[1] - by);
      const s = stems.sort((a, b) => near(a) - near(b))[0];
      if (s) best = [s[0], s[1] - 1, 0];
    } else
      for (let y = by - 90; y <= by + 90; y++)
        for (let x = bx - 90; x <= bx + 90; x++) {
          if (!stand(x, y)) continue;
          const n = stems.filter(([sx, sy]) => Math.hypot(sx - x, sy - y) <= 8).length;
          if (n > best[2]) best = [x, y, n];
        }
    const player = { x: best[0], y: best[1], dir: 's' };
    el.state = { ...el.state, followers: [], sleeping: false, wokeAt: el.state.tick, still: 0, player };
    el.lift?.();
    return best;
  }, spot);
}

/**
 * Die Figur auf die Rampe des Weltenpilzes stellen (PZ5): auf das Feld der Rampe, das der Kamera am nächsten ist, so
 * ist der ganze Hut im Bild; liefert die Stelle und die Zahl der Felder des Huts
 */
async function standOnRamp(page: Page) {
  return page.locator('larmic-mitwachsen').evaluate((node) => {
    const el = node as unknown as Game & { state: Record<string, unknown> };
    const w = el.world;
    const [bx, by] = w.homes.pilze.bed;
    const hut: [number, number][] = [];
    for (let y = by - 90; y <= by + 90; y++)
      for (let x = bx - 90; x <= bx + 90; x++) if (w.cell(x, y).deco === 'weltenpilz') hut.push([x, y]);
    const mx = hut.reduce((a, [x]) => a + x, 0) / hut.length;
    const my = hut.reduce((a, [, y]) => a + y, 0) / hut.length;
    const ramp: [number, number][] = [];
    for (let y = Math.round(my) - 8; y <= Math.round(my) + 8; y++)
      for (let x = Math.round(mx) - 8; x <= Math.round(mx) + 8; x++) {
        const c = w.cell(x, y);
        if (c.ground === 'path' && (c.h ?? 0) >= 2 && Math.hypot(x - mx, y - my) < 7) ramp.push([x, y]);
      }
    // die Kamera schaut von Süden (größeres y): das Feld der Rampe, das ihr am nächsten ist, nah an der Mitte quer
    const r = ramp.sort((a, b) => b[1] - a[1] || Math.abs(a[0] - mx) - Math.abs(b[0] - mx))[0] ?? [bx, by + 1];
    const player = { x: r[0], y: r[1], dir: 's' };
    el.state = { ...el.state, followers: [], sleeping: false, wokeAt: el.state.tick, still: 0, player };
    el.lift?.();
    return [r[0], r[1], hut.length];
  });
}

/** Die Figur schläft im Pilzbett (PZ12): Nacht, der Schirmpilz leuchtet, Sporen schweben */
async function sleepInBed(page: Page) {
  return page.locator('larmic-mitwachsen').evaluate((node) => {
    const el = node as unknown as Game & { state: Record<string, unknown> & { tick: number } };
    const [bx, by] = el.world.homes.pilze.bed;
    const player = { x: bx, y: by, dir: 's' };
    el.state = { ...el.state, followers: [], sleeping: true, sleptAt: el.state.tick - 60, player };
    el.lift?.();
    return [bx, by, 0];
  });
}

/**
 * Neben Schnirkel stellen und einsteigen (PZ15, wie der Browser-Test „Schnirkel gleitet vom Vorplatz auf die Lichtung“):
 * wartet, bis die Fahr-Engine da ist; liefert die Fahrt (`state.ride`) oder `null`
 */
async function board(page: Page) {
  const game = page.locator('larmic-mitwachsen');
  type El = Game & {
    state: Record<string, unknown> & { ride?: unknown };
    rides?: { id: string; x: number; y: number; key: string }[];
    apply(c: { type: 'move'; dir: string; fresh?: boolean }): void;
  };
  await page.waitForFunction(
    () => {
      const el = document.querySelector('larmic-mitwachsen') as unknown as El | null;
      return !!el?.rides?.find((r) => r.id === 'ride:schnirkel' && /1$/.test(r.key));
    },
    undefined,
    { timeout: 60_000, polling: 250 },
  );
  await page.waitForTimeout(3000); // was nachlädt, baut die Welt vor der Fahrt ein
  return game.evaluate((node) => {
    const el = node as unknown as El;
    const b = el.rides!.find((r) => r.id === 'ride:schnirkel')!;
    const [x, y] = [Math.round(b.x), Math.round(b.y)];
    const w = el.world;
    for (const [dir, dx, dy] of [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ] as const) {
      const c = w.cell(x - dx, y - dy);
      if (c.solid || (c.deco && !['flower', 'fern', 'mushroom', 'pilzchen'].includes(c.deco))) continue;
      if (w.realm(x - dx, y - dy) !== w.realm(x, y)) continue;
      el.state = { ...el.state, animals: [], followers: [], player: { x: x - dx, y: y - dy, dir } };
      el.lift?.();
      el.apply({ type: 'move', dir, fresh: true });
      return el.state.ride ?? null;
    }
    return null;
  });
}

/** Ein Lauf im Stand am Bett, mit oder ohne Probe */
async function run(page: Page, probe: string) {
  const start = Date.now();
  await page.goto(urlOf(probe));
  await page.waitForSelector(SETTLED, { timeout: 60_000 });
  const laden = Date.now() - start; // Ladezeit bis zum ersten ruhigen Bild (PZ13)
  // Ladezeit des Pakets selbst (PZ15): `welt-pilze` und `welt-pilze-3d` vom Anfragen bis zum letzten Byte, in ms
  const paket = await page.evaluate(() => {
    const got = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) =>
      /\/welt-pilze[.-]/.test(e.name),
    );
    if (!got.length) return null; // ohne den Pilzwald (`zelt`)
    return Math.round(Math.max(...got.map((e) => e.responseEnd)) - Math.min(...got.map((e) => e.startTime)));
  });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  await page
    .locator('larmic-mitwachsen')
    .evaluate((node) =>
      (node as unknown as { apply(c: { type: 'move'; dir: string }): void }).apply({ type: 'move', dir: 's' }),
    ); // aufwachen
  if (SPOTS.includes(probe)) {
    console.log(probe, await standAt(page, probe));
    await page.waitForTimeout(TWO_D ? 2500 : 6000); // die Ansicht kommt an der neuen Stelle an
  }
  if (probe === 'fahrt') {
    console.log(probe, JSON.stringify(await board(page)));
    return { laden, paket, ...(await still(page, RIDE_MS)) };
  }
  return { laden, paket, ...(await still(page, STILL_MS)) };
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
