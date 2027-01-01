// Messung (kein Gate), Teil von scripts/measure-ride.ts (`RIDE=…`, #175 Aufgabe D7): ein Fahrzeug, das auf dem
// Bogen-Modul fährt, einsteigen und bis zum Aussteigen fahren (bzw. im Stand neben dem Sitz warten), dabei den Abstand
// der Bilder messen. Fahrzeuge in `BOARD`: der Glutballon (Lava-Welt), die Glitzerblase (Wolkenwelt), der Schlitten (Eis),
// seit #217 Aufgabe 8 die Dattelbahn (Wüstenwelt, `?entwickler=sand`: vom Halt der Oase einmal herum mit den Halten an
// der Rutsche und auf dem Vorplatz), seit Aufgabe 9 der Sandsegler (`?entwickler=sand&tor=1`: vom Halt in der Oase durch
// den Sandsteinbogen auf die Lichtung), seit #235 W10b das Muschelboot (`?entwickler=wasser&tor=1`: vom Halt am Strand
// neben dem Pfahlhaus durch das Muscheltor auf die Lichtung), seit #298 PZ10 Schnecke Schnirkel
// (`?entwickler=pilze&tor=1`: vom Halt am Vorplatz neben dem Pilzbett durch das Pilztor auf die Lichtung), seit #352 F5
// die Schneckenbahn (`?entwickler=pilze`: vom Halt am Pilzbett einmal herum mit den Halten am Weltenpilz, am Tauteich und
// am Tanzkreis), seit #352 F6 der Schirmchenflug (`?entwickler=pilze`: vom großen Pustepilz auf den Hut des Weltenpilzes,
// der ganze Wald im Bild).
import type { Page } from '@playwright/test';

/** Ein Fahrzeug: Entwickler-Schalter, Kennung des Sitzes, Vorbereitung im Spielstand, Felder, die nicht gehen, Name */
export type Board = {
  dev: string;
  seat: string;
  /** `lava`: das Lavator offen (im Spiel macht das Pünktchen); `eis`: Eistor offen und der Schlitten bereit */
  prep?: 'lava' | 'eis';
  /** Kennungen anderer Körper, deren Feld neben dem Sitz nicht geht (Pünktchens Stein, das Zugtier) */
  avoid: string[];
  /** Deko, auf die die Figur nicht tritt (Ring und Zahlensteine der Blase) */
  decos: string[];
  name: string;
};

export const BOARD: Record<string, Board> = {
  ballon: {
    dev: 'lava,fahrt',
    seat: 'ride:ballon',
    prep: 'lava',
    avoid: ['ballon:stein'],
    decos: [],
    name: 'Glutballon Bucht → Lichtung',
  },
  blase: { dev: 'wolken', seat: 'ride:blase', avoid: [], decos: ['bubblering', 'cloudstone'], name: 'Glitzerblase' },
  schlitten: {
    dev: 'eis',
    seat: 'ride:schlitten',
    prep: 'eis',
    avoid: ['ride:schlitten:rentier'],
    decos: [],
    name: 'Schlitten vom Schneebett',
  },
  dattelbahn: {
    dev: 'sand',
    seat: 'ride:dattelbahn:seat',
    avoid: ['ride:dattelbahn:loco', 'ride:dattelbahn:rear'],
    decos: [],
    name: 'Dattelbahn, eine Runde mit Halten',
  },
  segler: {
    dev: 'sand&tor=1',
    seat: 'ride:segler',
    avoid: [],
    decos: [],
    name: 'Sandsegler Oase → Lichtung',
  },
  muschelboot: {
    dev: 'wasser&tor=1',
    seat: 'ride:muschelboot',
    avoid: [],
    decos: [],
    name: 'Muschelboot Strand → Lichtung',
  },
  schnirkel: {
    dev: 'pilze&tor=1',
    seat: 'ride:schnirkel',
    avoid: [],
    decos: [],
    name: 'Schnirkel Vorplatz → Lichtung',
  },
  schneckenbahn: {
    dev: 'pilze',
    seat: 'ride:schneckenbahn',
    avoid: ['ride:schneckenbahn:wagen'],
    decos: [],
    name: 'Schneckenbahn, eine Runde mit Halten',
  },
  schirmchen: {
    dev: 'pilze',
    seat: 'ride:schirmchen',
    avoid: [],
    decos: [],
    name: 'Schirmchenflug Pustepilz → Weltenpilz',
  },
};

type Spot = { id: string; x: number; y: number };
type Cell = { solid?: boolean; ground?: string; deco?: string | null; gate?: string; stop?: string };
/** Was die Messung von der Komponente braucht (lose, nur zum Lesen und Setzen des Spielstands) */
type Game = {
  state: {
    player: { x: number; y: number; dir: string };
    animals: (Spot & { realm?: string; species?: string })[];
    openGates: string[];
    portals: string[];
    garden: { id: string; species: string }[];
    packs: Record<string, unknown>;
    ride?: unknown;
  };
  world: { cell(x: number, y: number): Cell; homes: Record<string, { wake: [number, number][] } | undefined> };
  rides: Spot[];
  gl3d: { stats: Record<string, number> } | null;
  apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
  lift(): void;
};
/** `__path`: je Bild [Zeit (ms), x, y] des Fahrzeugs, solange die Figur darin fährt (`speedOf`) */
type Probe = { __gaps: number[]; __stop: boolean; __until: number; __path: [number, number, number][] };

/** Spielstand vorbereiten (`Board.prep`) */
async function prepare(page: Page, prep: Board['prep']) {
  await page.locator('larmic-mitwachsen').evaluate((node, p) => {
    const el = node as unknown as Game;
    if (p === 'lava') el.state = { ...el.state, openGates: [...el.state.openGates, 'lava'] };
    if (p !== 'eis') return;
    // wie `iceAtHome` der Browser-Tests: Leiste der Eis-Welt voll, Schlitten bereit, wach neben dem Schneebett
    const kinds = el.state.animals.filter((a) => a.realm === 'eis').map((a) => a.species ?? '');
    const garden = [
      ...el.state.garden,
      ...[...new Set([...kinds, 'pinguin'])].map((s) => ({ id: `eis:${s}`, species: s })),
    ];
    const wake = el.world.homes.eis?.wake ?? [];
    const [x, y] = wake.find(([wx, wy]) => !el.state.animals.some((a) => a.x === wx && a.y === wy)) ?? [0, 0];
    el.state = {
      ...el.state,
      openGates: [...new Set([...el.state.openGates, 'eis'])],
      portals: [...new Set([...el.state.portals, 'eiskessel'])],
      garden,
      packs: { ...el.state.packs, fahrt: { schlitten: { stage: 'bereit' } } },
      player: { x, y, dir: 's' },
    };
    el.lift();
  }, prep);
}

/** Neben den Sitz treten (freier, begehbarer Boden) und, wenn nicht im Stand, hineinlaufen; false: kein Platz */
function into(page: Page, which: Board, still: boolean) {
  return page.locator('larmic-mitwachsen').evaluate(
    (node, [w, s]) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === w.seat);
      if (!b) return false;
      const [bx, by] = [Math.round(b.x), Math.round(b.y)];
      const taken = el.rides.filter((r) => w.avoid.includes(r.id)).map((r) => `${Math.round(r.x)},${Math.round(r.y)}`);
      const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      for (const [dir, [dx, dy]] of Object.entries(steps)) {
        const [x, y] = [bx - dx, by - dy];
        const c = el.world.cell(x, y);
        if (c.solid || c.gate || ['water', 'lava', 'sky'].includes(c.ground ?? '')) continue;
        if (w.decos.includes(c.deco ?? '') || taken.includes(`${x},${y}`)) continue;
        if (el.state.animals.some((a) => a.x === x && a.y === y)) continue;
        el.state = { ...el.state, player: { x, y, dir } };
        el.lift(); // Nebel wie beim Gehen
        if (!s) el.apply({ type: 'move', dir, fresh: true });
        return true;
      }
      return false;
    },
    [which, still] as const,
  );
}

/**
 * Ein Fahrzeug aus `BOARD`: aufwachen, vorbereiten, neben den Sitz treten und hineinlaufen (schläft es noch, weil sein
 * Paket lädt, nochmal), dann die eigene Bildschleife bis zum Aussteigen (im Stand `stillMs` lang); Messwerte aus
 * `finish` (measure-ride.ts)
 */
export async function board<T>(
  page: Page,
  which: Board,
  still: boolean,
  stillMs: number,
  { base, settled, finish }: { base: string; settled: string; finish: (page: Page) => Promise<T> },
): Promise<T> {
  await page.goto(`${base}/?entwickler=${which.dev}`);
  await page.waitForSelector(settled, { timeout: 60_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible()) await ok.click();
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await prepare(page, which.prep);
  await page.waitForFunction(
    (seat) => (document.querySelector('larmic-mitwachsen') as unknown as Game).rides.some((r) => r.id === seat),
    which.seat,
    { timeout: 60_000 },
  );
  if (!(await into(page, which, still))) throw new Error(`Kein Platz neben ${which.seat}`);
  const riding = () => game.evaluate((n) => !!(n as unknown as Game).state.ride);
  for (let i = 0; !still && i < 100 && !(await riding()); i++) {
    await page.waitForTimeout(300);
    await into(page, which, still);
  }
  if (!still && !(await riding())) throw new Error(`Nicht eingestiegen: ${which.seat}`);
  await game.evaluate(
    (node, [ms, seat]) => {
      const el = node as unknown as Game;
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
      w.__path = [];
      w.__stop = false;
      w.__until = el.state.ride ? Infinity : performance.now() + ms;
      let last = performance.now();
      const loop = (t: number) => {
        w.__gaps.push(t - last);
        last = t;
        const b = el.state.ride ? el.rides.find((r) => r.id === seat) : undefined;
        if (b) w.__path.push([t, b.x, b.y]);
        if (!w.__stop) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    [stillMs, which.seat] as const,
  );
  return finish(page);
}

/** So lange (ms) mittelt `speedOf` das Tempo: gut zwei Takte, so zählt kein einzelnes spätes Bild */
const WINDOW = 250;
/** So viele Felder vom Anfang und vom Ende zählen nicht für `langsamst`: sanftes An- und Abfahren (`ease` 8) mit Rand */
const EDGE = 10;

/**
 * Tempo der Fahrt aus `__path` (#298 PZ10 Review: Kriecht Schnirkel in der engsten Ecke?), in Feldern je s:
 * `reise` der Median des über `WINDOW` gemittelten Tempos, `langsamst` das kleinste unterwegs ohne die ersten und
 * letzten `EDGE` Felder, `bei` die Stelle dort und `felder` die Länge (Felder längs des Bogens); leer im Stand
 */
export function speedOf(page: Page): Promise<{ felder?: number; reise?: number; langsamst?: number; bei?: number }> {
  return page.evaluate(
    ([win, edge]) => {
      const path = (window as unknown as Probe).__path ?? [];
      if (path.length < 10) return {};
      const at = [0]; // Felder längs des Wegs je Bild
      for (let i = 1; i < path.length; i++)
        at.push(at[i - 1]! + Math.hypot(path[i]![1] - path[i - 1]![1], path[i]![2] - path[i - 1]![2]));
      const len = at.at(-1)!;
      const v: { s: number; v: number }[] = [];
      for (let i = 0, j = 0; i < path.length; i++) {
        while (path[i]![0] - path[j]![0] > win) j++;
        const dt = path[i]![0] - path[j]![0];
        if (dt >= win / 2) v.push({ s: (at[i]! + at[j]!) / 2, v: ((at[i]! - at[j]!) / dt) * 1000 });
      }
      const sorted = v.map((x) => x.v).sort((a, b) => a - b);
      const mid = v.filter((x) => x.s > edge && x.s < len - edge);
      const slow = mid.reduce((a, x) => (x.v < a.v ? x : a), mid[0] ?? { s: 0, v: 0 });
      return {
        felder: +len.toFixed(1),
        reise: +(sorted[Math.floor(sorted.length / 2)] ?? 0).toFixed(2),
        langsamst: +slow.v.toFixed(2),
        bei: +slow.s.toFixed(1),
      };
    },
    [WINDOW, EDGE] as const,
  );
}
