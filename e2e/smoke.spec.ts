// Smoke-Test des Spiels (Projekte `game` und `3d` in playwright.config.ts): Die Spielseite läuft, ohne Fehler in der
// Konsole (pageerror und console.error). Die Seiten ohne Spiel: e2e/site.spec.ts.
// Alle Tests bis auf einen laufen mit Test-Uhr (`openGame(page, { clock: true })`, e2e/helpers.ts): Takte (`ticks`)
// und Bilder (`render`) spielt der Test selbst ab, so weit es um sie geht. Nur „Spiel läuft live …“ lässt Takt und
// Bildschleife der Seite laufen. Im Projekt `game` zeichnet das Spiel in 2D (ohne WebGL); Tests mit Tag @3d laufen dazu
// im Projekt `3d` mit WebGL: Tests, die das Zeichnen in 3D prüfen, dazu der Live-Test (Bildschleife mit 3D) und die
// Tests rund um Welt-Pakete (fehlt, kommt spät, Welt wechselt), damit ein Fehler nur in der 3D-Ansicht auffällt.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { SCALE } from '../src/scripts/games/worlds/eis/mitwachsen-chime-look';
import { needsBlink } from '../src/scripts/games/mitwachsen-turn';
import { GROTTE, GROTTE_COLORS } from '../src/data/games/worlds/hoehle/mitwachsen-grotte';
import { REGIONS, animalId } from '../src/data/games/mitwachsen';
import { BLOCK, SHOWER, kindOf } from '../src/scripts/games/mitwachsen-weather';
import {
  RAND_MARGIN,
  RAND_REACH,
  gridOf,
  randSpots,
  type RandGrid,
} from '../src/scripts/games/worlds/wald/test-wald-rand';
import { WALD_COLORS } from '../src/data/games/worlds/wald/mitwachsen-wald';
import { LAVA } from '../src/data/games/worlds/lava/mitwachsen-lava';
import { PACK_WAIT_MS } from '../src/scripts/games/mitwachsen-packs';
import { STAGE_PLACES, wakesOf } from '../src/data/games/mitwachsen-stage';
import { POUR_FROM } from '../src/scripts/games/worlds/sand/mitwachsen-sand-ritual';
import {
  FRAME_MS,
  type RidePose,
  arrive,
  diagnoseOnFailure,
  drawEvery,
  expectView,
  gotoGame,
  holdLock,
  openGame,
  openMenu,
  packed,
  play,
  reloadGame,
  render,
  rideFrames,
  settled,
  liveFrames,
  smoothFrames,
  type LiveFrame,
  type SmoothFrame,
  ticks,
  TICK_MS,
  view3d,
  watchErrors,
} from './helpers';

// Bei Fehlschlag: wie weit das Spiel kam, Seed, Pakete, offene Anfragen und Konsole ins Log (#68)
diagnoseOnFailure();

/**
 * Das Welt-Paket der Eis-Welt holen und einbauen, wie im Spiel, sobald das Eistor eine Rolle spielt (die Tests öffnen das
 * Tor von Hand über den Zustand, das Paket käme sonst erst im nächsten Takt)
 */
const withIce = (game: Locator) =>
  game.evaluate((node) => {
    const el = node as unknown as {
      packs: { want(need: unknown, gates: unknown): Promise<void> };
      world: { gates: unknown };
    };
    return el.packs.want({ openGates: ['eis'], garden: [], at: [] }, el.world.gates);
  });

/** Welche Welt die Leiste unten zeigt, ein Bild weiter (sie klappt im Bild um) */
const albumShows = async (page: Page, game: Locator) => {
  await render(page);
  return game.evaluate(
    (el) => (el as unknown as { renderer: { album: { turn: { shown?: string } } } }).renderer.album.turn.shown,
  );
};

// Der einzige Test ohne Test-Uhr: Takt und Bildschleife der Seite laufen wie beim Kind, im Projekt `3d` mit 3D
test(
  'Spiel läuft live: Hinweis für Eltern beim ersten Mal, eine Pfeiltaste weckt die Figur, gehalten läuft sie, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    await gotoGame(page);
    await settled(page);
    await expectView(page);
    const info = page.locator('dialog.mw-info');
    await expect(info).toHaveJSProperty('open', true);
    await page.getByRole('button', { name: /Verstanden/ }).click();
    await expect(info).toHaveJSProperty('open', false);
    const game = page.locator('larmic-mitwachsen');
    await expect(game).toHaveClass(/ready/);
    const sleeping = () => game.evaluate((el) => (el as unknown as { state: { sleeping: boolean } }).state.sleeping);
    expect(await sleeping()).toBe(true);
    await page.keyboard.press('ArrowDown');
    await expect.poll(sleeping).toBe(false);
    // Gehalten läuft sie: Der Takt der Seite zählt, die Bildschleife lässt sie Schritt für Schritt gehen und ihr Körper
    // gleitet hinterher. Gegangen wird in die Richtung mit den meisten freien Feldern vor ihr
    type Live = {
      state: { tick: number; player: { x: number; y: number } };
      world: { cell(x: number, y: number): { solid: boolean } };
      bodies: Map<string, { x: number; y: number }>;
    };
    const where = () =>
      game.evaluate((node) => {
        const el = node as unknown as Live;
        const body = el.bodies.get('player');
        return { tick: el.state.tick, x: el.state.player.x, y: el.state.player.y, body: body && [body.x, body.y] };
      });
    const key = await game.evaluate((node) => {
      const el = node as unknown as Live;
      const { x, y } = el.state.player;
      const free = (dx: number, dy: number) => {
        let n = 0;
        while (n < 6 && !el.world.cell(x + dx * (n + 1), y + dy * (n + 1)).solid) n++;
        return n;
      };
      const ways = [
        ['ArrowDown', free(0, 1)],
        ['ArrowUp', free(0, -1)],
        ['ArrowLeft', free(-1, 0)],
        ['ArrowRight', free(1, 0)],
      ] as const;
      return [...ways].sort((a, b) => b[1] - a[1])[0]![0];
    });
    const from = await where();
    await page.keyboard.down(key);
    await expect
      .poll(async () => {
        const now = await where();
        return Math.abs(now.x - from.x) + Math.abs(now.y - from.y);
      })
      .toBeGreaterThanOrEqual(2);
    await page.keyboard.up(key);
    const to = await where();
    expect(to.tick).toBeGreaterThan(from.tick);
    expect(to.body).not.toEqual(from.body);
    expect(errors).toEqual([]);
  },
);

test('Spiel: Portal-Plattform erwacht beim Herangehen, die Mitte bringt zum Bett, runter und wieder rauf zurück', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const game = await openGame(page, { clock: true });
  await page.keyboard.press('ArrowDown');
  await expect
    .poll(() => game.evaluate((el) => (el as unknown as { state: { sleeping: boolean } }).state.sleeping))
    .toBe(false);
  // Über die Felder der Komponente (wie die Regeln sie sehen): Figur auf den freien Ring vor die Plattform am
  // Tor stellen (dort erwacht sie im nächsten Takt), dann Schritt für Schritt wie mit den Pfeiltasten
  type Game = {
    world: {
      portals: Map<string, { gate: [number, number]; home: [number, number] }>;
      gates: Map<string, { out: [number, number] }>;
    };
    state: { player: { x: number; y: number; dir: string }; portals: string[]; arrived: [number, number] | null };
    apply(cmd: { type: 'move'; dir: string } | { type: 'tick' }): void;
    lift(): void; // Nebel um die Figur lichten
  };
  const r = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [id, p] = [...el.world.portals][0]!;
    const out = el.world.gates.get(id)!.out;
    const dir = (v: readonly number[]) => (v[0]! > 0 ? 'e' : v[0]! < 0 ? 'w' : v[1]! > 0 ? 's' : 'n');
    const [gx, gy] = p.gate;
    el.state = { ...el.state, player: { x: gx - out[0] * 2, y: gy - out[1] * 2, dir: 's' }, portals: [] };
    const walk = (n: number) => {
      for (let i = 0; i < n; i++) el.apply({ type: 'move', dir: dir(out) });
    };
    el.lift(); // wie nach jedem Schritt: Um die Figur lichtet sich der Nebel
    el.apply({ type: 'tick' }); // die Figur ist nah: Die Plattform erwacht
    const woke = el.state.portals.includes(id);
    walk(2); // über den Rand auf die Mitte: Reise zum Bett
    const home = [el.state.player.x, el.state.player.y].join() === p.home.join();
    const arrived = el.state.arrived?.join() === p.home.join();
    // erst runter (zurück in Richtung Tor), dann wieder rauf: zurück zum Tor
    el.apply({ type: 'move', dir: dir(out) });
    el.apply({ type: 'move', dir: dir([-out[0], -out[1]]) });
    return { woke, home, arrived, back: [el.state.player.x, el.state.player.y].join() === p.gate.join() };
  });
  expect(r).toEqual({ woke: true, home: true, arrived: true, back: true });
  expect(errors).toEqual([]);
});

// #187 E2: Ist eine Welt offen und mit ihrem Fahrzeug verbunden (hier der Schlitten nach der ersten Heimfahrt), wird
// ihre Plattform im Kreis um das Bett abgebaut, sobald die Figur nah kommt: Der Pinguin trägt die Steine weg und winkt,
// Blumen wachsen, das Portal reist nicht mehr, gespeichert. In 2D und 3D (Projekte `game` und `3d`)
test(
  'Spiel: Portal-Plattform einer verbundenen Welt wird abgebaut, der Pinguin trägt die Steine weg, gespeichert',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      world: {
        seed: number;
        portals: Map<string, { gate: [number, number]; home: [number, number] }>;
        cell(x: number, y: number): { solid: boolean; ground: string; portal?: unknown; deco?: string };
      };
      state: {
        player: { x: number; y: number; dir: string };
        sleeping: boolean;
        portals: string[];
        razed: string[];
        openGates: string[];
        animals: { x: number; y: number }[];
        packs: Record<string, unknown>;
      };
      rides: { id: string; x: number; y: number }[];
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      save(): void;
      r3d: unknown;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true });
    // Eistor offen, der Schlitten hält nach der ersten Heimfahrt auch auf der Lichtung: Die Eis-Welt ist verbunden
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const packs = { ...el.state.packs, fahrt: { schlitten: { stage: 'fest' } } };
      el.state = { ...el.state, openGates: ['eis'], portals: ['eis'], packs };
      el.save();
    });
    await reloadGame(page);
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 3);
    // die Figur fünf Felder neben die Plattform im Kreis um das Bett stellen (wach, zu Fuß), Nebel lichten
    const placed = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [hx, hy] = el.world.portals.get('eis')!.home;
      for (let r = 5; r >= 4; r--)
        for (const [dx, dy] of [
          [r, 0],
          [-r, 0],
          [0, r],
          [0, -r],
        ]) {
          const [x, y] = [hx + dx!, hy + dy!];
          const c = el.world.cell(x, y);
          if (c.solid || c.ground === 'water' || c.portal || c.deco === 'bed') continue;
          if (el.state.animals.some((a) => a.x === x && a.y === y)) continue;
          el.state = { ...el.state, player: { x, y, dir: 's' } };
          el.lift();
          return { sleeping: el.state.sleeping };
        }
      return null;
    });
    expect(placed).toEqual({ sleeping: false });
    await ticks(page, 1);
    expect(await game.evaluate((node) => (node as unknown as Game).state.razed)).toEqual(['eis:home']);
    // die Szene: Der Pinguin kommt und trägt die Steine weg (ein Körper wie die der Fahrzeuge), danach ist er weg
    await render(page, 4);
    const carrier = () =>
      game.evaluate((node) => (node as unknown as Game).rides.some((r) => r.id === 'abbau:eis:home'));
    expect(await carrier()).toBe(true);
    await render(page, 90); // 4,5 s
    expect(await carrier()).toBe(false);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    // die übrige Plattform am Tor schläft (matt): kein Gold-Rahmen, kein leuchtendes Bild, keine Funken (3D; 2D: Unit-Test
    // `lookOf`), denn sie reist nicht mehr
    if (webgl) {
      const gate = await game.evaluate((node) => {
        type Vis = { visible: boolean };
        type P3 = { id: string; side: string; asleep: Vis; picture: Vis; frame: Vis; sparks: Vis[] };
        const el = node as unknown as { r3d: { platforms: { platforms: P3[] } } };
        const p = el.r3d.platforms.platforms.find((q) => q.id === 'eis' && q.side === 'gate')!;
        return [p.asleep.visible, p.picture.visible, p.frame.visible, p.sparks.some((s) => s.visible)];
      });
      expect(gate).toEqual([true, false, false, false]);
    }
    // auf die Mitte der Plattform am Tor treten: Das Portal reist nicht mehr (sein Gegenstück am Bett ist abgebaut)
    const stay = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [gx, gy] = el.world.portals.get('eis')!.gate;
      el.state = { ...el.state, player: { x: gx, y: gy + 1, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' });
      return [el.state.player.x, el.state.player.y].join() === [gx, gy].join();
    });
    expect(stay).toBe(true);
    // gespeichert: nach dem Neuladen bleibt sie abgebaut
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    await reloadGame(page);
    expect(await game.evaluate((node) => (node as unknown as Game).state.razed)).toEqual(['eis:home']);
    await render(page, 2);
    expect(await carrier()).toBe(false); // nach dem Laden ohne Szene: einfach Wiese
    expect(errors).toEqual([]);
  },
);

// Die Grotte sieht vorerst nur der Entwickler-Schalter: Die Figur wacht im Höhlenbett auf, die Höhlen-Tiere sind da,
// gezeichnet wird die Grotte (in 3D mit ihrem 3D-Teil und dem lila Höhlenhimmel), gespeichert wird nichts; ohne
// Schalter wieder auf der Lichtung
test(
  'Spiel: Welt hoehle wird per Entwickler-Schalter gezeichnet, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true, dev: 'hoehle' });
    const webgl = await expectView(page);
    type Game = {
      world: {
        homes: Record<string, { bed: [number, number] }>;
        realm(x: number, y: number): string;
        cell(x: number, y: number): { perch?: number; garden?: boolean; solid: boolean; roof?: boolean };
      };
      state: {
        player: { x: number; y: number };
        openGates: string[];
        sleeping: boolean;
        animals: {
          id: string;
          species: string;
          realm: string;
          x: number;
          y: number;
          mode: string;
          spawn: [number, number];
        }[];
      };
      r3d: unknown;
      gl3d: { views: { look(gate: string): unknown; air(realm: string): unknown } } | null;
      apply(cmd: { type: 'move'; dir: string }): void;
      saved: { id: string };
      live: string;
    };
    const first = await game.evaluate((el) => (el as unknown as Game).live);
    const at = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const bed = el.world.homes.hoehle!.bed;
      return { realm: el.world.realm(x, y), inBed: x === bed[0] && y === bed[1], open: el.state.openGates };
    });
    expect(at).toEqual({ realm: 'hoehle', inBed: true, open: [] }); // das Höhlentor bleibt zu
    // die acht Höhlen-Tiere wohnen in der Grotte (je vier), drei Fledermäuse hängen unter dem Kristallbogen
    const cave = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const animals = el.state.animals.filter((a) => a.realm === 'hoehle');
      const hanging = animals.filter((a) => a.species === 'fledermaus' && el.world.cell(a.x, a.y).perch !== undefined);
      return { animals: animals.length, species: new Set(animals.map((a) => a.species)).size, hanging: hanging.length };
    });
    expect(cave).toEqual({ animals: 32, species: 8, hanging: 3 });
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    await render(page, 10);
    // gezeichnet: in 3D mit dem 3D-Teil der Grotte und ihrer Luft, in 2D mit lila Höhlenhimmel und Grottenboden (leicht
    // getönt von der Stimmung der Richtung, daher mit Spielraum)
    const palette = [...GROTTE_COLORS.heaven, GROTTE_COLORS.floor, ...GROTTE_COLORS.patches].map((c) =>
      [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)),
    );
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node, palette) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.look('hoehle') && !!el.gl3d.views.air('hoehle');
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          let grotto = 0;
          for (let i = 0; i < data.length; i += 64)
            if (palette.some((c) => c.every((v, j) => Math.abs(v - data[i + j]!) <= 12))) grotto++;
          return grotto > 50;
        }, palette);
      })
      .toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // Wetter der Grotte (#67): Regnet es auf der Lichtung, bleibt die Luft der Grotte still (kein Regen, keine Wolken,
    // in 2D und 3D dasselbe Wetter), und die Tiere ihrer Wiese bleiben an ihren Plätzen statt unter das Dach am Höhlenbett
    type Rain = {
      world: { seed: number };
      state: { tick: number; dayStart: number; day: number };
      air: { frame(world: unknown, state: unknown, quiet: boolean, reduced: boolean): { weather: object } };
      apply(cmd: { type: 'tick' }): void;
    };
    const { seed, day } = await game.evaluate((node) => {
      const { world, state } = node as unknown as Rain;
      return { seed: world.seed, day: state.day };
    });
    let wet = 1;
    while (kindOf(seed, day, wet) !== 'rain') wet++;
    const still = await game.evaluate(
      (node, into) => {
        const el = node as unknown as Game & Rain;
        // je Art ein Höhlen-Tier wohnt auf der Wiese am Höhlenbett, auf einem freien Platz fern vom Dach
        const [bx, by] = el.world.homes.hoehle!.bed;
        const free: [number, number][] = [];
        for (let y = by - 6; y <= by + 6; y++)
          for (let x = bx - 6; x <= bx + 6; x++) {
            const c = el.world.cell(x, y);
            if (c.garden && !c.solid && !c.roof && (x !== el.state.player.x || y !== el.state.player.y))
              free.push([x, y]);
          }
        const first = new Map<string, string>();
        for (const a of el.state.animals) if (a.realm === 'hoehle' && !first.has(a.species)) first.set(a.species, a.id);
        const ids = [...first.values()];
        const animals = el.state.animals.map((a) => {
          const at = free[ids.indexOf(a.id) * 3];
          return at ? { ...a, x: at[0], y: at[1], spawn: at, mode: 'home', home: { kind: 'garden' } } : a;
        });
        el.state = { ...el.state, animals, dayStart: el.state.tick - into };
        for (let i = 0; i < 200; i++) el.apply({ type: 'tick' });
        const home = el.state.animals.filter((a) => a.realm === 'hoehle' && a.mode === 'home');
        const dry = home.filter((a) => Math.abs(a.x - a.spawn[0]) + Math.abs(a.y - a.spawn[1]) <= 4);
        const weather = el.air.frame(el.world, el.state, true, false).weather;
        return { weather, home: home.length, dry: dry.length };
      },
      wet * BLOCK + 100,
    );
    expect(still).toEqual({
      weather: { cloud: 0, rain: 0, rainbow: 0, snow: 0, wind: 0, gust: 0, sparkle: 0 },
      home: 8,
      dry: 8,
    });
    await render(page, 3);
    // nichts gespeichert, auch nicht beim Verlassen der Seite und über das Menü (neue Welt): Ohne Schalter wacht die
    // Figur wieder auf der Lichtung auf
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    await page.locator('.mw-settings [data-act="new"]').evaluate((b) => (b as HTMLElement).click());
    await expect.poll(() => game.evaluate((el) => (el as unknown as Game).live)).not.toBe(first); // die neue Welt ist offen
    const saved = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')));
    expect(saved).toEqual([]);
    expect(errors).toEqual([]);
  },
);

// Das Gleis der Höhlenbahn per Entwickler-Schalter: Die Figur wacht im Bett der Lichtung auf, der Schalter spielt den
// Ausbau 2 vor, das Gleis liegt von Bahnhof Bär bis vor das Tor und wird gezeichnet (2D: Schienen und Schwellen im Bild,
// 3D: aus dem 3D-Teil der Bahn); gespeichert wird nichts. Ohne Schalter in einer neuen Welt (Eistor zu) kommt das Paket
// der Bahn nicht
test(
  'Spiel: Gleis der Höhlenbahn per Entwickler-Schalter, nur dort, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    // eine feste Welt (Seed 1): Der Prellbock liegt nicht in jeder Welt an derselben Stelle vor der Tür (Seed 33 anders),
    // ein neuer Seed je Lauf ließ den Test in etwa einem von hundert Läufen scheitern
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'bahn' });
    expect(await game.evaluate((node) => (node as unknown as { world: { seed: number } }).world.seed)).toBe(1);
    const webgl = await expectView(page);
    type Rail = { to: string; part?: string };
    type Game = {
      world: {
        homes: Record<string, { bed: [number, number] }>;
        gates: Map<string, { mid: [number, number]; out: [number, number] }>;
        cell(x: number, y: number): { rail?: Rail; region: string };
      };
      state: { player: { x: number; y: number; dir: string }; openGates: string[]; packs: Record<string, unknown> };
      packs: { get(id: string): unknown };
      renderer: { views: Map<string, unknown> };
      r3d: unknown;
      gl3d: { views: { rails(c: unknown, x: number, y: number, at: unknown): unknown[] | null } } | null;
      fog: { reveal(x: number, y: number, r: number): void };
      apply(cmd: { type: 'move'; dir: string }): void;
    };
    // vom Prellbock vor der Tür (Spur u −2, Reihe −1) zurück bis an das Ende bei Bahnhof Bär
    const line = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { mid, out } = el.world.gates.get('hoehle')!;
      const steps: Record<string, [number, number]> = { e: [1, 0], s: [0, 1], w: [-1, 0], n: [0, -1] };
      let p: [number, number] = [mid[0] + 2 * out[1] - out[0], mid[1] - 2 * out[0] - out[1]];
      const buffer = el.world.cell(...p).rail ?? null;
      let n = 0;
      for (; n < 300; n++) {
        const r = el.world.cell(...p).rail;
        if (!r || (n > 0 && r.to.length < 2)) break;
        const [dx, dy] = steps[r.to[0]!]!;
        p = [p[0] + dx, p[1] + dy];
      }
      const [bx, by] = el.world.homes.lichtung!.bed;
      return {
        buffer: buffer?.part ?? null,
        cells: n + 1,
        end: el.world.cell(...p).rail?.part ?? null,
        start: p,
        inBed: el.state.player.x === bx && el.state.player.y === by,
        open: el.state.openGates,
        built: el.state.packs.bahn,
        bahn: !!el.packs.get('bahn') && el.renderer.views.has('bahn'),
      };
    });
    expect(line).toMatchObject({
      buffer: 'buffer',
      end: 'end',
      inBed: true,
      open: ['hoehle'], // Ausbau 2 kommt erst nach dem Hau-ruck: das Höhlentor ist offen
      built: { built: 2 },
      bahn: true,
    });
    expect(line.cells).toBeGreaterThan(20);
    // an Bahnhof Bär stellen (der Nebel dort gelichtet) und zeichnen: mit Ausbau 2 Schienen und Schwellen von oben (2D),
    // mit Ausbau 0 nicht; in 3D das Gleis aus dem 3D-Teil der Bahn, nur mit Ausbau
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    await game.evaluate((node, [x, y]) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, player: { x, y, dir: 's' } };
      el.fog.reveal(x, y, 10);
    }, line.start);
    await arrive(page);
    // je Ausbau: in 2D das Bild (jedes vierte Pixel), in 3D die Quader des Gleises am Bahnhof
    const drawn = async (built: number) => {
      await game.evaluate((node, b) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, packs: { ...el.state.packs, bahn: { built: b } } };
      }, built);
      await render(page, 2);
      return game.evaluate((node, start) => {
        const el = node as unknown as Game;
        if (el.r3d) return [el.gl3d?.views.rails(el.world.cell(...start), ...start, el.state)?.length ?? 0];
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        return Array.from({ length: data.length >> 4 }, (_, i) => data[i * 16]! + data[i * 16 + 1]! * 256);
      }, line.start);
    };
    const [before, after] = [await drawn(0), await drawn(2)];
    if (webgl) expect([before[0], after[0]! > 0]).toEqual([0, true]);
    else expect(after.filter((v, i) => v !== before[i]).length).toBeGreaterThan(200); // Gleis im Bild
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    const saved = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')));
    expect(saved).toEqual([]);
    // ohne Schalter, eine neue Welt (vor der Eis-Welt): kein Paket der Bahn, kein Gleis
    const plain = await openGame(page, { clock: true, info: false });
    const child = await plain.evaluate((node, [x, y]) => {
      const el = node as unknown as Game;
      return { bahn: !!el.packs.get('bahn'), rail: !!el.world.cell(x, y).rail };
    }, line.start);
    expect(child).toEqual({ bahn: false, rail: false });
    expect(errors).toEqual([]);
  },
);

// Licht der Grotte per Entwickler-Schalter (2D): Um die wache Figur liegt ein Lichtkreis; läuft sie in den Sockel am
// Höhlenbett, trägt sie die Kristall-Laterne, und der Kreis wächst; im Bett steht die Laterne wieder auf dem Sockel
test('Spiel: Kristall-Laterne in der Grotte per Entwickler-Schalter, Lichtkreis wächst, über Nacht zurück, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const game = await openGame(page, { clock: true, dev: 'hoehle' });
  type Game = {
    world: { homes: Record<string, { bed: [number, number] }> };
    state: { player: { x: number; y: number; dir: string }; sleeping: boolean; wokeAt: number; lamp?: string };
    renderer: { views: Map<string, { fx?: { light: { drawn?: { r: number; alpha: number } | null } } }> };
    rides: { id: string }[];
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 2);
  const look = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        circle: el.renderer.views.get('hoehle')?.fx?.light.drawn ?? null,
        lamp: el.state.lamp ?? null,
        onPost: el.rides.some((r) => r.id === 'lantern'),
        sleeping: el.state.sleeping,
      };
    });
  const { r, alpha, lantern, lanternAlpha, grow } = GROTTE.circle;
  expect(await look()).toEqual({ circle: { r, alpha }, lamp: null, onPost: true, sleeping: false });
  // links neben den Sockel stellen und hineinlaufen
  await game.evaluate((node, [dx, dy]) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.hoehle!.bed;
    el.state = { ...el.state, wokeAt: -1e6, player: { x: bx + dx - 1, y: by + dy, dir: 'e' } };
  }, GROTTE.lantern);
  await arrive(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'e' }));
  await play(page, grow + 200);
  expect(await look()).toEqual({
    circle: { r: lantern, alpha: lanternAlpha },
    lamp: 'hoehle',
    onPost: false,
    sleeping: false,
  });
  // ins Bett: Die Laterne steht wieder auf dem Sockel, im Schlaf kein Lichtkreis
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.hoehle!.bed;
    el.state = { ...el.state, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await render(page, 2);
  expect(await look()).toEqual({ circle: null, lamp: null, onPost: true, sleeping: true });
  expect(errors).toEqual([]);
});

// Kleine Lichtgeister per Entwickler-Schalter mit der Laterne in der Hand (2D, `&laterne=1`): Ohne Licht sieht man sie
// nicht; steht die Figur mit Laterne nah genug, blendet der Geist am Versteck ein; tritt sie auf 2 Felder heran, schwebt
// er zum nächsten Versteck im Lichtkreis
test('Spiel: kleine Lichtgeister per Entwickler-Schalter mit Laterne, im Licht zu sehen, schweben weiter, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const game = await openGame(page, { clock: true, dev: 'hoehle&laterne=1' });
  type Spot = { x: number; y: number };
  type Game = {
    world: { cell(x: number, y: number): { solid?: boolean; ground: string } };
    state: { player: { x: number; y: number; dir: string }; lamp?: string; wokeAt: number };
    renderer: {
      views: Map<
        string,
        { fx?: { ghost?: { places: Spot[]; ghosts: { list: { at: number; from?: number; alpha: number }[] } } } }
      >;
    };
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).state.lamp ?? null)).toBe('hoehle');
  /** Die Figur auf ein freies Feld stellen, dessen Mitte `from` bis `to` Felder vom ersten Versteck liegt */
  const stand = (from: number, to: number) =>
    game.evaluate(
      (node, [a, b]) => {
        const el = node as unknown as Game;
        const h = el.renderer.views.get('hoehle')!.fx!.ghost!.places[0]!;
        for (let r = 0; r <= 5; r++)
          for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) {
              const [x, y] = [Math.floor(h.x) + dx, Math.floor(h.y) + dy];
              const c = el.world.cell(x, y);
              const d = Math.hypot(h.x - x - 0.5, h.y - y - 0.5);
              if (c.solid || c.ground === 'water' || d <= a || d > b) continue;
              el.state = { ...el.state, wokeAt: -1e6, player: { x, y, dir: 's' } };
              return true;
            }
        return false;
      },
      [from, to] as const,
    );
  const first = () =>
    game.evaluate((node) => {
      const g = (node as unknown as Game).renderer.views.get('hoehle')!.fx!.ghost!.ghosts.list[0]!;
      return { at: g.at, moving: g.from !== undefined, alpha: g.alpha };
    });
  expect(await first()).toEqual({ at: 0, moving: false, alpha: 0 }); // fern der Halle: nicht zu sehen
  expect(await stand(GROTTE.ghost.near + 0.5, GROTTE.circle.lantern - 0.5)).toBe(true); // im Licht, nicht zu nah
  await arrive(page);
  await render(page, Math.ceil(GROTTE.ghost.fade / 50) + 1);
  expect(await first()).toEqual({ at: 0, moving: false, alpha: 1 });
  expect(await stand(-1, GROTTE.ghost.near - 0.3)).toBe(true); // ganz nah heran
  await render(page, 1);
  const fled = await first();
  expect(fled.moving).toBe(true);
  expect(fled.at).not.toBe(0);
  await render(page, Math.ceil(GROTTE.ghost.float / 50) + 1);
  expect(await first()).toMatchObject({ at: fled.at, moving: false });
  expect(errors).toEqual([]);
});

// Tupfspinne am Netz per Entwickler-Schalter (2D): Die Figur steht neben einem Netz und läuft hinein: Sie bleibt stehen,
// die Spinne seilt sich ab, winkt und hängt danach wieder still an ihrem Platz
test('Spiel: Tupfspinne per Entwickler-Schalter, Netz klingt, die Spinne grüßt und bleibt an ihrem Platz, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const game = await openGame(page, { clock: true, dev: 'hoehle' });
  type Body = { id: string; key: string; x: number; y: number };
  type Game = {
    world: { cell(x: number, y: number): { solid?: boolean; ground: string; deco: string | null } };
    state: { player: { x: number; y: number; dir: string }; wokeAt: number };
    rides: Body[];
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 2);
  const spiders = () =>
    game.evaluate((node) => (node as unknown as Game).rides.filter((b) => b.id.startsWith('spider:')));
  const all = await spiders();
  expect(all.length).toBeGreaterThanOrEqual(GROTTE.web.least);
  expect(all.every((b) => b.key === `spider-rest-${GROTTE.web.rest}`)).toBe(true);
  // die Figur neben das erste Netz stellen, Blick zu ihm hin
  const dir = await game.evaluate(
    (node, [x, y]) => {
      const el = node as unknown as Game;
      const sides = [
        ['n', 0, 1],
        ['s', 0, -1],
        ['e', -1, 0],
        ['w', 1, 0],
      ] as const;
      for (const [d, dx, dy] of sides) {
        const c = el.world.cell(x + dx, y + dy);
        if (c.solid || c.ground === 'water') continue;
        el.state = { ...el.state, wokeAt: -1e6, player: { x: x + dx, y: y + dy, dir: d } };
        return d;
      }
      return null;
    },
    [all[0]!.x, all[0]!.y] as const,
  );
  expect(dir).not.toBeNull();
  await arrive(page);
  const before = await game.evaluate((node) => ({ ...(node as unknown as Game).state.player }));
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir!);
  await ticks(page, 1);
  const keys = new Set<string>();
  for (let i = 0; i < 50; i++) {
    await render(page, 1);
    keys.add((await spiders())[0]!.key);
  }
  expect([...keys].some((k) => k.includes('wave'))).toBe(true); // sie winkt
  expect([...keys].some((k) => k !== `spider-rest-${GROTTE.web.rest}` && k.startsWith('spider-rest'))).toBe(true); // abgeseilt
  const after = await spiders();
  expect(after.map((b) => [b.x, b.y])).toEqual(all.map((b) => [b.x, b.y])); // keine Spinne läuft weg oder heran
  expect(after[0]!.key).toBe(`spider-rest-${GROTTE.web.rest}`); // wieder still oben
  const player = await game.evaluate((node) => (node as unknown as Game).state.player);
  expect([player.x, player.y]).toEqual([before.x, before.y]); // das Netz hält sie nicht fest, sie läuft nicht hinein
  expect(errors).toEqual([]);
});

// Dunkelmaske der Grotte (Pixelprobe am fertigen Bild, als Bildschirmfoto: in 2D und in 3D mit der Ebene über WebGL;
// @3d, damit der beleuchtete Boden in 3D mitgeprüft wird): mitten in der Grotte, fern von Bett und Schächten, liegt um
// die Figur ein Lichtloch (nie dunkler als die Dämmerung, fast so hell wie mit „Höhle hell“), außerhalb ist es
// deutlich dunkler als mit „Höhle hell“, aber nie unter Helligkeit 0,08; der Nebel daneben ist unter der Maske nie
// heller als der Boden und nie unter 0,08
test(
  'Spiel: Dunkelmaske in der Grotte per Entwickler-Schalter, Lichtloch um die Figur, nie schwarz, Nebel nicht heller, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    // eine feste Welt (Seed 1, der schlimmste Fall beim ersten Spielen), sonst zöge jeder Lauf einen neuen Seed
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    // gespeichert „Höhle hell“ (Elternschalter aus, wie nach einem früheren Spielen), das Menü bleibt zu
    await page.addInitScript(() => localStorage.setItem('larmic.games.cave', '1'));
    const game = await openGame(page, { clock: true, dev: 'hoehle' });
    const webgl = await expectView(page);
    await view3d(page, 'hoehle');
    type Spot = { cx: number; cy: number; r: number };
    type Game = {
      world: {
        homes: Record<string, { bed: [number, number] }>;
        portals: Map<string, { gate: [number, number] }>;
        realm(x: number, y: number): string;
        cell(x: number, y: number): { h: number; solid?: boolean };
      };
      state: { player: { x: number; y: number; dir: string }; wokeAt: number; animals: unknown[] };
      renderer: {
        views: Map<
          string,
          {
            fx?: {
              mask?: { bright?: boolean; brightAt?: boolean; drawn?: { strength: number; spots: Spot[] } | null };
            };
          }
        >;
      };
      seen(x: number, y: number): boolean;
      apply(cmd: { type: 'move'; dir: string }): void;
    };
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    // auf den Weg durch die Mitte, 42 Felder hinter dem Bett (fern von Bett, Schächten und Bahnhof), ohne Tiere
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.hoehle!.bed;
      const [gx, gy] = el.world.portals.get('hoehlensee')!.gate;
      const k = 42 / 106;
      const player = { x: Math.round(bx + (gx - bx) * k), y: Math.round(by + (gy - by) * k), dir: 's' };
      el.state = { ...el.state, wokeAt: -1e6, animals: [], player };
      el.apply({ type: 'move', dir: 's' }); // ein Schritt: der Nebel lichtet sich
    });
    await arrive(page);
    await render(page, 60); // die Luft der Grotte in 3D ist ganz da (blendet je Bild weich ein)
    // ohne Menü: Die Maske liest den Schalter beim ersten Bild aus dem Speicher, die Spielfläche weiß noch nichts
    await expect(game).not.toHaveAttribute('data-cave');
    const saved = await game.evaluate((node) => {
      const mask = (node as unknown as Game).renderer.views.get('hoehle')!.fx!.mask!;
      return { brightAt: mask.brightAt, strength: mask.drawn?.strength };
    });
    expect(saved).toEqual({ brightAt: true, strength: GROTTE.dark.bright });
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    /** Helligkeit (relative Luminanz) des fertigen Bilds an Punkten der Ansicht (Pixel der Ansicht) */
    const lums = async (points: [number, number][]) => {
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, pts]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return pts.map(([x, y]) => {
            const d = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
            return 0.2126 * lin(d[0]! / 255) + 0.7152 * lin(d[1]! / 255) + 0.0722 * lin(d[2]! / 255);
          });
        },
        [shot.toString('base64'), points] as const,
      );
    };
    // Felder im Nebel in der Reihe der Figur (Grottenboden auf ihrer Höhe, nichts Hohes davor): so viele Felder seitlich
    const fogs = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const h = el.world.cell(x, y).h;
      const free = (fx: number) =>
        el.world.realm(fx, y) === 'hoehle' &&
        [0, Math.sign(fx - x)].every((d) => !el.seen(fx + d, y)) &&
        [0, 1, 2].every((d) => el.world.cell(fx, y + d).h <= h && !el.world.cell(fx, y + d).solid);
      return [8, 9, 10, 11, 12].flatMap((k) => [-k, k].filter((d) => free(x + d)));
    });
    /** Stärke, Loch und Helligkeit: Mitte links neben der Figur, ein Ring außerhalb des Lochs, das Feld im Nebel */
    const probe = async (bright: boolean) => {
      // wie das Menü den Elternschalter „Höhle dunkel“ an der Spielfläche setzt
      await game.evaluate((node, pale) => ((node as HTMLElement).dataset.cave = pale ? '1' : '0'), bright);
      // die Stärke gleitet in `fade` ms hinüber: so viele Bilder der Test-Uhr, dann eins mit dieser Stärke
      await render(page, Math.ceil(GROTTE.dark.fade / FRAME_MS) + 1);
      const { strength, spots } = await game.evaluate(
        (node) => (node as unknown as Game).renderer.views.get('hoehle')!.fx!.mask!.drawn!,
      );
      const { cx, cy, r } = spots[0]!;
      // das am weitesten draußen, das noch im Bild liegt (in 3D verläuft der Nebel über 2 bis 3 Felder)
      const fogAt = fogs.filter((k) => (Math.abs(k) * r) / GROTTE.dark.hole < cx - 10).sort((a, b) => b * b - a * a)[0];
      expect(fogAt).toBeDefined();
      const ring = [0, 1, 2, 3, 4, 5].map((i): [number, number] => [
        cx + 1.5 * r * Math.cos(i),
        cy + 1.5 * r * Math.sin(i),
      ]);
      const [near, fog, ...around] = await lums([
        [cx - 0.35 * r, cy],
        [cx + (fogAt! * r) / GROTTE.dark.hole, cy],
        ...ring,
      ]);
      return { strength, r, near: near!, fog: fog!, ring: around };
    };
    const dark = await probe(false);
    const pale = await probe(true);
    expect(dark.strength).toBeCloseTo(GROTTE.dark.mask);
    expect(pale.strength).toBe(GROTTE.dark.bright);
    expect(
      await game.evaluate((node) => (node as unknown as Game).renderer.views.get('hoehle')!.fx!.mask!.bright),
    ).toBe(true);
    expect(dark.r).toBeGreaterThan(40); // 3 Felder
    // im Loch: fast so hell wie mit „Höhle hell“, nie dunkler als die Dämmerung
    expect(dark.near).toBeGreaterThan(0.75 * pale.near);
    expect(dark.near).toBeGreaterThanOrEqual(GROTTE.dark.dusk);
    // außerhalb: deutlich dunkler als „Höhle hell“, aber nirgends schwarz. „Deutlich“ zählt über der Untergrenze 0,08,
    // unter die die Maske nie drückt: Von der Helligkeit darüber bleibt höchstens gut ein Drittel (gemessen in 3D ein
    // Viertel, 0,095 gegen 0,147 mit dem Boden #d6d2e6; in 2D ein Sechstel). Das bloße Verhältnis beider (früher unter
    // 0,6) stieg mit jedem dunkleren Boden, obwohl es dunkler wurde: „Höhle hell“ wird mit dunkler, das Dunkel bleibt an
    // der Untergrenze (mit #e6e2f2 lag es in 3D schon bei 0,597). Dazu unter der Dämmerung (3D 0,095, 2D 0,127 von 0,16)
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const above = (v: number) => v - GROTTE.dark.floor;
    expect(above(mean(dark.ring))).toBeLessThan(0.35 * above(mean(pale.ring)));
    expect(mean(dark.ring)).toBeLessThan(0.85 * GROTTE.dark.dusk);
    expect(Math.min(...dark.ring)).toBeGreaterThanOrEqual(GROTTE.dark.floor);
    expect(mean(dark.ring)).toBeLessThan(dark.near / 2);
    // der Nebel: nie unter 0,08; in 2D nie heller als der Boden unter der Maske. In 3D ist der beleuchtete Boden dunkler
    // als in 2D und der Nebel schon ohne Maske etwas heller als er (siehe „Höhle hell“): dort höchstens ein Viertel heller
    // (ohne Maske über dem Nebel war er fast viermal so hell; nachzusehen am Gerät, Schritt 18)
    expect(dark.fog).toBeGreaterThanOrEqual(GROTTE.dark.floor);
    const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1]!;
    expect(dark.fog).toBeLessThanOrEqual((webgl ? 1.25 : 1) * median(dark.ring));
    expect(errors).toEqual([]);
  },
);

// Tok erscheint per Entwickler-Schalter (`?entwickler=bahn&bau=0`, 2D): Der Schalter spielt den Stand vor, in dem er
// kommt (Eistor offen, Eis-Leiste voll, erste Heimfahrt mit dem Schlitten); beim Aufwachen im Bett der Lichtung hüpft
// er neben der Figur heraus, wird gezeichnet und hat einen Gast-Platz; am Abend (`&abend=1`) liegt er schlafend neben
// dem Bett. Gespeichert wird nichts. Für das Kind ohne Schalter: „Bahn und Höhle für das Kind …“
test('Spiel: Tok erscheint per Entwickler-Schalter, am Abend schlafend, speichert nichts, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: { homes: Record<string, { bed: [number, number] }> };
    state: {
      openGates: string[];
      animals: { id: string; mode: string; x: number; y: number; nap?: true }[];
      packs: Record<string, unknown>;
    };
    bodies: Map<string, unknown>;
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  const tok = (game: Locator) =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const t = el.state.animals.find((a) => a.id === 'hoehle:tok');
      const [bx, by] = el.world.homes.lichtung!.bed;
      return {
        mode: t?.mode ?? null,
        nap: !!t?.nap,
        near: !!t && Math.max(Math.abs(t.x - bx), Math.abs(t.y - by)) <= 12,
        drawn: el.bodies.has('hoehle:tok'),
        open: el.state.openGates,
        fahrt: el.state.packs.fahrt,
      };
    });
  const wake = (game: Locator) => game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' }));
  const game = await openGame(page, { clock: true, dev: 'bahn&bau=0' });
  await wake(game);
  await ticks(page, 5);
  await render(page, 2);
  expect(await tok(game)).toEqual({
    mode: 'herald',
    nap: false,
    near: true,
    drawn: true,
    open: ['eis'],
    fahrt: { schlitten: { stage: 'fest' }, hoehle: { stage: 'faellig' } },
  });
  await play(page, 3000); // er hüpft zur Figur und an seinen Platz, ruft dort
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  // am Abend: schlafend neben dem Bett
  const evening = await openGame(page, { clock: true, dev: 'bahn&bau=0&abend=1', info: false });
  await wake(evening);
  await ticks(page, 5);
  await render(page, 2);
  expect(await tok(evening)).toMatchObject({ mode: 'herald', nap: true, near: true, drawn: true });
  expect(errors).toEqual([]);
});

// Hau-ruck am Höhlentor per Entwickler-Schalter (`?entwickler=bahn&bau=1&bucht=1`, 2D): Die erste Fahrt ist gemacht,
// Tok wartet neben der Torplatte; steht die Figur still auf der Platte, beginnen die Hände auf dem Stein zu leuchten,
// ohne Druck stößt Tok allein, nach drei Stößen ist das Höhlentor offen (Stufe `offen`). Gespeichert wird im Blick
// hinein nichts; für das Kind: „Bahn und Höhle für das Kind …“
test('Spiel: Hau-ruck am Höhlentor per Entwickler-Schalter, Tok stößt allein, das Tor geht auf, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: {
      gates: Map<string, { mid: [number, number]; out: [number, number] }>;
      cell(x: number, y: number): { plate?: string };
    };
    state: {
      tick: number;
      player: { x: number; y: number; dir: string };
      openGates: string[];
      animals: { id: string; x: number; y: number }[];
      packs: Record<string, unknown>;
      heave?: { n: number };
    };
    rides: { id: string }[];
    fog: { reveal(x: number, y: number, r: number): void };
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  const game = await openGame(page, { clock: true, dev: 'bahn&bau=1&bucht=1' });
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 2);
  // Figur auf die Mitte der Torplatte, Tok auf seinen Platz daneben (u +2), wie nach dem Weg in die Bucht
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { mid, out } = el.world.gates.get('hoehle')!;
    const row = (u: number): [number, number] => [mid[0] - out[0] * 2 - out[1] * u, mid[1] - out[1] * 2 + out[0] * u];
    const [px, py] = row(0);
    const [tx, ty] = row(2);
    const animals = el.state.animals.map((a) => (a.id === 'hoehle:tok' ? { ...a, x: tx, y: ty } : a));
    el.state = { ...el.state, animals, player: { x: px, y: py, dir: 'n' } };
    el.fog.reveal(px, py, 10);
  });
  await ticks(page, 4 + 40); // Stehen, Vorspiel (höchstens 3,5 s), dann rollt der Stein
  await render(page, 2);
  const pushing = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return {
      plate: el.world.cell(el.state.player.x, el.state.player.y).plate,
      heave: !!el.state.heave,
      hands: el.rides.some((r) => r.id === 'heave:hands'),
    };
  });
  expect(pushing).toEqual({ plate: 'hoehle', heave: true, hands: true });
  await ticks(page, 3 * 15 + 31); // drei Stöße von Tok, dann 3 s bis zum Ende
  await render(page, 2);
  const open = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return { open: el.state.openGates, heave: !!el.state.heave, fahrt: el.state.packs.fahrt };
  });
  expect(open).toEqual({ open: ['hoehle'], heave: false, fahrt: { hoehle: { stage: 'offen', gefahren: true } } });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// „Gute Nacht, Bahn“ per Entwickler-Schalter (`?entwickler=bahn&bau=1`, 2D): Schläft die Figur im Bett der Lichtung und
// steht der Zug an Bahnhof Bär, pfeift er nach dem Schlaflied leise gute Nacht und macht sein Licht aus (nur das kleine
// Nachtlicht bleibt, Schlüssel des Bilds `…:n`); eine Taste (auch die Leertaste, die so kurz nach dem Einschlafen nicht
// weckt) beendet es sofort. Über die Test-Uhr und den Zustand, nie über Wartezeit. In einer festen Welt (Seed 1, wie das
// Gleis der Höhlenbahn unten): In etwa 1 von 75 Welten hat Bahnhof Bär keinen Platz, dort gibt es keinen Zug (offen in
// `docs/todo.md`, Entscheidung des Vaters); mit einem neuen Seed je Lauf scheiterte der Test dort (#199, Seed 2502938831)
test('Spiel: Gute Nacht, Bahn per Entwickler-Schalter, Licht aus nach dem Pfiff, eine Taste beendet es, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: { homes: Record<string, { bed: [number, number] }> };
    state: { player: { x: number; y: number; dir: string }; sleeping: boolean; wokeAt: number };
    rides: { id: string; key: string }[];
    apply(cmd: { type: 'move'; dir: string } | { type: 'action' }): void;
  };
  const game = await openGame(page, { clock: true, dev: 'bahn&bau=1', seed: 1 });
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 2);
  const night = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const loco = el.rides.find((r) => r.id === 'ride:hoehle:loco');
      return { sleeping: el.state.sleeping, loco: !!loco, out: !!loco?.key.endsWith(':n') };
    });
  const toBed = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.lichtung!.bed;
      el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' });
    });
  await render(page, 2);
  expect(await night()).toEqual({ sleeping: false, loco: true, out: false });
  await toBed();
  await render(page, 2);
  expect(await night()).toEqual({ sleeping: true, loco: true, out: false }); // erst das Schlaflied
  await render(page, 40, 200); // 8 s: Pfiff nach dem Schlaflied, danach Licht aus
  expect(await night()).toEqual({ sleeping: true, loco: true, out: true });
  // noch einmal ins Bett; diesmal beendet die Leertaste die gute Nacht gleich nach dem Schlaflied
  await toBed();
  await render(page, 11, 200); // gut 2 s: der Pfiff hat begonnen, das Licht brennt noch
  expect(await night()).toEqual({ sleeping: true, loco: true, out: false });
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'action' }));
  await render(page, 1);
  expect(await night()).toEqual({ sleeping: true, loco: true, out: true });
  expect(errors).toEqual([]);
});

// Bau 1 per Entwickler-Schalter (`?entwickler=bahn&bau=0`; @3d, weil die Welt dabei neu gebaut wird und 3D ihre Stücke
// austauscht): Läuft die Figur in den wachen Tok, baut er 8 s lang (Pfeile lassen sie nur hüpfen), die Welt wird mit dem
// Gleis neu gebaut, danach stehen Bahnhof Bär und der Zug da, Tok sitzt im hinteren Wagen. Gespeichert wird im Blick
// hinein nichts; für das Kind: „Bahn und Höhle für das Kind …“
test(
  'Spiel: Bau 1 per Entwickler-Schalter: in Tok gelaufen, Bahnhof, Gleis und Zug, speichert nichts, ohne Fehler',
  {
    tag: '@3d',
  },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      world: {
        seed: number;
        cell(x: number, y: number): { solid: boolean; ground: string; rail?: unknown; stop?: string };
      };
      state: {
        tick: number;
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        packs: Record<string, unknown>;
        work?: { from: number; to: number };
        heraldDue: number;
      };
      rides: { id: string; x: number; y: number }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    // eine feste Welt (Seed 1, wie in mitwachsen-build.test.ts): Bahnhof Bär hat Platz, Tok kommt an seinen Platz; sonst
    // zöge jeder Lauf einen neuen Seed (`randomSeed`), und in den wenigen Welten ohne Platz für Bahnhof Bär baut Tok nicht
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'bahn&bau=0' });
    await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    // Tok hüpft zur Figur und an seinen Platz; dort steht er still (nur dort beginnt er zu bauen)
    const tokAt = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const t = el.state.animals.find((a) => a.id === 'hoehle:tok');
        return t && el.state.heraldDue < 0 ? `${t.x},${t.y}` : '';
      });
    let [last, posted] = ['', false];
    for (let i = 0; i < 30 && !posted; i++) {
      await ticks(page, 10);
      const now = await tokAt();
      [posted, last] = [now !== '' && now === last, now];
    }
    expect(posted).toBe(true);
    const started = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const t = el.state.animals.find((a) => a.id === 'hoehle:tok')!;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const [dir, dx, dy] = dirs.find(([, dx, dy]) => {
        const c = el.world.cell(t.x - dx, t.y - dy);
        return !c.solid && c.ground !== 'water' && !el.state.animals.some((a) => a.x === t.x - dx && a.y === t.y - dy);
      })!;
      el.state = { ...el.state, player: { x: t.x - dx, y: t.y - dy, dir: 's' } };
      el.apply({ type: 'move', dir, fresh: true });
      return { work: !!el.state.work, bahn: el.state.packs.bahn, at: [el.state.player.x, el.state.player.y] };
    });
    expect(started).toMatchObject({ work: true, bahn: { built: 1 } });
    await ticks(page, 40);
    // mitten im Bau: Ein Pfeil lässt die Figur nur hüpfen
    const still = await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.apply({ type: 'move', dir: 'n', fresh: true });
      return [el.state.player.x, el.state.player.y];
    });
    expect(still).toEqual(started.at);
    await ticks(page, 45);
    await render(page, 2);
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const loco = el.rides.find((r) => r.id === 'ride:hoehle:loco');
      return {
        work: !!el.state.work,
        tok: el.state.animals.some((a) => a.id === 'hoehle:tok'),
        fahrt: (el.state.packs.fahrt as { hoehle?: unknown }).hoehle,
        bodies: ['ride:hoehle:loco', 'ride:hoehle:mid', 'ride:hoehle:rear', 'bahn:dach', 'bahn:schild'].filter((id) =>
          el.rides.some((r) => r.id === id),
        ),
        rail: !!loco && !!el.world.cell(Math.round(loco.x), Math.round(loco.y)).rail,
      };
    });
    expect(done).toEqual({
      work: false,
      tok: false,
      fahrt: { stage: 'bereit' },
      bodies: ['ride:hoehle:loco', 'ride:hoehle:mid', 'ride:hoehle:rear', 'bahn:dach', 'bahn:schild'],
      rail: true,
    });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Antippen von Tok und Zug per Entwickler-Schalter (`?entwickler=bahn&bau=0`, fester Seed 1; @3d, weil der Finger über
// die Projektion der 3D-Kamera trifft, im Projekt `game` dieselbe Prüfung in 2D): Ein Klick auf Tok an seinem Platz, drei
// Felder von der Figur, beginnt Bau 1 wie Hineinlaufen, die Figur geht keinen Schritt; nach dem Bau steigt ein Klick auf
// den mittleren Wagen ein. Gespeichert wird im Blick hinein nichts
test(
  'Spiel: Antippen per Entwickler-Schalter: Tok beginnt Bau 1, der Zug steigt ein, ohne Schritt, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      world: {
        seed: number;
        cell(x: number, y: number): { solid: boolean; ground: string; stop?: string };
        realm(x: number, y: number): string;
      };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        packs: Record<string, unknown>;
        work?: { from: number; to: number };
        ride?: { id: string };
        heraldDue: number;
      };
      bodies: Map<string, { x: number; y: number; z: number }>;
      rides: { id: string; x: number; y: number; z: number }[];
      project(x: number, y: number, z: number): [number, number];
      apply(cmd: { type: 'move'; dir: string }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'bahn&bau=0' });
    await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    // Tok hüpft zur Figur und an seinen Platz; dort steht er still (nur dort beginnt er zu bauen)
    const tokAt = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const t = el.state.animals.find((a) => a.id === 'hoehle:tok');
        return t && el.state.heraldDue < 0 ? `${t.x},${t.y}` : '';
      });
    let [last, posted] = ['', false];
    for (let i = 0; i < 30 && !posted; i++) {
      await ticks(page, 10);
      const now = await tokAt();
      [posted, last] = [now !== '' && now === last, now];
    }
    expect(posted).toBe(true);
    // die Figur drei Felder von ihm (frei, auf der Lichtung), dann wird gezeichnet: Tok hat seinen Körper
    const from = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const t = el.state.animals.find((a) => a.id === 'hoehle:tok')!;
      const spots: [number, number][] = [];
      for (let dx = -3; dx <= 3; dx++)
        for (let dy = -3; dy <= 3; dy++)
          if (Math.max(Math.abs(dx), Math.abs(dy)) === 3) spots.push([t.x + dx, t.y + dy]);
      const [x, y] = spots.find(([x, y]) => {
        const c = el.world.cell(x, y);
        const free = !el.state.animals.some((a) => a.x === x && a.y === y);
        return free && !c.solid && c.ground !== 'water' && el.world.realm(x, y) === 'lichtung';
      })!;
      el.state = { ...el.state, player: { x, y, dir: 's' } };
      return [x, y];
    });
    await render(page, 4);
    const at = (id: string) =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.bodies.get(id) ?? el.rides.find((r) => r.id === id);
        return b ? el.project(b.x + 0.5, b.y + 0.5, b.z + 0.4) : null;
      }, id);
    const canvas = page.locator('canvas.mw-canvas');
    const tok = await at('hoehle:tok');
    expect(tok).not.toBeNull();
    await canvas.click({ position: { x: tok![0], y: tok![1] } });
    const started = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { work: !!el.state.work, bahn: el.state.packs.bahn, at: [el.state.player.x, el.state.player.y] };
    });
    expect(started).toEqual({ work: true, bahn: { built: 1 }, at: from });
    // nach dem Bau: auf den Bahnsteig neben den mittleren Wagen, ein Klick auf ihn steigt ein
    await ticks(page, 85);
    await render(page, 2);
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
      const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
      const near: [number, number][] = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      const [dx, dy] = near.find(([dx, dy]) => el.world.cell(mx - dx, my - dy).stop === 'hoehle')!;
      el.state = { ...el.state, animals: [], player: { x: mx - dx, y: my - dy, dir: 's' } };
    });
    await render(page, 4);
    const mid = await at('ride:hoehle:mid');
    expect(mid).not.toBeNull();
    await canvas.click({ position: { x: mid![0], y: mid![1] } });
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id)).toBe('hoehle');
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Fahren mit der Höhlenbahn per Entwickler-Schalter (`?entwickler=bahn&bau=1`, fester Seed 1; @3d, weil die Kamera dem
// Zug folgt und 3D die Figur im Wagen zeichnet): Ein neuer Druck zum Zug steigt ein, die Figur sitzt im mittleren Wagen,
// die erste Fahrt endet am Prellbock in der Bucht, die Figur steigt aus, Tok hüpft an seinen Platz neben der Torplatte.
// Gespeichert wird im Blick hinein nichts; für das Kind: „Bahn und Höhle für das Kind …“
test(
  'Spiel: Zug per Entwickler-Schalter: einsteigen, erste Fahrt bis zum Prellbock, Tok steigt aus, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      world: {
        seed: number;
        cell(
          x: number,
          y: number,
        ): { stop?: string; ride?: string; plate?: string; rail?: { spots?: [number, number][] } };
      };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        ride?: { id: string; phase: string };
        packs: Record<string, unknown>;
      };
      rides: { id: string; x: number; y: number; seat?: true; yaw?: number }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'bahn&bau=1' });
    await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await render(page);
    // auf den Bahnsteig neben den mittleren Wagen, ein neuer Druck zu ihm hin
    const boarded = await game.evaluate((node) => {
      const el = node as unknown as Game;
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
      el.apply({ type: 'move', dir, fresh: true });
      return el.state.ride?.id;
    });
    expect(boarded).toBe('hoehle');
    await ticks(page, 30);
    await render(page, 2);
    const riding = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { phase: el.state.ride?.phase, seat: el.rides.find((r) => r.seat)?.id };
    });
    expect(riding).toEqual({ phase: 'go', seat: 'ride:hoehle:mid' });
    // die ganze Fahrt bis zum Prellbock, Bild für Bild je zwei Takte (#175 D2): Der mittlere Wagen liegt in jedem Bild
    // auf der Mittellinie des gebogenen Gleises (`Rail.spots`, daraus zeichnet es Schienen und Schwellen), springt nie
    // (höchstens 1,8 Felder je 0,2 s, das Tempo ist 8 Felder je s) und dreht sich ohne Ruck; dann steigt die Figur aus
    const samples: { x: number; y: number; yaw?: number; off: number }[] = [];
    for (let i = 0; i < 400; i++) {
      const now = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid');
        if (!el.state.ride || !mid) return null;
        let off = Infinity;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            for (const [x, y] of el.world.cell(Math.round(mid.x) + dx, Math.round(mid.y) + dy).rail?.spots ?? [])
              off = Math.min(off, Math.hypot(x - mid.x, y - mid.y));
        return { x: mid.x, y: mid.y, yaw: mid.yaw, off };
      });
      if (!now) break;
      samples.push(now);
      await ticks(page, 2);
      await render(page);
    }
    expect(samples.length).toBeGreaterThan(40);
    expect(Math.max(...samples.map((m) => m.off))).toBeLessThan(0.15);
    const jumps = samples.slice(1).map((m, i) => Math.hypot(m.x - samples[i]!.x, m.y - samples[i]!.y));
    expect(Math.max(...jumps)).toBeLessThan(1.8);
    expect(jumps.filter((d) => d > 0.05).length).toBeGreaterThan(20); // er fährt wirklich
    // ohne Ruck: Unterwegs hat der Wagen in 3D immer einen stufenlosen Kurs (`yaw`), und er dreht sich je Probe (0,2 s,
    // vier Bilder zu 50 ms) höchstens um die Grenze des Guards je Bild mal vier (`MAX_TURN` 0,12 in
    // mitwachsen-bogen-guard.test.ts), nur gezählt, wo er fährt
    const moving = samples.slice(1).flatMap((m, i) => (jumps[i]! > 0.05 ? [[samples[i]!, m] as const] : []));
    if (test.info().project.name === '3d')
      expect(moving.filter(([a, b]) => a.yaw === undefined || b.yaw === undefined)).toEqual([]);
    const turns = moving
      .filter(([a, b]) => a.yaw !== undefined && b.yaw !== undefined)
      .map(([a, b]) => Math.abs(Math.atan2(Math.sin(b.yaw! - a.yaw!), Math.cos(b.yaw! - a.yaw!))));
    if (test.info().project.name === '3d') expect(turns.length).toBeGreaterThan(20);
    expect(Math.max(0, ...turns)).toBeLessThan(4 * 0.12);
    for (let i = 0; i < 20 && (await game.evaluate((node) => !!(node as unknown as Game).state.ride)); i++)
      await ticks(page, 10);
    await render(page, 2);
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const tok = el.state.animals.find((a) => a.id === 'hoehle:tok');
      return {
        ride: !!el.state.ride,
        onTrack: !!el.world.cell(x, y).ride,
        onPlate: !!el.world.cell(x, y).plate,
        tok: !!tok,
        seat: el.rides.some((r) => r.seat),
      };
    });
    expect(done).toEqual({ ride: false, onTrack: false, onPlate: false, tok: true, seat: false });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

/**
 * Die Einfahrt im Bild (#210 J1) aus den Bildern einer Fahrt (`smoothFrames`, 60 je s): Halte vor einem Tier, die längste
 * Folge stehender Bilder mitten in der Fahrt, der größte Ruck (Änderung des Wegs je Bild von Bild zu Bild, Felder) und
 * wie viele Bilder es am Ende langsamer als halb so schnell wie gewöhnlich fährt
 */
function arrivalOf(all: readonly SmoothFrame[]) {
  const frames = all.filter((f) => f.phase !== null); // nur, solange die Figur fährt (danach steht der Zug am Halt)
  const d = frames.slice(1).map((f, i) => Math.hypot(f.x - frames[i]!.x, f.y - frames[i]!.y));
  const from = d.findIndex((x) => x > 1e-6);
  const end = d.length - [...d].reverse().findIndex((x) => x > 1e-6);
  let [still, run, jerk] = [0, 0, 0];
  for (let i = from; i < end; i++) {
    run = d[i]! < 1e-6 ? run + 1 : 0;
    still = Math.max(still, run);
    if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
  }
  const moving = d.slice(from, end);
  const usual = [...moving].sort((a, b) => a - b)[Math.floor(moving.length / 2)] ?? 0;
  let slow = 0;
  for (let i = end - 1; i >= from && d[i]! < usual / 2; i--) slow++;
  const stops = frames.filter((f, i) => f.phase === 'stop' && frames[i - 1]?.phase !== 'stop').length;
  return { stops, still, jerk, slow, frames: end - from, swap: frames.some((f) => f.swap) };
}

// Einfahrt im Bild (#210 J1, Beobachtung des Vaters vom 19.12.2026: Der Zug fuhr Stück für Stück in Bahnhof Fledermaus,
// obwohl der Guard die Einfahrt im Modell prüfte). `?entwickler=bahn` (Ausbau 2), fester Seed 1, @3d. Je ein Tier auf
// dem Gleis am Bahnsteig des Ziels; die Fahrt bis kurz davor im Zeitraffer, dann wie auf einem Tablet mit 60 Bildern je s
// (Takte alle 100 ms, jeder dritte ein Bild zu spät), die Lage des mittleren Wagens, wie die Seite ihn zeichnet: Das Tier
// hüpft beiseite, ohne dass der Zug hält; kein Stillstand und kein Ruck mitten in der Einfahrt, kurz ausgerollt. Hin in
// Bahnhof Fledermaus, zurück in Bahnhof Bär. Gespeichert wird nichts
test(
  'Spiel: Zug rollt im Bild gleichmäßig in Bahnhof Fledermaus und Bahnhof Bär ein, ein Tier am Gleis hüpft vorher beiseite, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { stop?: string; ride?: string; region?: string };
    type Animal = { id: string; x: number; y: number; mode: string; rest: number; realm: string };
    type Game = {
      world: { homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: Animal[];
        ride?: { id: string; phase: string; pos: number };
      };
      rides: { id: string; x: number; y: number }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    const game = await openGame(page, { clock: true, dev: 'bahn', seed: 1 });
    await expectView(page);
    // Lage rechnet jedes Bild, gezeichnet selten: in 3D jedes 1000., in 2D jedes 10. (rund 100 Bilder je Fahrt im Canvas)
    await drawEvery(page, test.info().project.name === '3d' ? 1000 : 10);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // Bahnhof Fledermaus: ein Feld des Bahnsteigs in der Grotte, beim Höhlenbett
    const bat = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.hoehle!.bed;
      const hit = (x: number, y: number) =>
        el.world.cell(x, y).stop === 'hoehle' && el.world.cell(x, y).region === 'hoehle';
      let best: [number, number] | null = null;
      for (let y = by - 45; y <= by + 45; y++)
        for (let x = bx - 45; x <= bx + 45; x++)
          if (hit(x, y) && (!best || Math.hypot(x - bx, y - by) < Math.hypot(best[0] - bx, best[1] - by)))
            best = [x, y];
      return best;
    });
    expect(bat).not.toBeNull();
    const bear = await game.evaluate((node) => {
      const mid = (node as unknown as Game).rides.find((r) => r.id === 'ride:hoehle:mid')!;
      return [Math.round(mid.x), Math.round(mid.y)] as [number, number];
    });
    for (const [name, goal] of [
      ['Bahnhof Fledermaus', bat!],
      ['Bahnhof Bär', bear],
    ] as const) {
      // einsteigen: auf den Bahnsteig neben den mittleren Wagen, ein neuer Druck zu ihm hin; ein Tier auf das Gleis am Ziel
      const boarded = await game.evaluate(
        (node, [[gx, gy], n]) => {
          const el = node as unknown as Game;
          const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
          const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
          const dirs: [string, number, number][] = [
            ['e', 1, 0],
            ['w', -1, 0],
            ['s', 0, 1],
            ['n', 0, -1],
          ];
          const [dir, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(mx - dx, my - dy).stop === 'hoehle')!;
          // das Gleis neben dem Bahnsteig am Ziel (unter den Wagen, wenn er dort hält), sonst das Feld selbst
          let spot: [number, number] | undefined;
          for (let r = 0; r <= 3 && !spot; r++)
            for (let y = gy - r; y <= gy + r && !spot; y++)
              for (let x = gx - r; x <= gx + r && !spot; x++) {
                const c = el.world.cell(x, y);
                if (c.ride === 'hoehle' && !c.stop) spot = [x, y];
              }
          const like = el.state.animals[0];
          const animal = {
            ...(like ?? {}),
            id: `test:gleis${n}`,
            species: 'hase',
            x: spot![0],
            y: spot![1],
            dir: 's',
            mode: 'wander',
            home: { kind: 'region', region: el.world.cell(spot![0], spot![1]).region },
            realm: el.world.cell(spot![0], spot![1]).region,
            spawn: spot!,
            rest: 1e9, // läuft nicht von selbst weg
          } as unknown as Animal;
          el.state = {
            ...el.state,
            animals: [...el.state.animals.filter((a) => !a.id.startsWith('test:')), animal],
            player: { x: mx - dx, y: my - dy, dir: 's' },
          };
          el.apply({ type: 'move', dir, fresh: true });
          return { ride: el.state.ride?.id, spot: spot! };
        },
        [goal, name.length] as const,
      );
      expect(boarded.ride, name).toBe('hoehle');
      // im Zeitraffer bis gut 30 Felder vor das Ziel, dann Bild für Bild wie auf einem Tablet
      await rideFrames(page, 'ride:hoehle:mid', { max: 600, frames: false, near: goal, reach: 32 });
      const frames = await smoothFrames(page, 'ride:hoehle:mid', 60 * 40);
      const m = arrivalOf(frames);
      const left = await game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const a = el.state.animals.find((t) => t.id === id);
        return { ride: !!el.state.ride, onTrack: !!a && el.world.cell(a.x, a.y).ride === 'hoehle' };
      }, `test:gleis${name.length}`);
      // angekommen und ausgestiegen; das Tier ist beiseite gehüpft, der Zug hielt nie davor
      expect(left, name).toEqual({ ride: false, onTrack: false });
      expect(m.frames, name).toBeGreaterThan(60); // er fährt wirklich, Bild für Bild
      expect(m.stops, name).toBe(0);
      expect(m.swap, name).toBe(false); // keine Welt neu gebaut, solange sie fährt (`Packs.hold`)
      // kein Stillstand mitten in der Einfahrt (die glatte Uhr wartet höchstens ein Bild auf einen späten Takt)
      expect(m.still, name).toBeLessThanOrEqual(2);
      // kein Ruck: Der Weg je Bild ändert sich von Bild zu Bild höchstens um die Grenze des Guards (`MAX_JERK` 0,022 in
      // mitwachsen-bogen-guard.test.ts); vorher hielt er aus vollem Tempo (0,13 je Bild auf 0)
      expect(m.jerk, name).toBeLessThan(0.022);
      // kurz ausgerollt: höchstens 19 Bilder langsamer als halb so schnell wie gewöhnlich (gemessen 13 und 17 Bilder,
      // + 10 %; vorher, als er wie `smoothstep` über den Weg bremste, 45 und 54 Bilder: Er kroch fast 1 s heran)
      expect(m.slow, name).toBeLessThanOrEqual(19);
      await render(page, 2);
    }
    await drawEvery(page, 1);
    await render(page);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

/**
 * Die Fahrt im echten Bild (#210 J1, `liveFrames`, ohne Test-Uhr): längstes Bild (ms), längster Stillstand mitten in
 * der Fahrt (ms, ohne Halt vor einem Tier), wie lange es am Ende langsamer als halb so schnell wie gewöhnlich fährt
 * (ms), Halte vor einem Tier und ob die Welt mitten in der Fahrt neu gebaut wurde
 */
function liveArrivalOf(all: readonly LiveFrame[]) {
  const frames = all.filter((f) => f.phase !== null && f.phase !== 'seated'); // von der Abfahrt bis zum Aussteigen
  const d = frames.slice(1).map((f, i) => {
    const [a, dt] = [frames[i]!, f.t - frames[i]!.t];
    return { dt, step: Math.hypot(f.x - a.x, f.y - a.y), phase: f.phase };
  });
  const from = d.findIndex((x) => x.step > 1e-6);
  const end = d.length - [...d].reverse().findIndex((x) => x.step > 1e-6);
  const moving = d.slice(from, end);
  let [gap, still, run] = [0, 0, 0];
  for (const x of moving) {
    gap = Math.max(gap, x.dt);
    run = x.step < 1e-6 && x.phase === 'go' ? run + x.dt : 0;
    still = Math.max(still, run);
  }
  const speed = (x: (typeof d)[number]) => x.step / Math.max(1, x.dt);
  const usual = moving.map(speed).sort((a, b) => a - b)[Math.floor(moving.length / 2)] ?? 0;
  let slow = 0;
  for (let i = end - 1; i >= from && speed(d[i]!) < usual / 2; i--) slow += d[i]!.dt;
  const stops = frames.filter((f, i) => f.phase === 'stop' && frames[i - 1]?.phase !== 'stop').length;
  return { gap, still, slow, stops, swap: frames.some((f) => f.swap), frames: moving.length };
}

// Fahrt im echten Bild (#210 J1, Beobachtung des Vaters vom 19.12.2026): ohne Test-Uhr, Takt und Bild der Seite wie
// beim Kind, auch Laden und Einbauen der Welt-Pakete (die Test-Uhr wartet darauf und sähe das nie). `?entwickler=bahn`
// (Ausbau 2), fester Seed (36, siehe unten), nur 2D (Software-WebGL der Pipeline braucht je Bild bis 150 ms): hin in
// Bahnhof Fledermaus, zurück in Bahnhof Bär. In Seed 2 kam mitten in der Fahrt hin das Paket der Eis-Welt an; es wurde
// gleich eingebaut, das Bild stand 650 ms still (vierfach gedrosselt 2,9 s). Jetzt wartet es bis nach dem Aussteigen
// (`Packs.hold`). Dazu kroch der Zug am Ende 0,9 bis 1,5 s langsamer als halb so schnell; jetzt bremst er gleichmäßig
// (`RideRoute.even`). Seit dem Pilzwald (#298 PZ15) Seed 36: In Seed 2 rückt mit ihm die Grotte weiter hinaus, das
// Gleis wuchs von 181 auf 260 Felder, zwei Fahrten passten nicht mehr in die Frist des Tests; Seed 36 hat mit 180
// Feldern das Gleis, das Seed 2 vorher hatte, und der Pilzwald ändert dort nichts
test('Spiel: Zug im echten Bild ohne Test-Uhr, ohne langes Bild und ohne Kriechen am Ende, hin und zurück', async ({
  page,
}) => {
  test.slow(); // zwei Fahrten in echter Zeit, je gut 30 s
  const errors = watchErrors(page);
  type Game = {
    world: { cell(x: number, y: number): { stop?: string } };
    state: { player: { x: number; y: number; dir: string }; ride?: { id: string } };
    rides: { id: string; x: number; y: number }[];
    apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
  };
  const game = await openGame(page, { dev: 'bahn', seed: 36 });
  await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  for (const name of ['Bahnhof Fledermaus', 'Bahnhof Bär']) {
    // auf den Bahnsteig neben den mittleren Wagen, ein neuer Druck zu ihm hin (schläft er noch, steigt sie ein, sobald
    // seine Pakete da sind)
    await expect
      .poll(() =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.state.ride) return el.state.ride.id;
          const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid');
          if (!mid) return 'kein Zug';
          const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
          const dirs: [string, number, number][] = [
            ['e', 1, 0],
            ['w', -1, 0],
            ['s', 0, 1],
            ['n', 0, -1],
          ];
          const at = dirs.find(([, dx, dy]) => el.world.cell(mx - dx, my - dy).stop === 'hoehle');
          if (!at) return 'kein Bahnsteig';
          const [dir, dx, dy] = at;
          el.state = { ...el.state, player: { x: mx - dx, y: my - dy, dir: 's' } };
          el.apply({ type: 'move', dir, fresh: true });
          return el.state.ride?.id ?? 'nicht eingestiegen';
        }),
      )
      .toBe('hoehle');
    const m = liveArrivalOf(await liveFrames(page, 'ride:hoehle:mid', 80_000));
    expect(m.frames, name).toBeGreaterThan(300); // er fuhr wirklich, Bild für Bild
    // keine Welt neu gebaut, solange sie fährt (vorher in Seed 2 hin: das Paket der Eis-Welt, 650 ms ein Bild)
    expect(m.swap, name).toBe(false);
    // kein langes Bild und kein Stillstand mitten in der Fahrt (gemessen 2D höchstens 28 ms, vorher 650 ms)
    expect(m.gap, name).toBeLessThan(400);
    expect(m.still, name).toBeLessThan(400);
    expect(m.stops, name).toBe(0);
    // kurz ausgerollt: gemessen 0,18 bis 0,46 s langsamer als halb so schnell, vorher 0,88 bis 1,48 s
    expect(m.slow, name).toBeLessThan(700);
  }
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Schlitten und Zug in einem Spiel per Entwickler-Schalter (`?entwickler=bahn&bau=1&eis=1`, fester Seed 1, 2D): wie der
// echte Spielstand mit offener Eis-Welt und gefahrenem Schlitten. Fehler vom 24.11.2026: Beim Einsteigen in den Zug kam
// das Bild des Schlittens (er sprang auf seine Strecke, die Figur saß in ihm). Jetzt sitzt die Figur nur im mittleren
// Wagen, der Schlitten steht still an seinem Halt auf der Lichtung, ohne Sitz und ohne Figur
test('Spiel: Zug mit offener Eis-Welt per Entwickler-Schalter: die Figur sitzt im Zug, der Schlitten bleibt stehen, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Body = { id: string; key: string; x: number; y: number; seat?: true; yaw?: number };
  type Game = {
    world: { seed: number; cell(x: number, y: number): { stop?: string } };
    state: {
      player: { x: number; y: number; dir: string };
      animals: unknown[];
      ride?: { id: string; phase: string };
      openGates: string[];
    };
    rides: Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true, dev: 'bahn&bau=1&eis=1' });
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  // der Schlitten steht da, sobald das Paket der Eis-Welt angekommen ist
  const sled = () =>
    game.evaluate((node) => {
      const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:schlitten');
      // Schlüssel `ride:schlitten:<Rahmen><Wimpel><Laterne><Figur><offen>` (mitwachsen-sled-look.ts): die Figur darin?
      return b ? { x: b.x, y: b.y, seat: !!b.seat, rider: b.key.at(-2) === '1' } : null;
    });
  await expect
    .poll(async () => {
      await render(page);
      return !!(await sled());
    })
    .toBe(true);
  expect(await game.evaluate((node) => (node as unknown as Game).state.openGates)).toContain('eis');
  const before = (await sled())!;
  expect(before).toMatchObject({ seat: false, rider: false });
  // auf den Bahnsteig neben den mittleren Wagen, ein neuer Druck zu ihm hin
  const boarded = await game.evaluate((node) => {
    const el = node as unknown as Game;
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
    el.apply({ type: 'move', dir, fresh: true });
    return el.state.ride?.id;
  });
  expect(boarded).toBe('hoehle');
  const seats = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      return { phase: el.state.ride?.phase, seats: el.rides.filter((r) => r.seat).map((r) => r.id) };
    });
  await render(page, 2); // eingestiegen
  expect(await seats()).toEqual({ phase: 'seated', seats: ['ride:hoehle:mid'] });
  expect(await sled()).toEqual(before);
  await ticks(page, 30); // unterwegs
  await render(page, 2);
  expect(await seats()).toEqual({ phase: 'go', seats: ['ride:hoehle:mid'] });
  expect(await sled()).toEqual(before); // derselbe Platz, ohne Sitz und ohne Figur, nicht unterwegs
  // glatte Fahrt (#75): unterwegs trägt jeder Wagen einen stufenlosen Kurs (3D); der Schlitten am Halt seit #175 D4
  // auch, den seiner Abfahrt auf dem Bogen (so dreht er beim Losfahren nicht)
  const turns = await game.evaluate((node) =>
    (node as unknown as Game).rides
      .filter((r) => /^ride:(hoehle:(loco|mid|rear)|schlitten)$/.test(r.id))
      .map((r) => [r.id, typeof r.yaw]),
  );
  expect(Object.fromEntries(turns)).toEqual({
    'ride:hoehle:loco': 'number',
    'ride:hoehle:mid': 'number',
    'ride:hoehle:rear': 'number',
    'ride:schlitten': 'number',
  });
  expect(errors).toEqual([]);
});

// Bau 2 per Entwickler-Schalter (`?entwickler=bahn&bau=1&tor=1`, fester Seed 1; @3d, weil die Welt am Prellbock neu
// gebaut wird und 3D ihre Stücke tauscht): Das Hau-ruck ist gemacht, Tok wartet in der Bucht. Ein neuer Druck zum Zug an
// Bahnhof Bär steigt ein; beim Abfahren steht Ausbau 2 im Spielstand, am Prellbock klopft Tok, der Prellbock versinkt,
// der Zug fährt bis Bahnhof Fledermaus in der Grotte; dort zieht der Maulwurf ins Gehege, Tok wohnt auf seinem Platz daneben (kein Lokschuppen).
// Gespeichert wird im Blick hinein nichts; für das Kind: „Bahn und Höhle für das Kind …“
test(
  'Spiel: Bau 2 per Entwickler-Schalter: Prellbock versinkt, Fahrt bis Bahnhof Fledermaus, Maulwurf zieht ein, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      world: { seed: number; cell(x: number, y: number): { stop?: string }; realm(x: number, y: number): string };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; solo?: true }[];
        garden: { id: string }[];
        ride?: { id: string };
        packs: { bahn?: { built?: number } };
      };
      rides: { id: string; x: number; y: number }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'bahn&bau=1&tor=1' });
    await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await render(page);
    const boarded = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
      const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const [dir, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(mx - dx, my - dy).stop === 'hoehle')!;
      el.state = { ...el.state, player: { x: mx - dx, y: my - dy, dir: 's' } };
      el.apply({ type: 'move', dir, fresh: true });
      return el.state.ride?.id;
    });
    expect(boarded).toBe('hoehle');
    await ticks(page, 30);
    expect(await game.evaluate((node) => (node as unknown as Game).state.packs.bahn?.built)).toBe(2);
    // ohne feste Dauer (#175 D2: Tempo längs des gebogenen Gleises, langsamer in Kurven), dazu 3 s am Prellbock, dann
    // steigt die Figur nach 1 s aus
    for (let i = 0; i < 80; i++) {
      if (!(await game.evaluate((node) => !!(node as unknown as Game).state.ride))) break;
      await ticks(page, 10);
      await render(page);
    }
    await render(page, 2);
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        ride: !!el.state.ride,
        realm: el.world.realm(x, y),
        mole: el.state.garden.some((a) => a.id === 'hoehle:maulwurf'),
        tok: el.state.animals.find((a) => a.id === 'hoehle:tok')?.solo ?? false,
        shed: el.rides.some((r) => r.id === 'bahn:schuppen'),
        station: el.rides.some((r) => r.id === 'bahn:felsdach'),
      };
    });
    expect(done).toEqual({ ride: false, realm: 'hoehle', mole: true, tok: true, shed: false, station: true });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Glitzi fährt im Zug mit (#74), per Entwickler-Schalter (`?entwickler=bahn,wolken&tor=1`: ganze Linie, Glitzi
// Begleiter, fester Seed 1; @3d: sein Modell sitzt im Modell des Wagens, das 3D eigens baut). Morgens liegt er am Bett mit Sattel
// auf dem Kissen (#73); steht die Figur am Bahnsteig, folgt er ihr, und sie steigt an Bahnhof Bär ein: Unterwegs sitzt er mit im mittleren Wagen (eigene Variante `…+glitzi:zug`, kein Flieger daneben),
// in Bahnhof Fledermaus steigt er mit aus und steht neben ihr in der Höhlenwelt; auf dem Rückweg ebenso bis auf die
// Lichtung. Gespeichert wird nichts
test(
  'Spiel: Glitzi fährt im Zug mit bis Bahnhof Fledermaus und zurück, steigt jeweils mit aus, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Animal = { id: string; x: number; y: number; nap?: boolean; aboard?: boolean; aloft?: boolean };
    type Game = {
      world: { seed: number; cell(x: number, y: number): { stop?: string }; realm(x: number, y: number): string };
      state: { player: { x: number; y: number; dir: string }; animals: Animal[]; ride?: { id: string } };
      rides: { id: string; key: string; x: number; y: number; pillion?: boolean }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'bahn,wolken&tor=1' });
    await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 3);
    await render(page);
    // neben den mittleren Wagen auf den Bahnsteig (`step`: und hinein); Glitzi muss dann als Wesen bei ihr sein
    const board = (step: boolean) =>
      game.evaluate((node, step) => {
        const el = node as unknown as Game;
        const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
        const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        const [dir, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(mx - dx, my - dy).stop === 'hoehle')!;
        const glitzi = el.state.animals.some((a) => a.id === 'wolken:drache');
        el.state = { ...el.state, player: { x: mx - dx, y: my - dy, dir: 's' } };
        if (step) el.apply({ type: 'move', dir, fresh: true });
        return { ride: el.state.ride?.id, glitzi };
      }, step);
    // unterwegs: Er sitzt mit im mittleren Wagen, kein Flieger daneben
    const aboard = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const d = el.state.animals.find((a) => a.id === 'wolken:drache');
        const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid');
        return {
          ride: el.state.ride?.id,
          aboard: !!d?.aboard,
          at: !!d && d.x === el.state.player.x && d.y === el.state.player.y,
          seated: !!mid?.key.endsWith('+glitzi:zug'),
          flying: el.rides.some((r) => r.id.startsWith('glitzi:') || r.pillion),
        };
      });
    // bis zum anderen Bahnhof (ohne feste Dauer, #175 D2), dann steigt die Figur nach 1 s aus
    const arrive = async () => {
      for (let i = 0; i < 80; i++) {
        if (!(await game.evaluate((node) => !!(node as unknown as Game).state.ride))) break;
        await ticks(page, 10);
        await render(page);
      }
      await ticks(page, 3);
      await render(page, 2);
    };
    // ausgestiegen: Er steht neben ihr in ihrer Gegend, am Boden
    const off = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const p = el.state.player;
        const d = el.state.animals.find((a) => a.id === 'wolken:drache');
        return {
          ride: !!el.state.ride,
          realm: el.world.realm(p.x, p.y),
          glitzi: d ? el.world.realm(d.x, d.y) : '',
          aboard: !!d?.aboard,
          aloft: !!d?.aloft,
          near: !!d && Math.max(Math.abs(d.x - p.x), Math.abs(d.y - p.y)) <= 10,
          seated: el.rides.some((r) => r.key.includes('+glitzi:zug')),
        };
      });
    const riding = { ride: 'hoehle', aboard: true, at: true, seated: true, flying: false };
    const down = { ride: false, aboard: false, aloft: false, near: true, seated: false };
    // Seit #73 wacht Glitzi mit ihr auf und liegt am Bett gleich mit Sattel auf dem Kissen (das Fahrzeug, kein Wesen);
    // steht sie weit weg am Bahnsteig, steht er auf und ist gleich wieder neben ihr (`LOST`)
    expect(await board(false)).toEqual({ ride: undefined, glitzi: false });
    await ticks(page, 6);
    await render(page);
    expect(await board(true)).toEqual({ ride: 'hoehle', glitzi: true });
    await ticks(page, 20);
    await render(page, 2);
    expect(await aboard()).toEqual(riding);
    await arrive();
    expect(await off()).toEqual({ ...down, realm: 'hoehle', glitzi: 'hoehle' });
    // zurück auf die Lichtung
    expect(await board(true)).toEqual({ ride: 'hoehle', glitzi: true });
    await ticks(page, 20);
    await render(page, 2);
    expect(await aboard()).toEqual(riding);
    await arrive();
    expect(await off()).toEqual({ ...down, realm: 'lichtung', glitzi: 'lichtung' });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Nach dem Hau-ruck direkt in die Höhle (Rückmeldung zur Höhle, Punkt 3), per Entwickler-Schalter
// (`?entwickler=bahn&bau=1&bucht=1`, fester Seed 1; @3d, weil die Welt am Prellbock neu gebaut wird und 3D ihre Stücke
// tauscht): Die erste Fahrt ist gemacht, der Zug steht in der Bucht (`docked`, wie nach dem Aussteigen dort), Tok wartet
// neben der Torplatte. Das Hau-ruck öffnet das Höhlentor; wer jetzt in der Bucht einsteigt, fährt nicht zurück nach
// Bahnhof Bär: Tok klopft gleich am Prellbock (Ausbau 2), dann fährt der Zug bis Bahnhof Fledermaus, die Figur steigt
// auf den Bahnsteig, der Maulwurf zieht ein. Gewartet wird nur auf Zustände (Test-Uhr); gespeichert wird nichts
test(
  'Spiel: nach dem Hau-ruck in der Bucht eingestiegen, direkt bis Bahnhof Fledermaus, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      world: {
        seed: number;
        gates: Map<string, { mid: [number, number]; out: [number, number] }>;
        cell(x: number, y: number): { solid: boolean; ground: string; stop?: string; plate?: string; ride?: string };
        realm(x: number, y: number): string;
      };
      state: {
        player: { x: number; y: number; dir: string };
        openGates: string[];
        animals: { id: string; x: number; y: number; solo?: true }[];
        garden: { id: string }[];
        ride?: { id: string; to: string };
        docked?: Record<string, string>;
        work?: unknown;
        heave?: unknown;
        packs: { bahn?: { built?: number } };
      };
      packs: { loaded: { id: string }[] };
      rides: { id: string; x: number; y: number }[];
      fog: { reveal(x: number, y: number, r: number): void };
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'bahn&bau=1&bucht=1' });
    await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 2);
    // der Zug steht in der Bucht, die Figur auf der Torplatte, Tok auf seinem Platz daneben (u +2)
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { mid, out } = el.world.gates.get('hoehle')!;
      const row = (u: number): [number, number] => [mid[0] - out[0] * 2 - out[1] * u, mid[1] - out[1] * 2 + out[0] * u];
      const [px, py] = row(0);
      const [tx, ty] = row(2);
      const animals = el.state.animals.map((a) => (a.id === 'hoehle:tok' ? { ...a, x: tx, y: ty } : a));
      el.state = { ...el.state, animals, docked: { hoehle: 'home' }, player: { x: px, y: py, dir: 'n' } };
      el.fog.reveal(px, py, 10);
    });
    // die Grotte kommt vor dem Hau-ruck (Vorladen am Halt in der Bucht)
    await expect
      .poll(async () => {
        await ticks(page, 1);
        return game.evaluate((node) => (node as unknown as Game).packs.loaded.some((p) => p.id === 'hoehle'));
      })
      .toBe(true);
    // Hau-ruck: still auf der Platte, Tok stößt allein, nach drei Stößen ist das Höhlentor offen
    for (let i = 0; i < 40; i++) {
      if (await game.evaluate((node) => (node as unknown as Game).state.openGates.includes('hoehle'))) break;
      await ticks(page, 10);
    }
    await ticks(page, 31); // 3 s Nische, Lampen, „Ju-hu“
    await render(page, 2);
    // in der Bucht einsteigen: von einem freien Feld neben dem mittleren Wagen ein neuer Druck zu ihm hin
    const boarded = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
      const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const ok = (x: number, y: number) => {
        const c = el.world.cell(x, y);
        return (
          !c.solid &&
          !c.ride &&
          !c.plate &&
          c.ground !== 'water' &&
          !el.state.animals.some((a) => a.x === x && a.y === y)
        );
      };
      const [dir, dx, dy] = dirs.find(([, dx, dy]) => ok(mx - dx, my - dy))!;
      el.state = { ...el.state, player: { x: mx - dx, y: my - dy, dir: 's' } };
      const before = { open: el.state.openGates.includes('hoehle'), heave: !!el.state.heave };
      el.apply({ type: 'move', dir, fresh: true });
      return { ...before, realm: el.world.realm(mx, my), ride: el.state.ride?.to };
    });
    expect(boarded).toEqual({ open: true, heave: false, realm: 'lichtung', ride: 'home' }); // zur Höhle, nicht nach Bär
    // nach 2 s mit geschlossenen Türen: Ausbau 2 gespeichert, Tok hüpft heran und klopft gleich am Prellbock
    await ticks(page, 22);
    await render(page, 2);
    const knock = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { built: el.state.packs.bahn?.built, work: !!el.state.work, ride: !!el.state.ride };
    });
    expect(knock).toEqual({ built: 2, work: true, ride: true });
    // die Restfahrt (ohne feste Dauer, #175 D2), dazu 3 s am Prellbock, dann steigt die Figur nach 1 s aus
    for (let i = 0; i < 80; i++) {
      if (!(await game.evaluate((node) => !!(node as unknown as Game).state.ride))) break;
      await ticks(page, 10);
      await render(page);
    }
    await render(page, 2);
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        ride: !!el.state.ride,
        realm: el.world.realm(x, y),
        platform: el.world.cell(x, y).stop,
        mole: el.state.garden.some((a) => a.id === 'hoehle:maulwurf'),
        tok: el.state.animals.find((a) => a.id === 'hoehle:tok')?.solo ?? false,
        station: el.rides.some((r) => r.id === 'bahn:felsdach'),
      };
    });
    expect(done).toEqual({ ride: false, realm: 'hoehle', platform: 'hoehle', mole: true, tok: true, station: true });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Bahn und Höhle für das Kind, der ganze Weg ohne Entwickler-Schalter, mit echtem Spielstand (fester Seed 1, 2D, Test-Uhr):
// Ein Spielstand nach der Eis-Welt (Eistor offen, Eis-Leiste voll, erste Heimfahrt mit dem Schlitten), wie ihn das Spiel
// vor dem Freischalten schrieb. Beim Aufwachen im Bett der Lichtung kommt Tok (gespeichert: `faellig`); in ihn
// hineingelaufen baut er Bahnhof Bär, Gleis und Zug (Bau 1); die erste Fahrt endet am Prellbock in der Bucht, Tok wartet
// neben der Torplatte; still auf der Platte öffnet das Hau-ruck das Höhlentor. Nach dem Neuladen steht alles im
// Spielstand, der Zug an Bahnhof Bär; die nächste Fahrt spielt Bau 2 und endet am Bahnhof Fledermaus in der Grotte, der
// Maulwurf zieht ein. Die Figur wird nur an den Ort jedes Schritts gestellt (der Weg zu Fuß ist anderswo geprüft);
// gewartet wird nur auf Zustände
test('Spiel: Bahn und Höhle für das Kind – Tok, Bau 1, erste Fahrt, Hau-ruck, Bau 2 bis in die Grotte, gespeichert, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Animal = { id: string; mode: string; x: number; y: number; solo?: true };
  type Game = {
    world: {
      seed: number;
      homes: Record<string, { bed: [number, number] }>;
      gates: Map<string, { mid: [number, number]; out: [number, number] }>;
      cell(
        x: number,
        y: number,
      ): { solid: boolean; ground: string; stop?: string; plate?: string; lane?: { at?: number }; garden?: boolean };
      realm(x: number, y: number): string;
    };
    state: {
      player: { x: number; y: number; dir: string };
      sleeping: boolean;
      openGates: string[];
      animals: Animal[];
      garden: { id: string }[];
      packs: { bahn?: { built?: number }; fahrt?: Record<string, unknown> };
      work?: unknown;
      dig?: unknown;
      ride?: { id: string };
      heave?: unknown;
      heraldDue: number;
    };
    packs: { loaded: { id: string }[] };
    rides: { id: string; x: number; y: number }[];
    fog: { reveal(x: number, y: number, r: number): void };
    apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    save(): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true });
  const ice = (REGIONS.find((r) => r.id === 'eis')?.animals ?? []).map(({ species }) => ({
    id: animalId('eis', species),
    species,
  }));
  await game.evaluate((node, garden) => {
    const el = node as unknown as Game & { state: { garden: unknown[] } };
    const packs = { ...el.state.packs, fahrt: { schlitten: { stage: 'fest' } } };
    el.state = { ...el.state, openGates: ['eis'], garden: [...el.state.garden, ...garden], packs };
    el.save();
  }, ice);
  await reloadGame(page);
  const loaded = () => game.evaluate((node) => (node as unknown as Game).packs.loaded.map((p) => p.id).sort());
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
  expect(await loaded()).toEqual(['bahn', 'eis', 'fahrt']);
  const look = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const tok = el.state.animals.find((a) => a.id === 'hoehle:tok');
      const { x, y } = el.state.player;
      return {
        tok: tok ? tok.mode + (tok.solo ? ':solo' : '') : null,
        fahrt: el.state.packs.fahrt?.hoehle ?? null,
        built: el.state.packs.bahn?.built ?? 0,
        open: el.state.openGates,
        realm: el.world.realm(x, y),
        ride: !!el.state.ride,
      };
    });
  /** Auf ein freies Feld neben dem mittleren Wagen auf dem Bahnsteig stellen, ein neuer Druck zu ihm hin: einsteigen */
  const board = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
      const [mx, my] = [Math.round(mid.x), Math.round(mid.y)];
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const free = (x: number, y: number) => !el.state.animals.some((a) => a.x === x && a.y === y);
      const [dir, dx, dy] = dirs.find(
        ([, dx, dy]) => el.world.cell(mx - dx, my - dy).stop === 'hoehle' && free(mx - dx, my - dy),
      )!;
      el.state = { ...el.state, player: { x: mx - dx, y: my - dy, dir: 's' } };
      el.apply({ type: 'move', dir, fresh: true });
      return el.state.ride?.id;
    });
  /** Fahren, bis die Figur ausgestiegen ist (der Zug ohne feste Dauer seit #175 D2, Bau 2 dazu 3 s am Prellbock) */
  const rideOut = async () => {
    for (let i = 0; i < 80 && (await look()).ride; i++) {
      await ticks(page, 10);
      await render(page);
    }
    await render(page, 2);
  };
  const wake = () => game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' }));

  // 1. Aufwachen im Bett der Lichtung: Tok kommt
  expect(await game.evaluate((node) => (node as unknown as Game).state.sleeping)).toBe(true);
  await wake();
  await ticks(page, 5);
  expect(await look()).toMatchObject({ tok: 'herald', fahrt: { stage: 'faellig' }, built: 0, open: ['eis'] });

  // 2. Bau 1: Tok hüpft an seinen Platz am künftigen Bahnsteig; dort in ihn hineingelaufen
  const tokAt = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const t = el.state.animals.find((a) => a.id === 'hoehle:tok');
      return t && el.state.heraldDue < 0 ? `${t.x},${t.y}` : '';
    });
  let [last, posted] = ['', false];
  for (let i = 0; i < 30 && !posted; i++) {
    await ticks(page, 10);
    const now = await tokAt();
    [posted, last] = [now !== '' && now === last, now];
  }
  expect(posted).toBe(true);
  const building = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const t = el.state.animals.find((a) => a.id === 'hoehle:tok')!;
    const dirs: [string, number, number][] = [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ];
    const [dir, dx, dy] = dirs.find(([, dx, dy]) => {
      const c = el.world.cell(t.x - dx, t.y - dy);
      return !c.solid && c.ground !== 'water' && !el.state.animals.some((a) => a.x === t.x - dx && a.y === t.y - dy);
    })!;
    el.state = { ...el.state, player: { x: t.x - dx, y: t.y - dy, dir: 's' } };
    el.apply({ type: 'move', dir, fresh: true });
    return !!el.state.work;
  });
  expect(building).toBe(true);
  await ticks(page, 85);
  await render(page, 2);
  expect(await look()).toMatchObject({ tok: null, fahrt: { stage: 'bereit' }, built: 1 }); // Tok sitzt im Zug

  // 3. Die erste Fahrt bis zum Prellbock in der Bucht; Tok hüpft an seinen Platz neben der Torplatte
  expect(await board()).toBe('hoehle');
  await rideOut();
  expect(await look()).toMatchObject({ ride: false, tok: 'herald', fahrt: { stage: 'bereit', gefahren: true } });
  // die Grotte kommt vor dem Hau-ruck (Vorladen am Halt, nah am Höhlentor), mit ihr die Grubenbahn
  await expect
    .poll(async () => {
      await ticks(page, 1);
      const now = await loaded();
      return now.includes('hoehle') && now.includes('grube');
    })
    .toBe(true);

  // 4. Hau-ruck: still auf der Torplatte, Tok stößt allein, nach drei Stößen ist das Höhlentor offen
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { mid, out } = el.world.gates.get('hoehle')!;
    const [px, py] = [mid[0] - out[0] * 2, mid[1] - out[1] * 2];
    el.state = { ...el.state, player: { x: px, y: py, dir: 'n' } };
    el.fog.reveal(px, py, 10);
  });
  const plate = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return el.world.cell(el.state.player.x, el.state.player.y).plate;
  });
  expect(plate).toBe('hoehle');
  for (let i = 0; i < 40 && !(await look()).open.includes('hoehle'); i++) await ticks(page, 10);
  await ticks(page, 31); // 3 s Nische, Lampen, „Ju-hu“
  await render(page, 2);
  expect(await look()).toMatchObject({ open: ['eis', 'hoehle'], fahrt: { stage: 'offen', gefahren: true } });

  // 5. Neu laden: alles steht im Spielstand, die Figur wacht im Bett der Lichtung auf, der Zug steht an Bahnhof Bär
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await reloadGame(page);
  expect(await loaded()).toEqual(['bahn', 'eis', 'fahrt', 'grube', 'hoehle']);
  expect(await look()).toMatchObject({ open: ['eis', 'hoehle'], built: 1, realm: 'lichtung', ride: false });
  await wake();
  await render(page);

  // 6. Bau 2: die nächste Fahrt von Bahnhof Bär, der Prellbock versinkt, bis Bahnhof Fledermaus in der Grotte
  expect(await board()).toBe('hoehle');
  await ticks(page, 30);
  expect((await look()).built).toBe(2);
  await rideOut();
  const end = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return {
      mole: el.state.garden.some((a) => a.id === 'hoehle:maulwurf'),
      shed: el.rides.some((r) => r.id === 'bahn:schuppen'),
      station: el.rides.some((r) => r.id === 'bahn:felsdach'),
    };
  });
  expect(await look()).toMatchObject({ ride: false, realm: 'hoehle', tok: 'herald:solo', built: 2 });
  expect(end).toEqual({ mole: true, shed: false, station: true }); // kein Lokschuppen (Issue 25)

  // 7. Gespeichert: Höhlentor offen, Ausbau 2, Stufe `offen`, der Maulwurf zu Hause
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  const saved = await page.evaluate(() => {
    const index = JSON.parse(localStorage.getItem('larmic.games.index') ?? '{}') as { current?: string };
    const w = JSON.parse(localStorage.getItem(`larmic.games.world.${index.current}`) ?? '{}') as {
      openGates?: string[];
      homeAnimals?: { id: string }[];
      packs?: { bahn?: unknown; fahrt?: { hoehle?: { stage?: string } } };
    };
    return {
      open: w.openGates,
      bahn: w.packs?.bahn,
      stage: w.packs?.fahrt?.hoehle?.stage,
      mole: !!w.homeAnimals?.some((a) => a.id === 'hoehle:maulwurf'),
    };
  });
  expect(saved).toEqual({ open: ['eis', 'hoehle'], bahn: { built: 2 }, stage: 'offen', mole: true });

  // 8. Ohne Wartezeit (Issue 14): Am Bahnhof Fledermaus gräbt noch niemand. Die Figur geht an den Grubenhalt; sobald der
  // Maulwurf auf seiner Wiese angekommen ist, klopft er dort, ohne neuen Spieltag, ohne Neuladen, ohne `graben=1`
  expect(await game.evaluate((node) => !!(node as unknown as Game).state.dig)).toBe(false);
  const halt = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.hoehle!.bed;
    let seat: [number, number] | undefined;
    for (let y = by - 30; y <= by + 30 && !seat; y++)
      for (let x = bx - 30; x <= bx + 30 && !seat; x++) if (el.world.cell(x, y).lane?.at === 5) seat = [x, y];
    const dirs: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const [dx, dy] = dirs.find(([dx, dy]) => el.world.cell(seat![0] - dx, seat![1] - dy).stop === 'grube')!;
    el.state = { ...el.state, player: { x: seat![0] - dx, y: seat![1] - dy, dir: 's' } };
    el.fog.reveal(seat![0], seat![1], 10);
    return { grube: el.state.packs.fahrt?.grube ?? null, funkel: el.rides.some((r) => r.id.startsWith('ride:grube:')) };
  });
  expect(halt).toEqual({ grube: null, funkel: false }); // noch Fels, kein Eintrag im Spielstand
  const digging = () => game.evaluate((node) => !!(node as unknown as Game).state.dig);
  for (let i = 0; i < 60 && !(await digging()); i++) await ticks(page, 5); // der Maulwurf läuft erst zu seiner Wiese
  expect(await digging()).toBe(true);
  const settled = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return el.state.animals.filter((a) => a.id === 'hoehle:maulwurf').length;
  });
  expect(settled).toBe(1);
  for (let i = 0; i < 30 && (await digging()); i++) {
    await ticks(page, 5);
    await render(page);
  }
  expect(await digging()).toBe(false);
  await render(page, 2);
  const funkel = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return { grube: el.state.packs.fahrt?.grube, seat: el.rides.some((r) => r.id === 'ride:grube:seat') };
  });
  expect(funkel).toEqual({ grube: { stage: 'bereit' }, seat: true });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  const kept = await page.evaluate(() => {
    const index = JSON.parse(localStorage.getItem('larmic.games.index') ?? '{}') as { current?: string };
    const w = JSON.parse(localStorage.getItem(`larmic.games.world.${index.current}`) ?? '{}') as {
      packs?: { fahrt?: { grube?: unknown } };
    };
    return w.packs?.fahrt?.grube;
  });
  expect(kept).toEqual({ stage: 'bereit' }); // der Gang bleibt nach dem Neuladen
  expect(errors).toEqual([]);
});

// Ohne Service Worker: Er holte die Pakete sonst aus seinem Speicher, am Netz vorbei, das der Test hier anhält
test.describe('Vorladen am Halt', () => {
  test.use({ serviceWorkers: 'block' });

  test(
    'Spiel: Vorladen am Halt per Entwickler-Schalter: erst 6 Felder vor dem Zug kommt die Grotte, bis dahin schläft er, dann steigt man ein',
    { tag: '@3d' },
    async ({ page }) => {
      const errors = watchErrors(page);
      type Game = {
        world: { cell(x: number, y: number): { stop?: string } };
        state: {
          player: { x: number; y: number; dir: string };
          animals: unknown[];
          ride?: { id: string };
          dozing?: string[];
        };
        rides: { id: string; x: number; y: number }[];
        apply(cmd: { type: 'move' | 'tick'; dir?: string; fresh?: boolean; held?: unknown }): void;
      };
      await page.addInitScript(() => {
        const real = crypto.getRandomValues.bind(crypto);
        const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
          a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
        Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
      });
      // Das Paket der Grotte hängt im Netz, bis der Test es freigibt; gezählt wird, ob es überhaupt angefragt wurde
      let asked = false;
      let release = () => {};
      const held = new Promise<void>((done) => (release = done));
      await page.route(/\/welt-hoehle\.[\w-]+\.js$/, async (route) => {
        asked = true;
        await held;
        await route.continue();
      });
      const game = await openGame(page, { clock: true, dev: 'bahn&vorladen=1' }); // Ausbau 2: ohne Grotte schläft er
      await expectView(page);
      await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
      await render(page);
      // weit weg vom Zug (20 Felder neben dem mittleren Wagen, mehr als 6 vor jedem Halt): nichts wird vorgeladen
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const mid = el.rides.find((r) => r.id === 'ride:hoehle:mid')!;
        el.state = { ...el.state, animals: [], player: { x: Math.round(mid.x) + 20, y: Math.round(mid.y), dir: 's' } };
      });
      await ticks(page, 3);
      expect(asked).toBe(false);
      // auf den Bahnsteig neben den mittleren Wagen: Die Grotte wird angefragt, bis sie da ist, schläft der Zug
      const dir = await game.evaluate((node) => {
        const el = node as unknown as Game;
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
        return dir;
      });
      await ticks(page, 1, { packs: false }); // das Paket hängt im Netz: nicht darauf warten
      await expect.poll(() => asked).toBe(true);
      const sleepy = await game.evaluate((node, d) => {
        const el = node as unknown as Game;
        const before = { ...el.state.player };
        el.apply({ type: 'move', dir: d, fresh: true });
        const { x, y } = el.state.player;
        return { dozing: el.state.dozing, ride: el.state.ride?.id, stayed: x === before.x && y === before.y };
      }, dir);
      expect(sleepy).toEqual({ dozing: ['hoehle'], ride: undefined, stayed: true });
      await render(page, 2);
      // die Grotte kommt an: Er wacht auf, ein neuer Druck steigt ein
      release();
      await expect
        .poll(async () => {
          await ticks(page, 1);
          return game.evaluate((node) => (node as unknown as Game).state.dozing ?? null);
        })
        .toBeNull();
      await render(page, 2);
      const boarded = await game.evaluate((node, d) => {
        const el = node as unknown as Game;
        el.apply({ type: 'move', dir: d, fresh: true });
        return el.state.ride?.id;
      }, dir);
      expect(boarded).toBe('hoehle');
      await render(page, 2);
      await page.evaluate(() => dispatchEvent(new Event('pagehide')));
      expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
        [],
      );
      expect(errors).toEqual([]);
    },
  );
});

// Je Welt ein Test, dass sie gezeichnet wird: im Projekt `game` in 2D, im Projekt `3d` mit WebGL samt dem 3D-Teil ihres
// Welt-Pakets (Schmuck ihres Tors). Neue Welten kommen in die Liste
for (const realm of ['lichtung', 'eis'] as const)
  test(`Spiel: Welt ${realm} wird gezeichnet, ohne Fehler`, { tag: '@3d' }, async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    const webgl = await expectView(page);
    type Game = {
      world: { homes: Record<string, { wake: [number, number][] }>; realm(x: number, y: number): string };
      state: { player: { x: number; y: number; dir: string }; openGates: string[]; sleeping: boolean; wokeAt: number };
      lift(): void;
      r3d: unknown;
      gl3d: { views: { look(gate: string): unknown } } | null;
    };
    if (realm !== 'lichtung') await withIce(game);
    // Die Figur steht wach neben dem Bett ihrer Welt (das Tor ist im Test offen) und geht ein paar Takte
    const at = await game.evaluate((node, r) => {
      const el = node as unknown as Game;
      const [x, y] = el.world.homes[r]!.wake[0]!;
      const openGates = r === 'lichtung' ? [] : [r];
      el.state = { ...el.state, openGates, sleeping: false, wokeAt: -100, player: { x, y, dir: 's' } };
      el.lift();
      return el.world.realm(x, y);
    }, realm);
    expect(at).toBe(realm);
    await ticks(page, 10);
    await render(page, 10);
    // In 3D zeichnet die 3D-Ansicht, für eine Welt hinter einem Tor mit dem Schmuck aus ihrem 3D-Teil; in 2D ist das Bild
    // gezeichnet: viele verschiedene Farben, nicht leer
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node, r) => {
          const el = node as unknown as Game;
          if (el.r3d) return r === 'lichtung' || !!el.gl3d?.views.look(r);
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        }, realm);
      })
      .toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    expect(errors).toEqual([]);
  });

// Die Wolkenwelt (Plan docs/games/wolkenwelt.md, Lieferungen 1 und 2) gibt es nur hinter dem Schalter `WOLKEN_LIVE`,
// darum über den Entwickler-Schalter (`?entwickler=wolken`): Die Figur wacht im Wolkenbett auf der Kuschelwolke auf, die
// Welt wird in 2D gezeichnet, in 3D samt den Dingen aus dem 3D-Teil ihres Pakets; dann steht sie neben dem Ara auf der
// Hüpfwolke und neben dem Einhornfohlen auf der Blütenwolke (Regenbogenbüsche), auch dort wird gezeichnet; seit U5 (#49)
// neben einer Sternlaterne der Füllung; gespeichert wird nichts
test('Spiel: Welt wolken wird gezeichnet, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean };
  type Animal = { id: string; x: number; y: number; realm: string };
  type Game = {
    world: { worlds: string[]; realm(x: number, y: number): string; cell(x: number, y: number): Cell };
    state: { player: { x: number; y: number; dir: string }; animals: Animal[] };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'wolken' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 10);
  const where = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    return { realm: el.world.realm(x, y), worlds: el.world.worlds.includes('wolken') };
  });
  expect(where).toEqual({ realm: 'wolken', worlds: true });
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.views.decos.decos.cloudtrough; // der 3D-Teil der Wolkenwelt ist da
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    })
    .toBe(true);
  expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
  // alle acht Arten wohnen hier (je vier), mit Modell aus dem Paket: die vier des ersten Teils und seit Lieferung 5 die
  // vier neuen (Pfau, Regenbogenfalter, Wolkenkätzchen, Sternkäfer)
  const kinds = await game.evaluate((node) =>
    [
      ...new Set(
        (node as unknown as Game).state.animals.filter((a) => a.realm === 'wolken').map((a) => a.id.split(':')[1]),
      ),
    ].sort(),
  );
  expect(kinds).toEqual([
    'ara',
    'einhornfohlen',
    'flamingo',
    'pfau',
    'regenbogenfalter',
    'sternkaefer',
    'wolkenalpaka',
    'wolkenkaetzchen',
  ]);
  for (const id of ['wolken:ara', 'wolken:einhornfohlen', 'wolken:wolkenkaetzchen']) {
    // die Figur steht wach neben dem Tier auf seiner Insel
    const at = await game.evaluate((node, who) => {
      const el = node as unknown as Game;
      const a = el.state.animals.find((t) => t.id === who)!;
      const free = (x: number, y: number) => {
        const c = el.world.cell(x, y);
        return c.ground === 'cloud' && !c.solid && !el.state.animals.some((t) => t.x === x && t.y === y);
      };
      // das nächste freie Wolkenfeld, zu Fuß vom Tier aus gesucht (über Wolke und Regenbogen, #77): Seine vier Nachbarn
      // sind nicht immer frei. Der Seed ist zufällig; bei Seed 237 steht das Wolkenkätzchen nach den Takten am
      // Brückenkopf, neben ihm nur Regenbogen und fester Rand (Seeds 1–300 nachgespielt: nur dieser)
      const seen = new Set([`${a.x},${a.y}`]);
      const queue: [number, number][] = [[a.x, a.y]];
      let spot: [number, number] | undefined;
      for (let i = 0; i < queue.length && !spot; i++) {
        const [cx, cy] = queue[i]!;
        for (const [dx, dy] of [
          [0, 1],
          [1, 0],
          [-1, 0],
          [0, -1],
        ] as const) {
          const [nx, ny] = [cx + dx, cy + dy];
          const c = el.world.cell(nx, ny);
          if (seen.has(`${nx},${ny}`) || c.solid || (c.ground !== 'cloud' && c.ground !== 'rainbow')) continue;
          seen.add(`${nx},${ny}`);
          if (free(nx, ny)) {
            spot = [nx, ny];
            break;
          }
          queue.push([nx, ny]);
        }
      }
      if (!spot) return `kein freies Wolkenfeld bei ${who}`;
      const [x, y] = spot;
      el.state = { ...el.state, player: { x, y, dir: 's' } };
      el.lift();
      return el.world.realm(x, y);
    }, id);
    expect(at, id).toBe('wolken');
    await ticks(page, 5);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.rainbowbush; // der Busch kommt aus dem 3D-Teil
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      }, id)
      .toBe(true);
  }
  // Füllung (Umbau U5 #49): Wolkenblumen, Sternstaub und Sternlaternen liegen in der Welt; die Figur steht neben einer
  // Laterne, gezeichnet in 2D und in 3D aus dem 3D-Teil
  const fill = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const n: Record<string, number> = {};
    let lamp: [number, number] | undefined;
    const { x: px, y: py } = el.state.player; // auf der Wolkenwelt: alles liegt in 80 Feldern
    for (let y = py - 80; y <= py + 80; y++)
      for (let x = px - 80; x <= px + 80; x++) {
        const c = el.world.cell(x, y) as Cell & { deco?: string | null };
        if (!c.deco || el.world.realm(x, y) !== 'wolken') continue;
        n[c.deco] = (n[c.deco] ?? 0) + 1;
        if (c.deco === 'starlantern' && !lamp) lamp = [x, y];
      }
    const free = (x: number, y: number) => {
      const c = el.world.cell(x, y);
      return c.ground === 'cloud' && !c.solid && !el.state.animals.some((t) => t.x === x && t.y === y);
    };
    const sides = [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ] as const;
    const by = lamp && sides.map(([dx, dy]) => [lamp[0] + dx, lamp[1] + dy] as const).find(([x, y]) => free(x, y));
    if (by) {
      el.state = { ...el.state, player: { x: by[0], y: by[1], dir: 's' } };
      el.lift();
    }
    return { flowers: n.cloudflower ?? 0, dust: n.stardust ?? 0, lamps: n.starlantern ?? 0, by: !!by };
  });
  // seit U7 (#51) nimmt jedes Türmchen der flachen Füllung ein Feld: gemessen 27–41 Wolkenblumen (Seeds 1–300, in 12
  // davon höchstens 30; der Seed ist hier zufällig, darum riss die alte Grenze > 30 gelegentlich)
  expect(fill.flowers).toBeGreaterThanOrEqual(25);
  expect(fill.dust).toBeGreaterThan(0);
  expect(fill.lamps).toBeGreaterThanOrEqual(6); // seit U6 (#50) 7 je Welt
  expect(fill.by).toBe(true);
  await ticks(page, 5);
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) {
          const d = el.gl3d?.views.decos.decos;
          return !!d?.cloudflower && !!d.stardust && !!d.starlantern; // die Füllung kommt aus dem 3D-Teil
        }
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    })
    .toBe(true);
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Die Lava-Welt (Plan docs/games/lavawelt.md, #96, Aufgabe 1: Grundriss), seit Aufgabe 12 für das Kind freigeschaltet;
// der Test geht über den Entwickler-Schalter (`?entwickler=lava`), um direkt im Dampftal aufzuwachen: Die Figur wacht
// im Bett im Dampftal auf, die Welt wird in 2D gezeichnet, in 3D samt der Dampfbank am Rand aus dem 3D-Teil ihres Pakets
// (#125 Aufgabe 2); am Zuhause (Aufgabe 2) holt sie Kürbisse und bringt sie in die Futterkrippe; dann steht sie auf einem
// Krustensaum an der Lava, wird dort gezeichnet und kommt nicht auf die Lava; gespeichert wird nichts
test('Spiel: Welt lava wird gezeichnet, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; region: string; note?: number };
  type Game = {
    world: { worlds: string[]; realm(x: number, y: number): string; cell(x: number, y: number): Cell };
    state: { player: { x: number; y: number; dir: string }; basket: boolean };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'lava' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 10);
  const where = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    return { realm: el.world.realm(x, y), worlds: el.world.worlds.includes('lava') };
  });
  expect(where).toEqual({ realm: 'lava', worlds: true });
  const drawn = () =>
    expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.dampfbank; // der 3D-Teil der Lava-Welt ist da
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
  await drawn();
  expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
  // Zuhause (Aufgabe 2): neben einen Kürbis gestellt, hineinlaufen legt Kürbisse in den Korb; neben die Futterkrippe
  // gestellt, hineinlaufen bringt sie hinein; das Zuhause zeichnet der 3D-Teil des Pakets
  if (webgl)
    expect(await game.evaluate((el) => !!(el as unknown as Game).gl3d?.views.decos.decos.basaltcrib)).toBe(true);
  const besides = (deco: string) =>
    game.evaluate((node, d) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const sides = [
        [0, 1, 'n'],
        [1, 0, 'w'],
        [-1, 0, 'e'],
        [0, -1, 's'],
      ] as const;
      for (let y = py - 20; y <= py + 20; y++)
        for (let x = px - 20; x <= px + 20; x++) {
          if (el.world.cell(x, y).deco !== d) continue;
          for (const [dx, dy, dir] of sides) {
            const c = el.world.cell(x + dx, y + dy);
            if (c.solid || c.ground === 'lava' || el.world.realm(x + dx, y + dy) !== 'lava') continue;
            el.state = { ...el.state, player: { x: x + dx, y: y + dy, dir } };
            el.lift();
            return dir;
          }
        }
      return null;
    }, deco);
  const into = async (deco: string) => {
    const dir = await besides(deco);
    expect(dir, deco).not.toBeNull();
    await ticks(page, 2);
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir!);
    await ticks(page, 4);
    return game.evaluate((node) => (node as unknown as Game).state.basket);
  };
  expect(await into('pumpkin')).toBe(true);
  await drawn(); // mit dem Korb voller Kürbisse
  expect(await into('basaltcrib')).toBe(false);
  // Nachtrag zu #96 (Lücken aus der Abnahme): Das Zuhause ist Ockergras, nie das Lila der Pilzwelt; ist das Lavator mit
  // Pünktchen aufgegangen, sitzt er tagsüber auf seinem warmen Stein (2D und 3D) und antwortet, wenn die Figur
  // hineinläuft: Seine Punkte leuchten nacheinander auf, die Figur bleibt stehen
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return el.world.cell(x, y).ground;
    }),
  ).toBe('ochre');
  await game.evaluate((node) => {
    const el = node as unknown as Game & { state: { packs: Record<string, unknown> } };
    el.state = { ...el.state, packs: { ...el.state.packs, lava: { punkt: { stage: 'offen' } } } };
    el.lift();
  });
  const punkt = () =>
    game.evaluate((node) => {
      const rides = (node as unknown as { rides: readonly { id: string }[] }).rides;
      return {
        sits: rides.some((b) => b.id === 'lava:punkt:tag'),
        dots: rides.filter((b) => /^lava:punkt:\d$/.test(b.id)).length,
      };
    });
  await expect
    .poll(async () => {
      await render(page);
      return (await punkt()).sits;
    })
    .toBe(true);
  expect((await punkt()).dots).toBe(0);
  const side = await besides('warmstone');
  expect(side).not.toBeNull();
  const before = await game.evaluate((node) => ({ ...(node as unknown as Game).state.player }));
  await ticks(page, 2);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), side!);
  await ticks(page, 7);
  await render(page);
  expect((await punkt()).dots).toBeGreaterThan(1);
  expect(await game.evaluate((node) => (node as unknown as Game).state.player)).toMatchObject({
    x: before.x,
    y: before.y,
  });
  // ein Saumfeld, das an Lava grenzt (die Glutpfütze am Bett oder der Glutsee)
  const island = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x: px, y: py } = el.state.player;
    const sides = [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ] as const;
    for (let y = py - 60; y <= py + 60; y++)
      for (let x = px - 60; x <= px + 60; x++) {
        const c = el.world.cell(x, y);
        if (c.ground !== 'basalt' || c.solid || c.note !== undefined || el.world.realm(x, y) !== 'lava') continue;
        const lava = sides.find(([dx, dy]) => el.world.cell(x + dx, y + dy).ground === 'lava');
        if (lava) {
          el.state = { ...el.state, player: { x, y, dir: 's' } };
          el.lift();
          return { x, y, lava };
        }
      }
    return null;
  });
  expect(island).not.toBeNull();
  await ticks(page, 5);
  await drawn();
  // gegen die Lava laufen: Die Figur bleibt auf dem Saum stehen (die Lava ist nie begehbar)
  const dir = { '0,1': 's', '1,0': 'e', '-1,0': 'w', '0,-1': 'n' }[island!.lava.join(',')]!;
  for (let i = 0; i < 3; i++) {
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
    await ticks(page, 4);
  }
  const after = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    return { at: [x, y], ground: el.world.cell(x, y).ground };
  });
  expect(after).toEqual({ at: [island!.x, island!.y], ground: 'basalt' });
  expect(errors).toEqual([]);
});

// Die Wald-Welt „Der Baumwald“ (Plan docs/games/waldwelt.md, #147, Aufgabe 1: Gegend, Grundriss und Bäume), hinter
// `WALD_LIVE`; der Test geht über den Entwickler-Schalter (`?entwickler=wald`): Die Figur wacht im Waldbett im hohlen
// Baumfuß auf, die Welt wird in 2D gezeichnet, in 3D samt dem Tannendickicht aus dem 3D-Teil ihres Pakets; Riesenbaum,
// Bäume und Bach sind da; am Bach kommt die Figur nicht ins Wasser; gespeichert wird nichts
test('Spiel: Welt wald wird gezeichnet, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; region: string };
  type Game = {
    world: { worlds: string[]; realm(x: number, y: number): string; cell(x: number, y: number): Cell };
    state: { player: { x: number; y: number; dir: string } };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'wald' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 10);
  const where = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    const decos = new Set<string>();
    for (let dy = -60; dy <= 60; dy++)
      for (let dx = -60; dx <= 60; dx++) {
        const c = el.world.cell(x + dx, y + dy);
        if (c.deco && el.world.realm(x + dx, y + dy) === 'wald') decos.add(c.deco);
      }
    return {
      realm: el.world.realm(x, y),
      worlds: el.world.worlds.includes('wald'),
      has: ['riesenstamm', 'wurzelbogen', 'tree', 'trittstein', 'biberdamm', 'baumfuss', 'dickicht'].filter((d) =>
        decos.has(d),
      ),
    };
  });
  expect(where).toEqual({
    realm: 'wald',
    worlds: true,
    has: ['riesenstamm', 'wurzelbogen', 'tree', 'trittstein', 'biberdamm', 'baumfuss', 'dickicht'],
  });
  const drawn = () =>
    expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.dickicht; // der 3D-Teil der Wald-Welt ist da
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
  await drawn();
  expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
  // ans Ufer des Bachs gestellt: gegen das Wasser laufen, die Figur bleibt am Ufer stehen
  const bank = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x: px, y: py } = el.state.player;
    const sides = [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ] as const;
    for (let y = py - 70; y <= py + 70; y++)
      for (let x = px - 70; x <= px + 70; x++) {
        const c = el.world.cell(x, y);
        if (c.ground !== 'grass' || c.solid || c.deco || el.world.realm(x, y) !== 'wald') continue;
        const water = sides.find(([dx, dy]) => el.world.cell(x + dx, y + dy).ground === 'water');
        if (water) {
          el.state = { ...el.state, player: { x, y, dir: 's' } };
          el.lift();
          return { x, y, water };
        }
      }
    return null;
  });
  expect(bank).not.toBeNull();
  await ticks(page, 5);
  await drawn();
  const dir = { '0,1': 's', '1,0': 'e', '-1,0': 'w', '0,-1': 'n' }[bank!.water.join(',')]!;
  for (let i = 0; i < 3; i++) {
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
    await ticks(page, 4);
  }
  const after = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    return { at: [x, y], ground: el.world.cell(x, y).ground };
  });
  expect(after).toEqual({ at: [bank!.x, bank!.y], ground: 'grass' });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Die Wüstenwelt „Sandwelt“ (Plan docs/games/wuestenwelt.md, #217, Aufgabe 2: Grundriss), hinter `SAND_LIVE`; der Test
// geht über den Entwickler-Schalter (`?entwickler=sand`): Die Figur wacht im Zeltbett der Oase auf, die Welt wird in 2D
// gezeichnet, in 3D samt den Platzhaltern aus dem 3D-Teil ihres Pakets; Sandberge, Pyramide, Feuerschalen und
// Sandsteinfelsen sind da; gegen die Pyramide und ins Wasserloch kommt die Figur nicht; gespeichert wird nichts
test('Spiel: Welt sand wird gezeichnet, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; region: string };
  type Game = {
    world: { worlds: string[]; realm(x: number, y: number): string; cell(x: number, y: number): Cell };
    state: { player: { x: number; y: number; dir: string } };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'sand' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 10);
  const where = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    const decos = new Set<string>();
    for (let dy = -100; dy <= 100; dy++)
      for (let dx = -100; dx <= 100; dx++) {
        const c = el.world.cell(x + dx, y + dy);
        if (c.deco && el.world.realm(x + dx, y + dy) === 'sand') decos.add(c.deco);
      }
    return {
      realm: el.world.realm(x, y),
      worlds: el.world.worlds.includes('sand'),
      has: ['sandberg', 'pyramide', 'feuerschale', 'sandfels', 'bed'].filter((d) => decos.has(d)),
    };
  });
  expect(where).toEqual({
    realm: 'sand',
    worlds: true,
    has: ['sandberg', 'pyramide', 'feuerschale', 'sandfels', 'bed'],
  });
  const drawn = () =>
    expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.sandberg; // der 3D-Teil der Wüste ist da
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
  await drawn();
  expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
  // vor das Wasserloch, vor die Pyramide und vor eine Feuerschale gestellt: dagegen laufen, die Figur bleibt stehen (seit
  // #217 Aufgabe 11 pustet Glitzi die Schale dabei an; ihr Feld bleibt fest)
  for (const wall of ['water', 'pyramide', 'feuerschale'] as const) {
    const spot = await game.evaluate((node, w) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const sides = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ] as const;
      const hit = (c: Cell) => (w === 'water' ? c.ground === 'water' : c.deco === w);
      for (let y = py - 100; y <= py + 100; y++)
        for (let x = px - 100; x <= px + 100; x++) {
          const c = el.world.cell(x, y);
          if (c.solid || c.deco || c.ground === 'water' || el.world.realm(x, y) !== 'sand') continue;
          const side = sides.find(([dx, dy]) => hit(el.world.cell(x + dx, y + dy)));
          if (side) {
            el.state = { ...el.state, player: { x, y, dir: 's' } };
            el.lift();
            return { x, y, side };
          }
        }
      return null;
    }, wall);
    expect(spot, wall).not.toBeNull();
    await ticks(page, 5);
    await drawn();
    const dir = { '0,1': 's', '1,0': 'e', '-1,0': 'w', '0,-1': 'n' }[spot!.side.join(',')]!;
    for (let i = 0; i < 3; i++) {
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
      await ticks(page, 4);
    }
    const at = await game.evaluate((node) => {
      const { x, y } = (node as unknown as Game).state.player;
      return [x, y];
    });
    expect(at, wall).toEqual([spot!.x, spot!.y]);
  }
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Die Wasserwelt (#235 W1, Plan docs/games/wasserwelt.md), hinter `WASSER_LIVE`; der Test geht über den Entwickler-Schalter
// `?entwickler=wasser`: Die Figur wacht im Bett im Pfahlhaus auf, Stege, Plankenbrücke und der Sockel des Leuchtturms
// (Platzhalter), seit W2 das Riff aus hellen Felsen mit nassem Fuß und Schaum (Höhe in `note`), seit W4 das Pfahlhaus, Kokospalmen, Seegras und die Tröge aus Treibholz werden in 2D und 3D
// ohne Fehler gezeichnet; an der Kokospalme kommen Kokosnüsse in den Korb (W4); gegen See, Leuchtturm und Riff bleibt sie
// stehen; am Ende des langen Stegs zeichnen Glanz, Schaum und Schimmern ohne Fehler (W3); gespeichert wird nichts. Wie
// der Test der Wüste darüber
test('Spiel: Welt wasser wird gezeichnet, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; region: string };
  type Game = {
    world: { worlds: string[]; realm(x: number, y: number): string; cell(x: number, y: number): Cell };
    state: { player: { x: number; y: number; dir: string }; basket: boolean; fruit?: string };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const HOME = ['pfahlhaus', 'diele', 'kokospalme', 'seegras', 'treibholztrog', 'treibholzwanne']; // W4
  const game = await openGame(page, { clock: true, dev: 'wasser' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 10);
  const where = await game.evaluate((node, home) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    const decos = new Set<string>();
    for (let dy = -100; dy <= 100; dy++)
      for (let dx = -100; dx <= 100; dx++) {
        const c = el.world.cell(x + dx, y + dy);
        if (c.deco && el.world.realm(x + dx, y + dy) === 'wasser') decos.add(c.deco);
      }
    return {
      realm: el.world.realm(x, y),
      worlds: el.world.worlds.includes('wasser'),
      has: ['riff', 'steg', 'planke', 'leuchtturm', 'bed', ...home].filter((d) => decos.has(d)),
    };
  }, HOME);
  expect(where).toEqual({
    realm: 'wasser',
    worlds: true,
    has: ['riff', 'steg', 'planke', 'leuchtturm', 'bed', ...HOME],
  });
  const drawn = () =>
    expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.riff && !!el.gl3d.views.decos.decos.pfahlhaus; // 3D-Teil da
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
  await drawn();
  expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
  // an die nächste Kokospalme gestellt und hineingelaufen: Kokosnüsse im Korb, die Figur bleibt stehen (W4)
  const palm = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x: px, y: py } = el.state.player;
    const sides = { s: [0, -1], n: [0, 1], e: [-1, 0], w: [1, 0] } as const;
    const palms: [number, number][] = [];
    for (let y = py - 40; y <= py + 40; y++)
      for (let x = px - 40; x <= px + 40; x++) if (el.world.cell(x, y).deco === 'kokospalme') palms.push([x, y]);
    palms.sort((a, b) => Math.hypot(a[0] - px, a[1] - py) - Math.hypot(b[0] - px, b[1] - py));
    const free = (x: number, y: number) => {
      const c = el.world.cell(x, y);
      return !c.solid && !c.deco && c.ground !== 'water';
    };
    for (const [x, y] of palms) {
      const side = Object.entries(sides).find(([, [dx, dy]]) => free(x + dx, y + dy));
      if (!side) continue;
      const [dir, [dx, dy]] = side;
      el.state = { ...el.state, player: { x: x + dx, y: y + dy, dir } };
      el.lift();
      return { x: x + dx, y: y + dy, dir };
    }
    return null;
  });
  expect(palm).not.toBeNull();
  await ticks(page, 3);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), palm!.dir);
  await ticks(page, 3);
  expect(
    await game.evaluate((node) => {
      const { player, basket, fruit } = (node as unknown as Game).state;
      return [player.x, player.y, basket, fruit];
    }),
  ).toEqual([palm!.x, palm!.y, true, 'kokos']);
  await drawn();
  // vor den See, vor den Sockel des Leuchtturms und vor das Riff gestellt: dagegen laufen, die Figur bleibt stehen
  for (const wall of ['water', 'leuchtturm', 'riff'] as const) {
    const spot = await game.evaluate((node, w) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const sides = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ] as const;
      const hit = (c: Cell) => (w === 'water' ? c.ground === 'water' : c.deco === w);
      for (let y = py - 100; y <= py + 100; y++)
        for (let x = px - 100; x <= px + 100; x++) {
          const c = el.world.cell(x, y);
          if (c.solid || c.deco || c.ground === 'water' || el.world.realm(x, y) !== 'wasser') continue;
          const side = sides.find(([dx, dy]) => hit(el.world.cell(x + dx, y + dy)));
          if (side) {
            el.state = { ...el.state, player: { x, y, dir: 's' } };
            el.lift();
            return { x, y, side };
          }
        }
      return null;
    }, wall);
    expect(spot, wall).not.toBeNull();
    await ticks(page, 5);
    await drawn();
    const dir = { '0,1': 's', '1,0': 'e', '-1,0': 'w', '0,-1': 'n' }[spot!.side.join(',')]!;
    for (let i = 0; i < 3; i++) {
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
      await ticks(page, 4);
    }
    const at = await game.evaluate((node) => {
      const { x, y } = (node as unknown as Game).state.player;
      return [x, y];
    });
    expect(at, wall).toEqual([spot!.x, spot!.y]);
  }
  // Wasserbild (W3): ans Ende des langen Stegs, das Bild voll See; Glanz und Schaum (2D) und das Schimmern im Shader (3D)
  // zeichnen über gut zwei Sekunden ohne Fehler (ein Fehler beim Übersetzen des Shaders stünde in `errors`)
  const pier = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x: px, y: py } = el.state.player;
    let [best, at] = [-1, [0, 0]];
    for (let y = py - 100; y <= py + 100; y++)
      for (let x = px - 100; x <= px + 100; x++) {
        const c = el.world.cell(x, y) as Cell & { note?: number };
        const d = Math.hypot(x - px, y - py);
        if (c.deco === 'steg' && ((c.note ?? 0) & 3) === 0 && d > best) [best, at] = [d, [x, y]];
      }
    el.state = { ...el.state, player: { x: at[0]!, y: at[1]!, dir: 's' } };
    el.lift();
    return best > 0;
  });
  expect(pier).toBe(true);
  await ticks(page, 3);
  await drawn();
  await render(page, 5, 500);
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Der Pilzwald (#298 PZ1, Plan docs/games/pilzwelt.md), hinter `PILZ_LIVE`; der Test geht über den Entwickler-Schalter
// `?entwickler=pilze`: Die Figur wacht im Pilzbett am Vorplatz auf, auf dem Moos; Hauptweg und Ringweg aus Erdpfad, der
// Tauteich, der Weltenpilz (seit PZ5 mit Rampe und begehbarem Hut) und der Pilzwall (seit PZ2 Riesenpilze mit Moosbank)
// werden in 2D und 3D ohne Fehler gezeichnet; gegen Tauteich, den Rand des Huts (vom Moos aus zu hoch) und Pilzwall
// bleibt sie stehen; seit PZ3 das Zuhause (Schirmpilz, Tröge aus hohlen Pilzhüten, Erdbeerbüsche), am Erdbeerbusch
// Walderdbeeren in den Korb; seit PZ4 Riesenpilze und kleine Pilze, gegen den Stiel eines Riesenpilzes bleibt sie
// stehen; gespeichert wird nichts. Wie der Test der Wasserwelt darüber
test('Spiel: Welt pilze wird gezeichnet, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { h: number; ground: string; solid: boolean; deco: string | null; region: string };
  type Game = {
    world: { worlds: string[]; realm(x: number, y: number): string; cell(x: number, y: number): Cell };
    state: { player: { x: number; y: number; dir: string }; basket: boolean; fruit?: string };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const HOME = ['schirmpilz', 'huttrog', 'hutschale', 'erdbeerbusch', 'riesenpilz', 'pilzchen']; // PZ3, PZ4
  const game = await openGame(page, { clock: true, dev: 'pilze' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 10);
  const where = await game.evaluate((node, HOME) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    const decos = new Set<string>();
    const grounds = new Set<string>();
    for (let dy = -90; dy <= 90; dy++)
      for (let dx = -90; dx <= 90; dx++) {
        if (el.world.realm(x + dx, y + dy) !== 'pilze') continue;
        const c = el.world.cell(x + dx, y + dy);
        if (c.deco) decos.add(c.deco);
        grounds.add(c.ground);
      }
    return {
      realm: el.world.realm(x, y),
      ground: el.world.cell(x, y).ground,
      worlds: el.world.worlds.includes('pilze'),
      has: ['pilzwall', 'weltenpilz', 'bed', ...HOME].filter((d) => decos.has(d)),
      grounds: ['moss', 'path', 'water'].filter((g) => grounds.has(g)),
    };
  }, HOME);
  expect(where).toEqual({
    realm: 'pilze',
    ground: 'moss',
    worlds: true,
    has: ['pilzwall', 'weltenpilz', 'bed', ...HOME],
    grounds: ['moss', 'path', 'water'],
  });
  const drawn = () =>
    expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d)
            return (
              !!el.gl3d?.views.decos.decos.pilzwall &&
              !!el.gl3d.views.decos.decos.weltenpilz &&
              !!el.gl3d.views.decos.decos.schirmpilz &&
              !!el.gl3d.views.decos.decos.riesenpilz
            ); // 3D-Teil da
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
  await drawn();
  expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
  // an den nächsten Erdbeerbusch gestellt und hineingelaufen: Walderdbeeren im Korb, die Figur bleibt stehen (PZ3)
  const bush = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x: px, y: py } = el.state.player;
    const sides = { s: [0, -1], n: [0, 1], e: [-1, 0], w: [1, 0] } as const;
    const bushes: [number, number][] = [];
    for (let y = py - 40; y <= py + 40; y++)
      for (let x = px - 40; x <= px + 40; x++) if (el.world.cell(x, y).deco === 'erdbeerbusch') bushes.push([x, y]);
    bushes.sort((a, b) => Math.hypot(a[0] - px, a[1] - py) - Math.hypot(b[0] - px, b[1] - py));
    const free = (x: number, y: number) => {
      const c = el.world.cell(x, y);
      return !c.solid && !c.deco && c.ground !== 'water';
    };
    for (const [x, y] of bushes) {
      const side = Object.entries(sides).find(([, [dx, dy]]) => free(x + dx, y + dy));
      if (!side) continue;
      const [dir, [dx, dy]] = side;
      el.state = { ...el.state, player: { x: x + dx, y: y + dy, dir } };
      el.lift();
      return { x: x + dx, y: y + dy, dir };
    }
    return null;
  });
  expect(bush).not.toBeNull();
  await ticks(page, 3);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), bush!.dir);
  await ticks(page, 3);
  expect(
    await game.evaluate((node) => {
      const { player, basket, fruit } = (node as unknown as Game).state;
      return [player.x, player.y, basket, fruit];
    }),
  ).toEqual([bush!.x, bush!.y, true, 'walderdbeeren']);
  await drawn();
  // vor den Tauteich, vor den Hut des Weltenpilzes (auf dem Moos, nicht auf der Rampe) und vor den Pilzwall gestellt:
  // dagegen laufen, die Figur bleibt stehen
  for (const wall of ['water', 'weltenpilz', 'pilzwall', 'riesenpilz'] as const) {
    const spot = await game.evaluate((node, w) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const sides = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ] as const;
      const hit = (c: Cell) => (w === 'water' ? c.ground === 'water' : c.deco === w);
      for (let y = py - 90; y <= py + 90; y++)
        for (let x = px - 90; x <= px + 90; x++) {
          const c = el.world.cell(x, y);
          if (c.solid || c.deco || c.h !== 1 || c.ground === 'water' || el.world.realm(x, y) !== 'pilze') continue;
          const side = sides.find(([dx, dy]) => hit(el.world.cell(x + dx, y + dy)));
          if (side) {
            el.state = { ...el.state, player: { x, y, dir: 's' } };
            el.lift();
            return { x, y, side };
          }
        }
      return null;
    }, wall);
    expect(spot, wall).not.toBeNull();
    await ticks(page, 5);
    await drawn();
    const dir = { '0,1': 's', '1,0': 'e', '-1,0': 'w', '0,-1': 'n' }[spot!.side.join(',')]!;
    for (let i = 0; i < 3; i++) {
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
      await ticks(page, 4);
    }
    const at = await game.evaluate((node) => {
      const { x, y } = (node as unknown as Game).state.player;
      return [x, y];
    });
    expect(at, wall).toEqual([spot!.x, spot!.y]);
  }
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Die acht Tierarten der Wasserwelt (#235 W5: Reiher, Pelikan, Krabbe, Seestern, Zwergflusspferd, Möwe an Land, Seekuh
// und Delfin im See) über den Entwickler-Schalter (`?entwickler=wasser`): je vier der sechs Arten an Land wohnen dort,
// mit Modell aus dem Paket, keins im Wasser; die Schwimmer zeichnet das Paket an ihren festen Stellen (je vier). Auf die
// Plankenbrücke gestellt, ist eine Seekuh im Bild und nach einem Takt getroffen; in den Reiher gelaufen: getroffen, er
// folgt. In 2D und 3D ohne Fehler, gespeichert wird nichts
test(
  'Spiel: die acht Tierarten der Wasserwelt, an Land und im See, treffen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null };
    type Animal = { id: string; species: string; x: number; y: number; realm: string; mode: string };
    type Game = {
      world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string }; animals: Animal[]; met: string[] };
      rides: readonly { id: string; x: number; y: number }[];
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
    };
    const game = await openGame(page, { clock: true, dev: 'wasser' });
    await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    await render(page, 2);
    const census = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mine = el.state.animals.filter((a) => a.realm === 'wasser');
      return {
        kinds: [...new Set(mine.map((a) => a.species))].sort(),
        count: mine.length,
        wet: mine.filter((a) => el.world.cell(a.x, a.y).ground === 'water').length,
      };
    });
    expect(census).toEqual({
      kinds: ['krabbe', 'moewe', 'pelikan', 'reiher', 'seestern', 'zwergflusspferd'],
      count: 24,
      wet: 0,
    });
    // auf die Plankenbrücke: die Seekühe treiben daneben im See, nach einem Takt ist die Seekuh getroffen
    const bridge = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      for (let r = 0; r <= 60; r++)
        for (let y = py - r; y <= py + r; y++)
          for (let x = px - r; x <= px + r; x++)
            if (Math.max(Math.abs(x - px), Math.abs(y - py)) === r && el.world.cell(x, y).deco === 'planke') {
              el.state = { ...el.state, player: { x, y, dir: 'n' } };
              el.lift();
              return [x, y];
            }
      return null;
    });
    expect(bridge).not.toBeNull();
    await render(page, 4);
    const cows = await game.evaluate(
      (node) => (node as unknown as Game).rides.filter((r) => r.id.startsWith('wasser:seekuh:')).length,
    );
    expect(cows).toBeGreaterThan(0);
    // auf das Feld der Brücke, das einer Seekuh am nächsten ist: nach einem Takt ist sie getroffen
    const near = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const cow = el.rides.find((r) => r.id.startsWith('wasser:seekuh:'))!;
      let best: [number, number] | null = null;
      // um ihr Feld gerundet und vier weit: Sie treibt auf ihrem Kreis bis 0,3 Felder neben ihrer Stelle, die Brücke liegt
      // drei Felder daneben (mit `floor` und drei fehlte sie je nach Lage der Welt und Zeitpunkt)
      const [cx, cy] = [Math.round(cow.x), Math.round(cow.y)];
      for (let y = cy - 4; y <= cy + 4; y++)
        for (let x = cx - 4; x <= cx + 4; x++)
          if (
            el.world.cell(x, y).deco === 'planke' &&
            (!best || Math.hypot(x - cow.x, y - cow.y) < Math.hypot(best[0] - cow.x, best[1] - cow.y))
          )
            best = [x, y];
      if (!best) return null;
      el.state = { ...el.state, player: { x: best[0], y: best[1], dir: 'n' } };
      el.lift();
      return best;
    });
    expect(near).not.toBeNull();
    await ticks(page, 3);
    expect(await game.evaluate((node) => (node as unknown as Game).state.met.includes('wasser:seekuh'))).toBe(true);
    // vor den ersten Reiher gestellt und hineingelaufen: getroffen, er folgt
    const heron = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const a = el.state.animals.find((t) => t.id === 'wasser:reiher')!;
      const sides = { s: [0, -1], n: [0, 1], e: [-1, 0], w: [1, 0] } as const;
      const side = Object.entries(sides).find(([, [dx, dy]]) => {
        const c = el.world.cell(a.x + dx, a.y + dy);
        return !c.solid && c.ground !== 'water' && !el.state.animals.some((t) => t.x === a.x + dx && t.y === a.y + dy);
      });
      if (!side) return null;
      const [dir, [dx, dy]] = side;
      el.state = { ...el.state, player: { x: a.x + dx, y: a.y + dy, dir } };
      el.lift();
      return dir;
    });
    expect(heron).not.toBeNull();
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), heron!);
    await ticks(page, 2);
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        return [el.state.met.includes('wasser:reiher'), el.state.animals.find((t) => t.id === 'wasser:reiher')?.mode];
      }),
    ).toEqual([true, 'follow']);
    await render(page, 4);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Die acht Tierarten des Pilzwalds (#298 PZ6: Kristallschnecke, Spitzmaus, Marienkäfer, Rotkehlchen, Kröte,
// Hirschkäfer, Hütchen, Pustling) über den Entwickler-Schalter (`?entwickler=pilze`): je vier wohnen dort, keins im
// Wasser. Vor den ersten Pustling gestellt und hineingelaufen: getroffen, er folgt und zeigt seinen Trick (`greet:<id>`,
// er pustet ein Wölkchen aus vier weichen Bällchen). In 2D und 3D ohne Fehler, gespeichert wird nichts
test('Spiel: die acht Tierarten des Pilzwalds, treffen, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null };
  type Animal = { id: string; species: string; x: number; y: number; realm: string; mode: string };
  type Game = {
    world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
    state: { player: { x: number; y: number; dir: string }; animals: Animal[]; met: string[] };
    hops: Map<string, number>;
    particles: { soft?: object }[];
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
  };
  const game = await openGame(page, { clock: true, dev: 'pilze' });
  await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await render(page, 2);
  const census = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const mine = el.state.animals.filter((a) => a.realm === 'pilze');
    return {
      kinds: [...new Set(mine.map((a) => a.species))].sort(),
      count: mine.length,
      wet: mine.filter((a) => el.world.cell(a.x, a.y).ground === 'water').length,
    };
  });
  expect(census).toEqual({
    kinds: [
      'hirschkaefer',
      'huetchen',
      'kristallschnecke',
      'kroete',
      'marienkaefer',
      'pustling',
      'rotkehlchen',
      'spitzmaus',
    ],
    count: 32,
    wet: 0,
  });
  // vor den ersten Pustling gestellt und hineingelaufen: getroffen, er folgt und zeigt seinen Trick
  const side = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const a = el.state.animals.find((t) => t.id === 'pilze:pustling')!;
    const sides = { s: [0, -1], n: [0, 1], e: [-1, 0], w: [1, 0] } as const;
    const found = Object.entries(sides).find(([, [dx, dy]]) => {
      const c = el.world.cell(a.x + dx, a.y + dy);
      return !c.solid && c.ground !== 'water' && !el.state.animals.some((t) => t.x === a.x + dx && t.y === a.y + dy);
    });
    if (!found) return null;
    const [dir, [dx, dy]] = found;
    el.state = { ...el.state, player: { x: a.x + dx, y: a.y + dy, dir } };
    el.lift();
    return dir;
  });
  expect(side).not.toBeNull();
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), side!);
  await ticks(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      return [
        el.state.met.includes('pilze:pustling'),
        el.state.animals.find((t) => t.id === 'pilze:pustling')?.mode,
        el.hops.has('greet:pilze:pustling'),
        el.particles.filter((p) => p.soft).length, // das Wölkchen: vier weiche Bällchen (`cloudlet`)
      ];
    }),
  ).toEqual([true, 'follow', true, 4]);
  await render(page, 4);
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Das Gezeitenbecken der Wasserwelt (#235 W6), über den Entwickler-Schalter (`?entwickler=wasser`): Seestern und Krabbe
// (schon getroffen) stehen drei Felder neben einem Becken; läuft die Figur hinein, nennt das Ereignis `wasserort` beide in
// `greets`, und die Komponente legt ihre Trick-Haltung auf sie (`greet:<id>`); Antwort und Trick spielen keinen Ton (nur
// Glitzi meldet das Becken beim ersten Mal als gefunden, das ist ein eigenes Ereignis)
test('Spiel: Gezeitenbecken der Wasserwelt, Seestern und Krabbe zeigen still ihren Trick', async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; note?: number };
  type Animal = { id: string; species: string; x: number; y: number };
  type Game = {
    world: { cell(x: number, y: number): Cell; homes: { wasser: { bed: [number, number] } } };
    state: { player: { x: number; y: number; dir: string }; animals: Animal[]; met: string[] };
    hops: Map<string, number>;
    sfx: { score(notes: unknown[]): void };
    notes?: number;
    events?: { type: string; ort?: string; greets?: string[]; notes?: number }[];
    chore(e: { type: string; ort?: string; greets?: string[] }, now: number): void;
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
  };
  const game = await openGame(page, { clock: true, dev: 'wasser' });
  await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  const ids = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.wasser.bed;
    const free = (x: number, y: number) => {
      const c = el.world.cell(x, y);
      return !c.solid && !c.deco && c.ground !== 'water';
    };
    for (let y = by - 80; y <= by + 80; y++)
      for (let x = bx - 80; x <= bx + 80; x++) {
        const c = el.world.cell(x, y);
        if (c.deco !== 'flachwasser' || c.note !== 0 || !free(x, y + 1)) continue;
        // Seestern und Krabbe drei Felder neben dem Becken, schon getroffen (kein Ton beim Treffen)
        const spots = [
          [x - 3, y + 1],
          [x + 3, y + 1],
          [x - 3, y + 2],
          [x + 3, y + 2],
        ].filter(([a, b]) => free(a!, b!));
        const star = el.state.animals.find((a) => a.species === 'seestern');
        const crab = el.state.animals.find((a) => a.species === 'krabbe');
        if (spots.length < 2 || !star || !crab) continue;
        const moved = new Map([
          [star.id, spots[0]!],
          [crab.id, spots[1]!],
        ]);
        el.state = {
          ...el.state,
          animals: el.state.animals
            .filter((a) => moved.has(a.id) || Math.hypot(a.x - x, a.y - y) > 8)
            .map((a) => (moved.has(a.id) ? { ...a, x: moved.get(a.id)![0]!, y: moved.get(a.id)![1]! } : a)),
          met: [...new Set([...el.state.met, star.id, crab.id])],
          player: { x, y: y + 1, dir: 'n' },
        };
        el.lift();
        return [star.id, crab.id];
      }
    return null;
  });
  expect(ids).not.toBeNull();
  await ticks(page, 3);
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [score, chore] = [el.sfx.score.bind(el.sfx), el.chore.bind(el)];
    el.notes = 0;
    el.events = [];
    el.sfx.score = (n) => {
      el.notes! += n.length;
      score(n);
    };
    el.chore = (e, now) => {
      const before = el.notes!;
      chore(e, now);
      el.events!.push({ ...e, notes: el.notes! - before });
    };
    el.apply({ type: 'move', dir: 'n', fresh: true });
  });
  await ticks(page, 3);
  const seen = await game.evaluate((node, ids) => {
    const el = node as unknown as Game;
    const pool = el.events!.find((e) => e.type === 'wasserort' && e.ort === 'becken');
    return { greets: pool?.greets, poses: ids.map((id) => el.hops.has(`greet:${id}`)), notes: pool?.notes };
  }, ids!);
  expect(seen).toEqual({ greets: ids, poses: [true, true], notes: 0 });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Die Pyramide von innen (#234 P3b, Bau-Notiz docs/games/pyramide-innen.md), hinter `PYRAMIDE_LIVE`; der Test geht über
// den Entwickler-Schalter `?entwickler=sand&innen=1`: Pakete von Wüste und Pyramide (`welt-pyramide`, noch ohne eigene
// Ansicht in 2D und 3D) kommen, die Figur wacht in der Bettkammer auf, die Halle wird in 2D und 3D ohne Fehler gezeichnet,
// drinnen gilt das Licht der Wüste; gespeichert wird nichts
test('Spiel: Pyramide von innen wird gezeichnet, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Game = {
    world: {
      worlds: string[];
      realm(x: number, y: number): string;
      climate(x: number, y: number): { id: string };
      homes: Record<string, { bed: [number, number] }>;
    };
    state: { player: { x: number; y: number } };
    apply(cmd: { type: 'move'; dir: string }): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'sand&innen=1' });
  const webgl = await expectView(page);
  const where = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    const [bx, by] = el.world.homes.pyramide!.bed;
    return {
      worlds: el.world.worlds.includes('pyramide'),
      realm: el.world.realm(x, y),
      light: el.world.climate(x, y).id,
      bed: Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 1, // im Bett der Kammer oder gleich daneben
    };
  });
  expect(where).toEqual({ worlds: true, realm: 'pyramide', light: 'sand', bed: true });
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.views.decos.decos.sandberg; // 3D: der 3D-Teil der Wüste ist da, die Halle steht darin
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    })
    .toBe(true);
  expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Garten oben (#255 X1b, Plan docs/games/garten-oben.md), hinter `GARTEN_LIVE`; der Test geht über den Entwickler-Schalter
// `?entwickler=hoehle&innen=1`: Pakete von Grotte und Garten (`welt-garten`) kommen, die Figur wacht im Höhlenbett auf
// (der Garten hat kein Bett drinnen), die Tür ist wach. Vom Platz vor der Wurzeltreppe hinein: drinnen der Wurzeltunnel
// an der Stelle weit weg, in 2D und 3D ohne Fehler gezeichnet, mit dem Licht der Grotte; der goldene Raus-Knopf bringt
// die Figur mit einem Tippen zurück vor die Tür; gespeichert wird nichts. Seit Schritt c (#255 X1c) geht es über jede
// Wurzeltreppe (`U`, `V`, je 2 breit, in beiden Zonen) in die nächste Zone, Moosstufen und Glashaus zeichnen ohne Fehler.
// Seit Schritt d (#255 X1d) auch `W` in den Garten im Lichtschacht, und Toks Korb-Aufzug am Rand des Gartens bringt
// Jonas mit langem Abblenden hinab vor die Tür am Höhlenbett
test(
  'Spiel: Garten oben, durch die Wurzeltreppe hinein, über die Treppen hinauf und mit Raus zurück, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Way = {
      porch: [number, number][];
      landing: [number, number][];
      stairs: Map<string, { to: [number, number]; dir: string }>;
    };
    type Game = {
      world: {
        worlds: string[];
        realm(x: number, y: number): string;
        climate(x: number, y: number): { id: string };
        homes: Record<string, { bed: [number, number] }>;
        insides: Map<string, Way>;
      };
      state: { player: { x: number; y: number; dir: string } };
      apply(cmd: { type: string; dir?: string }): void;
      r3d: unknown;
      gl3d: { within: unknown } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'hoehle&innen=1' });
    const webgl = await expectView(page);
    const where = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const [bx, by] = el.world.homes.hoehle!.bed;
      return {
        worlds: el.world.worlds.includes('garten'),
        realm: el.world.realm(x, y),
        home: el.world.homes.garten === el.world.homes.hoehle, // kein Bett drinnen: das Höhlenbett
        bed: Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 1,
      };
    });
    expect(where).toEqual({ worlds: true, realm: 'hoehle', home: true, bed: true });
    const raus = page.getByRole('button', { name: 'Raus' });
    await expect(raus).toBeHidden();
    const inside = await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.apply({ type: 'move', dir: 's' }); // aufwachen
      const [px, py] = el.world.insides.get('garten')!.porch[0]!;
      el.state = { ...el.state, player: { x: px, y: py, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' }); // gegen die wache Wurzeltreppe: hinein
      const { x, y } = el.state.player;
      return { realm: el.world.realm(x, y), light: el.world.climate(x, y).id };
    });
    expect(inside).toEqual({ realm: 'garten', light: 'hoehle' });
    await ticks(page, 10);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.within; // 3D: die eigene Ansicht drinnen zeichnet
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // jede Wurzeltreppe: vom Absatz davor auf sie treten, an der Ankunft in der anderen Zone stehen (Schritt c)
    const stairs = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('garten')!;
      const out: { realm: string; there: boolean }[] = [];
      for (const [k, v] of way.stairs) {
        const [sx, sy] = k.split(',').map(Number) as [number, number];
        const front = [...way.stairs.values()].find((o) => Math.abs(o.to[0] - sx) + Math.abs(o.to[1] - sy) === 1);
        if (!front) continue;
        const [fx, fy] = front.to;
        const dir = fx < sx ? 'e' : fx > sx ? 'w' : fy < sy ? 's' : 'n';
        el.state = { ...el.state, player: { x: fx, y: fy, dir } };
        // über die Schulter heißt der Pfeil nach oben „vor“ (in Blickrichtung), von oben die Himmelsrichtung
        el.apply({ type: 'move', dir: el.r3d ? 'n' : dir });
        const { x, y } = el.state.player;
        out.push({ realm: el.world.realm(x, y), there: x === v.to[0] && y === v.to[1] });
      }
      return out;
    });
    expect(stairs).toHaveLength(12);
    expect(stairs.every((r) => r.realm === 'garten' && r.there)).toBe(true);
    // oben im Glashaus (die letzte Ankunft): zeichnet ohne Fehler
    await ticks(page, 10);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.within;
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
    await expect(raus).toBeVisible();
    await raus.dispatchEvent('pointerdown');
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('garten')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(out).toEqual({ realm: 'hoehle', porch: true });
    // der Geheimweg (Schritt d): vor Toks Korb im Garten (in jedem Seed an derselben Stelle weit weg, Nische nach Osten)
    // hineintreten, der Korb sinkt, Jonas steht vor der Tür am Höhlenbett
    const korb = await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, player: { x: 1081, y: -60, dir: 'e' } };
      const before = el.world.realm(1082, -60);
      el.apply({ type: 'move', dir: el.r3d ? 'n' : 'e' });
      const { x, y } = el.state.player;
      return {
        before,
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('garten')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(korb).toEqual({ before: 'garten', realm: 'hoehle', porch: true });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Eisgrotte (#255 X3b, Plan docs/games/eisgrotte.md), hinter `EISGROTTE_LIVE`; der Test geht über den Entwickler-Schalter
// `?entwickler=eis&innen=1`: Pakete von Eis-Welt und Eisgrotte (`welt-eisgrotte`) kommen, die Figur wacht im Schneebett
// der Iglu-Bettkammer auf (das Bett steht drinnen), der Spalt im Eisfall ist wach. Drinnen zeichnet der Eisgang in 2D und
// 3D ohne Fehler; ein Eiskrümel antwortet, wenn Jonas hineinläuft; seit Schritt c (#255 X3c) über jede Eistreppe (`U`,
// `V`, je 2 breit, in beiden Zonen) in die nächste Zone, Halle und See zeichnen ohne Fehler; der goldene Raus-Knopf
// bringt die Figur mit einem Tippen vor den Spalt im Tal der Eis-Welt, und vom Becken davor geht es wieder hinein;
// gespeichert wird nichts
test(
  'Spiel: Eisgrotte, im Iglubett aufwachen, Krümel, Eistreppen, Raus und durch den Spalt wieder hinein, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Way = {
      porch: [number, number][];
      landing: [number, number][];
      outward: string;
      stairs: Map<string, { to: [number, number] }>;
    };
    type Game = {
      world: {
        worlds: string[];
        realm(x: number, y: number): string;
        homes: Record<string, { bed: [number, number] }>;
        insides: Map<string, Way>;
      };
      state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown> };
      apply(cmd: { type: string; dir?: string }): void;
      r3d: unknown;
      gl3d: { within: unknown } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'eis&innen=1' });
    const webgl = await expectView(page);
    const where = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const [bx, by] = el.world.homes.eisgrotte!.bed;
      return {
        worlds: el.world.worlds.includes('eisgrotte'),
        realm: el.world.realm(x, y),
        bed: Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 1,
      };
    });
    expect(where).toEqual({ worlds: true, realm: 'eisgrotte', bed: true });
    const raus = page.getByRole('button', { name: 'Raus' });
    await expect(raus).toBeHidden(); // die Figur schläft im Iglubett
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await expect(raus).toBeVisible();
    await ticks(page, 10);
    const drawn = async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.within; // 3D: die eigene Ansicht drinnen zeichnet
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    };
    await expect.poll(drawn).toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // in den großen Krümel der Krümel-Kammer laufen (an der Stelle weit weg in jedem Seed gleich, Plan 10, 3): er antwortet
    const said = await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, player: { x: 1272, y: -31, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' });
      const own = el.state.packs.eisgrotte as { wesen?: { said?: Record<string, number> } } | undefined;
      return { stay: el.state.player.y === -31, said: Object.keys(own?.wesen?.said ?? {}) };
    });
    expect(said).toEqual({ stay: true, said: ['kruemel-gross'] });
    // jede Eistreppe: vom Absatz davor auf sie treten, an der Ankunft in der anderen Zone stehen (Schritt c, seit d auch W)
    const stairs = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('eisgrotte')!;
      const out: { realm: string; there: boolean }[] = [];
      for (const [k, v] of way.stairs) {
        const [sx, sy] = k.split(',').map(Number) as [number, number];
        const front = [...way.stairs.values()].find((o) => Math.abs(o.to[0] - sx) + Math.abs(o.to[1] - sy) === 1);
        if (!front) continue;
        const [fx, fy] = front.to;
        const dir = fx < sx ? 'e' : fx > sx ? 'w' : fy < sy ? 's' : 'n';
        el.state = { ...el.state, player: { x: fx, y: fy, dir } };
        // über die Schulter heißt der Pfeil nach oben „vor“ (in Blickrichtung), von oben die Himmelsrichtung
        el.apply({ type: 'move', dir: el.r3d ? 'n' : dir });
        const { x, y } = el.state.player;
        out.push({ realm: el.world.realm(x, y), there: x === v.to[0] && y === v.to[1] });
      }
      return out;
    });
    expect(stairs).toHaveLength(12);
    expect(stairs.every((r) => r.realm === 'eisgrotte' && r.there)).toBe(true);
    // in einer der tieferen Zonen (die letzte Ankunft): zeichnet ohne Fehler
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    await raus.dispatchEvent('pointerdown');
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('eisgrotte')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(out).toEqual({ realm: 'eis', porch: true });
    // vom Becken vor dem Spalt wieder hinein (der Spalt ist wach): erst ist das Abblenden vorbei (die Test-Uhr geht 1 s
    // vor); in 3D blinzelt die Ansicht draußen zurück zur Front (der Schritt kommt dann nach 300 ms), darum wird gewartet
    await ticks(page, 10);
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('eisgrotte')!;
      const [px, py] = way.porch[0]!;
      // zum Spalt hin: gegen den Blick hinaus (`inward` ist der Blick drinnen nach der Ankunft)
      const into = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[way.outward as 'n' | 's' | 'e' | 'w'];
      el.state = { ...el.state, player: { x: px, y: py, dir: into } };
      el.apply({ type: 'move', dir: into }); // draußen gelten die Himmelsrichtungen, auch in 3D
    });
    await expect
      .poll(() =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const { x, y } = el.state.player;
          const way = el.world.insides.get('eisgrotte')!;
          return { realm: el.world.realm(x, y), landing: way.landing.some(([a, b]) => a === x && b === y) };
        }),
      )
      .toEqual({ realm: 'eisgrotte', landing: true });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Glutküche (#255 X4b, Plan docs/games/glutkueche.md), hinter `GLUTKUECHE_LIVE`; der Test geht über den
// Entwickler-Schalter `?entwickler=lava&innen=1`: Pakete von Lava-Welt und Glutküche (`welt-glutkueche`) kommen, die Figur
// wacht in Oma Glimms Ofenbett in der Gästestube auf (das Bett steht drinnen), die Ofenklappe am Kochtopfberg ist wach.
// Drinnen zeichnet der warme Gang in 2D und 3D ohne Fehler; ein Fünkchen antwortet, wenn Jonas hineinläuft; seit
// Schritt c (#255 X4c) über jede Treppe (`U`, `V`, seit Schritt d auch `W`, je 2 breit, in beiden Zonen) in die nächste
// Zone, Backstube, Saal und Küchenhalle zeichnen ohne Fehler; seit Schritt d (#255 X4d) kommen Beeren vom goldenen
// Kochplatz in den Kessel; der goldene Raus-Knopf bringt die Figur mit einem Tippen auf die Platten vor der Klappe in der
// Lava-Welt, und von dort geht es wieder hinein; gespeichert wird nichts
test(
  'Spiel: Glutküche, im Ofenbett aufwachen, Fünkchen, Treppen, Raus und durch die Ofenklappe wieder hinein, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Way = {
      porch: [number, number][];
      inner: [number, number][];
      landing: [number, number][];
      outward: string;
      stairs: Map<string, { to: [number, number] }>;
    };
    type Game = {
      world: {
        worlds: string[];
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; ground: string; h: number };
        homes: Record<string, { bed: [number, number] }>;
        insides: Map<string, Way>;
      };
      state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown> };
      apply(cmd: { type: string; dir?: string }): void;
      r3d: unknown;
      gl3d: { within: unknown } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'lava&innen=1' });
    const webgl = await expectView(page);
    const where = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const [bx, by] = el.world.homes.glutkueche!.bed;
      const way = el.world.insides.get('glutkueche')!;
      return {
        worlds: el.world.worlds.includes('glutkueche'),
        realm: el.world.realm(x, y),
        bed: Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 1,
        stairs: way.stairs.size, // U, V und seit Schritt d W offen (je 2 Felder in beiden Zonen)
        plates: way.porch.every(([px, py]) => {
          const c = el.world.cell(px, py);
          return !c.solid && c.ground === 'basalt' && c.h === 0;
        }),
      };
    });
    expect(where).toEqual({ worlds: true, realm: 'glutkueche', bed: true, stairs: 12, plates: true });
    const raus = page.getByRole('button', { name: 'Raus' });
    await expect(raus).toBeHidden(); // die Figur schläft im Ofenbett
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await expect(raus).toBeVisible();
    await ticks(page, 10);
    const drawn = async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.within; // 3D: die eigene Ansicht drinnen zeichnet
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    };
    await expect.poll(drawn).toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // in das erste Fünkchen der Gästestube laufen (Plan 22, 20; die Tür drinnen liegt im Plan bei 15, 28): es antwortet
    const said = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('glutkueche')!.inner[0]!;
      const [x, y] = [ix + 22 - 15, iy + 21 - 28];
      el.state = { ...el.state, player: { x, y, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' });
      const own = el.state.packs.glutkueche as { wesen?: { said?: Record<string, number> } } | undefined;
      return { stay: el.state.player.y === y, said: Object.keys(own?.wesen?.said ?? {}) };
    });
    expect(said).toEqual({ stay: true, said: ['fuenkchen-1'] });
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    // jede Treppe: vom Absatz davor auf sie treten, an der Ankunft in der anderen Zone stehen (Schritt c)
    const stairs = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('glutkueche')!;
      const out: { realm: string; there: boolean }[] = [];
      for (const [k, v] of way.stairs) {
        const [sx, sy] = k.split(',').map(Number) as [number, number];
        const front = [...way.stairs.values()].find((o) => Math.abs(o.to[0] - sx) + Math.abs(o.to[1] - sy) === 1);
        if (!front) continue;
        const [fx, fy] = front.to;
        const dir = fx < sx ? 'e' : fx > sx ? 'w' : fy < sy ? 's' : 'n';
        el.state = { ...el.state, player: { x: fx, y: fy, dir } };
        // über die Schulter heißt der Pfeil nach oben „vor“ (in Blickrichtung), von oben die Himmelsrichtung
        el.apply({ type: 'move', dir: el.r3d ? 'n' : dir });
        const { x, y } = el.state.player;
        out.push({ realm: el.world.realm(x, y), there: x === v.to[0] && y === v.to[1] });
      }
      return out;
    });
    expect(stairs).toHaveLength(12);
    expect(stairs.every((r) => r.realm === 'glutkueche' && r.there)).toBe(true);
    // in einer der tieferen Zonen (die letzte Ankunft): zeichnet ohne Fehler
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    // Schritt d: am goldenen Kochplatz (Plan der Halle 22, 4; die Tür drinnen liegt im Plan des warmen Gangs bei 15, 28)
    // mit Beeren in der Hand in den Kessel: Die Suppe hat sie, die Hand ist leer, es zeichnet ohne Fehler
    const kocht = await game.evaluate((node) => {
      const el = node as unknown as Game & { state: { thing?: string } };
      const i = el.world.insides.get('glutkueche')!.inner[0]!;
      el.state = { ...el.state, thing: 'glutkueche:beeren', player: { x: i[0] + 51, y: i[1] - 57, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' });
      const own = el.state.packs.glutkueche as { geschichte?: { kessel?: string[] } } | undefined;
      return { kessel: own?.geschichte?.kessel ?? [], hand: el.state.thing ?? null };
    });
    expect(kocht).toEqual({ kessel: ['beeren'], hand: null });
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    await raus.dispatchEvent('pointerdown');
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('glutkueche')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(out).toEqual({ realm: 'lava', porch: true });
    // von den Platten vor der Klappe wieder hinein (die Klappe ist wach): erst ist das Abblenden vorbei (die Test-Uhr geht
    // 1 s vor); in 3D blinzelt die Ansicht draußen zurück zur Front (der Schritt kommt dann nach 300 ms), darum wird gewartet
    await ticks(page, 10);
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('glutkueche')!;
      const [px, py] = way.porch[0]!;
      const into = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[way.outward as 'n' | 's' | 'e' | 'w'];
      el.state = { ...el.state, player: { x: px, y: py, dir: into } };
      el.apply({ type: 'move', dir: into }); // draußen gelten die Himmelsrichtungen, auch in 3D
    });
    await expect
      .poll(() =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const { x, y } = el.state.player;
          const way = el.world.insides.get('glutkueche')!;
          return { realm: el.world.realm(x, y), landing: way.landing.some(([a, b]) => a === x && b === y) };
        }),
      )
      .toEqual({ realm: 'glutkueche', landing: true });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Wolkenschloss (#255 X5b, X5c, X5d, Plan docs/games/wolkenschloss.md), hinter `WOLKENSCHLOSS_LIVE`; der Test geht über den
// Entwickler-Schalter `?entwickler=wolken&innen=1`: Pakete von Wolkenwelt und Wolkenschloss (`welt-wolkenschloss`) kommen,
// die Figur wacht seit Schritt c im Himmelbett im Hof auf, das Aufzug-Wölkchen am Rand der Kuschelwolke ist wach. Vom
// Boden davor hinein: Die Wolkenwege zeichnen in 2D und 3D ohne Fehler, an der ersten goldenen Kante geradeaus über die
// Lücke (der Bogen hält die Figur fest, danach steht sie drüben), das Pendel-Wölkchen trägt über die zweite Lücke; seit
// Schritt c über jede offene Treppe (Tor in den Hof, Wendeltreppe in die Türme, seit Schritt d die Treppe in den
// Glockensaal), und Hof und Türme zeichnen ohne Fehler; seit Schritt d die Feder im Hof aufheben und auf das Kissen unter
// der ersten Glocke tragen (sie hängt dort, die Hand ist leer), der Glockensaal zeichnet ohne Fehler;
// der goldene Raus-Knopf bringt sie mit einem Tippen vor das Wölkchen; gespeichert wird nichts
test(
  'Spiel: Wolkenschloss, hinein, Sprung, Pendel-Wölkchen, Hof und Türme, Feder zur Glocke, Raus, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Way = { porch: [number, number][]; inner: [number, number][]; landing: [number, number][]; outward: string };
    type Game = {
      world: {
        worlds: string[];
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; ground: string; h: number; deco: string | null };
        homes: Record<string, { bed: [number, number] }>;
        insides: Map<string, Way>;
      };
      state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown>; tick: number };
      apply(cmd: { type: string; dir?: string }): void;
      r3d: unknown;
      gl3d: { within: unknown } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wolken&innen=1' });
    const webgl = await expectView(page);
    const where = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('wolkenschloss')!;
      return {
        worlds: el.world.worlds.includes('wolkenschloss'),
        realm: el.world.realm(el.state.player.x, el.state.player.y),
        puff: way.porch.every(([px, py]) => !el.world.cell(px, py).solid),
      };
    });
    expect(where).toEqual({ worlds: true, realm: 'wolkenschloss', puff: true }); // seit Schritt c im Himmelbett
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    // vom Boden vor dem Aufzug-Wölkchen hinein (es ist wach)
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('wolkenschloss')!;
      const [px, py] = way.porch[0]!;
      const into = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[way.outward as 'n' | 's' | 'e' | 'w'];
      el.state = { ...el.state, player: { x: px, y: py, dir: into } };
      el.apply({ type: 'move', dir: into }); // draußen gelten die Himmelsrichtungen, auch in 3D
    });
    await expect
      .poll(() =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const { x, y } = el.state.player;
          const way = el.world.insides.get('wolkenschloss')!;
          return { realm: el.world.realm(x, y), landing: way.landing.some(([a, b]) => a === x && b === y) };
        }),
      )
      .toEqual({ realm: 'wolkenschloss', landing: true });
    const raus = page.getByRole('button', { name: 'Raus' });
    await expect(raus).toBeVisible();
    const drawn = async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.within; // 3D: die eigene Ansicht drinnen zeichnet
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    };
    await expect.poll(drawn).toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // an die erste goldene Kante (Plan 13, 20; die Tür drinnen liegt im Plan bei 13, 29), geradeaus springen: drüben
    // (13, 17), 3 Felder weiter nach Norden; über die Schulter heißt der Pfeil nach oben „vor“
    const hop = async (dx: number, dy: number) =>
      game.evaluate(
        (node, [ddx, ddy]) => {
          const el = node as unknown as Game;
          const [ix, iy] = el.world.insides.get('wolkenschloss')!.inner[0]!;
          el.state = { ...el.state, player: { x: ix + ddx, y: iy + ddy, dir: 'n' } };
          el.apply({ type: 'move', dir: 'n' });
          return el.state.player.y - (iy + ddy);
        },
        [dx, dy] as const,
      );
    expect(await hop(0, -9)).toBe(-3);
    await ticks(page, 3); // mitten im Bogen
    await expect.poll(drawn).toBe(true);
    await ticks(page, 10);
    // das Pendel-Wölkchen an der zweiten Lücke (Plan 10, 11 nach 10, 8)
    expect(await hop(-3, -18)).toBe(-3);
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    await ticks(page, 30);
    // seit Schritt c: über jede offene Treppe (je Feld vom Absatz davor hinein), danach steht die Figur am Absatz drüben
    type Stairs = { stairs: Map<string, { to: [number, number]; dir: string }> };
    const stairs = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('wolkenschloss')! as unknown as Stairs;
      return [...way.stairs.keys()];
    });
    expect(stairs).toHaveLength(12);
    for (const k of stairs) {
      const ok = await game.evaluate((node, k) => {
        const el = node as unknown as Game;
        const way = el.world.insides.get('wolkenschloss')! as unknown as Stairs;
        const [x, y] = k.split(',').map(Number) as [number, number];
        const step = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
        for (const [d, [dx, dy]] of Object.entries(step)) {
          const [fx, fy] = [x - dx, y - dy];
          const c = el.world.cell(fx, fy);
          if (c.solid || el.world.realm(fx, fy) !== 'wolkenschloss' || way.stairs.has(`${fx},${fy}`)) continue;
          el.state = { ...el.state, player: { x: fx, y: fy, dir: d } };
          el.apply({ type: 'move', dir: el.r3d ? 'n' : d }); // über die Schulter heißt der Pfeil nach oben „vor“
          const to = way.stairs.get(k)!.to;
          return el.state.player.x === to[0] && el.state.player.y === to[1];
        }
        return false;
      }, k);
      expect(ok, k).toBe(true);
      await ticks(page, 6);
    }
    await expect.poll(drawn).toBe(true);
    // seit Schritt d: die Feder im Hof (Plan des Hofs 6, 20, von der Tür drinnen 24 nach Osten, 14 nach Norden) aufheben,
    // auf das Kissen unter der ersten Glocke tragen (von der Tür 44 nach Osten, 58 nach Norden); dazwischen nur hinstellen
    const step = async (dx: number, dy: number) => {
      await game.evaluate(
        (node, [ddx, ddy]) => {
          const el = node as unknown as Game;
          const [ix, iy] = el.world.insides.get('wolkenschloss')!.inner[0]!;
          el.state = { ...el.state, player: { x: ix + ddx, y: iy + ddy + 1, dir: 'n' } };
          el.apply({ type: 'move', dir: 'n' }); // über die Schulter heißt der Pfeil nach oben „vor“
        },
        [dx, dy] as const,
      );
      await ticks(page, 3); // die Geschichte rechnet im Takt
      return game.evaluate((node) => {
        const el = node as unknown as Game & { state: { thing?: string } };
        const ws = el.state.packs.wolkenschloss as { geschichte?: { glocken?: Record<string, string> } } | undefined;
        return { thing: el.state.thing ?? null, glocken: ws?.geschichte?.glocken ?? {} };
      });
    };
    expect((await step(24, -14)).thing).toBe('wolkenschloss:feder-hof');
    await ticks(page, 6);
    expect(await step(44, -58)).toEqual({ thing: null, glocken: { 'glocke-1': 'hof' } });
    await ticks(page, 20);
    await expect.poll(drawn).toBe(true);
    await raus.dispatchEvent('pointerdown');
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('wolkenschloss')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(out).toEqual({ realm: 'wolken', porch: true });
    await ticks(page, 10);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Biberbau (#255 X6b, Plan docs/games/biberbau.md), hinter `BIBERBAU_LIVE`; der Test geht über den Entwickler-Schalter
// `?entwickler=wald&innen=1`: Pakete von Wald-Welt und Biberbau (`welt-biberbau`) kommen, die Figur wacht im Blätterbett
// in der warmen Nische auf (das Bett steht drinnen), der runde Eingang am Ufer vor der Biberburg ist wach. Drinnen
// zeichnet der Dammtunnel in 2D und 3D ohne Fehler; ein Moospuschel antwortet, wenn Jonas hineinläuft; seit Schritt c
// (#255 X6c) über jede Rampe (`U`, `V`, je 2 breit, in beiden Zonen) in die nächste Zone, Vorrat und Werkstatt und der
// Teichfenster-Gang zeichnen ohne Fehler; seit Schritt d (#255 X6d) auch über `W` in den Wohnkessel, dort durch die
// Hintertür (sie schwingt auf, dann hindurch) zurück in den Raum am Eingang; der goldene Raus-Knopf bringt die Figur mit
// einem Tippen ans Ufer vor den Eingang in der Wald-Welt; seit Schritt e (#255 X6e) dort die Damm-Aufgabe (Haufen, über
// den Damm, alle Lücken zu), und von dort geht es wieder hinein; gespeichert wird nichts
test(
  'Spiel: Biberbau, im Blätterbett aufwachen, Moospuschel, Rampen, Raus und durch den runden Eingang wieder hinein, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Way = {
      porch: [number, number][];
      inner: [number, number][];
      landing: [number, number][];
      outward: string;
      stairs: Map<string, { to: [number, number] }>;
    };
    type Game = {
      world: {
        worlds: string[];
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; ground: string; h: number };
        homes: Record<string, { bed: [number, number] }>;
        insides: Map<string, Way>;
      };
      state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown>; thing?: string };
      apply(cmd: { type: string; dir?: string }): void;
      rides: { id: string; key: string; x: number; y: number }[];
      r3d: unknown;
      gl3d: { within: unknown } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wald&innen=1' });
    const webgl = await expectView(page);
    const where = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const [bx, by] = el.world.homes.biberbau!.bed;
      const way = el.world.insides.get('biberbau')!;
      return {
        worlds: el.world.worlds.includes('biberbau'),
        realm: el.world.realm(x, y),
        bed: Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 1,
        stairs: way.stairs.size, // U, V und W offen (je 2 Felder in beiden Zonen)
        shore: way.porch.every(([px, py]) => {
          const c = el.world.cell(px, py);
          return !c.solid && el.world.realm(px, py) === 'wald';
        }),
      };
    });
    expect(where).toEqual({ worlds: true, realm: 'biberbau', bed: true, stairs: 12, shore: true });
    const raus = page.getByRole('button', { name: 'Raus' });
    await expect(raus).toBeHidden(); // die Figur schläft im Blätterbett
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await expect(raus).toBeVisible();
    await ticks(page, 10);
    const drawn = async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.within; // 3D: die eigene Ansicht drinnen zeichnet
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    };
    await expect.poll(drawn).toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // in das erste Moospuschel der Nische laufen (Plan 15, 27; die Tür drinnen liegt im Plan bei 12, 31): es antwortet
    const said = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('biberbau')!.inner[0]!;
      const [x, y] = [ix + 15 - 12, iy + 28 - 31];
      el.state = { ...el.state, player: { x, y, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' });
      const own = el.state.packs.biberbau as { wesen?: { said?: Record<string, number> } } | undefined;
      return { stay: el.state.player.y === y, said: Object.keys(own?.wesen?.said ?? {}) };
    });
    expect(said).toEqual({ stay: true, said: ['moospuschel-1'] });
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    // jede Rampe: vom Absatz davor auf sie treten, an der Ankunft in der anderen Zone stehen (Schritt c)
    const stairs = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('biberbau')!;
      const out: { realm: string; there: boolean }[] = [];
      for (const [k, v] of way.stairs) {
        const [sx, sy] = k.split(',').map(Number) as [number, number];
        const front = [...way.stairs.values()].find((o) => Math.abs(o.to[0] - sx) + Math.abs(o.to[1] - sy) === 1);
        if (!front) continue;
        const [fx, fy] = front.to;
        const dir = fx < sx ? 'e' : fx > sx ? 'w' : fy < sy ? 's' : 'n';
        el.state = { ...el.state, player: { x: fx, y: fy, dir } };
        // über die Schulter heißt der Pfeil nach oben „vor“ (in Blickrichtung), von oben die Himmelsrichtung
        el.apply({ type: 'move', dir: el.r3d ? 'n' : dir });
        const { x, y } = el.state.player;
        out.push({ realm: el.world.realm(x, y), there: x === v.to[0] && y === v.to[1] });
      }
      return out;
    });
    expect(stairs).toHaveLength(12);
    expect(stairs.every((r) => r.realm === 'biberbau' && r.there)).toBe(true);
    // in einer der Zonen (die letzte Ankunft): zeichnet ohne Fehler
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    // im Wohnkessel vor die Hintertür (Plan des Wohnkessels 4, 17, die Tür in der Westwand), hinein: sie schwingt auf;
    // nach dem Aufschwingen hindurch in den Raum am Eingang (Schritt d). Der Wohnkessel liegt in jedem Seed gleich im
    // Platz weit weg: von der Tür drinnen (Plan des Dammtunnels 12, 31) aus 26 Felder nach Osten und 53 nach Norden
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('biberbau')!.inner[0]!;
      el.state = { ...el.state, player: { x: ix + 26, y: iy - 53, dir: 'w' } };
      el.apply({ type: 'move', dir: el.r3d ? 'n' : 'w' });
    });
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    await ticks(page, 10);
    const back = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('biberbau')!.inner[0]!;
      const open = Object.keys(
        (el.state.packs.biberbau as { geheim?: Record<string, number> } | undefined)?.geheim ?? {},
      );
      el.state = { ...el.state, player: { x: ix + 26, y: iy - 53, dir: 'w' } };
      el.apply({ type: 'move', dir: el.r3d ? 'n' : 'w' });
      return {
        open,
        dx: el.state.player.x - ix,
        dy: el.state.player.y - iy,
        realm: el.world.realm(el.state.player.x, el.state.player.y),
      };
    });
    // drüben vor dem Ende der Röhre (Plan des Dammtunnels 6, 30): 6 Felder westlich der Tür drinnen, eins nördlich
    expect(back).toEqual({ open: ['hintertuer'], dx: -6, dy: -1, realm: 'biberbau' });
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    await raus.dispatchEvent('pointerdown');
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('biberbau')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(out).toEqual({ realm: 'wald', porch: true });
    // draußen die Damm-Aufgabe (Schritt e, worlds/wald/mitwachsen-damm.ts): auf den Stöckehaufen, mit dem Bündel Feld für
    // Feld über den Damm (draußen die Himmelsrichtungen, auch in 3D); jede Lücke geht zu, das Bild zeigt sie geschlossen
    // und zeichnet in 2D und 3D ohne Fehler. Haufen und Felder des Damms stehen in den Körpern des Bilds (`rides`)
    await ticks(page, 10);
    await render(page);
    const damm = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const heap = el.rides.find((r) => r.id === 'wald:damm-haufen');
      const cells = el.rides
        .filter((r) => r.id.startsWith('wald:damm-luecke:'))
        .map((r) => r.id.split(':')[2]!.split(',').map(Number) as [number, number]);
      return { heap: heap ? ([heap.x, heap.y] as [number, number]) : null, cells };
    });
    expect(damm.heap).not.toBeNull();
    expect(damm.cells).toHaveLength(3);
    const [hx, hy] = damm.heap!;
    const near = (c: [number, number]) => Math.abs(c[0] - hx) + Math.abs(c[1] - hy);
    const path = [...damm.cells].sort((a, b) => near(a) - near(b));
    await game.evaluate((node, [x, y]) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, player: { x, y, dir: 'n' } };
    }, damm.heap!);
    await ticks(page, 2);
    expect(await game.evaluate((node) => (node as unknown as Game).state.thing)).toBe('wald:stoecke-4');
    let from = damm.heap!;
    for (const c of path) {
      const dir = c[0] > from[0] ? 'e' : c[0] < from[0] ? 'w' : c[1] > from[1] ? 's' : 'n';
      await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir }), dir);
      await expect
        .poll(() =>
          game.evaluate((node) => {
            const { x, y } = (node as unknown as Game).state.player;
            return [x, y];
          }),
        )
        .toEqual(c);
      await ticks(page, 2);
      from = c;
    }
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        return { damm: (el.state.packs.wald as { damm?: number[] } | undefined)?.damm, thing: el.state.thing ?? null };
      }),
    ).toEqual({ damm: [0, 1, 2, 3], thing: null });
    await ticks(page, 10);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          const gaps = el.rides.filter((r) => r.id.startsWith('wald:damm-luecke:'));
          return {
            gaps: gaps.length,
            open: gaps.some((r) => r.key.split(':')[2]!.split(',').includes('o')),
            heap: el.rides.some((r) => r.id === 'wald:damm-haufen'),
          };
        });
      })
      .toEqual({ gaps: 3, open: false, heap: false });
    expect(errors).toEqual([]);
    // vom Ufer vor dem Eingang wieder hinein (er ist wach): erst ist das Abblenden vorbei (die Test-Uhr geht 1 s vor); in
    // 3D blinzelt die Ansicht draußen zurück zur Front (der Schritt kommt dann nach 300 ms), darum wird gewartet
    await ticks(page, 10);
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('biberbau')!;
      const [px, py] = way.porch[0]!;
      const into = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[way.outward as 'n' | 's' | 'e' | 'w'];
      el.state = { ...el.state, player: { x: px, y: py, dir: into } };
      el.apply({ type: 'move', dir: into }); // draußen gelten die Himmelsrichtungen, auch in 3D
    });
    await expect
      .poll(() =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const { x, y } = el.state.player;
          const way = el.world.insides.get('biberbau')!;
          return { realm: el.world.realm(x, y), landing: way.landing.some(([a, b]) => a === x && b === y) };
        }),
      )
      .toEqual({ realm: 'biberbau', landing: true });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Lichternetz (#255 X7b, Plan docs/games/lichternetz.md), hinter `LICHTERNETZ_LIVE`; der Test geht über den
// Entwickler-Schalter `?entwickler=pilze&innen=1`: Pakete von Pilzwald und Lichternetz (`welt-lichternetz`) kommen, die
// Figur wacht im Moosnest in der Nische hinter der Hutklappe auf (das Bett steht drinnen), die Klappe am Fuß des
// Weltenpilzes ist wach. Drinnen zeichnen die Fadengänge in 2D und 3D ohne Fehler; Glimmer wartet am Raum an der
// Klappe und hüpft voraus, wenn Jonas den Hauptweg hinaufgeht; seit Schritt c (#255 X7c) über jedes offene Loch (`U`,
// `V`, je 2 breit, in beiden Zonen) in die andere Zone, Knollenkeller und Lamellensaal zeichnen ohne Fehler; seit Schritt
// d (#255 X7d) auch über `W` ins Herz, dort stehen Fadenknoten, Schleierdame und Fadenvorhang im Bild; der goldene
// Raus-Knopf bringt die Figur mit einem Tippen vor die Klappe in den Pilzwald, und von dort geht es wieder hinein;
// gespeichert wird nichts
test(
  'Spiel: Lichternetz, im Moosnest aufwachen, Glimmer geht voraus, Löcher, Raus und durch die Hutklappe wieder hinein, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Way = {
      porch: [number, number][];
      inner: [number, number][];
      landing: [number, number][];
      outward: string;
      stairs: Map<string, { to: [number, number] }>;
    };
    type Game = {
      world: {
        worlds: string[];
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; ground: string; h: number };
        homes: Record<string, { bed: [number, number] }>;
        insides: Map<string, Way>;
      };
      state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown> };
      apply(cmd: { type: string; dir?: string }): void;
      rides: { id: string; key: string; x: number; y: number }[];
      r3d: unknown;
      gl3d: { within: unknown } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'pilze&innen=1' });
    const webgl = await expectView(page);
    const where = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const [bx, by] = el.world.homes.lichternetz!.bed;
      const way = el.world.insides.get('lichternetz')!;
      return {
        worlds: el.world.worlds.includes('lichternetz'),
        realm: el.world.realm(x, y),
        bed: Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 1,
        weg: way.porch.every(([px, py]) => {
          const c = el.world.cell(px, py);
          return !c.solid && el.world.realm(px, py) === 'pilze';
        }),
      };
    });
    expect(where).toEqual({ worlds: true, realm: 'lichternetz', bed: true, weg: true });
    const raus = page.getByRole('button', { name: 'Raus' });
    await expect(raus).toBeHidden(); // die Figur schläft im Moosnest
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await expect(raus).toBeVisible();
    await ticks(page, 10);
    const drawn = async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.within; // 3D: die eigene Ansicht drinnen zeichnet
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    };
    await expect.poll(drawn).toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // Glimmer steht im Bild an seinem ersten Halt (Plan 11, 25; die Tür drinnen liegt im Plan bei 11, 30)
    const halt = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('lichternetz')!.inner[0]!;
      const g = el.rides.find((r) => r.id === 'innen:glimmer-fadengaenge');
      return g ? [g.x - ix, g.y - iy] : null;
    });
    expect(halt).toEqual([0, -5]);
    // den Hauptweg hinauf bis drei Felder vor den Halt (Plan 11, 28): Glimmer hüpft zum nächsten Raum voraus
    const led = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('lichternetz')!.inner[0]!;
      el.state = { ...el.state, player: { x: ix, y: iy - 2, dir: 'n' } };
      el.apply({ type: 'tick' });
      el.apply({ type: 'tick' });
      const own = el.state.packs.lichternetz as { wesen?: { roll?: Record<string, { i: number }> } } | undefined;
      return own?.wesen?.roll?.['glimmer-fadengaenge']?.i ?? 0;
    });
    expect(led).toBe(1);
    await ticks(page, 30);
    await expect.poll(drawn).toBe(true);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          const [ix, iy] = el.world.insides.get('lichternetz')!.inner[0]!;
          const g = el.rides.find((r) => r.id === 'innen:glimmer-fadengaenge');
          return g ? [g.x - ix, g.y - iy] : null;
        });
      })
      .toEqual([0, -14]); // am zweiten Halt (Plan 11, 16)
    // jedes offene Loch: vom Absatz davor darauf treten, an der Ankunft in der anderen Zone stehen (Schritt c)
    const holes = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('lichternetz')!;
      const out: { realm: string; there: boolean }[] = [];
      for (const [k, v] of way.stairs) {
        const [sx, sy] = k.split(',').map(Number) as [number, number];
        const front = [...way.stairs.values()].find((o) => Math.abs(o.to[0] - sx) + Math.abs(o.to[1] - sy) === 1);
        if (!front) continue;
        const [fx, fy] = front.to;
        const dir = fx < sx ? 'e' : fx > sx ? 'w' : fy < sy ? 's' : 'n';
        el.state = { ...el.state, player: { x: fx, y: fy, dir } };
        // über die Schulter heißt der Pfeil nach oben „vor“ (in Blickrichtung), von oben die Himmelsrichtung
        el.apply({ type: 'move', dir: el.r3d ? 'n' : dir });
        const { x, y } = el.state.player;
        out.push({ realm: el.world.realm(x, y), there: x === v.to[0] && y === v.to[1] });
      }
      return out;
    });
    expect(holes).toHaveLength(12); // #255 X7d: U, V und W (vorher 8, ohne W)
    expect(holes.every((r) => r.realm === 'lichternetz' && r.there)).toBe(true);
    // in der Zone der letzten Ankunft: zeichnet ohne Fehler
    await ticks(page, 10);
    await expect.poll(drawn).toBe(true);
    // Schritt d (#255 X7d): an einer Ankunft im Herz stehen der große Fadenknoten und die Schleierdame im Bild
    const arrivals = await game.evaluate((node) =>
      [...(node as unknown as Game).world.insides.get('lichternetz')!.stairs.values()].map((v) => v.to),
    );
    let herz: string[] = [];
    for (const [x, y] of arrivals) {
      await game.evaluate(
        (node, [x, y]) => {
          const el = node as unknown as Game;
          el.state = { ...el.state, player: { x, y, dir: 'n' } };
        },
        [x, y] as const,
      );
      await ticks(page, 2);
      await render(page);
      const ids = await game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.id));
      if (ids.includes('innen:herzknoten')) {
        herz = ids;
        break;
      }
    }
    expect(herz).toContain('innen:schleierdame');
    expect(herz).toContain('innen:fadenvorhang');
    await expect.poll(drawn).toBe(true);
    await raus.dispatchEvent('pointerdown');
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('lichternetz')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(out).toEqual({ realm: 'pilze', porch: true });
    // draußen: die Hutklappe steht im Bild, wach mit Trittstein und Stern
    await ticks(page, 10);
    await render(page);
    const klappe = await game.evaluate((node) =>
      (node as unknown as Game).rides.filter((r) => r.id.startsWith('pilze:hutklappe')).map((r) => r.id),
    );
    expect(klappe).toEqual(['pilze:hutklappe', 'pilze:hutklappe-tritt', 'pilze:hutklappe-stern']);
    expect(errors).toEqual([]);
    // vor der Klappe wieder hinein (sie ist wach): erst ist das Abblenden vorbei (die Test-Uhr geht 1 s vor); in 3D
    // blinzelt die Ansicht draußen zurück zur Front (der Schritt kommt dann nach 300 ms), darum wird gewartet
    await ticks(page, 10);
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('lichternetz')!;
      const [px, py] = way.porch[0]!;
      const into = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[way.outward as 'n' | 's' | 'e' | 'w'];
      el.state = { ...el.state, player: { x: px, y: py, dir: into } };
      el.apply({ type: 'move', dir: into }); // draußen gelten die Himmelsrichtungen, auch in 3D
    });
    await expect
      .poll(() =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const { x, y } = el.state.player;
          const way = el.world.insides.get('lichternetz')!;
          return { realm: el.world.realm(x, y), landing: way.landing.some(([a, b]) => a === x && b === y) };
        }),
      )
      .toEqual({ realm: 'lichternetz', landing: true });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Riff (#255 X2b, Plan docs/games/riff.md), hinter `RIFF_LIVE`; der Test geht über den Entwickler-Schalter
// `?entwickler=wasser&innen=1`: Pakete von Wasserwelt und Riff (`welt-riff`) kommen, die Figur wacht im Pfahlhaus auf
// (das Riff hat kein Bett drinnen), der Tauchsteg am Südufer der Bucht ist wach. Vom Strand davor hinein: drinnen das
// Flachriff an der Stelle weit weg, in 2D und 3D ohne Fehler gezeichnet; die Lichterfische schwimmen über dem
// Lichterfisch-Platz und leuchten heller, wenn Jonas bei ihnen stillsteht; der goldene Raus-Knopf bringt die Figur mit
// einem Tippen vor den Steg in die Wasserwelt; gespeichert wird nichts
test(
  'Spiel: Riff, durch den Tauchsteg hinein, die Lichterfische leuchten beim Stillstehen, Raus, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Way = { porch: [number, number][]; inner: [number, number][]; landing: [number, number][]; outward: string };
    type Game = {
      world: {
        worlds: string[];
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; ground: string; h: number };
        homes: Record<string, { bed: [number, number] }>;
        insides: Map<string, Way>;
      };
      state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown>; tick: number };
      apply(cmd: { type: string; dir?: string }): void;
      rides: { id: string; key: string; x: number; y: number }[];
      r3d: unknown;
      gl3d: { within: unknown } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wasser&innen=1' });
    const webgl = await expectView(page);
    const where = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const [bx, by] = el.world.homes.wasser!.bed;
      const way = el.world.insides.get('riff')!;
      return {
        worlds: el.world.worlds.includes('riff'),
        realm: el.world.realm(x, y),
        home: el.world.homes.riff === el.world.homes.wasser, // kein Bett drinnen: das Pfahlhaus
        bed: Math.max(Math.abs(x - bx), Math.abs(y - by)) <= 1,
        strand: way.porch.every(([px, py]) => {
          const c = el.world.cell(px, py);
          return !c.solid && el.world.realm(px, py) === 'wasser';
        }),
      };
    });
    expect(where).toEqual({ worlds: true, realm: 'wasser', home: true, bed: true, strand: true });
    const raus = page.getByRole('button', { name: 'Raus' });
    await expect(raus).toBeHidden();
    const inside = await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.apply({ type: 'move', dir: 's' }); // aufwachen
      const way = el.world.insides.get('riff')!;
      const [px, py] = way.porch[0]!;
      const into = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[way.outward as 'n' | 's' | 'e' | 'w'];
      el.state = { ...el.state, player: { ...el.state.player, x: px, y: py, dir: into } };
      el.apply({ type: 'move', dir: into }); // gegen den wachen Tauchsteg: hinein
      const { x, y } = el.state.player;
      return { realm: el.world.realm(x, y), landing: way.landing.some(([a, b]) => a === x && b === y) };
    });
    expect(inside).toEqual({ realm: 'riff', landing: true });
    await expect(raus).toBeVisible();
    await ticks(page, 10);
    const drawn = async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        if (el.r3d) return !!el.gl3d?.within; // 3D: die eigene Ansicht drinnen zeichnet
        const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        const colors = new Set<number>();
        for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
        return colors.size > 8;
      });
    };
    await expect.poll(drawn).toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    // die Lichterfische über dem Lichterfisch-Platz (Plan 19, 12; die Tür drinnen liegt im Plan bei 19, 32)
    const schwarm = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('riff')!.inner[0]!;
      const f = el.rides.find((r) => r.id === 'innen:lichterfische');
      return f ? [f.x - ix, f.y - iy] : null;
    });
    expect(schwarm).toEqual([0, -20]);
    // einen Schritt bis drei Felder vor den Schwarm, dann stillstehen: nach 1 s leuchten sie heller (der Schlüssel des
    // Bilds ändert sich); der Schritt setzt das Stehen zurück
    const before = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [ix, iy] = el.world.insides.get('riff')!.inner[0]!;
      el.state = { ...el.state, player: { x: ix, y: iy - 16, dir: 'n' } };
      el.apply({ type: 'move', dir: 'n' });
      return el.rides.find((r) => r.id === 'innen:lichterfische')?.key ?? '';
    });
    const said = await game.evaluate((node) => {
      const el = node as unknown as Game;
      for (let i = 0; i < 12; i++) el.apply({ type: 'tick' });
      const own = el.state.packs.riff as { wesen?: { said?: Record<string, number> } } | undefined;
      return own?.wesen?.said?.lichterfische !== undefined;
    });
    expect(said).toBe(true);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate(
          (node) => (node as unknown as Game).rides.find((r) => r.id === 'innen:lichterfische')?.key ?? '',
        );
      })
      .not.toBe(before);
    await raus.dispatchEvent('pointerdown');
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        realm: el.world.realm(x, y),
        porch: el.world.insides.get('riff')!.porch.some(([a, b]) => a === x && b === y),
      };
    });
    expect(out).toEqual({ realm: 'wasser', porch: true });
    // draußen: der Tauchsteg steht im Bild, wach mit Blasenring, Trittstein und Stern, davor das Korallentor
    await ticks(page, 10);
    await render(page);
    const steg = await game.evaluate((node) =>
      (node as unknown as Game).rides
        .filter((r) => r.id.startsWith('wasser:tauchsteg') || r.id.startsWith('wasser:korallentor'))
        .map((r) => r.id.replace(/:\d+$/, '')),
    );
    expect(steg.filter((id) => id.startsWith('wasser:tauchsteg'))).toEqual([
      'wasser:tauchsteg',
      'wasser:tauchsteg-blasen',
      'wasser:tauchsteg-tritt',
      'wasser:tauchsteg-stern',
    ]);
    expect(steg.some((id) => id.startsWith('wasser:korallentor'))).toBe(true);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Regeln drinnen (#234 P5): der goldene Raus-Knopf. Mit `?entwickler=sand&innen=1` wacht die Figur in der Bettkammer
// auf; im Schlaf gibt es keinen Knopf, wach drinnen steht er oben rechts. Ein Tippen (pointerdown) bringt sie aus jeder
// Etage sofort vor die Tür der Pyramide: die Regeln in einem Befehl, das warme Abblenden als Animation im Browser, nach
// unter 1 s vorbei, auch wenn die Bilder langsam kommen (Prozessor sechsfach gedrosselt, echte Uhr). Escape wirkt wie der
// Knopf, aber nicht, solange das Menü für Eltern offen ist (eigener Test: beide Teile zusammen lagen mit der Ansicht von
// oben drinnen, #234 P8, in der Pipeline bei 27 bis 32 s). Gespeichert wird nichts
type RausWay = { stairs: Map<string, { to: [number, number] }>; porch: [number, number][] };
type RausGame = {
  world: { realm(x: number, y: number): string; insides: Map<string, RausWay> };
  state: { player: { x: number; y: number; dir: string }; sleeping: boolean };
  apply(cmd: { type: string; dir?: string }): void;
};
/** Drinnen aufwachen (Knopf erst dann zu sehen), Prozessor sechsfach gedrosselt; die Ankünfte aller Treppen */
async function rausSetup(page: Page, browserName: string) {
  type Game = RausGame;
  const game = await openGame(page, { dev: 'sand&innen=1' });
  const raus = page.getByRole('button', { name: 'Raus' });
  await expect(raus).toBeHidden(); // die Figur schläft in der Bettkammer
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await expect(raus).toBeVisible();
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  }
  // Ankünfte aller Treppen: Halle, Irrgarten und Grabkammer
  const spots = await game.evaluate((node) =>
    [...(node as unknown as Game).world.insides.get('pyramide')!.stairs.values()].map((v) => v.to),
  );
  expect(spots).toHaveLength(8);
  return { game, spots };
}
test('Spiel: Raus-Knopf drinnen wirkt aus jeder Etage sofort, auch bei langsamen Bildern', async ({
  page,
  browserName,
}) => {
  const errors = watchErrors(page);
  type Game = RausGame;
  const { game, spots } = await rausSetup(page, browserName);
  for (const [x, y] of spots) {
    const r = await game.evaluate(
      async (node, [px, py]) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, player: { x: px!, y: py!, dir: 'n' } };
        el.apply({ type: 'tick' }); // der Knopf folgt dem Zustand
        const btn = node.querySelector<HTMLButtonElement>('.mw-raus')!;
        const shown = !btn.hidden;
        const t0 = performance.now();
        btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        const out = el.world.realm(el.state.player.x, el.state.player.y);
        const fade = node.querySelector<HTMLElement>('.mw-fade')!;
        const fading = fade.getAnimations().length;
        await Promise.all(fade.getAnimations().map((a) => a.finished));
        return { shown, out, fading, ms: performance.now() - t0, hidden: btn.hidden };
      },
      [x, y],
    );
    expect(r.shown, `${x},${y}`).toBe(true);
    expect(r.out).toBe('sand');
    expect(r.hidden).toBe(true);
    expect(r.fading).toBe(1);
    expect(r.ms).toBeLessThan(1000);
  }
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

test('Spiel: Escape drinnen wie der Raus-Knopf, nicht bei offenem Menü, auch bei langsamen Bildern', async ({
  page,
  browserName,
}) => {
  const errors = watchErrors(page);
  type Game = RausGame;
  const { game, spots } = await rausSetup(page, browserName);
  // Escape: nicht bei offenem Menü (es schließt nur das Menü), danach wie der Knopf
  const inside = async () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      return el.world.realm(el.state.player.x, el.state.player.y);
    });
  await game.evaluate((node, [x, y]) => {
    const el = node as unknown as Game;
    el.state = { ...el.state, player: { x, y, dir: 'n' } };
    el.apply({ type: 'tick' });
  }, spots[0]);
  await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog.mw-settings')).toHaveJSProperty('open', false);
  expect(await inside()).toBe('pyramide');
  await page.keyboard.press('Escape');
  expect(await inside()).toBe('sand');
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Tür-Kette (#255 K2): Ist über Nacht eine Tür aufgewacht (Morgen-Ruf `packs.innen.morgen`), bringt Glitzi Jonas beim
// Aufwachen mit langem warmem Abblenden vor sie, aus einem Bett in einer anderen Welt (hier die Lichtung, die Tür der
// Pyramide in der Wüste). Mit `?entwickler=wolken,sand&innen=1&tor=1` (Glitzi Begleiter, Wüste und Pyramide nur für
// diese Seite); Stufe 4, Feuerschalen und Ruf im Zustand gesetzt. Danach steht Jonas draußen vor der Tür, Glitzi neben
// ihm, der Ruf ist erledigt; gespeichert wird nichts (Entwickler-Schalter)
type MorgenGame = {
  world: {
    realm(x: number, y: number): string;
    insides: Map<string, { porch: [number, number][] }>;
    homes: Record<string, { bed: [number, number] }>;
  };
  state: {
    tick: number;
    age?: number;
    sleptAt: number;
    player: { x: number; y: number; dir: string };
    sleeping: boolean;
    packs: Record<string, unknown>;
    animals: { id: string; x: number; y: number }[];
  };
  apply(cmd: { type: string; dir?: string }): void;
};
test('Spiel: Morgen-Ruf der Tür-Kette, Glitzi bringt Jonas aus dem Bett der Lichtung vor die wache Tür @3d', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = MorgenGame;
  const game = await openGame(page, { clock: true, dev: 'wolken,sand&innen=1&tor=1' });
  await expect
    .poll(() => game.evaluate((node) => !!(node as unknown as Game).world.insides?.get('pyramide')))
    .toBe(true);
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [x, y] = el.world.homes.lichtung!.bed;
    const packs = {
      ...el.state.packs,
      sand: { ...(el.state.packs.sand as object), fackeln: [0, 1, 2, 3, 4, 5] },
      innen: { wach: ['pyramide'], morgen: 'pyramide' },
    };
    el.state = { ...el.state, age: 4, packs, sleeping: true, sleptAt: el.state.tick - 100, player: { x, y, dir: 's' } };
  });
  await ticks(page, 3);
  const r = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const fade = node.querySelector<HTMLElement>('.mw-fade')!;
    // das warme Abblenden mitschreiben: `fadeWarm` setzt den Start auf `performance.now()`, und die Test-Uhr (e2e/helpers.ts)
    // steht hinter der echten Zeitleiste des Dokuments, umso weiter, je länger das Laden dauerte (im Projekt 3d über
    // 1,4 s: die Animation wäre sofort vorbei). Darum hier der Start auf die Zeitleiste, wie ohne Test-Uhr im Spiel
    const runs: Animation[] = [];
    const animate = fade.animate.bind(fade);
    fade.animate = (...args: Parameters<HTMLElement['animate']>) => {
      const a = animate(...args);
      runs.push(a);
      return a;
    };
    el.apply({ type: 'move', dir: 's' }); // aufwachen
    for (const a of runs) a.startTime = document.timeline.currentTime;
    const [px, py] = el.world.insides.get('pyramide')!.porch[0]!;
    const { x, y } = el.state.player;
    return {
      awake: !el.state.sleeping,
      realm: el.world.realm(x, y),
      near: Math.max(Math.abs(x - px), Math.abs(y - py)) <= 2,
      fading: fade.getAnimations().length,
      ms: runs.map((a) => (a.effect?.getTiming().duration as number) ?? 0),
      called: (el.state.packs.innen as { morgen?: string }).morgen ?? null,
    };
  });
  // ein langes warmes Abblenden (`MORNING_FADE` 1,4 s), in 2D und 3D
  expect(r).toEqual({ awake: true, realm: 'sand', near: true, fading: 1, ms: [1400], called: null });
  await ticks(page, 20);
  await render(page, 4);
  const glitzi = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const d = el.state.animals.find((a) => a.id === 'wolken:drache');
    return d ? Math.max(Math.abs(d.x - el.state.player.x), Math.abs(d.y - el.state.player.y)) : null;
  });
  expect(glitzi).not.toBeNull();
  expect(glitzi!).toBeLessThanOrEqual(3);
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Mond-Knopf drinnen (#234 P10, Review): Am Abend (`&abend=1`, die gewohnte Medienzeit) zeigt die Bett-Blase drinnen den
// goldenen Mond-Knopf, nur in der Blase „ins Bett“ (nicht beim Gähnen) und nur drinnen. Ein Tippen (pointerdown) legt die
// Figur mit kurzem warmem Abblenden ins Himmelbett der Bettkammer; die Tastatur (Enter, Klick ohne Zeiger) wirkt genauso.
// Der Raus-Knopf bringt sie auch am Abend mit offener Blase sofort hinaus, dort ist kein Mond-Knopf. Gespeichert wird nichts
type MondGame = RausGame & {
  world: RausGame['world'] & { homes: Record<string, { bed: [number, number] }> };
  getTired(kind: 'yawn' | 'bed'): void;
};
test('Spiel: Mond-Knopf drinnen nur am Abend in der Bett-Blase, ein Tippen ins Himmelbett, Raus wirkt weiter', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = MondGame;
  const game = await openGame(page, { dev: 'sand&innen=1&abend=1' });
  const mond = page.locator('.mw-mond');
  const raus = page.getByRole('button', { name: 'Raus' });
  /** Wach an der ersten Treppe drinnen (tief in der Halle), dann die Blase `kind` */
  const tired = (kind: 'yawn' | 'bed') =>
    game.evaluate((node, kind) => {
      const el = node as unknown as Game;
      if (el.state.sleeping) el.apply({ type: 'move', dir: 's' }); // aufwachen
      const [x, y] = [...el.world.insides.get('pyramide')!.stairs.values()][0]!.to;
      el.state = { ...el.state, player: { x, y, dir: 'n' } };
      el.apply({ type: 'tick' });
      el.getTired(kind);
    }, kind);
  const where = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const bed = el.world.homes.pyramide!.bed;
      return { realm: el.world.realm(x, y), sleeping: el.state.sleeping, inBed: x === bed[0] && y === bed[1] };
    });
  await expect(mond).toBeHidden(); // die Figur schläft in der Bettkammer
  await tired('yawn');
  await expect(mond).toBeHidden(); // Gähnen: keine Bett-Blase
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'tick' }));
  await expect(mond).toBeHidden(); // auch nach dem nächsten Befehl nicht (eine Regel für Blase und Befehl)
  await tired('bed');
  await expect(mond).toBeVisible();
  // Raus mit offener Blase am Abend: sofort hinaus, draußen kein Mond-Knopf
  await raus.dispatchEvent('pointerdown');
  expect((await where()).realm).toBe('sand');
  await expect(mond).toBeHidden();
  await game.evaluate((node) => (node as unknown as Game).getTired('bed'));
  await expect(mond).toBeHidden(); // draußen nie
  // drinnen: ein Tippen, kurzes warmes Abblenden, die Figur schläft im Himmelbett der Bettkammer
  await tired('bed');
  await expect(mond).toBeVisible();
  const fading = await game.evaluate((node) => {
    node.querySelector('.mw-mond')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    return node.querySelector<HTMLElement>('.mw-fade')!.getAnimations().length;
  });
  expect(fading).toBe(1);
  expect(await where()).toEqual({ realm: 'pyramide', sleeping: true, inBed: true });
  await expect(mond).toBeHidden();
  await expect(raus).toBeHidden();
  // die Tastatur wie das Tippen (ein Klick ohne Zeiger): nach dem Aufwachen noch einmal
  await game.evaluate((node) => {
    const el = node as unknown as Game & { state: { tick: number; sleptAt: number } };
    el.state = { ...el.state, sleptAt: el.state.tick - 1000 };
  });
  await tired('bed');
  await mond.focus();
  await page.keyboard.press('Enter');
  expect(await where()).toEqual({ realm: 'pyramide', sleeping: true, inBed: true });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Pyramiden-Ansicht (#234 P6): Mit 3D zeichnet drinnen die eigene Ansicht über der Schulter (der Haken `View3D.inside`).
// Die Pfeile heißen dort „vor, drehen, umdrehen“: rechts dreht ein Viertel auf der Stelle, gehalten dreht es nur einmal,
// runter dreht um, hoch geht einen Schritt in Blickrichtung. Die Kamera schaut in Blickrichtung der Figur. Nach „raus“
// zeichnet wieder die Ansicht von draußen mit ihrer Linse. Drinnen liegt nichts von draußen auf der Ebene darüber (ein
// Funke, der draußen zu sehen ist, ist es drinnen nicht), und „einfache Wände“ (`data-walls`, Elternschalter) zeigt die
// Wände und (seit P7) den Boden ohne Muster. Ohne WebGL bleibt es bei den Pfeilen wie draußen (von oben)
test('Spiel: Ansicht drinnen über der Schulter, Pfeile drehen und gehen vor', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type V = { x: number; y: number; z: number };
  type Cam = { fov: number; position: V & { clone(): V }; getWorldDirection(v: V): V };
  type Within = {
    eye: { turn: { turning: boolean } };
    built: { walls: { visible: boolean }[][] } | null;
  };
  type Game = {
    world: {
      realm(x: number, y: number): string;
      insides: Map<string, { landing: [number, number][]; inward: string }>;
    };
    state: { player: { x: number; y: number; dir: string }; sleeping: boolean; tick: number };
    apply(cmd: { type: string; dir?: string }): void;
    r3d: unknown;
    gl3d: { within: Within | null; camera: Cam } | null;
    particles: unknown[];
  };
  // mit Test-Uhr wie alle Tests bis auf den Live-Test: Bilder und Takte spielt der Test selbst ab (in der Pipeline zeichnet
  // Software-WebGL drinnen langsam, mit laufender Bildschleife wartete jeder Blick in die Seite auf ein ganzes Bild)
  const game = await openGame(page, { clock: true, dev: 'sand&innen=1' });
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  const webgl = await game.evaluate((node) => !!(node as unknown as Game).r3d);
  const start = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const way = el.world.insides.get('pyramide')!;
    const [x, y] = way.landing[0]!;
    el.state = { ...el.state, player: { x, y, dir: way.inward } };
    el.apply({ type: 'tick' });
    return { x, y, dir: way.inward };
  });
  await packed(page);
  const player = () => game.evaluate((node) => ({ ...(node as unknown as Game).state.player }));
  const CLOCK = ['n', 'e', 's', 'w'];
  const turned = (d: string, by: number) => CLOCK[(CLOCK.indexOf(d) + by + 4) % 4]!;
  if (!webgl) {
    await page.keyboard.press('ArrowRight'); // von oben wie draußen: nach Osten
    await expect
      .poll(async () => {
        await play(page, 100);
        return (await player()).dir;
      })
      .toBe('e');
    expect(errors).toEqual([]);
    return;
  }
  // die Ansicht drinnen zeichnet, sobald der 3D-Teil der Pyramide da ist
  const drawing = () => game.evaluate((node) => !!(node as unknown as Game).gl3d?.within);
  await expect
    .poll(async () => {
      await packed(page);
      await render(page);
      return drawing();
    })
    .toBe(true);
  // Bilder (mindestens 4, wie vorher), bis das Bild nicht mehr dreht (eine Vierteldrehung 0,55 s, umdrehen 1,05 s,
  // höchstens 3 s), dann ein
  // Schritt-Takt Ruhe. In einem Zug in der Seite und ohne `expect.poll`: Die Drehung läuft nur mit den Bildern der
  // Test-Uhr, die wachsenden Pausen zwischen den Fragen (bis 1 s) liefen leer und rissen in der Pipeline die 30 s.
  // Gezeichnet wird nur das letzte Bild (`drawEvery`, Software-WebGL drinnen ist langsam); es zählt der Zustand, und der
  // Funke wird an diesem letzten, gezeichneten Bild geprüft
  const still = async () => {
    await drawEvery(page, 1e9);
    const settled = await game.evaluate((node, ms) => {
      const el = node as unknown as Game & { frame(t: number): void };
      const clock = (window as unknown as { __MW_TEST: { ms: number } }).__MW_TEST;
      const turning = () => el.gl3d!.within!.eye.turn.turning;
      for (let i = 0; i < 3000 / ms && (i < 4 || turning()); i++) {
        clock.ms += ms;
        el.frame(performance.now());
      }
      return !turning();
    }, FRAME_MS);
    expect(settled).toBe(true);
    await render(page, 5);
    await drawEvery(page, 1);
    await render(page);
  };
  // ein großer, ruhiger Funke am linken Rand der Ebene darüber: drinnen nicht zu sehen (geprüft nach der ersten Drehung,
  // die Bild für Bild drinnen gezeichnet wird)
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const h = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!.clientHeight;
    el.particles.push({ x: 20, y: h * 0.55, vx: 0, vy: 0, life: 1e9, color: '#ff00ff', size: 36, still: true });
  });
  const spark = () =>
    game.evaluate((node) => {
      const c = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
      const k = c.width / c.clientWidth;
      const [r, g, b] = c
        .getContext('2d')!
        .getImageData(Math.round(38 * k), Math.round((c.clientHeight * 0.55 + 18) * k), 1, 1).data;
      return r! > 200 && g! < 80 && b! > 200;
    });
  // „einfache Wände“: Wände, Band und Boden ohne Muster sind zu sehen, die feinen nicht (seit P7 auch die Platten des
  // Bodens, seit P8 das Mauerwerk dahinter); zurück wieder fein
  const walls = () =>
    game.evaluate((node) => (node as unknown as Game).gl3d!.within!.built!.walls.map((ms) => ms.map((m) => m.visible)));
  expect(await walls()).toEqual([
    [true, true, true],
    [false, false, false],
  ]);
  await game.evaluate((node) => node.setAttribute('data-walls', 'einfach'));
  await render(page);
  expect(await walls()).toEqual([
    [false, false, false],
    [true, true, true],
  ]);
  await game.evaluate((node) => node.setAttribute('data-walls', 'fein'));
  await render(page);
  expect(await walls()).toEqual([
    [true, true, true],
    [false, false, false],
  ]);
  await page.keyboard.press('ArrowRight');
  expect(await player()).toEqual({ x: start.x, y: start.y, dir: turned(start.dir, 1) });
  await still();
  expect(await spark()).toBe(false);
  // die Kamera schaut in Blickrichtung (waagrecht)
  const look = await game.evaluate((node) => {
    const cam = (node as unknown as Game).gl3d!.camera;
    const d = cam.getWorldDirection(cam.position.clone());
    const n = Math.hypot(d.x, d.z);
    return [d.x / n, d.z / n];
  });
  const f: Record<string, [number, number]> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  const want = f[turned(start.dir, 1)]!;
  expect(look[0]! * want[0] + look[1]! * want[1]).toBeGreaterThan(0.999);
  // gehalten dreht nur einmal (ohne zu zeichnen, `still` zeichnet danach wieder)
  await drawEvery(page, 1e9);
  await page.keyboard.down('ArrowLeft');
  await play(page, 1500); // gut 1 s gehalten, länger als die Wartezeit bis zum Weiterlaufen
  await page.keyboard.up('ArrowLeft');
  expect(await player()).toEqual(start);
  await still();
  // runter dreht um, hoch geht einen Schritt in Blickrichtung
  await page.keyboard.press('ArrowDown');
  expect((await player()).dir).toBe(turned(start.dir, 2));
  await still();
  await page.keyboard.press('ArrowDown');
  await still();
  // der Schritt läuft nur mit der Test-Uhr: ohne Pausen zwischen den Fragen und ohne zu zeichnen
  await drawEvery(page, 1e9);
  await page.keyboard.press('ArrowUp');
  const [dx, dy] = f[start.dir]!;
  await expect
    .poll(
      async () => {
        await play(page, 100);
        return player();
      },
      { intervals: [0] },
    )
    .toEqual({ x: start.x + dx, y: start.y + dy, dir: start.dir });
  await drawEvery(page, 1);
  // raus: draußen zeichnet wieder die Ansicht von oben mit ihrer Linse
  await page.keyboard.press('Escape');
  await play(page, 100);
  expect(await drawing()).toBe(false);
  expect(await game.evaluate((node) => (node as unknown as Game).gl3d!.camera.fov)).toBe(34);
  expect(await spark()).toBe(true); // draußen ist der Funke wieder zu sehen (die Probe misst also richtig)
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Licht neben der Figur (#336 R1, Review): Über der Schulter soll ein Gang neben der Figur so hell sein wie einer voraus
// (Entscheidung vom 29.12.2026: Lichtkreis unter der Figur, Glitzis Licht etwas näher). Pixelprobe am fertigen Bild
// (Bildschirmfoto, Tablet 4 : 3) an der Abzweigung im Irrgarten, die am weitesten von den Laternen liegt, ein Feld zu früh in der
// nahen Spur: der Boden der anderen Spur neben der Figur gegen dieselbe Spur zwei Felder voraus, höchstens 10 %
// Unterschied. Der Lichtkreis ist da; von oben (Kamera bewegen: aus) zeichnet er nicht
test('Spiel: Licht neben der Figur drinnen so hell wie voraus (Ecke mitnehmen)', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type V = { x: number; y: number; z: number; set(x: number, y: number, z: number): V; project(c: unknown): V };
  type Game = {
    world: {
      realm(x: number, y: number): string;
      cell(x: number, y: number): { solid?: boolean; h: number };
      insides: Map<string, { inner: [number, number][]; stairs: Map<string, { to: [number, number] }> }>;
    };
    state: { player: { x: number; y: number; dir: string }; sleeping: boolean; wokeAt: number };
    apply(cmd: { type: string; dir?: string }): void;
    r3d: unknown;
    gl3d: {
      within: {
        pool: { visible: boolean; position: { y: number } } | null;
        built: { lanterns: { x: number; y: number }[] } | null;
      } | null;
      camera: { position: { clone(): V } };
    } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'sand&innen=1', seed: 1 });
  const webgl = await expectView(page);
  test.skip(!webgl, 'nur mit WebGL: das Licht drinnen gibt es nur in 3D');
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  // die Ansicht drinnen zeichnet (die Bettkammer liegt in der Pyramide), dann kennt sie ihre Laternen
  await expect
    .poll(async () => {
      await packed(page);
      await render(page);
      return game.evaluate((node) => !!(node as unknown as Game).gl3d?.within?.built);
    })
    .toBe(true);
  // die Abzweigungen ein Feld zu früh in der nahen Spur (wie `cornerAhead`), auf ebenem Boden, die fernste von den Laternen
  const spot = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const w = el.world;
    const way = w.insides.get('pyramide')!;
    const STEP: Record<string, [number, number]> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
    const CLOCK = ['n', 'e', 's', 'w'];
    const BACK: Record<string, string> = { n: 's', s: 'n', e: 'w', w: 'e' };
    const free = (x: number, y: number) => w.realm(x, y) === 'pyramide' && !w.cell(x, y).solid;
    const walks = (x: number, y: number, u: number, v: number) =>
      free(x, y) && free(u, v) && w.cell(u, v).h - w.cell(x, y).h <= 1;
    const run = (x: number, y: number, d: string, max: number) => {
      const [dx, dy] = STEP[d]!;
      let n = 0;
      while (n < max && walks(x + dx * n, y + dy * n, x + dx * (n + 1), y + dy * (n + 1))) n++;
      return n;
    };
    const lamps = el.gl3d!.within!.built!.lanterns;
    const far = (x: number, y: number) => Math.min(...lamps.map((l) => Math.max(Math.abs(l.x - x), Math.abs(l.y - y))));
    const seen = new Set<string>();
    const stack: [number, number][] = [...way.inner, ...[...way.stairs.values()].map((v) => v.to)];
    const out: { from: [number, number]; f: string; to: string; d: number }[] = [];
    while (stack.length) {
      const [x, y] = stack.pop()!;
      if (seen.has(`${x},${y}`)) continue;
      seen.add(`${x},${y}`);
      for (const d of CLOCK)
        if (walks(x, y, x + STEP[d]![0], y + STEP[d]![1])) stack.push([x + STEP[d]![0], y + STEP[d]![1]]);
      for (const f of CLOCK)
        for (const to of [CLOCK[(CLOCK.indexOf(f) + 1) % 4]!, CLOCK[(CLOCK.indexOf(f) + 3) % 4]!]) {
          if (run(x, y, to, 1) > 0 || run(x, y, BACK[to]!, 2) !== 1) continue; // nahe Spur eines Gangs 2 breit
          const [ax, ay] = [x + STEP[f]![0], y + STEP[f]![1]];
          if (!walks(x, y, ax, ay) || run(ax, ay, to, 2) < 2) continue;
          const [ox, oy] = [x + STEP[BACK[to]!]![0], y + STEP[BACK[to]!]![1]];
          const level = w.cell(x, y).h;
          const flat = [0, 1, 2, 3].every((k) => w.cell(ox + STEP[f]![0] * k, oy + STEP[f]![1] * k).h === level);
          if (flat && run(ox, oy, f, 3) === 3) out.push({ from: [x, y], f, to, d: far(x, y) });
        }
    }
    out.sort((a, b) => b.d - a.d || a.from[0] - b.from[0] || a.from[1] - b.from[1] || a.f.localeCompare(b.f));
    return out;
  });
  expect(spot.length).toBeGreaterThan(0);
  const c = spot[0]!;
  await game.evaluate((node, c) => {
    const el = node as unknown as Game;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: c.from[0], y: c.from[1], dir: c.f } };
    el.apply({ type: 'tick' });
  }, c);
  await expect
    .poll(async () => {
      await packed(page);
      await render(page);
      return game.evaluate((node) => !!(node as unknown as Game).gl3d?.within?.pool);
    })
    .toBe(true);
  // Körper, Kamera und Licht kommen an: die Bilder dahin nur rechnen, nicht zeichnen (in der Pipeline 80–150 ms je
  // gezeichnetem Bild, 80 davon sprengten die Frist), dann ein Bild zeichnen für die Probe
  await drawEvery(page, 1e9);
  await render(page, 80);
  await drawEvery(page, 1);
  await render(page);
  const STEP: Record<string, [number, number]> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  const BACK: Record<string, string> = { n: 's', s: 'n', e: 'w', w: 'e' };
  const o = STEP[BACK[c.to]!]!;
  const [fx, fy] = STEP[c.f]!;
  const beside: [number, number] = [c.from[0] + o[0], c.from[1] + o[1]];
  const ahead: [number, number] = [beside[0] + fx * 2, beside[1] + fy * 2];
  const canvas = page.locator('canvas.mw-canvas');
  const box = (await canvas.boundingBox())!;
  const px = await game.evaluate(
    (node, pts) => {
      const el = node as unknown as Game;
      const cam = el.gl3d!.camera;
      const floor = el.gl3d!.within!.pool!.position.y - 0.02;
      return pts.map(([u, v]) => {
        const p = cam.position
          .clone()
          .set(u + 0.5, floor, v + 0.5)
          .project(cam);
        return [((p.x + 1) / 2) * node.clientWidth, ((1 - p.y) / 2) * node.clientHeight] as [number, number];
      });
    },
    [beside, ahead],
  );
  const shot = await page.screenshot({ scale: 'css', clip: box });
  const lum = await page.evaluate(
    async ([b64, pts]) => {
      const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
      const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const cv = new OffscreenCanvas(img.width, img.height);
      const ctx = cv.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      return pts.map(([x, y]) => {
        const d = ctx.getImageData(Math.round(x) - 4, Math.round(y) - 4, 9, 9).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!;
        return sum / (d.length / 4);
      });
    },
    [shot.toString('base64'), px] as const,
  );
  const [lb, la] = lum as [number, number];
  test.info().annotations.push({
    type: 'licht',
    description: `${JSON.stringify(c)}: neben ${lb.toFixed(1)}, voraus ${la.toFixed(1)}`,
  });
  expect(Math.abs(lb / la - 1), `neben ${lb.toFixed(1)}, voraus ${la.toFixed(1)}`).toBeLessThanOrEqual(0.1);
  expect(await game.evaluate((node) => (node as unknown as Game).gl3d!.within!.pool!.visible)).toBe(true);
  expect(errors).toEqual([]);
});

// Lange still drinnen (#275): Spielt niemand, setzt sich die Figur nach `READ_AFTER` und liest. Draußen sitzt sie dabei
// 0,35 tiefer im Gras, drinnen (Pyramide, Geheimorte) auf dem festen Boden: Vorher sank sie dort sichtbar in die Platten
// (die Beine verschwanden), über der Schulter wie von oben. Die Test-Uhr springt 95 s weiter, dann gleitet der Körper
// 2 s; die Figur liest, ihr Körper (und in 3D ihr Modell) steht auf dem Boden, die Kamera über der Schulter steht, wo sie
// war. Draußen sitzt sie wie bisher im Gras
test(
  'Spiel: drinnen lange still, die Figur sitzt auf dem Boden, die Kamera bleibt',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type V = { x: number; y: number; z: number };
    type Game = {
      world: {
        cell(x: number, y: number): { h: number };
        realm(x: number, y: number): string;
        insides: Map<string, { landing: [number, number][]; inward: string }>;
      };
      state: { player: { x: number; y: number; dir: string } };
      apply(cmd: { type: string; dir?: string }): void;
      bodies: Map<string, V>;
      pose: string;
      lastInput: number;
      gl3d: { within: { figure: { group: { position: V } } | null } | null; camera: { position: V } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'sand&innen=1' });
    // geprüft wird der Zustand (Körper, Modell, Kamera), nicht die Pixel: Software-WebGL braucht in der Pipeline je Bild
    // 80–150 ms, und der Test spielt gut 130 Bilder (in der Pipeline zweimal über die 30 s Frist)
    await drawEvery(page, 1e9);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('pyramide')!;
      const [x, y] = way.landing[0]!;
      el.state = { ...el.state, player: { x, y, dir: way.inward } };
      el.apply({ type: 'tick' });
    });
    await packed(page);
    await render(page, 20);
    // Körper, Boden, Modell und Auge der Kamera (3D drinnen), auf 3 Stellen
    const probe = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const r = (v: number) => Math.round(v * 1000) / 1000;
        const { x, y } = el.state.player;
        const within = el.gl3d?.within;
        const eye = within ? el.gl3d!.camera.position : null;
        return {
          realm: el.world.realm(x, y),
          pose: el.pose,
          body: r(el.bodies.get('player')!.z),
          floor: el.world.cell(x, y).h,
          model: within?.figure ? r(within.figure.group.position.y) : null,
          eye: eye ? [r(eye.x), r(eye.y), r(eye.z)] : null,
        };
      });
    // lange niemand am Spiel: die Uhr springt, dann 2 s Bilder (der Körper gleitet)
    const idle = async () => {
      await game.evaluate((node) => {
        (node as unknown as Game).lastInput = performance.now();
        (window as unknown as { __MW_TEST: { ms: number } }).__MW_TEST.ms += 95_000;
      });
      await render(page, 40);
    };
    const before = await probe();
    expect(before).toMatchObject({ realm: 'pyramide', pose: 'stand', body: before.floor });
    await idle();
    const after = await probe();
    expect(after).toEqual({ ...before, pose: 'read' });
    if (before.eye) expect(after.model).toBe(after.floor); // 3D über der Schulter: das Modell steht auf den Platten
    // draußen wie bisher: 0,35 tiefer im Gras
    await game.evaluate((node) => ((node as unknown as Game).lastInput = performance.now()));
    await page.keyboard.press('Escape');
    await play(page, 100);
    await arrive(page);
    await render(page, 20);
    const out = await probe();
    expect(out).toMatchObject({ pose: 'stand' });
    expect(out.realm).not.toBe('pyramide');
    await idle();
    expect(await probe()).toMatchObject({ pose: 'read', body: Math.round((out.body - 0.35) * 1000) / 1000 });
    expect(errors).toEqual([]);
  },
);

// Ansicht von oben drinnen (#234 P8): Ohne WebGL zeichnet die 2D-Ansicht die Pyramide aus ihren eigenen Teilen (der
// Haken `View2D.inside`): kein blauer Himmel, sondern ihr warmes Dunkel als Grund, darüber das gemeinsame Dunkel aus der
// Höhle mit der Stärke der Pyramide; „Dunkle Orte hell: an“ (`data-cave`) macht es in 1 s heller, nie mit einem
// Sprung. Mit 3D und „Kamera bewegen: aus“ (`data-calm`) zeichnet die Szene drinnen von oben (Kamera hoch über der Figur),
// und die Pfeile gelten wie draußen: rechts geht nach Osten; mitten im Raum umgelegt drehen sie über der Schulter wieder
// und gelten von oben wieder wie draußen. Läuft die Figur in den Krug (#234 P9), antwortet er ohne Fehler, sein Körper ist
// im Bild (2D) und in der Szene drinnen (3D). Der Raus-Knopf bringt die Figur von oben (2D und 3D) binnen 1 s hinaus, und
// draußen ist kein Wesen mehr im Bild
test(
  'Spiel: Ansicht von oben drinnen mit dem Dunkel der Höhle, ohne 3D und mit „Kamera bewegen: aus“',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Top = { realm: string; heaven: string[]; fx: { drawn: { strength: number } | null } };
    type Game = {
      world: {
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; region: string };
        insides: Map<string, { landing: [number, number][]; inward: string }>;
      };
      state: { player: { x: number; y: number; dir: string } };
      apply(cmd: { type: string }): void;
      renderer: { views: Map<string, { inside?: Top }> };
      r3d: unknown;
      gl3d: { within: unknown; camera: { position: { y: number } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'sand&innen=1' });
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' } as never)); // aufwachen
    await packed(page);
    const webgl = await game.evaluate((node) => !!(node as unknown as Game).r3d);
    // an die Ankunft hinter der Tür
    const start = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const way = el.world.insides.get('pyramide')!;
      const [x, y] = way.landing[0]!;
      el.state = { ...el.state, player: { x, y, dir: way.inward } };
      el.apply({ type: 'tick' });
      return { x, y, inward: way.inward };
    });
    await packed(page);
    await render(page, 25); // die Nacht des Aufwachens ist nach 0,9 s weg
    const player = () => game.evaluate((node) => ({ ...(node as unknown as Game).state.player }));
    const CLOCK = ['n', 'e', 's', 'w'];
    const turned = (d: string, by: number) => CLOCK[(CLOCK.indexOf(d) + by + 4) % 4]!;
    /** „Kamera bewegen“ aus (`data-calm`) oder an, bis die Szene drinnen wieder zeichnet */
    const calm = async (on: boolean) => {
      await game.evaluate((node, v) => node.setAttribute('data-calm', v ? '1' : '0'), on);
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node) => !!(node as unknown as Game).gl3d?.within);
        })
        .toBe(true);
    };
    const top = () =>
      game.evaluate((node) => {
        const t = [...(node as unknown as Game).renderer.views.values()].find((v) => v.inside)?.inside;
        return t ? { realm: t.realm, heaven: t.heaven, strength: t.fx.drawn?.strength ?? null } : null;
      });
    if (!webgl) {
      const t = await top();
      expect(t?.realm).toBe('pyramide');
      expect(t?.strength).toBeCloseTo(0.82);
      // am linken Rand das warme Dunkel (Grund oder Mauerwerk darunter), kein Himmelblau, nie Schwarz
      const corner = await game.evaluate((node) => {
        const c = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
        return [...c.getContext('2d')!.getImageData(2, Math.round(c.height * 0.5), 1, 1).data];
      });
      const [r, g, b] = corner;
      expect(b!).toBeLessThan(r!); // warm, kein Blau
      expect(r! + g! + b!).toBeGreaterThan(60); // nie Schwarz
      // „Dunkle Orte hell: an“: in 1 s heller, halb hinüber halb so weit
      await game.evaluate((node) => node.setAttribute('data-cave', '1'));
      await render(page, 1);
      await render(page, 10); // 0,5 s
      const half = (await top())!.strength!;
      expect(half).toBeGreaterThan(0.3);
      expect(half).toBeLessThan(0.82);
      await render(page, 12);
      expect((await top())!.strength).toBeCloseTo(0.3);
    } else {
      // 3D über der Schulter (Kamera bewegen: an): rechts dreht auf der Stelle
      await expect
        .poll(async () => {
          await packed(page);
          await render(page);
          return game.evaluate((node) => !!(node as unknown as Game).gl3d?.within);
        })
        .toBe(true);
      // die Drehungen laufen ohne Zeichnen (`drawEvery`, wie im Test der Ansicht über der Schulter): Software-WebGL
      // zeichnet drinnen in der Pipeline langsam, 24 Bilder je Drehung rissen die 30 s; es zählt der Zustand der Figur
      await drawEvery(page, 1e9);
      await page.keyboard.press('ArrowRight');
      await play(page, 1200);
      expect(await player()).toEqual({ x: start.x, y: start.y, dir: turned(start.inward, 1) });
      await page.keyboard.press('ArrowLeft');
      await play(page, 1200);
      expect(await player()).toEqual({ x: start.x, y: start.y, dir: start.inward });
      await drawEvery(page, 1);
      // „Kamera bewegen: aus“ mitten im Raum: die Szene drinnen von oben, die Kamera hoch über der Figur
      await calm(true);
      const eye = await game.evaluate((node) => (node as unknown as Game).gl3d!.camera.position.y);
      expect(eye).toBeGreaterThan(8);
    }
    // die Pfeile wie draußen (nach der Himmelsrichtung, ohne Drehung im Bild): der Pfeil in Richtung der Halle geht einen
    // Schritt dorthin (in jeder Lage der Wüste ist die Halle von der Ankunft aus in ihrer Richtung frei)
    const KEY: Record<string, string> = { n: 'ArrowUp', e: 'ArrowRight', s: 'ArrowDown', w: 'ArrowLeft' };
    const STEP: Record<string, [number, number]> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
    await page.keyboard.press(KEY[start.inward]!);
    await play(page, 400);
    const after = await player();
    const [dx, dy] = STEP[start.inward]!;
    expect(after).toEqual({ x: start.x + dx, y: start.y + dy, dir: start.inward });
    if (webgl) {
      // wieder „Kamera bewegen: an“: über der Schulter dreht rechts wieder, ohne Schritt; dann wieder aus
      await calm(false);
      await drawEvery(page, 1e9);
      await page.keyboard.press('ArrowRight');
      await play(page, 1200);
      expect(await player()).toEqual({ ...after, dir: turned(start.inward, 1) });
      await drawEvery(page, 1);
      await calm(true);
    }
    // Wesen drinnen (#234 P9): vor den Krug gestellt und hineingelaufen: Er antwortet (die Figur bleibt stehen, „tsss“
    // über den Rausch-Weg der Töne ohne Fehler), sein Körper `innen:krug` ist im Bild (2D) bzw. in der Szene drinnen (3D)
    type Shown = { id: string; x: number; y: number; dir: string };
    const krug = await game.evaluate((node) => {
      const k = (node as unknown as { rides: Shown[] }).rides.find((r) => r.id === 'innen:krug');
      return k ? { x: Math.floor(k.x), y: Math.floor(k.y), dir: k.dir } : null; // zwei Felder: Mitte dazwischen
    });
    expect(krug).not.toBeNull();
    const BACK: Record<string, string> = { n: 's', s: 'n', e: 'w', w: 'e' };
    const face = BACK[krug!.dir]!;
    const spot = { x: krug!.x + STEP[krug!.dir]![0], y: krug!.y + STEP[krug!.dir]![1], dir: face };
    await game.evaluate((node, p) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, player: p };
      el.apply({ type: 'tick' });
    }, spot);
    await render(page, 3);
    await page.keyboard.press(KEY[face]!);
    await play(page, 400);
    expect(await player()).toEqual(spot); // stehen geblieben, das Gesicht zum Krug
    expect(
      await game.evaluate(
        (node) =>
          (node as unknown as { state: { packs: { pyramide?: { wesen?: { said?: Record<string, number> } } } } }).state
            .packs.pyramide?.wesen?.said?.krug !== undefined,
      ),
    ).toBe(true);
    expect(
      await game.evaluate((node) => (node as unknown as { rides: Shown[] }).rides.some((r) => r.id === 'innen:krug')),
    ).toBe(true);
    if (webgl)
      expect(
        await game.evaluate(
          (node) =>
            !!(
              node as unknown as { gl3d: { within: { beings: Map<string, unknown> } | null } }
            ).gl3d?.within?.beings.has('innen:krug'),
        ),
      ).toBe(true);
    // raus mit dem Knopf, von oben (2D, und 3D mit „Kamera bewegen: aus“): binnen 1 s draußen, wie immer (2D: kein
    // Dunkel mehr gezeichnet, 3D: die Szene drinnen zeichnet nicht mehr), auch mitten in der Antwort des Krugs
    await page.getByRole('button', { name: 'Raus' }).dispatchEvent('pointerdown');
    await play(page, 1000);
    expect(
      await game.evaluate((node) =>
        (node as unknown as Game).world.realm(
          (node as unknown as Game).state.player.x,
          (node as unknown as Game).state.player.y,
        ),
      ),
    ).toBe('sand');
    if (!webgl)
      expect(
        await game.evaluate((node) => !!(node as unknown as { renderer: { inner?: unknown } }).renderer.inner),
      ).toBe(false);
    else expect(await game.evaluate((node) => !!(node as unknown as Game).gl3d?.within)).toBe(false);
    // draußen kein Wesen mehr im Bild
    expect(
      await game.evaluate((node) =>
        (node as unknown as { rides: { id: string }[] }).rides.some((r) => r.id.startsWith('innen:')),
      ),
    ).toBe(false);
    expect(errors).toEqual([]);
  },
);

// Rand der Wald-Welt (#147 Aufgabe 2): Die Figur steht vor dem Tannendickicht am hinteren Rand, Waldboden davor. Im Bild
// (2D und 3D) ist das Dickicht deutlich dunkler als der Waldboden (ein Rand, kein Weg), der Ringweg aus Laub und Sand
// heller als der Waldboden und anders im Farbton. Läuft sie gegen das Dickicht, bleibt sie stehen, ohne Fehler
test('Spiel: Rand der Wald-Welt sichtbar und freundlich, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; trail?: true; h: number; garden?: true };
  type Game = {
    world: {
      seed: number;
      realm(x: number, y: number): string;
      cell(x: number, y: number): Cell;
      homes: { wald: { bed: [number, number] } };
    };
    state: { player: { x: number; y: number; dir: string }; animals: unknown[] };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    project(x: number, y: number, z: number): [number, number];
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'wald' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 10);
  // ein Feld Waldboden mit Dickicht dahinter (Norden) und freiem Waldboden davor; ein Feld Ringweg mitten im Weg, mit
  // Waldboden dahinter. Gesucht wird mit `randSpots` (test-wald-rand.ts), derselben Suche wie im Regressionsfall #239
  // (mitwachsen-wald-wetter.test.ts): Die Seite liefert nur die Felder um die Figur. Dort steht, was zählt (nichts Hohes
  // davor oder dahinter, kein Sonnenfleck kann hinleuchten, `fleckNear`; #199, #239)
  const grid = await game.evaluate((node, reach) => {
    const el = node as unknown as Game;
    const { x: px, y: py } = el.state.player;
    const [x0, y0, size] = [px - reach, py - reach, 2 * reach + 1];
    const cells: RandGrid['cells'] = [];
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const c = el.world.cell(x0 + i, y0 + j);
        cells.push([
          c.ground,
          c.solid ? 1 : 0,
          c.deco,
          c.trail ? 1 : 0,
          c.garden ? 1 : 0,
          c.h,
          el.world.realm(x0 + i, y0 + j),
        ]);
      }
    return { seed: el.world.seed, bed: el.world.homes.wald.bed, x0, y0, size, cells, at: [px, py] as const };
  }, RAND_REACH + RAND_MARGIN);
  const spots = randSpots(gridOf(grid), grid.at[0], grid.at[1]);
  const [rim0] = spots.rims;
  const [ring0] = spots.rings;
  expect(rim0).toBeDefined();
  expect(ring0).toBeDefined();
  if (webgl)
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((el) => !!(el as unknown as Game).gl3d?.views.decos.decos.dickicht);
      })
      .toBe(true);
  const canvas = await page.locator('canvas.mw-canvas').boundingBox();
  const lum = (c: number[]) => {
    const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(c[0]!) + 0.7152 * lin(c[1]!) + 0.0722 * lin(c[2]!);
  };
  const contrast = (a: number[], b: number[]) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const apart = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
  /**
   * Figur drei Felder vor (x, y), nach Norden, ohne Tiere; dann die Farben an den Punkten [x, y, z], je über ein Quadrat
   * mit halber Kante `half` Felder gemittelt (0: 3 × 3 Bildpunkte). Bis #199 maß der Test überall 3 × 3 Bildpunkte, mit
   * den Tieren der Welt: Boden und Weg tragen eine Körnung aus Blöcken (helle und dunkle Pixel der 8 × 8-Grafik), je nach
   * Lage des Felds im Bild traf die Probe einen dunklen oder hellen Block (am selben Boden bis Faktor 2 in der
   * Helligkeit), und stand ein Tier auf dem Weg, maß er das Tier. So hing das Ergebnis am Seed: rot in etwa jedem
   * zehnten Lauf (Seeds 1009375069, 4173643826, 2997750276)
   */
  const colorsAt = async (at: { x: number; y: number }, pts: [number, number, number, number][]) => {
    await game.evaluate((node, p) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, animals: [], player: { x: p.x, y: p.y + 3, dir: 'n' } };
      el.lift();
    }, at);
    await ticks(page, 4);
    await render(page, 10);
    const points = await game.evaluate(
      (node, list) =>
        list.map(([x, y, z, half]) => {
          const el = node as unknown as Game;
          const [sx, sy] = el.project(x, y, z);
          const [ex] = el.project(x + 1, y, z);
          return [sx, sy, Math.max(1, Math.round(Math.abs(ex - sx) * half))] as const;
        }),
      pts,
    );
    const shot = await page.screenshot({ scale: 'css', clip: canvas! });
    return page.evaluate(
      async ([b64, list]) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const cv = new OffscreenCanvas(img.width, img.height);
        const ctx = cv.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        return list.map(([x, y, half]) => {
          const side = 2 * half + 1;
          const d = ctx.getImageData(Math.round(x) - half, Math.round(y) - half, side, side).data;
          const sum = [0, 0, 0];
          for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k]! += d[i + k]!;
          return sum.map((v) => v / (side * side));
        });
      },
      [shot.toString('base64'), points] as const,
    );
  };
  const rim = rim0!;
  const ring = ring0!;
  // die Vorderseite der Tanne in der vordersten Reihe (halbe Höhe, über dem Moos) und der Waldboden davor, an drei
  // Feldern nebeneinander gemessen; der mittlere Wert zählt (ein Tier auf einem Feld verfälscht ihn nicht)
  const [fir, ...floors] = await colorsAt(rim, [
    [rim.x + 0.5, rim.y - 0.2, rim.h + 0.5, 0],
    [rim.x - 0.5, rim.y + 1.5, rim.h, 0.2],
    [rim.x + 0.5, rim.y + 1.5, rim.h, 0.2],
    [rim.x + 1.5, rim.y + 1.5, rim.h, 0.2],
  ]);
  const floor = floors.sort((a, b) => lum(a) - lum(b))[1];
  const seen = JSON.stringify({ fir, floor });
  expect(lum(fir!), seen).toBeLessThan(lum(floor!)); // dunkler als der Boden: ein Rand, kein Weg
  expect(contrast(fir!, floor!), seen).toBeGreaterThanOrEqual(2);
  // der Ringweg: heller als der Waldboden neben ihm und anders im Farbton. Bis #199 galt der Boden am Dickicht: Der lag
  // in manchen Welten in hellerem Licht als der Weg anderswo (Seed 3705412249), heller als dieser Boden ist der Weg nicht
  const [way, beside] = await colorsAt(ring, [
    [ring.x + 0.5, ring.y + 0.5, ring.h, 0.2],
    [ring.x + 0.5, ring.floor.y + 0.5, ring.floor.h, 0.2],
  ]);
  expect(lum(way!), JSON.stringify({ way, beside })).toBeGreaterThan(lum(beside!));
  expect(apart(way!, beside!), JSON.stringify({ way, beside })).toBeGreaterThanOrEqual(40);
  // gegen das Dickicht laufen: Die Figur bleibt vor ihm stehen
  await game.evaluate((node, p) => {
    const el = node as unknown as Game;
    el.state = { ...el.state, player: { x: p.x, y: p.y, dir: 'n' } };
    el.lift();
  }, rim);
  for (let i = 0; i < 3; i++) {
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n' }));
    await ticks(page, 4);
  }
  await render(page, 5);
  const after = await game.evaluate((node) => {
    const { x, y } = (node as unknown as Game).state.player;
    return [x, y];
  });
  expect(after).toEqual([rim.x, rim.y]);
  expect(errors).toEqual([]);
});

// Feine Bäume der Wald-Welt (#147 Aufgabe 3, seit #161 Aufgabe B1 flach, breit und grün): Der Riesenbaum trägt sein
// grünes Blätterdach, in 2D und 3D. Die Kamera zoomt nirgends (das Zoomen aus #147 Aufgabe 5 ist heraus): Ein Block
// Höhe an der Figur ist am Bett, vor dem Baum und unter der Krone gleich groß im Bild. Steht die Figur gleich hinter dem
// Stamm unter der Krone (von der Kamera aus verdeckt), bleibt sie zu sehen: Am selben Punkt der Welt sieht das Bild
// anders aus, je nachdem ob die Figur dort steht oder ein Feld daneben (wäre die Krone dicht, sähe man beide Male nur
// Laub). Ohne Fehler
test(
  'Spiel: Riesenbaum mit flacher grüner Krone, ohne Zoom, die Figur unter der Krone bleibt sichtbar, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { solid: boolean; deco: string | null; h: number };
    type Game = {
      world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string } };
      renderer: {
        hidden: Set<string>;
        wide: { key: string }[];
        eye: { x: number; y: number; zoom: number } | null;
      };
      size: { zoom: number };
      bodies: Map<string, { x: number; y: number }>;
      r3d: { project(x: number, y: number, z: number): [number, number] } | null;
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wald' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    // der Stamm: oberste Reihe und linke Spalte; dahinter (Norden) zwei freie Felder nebeneinander (die große Wurzel
    // liegt je nach Lage der Welt woanders), davor (Süden) ein freies Feld mit Blick auf die Krone (zwei Reihen vor dem
    // Stamm: weiter weg liegt sie samt ihrer Höhe oben über dem Bild)
    const tree = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      let at: [number, number] | null = null;
      for (let y = py - 90; y <= py + 90 && !at; y++)
        for (let x = px - 90; x <= px + 90 && !at; x++) if (el.world.cell(x, y).deco === 'riesenstamm') at = [x, y];
      const [x0, y0] = at!;
      const free = (x: number, y: number) => !el.world.cell(x, y).solid && el.world.realm(x, y) === 'wald';
      const back = [1, 2, 3, 0, 4].find((d) => free(x0 + d, y0 - 1) && free(x0 + d + 1, y0 - 1));
      const front = [2, 3, 1, 4].find((d) => free(x0 + d, y0 + 8));
      const bx = back === undefined ? null : x0 + back;
      return { x0, y0, h: el.world.cell(x0, y0).h, bx, fx: front === undefined ? null : x0 + front };
    });
    expect(tree.bx).not.toBeNull();
    expect(tree.fx).not.toBeNull();
    if (webgl)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((el) => !!(el as unknown as Game).gl3d?.views.decos.decos.riesenstamm);
        })
        .toBe(true);
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    /** Figur auf (x, y) nach Norden; dann die Bildpunkte um die Punkte [x, y, z] der Welt */
    const colorsAt = async (at: { x: number; y: number }, pts: [number, number, number][]) => {
      await game.evaluate((node, p) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, player: { x: p.x, y: p.y, dir: 'n' } };
        el.lift();
      }, at);
      await ticks(page, 4);
      await render(page, 10);
      const points = await game.evaluate(
        (node, list) => list.map(([x, y, z]) => (node as unknown as Game).project(x, y, z)),
        pts,
      );
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, list]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          // je Punkt die Bildpunkte im Quadrat 9 × 9 (Farben einzeln, für den Vergleich Punkt für Punkt)
          return list.map(([x, y]) => [...ctx.getImageData(Math.round(x) - 4, Math.round(y) - 4, 9, 9).data]);
        },
        [shot.toString('base64'), points] as const,
      );
    };
    const mean = (d: number[]) => [0, 1, 2].map((k) => d.filter((_, i) => i % 4 === k).reduce((a, b) => a + b, 0) / 81);
    /** mittlerer Abstand zweier Ausschnitte, Bildpunkt für Bildpunkt (RGB) */
    const apart = (a: number[], b: number[]) => {
      let sum = 0;
      for (let i = 0; i < a.length; i += 4)
        sum += Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!);
      return sum / 81;
    };
    // ohne Tiere: Steht eins unter der Krone, zeichnet 2D das Laub über ihm durchscheinend (Aufgabe 3)
    await game.evaluate((node) => {
      const el = node as unknown as { state: { animals: unknown[] } };
      el.state = { ...el.state, animals: [] };
    });
    /**
     * So groß ist ein Block Höhe an der Figur im Bild (Bildpunkte): gleich überall, wenn die Kamera nicht zoomt. In 3D
     * aus der echten Kamera (`r3d.project`); in 2D aus der Kamera, mit der der Renderer das letzte Bild wirklich gezeichnet
     * hat (`renderer.eye`, Block = 40 Bildpunkte × Zoom): Sie muss den Zoom aller Welten haben (`size.zoom`, nur aus der
     * Breite des Fensters) und auf der Figur stehen (höchstens ein halbes Feld, sie gleitet), sonst zählt sie als Zoom (-1)
     */
    const scale = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        const z = el.world.cell(x, y).h;
        if (!el.r3d) {
          const eye = el.renderer.eye;
          const body = el.bodies.get('player');
          if (!eye || !body || eye.zoom !== el.size.zoom || Math.hypot(eye.x - body.x, eye.y - body.y) > 0.5) return -1;
          return 40 * eye.zoom;
        }
        const [a, b] = [el.r3d.project(x + 0.5, y + 0.5, z), el.r3d.project(x + 0.5, y + 0.5, z + 1)];
        return Math.hypot(a[0] - b[0], a[1] - b[1]);
      });
    const atBed = await scale(); // die Figur wacht am Waldbett auf
    const [top] = await colorsAt({ x: tree.fx!, y: tree.y0 + 8 }, [[tree.x0 + 3.9, tree.y0 + 6.6, tree.h + 3.6]]);
    const atFront = await scale();
    // vor dem Baum: oben auf dem Blätterdach grün (Grün weit über Rot und Blau), nicht gelb-orange wie bis #161
    const green = mean(top!);
    expect(green[1]! - green[0]!, JSON.stringify(green)).toBeGreaterThan(30);
    expect(green[1]! - green[2]!, JSON.stringify(green)).toBeGreaterThan(30);
    // hinter dem Stamm unter der Krone
    const behind = { x: tree.bx!, y: tree.y0 - 1 };
    const body: [number, number, number] = [behind.x + 0.5, behind.y + 0.5, tree.h + 0.8]; // Brust der Figur
    const [withFigure] = await colorsAt(behind, [body]);
    const drawn = await game.evaluate((node) => {
      const { renderer } = node as unknown as Game;
      return { hidden: [...renderer.hidden], wide: renderer.wide.map((w) => w.key) };
    });
    const atBehind = await scale();
    const [without] = await colorsAt({ x: behind.x + 1, y: behind.y }, [body]);
    const seen = JSON.stringify({ figure: apart(withFigure!, without!), drawn });
    // kein Zoom: am Bett, vor dem Baum und unter der Krone ist ein Block an der Figur gleich groß im Bild
    const scales = JSON.stringify({ atBed, atFront, atBehind });
    expect(atBed, scales).toBeGreaterThan(10);
    for (const s of [atFront, atBehind]) expect(Math.abs(s / atBed - 1), scales).toBeLessThan(0.02);
    if (webgl) {
      // 3D: Durch Stamm und Krone sieht die Kamera die Figur (Durchblick um die Sichtlinie): Am Punkt ihrer Brust hängt
      // das Bild davon ab, ob sie dort steht oder ein Feld daneben
      expect(apart(withFigure!, without!), seen).toBeGreaterThanOrEqual(30);
    } else {
      // 2D: Die Krone ist im Bild (als Ganzes, auch ihr Feld liegt weiter vorn), sie und der Stamm verdecken die Figur und
      // scheinen darum durch, und die Figur kommt deutlich obenauf (`hidden`); das Bild an ihrer Brust unterscheidet das
      // nicht vom halb durchsichtigen Obenauf, das es schon gab
      expect(drawn.wide.length, seen).toBeGreaterThanOrEqual(1);
      expect(drawn.hidden, seen).toContain('player');
    }
    expect(errors).toEqual([]);
  },
);

// Bunte Lichterketten am Riesenbaum (#161 Aufgabe B2): rund um den Rand des Blätterdachs hängen bunte Birnen, auch rote.
// Die Figur steht vor oder unter der vordersten roten Birne am Rand; dort, wo die Birne im Bild liegt, ist das Bild rot
// (in 2D aus dem großen Ding der Krone, in 3D aus dem Stück ihres Felds im Leuchtmaterial). Ohne Fehler
test(
  'Spiel: bunte Lichterketten am Riesenbaum, auch Rot, in 2D und 3D, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Box = [number, number, number, number, number, number, string, string, string?];
    type Game = {
      world: {
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; deco: string | null };
      };
      state: { player: { x: number; y: number; dir: string }; animals: unknown[] };
      renderer: { wide: { key: string; boxes: Box[] }[] };
      gl3d: { views: { decos: { decos: Record<string, (...a: unknown[]) => Box[] | null> } } } | null;
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
    };
    const red = WALD_COLORS.lights[0];
    expect(parseInt(red.slice(1, 3), 16) - parseInt(red.slice(3, 5), 16)).toBeGreaterThan(100);
    const game = await openGame(page, { clock: true, dev: 'wald' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    /** Figur auf (x, y) nach Norden, ohne Tiere (keins steht im Bild vor der Birne) */
    const stand = async (x: number, y: number) => {
      await game.evaluate(
        (node, p) => {
          const el = node as unknown as Game;
          el.state = { ...el.state, animals: [], player: { x: p[0], y: p[1], dir: 'n' } };
          el.lift();
        },
        [x, y] as const,
      );
      await ticks(page, 4);
      await render(page, 10);
    };
    // der Stamm (oberste Reihe, linke Spalte) und das Feld des großen Dings vorn links daran
    const tree = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      for (let y = py - 90; y <= py + 90; y++)
        for (let x = px - 90; x <= px + 90; x++) if (el.world.cell(x, y).deco === 'riesenstamm') return [x, y] as const;
      return null;
    });
    expect(tree).not.toBeNull();
    const [x0, y0] = tree!;
    await stand(x0 + 3, y0 + 8);
    if (webgl)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((el) => !!(el as unknown as Game).gl3d?.views.decos.decos.riesenstamm);
        })
        .toBe(true);
    // die Birnen aus dem, was das Bild zeichnet: 2D das große Ding der Krone, 3D das Stück am selben Feld
    const bulbs = await game.evaluate(
      (node, [ax, ay, colors]) => {
        const el = node as unknown as Game;
        const boxes = el.gl3d
          ? (el.gl3d.views.decos.decos.riesenstamm!(el.world, el.world.cell(ax, ay), ax, ay, {
              picked: {},
              packs: {},
            }) ?? [])
          : (el.renderer.wide.find((w) => w.key === `wide|${ax},${ay}`)?.boxes ?? []);
        return boxes.filter((b) => b[8] === 'glow' && colors.includes(b[6]));
      },
      [x0, y0 + 5, [...WALD_COLORS.lights] as string[]] as const,
    );
    expect(new Set(bulbs.map((b) => b[6])).size, JSON.stringify(bulbs.length)).toBe(WALD_COLORS.lights.length);
    // die vorderste rote Birne oben am Rand, nah an der Mitte
    const top = Math.max(...bulbs.map((b) => b[2]));
    const reds = bulbs.filter((b) => b[6] === red && b[2] === top);
    const front = Math.max(...reds.map((b) => b[1]));
    const bulb = reds
      .filter((b) => b[1] > front - 1)
      .sort((a, b) => Math.abs(a[0] - x0 - 3) - Math.abs(b[0] - x0 - 3))[0]!;
    const [bx, by] = [Math.floor(bulb[0]), Math.floor(bulb[1])];
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    // die Figur vor oder unter der Birne, so dass sie gut im Bild liegt (in 3D liegt sie von weiter vorn über dem Bild)
    let at: [number, number] | null = null;
    for (const d of [3, 2, 1, -1, -2, -3]) {
      const free = await game.evaluate(
        (node, [x, y]) => {
          const el = node as unknown as Game;
          return !el.world.cell(x, y).solid && el.world.realm(x, y) === 'wald';
        },
        [bx, by + d] as const,
      );
      if (!free) continue;
      await stand(bx, by + d);
      const p = await game.evaluate(
        (node, b) => (node as unknown as Game).project(b[0] + b[3] / 2, b[1] + b[4] / 2, b[2] + b[5] / 2),
        bulb,
      );
      if (p[0] > 40 && p[1] > 40 && p[0] < canvas!.width - 40 && p[1] < canvas!.height - 40) {
        at = p;
        break;
      }
    }
    expect(at, JSON.stringify(bulb)).not.toBeNull();
    const shot = await page.screenshot({ scale: 'css', clip: canvas! });
    const reddest = await page.evaluate(
      async ([b64, [x, y]]) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const cv = new OffscreenCanvas(img.width, img.height);
        const ctx = cv.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(Math.round(x) - 3, Math.round(y) - 3, 7, 7).data;
        let best = -255;
        for (let i = 0; i < d.length; i += 4) best = Math.max(best, Math.min(d[i]! - d[i + 1]!, d[i]! - d[i + 2]!));
        return best;
      },
      [shot.toString('base64'), at!] as const,
    );
    // rot: Rot liegt deutlich über Grün und Blau (das Laub drumherum ist grün)
    expect(reddest, JSON.stringify({ at, bulb })).toBeGreaterThan(60);
    expect(errors).toEqual([]);
  },
);

// Seilzug und begehbare Krone (#161 Aufgabe B3) über den Entwickler-Schalter (`?entwickler=wald,fahrt`: direkt in die
// Wald-Welt, mit der Fahr-Engine), beim ersten Besuch: Vor dem Stamm steht der Weidenkorb unten (goldener Rand bis zur
// ersten Fahrt). Hinein, er zieht sanft hinauf (die Figur im Korb, er steigt bis auf die Oberseite der Krone), oben steigt
// die Figur auf die Krone aus und steht dort auf deren Höhe; dort ist sie zu sehen (am Punkt ihrer Brust sieht das Bild
// anders aus, je nachdem ob sie dort steht oder ein Feld daneben; in 2D liegt sie nicht unter dem Laub). Sie läuft bis an
// den Rand und bleibt dort oben stehen, läuft zurück in den Korb und fährt hinunter; unten steht sie auf festem Boden neben
// dem Korb. 2D und 3D, gespeichert wird im Entwickler-Schalter nichts, ohne Fehler
test(
  'Spiel: Seilzug hinauf auf die Krone, oben laufen, wieder hinunter, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Body = { id: string; x: number; y: number; z: number; seat?: true; parts: readonly (number | string)[][] };
    type Game = {
      world: { cell(x: number, y: number): { solid: boolean; ground: string; h: number } };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        ride?: { id: string };
        deck?: { ride: string; z: number };
      };
      rides: readonly Body[];
      bodies: Map<string, { x: number; y: number; z: number }>;
      renderer: { hidden: Set<string> };
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
      r3d: unknown;
    };
    const game = await openGame(page, { clock: true, dev: 'wald,fahrt' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const basket = () =>
      game.evaluate((node) => {
        const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:seilzug');
        return b ? { x: b.x, y: b.y, z: b.z, seat: !!b.seat, gold: b.parts.some((p) => p[6] === '#b46a0c') } : null;
      });
    // vor den Korb stellen (ohne Tiere: unter der Krone machen sie in 2D das Laub durchscheinend)
    const at = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      // der Korb ist im Bild, sobald die Figur in der Wald-Welt ist, auch vom Bett aus, wo er weit weg steht
      const b = el.rides.find((r) => r.id === 'ride:seilzug');
      if (!b) return { px, py, x: NaN, y: NaN, floor: NaN };
      el.state = { ...el.state, animals: [], player: { x: b.x, y: b.y + 1, dir: 'n' } };
      el.lift();
      return { px, py, x: b.x, y: b.y, floor: b.z };
    });
    expect(Number.isNaN(at.x)).toBe(false);
    await ticks(page, 2);
    await render(page, 2);
    expect(await basket()).toMatchObject({ seat: false, gold: true, z: at.floor }); // unten, goldener Rand
    // hinein: Er zieht hinauf, die Figur im Korb, bis auf die Oberseite der Krone; oben steigt sie aus. In 3D nur jedes
    // zehnte Bild an WebGL (geprüft werden Posen, nicht Pixel; Software-WebGL in der Pipeline ist langsam)
    if (webgl) await drawEvery(page, 10);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n', fresh: true }));
    // Takt für Takt mit Bild in einem Aufruf (wie `rideFrames`): bis sie oben auf der Krone steht
    const high = await game.evaluate(async (node, frame) => {
      const el = node as unknown as Omit<Game, 'apply'> & {
        apply(cmd: { type: 'tick'; held: unknown }): void;
        frame(t: number): void;
        pace: { held(): unknown };
      };
      const clock = (window as unknown as { __MW_TEST: { ms: number; idle(el: unknown): Promise<void> | null } })
        .__MW_TEST;
      let top = 0;
      for (let i = 0; i < 60 && !el.state.deck; i++) {
        await clock.idle(el);
        clock.ms += frame;
        el.apply({ type: 'tick', held: el.pace.held() });
        await clock.idle(el);
        clock.ms += frame;
        el.frame(performance.now());
        const b = el.rides.find((r) => r.id === 'ride:seilzug');
        if (b?.seat) top = Math.max(top, b.z);
      }
      return top;
    }, FRAME_MS);
    if (webgl) await drawEvery(page, 1);
    await ticks(page, 4);
    await render(page, 6);
    const top = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        deck: el.state.deck ?? null,
        ride: el.state.ride?.id ?? null,
        body: el.bodies.get('player')!.z,
        p: el.state.player,
      };
    });
    expect(top.deck).toMatchObject({ ride: 'seilzug' });
    expect(top.ride).toBeNull();
    expect(top.deck!.z - at.floor).toBeCloseTo(3.6, 5);
    expect(high).toBeGreaterThan(top.deck!.z - 0.2); // der Korb stieg mit ihr bis oben
    expect(Math.abs(top.body - top.deck!.z)).toBeLessThan(0.05); // die Figur steht im Bild oben auf der Krone
    expect([top.p.x, top.p.y]).toEqual([at.x, at.y + 1]);
    // oben zu sehen: am Punkt ihrer Brust hängt das Bild davon ab, ob sie dort steht oder ein Feld daneben
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    const colorsAt = async (p: { x: number; y: number }, pt: [number, number, number]) => {
      await game.evaluate((node, q) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, player: { x: q.x, y: q.y, dir: 's' } };
        el.lift();
      }, p);
      await ticks(page, 2);
      await render(page, 10);
      const [sx, sy] = await game.evaluate((node, q) => (node as unknown as Game).project(...q), pt);
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, x, y]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return [...ctx.getImageData(Math.round(x) - 4, Math.round(y) - 4, 9, 9).data];
        },
        [shot.toString('base64'), sx, sy] as const,
      );
    };
    const spot = { x: at.x, y: at.y + 2 };
    const chest: [number, number, number] = [spot.x + 0.5, spot.y + 0.5, top.deck!.z + 0.8];
    const withFigure = await colorsAt(spot, chest);
    const hidden = await game.evaluate((node) => [...(node as unknown as Game).renderer.hidden]);
    const without = await colorsAt({ x: spot.x + 1, y: spot.y }, chest);
    let apart = 0;
    for (let i = 0; i < withFigure.length; i += 4)
      apart += Math.hypot(
        withFigure[i]! - without[i]!,
        withFigure[i + 1]! - without[i + 1]!,
        withFigure[i + 2]! - without[i + 2]!,
      );
    expect(apart / 81, JSON.stringify({ hidden })).toBeGreaterThanOrEqual(30);
    if (!webgl) expect(hidden).not.toContain('player'); // in 2D nicht unter dem Laub: nach der Krone gezeichnet
    // bis an den Rand (vom Stamm weg): Dort bleibt sie oben stehen; bis unten wieder nur Posen. Nicht auf die Seite des
    // Startbretts der Baumrutsche (#168 C4, vor dem Randfeld rechts des Stamms): Wer dort an den Rand geht, setzt sich
    // auf die Matte und rutscht hinab. Wo sie liegt, hängt von der Lage des Riesenbaums ab; bis #199 lief der Test stets
    // nach Süden und saß in manchen Welten (etwa Seed 1073509166) auf der Rutsche statt am Rand (rot in etwa jedem
    // zwanzigsten Lauf). Darum die erste Richtung (Süden, Westen, Osten), in der bis 16 Felder weit kein Feld der
    // Rutsche liegt
    if (webgl) await drawEvery(page, 10);
    const start = { x: at.x, y: at.y + 1 };
    const walk = await game.evaluate((node, p) => {
      const el = node as unknown as Game;
      const steps = { s: [0, 1], w: [-1, 0], e: [1, 0] } as const;
      const deco = (x: number, y: number) => (el.world.cell(x, y) as unknown as { deco?: string | null }).deco;
      const slide = (x: number, y: number) => /^(baumrutsche|rutschkissen)$/.test(deco(x, y) ?? '');
      const dir = (['s', 'w', 'e'] as const).find((d) => {
        const [dx, dy] = steps[d];
        return Array.from({ length: 16 }, (_, i) => i + 1).every((i) => !slide(p.x + dx * i, p.y + dy * i));
      });
      el.state = { ...el.state, player: { x: p.x, y: p.y, dir: dir ?? 's' } };
      el.lift();
      return dir ?? null;
    }, start);
    expect(walk).not.toBeNull();
    const back = { s: 'n', w: 'e', e: 'w' }[walk!];
    /** So weit ist sie in Richtung `walk` vom Platz vor dem Korb gelaufen */
    const along = (p: { x: number; y: number }) =>
      walk === 's' ? p.y - start.y : walk === 'w' ? start.x - p.x : p.x - start.x;
    const path: number[] = [];
    for (let i = 0; i < 14; i++) {
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), walk!);
      await ticks(page, 3);
      path.push(along(await game.evaluate((node) => (node as unknown as Game).state.player)));
    }
    const rim = await game.evaluate((node) => (node as unknown as Game).state.deck?.ride ?? null);
    expect(rim, walk!).toBe('seilzug');
    expect(path.at(-1)).toBeGreaterThanOrEqual(1); // gelaufen (zum Tor hin endet die Krone schon zwei Felder weiter)
    expect(path.at(-1)).toBe(path.at(-4)); // am Rand stehen geblieben
    // zurück vor den Korb, hinein und hinunter
    for (let i = 0; i < 30; i++) {
      const riding = await game.evaluate((node) => !!(node as unknown as Game).state.ride);
      if (riding) break;
      const p = await game.evaluate((node) => (node as unknown as Game).state.player);
      const d = p.x === start.x && p.y === start.y ? 'n' : back;
      await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir, fresh: true }), d);
      await ticks(page, 3);
    }
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id)).toBe('seilzug');
    await rideFrames(page, 'ride:seilzug', { max: 60 });
    if (webgl) await drawEvery(page, 1);
    await ticks(page, 4);
    await render(page, 4);
    const down = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const c = el.world.cell(x, y);
      return {
        deck: el.state.deck ?? null,
        ride: el.state.ride?.id ?? null,
        x,
        y,
        ground: !c.solid && c.ground !== 'water',
      };
    });
    expect(down).toMatchObject({ deck: null, ride: null, ground: true });
    expect(Math.max(Math.abs(down.x - at.x), Math.abs(down.y - at.y))).toBe(1);
    expect(await basket()).toMatchObject({ seat: false, gold: false, z: at.floor });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Höhencheck beim Durchsichtigwerden (#168 Aufgabe C1) über den Entwickler-Schalter (`?entwickler=wald,fahrt`): Ein Tier
// steht unten unter der Krone. Steht die Figur unten, scheint die Krone über ihm durch (am Punkt seiner Brust sieht das
// Bild anders aus, je nachdem ob es dort steht oder nicht). Mit dem Seilzug hinauf: Steht die Figur oben, bleibt die
// Krone ganz, an derselben Stelle sieht das Bild mit und ohne Tier gleich aus, und in 2D kommt es nicht als Geist
// obenauf. 2D und 3D, ohne Fehler
test(
  'Spiel: oben auf der Krone wird sie nicht durchsichtig, auch nicht über einem Tier darunter, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        met: string[];
        deck?: { ride: string; z: number };
      };
      rides: readonly { id: string; x: number; y: number; z: number }[];
      world: { cell(x: number, y: number): { h: number } };
      renderer: { hidden: Set<string> };
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
    };
    const game = await openGame(page, { clock: true, dev: 'wald,fahrt' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // vor den Korb; ein Tier (schon getroffen: ohne Fragezeichen) drei Felder daneben unter der Krone, die anderen weg
    const at = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:seilzug')!;
      const a = { ...el.state.animals[0]!, x: b.x + 3, y: b.y - 1 };
      el.state = { ...el.state, animals: [a], met: [...el.state.met, a.id], player: { x: b.x, y: b.y + 1, dir: 'n' } };
      el.lift();
      return { x: b.x, y: b.y, id: a.id, ax: a.x, ay: a.y, h: el.world.cell(a.x, a.y).h };
    });
    const chest: [number, number, number] = [at.ax + 0.5, at.ay + 0.5, at.h + 0.8];
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    // Farben um den Punkt der Brust des Tiers, mit Tier an seinem Platz oder weit weg (Figur bleibt, wo sie ist)
    const colorsAt = async (here: boolean) => {
      await game.evaluate(
        (node, q) => {
          const el = node as unknown as Game;
          const a = el.state.animals[0]!;
          el.state = { ...el.state, animals: [{ ...a, x: q.here ? q.ax : q.ax + 40, y: q.ay }] };
          el.lift();
        },
        { here, ax: at.ax, ay: at.ay },
      );
      await ticks(page, 2);
      await render(page, 10);
      const [sx, sy] = await game.evaluate((node, q) => (node as unknown as Game).project(...q), chest);
      const hidden = await game.evaluate((node) => [...(node as unknown as Game).renderer.hidden]);
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      const px = await page.evaluate(
        async ([b64, x, y]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return [...ctx.getImageData(Math.round(x) - 4, Math.round(y) - 4, 9, 9).data];
        },
        [shot.toString('base64'), sx, sy] as const,
      );
      return { px, hidden };
    };
    const apart = (p: number[], q: number[]) => {
      let sum = 0;
      for (let i = 0; i < p.length; i += 4)
        sum += Math.hypot(p[i]! - q[i]!, p[i + 1]! - q[i + 1]!, p[i + 2]! - q[i + 2]!);
      return sum / 81;
    };
    // unten: Die Krone scheint über dem Tier durch
    const downWith = await colorsAt(true);
    const downWithout = await colorsAt(false);
    expect(apart(downWith.px, downWithout.px)).toBeGreaterThanOrEqual(30);
    if (!webgl) expect(downWith.hidden).toContain(at.id);
    // hinauf (Takt für Takt mit Bild, wie im Test des Seilzugs), oben zwei Felder vor dem Korb stehen
    await colorsAt(true);
    if (webgl) await drawEvery(page, 10);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n', fresh: true }));
    await game.evaluate(async (node, frame) => {
      const el = node as unknown as Omit<Game, 'apply'> & {
        apply(cmd: { type: 'tick'; held: unknown }): void;
        frame(t: number): void;
        pace: { held(): unknown };
      };
      const clock = (window as unknown as { __MW_TEST: { ms: number; idle(el: unknown): Promise<void> | null } })
        .__MW_TEST;
      for (let i = 0; i < 60 && !el.state.deck; i++) {
        await clock.idle(el);
        clock.ms += frame;
        el.apply({ type: 'tick', held: el.pace.held() });
        await clock.idle(el);
        clock.ms += frame;
        el.frame(performance.now());
      }
    }, FRAME_MS);
    if (webgl) await drawEvery(page, 1);
    await game.evaluate(
      (node, p) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, player: { x: p.x, y: p.y, dir: 's' } };
        el.lift();
      },
      { x: at.x, y: at.y + 2 },
    );
    expect(await game.evaluate((node) => (node as unknown as Game).state.deck?.ride ?? null)).toBe('seilzug');
    // oben: Die Krone bleibt ganz, mit und ohne Tier darunter sieht das Bild dort gleich aus, kein Geist obenauf
    const upWith = await colorsAt(true);
    const upWithout = await colorsAt(false);
    expect(apart(upWith.px, upWithout.px), JSON.stringify({ hidden: upWith.hidden })).toBeLessThan(6);
    expect(upWith.hidden).toEqual([]);
    expect(errors).toEqual([]);
  },
);

// Baumrutsche (#168 Aufgabe C4) über den Entwickler-Schalter (`?entwickler=wald,fahrt`), beim ersten Besuch: Mit dem
// Seilzug hinauf auf die Krone, oben an den Rand vor das Startbrett der Rutsche (dort liegt die Moosmatte auf der Höhe der
// Krone, mit goldenem Rand bis zur ersten Fahrt). Ein Schritt auf die Matte: Sie gleitet mit der Figur die Rinne hinab,
// Bild für Bild nur bergab und stufenlos, von der Höhe der Krone bis aufs Laubkissen am Boden; unten steht die Figur auf
// festem Boden neben dem Kissen, nicht mehr oben, und die Matte liegt wieder oben (ohne Gold). Seit #175 Aufgabe D5 im
// weiten Bogen zur Seite, in 3D mit stufenlosem Kurs ohne Ruck. 2D und 3D, gespeichert wird im Entwickler-Schalter
// nichts, ohne Fehler
test('Spiel: mit dem Seilzug hinauf, die Baumrutsche hinab, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Body = {
    id: string;
    x: number;
    y: number;
    z: number;
    yaw?: number;
    seat?: true;
    parts: readonly (number | string)[][];
  };
  type Game = {
    world: {
      cell(x: number, y: number): { solid: boolean; ground: string; h: number; deco: string | null; note?: number };
    };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { id: string; x: number; y: number }[];
      ride?: { id: string; phase: string };
      deck?: { ride: string; z: number };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
  };
  const game = await openGame(page, { clock: true, dev: 'wald,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  await render(page, 2);
  const mat = () =>
    game.evaluate((node) => {
      const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:baumrutsche');
      return b ? { x: b.x, y: b.y, z: b.z, seat: !!b.seat, gold: b.parts.some((p) => p[6] === '#b46a0c') } : null;
    });
  // vor den Korb des Seilzugs stellen (ohne Tiere) und hinauf, Takt für Takt, bis sie oben auf der Krone steht
  const lift = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const b = el.rides.find((r) => r.id === 'ride:seilzug');
    if (!b) return null;
    el.state = { ...el.state, animals: [], player: { x: b.x, y: b.y + 1, dir: 'n' } };
    el.lift();
    return { x: b.x, y: b.y, floor: b.z };
  });
  expect(lift).not.toBeNull();
  await ticks(page, 2);
  if (webgl) await drawEvery(page, 10); // geprüft werden Posen, nicht Pixel (Software-WebGL in der Pipeline ist langsam)
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n', fresh: true }));
  await ticks(page, 60);
  const up = await game.evaluate((node) => (node as unknown as Game).state.deck ?? null);
  expect(up).toMatchObject({ ride: 'seilzug' });
  // oben an den Rand vor das Startbrett (über die Krone gegangen, hier gesetzt): das Feld vor dem Brett, zum Stamm hin
  const before = await mat();
  expect(before).toMatchObject({ seat: false, gold: true });
  expect(before!.z).toBeCloseTo(up!.z, 5); // die Matte liegt oben auf der Höhe der Krone
  const rim = await game.evaluate(
    (node, m) => {
      const el = node as unknown as Game;
      const steps = [
        [1, 0, 'e'],
        [-1, 0, 'w'],
        [0, 1, 's'],
        [0, -1, 'n'],
      ] as const;
      // die Rinne geht vom Brett weg; das Randfeld liegt auf der anderen Seite, von dort geht es in ihrer Richtung
      const [dx, dy, dir] = steps.find(([sx, sy]) => el.world.cell(m.x + sx, m.y + sy).deco === 'baumrutsche')!;
      const p = { x: m.x - dx, y: m.y - dy, dir };
      el.state = { ...el.state, player: p };
      el.lift();
      return p;
    },
    { x: before!.x, y: before!.y },
  );
  await ticks(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).state.deck?.ride ?? null)).toBe('seilzug');
  // auf die Matte und hinab: Takt für Takt mit Bild in einem Aufruf, je Bild die Matte
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), rim.dir);
  await ticks(page, 1);
  expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id)).toBe('baumrutsche');
  const poses = await game.evaluate(async (node, frame) => {
    const el = node as unknown as Omit<Game, 'apply'> & {
      apply(cmd: { type: 'tick'; held: unknown }): void;
      frame(t: number): void;
      pace: { held(): unknown };
    };
    const clock = (window as unknown as { __MW_TEST: { ms: number; idle(el: unknown): Promise<void> | null } })
      .__MW_TEST;
    const out: { x: number; y: number; z: number; yaw?: number; go: boolean }[] = [];
    for (let i = 0; i < 120 && el.state.ride; i++) {
      for (const k of [0, 1]) {
        await clock.idle(el);
        clock.ms += frame;
        if (!k) el.apply({ type: 'tick', held: el.pace.held() });
        el.frame(performance.now());
        const b = el.rides.find((r) => r.id === 'ride:baumrutsche');
        if (b?.seat) out.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, go: el.state.ride?.phase === 'go' });
      }
    }
    return out;
  }, FRAME_MS);
  if (webgl) await drawEvery(page, 1);
  await ticks(page, 4);
  await render(page, 4);
  const going = poses.filter((p) => p.go);
  expect(going.length).toBeGreaterThan(40);
  expect(going[0]!.z).toBeCloseTo(up!.z, 1); // oben an der Krone los
  expect(going.filter((p, i) => i && p.z > going[i - 1]!.z + 1e-9)).toEqual([]); // nur bergab
  const step = going.slice(1).map((p, i) => Math.hypot(p.x - going[i]!.x, p.y - going[i]!.y, p.z - going[i]!.z));
  expect(Math.max(...step)).toBeLessThan(0.5); // kein Sprung (je Bild von 50 ms)
  expect(step.filter((d) => d > 1e-6).length).toBeGreaterThan(30); // stufenlos
  // im weiten Bogen zur Seite (#175 D5): Die Matte weicht von der geraden Linie zwischen Start und Ziel ab, in 3D mit
  // stufenlosem Kurs, je Bild höchstens die Grenze des Guards (`MAX_TURN` 0,12)
  const [g0, g1] = [going[0]!, going.at(-1)!];
  const aside = going.map(
    (p) => Math.abs((p.x - g0.x) * (g1.y - g0.y) - (p.y - g0.y) * (g1.x - g0.x)) / Math.hypot(g1.x - g0.x, g1.y - g0.y),
  );
  expect(Math.max(...aside)).toBeGreaterThan(0.3);
  if (test.info().project.name === '3d') {
    expect(going.filter((p) => p.yaw === undefined)).toEqual([]);
    const turns = going
      .slice(1)
      .map((p, i) => Math.abs(Math.atan2(Math.sin(p.yaw! - going[i]!.yaw!), Math.cos(p.yaw! - going[i]!.yaw!))));
    expect(Math.max(...turns)).toBeLessThan(0.12);
  }
  const down = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    const c = el.world.cell(x, y);
    return {
      deck: el.state.deck ?? null,
      ride: el.state.ride?.id ?? null,
      x,
      y,
      h: c.h,
      ground: !c.solid && c.ground !== 'water',
    };
  });
  expect(down).toMatchObject({ deck: null, ride: null, ground: true });
  const last = going.at(-1)!;
  expect(last.z).toBeLessThan(down.h + 0.5); // unten auf dem Kissen angekommen
  expect(Math.max(Math.abs(down.x - Math.round(last.x)), Math.abs(down.y - Math.round(last.y)))).toBe(1); // daneben
  const cushion = await game.evaluate((node, p) => (node as unknown as Game).world.cell(p.x, p.y).deco, {
    x: Math.round(last.x),
    y: Math.round(last.y),
  });
  expect(cushion).toBe('rutschkissen');
  expect(await mat()).toMatchObject({ seat: false, gold: false, x: before!.x, y: before!.y }); // wieder oben, ohne Gold
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Äpfel oben auf der Krone (#161 Aufgabe B4) über den Entwickler-Schalter (`?entwickler=wald,fahrt`), beim ersten Besuch:
// Schon unten liegen zehn Apfelnester oben auf der Krone (Körper auf ihrer Höhe, rote und grüne Äpfel). Mit dem Seilzug
// hinauf; gleich vor dem Feld zum Aussteigen liegt das erste Nest, im Bild sind dort rote Äpfel zu sehen. Ein Schritt
// darauf: Die Äpfel kommen in den Korb auf dem Rücken (die Figur geht weiter, bleibt oben), das Nest ist leer, im Bild
// dort kein Rot mehr; es wächst langsam nach (#168 Aufgabe C3): Nach 40 s Spielzeit (früher wäre es nach 30 s wieder voll)
// ist es noch leer und steht in der Schlange `packs.wald.aepfel`. Unten am Futtertrog des Waldbetts kommen sie hinein
// wie Beeren, der Korb ist leer. 2D und 3D, gespeichert wird im Entwickler-Schalter nichts, ohne Fehler
test(
  'Spiel: Äpfel oben auf der Krone sammeln und unten in den Futtertrog bringen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Body = { id: string; x: number; y: number; z: number; parts: readonly (number | string)[][] };
    type Game = {
      world: {
        cell(x: number, y: number): { solid: boolean; ground: string; h: number; deco: string | null };
        homes: { wald: { food: [number, number] } };
      };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        ride?: { id: string };
        deck?: { ride: string; z: number };
        basket: boolean;
        apples?: boolean;
        packs: { wald?: { aepfel?: { leer: string[]; wuchs: number } } };
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
      r3d: unknown;
    };
    const RED = '#c8323a';
    const GREEN = '#79b83a';
    const game = await openGame(page, { clock: true, dev: 'wald,fahrt' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const nests = () =>
      game.evaluate(
        (node, [r, g]) =>
          (node as unknown as Game).rides
            .filter((b) => b.id.startsWith('wald:apfel:'))
            .map((b) => ({
              x: b.x,
              y: b.y,
              z: b.z,
              red: b.parts.filter((p) => p[6] === r).length,
              green: b.parts.filter((p) => p[6] === g).length,
            })),
        [RED, GREEN] as const,
      );
    // vor den Korb stellen (ohne Tiere), dabei liegen die Nester schon oben auf der Krone
    const at = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:seilzug')!;
      el.state = { ...el.state, animals: [], player: { x: b.x, y: b.y + 1, dir: 'n' } };
      el.lift();
      return { x: b.x, y: b.y, floor: b.z };
    });
    await ticks(page, 2);
    await render(page, 2);
    const below = await nests();
    expect(below).toHaveLength(10);
    for (const n of below) {
      expect(n.z - at.floor).toBeCloseTo(3.6, 5); // oben auf der Krone
      expect(n.red * n.green).toBeGreaterThan(0); // rote und grüne Äpfel
    }
    // hinauf
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n', fresh: true }));
    for (let i = 0; i < 60; i++) {
      await ticks(page, 1);
      if (await game.evaluate((node) => !!(node as unknown as Game).state.deck)) break;
    }
    await ticks(page, 4);
    await render(page, 6);
    const exit = await game.evaluate((node) => (node as unknown as Game).state.player);
    expect([exit.x, exit.y]).toEqual([at.x, at.y + 1]);
    const first = (await nests()).find((n) => n.x === exit.x && n.y === exit.y + 1)!;
    expect(first).toBeDefined(); // gleich vor dem Feld zum Aussteigen
    expect(first.red).toBeGreaterThan(first.green); // das erste Nest: mehr rote
    // im Bild: rote Äpfel im Nest (das Kind steht zwei Felder daneben)
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    const redAt = async () => {
      await ticks(page, 2);
      await render(page, 10);
      const [sx, sy] = await game.evaluate(
        (node, n) => (node as unknown as Game).project(n.x + 0.5, n.y + 0.5, n.z + 0.4),
        first,
      );
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, x, y]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(Math.round(x) - 15, Math.round(y) - 15, 31, 31).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4)
            if (d[i]! > 120 && d[i]! > d[i + 1]! + 60 && d[i]! > d[i + 2]! + 40) n++;
          return n;
        },
        [shot.toString('base64'), sx, sy] as const,
      );
    };
    const aside = async () => {
      await game.evaluate((node, p) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, player: { x: p.x + 2, y: p.y, dir: 's' } };
        el.lift();
      }, first);
    };
    await aside();
    const full = await redAt();
    expect(full).toBeGreaterThan(3);
    // zurück vor das Nest und darauf: Die Äpfel kommen in den Korb, sie bleibt oben und steht auf dem Nest
    await game.evaluate((node, p) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, player: { x: p.x, y: p.y, dir: 's' } };
    }, exit);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's', fresh: true }));
    await ticks(page, 2);
    await render(page, 2);
    const picked = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { p: el.state.player, basket: el.state.basket, apples: !!el.state.apples, deck: !!el.state.deck };
    });
    expect(picked).toMatchObject({ basket: true, apples: true, deck: true });
    expect([picked.p.x, picked.p.y]).toEqual([first.x, first.y]);
    const empty = (await nests()).find((n) => n.x === first.x && n.y === first.y)!;
    expect(empty.red + empty.green).toBe(0);
    await aside();
    expect(await redAt()).toBeLessThan(full / 3); // im Bild: kein Rot mehr im Nest
    // langsam nachwachsen: nach 40 s Spielzeit noch leer, in der Schlange der leeren Nester (#168 C3)
    await ticks(page, 400);
    await render(page, 2);
    expect((await nests()).find((n) => n.x === first.x && n.y === first.y)).toMatchObject({ red: 0, green: 0 });
    const queue = await game.evaluate((node) => (node as unknown as Game).state.packs.wald?.aepfel);
    expect(queue?.leer).toEqual([`${first.x},${first.y}`]);
    expect(queue?.wuchs).toBeGreaterThanOrEqual(400);
    // unten an den Futtertrog des Waldbetts (hingestellt) und hinein wie mit Beeren
    const fed = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [fx, fy] = el.world.homes.wald.food;
      const from = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ]
        .map(([dx, dy]) => [fx + dx!, fy + dy!] as const)
        .find(([x, y]) => !el.world.cell(x, y).solid && !el.world.cell(x, y).deco)!;
      el.state = { ...el.state, deck: undefined, player: { x: from[0], y: from[1], dir: 'n' } };
      el.lift();
      const dir = fx > from[0] ? 'e' : fx < from[0] ? 'w' : fy > from[1] ? 's' : 'n';
      el.apply({ type: 'move', dir, fresh: true });
      return { trough: el.world.cell(fx, fy).deco, basket: el.state.basket, apples: !!el.state.apples };
    });
    expect(fed).toEqual({ trough: 'trough', basket: false, apples: false });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Die acht Tierarten der Wald-Welt (#147 Aufgabe 4: Rehkitz, Specht, Frischling, Biber, Eichelhäher, Waldkauz-Küken,
// Waschbär, Zapfling) über den Entwickler-Schalter (`?entwickler=wald`): je vier wohnen dort, mit Modell aus dem Paket
// (vom ersten Besuch an), keins im Wasser; die vier jungen Spechte schauen aus ihren Löchern im Riesenbaum (Sitzplatz
// vor dem Loch). Die Figur stellt sich vor den Specht im vorderen Loch: Am Punkt des Lochs hängt das Bild davon ab, ob er
// darin sitzt (2D und 3D). Sie läuft hinein, er ist getroffen und folgt; dann Rehkitz und Biber ebenso. Gespeichert wird
// nichts, ohne Fehler
test(
  'Spiel: die acht Tierarten der Wald-Welt, Spechte im Riesenbaum, treffen und folgen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; h: number; perch?: number; perchDir?: string; deco: string | null };
    type Animal = { id: string; species: string; x: number; y: number; realm: string; mode: string };
    type Game = {
      world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string }; animals: Animal[]; met: string[] };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
    };
    const game = await openGame(page, { clock: true, dev: 'wald' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    await render(page, 2);
    const census = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mine = el.state.animals.filter((a) => a.realm === 'wald');
      const spechte = mine.filter((a) => a.species === 'jungspecht');
      return {
        kinds: [...new Set(mine.map((a) => a.species))].sort(),
        count: mine.length,
        wet: mine.filter((a) => el.world.cell(a.x, a.y).ground === 'water').length,
        holes: spechte.map((a) => el.world.cell(a.x, a.y).perchDir ?? null).sort(),
      };
    });
    expect(census).toEqual({
      kinds: ['biber', 'eichelhaeher', 'frischling', 'jungspecht', 'rehkitz', 'waldkauz', 'waschbaer', 'zapfling'],
      count: 32,
      wet: 0,
      holes: ['s', 's', 's', 's'], // seit Aufgabe 5 alle vier Löcher vorn am Stamm
    });
    // der Specht im vorderen Loch: die Figur steht ein Feld vor ihm (Süden) und schaut zu ihm
    const specht = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const a = el.state.animals.find((t) => t.species === 'jungspecht' && el.world.cell(t.x, t.y).perchDir === 's')!;
      const c = el.world.cell(a.x, a.y);
      const others = el.state.animals.filter((t) => t.x !== a.x || t.y !== a.y + 1);
      el.state = { ...el.state, animals: others, player: { x: a.x, y: a.y + 1, dir: 'n' } };
      el.lift();
      return { id: a.id, x: a.x, y: a.y, z: c.h + c.perch! + 0.13 };
    });
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    /** die Bildpunkte im Quadrat 9 × 9 um den Kopf des Spechts im Loch */
    const atHole = async () => {
      await render(page, 6);
      const [x, y] = await game.evaluate(
        (node, p) => (node as unknown as Game).project(p.x + 0.5, p.y + 0.14, p.z),
        specht,
      );
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, px, py]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return [...ctx.getImageData(Math.round(px) - 4, Math.round(py) - 4, 9, 9).data];
        },
        [shot.toString('base64'), x, y] as const,
      );
    };
    await ticks(page, 2);
    const inHole = await atHole();
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n' }));
    await ticks(page, 2);
    const met = await game.evaluate((node, who) => {
      const el = node as unknown as Game;
      return { met: el.state.met.includes(who), mode: el.state.animals.find((t) => t.id === who)?.mode };
    }, specht.id);
    expect(met).toEqual({ met: true, mode: 'follow' });
    const empty = await atHole();
    let diff = 0;
    for (let i = 0; i < inHole.length; i += 4)
      diff += Math.hypot(inHole[i]! - empty[i]!, inHole[i + 1]! - empty[i + 1]!, inHole[i + 2]! - empty[i + 2]!);
    // sitzt er im Loch, sieht man ihn (schwarz, weiße Wangen, rote Kappe); danach ist das Loch leer
    expect(diff / 81, JSON.stringify({ webgl })).toBeGreaterThan(20);
    for (const species of ['rehkitz', 'biber']) {
      const dir = await game.evaluate((node, sp) => {
        const el = node as unknown as Game;
        const a = el.state.animals.find((t) => t.id === `wald:${sp}`)!;
        const sides = [
          [0, 1, 'n'],
          [1, 0, 'w'],
          [-1, 0, 'e'],
          [0, -1, 's'],
        ] as const;
        for (const [dx, dy, d] of sides) {
          const [x, y] = [a.x + dx, a.y + dy];
          const c = el.world.cell(x, y);
          if (c.solid || c.ground === 'water' || el.world.realm(x, y) !== 'wald') continue;
          if (el.state.animals.some((t) => t.x === x && t.y === y)) continue;
          el.state = { ...el.state, player: { x, y, dir: d } };
          el.lift();
          return d;
        }
        return null;
      }, species);
      expect(dir, species).not.toBeNull();
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir!);
      await ticks(page, 2);
      const seen = await game.evaluate((node, who) => {
        const el = node as unknown as Game;
        return { met: el.state.met.includes(who), mode: el.state.animals.find((t) => t.id === who)?.mode };
      }, `wald:${species}`);
      expect(seen, species).toEqual({ met: true, mode: 'follow' });
      await render(page, 3);
    }
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Pyramide außen (#217 Aufgabe 11) über den Entwickler-Schalter (`?entwickler=sand`; Seed 3: Die Tür schaut nach Norden,
// die Pyramide liegt im Bild vor der Figur): Die Figur läuft nacheinander in die sechs Feuerschalen, Glitzi pustet jede
// an (die Flamme steht im Bild, `packs.sand.fackeln`), mit der sechsten zieht der Sturm einmal ab (`sturm` genau einmal;
// danach keine Glocke mehr, nur die Haufen am Fuß). Gespeichert über den echten Weg des Spiels (der Schalter speichert
// sonst nichts) und neu geladen: Die Schalen brennen, der Sturm ist sofort fort, die Türnische ist begehbar, und die Figur
// in der Nische bleibt zu sehen, obwohl die Pyramide im Bild vor ihr steht (durchscheinend). In 2D und 3D, ohne Fehler
test(
  'Spiel: Pyramide außen, sechs Feuerschalen anzünden, der Sturm zieht einmal ab, nach dem Neuladen frei, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { deco: string | null; note?: number; solid?: boolean; ground: string; h: number };
    type Ev = { type: string; ort?: string; n?: number };
    type Game = {
      world: {
        cell(x: number, y: number): Cell;
        realm(x: number, y: number): string;
        gates: Map<string, { out: [number, number] }>;
      };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        packs: { sand?: { fackeln?: number[] } };
      };
      rides: readonly { id: string; key: string }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
      save(): void;
      react(events: Ev[]): void;
      project(x: number, y: number, z: number): [number, number];
      dev: boolean;
      store: unknown;
    };
    const game = await openGame(page, { clock: true, dev: 'sand', seed: 3 });
    const webgl = await expectView(page);
    const wake = async () => {
      await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
      await ticks(page, 3);
      // die Antworten mitschreiben (Ereignisse, wie das Spiel sie bekommt)
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const w = window as unknown as { __mwEvents: Ev[] };
        w.__mwEvents = [];
        const react = el.react.bind(el);
        el.react = (events) => {
          w.__mwEvents.push(...events.map((e) => ({ type: e.type, ort: e.ort, n: e.n })));
          react(events);
        };
      });
    };
    const heard = (ort: string) =>
      page.evaluate(
        (o) =>
          (window as unknown as { __mwEvents: Ev[] }).__mwEvents.filter((e) => e.type === 'sandort' && e.ort === o),
        ort,
      );
    const rides = async () => {
      await render(page, 2);
      return game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.id));
    };
    await wake();
    // die Lage: Tür (Fußfelder der Pyramide mit Note 1), die sechs Schalen, die Richtung aus der Tür (`face`)
    const geo = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const out = el.world.gates.get('sand')!.out;
      const { x: px, y: py } = el.state.player;
      const door: [number, number][] = [];
      const bowls: [number, number][] = [];
      for (let y = py - 140; y <= py + 140; y++)
        for (let x = px - 140; x <= px + 140; x++) {
          const c = el.world.cell(x, y);
          if (c.deco === 'pyramide' && c.note === 1 && el.world.realm(x, y) === 'sand') door.push([x, y]);
          if (c.deco === 'feuerschale' && el.world.realm(x, y) === 'sand') bowls[c.note!] = [x, y];
        }
      return { face: [0 - out[0], 0 - out[1]] as [number, number], door, bowls }; // ohne -0
    });
    expect(geo.face).toEqual([0, -1]); // die Pyramide liegt zur Kamera
    expect(geo.door).toHaveLength(2);
    expect(geo.bowls.filter(Boolean)).toHaveLength(6);
    expect(await rides()).toContain('sand:sturm');
    /** Die Figur neben die Stelle (x, y) stellen (ein freies Feld der Wüste), zu ihr schauend, ohne Tiere in der Nähe */
    const beside = (at: [number, number]) =>
      game.evaluate((node, [x, y]) => {
        const el = node as unknown as Game;
        const sides = [
          [0, 1, 'n'],
          [-1, 0, 'e'],
          [1, 0, 'w'],
          [0, -1, 's'],
        ] as const;
        for (const [dx, dy, dir] of sides) {
          const [fx, fy] = [x + dx, y + dy];
          const c = el.world.cell(fx, fy);
          if (c.solid || c.deco || c.ground === 'water' || el.world.realm(fx, fy) !== 'sand') continue;
          const animals = el.state.animals.filter((a) => Math.hypot(a.x - fx, a.y - fy) > 4);
          el.state = { ...el.state, animals, player: { x: fx, y: fy, dir } };
          el.lift();
          return dir;
        }
        return null;
      }, at);
    const dirOf = ([dx, dy]: [number, number]) => (dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n');
    // die sechs Schalen der Reihe nach: hineinlaufen, Glitzi pustet, die Flamme steht
    for (let n = 0; n < 6; n++) {
      const dir = await beside(geo.bowls[n]!);
      expect(dir, `Schale ${n}`).not.toBeNull();
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir!);
      await ticks(page, 12);
      const lit = await game.evaluate((node) => (node as unknown as Game).state.packs.sand?.fackeln);
      expect(lit, `Schale ${n}`).toEqual([0, 1, 2, 3, 4, 5].slice(0, n + 1));
      expect(await rides(), `Flamme ${n}`).toContain(`sand:flamme:${n}`);
    }
    expect((await heard('fackel')).map((e) => e.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(await heard('sturm')).toHaveLength(1);
    // der Abzug (etwa 10 s), danach keine Glocke, nur die Haufen; eine brennende Schale wärmt nur noch die Hände
    expect(await rides()).toContain('sand:sturm');
    await ticks(page, 105);
    const after = await rides();
    expect(after.some((id) => id.startsWith('sand:sturm'))).toBe(false);
    expect(after.filter((id) => id.startsWith('sand:haufen'))).toHaveLength(10);
    const dir0 = await beside(geo.bowls[0]!);
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir0!);
    await ticks(page, 3);
    expect(await heard('sturm')).toHaveLength(1);
    expect((await heard('warm')).length).toBeGreaterThan(0);
    // speichern über den echten Weg des Spiels (der Schalter blickt sonst nur hinein) und neu laden
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      [el.dev, el.store] = [false, localStorage];
      el.save();
      el.dev = true;
    });
    const stored = await page.evaluate(() => {
      const index = JSON.parse(localStorage.getItem('larmic.games.index') ?? '{}') as { current?: string };
      const w = JSON.parse(localStorage.getItem(`larmic.games.world.${index.current}`) ?? '{}') as {
        packs?: { sand?: { fackeln?: number[] } };
      };
      return w.packs?.sand?.fackeln;
    });
    expect(stored).toEqual([0, 1, 2, 3, 4, 5]);
    await reloadGame(page);
    // der Schalter merkt sich nicht, dass der Hinweis für Eltern gelesen ist: Er kann wiederkommen
    const info = page.getByRole('button', { name: /Verstanden/ });
    if (await info.isVisible()) await info.click();
    expect(await expectView(page)).toBe(webgl);
    await wake();
    expect(await game.evaluate((node) => (node as unknown as Game).state.packs.sand?.fackeln)).toEqual([
      0, 1, 2, 3, 4, 5,
    ]);
    const reloaded = await rides();
    expect(reloaded.some((id) => id.startsWith('sand:sturm'))).toBe(false); // sofort fort, kein zweiter Abzug
    expect(reloaded.filter((id) => id.startsWith('sand:flamme'))).toHaveLength(6);
    // die Türnische ist begehbar: vom Pflaster davor zwei Schritte hinein, bis vor die Tür
    const [d0] = geo.door;
    const [fx, fy] = geo.face;
    const toDoor = dirOf([-fx, -fy]);
    await game.evaluate(
      (node, [x, y, dir]) => {
        const el = node as unknown as Game;
        const animals = el.state.animals.filter((a) => Math.hypot(a.x - x, a.y - y) > 5);
        el.state = { ...el.state, animals, player: { x, y, dir } };
        el.lift();
      },
      [d0![0] + fx * 3, d0![1] + fy * 3, toDoor] as const,
    );
    for (let k = 0; k < 2; k++) {
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), toDoor);
      await ticks(page, 4);
    }
    const inside = await game.evaluate((node) => {
      const { x, y } = (node as unknown as Game).state.player;
      return [x, y];
    });
    expect(inside).toEqual([d0![0] + fx, d0![1] + fy]);
    expect(await heard('wind')).toEqual([]);
    // die Figur in der Nische bleibt zu sehen, obwohl die Pyramide im Bild vor ihr steht: am Punkt ihres Körpers hängt das
    // Bild davon ab, ob sie dort steht (daneben in der Nische steht sie nicht mehr dort). In 3D verdeckte die Pyramide sie
    // dort ohne das Durchscheinen (geprüft: ohne `see` schlägt dieser Schritt fehl); in 2D ist der Blick flacher, dort
    // steht sie frei, und der Schritt zeigt, dass nichts sie verdeckt
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    const torso = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return { x: x + 0.5, y: y + 0.5, z: el.world.cell(x, y).h + 0.8 };
    });
    const pixels = async (p: { x: number; y: number; z: number }) => {
      await render(page, 6);
      const [x, y] = await game.evaluate((node, q) => (node as unknown as Game).project(q.x, q.y, q.z), p);
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, px, py]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return [...ctx.getImageData(Math.round(px) - 4, Math.round(py) - 4, 9, 9).data];
        },
        [shot.toString('base64'), x, y] as const,
      );
    };
    const shown = await pixels(torso);
    const other = geo.door.find(([x]) => x !== inside[0])!;
    await game.evaluate(
      (node, [x, y]) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, player: { ...el.state.player, x: x!, y: y! } };
        el.lift();
      },
      [other[0] + fx, other[1] + fy],
    );
    const gone = await pixels(torso);
    let diff = 0;
    for (let i = 0; i < shown.length; i += 4)
      diff += Math.hypot(shown[i]! - gone[i]!, shown[i + 1]! - gone[i + 1]!, shown[i + 2]! - gone[i + 2]!);
    expect(diff / 81, JSON.stringify({ webgl })).toBeGreaterThan(20);
    expect(errors).toEqual([]);
  },
);

// Pyramidenplatte und Eingang (#217 Aufgabe 11c) über den Entwickler-Schalter (`?entwickler=sand`; Seed 3: Das Sandtor
// liegt im Süden, die Pyramide im Bild unten, ihre Tür schaut weg von der Kamera, genau wie im Spieltest des Vaters):
// Alle sechs Feuerschalen brennen, die Figur steht auf der goldenen Platte. In 3D dreht die Kamera weich zum Eingang
// (Lage Süd, −155° wie am Tor im Süden), keine Postkarte; in 2D kommt nach einer Sekunde die Postkarte des Eingangs. Die
// drei Katzen wachen auf und schauen her, die Augen glühen; runter von der Platte dreht die Kamera zurück, die Postkarte
// geht. Gespeichert wird nichts, ohne Fehler
test(
  'Spiel: Pyramidenplatte, die Kamera dreht zum Eingang (3D), Postkarte (2D), die Katzen schauen her, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Game = {
      world: { cell(x: number, y: number): { deco: string | null }; gates: Map<string, { out: [number, number] }> };
      state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown>; animals: unknown[] };
      rides: readonly { id: string; key: string }[];
      gl3d: { turn: { view: { yaw: number } } | null } | null;
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
    };
    const game = await openGame(page, { clock: true, dev: 'sand', seed: 3 });
    const webgl = await expectView(page);
    if (webgl) await drawEvery(page, 10);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 3);
    const plate = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      for (let y = py - 140; y <= py + 140; y++)
        for (let x = px - 140; x <= px + 140; x++)
          if (el.world.cell(x, y).deco === 'pyramidenplatte') {
            const packs = { ...el.state.packs, sand: { fackeln: [0, 1, 2, 3, 4, 5] } };
            el.state = { ...el.state, player: { x, y, dir: 's' }, packs, animals: [] };
            el.lift();
            return { x, y, out: el.world.gates.get('sand')!.out };
          }
      return null;
    });
    expect(plate?.out).toEqual([0, 1]); // die Pyramide liegt im Süden, im Bild unten
    const card = page.locator('canvas.mw-card');
    const heads = () =>
      game.evaluate((node) =>
        (node as unknown as Game).rides.filter((r) => r.id.startsWith('sand:katze:')).map((r) => r.key),
      );
    // die Drehung lädt nach, sobald die Figur dem Eingang nah ist (3D), die Postkarte mit ihrem ersten Bild (2D)
    if (webgl)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node) => !!(node as unknown as Game).gl3d?.turn);
        })
        .toBe(true);
    await play(page, 4500);
    const shown = () =>
      expect.poll(async () => {
        await render(page);
        return (await card.getAttribute('class')) ?? '';
      });
    // die Katzen sind wach, schauen her, die Augen glühen (oder blinzeln gerade)
    const keys = await heads();
    expect(keys).toHaveLength(3);
    for (const k of keys) expect(k).toMatch(/:(glut|zu):/);
    if (webgl) {
      expect(await game.evaluate((node) => (node as unknown as Game).gl3d?.turn?.view.yaw ?? 0)).toBeLessThan(-140);
      await expect(card).not.toHaveClass(/on/); // mit Bewegung dreht die Kamera, keine Postkarte
    } else await shown().toMatch(/\bon\b/);
    // runter von der Platte (vom Eingang weg): die Kamera dreht zurück, die Postkarte geht
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n', fresh: true }));
    await play(page, 4500);
    await shown().not.toMatch(/\bon\b/);
    if (webgl)
      expect(await game.evaluate((node) => (node as unknown as Game).gl3d?.turn?.view.yaw ?? 0)).toBeCloseTo(0, 1);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Buddelstellen der Wüste (#217 Aufgabe 11b) über den Entwickler-Schalter (`?entwickler=sand`, Seed 1): Die Figur läuft
// auf die Stelle 0, kniet und buddelt (das Loch im Bild, sie bleibt stehen), dann kommt die Sandrose heraus (`fund`
// genau einmal). Gespeichert über den echten Weg des Spiels (der Schalter speichert sonst nichts) und neu geladen: Der
// Fund ist im Album (`packs.sand.funde`), die Stelle ist heute schon gebuddelt (glatter Sand, wieder darauf: nur `zu`,
// kein zweiter Fund). In 2D und 3D, ohne Fehler
test(
  'Spiel: Buddelstelle der Wüste, buddeln, Fund ins Album, nach dem Neuladen heute schon gebuddelt, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Ev = { type: string; ort?: string; n?: number };
    type Game = {
      world: { cell(x: number, y: number): { deco: string | null; note?: number; solid?: boolean; ground: string } };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        packs: { sand?: { funde?: number[]; buddel?: { tag: number; heute: number[] } } };
      };
      rides: readonly { id: string; key: string }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
      save(): void;
      react(events: Ev[]): void;
      dev: boolean;
      store: unknown;
    };
    const game = await openGame(page, { clock: true, dev: 'sand', seed: 1 });
    const webgl = await expectView(page);
    const wake = async () => {
      await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
      await ticks(page, 3);
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const w = window as unknown as { __mwEvents: Ev[] };
        w.__mwEvents = [];
        const react = el.react.bind(el);
        el.react = (events) => {
          w.__mwEvents.push(...events.map((e) => ({ type: e.type, ort: e.ort, n: e.n })));
          react(events);
        };
      });
    };
    const heard = (ort: string) =>
      page.evaluate(
        (o) =>
          (window as unknown as { __mwEvents: Ev[] }).__mwEvents.filter((e) => e.type === 'sandort' && e.ort === o),
        ort,
      );
    const rides = async () => {
      await render(page, 2);
      return game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.key));
    };
    await wake();
    // die Stelle 0 suchen und die Figur links daneben stellen, Blick nach Osten
    const spot = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      for (let y = py - 140; y <= py + 140; y++)
        for (let x = px - 140; x <= px + 140; x++) {
          const c = el.world.cell(x, y);
          if (c.deco === 'buddelstelle' && c.note === 0) return [x, y] as [number, number];
        }
      return null;
    });
    expect(spot).not.toBeNull();
    const [sx, sy] = spot!;
    const beside = () =>
      game.evaluate(
        (node, [x, y]) => {
          const el = node as unknown as Game;
          const animals = el.state.animals.filter((a) => Math.hypot(a.x - x, a.y - y) > 4);
          el.state = { ...el.state, animals, player: { x: x - 1, y, dir: 'e' } };
          el.lift();
        },
        [sx, sy] as const,
      );
    await beside();
    expect(await rides()).toContain('sand:buddel:welle');
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'e', fresh: true }));
    await ticks(page, 4);
    const at = () =>
      game.evaluate((node) => [(node as unknown as Game).state.player.x, (node as unknown as Game).state.player.y]);
    expect(await at()).toEqual([sx, sy]);
    expect((await rides()).some((k) => k.startsWith('sand:loch:'))).toBe(true);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'e', fresh: true }));
    await ticks(page, 2);
    expect(await at()).toEqual([sx, sy]); // beim Buddeln bleibt sie stehen
    await ticks(page, 12);
    expect((await heard('fund')).map((e) => e.n)).toEqual([0]);
    expect((await rides()).some((k) => k.startsWith('sand:fund:0'))).toBe(true);
    expect(await game.evaluate((node) => (node as unknown as Game).state.packs.sand?.funde)).toEqual([0]);
    // speichern über den echten Weg des Spiels und neu laden
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      [el.dev, el.store] = [false, localStorage];
      el.save();
      el.dev = true;
    });
    const stored = await page.evaluate(() => {
      const index = JSON.parse(localStorage.getItem('larmic.games.index') ?? '{}') as { current?: string };
      const w = JSON.parse(localStorage.getItem(`larmic.games.world.${index.current}`) ?? '{}') as {
        packs?: { sand?: { funde?: number[]; buddel?: { heute?: number[] } } };
      };
      return [w.packs?.sand?.funde, w.packs?.sand?.buddel?.heute];
    });
    expect(stored).toEqual([[0], [0]]);
    await reloadGame(page);
    const info = page.getByRole('button', { name: /Verstanden/ });
    if (await info.isVisible()) await info.click();
    expect(await expectView(page)).toBe(webgl);
    await wake();
    expect(await game.evaluate((node) => (node as unknown as Game).state.packs.sand?.funde)).toEqual([0]);
    await beside();
    const keys = await rides();
    expect(keys).toContain('sand:buddel:glatt');
    expect(keys.some((k) => k.startsWith('sand:loch:'))).toBe(false);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'e', fresh: true }));
    await ticks(page, 20);
    expect(await heard('zu')).toHaveLength(1);
    expect(await heard('buddeln')).toEqual([]);
    expect(await heard('fund')).toEqual([]);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(errors).toEqual([]);
  },
);

// Die acht Tierarten der Wüste (#217 Aufgabe 4: Kamel, Fennek, Springmaus, Strauß, Sandflughuhn, Oryx, Klippschliefer,
// Chamäleon) über den Entwickler-Schalter (`?entwickler=sand`): je vier wohnen dort, mit Modell aus dem Paket (vom ersten
// Besuch an), keins im Wasser. Jede Art ist zu sehen: Ihr erstes Tier steht allein auf dem Spurenfeld, die Figur zwei
// Felder davor; am Punkt des Tiers hängt das Bild davon ab, ob es dort steht (2D und 3D; auch die kleine Springmaus). Dann läuft die Figur in Kamel
// und Fennek hinein: getroffen, sie folgen. Gespeichert wird nichts, ohne Fehler
test(
  'Spiel: die acht Tierarten der Wüste, zu sehen, treffen und folgen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; h: number; deco: string | null };
    type Animal = { id: string; species: string; x: number; y: number; realm: string; mode: string; dir: string };
    type Game = {
      world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string }; animals: Animal[]; met: string[] };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
    };
    const game = await openGame(page, { clock: true, dev: 'sand' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    await render(page, 2);
    const census = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mine = el.state.animals.filter((a) => a.realm === 'sand');
      return {
        kinds: [...new Set(mine.map((a) => a.species))].sort(),
        count: mine.length,
        wet: mine.filter((a) => el.world.cell(a.x, a.y).ground === 'water').length,
      };
    });
    expect(census).toEqual({
      kinds: ['chamaeleon', 'fennek', 'kamel', 'klippschliefer', 'oryx', 'sandflughuhn', 'springmaus', 'strauss'],
      count: 32,
      wet: 0,
    });
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    /** die Bildpunkte im Quadrat 9 × 9 um den Punkt (x, y, z) der Welt */
    const pixels = async (p: { x: number; y: number; z: number }) => {
      await render(page, 6);
      const [x, y] = await game.evaluate((node, q) => (node as unknown as Game).project(q.x, q.y, q.z), p);
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, px, py]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return [...ctx.getImageData(Math.round(px) - 4, Math.round(py) - 4, 9, 9).data];
        },
        [shot.toString('base64'), x, y] as const,
      );
    };
    const all = await game.evaluate((node) => (node as unknown as Game).state.animals);
    for (const species of census.kinds) {
      // nur dieses Tier, auf dem Spurenfeld, wo der erste Fennek wohnt (ebener Sand ohne Palmen), es schaut zur Seite
      // (Osten); die Figur zwei Felder südlich davon. Kein Takt dazwischen: Es bleibt, wo es ist
      const at = await game.evaluate(
        (node, [sp, animals]) => {
          const el = node as unknown as Game;
          const home = animals.find((t) => t.id === 'sand:fennek')!;
          const a = { ...animals.find((t) => t.id === `sand:${sp}`)!, x: home.x, y: home.y, dir: 'e' };
          el.state = { ...el.state, animals: [a], player: { x: a.x, y: a.y + 2, dir: 'n' } };
          el.lift();
          return { x: a.x + 0.5, y: a.y + 0.5, z: el.world.cell(a.x, a.y).h + 0.15 };
        },
        [species, all] as const,
      );
      const shown = await pixels(at);
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, animals: [] };
        el.lift();
      });
      const gone = await pixels(at);
      let diff = 0;
      for (let i = 0; i < shown.length; i += 4)
        diff += Math.hypot(shown[i]! - gone[i]!, shown[i + 1]! - gone[i + 1]!, shown[i + 2]! - gone[i + 2]!);
      expect(diff / 81, `${species} ${JSON.stringify({ webgl })}`).toBeGreaterThan(20);
    }
    await game.evaluate((node, animals) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, animals };
      el.lift();
    }, all);
    for (const species of ['kamel', 'fennek']) {
      const dir = await game.evaluate((node, sp) => {
        const el = node as unknown as Game;
        const a = el.state.animals.find((t) => t.id === `sand:${sp}`)!;
        const sides = [
          [0, 1, 'n'],
          [1, 0, 'w'],
          [-1, 0, 'e'],
          [0, -1, 's'],
        ] as const;
        for (const [dx, dy, d] of sides) {
          const [x, y] = [a.x + dx, a.y + dy];
          const c = el.world.cell(x, y);
          if (c.solid || c.ground === 'water' || el.world.realm(x, y) !== 'sand') continue;
          if (el.state.animals.some((t) => t.x === x && t.y === y)) continue;
          el.state = { ...el.state, player: { x, y, dir: d } };
          el.lift();
          return d;
        }
        return null;
      }, species);
      expect(dir, species).not.toBeNull();
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir!);
      await ticks(page, 2);
      const seen = await game.evaluate((node, who) => {
        const el = node as unknown as Game;
        return { met: el.state.met.includes(who), mode: el.state.animals.find((t) => t.id === who)?.mode };
      }, `sand:${species}`);
      expect(seen, species).toEqual({ met: true, mode: 'follow' });
      await render(page, 3);
    }
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Orte der Wüstenwelt, die antworten (#217 Aufgabe 5), über den Entwickler-Schalter (`?entwickler=sand`): Die Figur
// tippt den tiefsten Klangkrug an (sie bleibt stehen, Sand hüpft heraus), die Sandburg (ein Turm wächst), gießt mit
// voller Kanne einen Kaktus im Kakteengarten (die Kanne ist leer, die Blüte geht auf), läuft auf den Kamm der singenden
// Düne (Körner tanzen) und kommt nah an den Erdmännchenbau (Köpfe ploppen). In 2D und 3D dieselben Körper, in 3D
// zeichnet der 3D-Teil die Dinge. Ohne Fehler
test(
  'Spiel: Orte der Wüste antworten, Krug, Sandburg, Kakteengarten, Düne und Erdmännchen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null; note?: number; h: number };
    type Body = { id: string; key: string; x: number; y: number };
    type Game = {
      world: { cell(x: number, y: number): Cell; realm(x: number, y: number): string };
      state: { player: { x: number; y: number; dir: string }; animals: { x: number; y: number }[]; bucket: boolean };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'sand' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    if (webgl)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node) => {
            const d = (node as unknown as Game).gl3d?.views.decos.decos;
            return !!d?.klangkrug && !!d.sandburg && !!d.gartenkaktus && !!d.erdbau;
          });
        })
        .toBe(true);
    /**
     * Die Figur auf freien Boden der Wüste stellen, `far` Felder vor einem Feld, auf das `is` passt (Art `deco`, `note`),
     * zu ihm schauend (Tiere ringsum fort); liefert Richtung und Feld
     */
    const besideOf = (deco: string | null, note: number | null, far = 1, bucket = false) =>
      game.evaluate(
        (node, [d, n, f, b]) => {
          const el = node as unknown as Game;
          const { x: px, y: py } = el.state.player;
          const things: [number, number][] = [];
          for (let y = py - 100; y <= py + 100; y++)
            for (let x = px - 100; x <= px + 100; x++) {
              const c = el.world.cell(x, y);
              if (c.deco !== d || (n !== null && c.note !== n) || el.world.realm(x, y) !== 'sand') continue;
              if (d === null && (c.solid || c.h !== 2)) continue;
              things.push([x, y]);
            }
          things.sort((p, q) => Math.hypot(p[0] - px, p[1] - py) - Math.hypot(q[0] - px, q[1] - py));
          const dirs = [
            ['e', 1, 0],
            ['w', -1, 0],
            ['n', 0, -1],
            ['s', 0, 1],
          ] as const;
          for (const [x, y] of things)
            for (const [dir, dx, dy] of dirs) {
              const ok = Array.from({ length: f }, (_, i) => el.world.cell(x - dx * (i + 1), y - dy * (i + 1))).every(
                (c) => !c.solid && !c.deco && c.ground !== 'water' && c.note !== n,
              );
              if (!ok) continue;
              const [fx, fy] = [x - dx * f, y - dy * f];
              const animals = el.state.animals.filter((a) => Math.hypot(a.x - x, a.y - y) > f + 3);
              el.state = { ...el.state, animals, bucket: b, player: { x: fx, y: fy, dir } };
              el.lift();
              return { dir, x, y };
            }
          return null;
        },
        [deco, note, far, bucket] as const,
      );
    const step = (dir: string) =>
      game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir);
    const player = () => game.evaluate((node) => (node as unknown as Game).state.player);
    const bodies = async (n: number) => {
      await ticks(page, n);
      await render(page, 2);
      return game.evaluate((node) => (node as unknown as Game).rides.map((b) => ({ ...b })));
    };
    // der tiefste Klangkrug: Die Figur bleibt stehen, Sand hüpft heraus
    const jug = await besideOf('klangkrug', 0);
    expect(jug).not.toBeNull();
    const before = await player();
    await step(jug!.dir);
    expect(await player()).toMatchObject({ x: before.x, y: before.y });
    expect((await bodies(3)).some((b) => b.id.startsWith(`sand:krug:${jug!.x},${jug!.y}:`))).toBe(true);
    // die Sandburg: ein Turm wächst
    const castle = await besideOf('sandburg', null);
    expect(castle).not.toBeNull();
    await step(castle!.dir);
    expect((await bodies(10)).filter((b) => b.id.startsWith(`sand:turm:${castle!.x},${castle!.y}:`))).toHaveLength(1);
    // mit voller Kanne in den Kakteengarten: Die Kanne ist leer, die Blüte geht auf
    const cactus = await besideOf('gartenkaktus', null, 1, true);
    expect(cactus).not.toBeNull();
    await step(cactus!.dir);
    expect(await game.evaluate((node) => (node as unknown as Game).state.bucket)).toBe(false);
    expect((await bodies(20)).find((b) => b.id === `sand:bluete:${cactus!.x},${cactus!.y}`)?.key).toBe('sand:bluete:1');
    // auf den Kamm der singenden Düne: Die Figur steht darauf, Körner tanzen
    const ridge = await besideOf(null, 1);
    expect(ridge).not.toBeNull();
    await step(ridge!.dir);
    expect(await player()).toMatchObject({ x: ridge!.x, y: ridge!.y });
    expect((await bodies(6)).some((b) => b.id.startsWith('sand:kamm:'))).toBe(true);
    // nah an den Erdmännchenbau: Die Köpfe ploppen
    const burrow = await besideOf('erdbau', null, 3);
    expect(burrow).not.toBeNull();
    await step(burrow!.dir);
    await ticks(page, 1);
    await step(burrow!.dir);
    expect((await bodies(8)).some((b) => b.key === 'sand:erdmaennchen:kopf')).toBe(true);
    expect(errors).toEqual([]);
  },
);

// Dünenrutsche der Wüstenwelt (#217 Aufgabe 6), über den Entwickler-Schalter (`?entwickler=sand,fahrt`): Die Figur steht
// oben auf dem Gipfel der großen Düne am Ende der Treppe vor dem Startplatz; die Rinne ist gezeichnet (in 3D in den
// Dingen der Wüste), die Palmblatt-Schale liegt oben. Ein Schritt in die Schale, sie gleitet Bild für Bild auf ihrem
// Bogen hinab (je 0,2 s abgetastet mit `sampleRide`: ohne Sprung, in 3D mit stufenlosem Kurs), immer an der Rinne, nie
// bergauf; unten steigt die Figur neben dem Sandkissen aus, die Schale liegt wieder oben. Danach ringsum begehbar: aufs
// Kissen kann man gehen, gegen die Rinne stupst man nur an. Gespeichert wird im Entwickler-Schalter nichts. Ohne Fehler
test('Spiel: Dünenrutsche gleitet in der Palmblatt-Schale hinab, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { h: number; ground: string; solid: boolean; deco: string | null; note?: number };
  type Body = { id: string; x: number; y: number; z: number; seat?: true };
  type Game = {
    world: { cell(x: number, y: number): Cell; homes: { sand: { bed: [number, number] } } };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { x: number; y: number }[];
      ride?: { id: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'sand,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  // oben auf den Gipfel vor den Startplatz (das oberste Feld der Treppe), ohne Tiere ringsum
  const slide = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.sand.bed;
    const cells: [number, number, number][] = [];
    let cushion: [number, number] | undefined;
    for (let y = by - 100; y <= by + 100; y++)
      for (let x = bx - 100; x <= bx + 100; x++) {
        const c = el.world.cell(x, y);
        if (c.deco === 'duenenrutsche') cells.push([x, y, c.note ?? -1]);
        if (c.deco === 'duenenkissen') cushion = [x, y];
      }
    cells.sort((a, b) => a[2] - b[2]);
    const [a, b] = cells;
    if (!a || !b || !cushion) return null;
    const top: [number, number] = [2 * a[0] - b[0], 2 * a[1] - b[1]];
    const dx = Math.sign(a[0] - top[0]);
    const dy = Math.sign(a[1] - top[1]);
    const dir = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
    const animals = el.state.animals.filter((t) => Math.hypot(t.x - top[0], t.y - top[1]) > 8);
    el.state = { ...el.state, animals, player: { x: top[0], y: top[1], dir } };
    el.lift();
    return {
      dir,
      top,
      h: el.world.cell(...top).h,
      stair: el.world.cell(...top).deco,
      cells: cells.map(([x, y]) => [x, y] as [number, number]),
      cushion,
    };
  });
  expect(slide).not.toBeNull();
  expect(slide!.stair).toBe('duenenstufe');
  expect(slide!.cells.length).toBeGreaterThan(10);
  // die Schale liegt oben, sobald die Fahr-Engine nachgeladen ist (bis dahin lädt sie nicht ein, `dozing`); in 3D steht
  // die Rinne in den Dingen der Wüste
  await expect
    .poll(async () => {
      await ticks(page, 1);
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game & { state: { dozing?: string[] } };
        return !el.state.dozing?.length && el.rides.some((r) => r.id === 'ride:duenenrutsche');
      });
    })
    .toBe(true);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      return el.r3d ? !!el.gl3d?.views.decos.decos.duenenrutsche && !!el.gl3d.views.decos.decos.duenenkissen : true;
    }),
  ).toBe(true);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), slide!.dir);
  await ticks(page, 1);
  await render(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id ?? null)).toBe('duenenrutsche');
  const samples = await sampleRide(page, game, 'ride:duenenrutsche', 1.1);
  // immer an der Rinne (der Sitz der Figur auf einem Feld der Bahn) und nie bergauf (Höhe der Schale)
  const on = new Set(slide!.cells.map(([x, y]) => `${x},${y}`).concat(`${slide!.cushion[0]},${slide!.cushion[1]}`));
  expect(samples.filter((m) => !on.has(`${m.px},${m.py}`))).toEqual([]);
  const heights = await game.evaluate(
    (node, all) => all.map(([x, y]) => (node as unknown as Game).world.cell(x, y).h),
    samples.map((m) => [m.px, m.py] as const),
  );
  expect(heights.every((h, i) => i === 0 || h <= heights[i - 1]!)).toBe(true);
  for (let i = 0; i < 10 && (await game.evaluate((node) => !!(node as unknown as Game).state.ride)); i++) {
    await ticks(page, 5);
    await render(page, 1);
  }
  const done = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const p = el.state.player;
    const bowl = el.rides.find((r) => r.id === 'ride:duenenrutsche');
    return { ride: el.state.ride?.id ?? null, x: p.x, y: p.y, h: el.world.cell(p.x, p.y).h, top: !!bowl && !bowl.seat };
  });
  expect(done.ride).toBeNull();
  expect(Math.max(Math.abs(done.x - slide!.cushion[0]), Math.abs(done.y - slide!.cushion[1]))).toBe(1);
  expect(done.h).toBeLessThan(slide!.h);
  expect(done.top).toBe(true);
  // ringsum begehbar: aufs Sandkissen geht man (Sand stiebt), von dort gegen die Rinne nur ein Stups
  const toCushion =
    done.x < slide!.cushion[0] ? 'e' : done.x > slide!.cushion[0] ? 'w' : done.y < slide!.cushion[1] ? 's' : 'n';
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), toCushion);
  await ticks(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).state.player)).toMatchObject({
    x: slide!.cushion[0],
    y: slide!.cushion[1],
  });
  const last = slide!.cells.at(-1)!;
  const toTrough =
    last[0] > slide!.cushion[0] ? 'e' : last[0] < slide!.cushion[0] ? 'w' : last[1] > slide!.cushion[1] ? 's' : 'n';
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), toTrough);
  await ticks(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).state)).toMatchObject({
    player: { x: slide!.cushion[0], y: slide!.cushion[1] },
  });
  expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toBeNull();
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Die Muschelrutsche der Wasserwelt (#235 W7), über den Entwickler-Schalter (`?entwickler=wasser,fahrt`): oben auf der
// Treppe vor der Muschelschale einsteigen, auf der Spirale um den Rutschfelsen hinab (immer auf der Bahn, nie bergauf),
// im Planschbecken aussteigen (flaches Wasser, begehbar) und herauslaufen; in 3D zeichnet der 3D-Teil Fels, Rinne und
// Becken. Ohne Fehler, nichts gespeichert
test(
  'Spiel: Muschelrutsche gleitet um den Rutschfelsen ins Planschbecken, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { h: number; ground: string; solid: boolean; deco: string | null; note?: number; bath?: true };
    type Body = { id: string; x: number; y: number; z: number; seat?: true };
    type Game = {
      world: { cell(x: number, y: number): Cell; homes: { wasser: { bed: [number, number] } } };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        ride?: { id: string };
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wasser,fahrt' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    const slide = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.wasser.bed;
      const cells: [number, number, number][] = [];
      const pool: [number, number][] = [];
      for (let y = by - 80; y <= by + 80; y++)
        for (let x = bx - 80; x <= bx + 80; x++) {
          const c = el.world.cell(x, y);
          if (c.deco === 'muschelrutsche') cells.push([x, y, c.note ?? -1]);
          if (c.deco === 'planschbecken') pool.push([x, y]);
        }
      cells.sort((a, b) => a[2] - b[2]);
      const [a, b] = cells;
      if (!a || !b || !pool.length) return null;
      const top: [number, number] = [2 * a[0] - b[0], 2 * a[1] - b[1]];
      const dx = Math.sign(a[0] - top[0]);
      const dy = Math.sign(a[1] - top[1]);
      const dir = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
      const animals = el.state.animals.filter((t) => Math.hypot(t.x - top[0], t.y - top[1]) > 14);
      el.state = { ...el.state, animals, player: { x: top[0], y: top[1], dir } };
      el.lift();
      return {
        dir,
        h: el.world.cell(...top).h,
        stair: el.world.cell(...top).deco,
        cells: cells.map(([x, y]) => [x, y] as [number, number]),
        pool,
      };
    });
    expect(slide).not.toBeNull();
    expect(slide!.stair).toBe('felsstufe');
    expect(slide!.cells.length).toBeGreaterThan(30);
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game & { state: { dozing?: string[] } };
          return !el.state.dozing?.length && el.rides.some((r) => r.id === 'ride:muschelrutsche');
        });
      })
      .toBe(true);
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const d = el.gl3d?.views.decos.decos;
        return el.r3d ? !!d?.muschelrutsche && !!d.rutschfels && !!d.planschbecken && !!d.felsstufe : true;
      }),
    ).toBe(true);
    await game.evaluate(
      (node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }),
      slide!.dir,
    );
    await ticks(page, 1);
    await render(page, 2);
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id ?? null)).toBe('muschelrutsche');
    const samples = await sampleRide(page, game, 'ride:muschelrutsche', 1.1);
    const on = new Set([...slide!.cells, ...slide!.pool].map(([x, y]) => `${x},${y}`));
    expect(samples.filter((m) => !on.has(`${m.px},${m.py}`))).toEqual([]);
    for (let i = 0; i < 20 && (await game.evaluate((node) => !!(node as unknown as Game).state.ride)); i++) {
      await ticks(page, 5);
      await render(page, 1);
    }
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const p = el.state.player;
      const bowl = el.rides.find((r) => r.id === 'ride:muschelrutsche');
      const c = el.world.cell(p.x, p.y);
      return { ride: el.state.ride?.id ?? null, deco: c.deco, bath: !!c.bath, h: c.h, top: !!bowl && !bowl.seat };
    });
    expect(done).toMatchObject({ ride: null, deco: 'planschbecken', bath: true, top: true });
    expect(done.h).toBeLessThan(slide!.h);
    // heraus aus dem Becken an den Strand (kein Schwimmen): der kürzeste Weg zu Fuß auf ein Feld ohne Becken
    const way = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const from: [number, number] = [el.state.player.x, el.state.player.y];
      const prev = new Map<string, [number, number] | null>([[`${from[0]},${from[1]}`, null]]);
      const queue: [number, number][] = [from];
      const D: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (let i = 0; i < queue.length && i < 200; i++) {
        const [x, y] = queue[i]!;
        const c = el.world.cell(x, y);
        if (c.deco !== 'planschbecken') {
          const dirs: string[] = [];
          for (let p: [number, number] | null | undefined = [x, y]; p;) {
            const q = prev.get(`${p[0]},${p[1]}`);
            if (q) dirs.unshift(D.find(([, dx, dy]) => q[0] + dx === p![0] && q[1] + dy === p![1])![0]);
            p = q;
          }
          return dirs;
        }
        for (const [, dx, dy] of D) {
          const n: [number, number] = [x + dx, y + dy];
          const nc = el.world.cell(...n);
          if (prev.has(`${n[0]},${n[1]}`) || nc.solid || nc.ground === 'water' || Math.abs(nc.h - c.h) > 1) continue;
          prev.set(`${n[0]},${n[1]}`, [x, y]);
          queue.push(n);
        }
      }
      return null;
    });
    expect(way).not.toBeNull();
    for (const d of way!) {
      await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir, fresh: true }), d);
      await ticks(page, 3);
    }
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        return el.world.cell(el.state.player.x, el.state.player.y).deco;
      }),
    ).not.toBe('planschbecken');
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Das Glasbodenboot der Wasserwelt (#235 W8), über den Entwickler-Schalter (`?entwickler=wasser,fahrt`), fester Seed 1,
// @3d: Die Figur steht auf der Planke am Ende des langen Stegs; das Boot wartet davor auf dem Wasser, bis zur ersten
// Fahrt mit goldener Leiste. Hineintreten und Bild für Bild wie auf einem Tablet (60 Bilder je s, `smoothFrames`) sanft in
// den Halt am Inselsteg: nie zurück, kein Ruck, kein Stillstand außer am Halt, Einfahrt höchstens 3 s; unterwegs ist das
// Fenster unter Wasser offen (klare Felder nur über dem See). Am Inselsteg das Boot antippen (echter Druck auf die Stelle,
// an der es gezeichnet ist): Die Figur steigt auf die Planken aus, nie ins Wasser, das Boot bleibt dort und das Fenster
// ist zu. Ohne Fehler, nichts gespeichert
test(
  'Spiel: Glasbodenboot fährt vom langen Steg zum Inselsteg, Fenster unter Wasser, aussteigen auf den Steg, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid?: boolean; deco?: string | null };
    type Game = {
      world: { seed: number; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: unknown[];
        ride?: { id: string; pos: number; stay?: { at: number } };
        stand?: Record<string, number>;
      };
      rides: { id: string; key: string; x: number; y: number; z: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean; tap?: true; ride?: string }): void;
      project(x: number, y: number, z: number): [number, number];
      lift(): void;
      r3d: unknown;
    };
    const BOAT = 'ride:glasboot';
    const game = await openGame(page, { clock: true, dev: 'wasser,fahrt', seed: 1 });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const boat = () =>
      game.evaluate((node, id) => {
        const b = (node as unknown as Game).rides.find((r) => r.id === id);
        return b ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat } : null;
      }, BOAT);
    // auf die Planke am Ende des Stegs gleich neben dem Boot, zu ihm schauend, ohne Tiere
    const onSteg = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id);
        if (!b) return null;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        const found = dirs.find(([, ax, ay]) => el.world.cell(x - ax, y - ay).deco === 'steg');
        if (!found) return null;
        const [dir, dx, dy] = found;
        el.state = { ...el.state, animals: [], player: { x: x - dx, y: y - dy, dir } };
        el.lift();
        return { x, y, dir };
      }, BOAT);
    await expect.poll(async () => (await ticks(page, 1), await render(page), await boat())).not.toBeNull();
    const home = await onSteg();
    expect(home).not.toBeNull();
    expect(
      await game.evaluate((node, [x, y]) => (node as unknown as Game).world.cell(x!, y!).ground, [home!.x, home!.y]),
    ).toBe('water');
    // die Fahr-Engine lädt nach (bis dahin schläft es): dann lockt die goldene Leiste
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await boat();
      })
      .toMatchObject({ x: home!.x, y: home!.y, seat: false, key: expect.stringMatching(/:01$/) });
    await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir, fresh: true }), home!.dir);
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
      id: 'glasboot',
      pos: 0,
    });
    // Bild für Bild bis in den Halt am Inselsteg
    await drawEvery(page, 10);
    const frames = await smoothFrames(page, BOAT, 60 * 60, 1);
    await drawEvery(page, 1);
    await render(page, 6);
    const run = frames.filter((f) => f.phase === 'go');
    const d = run.slice(1).map((f, i) => Math.hypot(f.x - run[i]!.x, f.y - run[i]!.y));
    const from = d.findIndex((x) => x > 1e-6);
    const sorted = d.filter((x) => x > 1e-6).sort((a, b) => a - b);
    const usual = sorted[Math.floor(sorted.length / 2)] ?? 0;
    let [still, jerk, back, slow, standing, slowRun] = [0, 0, 0, 0, 0, 0];
    for (let i = from; i < d.length; i++) {
      const stay = run[i]!.stay || run[i + 1]!.stay;
      standing = d[i]! < 1e-6 && !stay ? standing + 1 : 0;
      still = Math.max(still, standing);
      if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
      const [p, q] = [run[i]!.pos ?? 0, run[i + 1]!.pos ?? 0];
      back = Math.max(back, p - q);
      slowRun = !stay && d[i]! < usual / 2 ? slowRun + 1 : stay ? slowRun : 0;
      if (run[i + 1]!.stay && !run[i]!.stay) [slow, slowRun] = [Math.max(slow, slowRun), 0];
    }
    expect(run.some((f) => f.stay)).toBe(true);
    expect(back).toBeLessThanOrEqual(0); // nie zurück
    expect(still).toBeLessThanOrEqual(2); // kein Stillstand außer am Halt
    expect(jerk).toBeLessThan(0.022); // kein Ruck (`MAX_JERK` im Guard)
    expect(slow).toBeGreaterThan(5); // sanft hinein
    expect(slow).toBeLessThanOrEqual(180); // höchstens 3 s langsamer als halb so schnell (`MAX_ARRIVE`)
    // das Fenster unter Wasser ist offen: klare Felder nur über dem See
    const window = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return el.rides
        .filter((r) => r.id.startsWith('glasboot:fenster:'))
        .map((r) => el.world.cell(Math.round(r.x), Math.round(r.y)))
        .map((c) => c.ground === 'water' && !c.deco);
    });
    expect(window.length).toBeGreaterThan(8);
    expect(window.every(Boolean)).toBe(true);
    // am Inselsteg: das Boot antippen (ein echter Druck auf die Stelle, an der es gezeichnet ist)
    const at = await game.evaluate((node, id) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === id)!;
      return { at: el.project(b.x + 0.5, b.y + 0.5, b.z + 0.4), x: Math.round(b.x), y: Math.round(b.y) };
    }, BOAT);
    expect(await game.evaluate((node) => !!(node as unknown as Game).state.ride?.stay)).toBe(true);
    await page.locator('canvas.mw-canvas').click({ position: { x: at.at[0], y: at.at[1] } });
    await ticks(page, 3);
    await render(page, 2);
    const off = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const c = el.world.cell(x, y);
      return {
        ride: el.state.ride?.id ?? null,
        x,
        y,
        deco: c.deco ?? null,
        ground: c.ground,
        stand: el.state.stand?.glasboot ?? 0,
        window: el.rides.filter((r) => r.id.startsWith('glasboot:fenster:')).length,
      };
    });
    expect(off).toMatchObject({ ride: null, deco: 'steg', window: 0 }); // auf den Steg, nie ins Wasser
    expect(off.ground).not.toBe('water');
    expect(off.stand).toBeGreaterThan(0);
    expect(Math.max(Math.abs(off.x - at.x), Math.abs(off.y - at.y))).toBeLessThanOrEqual(1);
    expect(await boat()).toMatchObject({ x: at.x, y: at.y, seat: false }); // es bleibt am Halt
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Orte der Wald-Welt, die antworten (#147 Aufgabe 5), über den Entwickler-Schalter (`?entwickler=wald`): Die Figur läuft
// über eine Wurzel des Riesenbaums und unter dem Wurzelbogen hindurch (Rückmeldung des Vaters: „man kann nicht über die
// Wurzeln gehen“), goldene Blätter rieseln; sie springt in einen Laubhaufen (Blätter wirbeln), läuft unter dem tiefsten
// Klangholz durch (es schwingt), auf die Baumscheibe 1 des Zahlenpfads (die Ziffer schwebt) und in den Stapel
// Rindenschiffchen (ein Schiffchen schwimmt los). In 2D und 3D dieselben Körper, in 3D zeichnet der 3D-Teil die Dinge.
// Ohne Fehler
test(
  'Spiel: Orte der Wald-Welt antworten, über die Wurzeln und unter dem Wurzelbogen hindurch, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null; note?: number; h: number };
    type Body = { id: string; key: string; x: number; y: number };
    type Game = {
      world: { cell(x: number, y: number): Cell; realm(x: number, y: number): string };
      state: { player: { x: number; y: number; dir: string }; animals: { x: number; y: number }[] };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wald' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    if (webgl)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node) => {
            const d = (node as unknown as Game).gl3d?.views.decos.decos;
            return !!d?.rindenstapel && !!d.waldzahl && !!d.klangholz && !!d.laubhaufen;
          });
        })
        .toBe(true);
    /**
     * Neben ein Ding `deco` (mit `note`, wenn angegeben; begehbar oder nicht, `solid`) auf freien Boden der Wald-Welt
     * stellen, zu ihm schauend; liefert Richtung und Feld des Dings
     */
    const besideOf = (deco: string, note?: number, solid?: boolean) =>
      game.evaluate(
        (node, [d, n, s]) => {
          const el = node as unknown as Game;
          const { x: px, y: py } = el.state.player;
          const busy = (x: number, y: number) => el.state.animals.some((a) => a.x === x && a.y === y);
          // die Dinge der Art, nach Abstand von der Figur
          const things: [number, number][] = [];
          for (let y = py - 90; y <= py + 90; y++)
            for (let x = px - 90; x <= px + 90; x++) {
              const c = el.world.cell(x, y);
              if (c.deco !== d || (n !== null && c.note !== n) || (s !== null && c.solid !== s)) continue;
              if (el.world.realm(x, y) === 'wald' && !busy(x, y)) things.push([x, y]);
            }
          things.sort((p, q) => Math.hypot(p[0] - px, p[1] - py) - Math.hypot(q[0] - px, q[1] - py));
          const dirs = [
            ['n', 0, -1],
            ['s', 0, 1],
            ['e', 1, 0],
            ['w', -1, 0],
          ] as const;
          for (const [x, y] of things)
            for (const [dir, dx, dy] of dirs) {
              const [fx, fy] = [x - dx, y - dy];
              const f = el.world.cell(fx, fy);
              if (f.solid || f.deco || f.ground === 'water' || busy(fx, fy)) continue;
              if (Math.abs(f.h - el.world.cell(x, y).h) > 1) continue;
              el.state = { ...el.state, player: { x: fx, y: fy, dir } };
              el.lift();
              return { dir, x, y };
            }
          return null;
        },
        [deco, note ?? null, solid ?? null] as const,
      );
    const step = (dir: string) =>
      game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
    const player = () => game.evaluate((node) => (node as unknown as Game).state.player);
    const bodies = async (n: number) => {
      await ticks(page, n);
      await render(page, 2);
      return game.evaluate((node) => (node as unknown as Game).rides.map((b) => ({ ...b })));
    };
    // über eine Wurzel des Riesenbaums: Die Figur steht darauf
    const root = await besideOf('wurzel', undefined, false);
    expect(root).not.toBeNull();
    await step(root!.dir);
    expect(await player()).toMatchObject({ x: root!.x, y: root!.y });
    // unter dem Wurzelbogen hindurch: goldene Blätter rieseln (Körper mit dem Feld des Bogens)
    const arch = await besideOf('wurzelbogen');
    expect(arch).not.toBeNull();
    await step(arch!.dir);
    expect(await player()).toMatchObject({ x: arch!.x, y: arch!.y });
    expect((await bodies(4)).some((b) => b.id.startsWith('wald:bogen:'))).toBe(true);
    // in den Laubhaufen: Blätter wirbeln
    const heap = await besideOf('laubhaufen');
    expect(heap).not.toBeNull();
    await step(heap!.dir);
    expect((await bodies(4)).some((b) => b.id.startsWith(`wald:laub:${heap!.x},${heap!.y}:`))).toBe(true);
    // unter dem tiefsten Klangholz durch: Es schwingt (sein Körper hängt nicht mehr über seinem Feld)
    const wood = await besideOf('klangholz', 0);
    expect(wood).not.toBeNull();
    const rest = (await bodies(1)).find((b) => b.id === `wald:klangholz:${wood!.x},${wood!.y}`)!;
    expect([rest.x, rest.y]).toEqual([wood!.x, wood!.y]);
    await step(wood!.dir);
    const swing = (await bodies(2)).find((b) => b.id === `wald:klangholz:${wood!.x},${wood!.y}`)!;
    expect(Math.hypot(swing.x - wood!.x, swing.y - wood!.y)).toBeGreaterThan(0.05);
    // auf die Baumscheibe 1: Die Ziffer schwebt groß über ihr
    const slice = await besideOf('waldzahl', 1);
    expect(slice).not.toBeNull();
    await step(slice!.dir);
    expect((await bodies(2)).find((b) => b.id === `wald:zahl:${slice!.x},${slice!.y}`)?.key).toBe('wald:ziffer:1');
    // in den Stapel Rindenschiffchen: Die Figur bleibt stehen, ein Schiffchen schwimmt los
    const stack = await besideOf('rindenstapel');
    expect(stack).not.toBeNull();
    const before = await player();
    await step(stack!.dir);
    expect(await player()).toMatchObject({ x: before.x, y: before.y });
    expect((await bodies(10)).some((b) => b.key === 'wald:schiffchen')).toBe(true);
    expect(errors).toEqual([]);
  },
);

// Eichelgondel, die Rundfahrt der Wald-Welt (#147 Aufgabe 6), über den Entwickler-Schalter (`?entwickler=wald,fahrt`:
// direkt in die Wald-Welt, mit der Fahr-Engine), beim ersten Besuch (ohne Eintrag im Spielstand steht sie mit goldenem
// Rand am Hut auf ihrer Station): Station und Baumscheiben werden in 2D und 3D gezeichnet, Baumscheibe 1 wählt eine
// Runde (eine kleine goldene Eichel darauf); in die Gondel hinein, sie hebt ab und fährt über den Wipfeln (hoch über dem
// Boden, in 2D über allen Reihen), an den Höhepunkten leuchten die Ziffern 1, 2 und 3 in der Reihe, danach steht sie
// wieder auf der Station und die Figur auf festem Boden daneben; gespeichert wird im Entwickler-Schalter nichts
test('Spiel: Eichelgondel fährt eine Runde über die Wipfel, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; note?: number; h: number };
  type Body = {
    id: string;
    key: string;
    x: number;
    y: number;
    z: number;
    seat?: true;
    aloft?: true;
    parts: readonly (number | string | undefined)[][];
  };
  type Game = {
    world: {
      cell(x: number, y: number): Cell;
      realm(x: number, y: number): string;
      homes: { wald: { bed: [number, number] } };
    };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { id: string; x: number; y: number }[];
      followers: string[];
      packs: Record<string, unknown>;
      ride?: { id: string };
      laps?: Record<string, number>;
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'wald,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  expect(
    await game.evaluate((node) => ((node as unknown as Game).state.packs.fahrt as Record<string, unknown>)?.krone),
  ).toBeUndefined();
  /** Neben die Baumscheibe 1 oder die Gondel auf ihrer Station stellen (kein Tier daneben), zu ihr schauend */
  const besides = (target: 'gondelzahl' | 'ride:krone') =>
    game.evaluate((node, t) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.wald.bed;
      let at: [number, number] | undefined;
      for (let y = by - 80; y <= by + 80 && !at; y++)
        for (let x = bx - 80; x <= bx + 80 && !at; x++) {
          const c = el.world.cell(x, y);
          if (t === 'gondelzahl' ? c.deco === t && c.note === 1 : c.deco === 'gondelhalt') at = [x, y];
        }
      if (!at) return null;
      const [sx, sy] = at;
      const near = (a: { id: string; x: number; y: number }) =>
        !el.state.followers.includes(a.id) && Math.abs(a.x - sx) <= 4 && Math.abs(a.y - sy) <= 4;
      const animals = el.state.animals.filter((a) => !near(a));
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (const [dir, dx, dy] of dirs) {
        const [px, py] = [sx - dx, sy - dy];
        const c = el.world.cell(px, py);
        if (c.solid || c.ground === 'water' || el.world.realm(px, py) !== 'wald') continue;
        if (Math.abs(c.h - el.world.cell(sx, sy).h) > 1) continue;
        if (t === 'gondelzahl' && c.deco) continue;
        el.state = { ...el.state, animals, player: { x: px, y: py, dir } };
        el.lift();
        return { dir, at };
      }
      return null;
    }, target);
  const stone = await besides('gondelzahl');
  expect(stone).not.toBeNull();
  // die sieben Masten des Seils stehen neben der Runde (#168 Aufgabe C2), fest wie ein Baumstamm
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.wald.bed;
      let n = 0;
      for (let y = by - 80; y <= by + 80; y++)
        for (let x = bx - 80; x <= bx + 80; x++) {
          const c = el.world.cell(x, y);
          if (c.deco === 'gondelmast' && c.solid) n++;
        }
      return n;
    }),
  ).toBe(7);
  await ticks(page, 2);
  if (webgl)
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const d = (node as unknown as Game).gl3d?.views.decos.decos;
          // Station, Baumscheiben und Masten samt Seil aus dem 3D-Teil (#168 Aufgabe C2)
          return !!d?.gondelhalt && !!d.gondelzahl && !!d.gondelmast;
        });
      })
      .toBe(true);
  await render(page, 2);
  const parked = await game.evaluate((node) => {
    const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:krone');
    return b ? { seat: !!b.seat, gold: b.parts.some((p) => p[6] === '#b46a0c') } : null;
  });
  expect(parked).toEqual({ seat: false, gold: true }); // auf der Station, goldener Rand am Hut bis zur ersten Fahrt
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), stone!.dir);
  await ticks(page, 2);
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { laps: el.state.laps?.krone, dot: el.rides.some((r) => r.id === 'krone:wahl') };
    }),
  ).toEqual({ laps: 1, dot: true });
  // in die Gondel hinein: Sie hebt ab, die Figur sitzt darin, hoch über dem Boden; die Ziffern der Höhepunkte in der Reihe
  const gondel = await besides('ride:krone');
  expect(gondel).not.toBeNull();
  await ticks(page, 2);
  await render(page, 2);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), gondel!.dir);
  const digits: string[] = [];
  let high = false;
  for (let i = 0; i < 70; i++) {
    await ticks(page, 4);
    await render(page);
    const now = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:krone');
      const d = el.rides.find((r) => r.id === 'ride:krone:ziffer');
      const { x, y } = el.state.player;
      return {
        ride: el.state.ride?.id ?? null,
        up: !!b?.seat && !!b.aloft && b.z > el.world.cell(x, y).h + 3,
        digit: d?.key ?? null,
      };
    });
    high ||= now.up;
    if (now.digit && digits.at(-1) !== now.digit) digits.push(now.digit);
    if (!now.ride && i > 5) break;
  }
  expect(high).toBe(true);
  expect(digits).toEqual(['krone:ziffer:1', 'krone:ziffer:2', 'krone:ziffer:3']);
  await ticks(page, 30); // aufsetzen und aussteigen
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:krone');
      const { x, y } = el.state.player;
      const c = el.world.cell(x, y);
      return { ride: el.state.ride?.id ?? null, home: !!b && !b.seat, ground: !c.solid && c.ground !== 'water' };
    }),
  ).toEqual({ ride: null, home: true, ground: true });
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Aussteigen aus Rundfahrten per Antippen (#168 Aufgabe C5): Eichelgondel (`?entwickler=wald,fahrt`) und Grubenbähnchen
// Funkel (`?entwickler=grube`), beim ersten Besuch. Neben dem Halt das Fahrzeug antippen (steigt ein), ein Stück fahren,
// unterwegs das Fahrzeug antippen: Es sucht den nächsten freien Platz am Boden, hält dort, die Figur steht auf festem
// Boden außerhalb des Fahrzeugs, das Fahrzeug fährt leer (ohne Figur im Bild) seine Runde zu Ende und steht wieder an
// seinem Halt. 2D und 3D, gespeichert wird im Entwickler-Schalter nichts, ohne Fehler
test('Spiel: aus Eichelgondel und Funkel per Antippen aussteigen, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; ride?: string; stop?: string };
  type Body = { id: string; x: number; y: number; z: number; seat?: true };
  type Ride = { id: string; phase: string; pos: number; off?: { at: number; spot: [number, number] } };
  type Game = {
    world: { cell(x: number, y: number): Cell };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { id: string }[];
      ride?: Ride;
      empty?: Ride;
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true; tap?: true; ride?: string }): void;
    lift(): void;
    project(x: number, y: number, z: number): [number, number];
    r3d: unknown;
  };
  for (const [dev, id, body] of [
    ['wald,fahrt', 'krone', 'ride:krone'],
    ['grube', 'grube', 'ride:grube:seat'],
  ] as const) {
    const game = await openGame(page, { clock: true, dev });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // neben den Halt stellen (ohne Tiere, nicht aufs Gleis) und das Fahrzeug antippen: Die Figur sitzt darin
    const boarded = await game.evaluate(
      (node, { id, body }) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === body);
        if (!b) return null;
        const [sx, sy] = [Math.round(b.x), Math.round(b.y)];
        for (let d = 1; d <= 3; d++)
          for (let y = sy - d; y <= sy + d; y++)
            for (let x = sx - d; x <= sx + d; x++) {
              const c = el.world.cell(x, y);
              if (c.solid || c.ground === 'water' || c.ride || c.stop || c.deco) continue;
              el.state = {
                ...el.state,
                animals: el.state.animals.filter((a) => a.id === 'drache'),
                player: { x, y, dir: 's' },
              };
              el.lift();
              el.apply({ type: 'move', dir: 's', fresh: true, tap: true, ride: id });
              return el.state.ride?.id ?? null;
            }
        return null;
      },
      { id, body },
    );
    expect(boarded).toBe(id);
    // ein Stück fahren (Bild für Bild), dann unterwegs antippen
    for (let i = 0; i < 40; i++) {
      await ticks(page, 5);
      await render(page);
      const pos = await game.evaluate((node) => (node as unknown as Game).state.ride?.pos ?? 0);
      if (pos > 25) break;
    }
    // ein echter Druck auf die Stelle, an der das fahrende Fahrzeug gezeichnet ist (die Gondel hoch in der Luft), wie
    // der Finger des Kindes: Das Antippen trifft es über die Projektion der Ansicht, in 2D wie in 3D
    await render(page, 2);
    const moving = await game.evaluate((node, body) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === body);
      return b ? { at: el.project(b.x + 0.5, b.y + 0.5, b.z + 0.4), z: b.z } : null;
    }, body);
    expect(moving).not.toBeNull();
    const before = await game.evaluate((node) => (node as unknown as Game).state.ride?.pos ?? 0);
    await page.locator('canvas.mw-canvas').click({ position: { x: moving!.at[0], y: moving!.at[1] } });
    const off = await game.evaluate((node) => (node as unknown as Game).state.ride?.off ?? null);
    expect(off).not.toBeNull();
    expect(off!.at).toBeGreaterThan(before); // unterwegs getroffen, nicht am Halt
    for (let i = 0; i < 60; i++) {
      await ticks(page, 5);
      await render(page);
      if (!(await game.evaluate((node) => !!(node as unknown as Game).state.ride))) break;
    }
    const out = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const c = el.world.cell(x, y);
      return {
        ride: el.state.ride?.id ?? null,
        at: [x, y],
        ground: !c.solid && c.ground !== 'water',
        empty: el.state.empty?.id ?? null,
        seat: el.rides.some((r) => r.seat),
      };
    });
    expect(out).toEqual({ ride: null, at: off!.spot, ground: true, empty: id, seat: false });
    // leer zu Ende und wieder an seinem Halt
    for (let i = 0; i < 80; i++) {
      await ticks(page, 5);
      await render(page);
      if (!(await game.evaluate((node) => !!(node as unknown as Game).state.empty))) break;
    }
    expect(
      await game.evaluate((node, body) => {
        const el = node as unknown as Game;
        return { empty: !!el.state.empty, home: el.rides.some((r) => r.id === body && !r.seat) };
      }, body),
    ).toEqual({ empty: false, home: true });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
  }
  expect(errors).toEqual([]);
});

// Traktor, das Pendel der Wald-Welt (#147 Aufgabe 7), über den Entwickler-Schalter (`?entwickler=wald&tor=1`: direkt in
// die Wald-Welt, das Tor im Spechtbaum offen, mit der Fahr-Engine), beim ersten Besuch (ohne Eintrag im Spielstand steht
// er mit goldener Bordwand an seinem Halt am Waldbett, der Traktor vor dem Anhänger, darauf der alte Specht): in den
// Anhänger hinein, er fährt los (die Figur sitzt im Anhänger, der Traktor fährt vor ihm her, beide auf dem Boden), durch
// das Tor im Spechtbaum auf die Lichtung und hält am Portalstein mit dem Strohballen; die Figur steigt auf festem Boden
// der Lichtung aus, der Traktor steht wieder da, 2D und 3D; gespeichert wird im Entwickler-Schalter nichts
test('Spiel: Traktor fährt vom Waldbett auf die Lichtung, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; h: number; garden?: true };
  type Body = { id: string; key: string; x: number; y: number; z: number; seat?: true; parts: readonly unknown[][] };
  type Game = {
    world: { cell(x: number, y: number): Cell; realm(x: number, y: number): string };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { id: string; x: number; y: number }[];
      followers: string[];
      packs: Record<string, unknown>;
      ride?: { id: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
  };
  const game = await openGame(page, { clock: true, dev: 'wald&tor=1' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  await render(page, 2);
  // am Halt am Waldbett: Anhänger mit goldener Bordwand, davor der Traktor, ein Strohfleck darunter
  const parked = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const trailer = el.rides.find((r) => r.id === 'ride:traktor');
    const tractor = el.rides.find((r) => r.id === 'ride:traktor:zug');
    return trailer && tractor
      ? {
          at: [trailer.x, trailer.y] as [number, number],
          gold: trailer.parts.some((p) => p[6] === '#b46a0c'),
          ahead: Math.hypot(tractor.x - trailer.x, tractor.y - trailer.y),
          realm: el.world.realm(trailer.x, trailer.y),
          straw: el.rides.some((r) => r.id === 'traktor:stroh:home'),
        }
      : null;
  });
  expect(parked).toMatchObject({ gold: true, realm: 'wald', straw: true });
  expect(parked!.ahead).toBeGreaterThan(0.9);
  // neben den Anhänger stellen (kein Tier daneben), zu ihm schauend, und hineinlaufen; auch auf Blumen, Farn und Pilze
  // (#199, wie bei der Fahrt der Öffnung)
  const beside = await game.evaluate((node, [sx, sy]) => {
    const el = node as unknown as Game;
    const animals = el.state.animals.filter(
      (a) => el.state.followers.includes(a.id) || Math.abs(a.x - sx) > 4 || Math.abs(a.y - sy) > 4,
    );
    const tractor = el.rides.find((r) => r.id === 'ride:traktor:zug')!;
    const dirs: [string, number, number][] = [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ];
    for (const [dir, dx, dy] of dirs) {
      const [px, py] = [sx - dx, sy - dy];
      const c = el.world.cell(px, py);
      const flat = !c.deco || ['flower', 'fern', 'mushroom'].includes(c.deco);
      if (c.solid || !flat || c.garden || el.world.realm(px, py) !== 'wald') continue;
      if (Math.hypot(px - tractor.x, py - tractor.y) < 0.9) continue;
      el.state = { ...el.state, animals, player: { x: px, y: py, dir } };
      el.lift();
      return dir;
    }
    return null;
  }, parked!.at);
  expect(beside).not.toBeNull();
  await ticks(page, 2);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), beside!);
  let rode = false;
  let ahead = true;
  for (let i = 0; i < 60; i++) {
    await ticks(page, 10);
    await render(page);
    const now = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const trailer = el.rides.find((r) => r.id === 'ride:traktor');
      const tractor = el.rides.find((r) => r.id === 'ride:traktor:zug');
      return {
        ride: el.state.ride?.id ?? null,
        seat: !!trailer?.seat,
        gap: trailer && tractor ? Math.hypot(tractor.x - trailer.x, tractor.y - trailer.y) : 0,
      };
    });
    if (now.ride) {
      rode ||= now.seat;
      ahead &&= now.gap > 0.9 && now.gap < 1.2; // der Traktor fährt vor dem Anhänger her
    }
    if (!now.ride && i > 3) break;
  }
  expect(rode).toBe(true);
  expect(ahead).toBe(true);
  await ticks(page, 15); // aussteigen
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const c = el.world.cell(x, y);
      return {
        ride: el.state.ride?.id ?? null,
        realm: el.world.realm(x, y),
        ground: !c.solid && c.ground !== 'water',
        bale: el.rides.some((r) => r.id === 'traktor:ballen'),
        parked: el.rides.some((r) => r.id === 'ride:traktor' && !r.seat),
      };
    }),
  ).toEqual({ ride: null, realm: 'lichtung', ground: true, bale: true, parked: true });
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Öffnung der Wald-Welt (#147 Aufgabe 9) über den Entwickler-Schalter (`?entwickler=wald&specht=1`: der alte Specht ist
// fällig, die Figur wacht im Lichtungsbett auf): Daneben wartet der Traktor mit dem Specht auf dem Dach (ohne
// Strohfleck); in den Anhänger hinein, er fährt über die Lichtung und hält auf der Baumscheibe vor dem Tor im
// Spechtbaum, der Specht klopft das Tor auf (das Ritual läuft, die Figur sitzt auf der Baumscheibe), dann fährt er durch
// den Stamm bis an seinen Halt am Waldbett; die Figur steigt in der Wald-Welt aus, das Tor ist offen; 2D und 3D;
// gespeichert wird im Entwickler-Schalter nichts
test(
  'Spiel: Traktor fährt vom Bett über die Baumscheibe ins Waldbett, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Body = { id: string; key: string; x: number; y: number; seat?: true };
    type Game = {
      world: {
        cell(x: number, y: number): { plate?: string; solid: boolean; deco: string | null };
        realm(x: number, y: number): string;
      };
      state: {
        player: { x: number; y: number; dir: string };
        openGates: string[];
        heave?: { gate: string };
        ride?: { id: string };
        packs: Record<string, unknown>;
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      r3d: unknown;
    };
    const game = await openGame(page, { clock: true, dev: 'wald&specht=1' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const parked = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const trailer = el.rides.find((r) => r.id === 'ride:traktor');
      const tractor = el.rides.find((r) => r.id === 'ride:traktor:zug');
      return trailer && tractor
        ? {
            at: [trailer.x, trailer.y] as [number, number],
            realm: el.world.realm(trailer.x, trailer.y),
            straw: el.rides.some((r) => r.id.startsWith('traktor:stroh')),
            specht: tractor.key === 'ride:traktor:zug', // wach auf dem Dach
          }
        : null;
    });
    expect(parked).toMatchObject({ realm: 'lichtung', straw: false, specht: true });
    // neben den Anhänger stellen, zu ihm schauend, und hineinlaufen; auch auf Blumen, Farn und Pilze (bis #199 nur auf
    // Felder ohne Zierde: Standen um den Anhänger Blumen und der Traktor, fand der Test keinen Platz, Seed 2756371828)
    const beside = await game.evaluate((node, [sx, sy]) => {
      const el = node as unknown as Game;
      const tractor = el.rides.find((r) => r.id === 'ride:traktor:zug')!;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (const [dir, dx, dy] of dirs) {
        const [px, py] = [sx - dx, sy - dy];
        const c = el.world.cell(px, py);
        const flat = !c.deco || ['flower', 'fern', 'mushroom'].includes(c.deco);
        if (c.solid || !flat || el.world.realm(px, py) !== 'lichtung') continue;
        if (Math.hypot(px - tractor.x, py - tractor.y) < 0.9) continue;
        el.state = { ...el.state, player: { x: px, y: py, dir } };
        el.lift();
        return dir;
      }
      return null;
    }, parked!.at);
    expect(beside).not.toBeNull();
    await ticks(page, 2);
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), beside!);
    let rode = false;
    let onDisc = false;
    for (let i = 0; i < 90; i++) {
      await ticks(page, 10);
      await render(page);
      const now = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        return {
          ride: el.state.ride?.id ?? null,
          seat: !!el.rides.find((r) => r.id === 'ride:traktor')?.seat,
          disc: el.state.heave?.gate === 'wald' && el.world.cell(x, y).plate === 'wald',
        };
      });
      rode ||= !!now.ride && now.seat;
      onDisc ||= now.disc;
      if (!now.ride && i > 3) break;
    }
    expect(rode).toBe(true);
    expect(onDisc).toBe(true); // das Ritual lief, während der Anhänger auf der Baumscheibe stand
    await ticks(page, 15); // aussteigen
    await render(page, 2);
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        return {
          ride: el.state.ride?.id ?? null,
          realm: el.world.realm(x, y),
          open: el.state.openGates.includes('wald'),
          stage: (el.state.packs.wald as { specht?: { stage?: string } } | undefined)?.specht?.stage,
        };
      }),
    ).toEqual({ ride: null, realm: 'wald', open: true, stage: 'offen' });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Wetter, Abend und Gute Nacht der Wald-Welt (#147 Aufgabe 8) über den Entwickler-Schalter (`?entwickler=wald`, die Figur
// wacht im Waldbett auf): mitten im Herbstregen fallen Tropfen, im Blätterwind wehen Blätter, sonst wandern Sonnenflecken
// über den Waldboden; am goldenen Abend sind sie golden, und Fenster und Laterne am Baumhaus leuchten; bei reduzierter
// Bewegung keine Tropfen und Blätter. Körper in 2D und 3D, ohne Fehler, gespeichert wird nichts
test('Spiel: Wetter und Abend in der Wald-Welt, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Game = {
    world: { seed: number };
    state: { tick: number; dayStart: number; day: number };
    rides: readonly { id: string; key: string }[];
    tired: { played: number };
    apply(cmd: { type: 'move'; dir: string }): void;
    r3d: unknown;
  };
  const game = await openGame(page, { clock: true, dev: 'wald' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  const { seed, day } = await game.evaluate((node) => {
    const { world, state } = node as unknown as Game;
    return { seed: world.seed, day: state.day };
  });
  const blockOf = (want: string) => {
    let b = 1;
    while (kindOf(seed, day, b, 'wald') !== want) b++;
    return b;
  };
  // die Uhr des Tages mitten in ein Wetter stellen (nur das Wetter rechnet damit) und warten, bis es zu sehen ist
  const shows = async (block: number, prefix: string) => {
    await game.evaluate(
      (node, t) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, dayStart: el.state.tick - t };
      },
      block * BLOCK + 400,
    );
    await expect
      .poll(async () => {
        await render(page, 2);
        return game.evaluate((node, p) => (node as unknown as Game).rides.some((r) => r.key.startsWith(p)), prefix);
      })
      .toBe(true);
  };
  await shows(blockOf('drizzle'), 'wald:tropfen');
  await shows(blockOf('leaves'), 'wald:wind:');
  await shows(0, 'wald:fleck:');
  // goldener Abend: Sonnenflecken golden, Licht im Baumhaus an
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    el.tired = { ...el.tired, played: 24 * 60_000 };
  });
  await expect
    .poll(async () => {
      await render(page, 2);
      const keys = await game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.key));
      return keys.some((k) => /^wald:fleck:\d:true$/.test(k)) && keys.includes('wald:baumhaus:licht:true');
    })
    .toBe(true);
  // reduzierte Bewegung: keine Teilchen
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await shows(blockOf('drizzle'), 'wald:baumhaus');
  await render(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).rides.some((r) => r.key === 'wald:tropfen'))).toBe(
    false,
  );
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Wetter, Abend, Sternenhimmel und Gute Nacht der Wüste (#217 Aufgabe 12, hinter `SAND_LIVE`, mit `?entwickler=sand`):
// Im sanften Sandwind hüpfen Körner und ziehen Schleier über den Sand (stumm), in der Sonne keine; am Abend leuchtet das
// Zelt von innen; im Zeltbett schläft die Figur unter dem klaren Sternenhimmel (das Zelt leuchtet weiter). Bei reduzierter
// Bewegung keine Körner. In 2D und 3D ohne Fehler
test('Spiel: Wetter, Abend und Nacht in der Wüste, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Game = {
    world: { seed: number; homes: { sand: { bed: [number, number] } } };
    state: { tick: number; dayStart: number; day: number; sleeping: boolean; wokeAt: number; player: object };
    rides: readonly { id: string; key: string }[];
    tired: { played: number };
    sitUntil: number;
    apply(cmd: { type: 'move'; dir: string }): void;
    r3d: unknown;
  };
  const game = await openGame(page, { clock: true, dev: 'sand' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  const { seed, day } = await game.evaluate((node) => {
    const { world, state } = node as unknown as Game;
    return { seed: world.seed, day: state.day };
  });
  let windBlock = 1;
  while (kindOf(seed, day, windBlock, 'sand') !== 'sandwind') windBlock++;
  // die Uhr des Tages in ein Wetter stellen (nur das Wetter rechnet damit) und die Körper des Bilds lesen
  const keysAt = async (block: number) => {
    await game.evaluate(
      (node, t) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, dayStart: el.state.tick - t };
      },
      block * BLOCK + 400,
    );
    await render(page, 3);
    return game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.key));
  };
  await expect.poll(async () => (await keysAt(windBlock)).some((k) => k.startsWith('sand:korn:'))).toBe(true);
  expect((await keysAt(windBlock)).some((k) => k === 'sand:schleier')).toBe(true);
  expect((await keysAt(0)).some((k) => k.startsWith('sand:korn:'))).toBe(false); // in der Sonne still
  // Abend: das Zelt leuchtet von innen
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    el.tired = { ...el.tired, played: 30 * 60_000 };
  });
  await expect.poll(async () => (await keysAt(0)).includes('sand:zelt:licht')).toBe(true);
  // ins Zeltbett: Nacht, das Zelt leuchtet weiter
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.sand.bed;
    el.sitUntil = 0; // die müde Figur säße sonst eine Weile
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await render(page, 40, 200); // 8 s: gute Nacht und Sternschnuppe
  expect(await game.evaluate((node) => (node as unknown as Game).state.sleeping)).toBe(true);
  expect((await keysAt(0)).includes('sand:zelt:licht')).toBe(true);
  // reduzierte Bewegung: keine Körner
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await keysAt(windBlock)).some((k) => k.startsWith('sand:korn:'))).toBe(false);
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  expect(errors).toEqual([]);
});

// Rand sichtbar, Boden lebendig (#96, Aufgabe 18; seit #125 dunkle Kruste statt hellem Bordstein): Am Ufer des Glutsees
// steht die Figur vor einem Feld Krustensaum, hinter ihm Lava, vor ihm Basaltboden. Im Bild (2D und 3D), am Tag und in der
// Herdplatten-Nacht, ist die Kruste dunkler als der schokobraune Boden davor und weit dunkler als die Lava dahinter
// (Kontrast gegen die Lava mindestens 3 : 1): Die Lava bleibt das Hellste. Statt gewürfelter Fülle hat die Welt feste
// Orte (#125 Aufgabe 4): Dampfgarten, Säulenwald, Obsidianfeld, Glutriss-Platz, Farne im Farnhain, Glutblumen am Rundweg;
// in 3D zeichnet sie der 3D-Teil des Pakets
test(
  'Spiel: Krustensaum der Lava-Welt sichtbar, feste Orte statt Streu, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null; region: string; crust?: true; h: number };
    type Game = {
      world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string }; animals: { x: number; y: number }[] };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'lava' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    // die Orte der ganzen Lava-Welt (bis 70 Felder vom Bett): jede Art da, zusammen wenige Dinge statt Streu
    const orte = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const seen: Record<string, number> = {};
      for (let y = py - 70; y <= py + 70; y++)
        for (let x = px - 70; x <= px + 70; x++) {
          const d = el.world.cell(x, y).deco;
          if (d && /^(glutblume|dampfloch|lavafarn|saeule|splitter|glutstern|bernstein|lavamoos|lavakiesel)$/.test(d))
            seen[d] = (seen[d] ?? 0) + 1;
        }
      return seen;
    });
    expect(orte).toMatchObject({ dampfloch: 6, saeule: 8, splitter: 7, glutstern: 1 });
    expect(orte.glutblume ?? 0).toBeGreaterThanOrEqual(12);
    expect(orte.lavafarn ?? 0).toBeGreaterThanOrEqual(10);
    expect(orte.bernstein ?? orte.lavamoos ?? orte.lavakiesel).toBeUndefined(); // keine Streu mehr
    expect(Object.values(orte).reduce((a, b) => a + b, 0)).toBeLessThan(80);
    // ein Feld Saum mit Lava dahinter (Norden) und freiem Basalt davor (Süden); die Figur zwei Felder davor
    const spot = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const bare = (x: number, y: number) => {
        const c = el.world.cell(x, y);
        return !c.crust && !c.solid && !c.deco && c.ground === 'basalt' && el.world.realm(x, y) === 'lava';
      };
      for (let r = 1; r < 120; r++)
        for (let y = py - r; y <= py + r; y++)
          for (let x = px - r; x <= px + r; x++) {
            if (Math.max(Math.abs(x - px), Math.abs(y - py)) !== r) continue;
            const c = el.world.cell(x, y);
            if (!c.crust || c.deco || el.world.cell(x, y - 1).ground !== 'lava') continue;
            if (![1, 2, 3].every((k) => bare(x, y + k)) || !bare(x - 1, y + 1) || !bare(x + 1, y + 1)) continue;
            // Tiere in der Nähe gehen weg: Ein Tier auf dem Saum verdeckt die Kruste, die das Bild misst
            const animals = el.state.animals.filter((a) => Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) > 5);
            el.state = { ...el.state, animals, player: { x, y: y + 3, dir: 'n' } };
            el.lift();
            return { x, y, h: c.h };
          }
      return null;
    });
    expect(spot).not.toBeNull();
    await ticks(page, 4);
    // in 3D: warten, bis der 3D-Teil der Lava-Welt da ist (er zeichnet die Orte)
    if (webgl)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((el) => {
            const decos = (el as unknown as Game).gl3d?.views.decos.decos;
            return !!decos?.glutblume && !!decos.saeule && !!decos.glutstern;
          });
        })
        .toBe(true);
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    const lum = (c: number[]) => {
      const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * lin(c[0]!) + 0.7152 * lin(c[1]!) + 0.0722 * lin(c[2]!);
    };
    const contrast = (a: number[], b: number[]) =>
      (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const apart = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
    // Farbe je Stelle: Saum (links vorn auf dem Feld, wo nie eine Glutfuge liegt), Mitte des Basalts davor, Mitte der Lava
    // dahinter (je ein kleines Feld gemittelt)
    const measure = async () => {
      await render(page, 10);
      const points = await game.evaluate((node, s) => {
        const el = node as unknown as Game;
        return [
          el.project(s.x + 0.25, s.y + 0.75, s.h),
          el.project(s.x + 0.5, s.y + 1.5, s.h),
          el.project(s.x + 0.5, s.y - 0.5, 0.6),
        ];
      }, spot!);
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, pts]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          const [mid, front, back] = pts.map(([x, y]) => {
            const d = ctx.getImageData(Math.round(x) - 1, Math.round(y) - 1, 3, 3).data;
            const sum = [0, 0, 0];
            for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k]! += d[i + k]!;
            return sum.map((v) => v / 9);
          }) as [number[], number[], number[]];
          return { crust: mid, ground: front, lava: back };
        },
        [shot.toString('base64'), points] as const,
      );
    };
    // am Tag, dann in der Herdplatten-Nacht (spät am Abend: Die Lava ist ganz abgekühlt, das Bild bernsteinfarben). Der
    // Bernsteinabend legt bis zu 46 % Bernstein über das ganze Bild und drückt jeden Kontrast (Weiß gegen Schwarz hätte
    // darunter gut 5 : 1): abends gegen die abgekühlte Lava 1,7 : 1 (gemessen 1,9 bis 2,1), gegen den Boden 1,15 : 1
    // (gemessen 1,3). Am Tag gegen die Lava 3 : 1, gegen den Boden 1,25 : 1 (gerechnet 1,7 : 1)
    for (const [time, least, below] of [
      ['Tag', 3, 1.25],
      ['Herdplatten-Nacht', 1.7, 1.15],
    ] as const) {
      if (time !== 'Tag')
        await game.evaluate((node) => {
          const el = node as unknown as { tired: { played: number } };
          el.tired = { ...el.tired, played: 40 * 60_000 }; // 40 min gespielt: Abend ganz da
        });
      const { crust, ground, lava } = await measure();
      const seen = JSON.stringify({ time, crust, ground, lava });
      expect(lum(crust), seen).toBeLessThan(lum(ground)); // dunkler als der Boden: ein Rand, kein Weg
      expect(contrast(crust, ground), seen).toBeGreaterThanOrEqual(below);
      expect(apart(crust, lava), seen).toBeGreaterThanOrEqual(60);
      expect(contrast(crust, lava), seen).toBeGreaterThanOrEqual(least); // die Lava bleibt das Hellste
    }
    expect(errors).toEqual([]);
  },
);

// Block-Lava (#125, Aufgabe 1): Die Figur steht am Ufer des Glutsees. Auf einem Block von 3 × 3 Feldern in der Lava ist
// jedes Feld ein Block mit 8 × 8 Bildpunkten (wenige Farben je Feld, keine weichen Verläufe), in Feuerfarben (seit #137
// Aufgabe 3: Rot bis Gelbweiß, warm und hell, nie Rosa oder Schwarz), und das Bild
// wechselt langsam (an derselben Stelle der Welt ändert sich das Bild nach ein paar Sekunden); bei reduzierter Bewegung
// steht es. In 3D wechselt dazu die kleine Textur der Block-Lava. Der Block liegt frei im Bild: Hinter ihm liegt noch eine
// Reihe Lava, keine Dampfbank (ihr weicher Nebelsaum mischt die Farben der Reihe davor), neben ihm nichts Hohes (die
// Insel des Kochtopfbergs verdeckt sonst die Spalte neben ihr). Im runden Krater (#125 Aufgabe 2) gibt es so einen Block
// nicht in jeder Welt (See und Rand sind 3 bis 4 Felder breit; liegt die Welt quer, findet sich keiner nah am Bett),
// darum eine feste Welt (Seed 1, Block im See zwischen Insel und Ufer); ohne festen Seed scheiterte der Test in 11 von
// 16 Läufen
test(
  'Spiel: Block-Lava der Lava-Welt in Feuerfarben, wechselt langsam das Bild, steht bei reduzierter Bewegung',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; region: string; deco: string | null; h: number };
    type Game = {
      world: { seed: number; realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string } };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      project(x: number, y: number, z: number): [number, number];
      r3d: unknown;
      gl3d: { glut: { data: Uint8Array } } | null;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'lava' });
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    // ein Block von 3 × 3 Lavafeldern nah an einem begehbaren Ufer, davor noch eine Reihe Lava (der höhere Rand vorn und
    // die Figur verdecken sie im Bild), dahinter auch (sonst zeigt sich oben die Seite des Saums), dort keine Dampfbank,
    // links und rechts nichts Hohes; die Figur auf das Ufer davor
    const block = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const glut = (x: number, y: number) => {
        const c = el.world.cell(x, y);
        return c.ground === 'lava' && c.region === 'lava' && !c.deco; // frei, ohne Brücke oder Ding
      };
      const tall = (c: Cell) => c.ground !== 'lava' && c.deco !== 'dampfbank' && (c.solid || c.h > 1);
      const inner = (x: number, y: number) => {
        for (let dy = -2; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (!glut(x + dx, y + dy)) return false;
        for (let dx = -2; dx <= 2; dx++) if (el.world.cell(x + dx, y - 2).deco === 'dampfbank') return false;
        for (let dy = -1; dy <= 2; dy++)
          for (const dx of [-2, 2]) if (tall(el.world.cell(x + dx, y + dy))) return false;
        return true;
      };
      // Ufer: vor dem Block (zur Kamera hin) das erste begehbare Feld der Lava-Welt
      const shore = (x: number, y: number) => {
        for (let k = 3; k <= 4; k++) {
          const c = el.world.cell(x, y + k);
          if (c.ground === 'lava') continue;
          return c.solid || el.world.realm(x, y + k) !== 'lava' ? null : y + k;
        }
        return null;
      };
      for (let r = 2; r < 90; r++)
        for (let y = py - r; y <= py + r; y++)
          for (let x = px - r; x <= px + r; x++) {
            const sy = Math.max(Math.abs(x - px), Math.abs(y - py)) === r && inner(x, y) ? shore(x, y) : null;
            if (sy === null) continue;
            el.state = { ...el.state, player: { x, y: sy, dir: 'n' } };
            el.lift();
            return [x - 1, y - 1] as const;
          }
      return null;
    });
    expect(block).not.toBeNull();
    await ticks(page, 4);
    await render(page, 10);
    const canvas = await page.locator('canvas.mw-canvas').boundingBox();
    /** Farben an 6 × 6 Stellen je Feld des Blocks (in der Welt, je Bild neu ins Bild gerechnet) */
    const sample = async () => {
      const points = await game.evaluate(
        (node, [bx, by]) => {
          const el = node as unknown as Game;
          const out: [number, number][] = [];
          for (let j = 0; j < 18; j++)
            for (let i = 0; i < 18; i++) out.push(el.project(bx + (i + 0.5) / 6, by + (j + 0.5) / 6, 0.6));
          return out;
        },
        [block![0], block![1]] as const,
      );
      const shot = await page.screenshot({ scale: 'css', clip: canvas! });
      return page.evaluate(
        async ([b64, pts]) => {
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const cv = new OffscreenCanvas(img.width, img.height);
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return pts.map(([x, y]) => Array.from(ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data.slice(0, 3)));
        },
        [shot.toString('base64'), points] as const,
      );
    };
    const first = await sample();
    // Blöcke: je Feld nur wenige Farben, alle warm (Feuer)
    for (let f = 0; f < 9; f++) {
      const [fx, fy] = [f % 3, Math.floor(f / 3)];
      const field = first.filter(
        (_, k) => Math.floor((k % 18) / 6) === fx && Math.floor(Math.floor(k / 18) / 6) === fy,
      );
      // die drei häufigsten Farben (Grund, dunkle und helle Flecken) decken fast das ganze Feld; was darüber liegt (eine
      // Blase, ein Stück Figur) zählt nicht
      const count = new Map<string, number>();
      for (const [r, g, b] of field)
        count.set(`${r! >> 3},${g! >> 3},${b! >> 3}`, (count.get(`${r! >> 3},${g! >> 3},${b! >> 3}`) ?? 0) + 1);
      const top = [...count.values()].sort((a, b) => b - a).slice(0, 3);
      expect(top.reduce((a, b) => a + b, 0) / field.length, JSON.stringify([...count])).toBeGreaterThanOrEqual(0.8);
    }
    // Feuer: warm und hell (viel Rot, Grün nie über Rot, Blau unter Grün), nie Rosa, nie Schwarz
    expect(first.every(([r, g, b]) => r! > 150 && g! <= r! + 4 && b! < g!)).toBe(true);
    const changed = (a: number[][], b: number[][]) =>
      a.filter((p, i) => p.some((v, k) => Math.abs(v - b[i]![k]!) > 6)).length / a.length;
    // 3D: die Textur der Block-Lava (im Bild verschiebt die Kamera beim Ausschwingen jeden Punkt um Bruchteile eines
    // Pixels, dort zählt darum, ob sie wechselt); 2D: das Bild an denselben Stellen der Welt
    const texture = () =>
      game.evaluate((node) => Array.from((node as unknown as Game).gl3d?.glut.data ?? []).join(','));
    // 3 s später hat jedes Feld mindestens zweimal das Bild gewechselt (alle 1 bis 1,5 s)
    const t0 = await texture();
    await render(page, 6, 500);
    if (webgl) expect(await texture()).not.toEqual(t0);
    else expect(changed(first, await sample())).toBeGreaterThan(0.05);
    // reduzierte Bewegung: Die Lava steht (kein Bildwechsel, kein Atmen)
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await render(page, 2);
    const still = await sample();
    const t1 = await texture();
    await render(page, 26, 500);
    if (webgl) expect(await texture()).toEqual(t1);
    else expect(changed(still, await sample())).toBeLessThan(0.02);
    expect(errors).toEqual([]);
  },
);

// Die acht Feuerwesen der Lava-Welt (#96, Aufgabe 3; seit #137 Aufgabe 5 Phönix, Feuersalamander, Lavawal,
// Glutseepferdchen, Flämmchen, Glutqualle, Glutraupe, Glutdino) über den Entwickler-Schalter (`?entwickler=lava`): Die
// sechs an Land wohnen dort, je viermal, mit Modell aus dem Paket (vom ersten Besuch an); die beiden Lavaschwimmer
// schwimmen in der Lava (im Bild, kein Tier läuft von ihnen umher); das warme Becken am See ist im Bild, über
// ungetroffenen Wesen schwebt ein Schimmer. Die Figur stellt sich neben den Phönix oben auf dem Terrassenberg, die
// Glutqualle im Dampfgarten und den Glutdino im Obsidianfeld und läuft hinein: Das Wesen ist getroffen, folgt und wird
// gezeichnet (2D und 3D); keins steht je auf Lava. An der Glutpfütze ist das Glutseepferdchen getroffen; gespeichert
// wird nichts
test(
  'Spiel: die acht Feuerwesen der Lava-Welt, Becken und Schimmer, treffen und folgen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean };
    type Animal = { id: string; x: number; y: number; realm: string; mode: string };
    type Game = {
      world: {
        realm(x: number, y: number): string;
        cell(x: number, y: number): Cell;
        homes: { lava: { bed: [number, number] } };
      };
      state: { player: { x: number; y: number; dir: string }; animals: Animal[]; met: string[] };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      r3d: unknown;
      rides: readonly { id: string }[];
    };
    const game = await openGame(page, { clock: true, dev: 'lava' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 10);
    await render(page, 2); // ein Bild nach dem Aufwachen: die Körper dieses Bilds
    const census = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mine = el.state.animals.filter((a) => a.realm === 'lava');
      return {
        kinds: [...new Set(mine.map((a) => a.id.split(':')[1]))].sort(),
        count: mine.length,
        onLava: mine.filter((a) => el.world.cell(a.x, a.y).ground === 'lava').length,
        pool: el.rides.some((r) => r.id.startsWith('lava:becken:reihe:')),
        shimmer: el.rides.some((r) => r.id.startsWith('lava:schimmer:')),
        swimmers: el.rides
          .filter((r) => r.id === 'lava:wal' || r.id === 'lava:seepferdchen')
          .map((r) => r.id)
          .sort(),
      };
    });
    expect(census).toEqual({
      kinds: ['feuersalamander', 'flaemmchen', 'glutdino', 'glutqualle', 'glutraupe', 'phoenix'],
      count: 24,
      onLava: 0,
      pool: true,
      shimmer: true,
      swimmers: ['lava:seepferdchen', 'lava:wal'],
    });
    for (const id of ['lava:phoenix', 'lava:glutqualle', 'lava:glutdino']) {
      // die Figur steht auf einem freien Nachbarfeld des Tiers und schaut zu ihm
      const dir = await game.evaluate((node, who) => {
        const el = node as unknown as Game;
        const a = el.state.animals.find((t) => t.id === who)!;
        const sides = [
          [0, 1, 'n'],
          [1, 0, 'w'],
          [-1, 0, 'e'],
          [0, -1, 's'],
        ] as const;
        for (const [dx, dy, d] of sides) {
          const [x, y] = [a.x + dx, a.y + dy];
          const c = el.world.cell(x, y);
          if (c.solid || c.ground === 'lava' || el.world.realm(x, y) !== 'lava') continue;
          if (el.state.animals.some((t) => t.x === x && t.y === y)) continue;
          el.state = { ...el.state, player: { x, y, dir: d } };
          el.lift();
          return d;
        }
        return null;
      }, id);
      expect(dir, id).not.toBeNull();
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir!);
      await ticks(page, 2);
      const seen = await game.evaluate((node, who) => {
        const el = node as unknown as Game;
        return { met: el.state.met.includes(who), mode: el.state.animals.find((t) => t.id === who)?.mode };
      }, id);
      expect(seen, id).toEqual({ met: true, mode: 'follow' });
      await render(page, 3);
    }
    // an die Glutpfütze am Bett: von ihrem Krustenrand gegen die Lava, das Glutseepferdchen ist getroffen. Ihre Felder
    // stehen fest im Hof am Bett (`LAVA.yard.puddle`, wie `puddleIn` der Regel); bis #199 suchte der Test sie an ihrer
    // Größe (höchstens 4 Lava in 5 × 5) im Quadrat um das Bett und lief in manchen Welten (etwa Seed 1137465666) an einen
    // einzelnen Zipfel Lava am Rand dieses Quadrats, der früher kam als die Pfütze: rot in etwa jedem zehnten Lauf
    const toPuddle = await game.evaluate((node, offsets) => {
      const el = node as unknown as Game;
      const lava = (x: number, y: number) => el.world.cell(x, y).ground === 'lava';
      const sides = [
        [0, 1, 'n'],
        [1, 0, 'w'],
        [-1, 0, 'e'],
        [0, -1, 's'],
      ] as const;
      /** Ein freier Platz neben der Lava (x, y), zu ihr schauend */
      const free = (x: number, y: number) =>
        sides.find(([dx, dy]) => {
          const [u, v] = [x + dx, y + dy];
          const c = el.world.cell(u, v);
          return (
            !c.solid &&
            !lava(u, v) &&
            el.world.realm(u, v) === 'lava' &&
            !el.state.animals.some((t) => t.x === u && t.y === v)
          );
        });
      const [px, py] = el.world.homes.lava.bed;
      for (const [x, y] of offsets.map(([dx, dy]) => [px + dx, py + dy] as const).filter(([x, y]) => lava(x, y))) {
        const side = free(x, y);
        if (!side) continue;
        el.state = { ...el.state, player: { x: x + side[0], y: y + side[1], dir: side[2] } };
        el.lift();
        return side[2];
      }
      return null;
    }, LAVA.yard.puddle);
    expect(toPuddle).not.toBeNull();
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), toPuddle!);
    await ticks(page, 2);
    await render(page, 3);
    expect(await game.evaluate((el) => (el as unknown as Game).state.met.includes('lava:glutseepferdchen'))).toBe(true);
    expect(await game.evaluate((el) => !!(el as unknown as Game).r3d)).toBe(webgl);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Krater, Rand und Wege der Lava-Welt (#125 Aufgabe 2) über den Entwickler-Schalter (`?entwickler=lava`): Der Rand ist
// Lava mit einer Dampfbank ganz außen (in 3D aus dem 3D-Teil des Pakets), hinter der nichts aufgedeckt wird; um den See
// führt der Rundweg aus hellen Platten, die hohen Wegzeichen stehen als Körper im Bild. Am Rand der Lava wärmt die Figur
// die Hände und bleibt auf dem Saum; gespeichert wird im Entwickler-Schalter nichts
test(
  'Spiel: Krater der Lava-Welt mit Lava-Rand, Dampfbank und Rundweg, am Rand Hände wärmen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null; region: string; crust?: true; trail?: true };
    type Game = {
      world: {
        cell(x: number, y: number): Cell;
        realm(x: number, y: number): string;
        homes: { lava: { bed: [number, number] } };
      };
      state: { player: { x: number; y: number; dir: string } };
      rides: readonly { id: string; landmark?: true }[];
      fog: { has(x: number, y: number): boolean };
      warmUntil: number;
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'lava' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // Rundweg, Dampfbank und Wegzeichen gibt es in der Welt
    const seen = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.lava.bed;
      let [trail, bank] = [0, 0];
      for (let y = by - 110; y <= by + 110; y++)
        for (let x = bx - 110; x <= bx + 110; x++) {
          const c = el.world.cell(x, y);
          if (c.trail) trail++;
          if (c.deco === 'dampfbank') bank++;
        }
      return { trail, bank, marks: el.rides.filter((r) => r.id.startsWith('lava:wegzeichen:') && r.landmark).length };
    });
    expect(seen.trail).toBeGreaterThan(150);
    expect(seen.bank).toBeGreaterThan(200);
    expect(seen.marks).toBe(3);
    // an den äußeren Rand: ein Saumfeld, hinter dem in einer Richtung drei Felder Lava, die Dampfbank und das Draußen liegen
    const edge = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.lava.bed;
      const sides = [
        [0, 1, 's'],
        [1, 0, 'e'],
        [-1, 0, 'w'],
        [0, -1, 'n'],
      ] as const;
      for (let y = by - 100; y <= by + 100; y++)
        for (let x = bx - 100; x <= bx + 100; x++) {
          const c = el.world.cell(x, y);
          if (!c.crust || c.solid || el.world.realm(x, y) !== 'lava') continue;
          const side = sides.find(
            ([dx, dy]) =>
              [1, 2, 3].every((k) => el.world.cell(x + k * dx, y + k * dy).ground === 'lava') &&
              el.world.cell(x + 4 * dx, y + 4 * dy).deco === 'dampfbank' &&
              [5, 6, 7].every((k) => el.world.realm(x + k * dx, y + k * dy) !== 'lava'), // dahinter: das Draußen
          );
          if (!side) continue;
          el.state = { ...el.state, player: { x, y, dir: side[2] } };
          el.lift();
          return { x, y, dx: side[0], dy: side[1], dir: side[2] };
        }
      return null;
    });
    expect(edge).not.toBeNull();
    await ticks(page, 2);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.dampfbank; // die Dampfbank kommt aus dem 3D-Teil
          return true;
        });
      })
      .toBe(true);
    // die Dampfbank ist aufgedeckt, dahinter bleibt Nebel
    const fog = await game.evaluate((node, e) => {
      const el = node as unknown as Game;
      const at = (k: number) => [e!.x + k * e!.dx, e!.y + k * e!.dy] as const;
      return { bank: el.fog.has(...at(4)), behind: [5, 6, 7].map((k) => el.fog.has(...at(k))) };
    }, edge);
    expect(fog).toEqual({ bank: true, behind: [false, false, false] });
    // gegen die Lava: Die Figur wärmt die Hände und bleibt auf dem Saum
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), edge!.dir);
    await ticks(page, 1);
    await render(page, 2);
    const warm = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { at: [el.state.player.x, el.state.player.y], warm: el.warmUntil > 0 };
    });
    expect(warm).toEqual({ at: [edge!.x, edge!.y], warm: true });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Wetter und Licht der Lava-Welt (#96, Aufgabe 9) über den Entwickler-Schalter (`?entwickler=lava`, die Figur wacht im
// Bett im Dampftal auf): mitten in der Dampfzeit pusten die Geysirsteine weiße Wolken, über dem mittleren steht der
// kleine Regenbogen mit allen sechs Bändern; der Kochtopfberg steht auf seiner Insel im Glutsee, im Krater brennt seine
// Flamme (#137 Aufgabe 4); die Geysirsteine und
// Glutbäume stehen in der Welt, in 3D aus dem 3D-Teil des Pakets; gespeichert wird nichts
test('Spiel: Dampfzeit und Kochtopfberg in der Lava-Welt, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Body = { id: string; key: string; x: number; y: number };
  type Game = {
    world: { seed: number; cell(x: number, y: number): { deco: string | null; note?: number } };
    state: { tick: number; dayStart: number; day: number };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string }): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'lava' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  const { seed, day } = await game.evaluate((node) => {
    const { world, state } = node as unknown as Game;
    return { seed: world.seed, day: state.day };
  });
  let block = 1;
  while (kindOf(seed, day, block, 'lava') !== 'steam') block++;
  // die Uhr des Tages mitten in die Dampfzeit stellen (nur das Wetter rechnet damit)
  await game.evaluate(
    (node, t) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, dayStart: el.state.tick - t };
    },
    block * BLOCK + 400,
  );
  const keys = () => game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.key));
  await expect
    .poll(async () => {
      await render(page, 2);
      return (await keys()).some((k) => k.startsWith('lava:dampf:'));
    })
    .toBe(true);
  const now = await keys();
  expect(now).toContain('lava:bogen:6');
  expect(now.some((k) => k.startsWith('lava:berg:'))).toBe(true);
  // der filigrane Kochtopfberg (#137 Aufgabe 4): im Krater brennt eine Flamme, auch über dem Nebel (2D und 3D)
  expect(now.some((k) => k.startsWith('lava:bergfeuer:true:'))).toBe(true);
  const under = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const b = el.rides.find((r) => r.id === 'lava:bogen')!;
    return el.world.cell(b.x, b.y);
  });
  expect(under).toMatchObject({ deco: 'geysir', note: 2 });
  if (webgl)
    await expect.poll(() => game.evaluate((el) => !!(el as unknown as Game).gl3d?.views.decos.decos.geysir)).toBe(true);
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Feuer der Lava-Welt (#137 Aufgabe 3) über den Entwickler-Schalter: Am Ufer mit viel Lava steigen Glutfunken einzeln
// auf (Körper, in 2D und 3D gezeichnet), am Abend brennen Flammen auf den leuchtenden Kronen der Glutbäume; bei
// reduzierter Bewegung keine Funken, die Flammen stehen still; ohne Fehler, gespeichert wird nichts
test(
  'Spiel: Feuer der Lava-Welt, Glutfunken und Flammen, ruhig bei reduzierter Bewegung, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Body = { id: string; key: string };
    type Cell = { ground: string; solid: boolean; region: string };
    type Game = {
      world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string } };
      rides: readonly Body[];
      tired: { played: number };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      r3d: unknown;
    };
    const game = await openGame(page, { clock: true, dev: 'lava' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    // auf das Ufer mit der meisten Lava ringsum
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x: px, y: py } = el.state.player;
      const lavaAround = (x: number, y: number) => {
        let n = 0;
        for (let dy = -5; dy <= 5; dy++)
          for (let dx = -5; dx <= 5; dx++) if (el.world.cell(x + dx, y + dy).ground === 'lava') n++;
        return n;
      };
      let best: [number, number, number] | null = null;
      for (let y = py - 60; y <= py + 60; y++)
        for (let x = px - 60; x <= px + 60; x++) {
          const c = el.world.cell(x, y);
          if (c.ground === 'lava' || c.solid || el.world.realm(x, y) !== 'lava') continue;
          const n = lavaAround(x, y);
          if (!best || n > best[2]) best = [x, y, n];
        }
      el.state = { ...el.state, player: { x: best![0], y: best![1], dir: 'n' } };
      el.lift();
    });
    const keys = () => game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.key));
    await expect
      .poll(async () => {
        await render(page, 4, 250);
        return (await keys()).some((k) => k.startsWith('lava:glutfunke:'));
      })
      .toBe(true);
    // am Abend: Flammen auf den Kronen (die Kronen leuchten nacheinander), sie wiegen sich langsam
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.tired = { ...el.tired, played: 40 * 60_000 };
    });
    await expect
      .poll(async () => {
        await render(page, 4, 500);
        return (await keys()).filter((k) => k.startsWith('lava:krone:')).length;
      })
      .toBeGreaterThan(2);
    // reduzierte Bewegung: keine Funken, die Flammen stehen (immer dieselbe Stufe)
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      await render(page, 2, 250);
      const now = await keys();
      expect(now.filter((k) => k.startsWith('lava:glutfunke:'))).toEqual([]);
      for (const k of now.filter((k) => k.startsWith('lava:krone:'))) seen.add(k);
    }
    expect([...seen]).toEqual(['lava:krone:1']);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Glutballon, das Pendel der Lava-Welt (#96, Aufgabe 6), über den Entwickler-Schalter (`?entwickler=lava,fahrt`): Das
// Lavator öffnet sonst erst Pünktchens Ereignis (Aufgabe 5), darum öffnet der Test es im Zustand. Beim
// ersten Besuch steht der Ballon am Basaltkreis in der Bucht (ohne Eintrag im Spielstand), daneben Pünktchens Stein; in
// 2D und 3D gezeichnet; hineinlaufen steigt ein, unterwegs sitzt die Figur im Korb hoch in der Luft, nach der Fahrt steht
// sie am Basaltkreis am Portalstein der Lichtung, der Ballon daneben; gespeichert wird nichts. Geschmeidig (Aufgabe 19):
// Bild für Bild auf der Test-Uhr (Abheben samt Reiseflug, dann vorgespult, dann die Landung) springt er nie, dreht ohne
// Ecke, ändert sein Tempo ohne Ruck, fliegt so schnell wie Schlitten und Zug, hebt sanft ab und landet sanft; in 3D
// ist sein Modell da und genau nach dem Kurs gedreht, und sein Schatten liegt hoch in der Luft gemalt dort, wohin die
// Sonne ihn wirft (#210 J2)
test(
  'Spiel: Glutballon fliegt geschmeidig von der Bucht auf die Lichtung, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Body = { id: string; x: number; y: number; z: number; seat?: true; aloft?: true; yaw?: number };
    type Game = {
      world: {
        realm(x: number, y: number): string;
        cell(x: number, y: number): { solid: boolean; ground: string; h: number };
      };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        openGates: string[];
        packs: Record<string, unknown>;
        ride?: { id: string };
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      r3d: unknown;
    };
    const game = await openGame(page, { clock: true, dev: 'lava,fahrt' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    // das Lavator offen (im Spiel macht das Pünktchen, Aufgabe 5): Jetzt hat der Ballon seine Strecke
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, openGates: [...el.state.openGates, 'lava'] };
    });
    await ticks(page, 2);
    await render(page, 2);
    expect(
      await game.evaluate((node) => ((node as unknown as Game).state.packs.fahrt as Record<string, unknown>)?.ballon),
    ).toBeUndefined();
    // neben den Ballon in der Bucht stellen, zu ihm schauend
    const beside = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:ballon');
      const stone = el.rides.find((r) => r.id === 'ballon:stein');
      if (!b || !stone) return null;
      const at = [Math.round(b.x), Math.round(b.y)] as const;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (const [dir, dx, dy] of dirs) {
        const [px, py] = [at[0] - dx, at[1] - dy];
        const c = el.world.cell(px, py);
        if (c.solid || c.ground === 'lava' || (px === stone.x && py === stone.y)) continue;
        if (el.state.animals.some((a) => a.x === px && a.y === py)) continue;
        el.state = { ...el.state, player: { x: px, y: py, dir } };
        el.lift();
        return { dir, realm: el.world.realm(...at) };
      }
      return null;
    });
    expect(beside).not.toBeNull();
    expect(beside!.realm).toBe('lava');
    await ticks(page, 2);
    await render(page, 2);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    expect(
      await game.evaluate((node) =>
        ['ballon:kreis:home', 'ballon:kreis:out', 'ballon:stein', 'ride:ballon'].every((id) =>
          (node as unknown as Game).rides.some((r) => r.id === id),
        ),
      ),
    ).toBe(true);
    // einsteigen; in 3D nur jedes zehnte Bild an WebGL (geprüft werden Posen, nicht Pixel)
    const out = await game.evaluate((node) => {
      const b = (node as unknown as Game).rides.find((r) => r.id === 'ballon:kreis:out');
      return b ? ([b.x, b.y] as const) : null;
    });
    expect(out).not.toBeNull();
    if (webgl) await drawEvery(page, 10);
    await game.evaluate(
      (node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }),
      beside!.dir,
    );
    // abheben und ein Stück Reiseflug, Bild für Bild (2 s sitzen, dann gut 6 s fliegen)
    const start = await rideFrames(page, 'ride:ballon', { max: 85 });
    // unterwegs: die Figur steht im Korb, hoch über dem Boden; in 3D dreht das Modell nach dem Kurs
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === 'ride:ballon');
        const mesh = (
          node as unknown as { r3d?: { bodies?: Map<string, { rotation: { y: number } }> } }
        ).r3d?.bodies?.get('ride:ballon');
        // das Modell genau gegen den Kurs gedreht (Winkel auf −π … π gebracht, nicht um 180° verdreht)
        const off = mesh && b?.yaw !== undefined ? mesh.rotation.y + b.yaw : NaN;
        const turned = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 1e-6;
        return { ride: el.state.ride?.id ?? null, seat: !!b?.seat, aloft: !!b?.aloft, mesh: !!mesh, turned };
      }),
    ).toEqual({ ride: 'ballon', seat: true, aloft: true, mesh: webgl, turned: webgl });
    // Schatten in 3D (#210 J2, Beobachtung des Vaters vom 19.12.2026: Der Schatten des Ballons passte nicht, er war hohl
    // und gestreift): Hoch in der Luft wirft er keinen echten Schatten, sondern einen gemalten, weichen, dort, wohin die
    // Sonne die Mitte seiner Höhe wirft (auf den Boden darunter, nicht unter ihn), kleiner als beim Abheben. Und er ist im
    // Bild zu sehen: Ohne Körper zweimal gezeichnet, einmal mit und einmal ohne ihn, ist die Stelle mit ihm deutlich
    // dunkler (nicht von einem Ding verdeckt, auf dem er läge, und nicht heller als der Boden: Farbe linear). Modelle
    // werfen ihre echten Schatten aus beiden Seiten ihrer Flächen (sonst hohl)
    if (webgl) {
      const shadeNow = () =>
        game.evaluate((node) => {
          type V = { x: number; y: number; z: number; clone(): V; sub(v: V): V; normalize(): V };
          type Geo = {
            boundingBox: { min: V; max: V } | null;
            computeBoundingBox(): void;
            drawRange: { count: number };
            attributes: { position: { array: Float32Array }; color: { array: Float32Array } };
          };
          type Spots = { mesh: { visible: boolean; geometry: Geo } };
          type Draw = (scene: unknown, camera: unknown) => void;
          type P = V & { set(x: number, y: number, z: number): P; project(c: unknown): P };
          type GL = {
            drawingBufferWidth: number;
            drawingBufferHeight: number;
            RGBA: number;
            UNSIGNED_BYTE: number;
            readPixels(x: number, y: number, w: number, h: number, f: number, t: number, out: Uint8Array): void;
          };
          const el = node as unknown as Game & {
            r3d: {
              sun: { position: V; target: { position: V } };
              bodies: Map<string, { castShadow: boolean; visible: boolean; geometry: Geo }>;
              airShade: Spots;
              entity: { shadowSide: number };
              fineSolid: { shadowSide: number };
              renderer: { getContext(): GL; render: Draw; mwDraw?: Draw };
              scene: unknown;
              camera: unknown;
            };
          };
          const r3d = el.r3d;
          const b = el.rides.find((r) => r.id === 'ride:ballon')!;
          const mesh = r3d.bodies.get('ride:ballon')!;
          mesh.geometry.computeBoundingBox();
          const { min, max } = mesh.geometry.boundingBox!;
          const toSun = r3d.sun.position.clone().sub(r3d.sun.target.position).normalize();
          const slope = [-toSun.x / toSun.y, -toSun.z / toSun.y];
          const geo = r3d.airShade.mesh.geometry;
          const p = geo.attributes.position.array;
          // je Schatten sechs Ecken; Mitte, Radius und Höhe des Bodens aus der ersten und dritten Ecke (links vorn, rechts hinten)
          const spots = Array.from({ length: geo.drawRange.count / 6 }, (_, i) => {
            const [x0, h, y0, x1, , y1] = [
              p[i * 18]!,
              p[i * 18 + 1]!,
              p[i * 18 + 2]!,
              p[i * 18 + 6]!,
              0,
              p[i * 18 + 8]!,
            ];
            return {
              x: (x0 + x1) / 2,
              y: (y0 + y1) / 2,
              ground: h - 0.012,
              r: (x1 - x0) / 2,
              a: geo.attributes.color.array[i * 24 + 3]!,
            };
          });
          const [cx, cy, top] = [b.x + 0.5, b.y + 0.5, b.z + (min.y + max.y) / 2];
          // auf dem Sonnenstrahl durch die Mitte seiner Höhe (Abstand quer zum Strahl), und nicht vor der Stelle, an der
          // der Strahl die Höhe des Bodens dort erreicht (an einer Wand liegt er auf ihrer Kante, etwas weiter)
          const miss = (s: (typeof spots)[number]) => {
            const [dx, dy] = [s.x - cx, s.y - cy];
            const k = (dx * slope[0]! + dy * slope[1]!) / (slope[0]! ** 2 + slope[1]! ** 2);
            const across = Math.hypot(dx - k * slope[0]!, dy - k * slope[1]!);
            return across + Math.max(0, top - s.ground - k) * Math.hypot(slope[0]!, slope[1]!);
          };
          const best = spots.sort((m, n) => miss(m) - miss(n))[0];
          // im Bild: Helligkeit in der Mitte des Schattens (5 × 5 Pixel), ohne Körper, mit und ohne gemalte Schatten
          let drop = 0;
          if (best) {
            const gl = r3d.renderer.getContext();
            // vorbei an `drawEvery`, das Bilder auslässt (e2e/helpers.ts)
            const draw = r3d.renderer.mwDraw ?? r3d.renderer.render.bind(r3d.renderer);
            const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
            const v = (r3d.sun.position.clone() as P).set(best.x, best.ground, best.y).project(r3d.camera);
            const [sx, sy] = [Math.round(((v.x + 1) / 2) * w), Math.round(((v.y + 1) / 2) * h)];
            const shown = [...r3d.bodies.values()].map((m) => [m, m.visible] as const);
            for (const [m] of shown) m.visible = false;
            const light = (on: boolean) => {
              r3d.airShade.mesh.visible = on;
              draw(r3d.scene, r3d.camera);
              const px = new Uint8Array(4 * 25);
              gl.readPixels(sx - 2, sy - 2, 5, 5, gl.RGBA, gl.UNSIGNED_BYTE, px);
              let sum = 0;
              for (let k = 0; k < 25; k++) sum += 0.299 * px[k * 4]! + 0.587 * px[k * 4 + 1]! + 0.114 * px[k * 4 + 2]!;
              return sum / 25;
            };
            const off = light(false);
            drop = 1 - light(true) / off;
            for (const [m, was] of shown) m.visible = was;
            r3d.airShade.mesh.visible = true;
            draw(r3d.scene, r3d.camera);
          }
          return {
            casts: mesh.castShadow,
            visible: r3d.airShade.mesh.visible,
            miss: best ? miss(best) : Infinity,
            away: best ? Math.hypot(best.x - cx, best.y - cy) : 0,
            height: best ? b.z - best.ground : 0,
            // kleiner als beim Abheben (dort 1,4 × die halbe Breite des Ballons, `airRadius`)
            smaller: best ? best.r < (1.4 * Math.max(max.x - min.x, max.z - min.z)) / 2 - 1e-3 : false,
            alpha: best?.a ?? 0,
            drop: Math.round(drop * 1000) / 1000,
            sides: [r3d.entity.shadowSide, r3d.fineSolid.shadowSide],
          };
        });
      // weiter, bis er gut über dem Boden fliegt und sein Schatten auf erkundetem Boden liegt (je nach Welt verschieden)
      let shade = await shadeNow();
      for (let i = 0; i < 30 && !(shade.height > 1.5 && shade.visible); i++) {
        await rideFrames(page, 'ride:ballon', { max: 4 });
        shade = await shadeNow();
      }
      expect(shade.height, JSON.stringify(shade)).toBeGreaterThan(1.5); // in der Luft (`AIR_FROM` 0,5)
      expect(shade).toMatchObject({ casts: false, visible: true, smaller: true, sides: [2, 2] }); // 2: DoubleSide
      expect(shade.miss).toBeLessThan(0.05); // dort, wohin die Sonne ihn wirft
      expect(shade.away).toBeGreaterThan(0.75); // nicht unter ihm, sondern versetzt
      expect(shade.alpha).toBeGreaterThan(0.4);
      expect(shade.alpha).toBeLessThanOrEqual(0.6);
      // im Bild deutlich dunkler (gemessen 0,17 bis 0,49), über einige Bilder im Flug: Verdeckt ein Baum vor ihm die
      // Stelle von der Kamera aus, ist das richtig; meistens muss er zu sehen sein
      const drops = [shade.drop];
      for (let i = 0; i < 5; i++) {
        await rideFrames(page, 'ride:ballon', { max: 4 });
        const next = await shadeNow();
        if (next.height > 1.5 && next.visible) drops.push(next.drop);
      }
      expect(drops.filter((d) => d > 0.12).length, JSON.stringify(drops)).toBeGreaterThanOrEqual(
        Math.ceil(drops.length * 0.6),
      );
    }
    // vorspulen bis kurz vor den Basaltkreis am Portalstein, dann die Landung Bild für Bild
    await rideFrames(page, 'ride:ballon', { max: 900, frames: false, near: out!, reach: 14 });
    const end = await rideFrames(page, 'ride:ballon', { max: 300 });
    if (webgl) await drawEvery(page, 1);
    const flying = (poses: readonly RidePose[]) => poses.filter((p) => p.go);
    const steps = (poses: readonly RidePose[]) =>
      poses.slice(1).map((p, i) => Math.hypot(p.x - poses[i]!.x, p.y - poses[i]!.y));
    const turns = (poses: readonly RidePose[]) =>
      poses
        .slice(1)
        .map((p, i) => Math.abs(Math.atan2(Math.sin(p.yaw - poses[i]!.yaw), Math.cos(p.yaw - poses[i]!.yaw))));
    const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const [up, down] = [flying(start), flying(end)];
    expect(up.length).toBeGreaterThan(60);
    expect(down.length).toBeGreaterThan(20);
    const cruise = Math.max(...steps(up).slice(-10)); // nach dem Abheben: Reisetempo
    expect(cruise * 20).toBeGreaterThanOrEqual(6.6); // Felder je s längs des Bogens, wie Schlitten (6,6 bis 9) und Zug
    expect(cruise * 20).toBeLessThanOrEqual(9);
    for (const poses of [up, down]) {
      const d = steps(poses);
      expect(Math.max(...d)).toBeLessThan(0.45); // nie ein Sprung
      expect(Math.max(...turns(poses))).toBeLessThan(0.1); // keine Ecke: je Bild höchstens knapp 6°
      expect(Math.max(...d.slice(1).map((x, i) => Math.abs(x - d[i]!)))).toBeLessThan(0.08); // kein Ruck
      expect(poses.every((p) => Number.isFinite(p.yaw))).toBe(true);
    }
    expect(mean(steps(up).slice(0, 6))).toBeLessThan(0.4 * cruise); // sanft abheben
    expect(mean(steps(down).slice(-6))).toBeLessThan(0.4 * cruise); // sanft landen
    // angekommen: auf der Lichtung, der Ballon steht am Basaltkreis daneben
    await ticks(page, 2);
    await render(page, 2);
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === 'ride:ballon');
        const { x, y } = el.state.player;
        const near = !!b && Math.max(Math.abs(b.x - x), Math.abs(b.y - y)) <= 2;
        return { ride: el.state.ride?.id ?? null, realm: el.world.realm(x, y), near, seat: !!b?.seat };
      }),
    ).toEqual({ ride: null, realm: 'lichtung', near: true, seat: false });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Topfboot, die Rundfahrt der Lava-Welt (#125 Aufgabe 3, bis dahin der Stapftopf aus #96 Aufgabe 7), über den
// Entwickler-Schalter (`?entwickler=lava,fahrt`: direkt in die Lava-Welt, mit der Fahr-Engine), beim ersten Besuch (ohne
// Eintrag im Spielstand schwimmt er vor dem Steg): Steg, Zahlensteine und Tierinsel werden in 2D und 3D gezeichnet,
// Zahlenstein 1 wählt eine Runde (heller Punkt darauf); vom Steg in den Topf hinein, unterwegs sitzt die Figur darin und
// schwimmt über der Lava, nach einer Runde liegt er wieder am Steg und die Figur steht auf festem Boden; gespeichert wird
// im Entwickler-Schalter nichts
test('Spiel: Topfboot gleitet eine Runde um die Insel im Glutsee, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; note?: number };
  type Body = { id: string; key: string; x: number; y: number; z: number; seat?: true; parts: number[][] };
  type Game = {
    world: { cell(x: number, y: number): Cell; homes: { lava: { bed: [number, number] } } };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { id: string; x: number; y: number }[];
      followers: string[];
      packs: Record<string, unknown>;
      ride?: { id: string };
      laps?: Record<string, number>;
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'lava,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  // erster Besuch: kein Eintrag des Topfs im Spielstand, er schwimmt trotzdem vor dem Steg (unten: `besides('ride:topf')`)
  expect(
    await game.evaluate((node) => ((node as unknown as Game).state.packs.fahrt as Record<string, unknown>)?.topf),
  ).toBeUndefined();
  await render(page, 2);
  // neben ein Feld stellen (Zahlenstein 1 auf freiem Basalt, den Topf vom Steg aus: er schwimmt gleich davor)
  const besides = (target: 'potstone' | 'ride:topf') =>
    game.evaluate((node, t) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.lava.bed;
      let at: [number, number] | undefined;
      const body = el.rides.find((r) => r.id === t);
      if (body) at = [Math.round(body.x), Math.round(body.y)];
      for (let y = by - 80; y <= by + 80 && !at; y++)
        for (let x = bx - 80; x <= bx + 80 && !at; x++)
          if (el.world.cell(x, y).deco === t && el.world.cell(x, y).note === 1) at = [x, y];
      if (!at) return null;
      // kein Tier am Ziel oder daneben, das im Weg stünde: Eins läuft in den Takten bis zum Schritt leicht auf den
      // Zahlenstein und wird statt seiner getroffen (wie am Brückenschalter unten)
      const [sx, sy] = at;
      const near = (a: { id: string; x: number; y: number }) =>
        !el.state.followers.includes(a.id) && Math.abs(a.x - sx) <= 4 && Math.abs(a.y - sy) <= 4;
      const animals = el.state.animals.filter((a) => !near(a));
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (const [dir, dx, dy] of dirs) {
        const [px, py] = [at[0] - dx, at[1] - dy];
        const c = el.world.cell(px, py);
        if (c.solid || c.ground !== 'basalt' || animals.some((a) => a.x === px && a.y === py)) continue;
        if ((t === 'ride:topf') !== (c.deco === 'potstop')) continue; // in den Topf nur vom Steg
        el.state = { ...el.state, animals, player: { x: px, y: py, dir } };
        el.lift();
        return { dir, at };
      }
      return null;
    }, target);
  const stone = await besides('potstone');
  expect(stone).not.toBeNull();
  await ticks(page, 2);
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        const d = el.gl3d?.views.decos.decos;
        return el.r3d ? !!d?.potstone && !!d.potstop && !!d.potisle : true; // Steg, Steine, Tierinsel aus dem 3D-Teil
      });
    })
    .toBe(true);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), stone!.dir);
  await ticks(page, 2);
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { laps: el.state.laps?.topf, dot: el.rides.some((r) => r.id === 'topf:wahl') };
    }),
  ).toEqual({ laps: 1, dot: true });
  // in den Topf hinein: unterwegs sitzt die Figur darin, er schwimmt (in den Regeln steht sie auf der Lava darunter)
  const pot = await besides('ride:topf');
  expect(pot).not.toBeNull();
  await ticks(page, 2);
  await render(page, 2);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), pot!.dir);
  await ticks(page, 80);
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return {
        ride: el.state.ride?.id ?? null,
        seat: !!el.rides.find((r) => r.id === 'ride:topf')?.seat,
        ground: el.world.cell(x, y).ground,
      };
    }),
  ).toEqual({ ride: 'topf', seat: true, ground: 'lava' });
  // #137 Aufgabe 1: er schwimmt auf der Lava, wie sie im Bild liegt (0,6, eine Stufe unter dem Saum; `LAVA_TOP`), nicht
  // darunter: der Bauch ein wenig eingetaucht, die Figur darüber (bis #137 lag die Unterkante bei −0,08)
  const bottom = await game.evaluate((node) => {
    const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:topf')!;
    return b.z + Math.min(...b.parts.map((p) => p[2]!));
  });
  expect(bottom).toBeGreaterThan(0.6 - 0.15);
  expect(bottom).toBeLessThan(0.6);
  await ticks(page, 120); // der Rest der Runde: gut 7 s unterwegs (gemessen 75 Takte), dazu Anlegen und Aussteigen
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:topf');
      const { x, y } = el.state.player;
      return { ride: el.state.ride?.id ?? null, home: !!b && !b.seat, ground: el.world.cell(x, y).ground };
    }),
  ).toEqual({ ride: null, home: true, ground: 'basalt' });
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Obsidianrutsche der Lava-Welt (#96, seit #175 Aufgabe D5 auf dem gemeinsamen Bogen-Modul) über den Entwickler-Schalter
// (`?entwickler=lava,fahrt`): neben die Moosmatte oben am Terrassenrand stellen und hinein; die ganze Fahrt Bild für Bild
// abgetastet: auf dem Bogen ohne Sprung und Ruck (gut 4 Felder je s), in 3D stufenlos, die Figur immer auf dem Obsidian
// unter dem Bogen oder gleich daneben, nie bergauf; unten steigt sie aus, und die Matte liegt wieder oben. Die Rinne wird in
// 2D und 3D gezeichnet; gespeichert wird im Entwickler-Schalter nichts
test('Spiel: Obsidianrutsche gleitet auf ihrem Bogen hinab, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { h: number; ground: string; solid: boolean; deco: string | null };
  type Body = { id: string; x: number; y: number; seat?: true };
  type Game = {
    world: { cell(x: number, y: number): Cell; homes: { lava: { bed: [number, number] } } };
    state: {
      player: { x: number; y: number; dir: string };
      animals: unknown[];
      openGates: string[];
      ride?: { id: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'lava,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  // oben an die Rutsche: das höchste Feld Obsidian, die Figur auf ein freies Feld daneben, ohne Tiere
  const top = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lava.bed;
    let best: [number, number] | undefined;
    for (let y = by - 90; y <= by + 90; y++)
      for (let x = bx - 90; x <= bx + 90; x++)
        if (el.world.cell(x, y).deco === 'obsidian' && (!best || el.world.cell(x, y).h > el.world.cell(...best).h))
          best = [x, y];
    if (!best) return null;
    const dirs: [string, number, number][] = [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ];
    for (const [dir, dx, dy] of dirs) {
      const [px, py] = [best[0] - dx, best[1] - dy];
      const c = el.world.cell(px, py);
      if (c.solid || c.deco || c.ground === 'lava' || Math.abs(c.h - el.world.cell(...best).h) > 1) continue;
      // wie im Spiel nach der Öffnung der Lava-Welt: das Lavator offen (der Entwickler-Schalter öffnet keine Tore)
      el.state = { ...el.state, animals: [], openGates: ['lava'], player: { x: px, y: py, dir } };
      el.lift();
      return { dir, at: best, h: el.world.cell(...best).h };
    }
    return null;
  });
  expect(top).not.toBeNull();
  await ticks(page, 2);
  await render(page, 2);
  // die Rinne ist gezeichnet (in 3D steht sie in den Dingen der Lava-Welt) und die Matte liegt oben, sobald die
  // Fahr-Engine nachgeladen ist (bis dahin lädt sie nicht ein, `dozing`)
  await expect
    .poll(async () => {
      await ticks(page, 1);
      await render(page);
      return game.evaluate((node) => !(node as unknown as { state: { dozing?: string[] } }).state.dozing?.length);
    })
    .toBe(true);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        mat: el.rides.some((r) => r.id === 'ride:obsidian'),
        deco: el.r3d ? !!el.gl3d?.views.decos.decos.obsidian : true,
      };
    }),
  ).toEqual({ mat: true, deco: true });
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), top!.dir);
  await ticks(page, 1);
  await render(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id ?? null)).toBe('obsidian');
  const samples = await sampleRide(page, game, 'ride:obsidian', 1.1);
  const cells = await game.evaluate(
    (node, all) => {
      const el = node as unknown as Game;
      return all.map(([x, y]) => {
        let near = false;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) near ||= el.world.cell(x + dx, y + dy).deco === 'obsidian';
        return { h: el.world.cell(x, y).h, near };
      });
    },
    samples.map((m) => [m.px, m.py] as const),
  );
  expect(cells.every((c) => c.near)).toBe(true);
  expect(cells.every((c, i) => i === 0 || c.h <= cells[i - 1]!.h)).toBe(true); // nie bergauf
  for (let i = 0; i < 10 && (await game.evaluate((node) => !!(node as unknown as Game).state.ride)); i++) {
    await ticks(page, 5);
    await render(page, 1);
  }
  const done = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const p = el.state.player;
    const mat = el.rides.find((r) => r.id === 'ride:obsidian');
    return { ride: el.state.ride?.id ?? null, h: el.world.cell(p.x, p.y).h, top: !!mat && !mat.seat };
  });
  expect(done.ride).toBeNull();
  expect(done.h).toBeLessThan(top!.h);
  expect(done.top).toBe(true);
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Hebekran der Lava-Welt (#125 Aufgabe 3, bis dahin der Drehkran aus #96 Aufgabe 8), über den Entwickler-Schalter
// (`?entwickler=lava,fahrt`), beim ersten Besuch (ohne Eintrag im Spielstand steht der Topf unten auf dem Basaltkreis
// am Rundweg): Mast und Kreise werden in 2D und 3D gezeichnet; in den Topf hinein, unterwegs hängt er hoch am Arm
// (Glieder vom Mast bis zur Spitze), die Figur sitzt darin; oben auf dem Gipfel steht er danach auf dem Kreis und die
// Figur auf festem Boden daneben; gespeichert wird im Entwickler-Schalter nichts
test('Spiel: Hebekran hebt den Topf auf den Terrassenberg, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; h: number };
  type Body = { id: string; key: string; x: number; y: number; z: number; seat?: true };
  type Game = {
    world: { cell(x: number, y: number): Cell };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { x: number; y: number }[];
      packs: Record<string, unknown>;
      ride?: { id: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'lava,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  expect(
    await game.evaluate((node) => ((node as unknown as Game).state.packs.fahrt as Record<string, unknown>)?.kran),
  ).toBeUndefined();
  // neben den Topf auf dem Kreis stellen, zu ihm schauend, auf freien Basalt (nie auf den Mast)
  const by = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const body = el.rides.find((r) => r.id === 'ride:kran');
    if (!body) return null;
    const at = [Math.round(body.x), Math.round(body.y)] as const;
    const dirs: [string, number, number][] = [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ];
    for (const [dir, dx, dy] of dirs) {
      const [px, py] = [at[0] - dx, at[1] - dy];
      const c = el.world.cell(px, py);
      if (c.solid || c.deco || c.ground !== 'basalt' || el.state.animals.some((a) => a.x === px && a.y === py))
        continue;
      el.state = { ...el.state, player: { x: px, y: py, dir } };
      el.lift();
      return { dir, at };
    }
    return null;
  });
  expect(by).not.toBeNull();
  await ticks(page, 2);
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        const d = el.gl3d?.views.decos.decos;
        return el.r3d ? !!d?.cranemast && !!d.cranestop : true; // Mast und Kreis kommen aus dem 3D-Teil
      });
    })
    .toBe(true);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), by!.dir);
  await ticks(page, 40); // 2 s sitzen, dann gehoben und mitten im Schwenk
  await render(page, 2);
  expect(
    await game.evaluate((node, [hx, hy]) => {
      const el = node as unknown as Game;
      const pot = el.rides.find((r) => r.id === 'ride:kran');
      const links = el.rides.filter((r) => r.id.startsWith('kran:glied:')).length;
      const floor = el.world.cell(hx, hy).h; // Boden am Kreis
      return { ride: el.state.ride?.id ?? null, seat: !!pot?.seat, high: !!pot && pot.z > floor + 1, arm: links > 10 };
    }, by!.at),
  ).toEqual({ ride: 'kran', seat: true, high: true, arm: true });
  await ticks(page, 80); // der Rest: knapp 4 s unterwegs (gemessen 38 Takte), dazu Aufsetzen und Aussteigen
  await render(page, 2);
  expect(
    await game.evaluate((node, [hx, hy]) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:kran');
      const { x, y } = el.state.player;
      const c = el.world.cell(x, y);
      // oben am Gipfel neben dem Kreis, der vier Stufen über dem Kreis unten liegt (daneben drei oder vier)
      return {
        ride: el.state.ride?.id ?? null,
        parked: !!b && !b.seat,
        ground: c.ground,
        up: c.h - el.world.cell(hx, hy).h >= 3,
      };
    }, by!.at),
  ).toEqual({ ride: null, parked: true, ground: 'basalt', up: true });
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Hebekran ohne Ruckeln (#96 Aufgabe 17 beim Drehkran, seit #125 Aufgabe 3 der Hebekran): Bild für Bild wie auf einem
// langsamen Tablet (Software-WebGL), je Bild 35 ms, und der Takt der Regeln kommt so unruhig, wie Chromium ihn dann gibt
// (`setInterval` wartet auf das Bild: Abstände 70 bis 141 ms statt 100, gemessen). Geprüft werden Lage und Höhe des Topfs
// und die Glieder in jedem Bild (2D und 3D), nur nach der Test-Uhr: kein Warten auf Zeit. Er hebt sanft an, fährt dann
// so schnell wie Schlitten und Zug und setzt sanft auf (gemeinsame Glättung, #125)
const JITTER_MS = [106, 105, 105, 70, 105, 105, 105, 105, 105, 105, 70, 105, 141, 70, 105, 106, 70, 106, 105, 141, 70];
test('Spiel: Hebekran ohne Ruckeln, auch bei unruhigem Takt', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null };
  type Body = { id: string; x: number; y: number; z: number };
  type Game = {
    world: { cell(x: number, y: number): Cell };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { x: number; y: number }[];
      ride?: { id: string; phase: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true } | { type: 'tick'; held: unknown }): void;
    frame(t: number): void;
    pace: { held(): unknown };
    lift(): void;
    r3d?: { bodies?: Map<string, { position: { x: number; y: number; z: number } }> };
  };
  const game = await openGame(page, { clock: true, dev: 'lava,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  // neben den Topf auf dem Kreis stellen, zu ihm schauend, auf freien Basalt
  const dir = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const body = el.rides.find((r) => r.id === 'ride:kran');
    if (!body) return null;
    const [x, y] = [Math.round(body.x), Math.round(body.y)];
    for (const [d, dx, dy] of [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ] as const) {
      const c = el.world.cell(x - dx, y - dy);
      if (c.solid || c.deco || c.ground !== 'basalt') continue;
      if (el.state.animals.some((a) => a.x === x - dx && a.y === y - dy)) continue;
      el.state = { ...el.state, player: { x: x - dx, y: y - dy, dir: d } };
      el.lift();
      return d;
    }
    return null;
  });
  expect(dir).not.toBeNull();
  await ticks(page, 2);
  await render(page, 2);
  if (webgl) await drawEvery(page, 10); // geprüft werden Lagen, nicht Pixel
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir!);
  // einsteigen, heben, schwenken, aufsetzen und ankommen: Takte zu unruhigen Zeiten, Bilder alle 35 ms dazwischen, in
  // jeder Phase der Fahrt ab dem Losfahren bis die Figur aussteigt (auch der Übergang zum Ankommen)
  const frames = await game.evaluate(async (node, jitter) => {
    const el = node as unknown as Game;
    const clock = (window as unknown as { __MW_TEST: { ms: number; idle(el: unknown): Promise<void> | null } })
      .__MW_TEST;
    const out: { phase: string; pot: number[]; mesh: number[] | null; links: Record<string, number[]> }[] = [];
    let [next, n, seen] = [clock.ms + jitter[0]!, 0, false];
    for (let t = clock.ms + 35; n < 300; t += 35) {
      for (; next <= t; next += jitter[++n % jitter.length]!) {
        await clock.idle(el);
        clock.ms = next;
        el.apply({ type: 'tick', held: el.pace.held() });
      }
      clock.ms = t;
      el.frame(performance.now());
      const ride = el.state.ride?.id === 'kran' ? el.state.ride : undefined;
      if (seen && !ride) break; // ausgestiegen
      if (!ride || ride.phase === 'seated') continue;
      seen = true;
      const pot = el.rides.find((r) => r.id === 'ride:kran');
      if (!pot) continue;
      const m = el.r3d?.bodies?.get('ride:kran')?.position;
      const links = Object.fromEntries(
        el.rides.filter((r) => r.id.startsWith('kran:glied:')).map((r) => [r.id, [r.x, r.y]]),
      );
      out.push({ phase: ride.phase, pot: [pot.x, pot.y, pot.z], mesh: m ? [m.x, m.y, m.z] : null, links });
    }
    return out;
  }, JITTER_MS);
  expect(frames.length).toBeGreaterThan(80); // knapp 4 s unterwegs, dazu Aufsetzen
  const arrive = frames.findIndex((f) => f.phase === 'arrive');
  expect(arrive).toBeGreaterThan(60);
  expect(frames.slice(arrive).every((f) => f.phase === 'arrive')).toBe(true); // ein Flug hält nie vor Tieren
  const steps = (v: readonly number[][], dims: number) =>
    v.slice(1).map((p, i) => Math.hypot(...p.slice(0, dims).map((c, j) => c - v[i]![j]!)));
  const jerk = (d: readonly number[]) => Math.max(...d.slice(1).map((x, i) => Math.abs(x - d[i]!)));
  const mean = (d: readonly number[]) => d.reduce((a, b) => a + b, 0) / d.length;
  // Lage samt Höhe (was man sieht): sanft heben, dann so schnell wie Schlitten und Zug, sanft aufsetzen; nie ein Sprung,
  // kein Ruck
  const all = steps(
    frames.map((f) => f.pot),
    3,
  ); // Schritt i: von Bild i zu Bild i + 1
  const cruise = Math.max(...all);
  expect(cruise / 0.035).toBeGreaterThanOrEqual(6.6); // Felder je s
  expect(cruise / 0.035).toBeLessThanOrEqual(9.5); // die unruhige Uhr holt sacht auf
  expect(jerk(all)).toBeLessThan(0.25 * cruise);
  expect(mean(all.slice(0, 6))).toBeLessThan(0.4 * cruise); // sanft heben
  const moving = all.length - 1 - [...all].reverse().findIndex((d) => d > 1e-9); // das letzte Bild, das sich bewegt
  expect(mean(all.slice(moving - 6, moving))).toBeLessThan(0.4 * cruise); // sanft aufsetzen
  expect(all.slice(-5).every((d) => d < 1e-9)).toBe(true); // dann steht er
  // unterwegs (vom ersten bis zum letzten Bild mit vollem Tempo, zwischen Heben und Aufsetzen) steht er nie still: ein
  // Bild ohne Schritt und danach ein doppelter fiele auf (gemessen mindestens 0,82 des Tempos)
  const [c0, c1] = [all.findIndex((d) => d >= 0.9 * cruise), all.findLastIndex((d) => d >= 0.9 * cruise)];
  expect(c1 - c0).toBeGreaterThan(10);
  expect(Math.min(...all.slice(c0, c1 + 1))).toBeGreaterThan(0.5 * cruise);
  // Höhe: steigt stufenlos, ohne Ruck (beim Drehkran stieg der Topf nur 2 Felder, darum 0,05 fest; der Hebekran hebt
  // gut 4 Felder auf kurzer Strecke: gemessen 0,0612 (Test-Uhr, unruhiger Takt, 2D und 3D gleich), Grenze gemessen + 10 %)
  const dz = frames.slice(1).map((f, i) => f.pot[2]! - frames[i]!.pot[2]!);
  expect(dz.filter((d) => d > 1e-6).length).toBeGreaterThan(5);
  expect(jerk(dz)).toBeLessThan(0.067);
  // der Arm: das Glied an der Spitze genau über dem Topf; jedes andere dreht mit, nie weiter als der Topf an der Spitze
  for (const [i, f] of frames.entries()) {
    const tip = f.links['kran:glied:spitze']!;
    expect(Math.hypot(tip[0]! - f.pot[0]!, tip[1]! - f.pot[1]!)).toBeLessThan(1e-9);
    const prev = frames[i - 1];
    if (!prev) continue;
    const pot = Math.hypot(f.pot[0]! - prev.pot[0]!, f.pot[1]! - prev.pot[1]!);
    for (const [id, [x, y]] of Object.entries(f.links)) {
      const was = prev.links[id];
      if (was && id !== 'kran:glied:spitze')
        expect(Math.hypot(x! - was[0]!, y! - was[1]!), id).toBeLessThan(pot + 1e-9);
    }
  }
  // 3D: das Modell folgt dem Körper Bild für Bild genauso gleichmäßig
  expect(frames.every((f) => !!f.mesh)).toBe(webgl);
  if (webgl) {
    const mesh = steps(
      frames.map((f) => f.mesh!),
      3,
    );
    expect(Math.max(...mesh)).toBeLessThan(1.5 * cruise);
    expect(jerk(mesh)).toBeLessThan(0.3 * cruise);
  }
  if (webgl) await drawEvery(page, 1);
  expect(errors).toEqual([]);
});

// Spielorte und Gute Nacht der Lava-Welt (#96, Aufgabe 10) über den Entwickler-Schalter (`?entwickler=lava,fahrt`): Auf
// einem Zahlenstein schwebt seine Ziffer über der Figur, das Steinmännchen bekommt einen Stein (gespeichert nur im
// Zustand, der Entwickler-Schalter speichert nichts), in 3D kommen die Dinge aus dem 3D-Teil; Glutstern und Dampfloch
// antworten (#137 Aufgabe 2); im Kachelofen-Bett liegt
// Pünktchen eingerollt, seine Punkte gehen aus, der kleine Topf auf dem Bett klappt zu (#125 Aufgabe 6), und nach der
// guten Nacht ist auch der Deckel des Topfboots zu
test('Spiel: Spielorte und Gute Nacht der Lava-Welt, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; note?: number; h: number };
  type Body = { id: string; key: string; x: number; y: number };
  type Game = {
    world: { cell(x: number, y: number): Cell; homes: Record<string, { bed: [number, number] }> };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { x: number; y: number; species: string; mode: string }[];
      packs: Record<string, unknown>;
      sleeping: boolean;
      wokeAt: number;
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true } | { type: 'action' }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'lava,fahrt' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  /** Neben das Ding `deco` mit `note` stellen (auf freien, ebenen Boden), zu ihm schauend; liefert die Richtung */
  const besideOf = (deco: string, note: number) =>
    game.evaluate(
      (node, [d, n]) => {
        const el = node as unknown as Game;
        const [bx, by] = el.world.homes.lava!.bed;
        const busy = (x: number, y: number) => el.state.animals.some((a) => a.x === x && a.y === y);
        const spots: [number, number][] = [];
        for (let y = by - 110; y <= by + 110; y++)
          for (let x = bx - 110; x <= bx + 110; x++) {
            const c = el.world.cell(x, y);
            if (c.deco === d && c.note === n && !busy(x, y)) spots.push([x, y]);
          }
        const dirs = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ] as const;
        for (const [x, y] of spots)
          for (const [dir, dx, dy] of dirs) {
            const [px, py] = [x - dx, y - dy];
            const p = el.world.cell(px, py);
            const free = !p.solid && !p.deco && p.ground !== 'lava' && !busy(px, py);
            if (!free || Math.abs(p.h - el.world.cell(x, y).h) > 1) continue;
            el.state = { ...el.state, player: { x: px, y: py, dir } };
            el.lift();
            return dir;
          }
        return null;
      },
      [deco, note] as const,
    );
  const step = (dir: string) =>
    game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
  // ein Zahlenstein, auf dem kein Tier steht: seine Ziffer schwebt über der Figur
  let stone = 1;
  let toStone = await besideOf('lavanum', stone);
  while (!toStone && stone < 9) toStone = await besideOf('lavanum', ++stone);
  expect(toStone).not.toBeNull();
  await step(toStone!);
  await ticks(page, 2);
  await render(page, 2);
  expect(await game.evaluate((node) => (node as unknown as Game).rides.find((b) => b.id === 'lava:ziffer')?.key)).toBe(
    `lava:ziffer:${stone}`,
  );
  // das erste Steinmännchen bekommt einen Stein; in 3D zeichnet es der 3D-Teil
  const toCairn = await besideOf('cairn', 0);
  expect(toCairn).not.toBeNull();
  await step(toCairn!);
  await ticks(page, 2);
  await render(page, 2);
  expect(
    await game.evaluate(
      (node) => ((node as unknown as Game).state.packs.lava as { turm?: number[] } | undefined)?.turm,
    ),
  ).toEqual([1]);
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        const d = el.gl3d?.views.decos.decos;
        return el.r3d ? !!d?.cairn && !!d.lavanum && !!d.lavaorgan : true;
      });
    })
    .toBe(true);
  // kein stummer Platz (#137 Aufgabe 2): Der Glutstern antwortet mit aufglühenden Rissen und einer kleinen
  // Feuerfontäne, ein Dampfloch pustet (Körper, in 2D und 3D gleich)
  const answer = async (deco: string, ids: string[]) => {
    const to = await besideOf(deco, 0);
    expect(to, deco).not.toBeNull();
    await step(to!);
    await ticks(page, deco === 'glutstern' ? 12 : 5);
    await render(page, 2);
    const seen = await game.evaluate((node) => (node as unknown as Game).rides.map((b) => b.id));
    // die Kennung trägt das Feld des Orts (zwei gleiche Orte antworten oft zugleich)
    for (const id of ids)
      expect(
        seen.some((s) => s.startsWith(`${id}:`)),
        `${deco} ${id}`,
      ).toBe(true);
  };
  // Liegt der Feuersalamander eingerollt auf dem Stern (#137 Aufgabe 5), weckt ihn schon der Schritt auf den Platz: Die
  // Risse leuchten unter ihm auf, ohne Feuerfontäne. Danach geht er (hier aus dem Zustand genommen), und der freie Stern
  // antwortet wie sonst
  const toPlatz = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lava!.bed;
    for (let y = by - 110; y <= by + 110; y++)
      for (let x = bx - 110; x <= bx + 110; x++) {
        if (el.world.cell(x, y).deco !== 'glutstern') continue;
        const lies = el.state.animals.some(
          (a) => a.x === x && a.y === y && a.species === 'feuersalamander' && a.mode === 'wander',
        );
        if (!lies) continue;
        const busy = (u: number, v: number) => el.state.animals.some((a) => a.x === u && a.y === v);
        const free = (u: number, v: number) => {
          const c = el.world.cell(u, v);
          return !c.solid && !c.deco && c.ground !== 'lava' && !busy(u, v);
        };
        for (const [dir, dx, dy] of [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ] as const) {
          const [nx, ny] = [x - dx, y - dy];
          const [px, py] = [x - 2 * dx, y - 2 * dy];
          if (!free(nx, ny) || !free(px, py)) continue;
          if (Math.abs(el.world.cell(px, py).h - el.world.cell(nx, ny).h) > 1) continue;
          el.state = { ...el.state, player: { x: px, y: py, dir } };
          el.lift();
          return { dir, x, y };
        }
      }
    return null;
  });
  if (toPlatz) {
    await step(toPlatz.dir);
    await ticks(page, 5);
    await render(page, 2);
    const seen = await game.evaluate((node) => (node as unknown as Game).rides.map((b) => b.id));
    expect(seen.some((s) => s.startsWith('lava:stern:risse:'))).toBe(true);
    expect(seen.some((s) => s.startsWith('lava:stern:feuer:'))).toBe(false);
    await game.evaluate((node, { x, y }) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, animals: el.state.animals.filter((a) => a.x !== x || a.y !== y) };
    }, toPlatz);
    await ticks(page, 30); // der Stern antwortet erst wieder, wenn das Aufwachen vorbei ist
  }
  await answer('glutstern', ['lava:stern:risse', 'lava:stern:feuer']);
  await answer('dampfloch', ['lava:loch']);
  // ins Kachelofen-Bett: Pünktchen eingerollt, nach der guten Nacht sind seine Punkte aus und die Deckel sind zu
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lava!.bed;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await render(page, 2);
  const night = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        sleeping: el.state.sleeping,
        punkt: el.rides.find((b) => b.id === 'lava:punkt:nacht')?.key ?? null,
        lid: el.rides.find((b) => b.id === 'ride:topf')?.key.endsWith(':zu') ?? null,
        pot: el.rides.find((b) => b.id === 'lava:nachttopf')?.key ?? null,
      };
    });
  expect(await night()).toMatchObject({ sleeping: true, punkt: 'lava:punkt:nacht:5', pot: 'lava:nachttopf:offen' });
  await ticks(page, 70); // 7 s: Schlaflied, dann zählen die Punkte rückwärts
  await render(page, 40, 200);
  expect(await night()).toEqual({ sleeping: true, punkt: 'lava:punkt:nacht:0', lid: true, pot: 'lava:nachttopf:zu' });
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  expect(errors).toEqual([]);
});

// Trage-Wölkchen (Plan docs/games/wolkenwelt.md, Lieferung 5) über den Entwickler-Schalter (`?entwickler=wolken,fahrt`):
// Das Wölkchen am Gipfel des Regenbogenbergs wird in 2D und 3D gezeichnet; die Figur steigt ein, es trägt sie über den
// Himmel auf die Sternwolke (Höhe 6, seit #175 D6 Bild für Bild abgetastet), dort steigt sie aus; gespeichert wird nichts
test(
  'Spiel: Trage-Wölkchen trägt die Figur vom Gipfel auf die Sternwolke, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; h: number; deco: string | null };
    type Body = { id: string; x: number; y: number; z: number; seat?: true };
    type Game = {
      world: { realm(x: number, y: number): string; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        ride?: { id: string };
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
    };
    const game = await openGame(page, { clock: true, dev: 'wolken,fahrt' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // neben das Wölkchen am Gipfel stellen (es schwebt dort, seit die Wolkenwelt da ist)
    const dir = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:trage-berg');
      if (!b) return null;
      const [x, y] = [Math.round(b.x), Math.round(b.y)];
      const h = el.world.cell(x, y).h;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (const [d, dx, dy] of dirs) {
        const [px, py] = [x - dx, y - dy];
        const c = el.world.cell(px, py);
        if (c.ground !== 'cloud' || c.solid || c.deco || Math.abs(c.h - h) > 1) continue;
        if (el.state.animals.some((a) => a.x === px && a.y === py)) continue;
        el.state = { ...el.state, player: { x: px, y: py, dir: d } };
        el.lift();
        return d;
      }
      return null;
    });
    expect(dir).not.toBeNull();
    // einsteigen (ein neuer Druck zu ihm); solange die Fahr-Engine noch lädt, schläft es nur am Halt
    await expect
      .poll(async () => {
        await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d!, fresh: true }), dir);
        await ticks(page, 2);
        return game.evaluate((node) => (node as unknown as Game).state.ride?.id ?? null);
      })
      .toBe('trage-berg');
    // es trägt sie über den Himmel; unterwegs sitzt die Figur darin
    await ticks(page, 30);
    await render(page, 3);
    const flying = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:trage-berg');
      return { seat: !!b?.seat, ride: el.state.ride?.id ?? null };
    });
    expect(flying).toEqual({ seat: true, ride: 'trage-berg' });
    // der Rest des Flugs Bild für Bild (#175 D6: auf dem gemeinsamen Bogen-Modul, gerade, sanft an und ab; gut 4 Felder
    // je s, unter 1 Feld je 0,2 s), dann 1 s bis zum Aussteigen (Test-Uhr: Takte statt Zeit)
    await sampleRide(page, game, 'ride:trage-berg', 1);
    await ticks(page, 20);
    await render(page, 2);
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toBeNull();
    const there = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return { realm: el.world.realm(x, y), h: el.world.cell(x, y).h };
    });
    expect(there).toEqual({ realm: 'wolken', h: 6 });
    expect(await game.evaluate((el) => !!(el as unknown as Game).rides.length)).toBe(true);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as { r3d: unknown }).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Brückenschalter (#34, Nachtrag in docs/games/wolkenwelt.md) über den Entwickler-Schalter (`?entwickler=wolken`): Die
// Brücke B (seit U5 #49 die erste) ist blass, ihr Schalter am Brückenkopf auf der Ankunftswolke (in 2D und 3D gezeichnet); die Figur läuft hinein,
// die Brücke geht an, der Regenbogen läuft Band für Band über sie (Körper über den noch blassen Feldern), nach gut 2 s ist
// sie ganz an; gespeichert wird im Entwickler-Schalter nichts
test(
  'Spiel: Brückenschalter schaltet Brücke B an, der Regenbogen läuft über sie, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null; note?: number };
    type Game = {
      world: { cell(x: number, y: number): Cell; homes: { wolken: { bed: [number, number] } } };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        followers: readonly string[];
        packs: Record<string, unknown>;
      };
      rides: readonly { id: string; key: string }[];
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wolken' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // neben den Schalter von Brücke B stellen, zu ihm schauend
    const dir = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.wolken.bed;
      let sw: [number, number] | undefined;
      for (let y = by - 70; y <= by + 70 && !sw; y++)
        for (let x = bx - 70; x <= bx + 70 && !sw; x++) {
          const c = el.world.cell(x, y);
          if (c.deco === 'rainbowswitch' && c.note === 1) sw = [x, y];
        }
      if (!sw) return null;
      // kein Tier am Schalter, das im Weg stünde: Je Seed ist oft nur eine Seite frei, und ein Tier läuft in den
      // Takten nach dem Aufwachen leicht hinein (Seed 883245513: nur die Nordseite frei, ein Tier zwei Felder daneben)
      const [sx, sy] = sw;
      const near = (a: { id: string; x: number; y: number }) =>
        !el.state.followers.includes(a.id) && Math.abs(a.x - sx) <= 4 && Math.abs(a.y - sy) <= 4;
      const animals = el.state.animals.filter((a) => !near(a));
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (const [d, dx, dy] of dirs) {
        const [px, py] = [sx - dx, sy - dy];
        const c = el.world.cell(px, py);
        if (c.ground !== 'cloud' || c.solid || c.deco) continue;
        el.state = { ...el.state, animals, player: { x: px, y: py, dir: d } };
        el.lift();
        return d;
      }
      return null;
    });
    expect(dir).not.toBeNull();
    await ticks(page, 2);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.rainbowswitch; // der Schalter kommt aus dem 3D-Teil
          return true;
        });
      })
      .toBe(true);
    const lit = () =>
      game.evaluate((node) => {
        const w = (node as unknown as Game).state.packs.wolken as { bruecken?: string[] } | undefined;
        return w?.bruecken ?? [];
      });
    expect(await lit()).toEqual([]);
    // hinein: Die Brücke geht an, der Regenbogen läuft über sie
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d! }), dir);
    await ticks(page, 1);
    await render(page, 2);
    expect(await lit()).toEqual(['b']);
    const sweeping = await game.evaluate(
      (node) => (node as unknown as Game).rides.filter((r) => r.id.startsWith('wolken:bruecke:')).length,
    );
    expect(sweeping).toBeGreaterThan(5);
    await ticks(page, 30);
    await render(page, 2);
    expect(
      await game.evaluate((node) => (node as unknown as Game).rides.some((r) => r.id.startsWith('wolken:bruecke:'))),
    ).toBe(false);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Wolkenschafe und Sternchen (#35, Nachtrag in docs/games/wolkenwelt.md) über den Entwickler-Schalter
// (`?entwickler=wolken`): Auf der Hüpfwolke wächst ein Wolkenhaufen in drei Schritten zum Wolkenschaf (in 2D und 3D
// gezeichnet, Stufe im Spielstand der Pakete), danach blökt es; auf der Sternwolke klingt ein Sternchen beim Betreten
// und seine Ziffer schwebt über der Figur; gespeichert wird im Entwickler-Schalter nichts
test(
  'Spiel: Wolkenhaufen wird zum Wolkenschaf, ein Sternchen zeigt seine Ziffer, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null; note?: number };
    type Game = {
      world: { cell(x: number, y: number): Cell; homes: { wolken: { bed: [number, number] } } };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        packs: Record<string, unknown>;
      };
      rides: readonly { id: string; key: string }[];
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wolken' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // neben ein Ding stellen (Wolkenhaufen 0 bzw. Sternchen 1), zu ihm schauend, auf freien Wolkenboden
    const besides = (deco: string, note: number) =>
      game.evaluate(
        (node, [d, n]) => {
          const el = node as unknown as Game;
          const [bx, by] = el.world.homes.wolken.bed;
          let at: [number, number] | undefined;
          for (let y = by - 80; y <= by + 80 && !at; y++)
            for (let x = bx - 80; x <= bx + 80 && !at; x++) {
              const c = el.world.cell(x, y);
              if (c.deco === d && c.note === n) at = [x, y];
            }
          if (!at) return null;
          const dirs: [string, number, number][] = [
            ['e', 1, 0],
            ['w', -1, 0],
            ['s', 0, 1],
            ['n', 0, -1],
          ];
          for (const [dir, dx, dy] of dirs) {
            const [px, py] = [at[0] - dx, at[1] - dy];
            const c = el.world.cell(px, py);
            if (c.ground !== 'cloud' || c.solid || c.deco || el.state.animals.some((a) => a.x === px && a.y === py))
              continue;
            el.state = { ...el.state, player: { x: px, y: py, dir } };
            el.lift();
            return dir;
          }
          return null;
        },
        [deco, note] as const,
      );
    const dir = await besides('cloudheap', 0);
    expect(dir).not.toBeNull();
    await ticks(page, 2);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.cloudheap; // der Haufen kommt aus dem 3D-Teil
          return true;
        });
      })
      .toBe(true);
    const sheep = () =>
      game.evaluate((node) => {
        const w = (node as unknown as Game).state.packs.wolken as { schafe?: number[] } | undefined;
        return w?.schafe ?? [];
      });
    expect(await sheep()).toEqual([]);
    // dreimal hinein: Stufe um Stufe, dann steht das Wolkenschaf; ein viertes Mal blökt es nur
    for (const stage of [1, 2, 3, 3]) {
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d! }), dir);
      await ticks(page, 2);
      await render(page, 2);
      expect(await sheep()).toEqual([stage]);
    }
    // auf der Sternwolke: in das Sternchen 1 hinein, es klingt, seine Ziffer schwebt über der Figur
    const step = await besides('numstar', 1);
    expect(step).not.toBeNull();
    await ticks(page, 2);
    await render(page, 2);
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d! }), step);
    await ticks(page, 2);
    await render(page, 2);
    expect(
      await game.evaluate((node) =>
        (node as unknown as Game).rides.filter((r) => r.id === 'wolken:ziffer').map((r) => r.key),
      ),
    ).toEqual(['wolken:ziffer:1']);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Spielorte der Wolkenwelt (#26) über den Entwickler-Schalter (`?entwickler=wolken`): Die Figur hüpft über das Trampolin
// der Hüpfwolke (in 2D und 3D gezeichnet), ein Pfau daneben schlägt danach sein Rad auf (#71), der Papierdrache tanzt über
// der Blütenwolke; dann trägt das Wolkenpolster der Regenbogenrutsche sie vom Gipfel hinab bis zum Südfuß (Körper mit
// Sitz unterwegs, seit #175 Aufgabe D5 Bild für Bild auf dem Bogen abgetastet, danach steht es wieder oben); gespeichert
// wird im Entwickler-Schalter nichts
test(
  'Spiel: Trampolin federt, Pfau schlägt sein Rad, die Rutsche trägt die Figur hinab, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null; note?: number };
    type Body = { id: string; x: number; y: number; seat?: true };
    type Game = {
      world: { cell(x: number, y: number): Cell; homes: { wolken: { bed: [number, number] } } };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; species: string; x: number; y: number; mode: string }[];
        ride?: { id: string };
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    const game = await openGame(page, { clock: true, dev: 'wolken' });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // neben ein Feld stellen (Mitte des Trampolins bzw. Wolkenpolster), zu ihm schauend, auf freien Boden ohne Ding
    const besides = (target: 'trampoline' | 'ride:rutsche') =>
      game.evaluate((node, t) => {
        const el = node as unknown as Game;
        const [bx, by] = el.world.homes.wolken.bed;
        let at: [number, number] | undefined;
        const body = el.rides.find((r) => r.id === t);
        if (body) at = [Math.round(body.x), Math.round(body.y)];
        for (let y = by - 80; y <= by + 80 && !at; y++)
          for (let x = bx - 80; x <= bx + 80 && !at; x++) {
            const c = el.world.cell(x, y);
            if (c.deco === t && c.note === 4) at = [x, y];
          }
        if (!at) return null;
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        for (const [dir, dx, dy] of dirs) {
          const [px, py] = [at[0] - dx, at[1] - dy];
          const c = el.world.cell(px, py);
          if (
            c.solid ||
            c.ground === 'sky' ||
            c.ground === 'rainbow' ||
            el.state.animals.some((a) => a.x === px && a.y === py)
          )
            continue;
          if (t === 'trampoline' ? c.deco !== 'trampoline' : c.deco) continue;
          el.state = { ...el.state, player: { x: px, y: py, dir } };
          el.lift();
          return { dir, at };
        }
        return null;
      }, target);
    const tramp = await besides('trampoline');
    expect(tramp).not.toBeNull();
    await ticks(page, 2);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          return el.r3d ? !!el.gl3d?.views.decos.decos.trampoline : true; // das Trampolin kommt aus dem 3D-Teil
        });
      })
      .toBe(true);
    // ein Pfau gleich neben der Figur (nicht auf dem Trampolin) schaut zu
    const pfau = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const a = el.state.animals.find((b) => b.species === 'pfau');
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ]) {
        const c = el.world.cell(x + dx!, y + dy!);
        if (
          !a ||
          c.solid ||
          c.deco ||
          c.ground !== 'cloud' ||
          el.state.animals.some((b) => b.x === x + dx! && b.y === y + dy!)
        )
          continue;
        el.state = {
          ...el.state,
          animals: el.state.animals.map((b) => (b === a ? { ...b, x: x + dx!, y: y + dy!, mode: 'wander' } : b)),
        };
        return a.id;
      }
      return null;
    });
    expect(pfau).not.toBeNull();
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), tramp!.dir);
    await ticks(page, 2);
    await render(page, 2);
    const onIt = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return el.world.cell(el.state.player.x, el.state.player.y).deco;
    });
    expect(onIt).toBe('trampoline');
    // die Figur hört auf zu hüpfen: Der Pfau schlägt sein Rad auf; der Papierdrache tanzt (2D und 3D)
    await ticks(page, 5);
    await render(page, 2);
    expect(
      await game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const ids = el.rides.map((r) => r.id);
        return {
          rad: ids.includes(`pfau:rad:${id}`),
          drache: ids.includes('wolken:drache'),
          pfahl: el.r3d ? !!el.gl3d?.views.decos.decos.kitepole : true,
        };
      }, pfau),
    ).toEqual({ rad: true, drache: true, pfahl: true });
    // die Rutsche: in das Wolkenpolster hinein, unterwegs sitzt die Figur darin, unten steigt sie aus
    await render(page, 2);
    const pad = await besides('ride:rutsche');
    expect(pad).not.toBeNull();
    await ticks(page, 2);
    await render(page, 2);
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), pad!.dir);
    await ticks(page, 1);
    await render(page, 2);
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        return { ride: el.state.ride?.id ?? null, seat: !!el.rides.find((r) => r.id === 'ride:rutsche')?.seat };
      }),
    ).toEqual({ ride: 'rutsche', seat: true });
    // die ganze Fahrt Bild für Bild (#175 D5): auf dem Bogen der Spirale ohne Sprung und Ruck (4 Felder je s), in 3D
    // stufenlos; die Figur immer auf dem Regenbogenboden unter dem Bogen oder gleich daneben (Aussteigen)
    const samples = await sampleRide(page, game, 'ride:rutsche', 1.0);
    const onBow = await game.evaluate(
      (node, all) => {
        const el = node as unknown as Game;
        return all.every(([x, y]) => {
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) if (el.world.cell(x + dx, y + dy).ground === 'rainbow') return true;
          return false;
        });
      },
      samples.map((m) => [m.px, m.py] as const),
    );
    expect(onBow).toBe(true);
    await ticks(page, 20);
    await render(page, 2);
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === 'ride:rutsche');
        return { ride: el.state.ride?.id ?? null, top: !!b && !b.seat };
      }),
    ).toEqual({ ride: null, top: true });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Glitzerblase, die Rundfahrt der Wolkenwelt (#27), über den Entwickler-Schalter (`?entwickler=wolken`), beim ersten
// Besuch (seit #96 steht die Blase gleich am Ring, ohne Eintrag im Spielstand): Blasenring und Zahlensteine werden in 2D und 3D gezeichnet, auf
// Zahlenstein 1 schwebt die Ziffer über der Figur; in die Blase hinein, unterwegs sitzt die Figur darin (durchscheinende
// Hülle, Regenbogenring), nach einer Runde steht sie wieder am Ring; gespeichert wird im Entwickler-Schalter nichts
test('Spiel: Glitzerblase fliegt eine Runde um die Himmelsmitte, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; note?: number };
  type Body = { id: string; key: string; x: number; y: number; seat?: true; sheer?: true };
  type Game = {
    world: { cell(x: number, y: number): Cell; homes: { wolken: { bed: [number, number] } } };
    state: {
      player: { x: number; y: number; dir: string };
      animals: { x: number; y: number }[];
      packs: Record<string, unknown>;
      ride?: { id: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
    gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
  };
  const game = await openGame(page, { clock: true, dev: 'wolken' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  // erster Besuch: kein Eintrag der Blase im Spielstand, sie steht trotzdem am Ring (unten: `besides('ride:blase')`)
  expect(
    await game.evaluate((node) => ((node as unknown as Game).state.packs.fahrt as Record<string, unknown>)?.blase),
  ).toBeUndefined();
  await render(page, 2);
  // neben ein Feld stellen (Zahlenstein 1 bzw. die Blase am Ring), zu ihm schauend, auf freien Boden
  const besides = (target: 'cloudstone' | 'ride:blase') =>
    game.evaluate((node, t) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.wolken.bed;
      let at: [number, number] | undefined;
      const body = el.rides.find((r) => r.id === t);
      if (body) at = [Math.round(body.x), Math.round(body.y)];
      for (let y = by - 30; y <= by + 30 && !at; y++)
        for (let x = bx - 30; x <= bx + 30 && !at; x++)
          if (el.world.cell(x, y).deco === t && el.world.cell(x, y).note === 1) at = [x, y];
      if (!at) return null;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (const [dir, dx, dy] of dirs) {
        const [px, py] = [at[0] - dx, at[1] - dy];
        const c = el.world.cell(px, py);
        if (c.solid || c.ground === 'sky' || el.state.animals.some((a) => a.x === px && a.y === py)) continue;
        if (c.deco === 'bubblering' || (t === 'ride:blase' && c.deco === 'cloudstone')) continue;
        el.state = { ...el.state, player: { x: px, y: py, dir } };
        el.lift();
        return { dir, at };
      }
      return null;
    }, target);
  const stone = await besides('cloudstone');
  expect(stone).not.toBeNull();
  await ticks(page, 2);
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((node) => {
        const el = node as unknown as Game;
        const d = el.gl3d?.views.decos.decos;
        return el.r3d ? !!d?.cloudstone && !!d.bubblering : true; // Ring und Steine kommen aus dem 3D-Teil
      });
    })
    .toBe(true);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), stone!.dir);
  await ticks(page, 2);
  await render(page, 2);
  expect(
    await game.evaluate((node) =>
      (node as unknown as Game).rides.filter((r) => r.id === 'wolken:ziffer').map((r) => r.key),
    ),
  ).toEqual(['wolken:ziffer:1']);
  // in die Blase hinein: unterwegs sitzt die Figur darin, die Hülle scheint durch, der Regenbogenring steht am Weg
  const bubble = await besides('ride:blase');
  expect(bubble).not.toBeNull();
  await ticks(page, 2);
  await render(page, 2);
  await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), bubble!.dir);
  await ticks(page, 80);
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const by = (id: string) => el.rides.find((r) => r.id === id);
      return {
        ride: el.state.ride?.id ?? null,
        seat: !!by('ride:blase')?.seat,
        sheer: !!by('ride:blase:huelle')?.sheer,
        ring: !!by('blase:ring'),
      };
    }),
  ).toEqual({ ride: 'blase', seat: true, sheer: true, ring: true });
  // der Rest der Runde Bild für Bild (#175 D6: auf dem gemeinsamen Bogen-Modul, 3 Felder je s, 0,6 je 0,2 s), dann
  // aussteigen am Ring
  await sampleRide(page, game, 'ride:blase', 0.8);
  await ticks(page, 20);
  await render(page, 2);
  expect(
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:blase');
      return { ride: el.state.ride?.id ?? null, home: !!b && !b.seat };
    }),
  ).toEqual({ ride: null, home: true });
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Sonnenregen der Wolkenwelt (#28), über den Entwickler-Schalter (`?entwickler=wolken`, die Figur wacht im Wolkenbett
// auf): mitten in einem Sonnenregen fallen Tropfen rings um die Figur, danach steht über dem Gieß-Wölkchen der kleine
// Regenbogen mit allen sechs Bändern, in 2D und 3D; gespeichert wird im Entwickler-Schalter nichts
test('Spiel: Sonnenregen und kleiner Regenbogen in der Wolkenwelt, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Body = { id: string; key: string; x: number; y: number };
  type Game = {
    world: { seed: number; cell(x: number, y: number): { deco: string | null } };
    state: { tick: number; dayStart: number; day: number };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string }): void;
    r3d: unknown;
  };
  const game = await openGame(page, { clock: true, dev: 'wolken' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  const { seed, day } = await game.evaluate((node) => {
    const { world, state } = node as unknown as Game;
    return { seed: world.seed, day: state.day };
  });
  let block = 1;
  while (kindOf(seed, day, block, 'wolken') !== 'shower') block++;
  /** Die Uhr des Tages auf `into` Takte im Abschnitt mit Sonnenregen stellen (nur das Wetter rechnet damit) */
  const at = (into: number) =>
    game.evaluate(
      (node, t) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, dayStart: el.state.tick - t };
      },
      block * BLOCK + into,
    );
  const bodies = () => game.evaluate((node) => (node as unknown as Game).rides.map((r) => r.key));
  await at(100);
  await render(page, 3);
  expect((await bodies()).filter((k) => k === 'wolken:tropfen' || k === 'wolken:funkel').length).toBeGreaterThan(2);
  await at(SHOWER + 200);
  await render(page, 2);
  const keys = await bodies();
  expect(keys).toContain('wolken:bogen:6');
  expect(keys.some((k) => k === 'wolken:tropfen')).toBe(false);
  const over = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const b = el.rides.find((r) => r.id === 'wolken:bogen');
    return b ? el.world.cell(b.x, b.y).deco : null;
  });
  expect(over).toBe('raincloud');
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Glitzi, der Glitzerdrache (Plan docs/games/wolkenwelt.md, Lieferung 3), über den Entwickler-Schalter
// (`?entwickler=wolken&drache=1&bett=eis`): Eis- und Höhlentor offen, alle Arten getroffen, Glitzi fällig am Schneebett.
// Die Figur wacht dort auf, er liegt eingerollt neben dem Bett (mit Modell aus dem Paket), wird in 2D und 3D gezeichnet;
// in ihn hineingelaufen wacht er auf (Stufe `bereit`); gespeichert wird nichts
test('Spiel: Glitzi liegt am Bett und wacht auf, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Animal = { id: string; x: number; y: number; nap?: boolean };
  type Game = {
    world: {
      realm(x: number, y: number): string;
      cell(x: number, y: number): { solid: boolean; ground: string };
      homes: Record<string, { bed: [number, number] }>;
    };
    state: { player: { x: number; y: number; dir: string }; animals: Animal[]; packs: Record<string, unknown> };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
  };
  const game = await openGame(page, { clock: true, dev: 'wolken&drache=1&bett=eis' });
  const webgl = await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  await render(page, 5);
  const lying = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const d = el.state.animals.find((a) => a.id === 'wolken:drache');
    const bed = el.world.homes.eis!.bed;
    return (
      d && {
        realm: el.world.realm(d.x, d.y),
        nap: !!d.nap,
        near: Math.max(Math.abs(d.x - bed[0]), Math.abs(d.y - bed[1])) <= 4,
      }
    );
  });
  expect(lying).toEqual({ realm: 'eis', nap: true, near: true });
  expect(await game.evaluate((el) => !!(el as unknown as { r3d: unknown }).r3d)).toBe(webgl);
  // neben ihn stellen und hineinlaufen
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const d = el.state.animals.find((a) => a.id === 'wolken:drache')!;
    const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
    for (const [dir, [dx, dy]] of Object.entries(steps)) {
      const [x, y] = [d.x - dx, d.y - dy];
      const c = el.world.cell(x, y);
      if (c.solid || c.ground === 'water' || el.state.animals.some((a) => a.x === x && a.y === y)) continue;
      el.state = { ...el.state, player: { x, y, dir } };
      el.lift();
      el.apply({ type: 'move', dir });
      return;
    }
  });
  await ticks(page, 3);
  await render(page, 5);
  const woke = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const fahrt = el.state.packs.fahrt as { wolken?: { stage?: string } } | undefined;
    return { stage: fahrt?.wolken?.stage, nap: !!el.state.animals.find((a) => a.id === 'wolken:drache')?.nap };
  });
  expect(woke).toEqual({ stage: 'bereit', nap: false });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// #68: Der Entwickler-Schalter wartet beim Start ohne Frist auf seine Pakete. Vorher wartete er wie das Kind höchstens
// `PACK_WAIT_MS` (4 s); kam das Paket der Eis-Welt auf einem ausgelasteten Rechner später, wachte die Figur still auf der
// Lichtung auf statt am Bett aus `&bett=eis`, und „Glitzi liegt am Bett“ scheiterte. Hier läuft die Frist sofort ab
// (setTimeout mit `PACK_WAIT_MS` feuert gleich), und das Paket hängt im Netz, bis der Test es freigibt: Gestartet wird
// trotzdem erst mit ihm, am Bett der Eis-Welt, Glitzi daneben. Ohne Uhrzeit, ohne Zahl von Bildern. Gekürzt wird nur der
// erste solche Aufruf, solange das Spiel noch nicht `ready` ist (die Frist des Starts); andere Uhren mit derselben Dauer
// (z. B. `ARMED_MS`, `RAZE_MS`) laufen unverändert
test('Spiel: Entwickler-Schalter wartet auf seine Pakete, auch länger als die Frist des Starts, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.addInitScript((wait) => {
    const real = window.setTimeout.bind(window);
    let cut = false;
    const starting = () => !document.querySelector('larmic-mitwachsen')?.classList.contains('ready');
    window.setTimeout = ((fn: TimerHandler, ms?: number, ...rest: unknown[]) => {
      const hit = !cut && ms === wait && starting();
      if (hit) cut = true;
      return real(fn, hit ? 0 : ms, ...rest);
    }) as typeof window.setTimeout;
  }, PACK_WAIT_MS);
  let asked = false;
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(/\/welt-eis\.[\w-]+\.js$/, async (route) => {
    asked = true;
    await held;
    await route.continue();
  });
  const opened = openGame(page, { clock: true, dev: 'wolken&drache=1&bett=eis' });
  await expect.poll(() => asked).toBe(true);
  release();
  const game = await opened;
  type Game = {
    world: { realm(x: number, y: number): string; homes: Record<string, { bed: [number, number] }> };
    state: { player: { x: number; y: number }; animals: { id: string; x: number; y: number; nap?: boolean }[] };
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  const where = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const d = el.state.animals.find((a) => a.id === 'wolken:drache');
    const bed = el.world.homes.eis!.bed;
    return {
      figure: el.world.realm(el.state.player.x, el.state.player.y),
      glitzi: d && {
        realm: el.world.realm(d.x, d.y),
        nap: !!d.nap,
        near: Math.max(Math.abs(d.x - bed[0]), Math.abs(d.y - bed[1])) <= 4,
      },
    };
  });
  expect(where).toEqual({ figure: 'eis', glitzi: { realm: 'eis', nap: true, near: true } });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Glitzi fliegt (Plan docs/games/wolkenwelt.md, Lieferung 4), über den Entwickler-Schalter (`?entwickler=wolken&drache=1`):
// geweckt liegt er mit Sattel auf seinem Kissen am Lichtungsbett (das Fahrzeug zeigt ihn, kein Wesen), die Figur steigt
// ein, er fliegt zur Bucht des Wolkentors (hoch in der Luft, in 2D und 3D gezeichnet) und landet neben der Torplatte;
// danach steht er als Bote neben ihr. Mit `&tor=1` ist er Begleiter (#33): wacht morgens mit der Figur auf und liegt
// sofort mit Sattel auf seinem Kissen (#73), weiter weg folgt er ohne Sattel; fliegt er (neben einem Fahrzeug, voraus zu Neuem), zeichnet ihn
// sein Paket in der Luft mit schlagenden Flügeln, nie doppelt. Gespeichert wird nichts
test('Spiel: Glitzi fliegt vom Bett zum Wolkentor, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Body = { id: string; x: number; y: number; z: number; aloft?: boolean };
  type Animal = { id: string; x: number; y: number; nap?: boolean };
  type Game = {
    world: { cell(x: number, y: number): { solid: boolean; ground: string }; realm(x: number, y: number): string };
    state: {
      player: { x: number; y: number; dir: string };
      animals: Animal[];
      packs: Record<string, unknown>;
      ride?: { id: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
  };
  const game = await openGame(page, { clock: true, dev: 'wolken&drache=1' });
  const webgl = await expectView(page);
  // aufwachen, neben Glitzi stellen und hineinlaufen: Er wacht auf
  const into = (target: 'drache' | 'sattel') =>
    game.evaluate((node, which) => {
      const el = node as unknown as Game;
      const d =
        which === 'drache'
          ? el.state.animals.find((a) => a.id === 'wolken:drache')
          : el.rides.find((b) => b.id === 'ride:wolken');
      if (!d) return false;
      const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      for (const [dir, [dx, dy]] of Object.entries(steps)) {
        const [x, y] = [Math.round(d.x) - dx, Math.round(d.y) - dy];
        const c = el.world.cell(x, y);
        if (c.solid || c.ground === 'water' || el.state.animals.some((a) => a.x === x && a.y === y)) continue;
        el.state = { ...el.state, player: { x, y, dir } };
        el.lift();
        el.apply({ type: 'move', dir, fresh: true });
        return true;
      }
      return false;
    }, target);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' }));
  await ticks(page, 5);
  expect(await into('drache')).toBe(true);
  await ticks(page, 3);
  await render(page, 3);
  const saddled = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return {
      walker: el.state.animals.some((a) => a.id === 'wolken:drache'),
      body: el.rides.some((b) => b.id === 'ride:wolken'),
    };
  });
  expect(saddled).toEqual({ walker: false, body: true }); // nie zwei Glitzis
  expect(await into('sattel')).toBe(true);
  await ticks(page, 80);
  await render(page, 5);
  const flying = await game.evaluate((node) => {
    const el = node as unknown as Game;
    return { ride: el.state.ride?.id, aloft: !!el.rides.find((b) => b.id === 'ride:wolken')?.aloft };
  });
  expect(flying).toEqual({ ride: 'wolken', aloft: true });
  expect(await game.evaluate((el) => !!(el as unknown as { r3d: unknown }).r3d)).toBe(webgl);
  // der Rest des Flugs Bild für Bild (#175 D6: auf dem gemeinsamen Bogen-Modul wie der Traktor, höchstens 11 Felder je
  // s, 2,2 je 0,2 s; in engen Kurven langsamer), dann landen und absteigen. Lage und Kurs rechnet jedes Bild, in 3D an
  // WebGL geht nur jedes 10. (`drawEvery`): Gezeichnet kostete jede der rund 58 Proben in der Pipeline 0,2–0,37 s, der
  // Flug allein 18,5 s, und auf langsamen Runnern riss der Test seine 30 s (31,4 s, viermal in Folge, Läufe 51955854013
  // und 51981676917). Gezeichnet ist er vorher beim Abheben und danach bei der Landung
  await drawEvery(page, test.info().project.name === '3d' ? 10 : 1);
  await sampleRide(page, game, 'ride:wolken', 2.4);
  await drawEvery(page, 1);
  await ticks(page, 20);
  await render(page, 3);
  const landed = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const fahrt = el.state.packs.fahrt as { wolken?: { gefahren?: boolean } } | undefined;
    const d = el.state.animals.find((a) => a.id === 'wolken:drache');
    const p = el.state.player;
    return {
      ride: el.state.ride?.id,
      gefahren: !!fahrt?.wolken?.gefahren,
      near: !!d && Math.max(Math.abs(d.x - p.x), Math.abs(d.y - p.y)) <= 3,
    };
  });
  expect(landed).toEqual({ ride: undefined, gefahren: true, near: true });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Glitzi als Begleiter (#33), eigener Test seit #25: zusammen mit dem Flug lag der Test in gates:ci an seiner Frist von
// 30 s (30,0 s, dann 31,2 s mit der größeren Wolkenwelt); geteilt statt die Frist anzuheben
test(
  'Spiel: Glitzi als Begleiter wacht morgens mit auf und liegt sofort mit Sattel auf dem Kissen, in der Luft ein Körper, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Body = { id: string; x: number; y: number; z: number; aloft?: boolean };
    type Animal = { id: string; x: number; y: number; nap?: boolean };
    type Game = {
      world: { cell(x: number, y: number): { solid: boolean; ground: string }; realm(x: number, y: number): string };
      state: {
        player: { x: number; y: number; dir: string };
        animals: Animal[];
        packs: Record<string, unknown>;
        ride?: { id: string };
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    };
    // als Begleiter (#33): Wolkentor offen, Glitzi schläft mit der Figur am Bett; wacht sie auf, wacht er mit ihr auf und
    // liegt sofort mit Sattel auf seinem Kissen (#73, das Fahrzeug zur Wolkenwelt), nie doppelt
    const shuttle = await openGame(page, { clock: true, dev: 'wolken&tor=1' });
    await expectView(page);
    await shuttle.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' }));
    await ticks(page, 3);
    await render(page, 3);
    const pendel = await shuttle.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:wolken');
      const walker = el.state.animals.some((a) => a.id === 'wolken:drache');
      return { body: !!b, walker, realm: b ? el.world.realm(Math.round(b.x), Math.round(b.y)) : '' };
    });
    expect(pendel).toEqual({ body: true, walker: false, realm: 'lichtung' });
    // in der Luft (etwa voraus zu Neuem): ein Körper aus seinem Paket, kein Wesen auf dem Boden, nie doppelt
    const lifted = await shuttle.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const d = {
        id: 'wolken:drache',
        species: 'drache',
        x: x + 2,
        y,
        dir: 'e',
        mode: 'herald',
        buddy: true,
        aloft: true,
      };
      el.state = { ...el.state, animals: [...el.state.animals, d] };
      return true;
    });
    expect(lifted).toBe(true);
    await render(page, 3);
    const drawn = await shuttle.evaluate((node) => {
      const el = node as unknown as Game & { bodies: Map<string, unknown> };
      return {
        air: el.rides.filter((b) => b.id === 'glitzi:flug' && b.aloft).length,
        ground: el.bodies.has('wolken:drache'),
        saddle: el.rides.some((b) => b.id === 'ride:wolken'),
      };
    });
    expect(drawn).toEqual({ air: 1, ground: false, saddle: false });
    expect(errors).toEqual([]);
  },
);

// Mit dem Ballon zum Tor (#96, Lava-Welt Aufgaben 5 und 14), über den Entwickler-Schalter
// (`?entwickler=lava&salamander=1&bett=…`): Pünktchen fällig, Glitzi Begleiter. Die Figur wacht am Lichtungsbett bzw.
// am Wolkenbett auf (fester Seed 1), daneben steht der Glutballon mit Pünktchens Punkten auf dem Korb (in 2D und 3D gezeichnet). Mit
// echten Schritten wie mit den Pfeilen (kein Versetzen der Figur) geht sie zum Ballon und steigt mit einem neuen Druck
// ein; Glitzi sitzt auf dem Korbrand, der Ballon fliegt zum Vorfeld des Lavators. Dort wartet Pünktchen, klopft
// dreimal, die Plattenreihe legt sich, er hüpft voraus und wartet, die Figur folgt ihm Schritt für Schritt bis auf die
// Torplatte; still stehen: Die Glutkaskade erkaltet, das Tor geht auf, die Postkarte der Torfront kommt (in 3D mit
// Bewegung dreht statt dessen die Kamera zur Front). Gespeichert wird nichts. Seit #125 Aufgabe 6 (Morgen-Ereignis „So
// lassen, nur den Ablauf prüfen“): Glitzi bleibt vom Einsteigen bis nach dem Öffnen bei der Figur und fliegt nie
// woandershin, im Flug sitzt er auf dem Korbrand (bei der Aufnahme zum Review flog er in die Wolkenwelt; das lag an der
// Abkürzung der Aufnahme). Pünktchen fliegt nicht mit: Er wartet am Vorfeld (so geplant, Aufgabe 14), der Test prüft es
for (const bett of ['lichtung', 'wolken'] as const)
  test(
    `Spiel: Mit dem Ballon vom Bett ${bett} zum Lavator, Pünktchen führt, das Tor geht auf, ohne Fehler`,
    { tag: '@3d' },
    async ({ page }) => {
      test.slow(); // echte Schritte vom Bett und ein Flug quer durch die Welt
      const errors = watchErrors(page);
      // fester Seed 1 (die Regeln prüfen viele Seeds, mitwachsen-puenktchen.test.ts): Der Weg der Figur ist planbar
      await page.addInitScript(() => {
        const real = crypto.getRandomValues.bind(crypto);
        const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
          a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
        Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
      });
      type Body = { id: string; key: string; x: number; y: number };
      type Animal = { id: string; x: number; y: number; aboard?: boolean };
      type Game = {
        world: {
          cell(x: number, y: number): { solid: boolean; ground: string; h: number; plate?: string; deco?: string };
          realm(x: number, y: number): string;
          gates: Map<string, { mid: [number, number]; out: [number, number] }>;
        };
        state: {
          player: { x: number; y: number; dir: string };
          animals: Animal[];
          packs: Record<string, unknown>;
          openGates: string[];
          ride?: { id: string };
        };
        rides: readonly Body[];
        apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      };
      const game = await openGame(page, { clock: true, dev: `lava&salamander=1&bett=${bett}` });
      const webgl = await expectView(page);
      expect(await game.evaluate((node) => (node as unknown as { world: { seed: number } }).world.seed)).toBe(1);
      // in 3D: erst, wenn der 3D-Teil der Lava-Welt eingebaut ist
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node) => {
            const el = node as unknown as {
              r3d: unknown;
              gl3d?: { views: { decos: { decos: Record<string, unknown> } } };
            };
            return !el.r3d || !!el.gl3d?.views.decos.decos.dampfbank;
          });
        })
        .toBe(true);
      const look = () =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const l = el.state.packs.lava as
            { punkt?: { stage?: string }; platten?: number; ballon?: string } | undefined;
          const d = el.state.animals.find((a) => a.id === 'lava:salamander');
          const b = el.rides.find((x) => x.id === 'ride:ballon');
          const { x, y } = el.state.player;
          return {
            stage: l?.punkt?.stage,
            platten: l?.platten ?? 0,
            ballon: l?.ballon ?? 'bett',
            punkt: d ? el.world.realm(d.x, d.y) : '',
            realm: el.world.realm(x, y),
            ride: el.state.ride?.id,
            perch: el.state.animals.some((a) => a.id === 'wolken:drache' && a.aboard), // Glitzi auf dem Korbrand
            drawn: b ? b.key.endsWith('1') : false, // Pünktchens Punkte auf dem Korb
            at: b ? el.world.realm(Math.round(b.x), Math.round(b.y)) : '',
            open: el.state.openGates.includes('lava'),
            plates: el.rides.filter((r) => r.id.startsWith('lava:platte')).length,
            three: !!(node as unknown as { r3d: unknown }).r3d,
          };
        });
      /** Wo Glitzi ist: Gegend und Abstand zur Figur (Felder) */
      const glitzi = () =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const g = el.state.animals.find((a) => a.id === 'wolken:drache');
          const { x, y } = el.state.player;
          return g
            ? { realm: el.world.realm(Math.round(g.x), Math.round(g.y)), far: Math.hypot(g.x - x, g.y - y) }
            : { realm: '', far: Infinity };
        });
      /** Glitzi nach der Landung: immer auf der Lichtung und nah bei der Figur; jede Abweichung kommt in `strays` */
      const strays: string[] = [];
      const watchGlitzi = async (when: string) => {
        const g = await glitzi();
        if (g.realm !== 'lichtung' || g.far > 8) strays.push(`${when}: ${g.realm} ${g.far.toFixed(1)}`);
      };
      /** Glitzi im Flug: auf dem Korbrand und dicht bei der Figur (die Gegend wechselt unter dem Ballon) */
      const watchAboard = async (when: string) => {
        const [g, l] = [await glitzi(), await look()];
        if (!l.perch || g.far > 2) strays.push(`${when}: Korbrand ${l.perch} ${g.realm} ${g.far.toFixed(1)}`);
      };
      /** Das Ziel: der Sitz des Ballons oder die Torplatte des Lavators */
      const goalOf = (goal: 'ballon' | 'torplatte') =>
        game.evaluate((node, target) => {
          const el = node as unknown as Game;
          const g = el.world.gates.get('lava')!;
          const seat = el.rides.find((b) => b.id === 'ride:ballon')!;
          const end: [number, number] =
            target === 'ballon'
              ? [Math.round(seat.x), Math.round(seat.y)]
              : [g.mid[0] - g.out[0] * 2, g.mid[1] - g.out[1] * 2];
          return end;
        }, goal);
      /**
       * Ein echter Schritt zum Feld `end` (`into`: der letzte Schritt hinein ist ein neuer Druck, so steigt man in den
       * Ballon; `beside`: der letzte Schritt bleibt aus, die Figur bleibt daneben stehen): kürzester Weg über begehbare
       * Felder (kein Himmel oder Wasser, Stufen höchstens eins; ging ein Schritt nicht, meidet er das Feld danach), nie
       * durch Pünktchen oder Fahrzeuge (Glitzi mit Sattel am Kissen). Liefert, ob die Figur schon dort (bei `beside`: daneben) ist
       */
      const stepTo = (end: [number, number], how: 'into' | 'onto' | 'beside') =>
        game.evaluate(
          (node, [ex, ey, mode]) => {
            const el = node as unknown as Game;
            const k = (x: number, y: number) => `${x},${y}`;
            const steps: Record<string, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
            const p = el.state.player;
            if (p.x === ex && p.y === ey) return true;
            // Tiere gehen beiseite (ein Schritt in eins wird im nächsten Zug wiederholt); nie durch Pünktchen oder ein
            // Fahrzeug (Glitzi mit Sattel am Kissen)
            const busy = new Set([
              ...el.state.animals.filter((a) => a.id === 'lava:salamander').map((a) => k(a.x, a.y)),
              ...el.rides.filter((b) => b.id.startsWith('ride:')).map((b) => k(Math.round(b.x), Math.round(b.y))),
            ]);
            // Felder, auf die ein Schritt nicht ging (ein Ding, das man nicht betritt), merkt sich der Test
            const stuck = ((window as unknown as { __stuck?: Set<string> }).__stuck ??= new Set<string>());
            const goes = (x: number, y: number, h: number) => {
              const c = el.world.cell(x, y);
              const last = x === ex && y === ey;
              const ground = !c.solid && c.ground !== 'sky' && c.ground !== 'water' && Math.abs(c.h - h) <= 1;
              return ground && (last || (!busy.has(k(x, y)) && !stuck.has(k(x, y))));
            };
            /** Breitensuche ab der Figur: je Feld das Feld davor */
            const search = () => {
              const from = new Map<string, string | null>([[k(p.x, p.y), null]]);
              const queue: [number, number][] = [[p.x, p.y]];
              for (let i = 0; i < queue.length && !from.has(k(ex, ey)) && i < 40000; i++) {
                const [x, y] = queue[i]!;
                const h = el.world.cell(x, y).h;
                for (const [qx, qy] of Object.values(steps).map(([dx, dy]) => [x + dx, y + dy] as const)) {
                  if (from.has(k(qx, qy)) || !goes(qx, qy, h)) continue;
                  from.set(k(qx, qy), k(x, y));
                  queue.push([qx, qy]);
                }
              }
              return from;
            };
            const from = search();
            let at = k(ex, ey);
            if (!from.has(at)) return false;
            while (from.get(at) !== k(p.x, p.y)) at = from.get(at)!;
            const [nx, ny] = at.split(',').map(Number) as [number, number];
            const dir = Object.entries(steps).find(([, [dx, dy]]) => dx === nx - p.x && dy === ny - p.y)![0];
            const last = nx === ex && ny === ey;
            if (last && mode === 'beside') return true;
            el.apply({ type: 'move', dir, ...(last && mode === 'into' && { fresh: true as const }) });
            const q = el.state.player;
            if (!last && !el.state.ride && q.x === p.x && q.y === p.y) stuck.add(at);
            return false;
          },
          [...end, how] as const,
        );
      /** Wo Pünktchen sitzt und ob neben der Torplatte (die letzte Platte der Reihe liegt an ihr) */
      const punkt = () =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          const d = el.state.animals.find((a) => a.id === 'lava:salamander')!;
          const steps = [
            [0, -1],
            [0, 1],
            [1, 0],
            [-1, 0],
          ] as const;
          const done = steps.some(([dx, dy]) => el.world.cell(d.x + dx, d.y + dy).plate === 'lava');
          return { at: [d.x, d.y] as [number, number], done };
        });
      await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
      await ticks(page, 3);
      await render(page, 3);
      expect(await look()).toMatchObject({
        stage: 'faellig',
        ballon: 'bett',
        at: bett,
        drawn: true,
        punkt: 'lichtung',
      });
      // Schritt für Schritt zum Ballon und hinein
      const seat = await goalOf('ballon');
      for (let i = 0; i < 80 && !(await look()).ride; i++) {
        await stepTo(seat, 'into');
        await ticks(page, 3);
      }
      expect((await look()).ride).toBe('ballon');
      // abheben: Glitzi steigt mit ein und sitzt ab dem ersten Takt auf dem Korbrand
      for (let i = 0; i < 4; i++) {
        await ticks(page, 10);
        await watchAboard(`abheben ${i}`);
      }
      await render(page, 3);
      expect(await look()).toMatchObject({ ride: 'ballon', perch: true, three: webgl });
      // der Flug: Glitzi bleibt auf dem Korbrand, bis der Ballon landet
      for (let i = 0; i < 40 && (await look()).ride; i++) {
        await watchAboard(`Flug ${i}`);
        await ticks(page, 25);
      }
      await render(page, 3);
      expect(await look()).toMatchObject({ ride: undefined, realm: 'lichtung', ballon: 'tor', punkt: 'lichtung' });
      await watchGlitzi('gelandet');
      // Pünktchen flog nicht mit: Er wartet am Vorfeld nah beim Ballon, steigt nicht auf Glitzi
      expect(
        await game.evaluate((node) => {
          const el = node as unknown as Game;
          const d = el.state.animals.find((a) => a.id === 'lava:salamander')!;
          const { x, y } = el.state.player;
          return { aboard: !!d.aboard, near: Math.hypot(d.x - x, d.y - y) <= 8 };
        }),
      ).toEqual({ aboard: false, near: true });
      // Pünktchen begrüßt, klopft dreimal, die Reihe legt sich
      await ticks(page, 60);
      await render(page, 3);
      expect(await look()).toMatchObject({ stage: 'bereit', platten: 7, plates: 7, three: webgl });
      await watchGlitzi('Platten gelegt');
      // ihm nach, Schritt für Schritt: Er hüpft voraus und wartet, bis die Figur nah ist, bis neben die Torplatte
      const hops = new Set<string>();
      for (let i = 0; i < 150; i++) {
        const p = await punkt();
        hops.add(p.at.join());
        if (p.done) break;
        await stepTo(p.at, 'beside');
        await ticks(page, 3);
        await watchGlitzi(`Pünktchen nach ${i}`);
      }
      expect((await punkt()).done, JSON.stringify({ hops: [...hops], player: await look() })).toBe(true);
      // dann auf die Torplatte
      const plate = await goalOf('torplatte');
      for (let i = 0; i < 40 && !(await stepTo(plate, 'onto')); i++) await ticks(page, 3);
      expect(hops.size).toBeGreaterThan(3); // er hüpfte voraus, Platte für Platte (besetzte überspringt er)
      // still stehen: Die Glutkaskade erkaltet, das Tor geht auf
      await ticks(page, 30);
      await render(page, 3);
      await ticks(page, 70);
      await render(page, 3);
      expect(await look()).toMatchObject({ open: true, stage: 'offen', plates: 7, three: webgl });
      // die Postkarte der Torfront kommt (`postcard` in mitwachsen-plate.ts; in 3D mit Bewegung dreht statt dessen die
      // Kamera zur Front, mitwachsen-card.ts); das Lavator liegt nicht im Norden, sonst gäbe es keine
      const front = () =>
        game.evaluate((node) => {
          const el = node as unknown as Game & { gl3d?: { turn?: { front?: string } } };
          return {
            north: el.world.gates.get('lava')!.out[1] === -1,
            shown: !!document.querySelector('canvas.mw-card.on') || (!!el.gl3d && el.gl3d.turn?.front === 'lava'),
          };
        });
      await expect
        .poll(async () => {
          await render(page);
          return front();
        })
        .toEqual({ north: false, shown: true });
      // nach dem Öffnen noch eine Weile still stehen: Glitzi bleibt da und fliegt nicht in die Wolkenwelt
      for (let i = 0; i < 4; i++) {
        await ticks(page, 50);
        await watchGlitzi(`offen nach ${(i + 1) * 5} s`);
      }
      expect(strays).toEqual([]);
      await page.evaluate(() => dispatchEvent(new Event('pagehide')));
      expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
        [],
      );
      expect(errors).toEqual([]);
    },
  );

// Die Lava-Welt für das Kind (#96, Aufgabe 12 „Freischalten“), ohne Entwickler-Schalter, mit echtem Spielstand (fester
// Seed 1, 2D, Test-Uhr): ein Spielstand nach der Wolkenwelt (Eis-, Höhlen- und Wolkentor offen, jede Art von Lichtung,
// Eis-Welt, Grotte und Wolkenwelt getroffen, Glitzi Begleiter), wie ihn das Spiel vor dem Freischalten schrieb. Das
// Spiel holt das Paket der Lava-Welt schon vor ihrem Tor (Pünktchen kann kommen), das Lavator ist zu. Schläft die Figur
// im Bett der Lichtung ein, wird Pünktchen fällig (gespeichert samt Bett); nach dem Neuladen und Aufwachen steht der
// Glutballon neben dem Bett (Aufgabe 14), Pünktchen wartet am Vorfeld. Der Weg danach (Flug, Platten, Kaskade) ist im
// Test darüber geprüft
test('Spiel: Lava-Welt für das Kind – nach der Wolkenwelt kommt Pünktchen beim Einschlafen, gespeichert, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: { seed: number; homes: Record<string, { bed: [number, number] }>; realm(x: number, y: number): string };
    state: {
      player: { x: number; y: number; dir: string };
      sleeping: boolean;
      wokeAt: number;
      openGates: string[];
      met: string[];
      animals: { id: string; x: number; y: number }[];
      packs: Record<string, unknown>;
    };
    packs: { loaded: { id: string }[] };
    rides: { id: string }[];
    apply(cmd: { type: 'move'; dir: string }): void;
    save(): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true });
  const met = REGIONS.filter((r) => ['lichtung', 'eis', 'hoehle', 'wolken'].includes(r.id)).flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  await game.evaluate((node, ids) => {
    const el = node as unknown as Game;
    const packs = { ...el.state.packs, fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } };
    el.state = { ...el.state, openGates: ['eis', 'hoehle', 'wolken'], met: ids, packs };
    el.save();
  }, met);
  await reloadGame(page);
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  const look = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const lava = el.state.packs.lava as { punkt?: { stage?: string }; bett?: string } | undefined;
      const d = el.state.animals.find((a) => a.id === 'lava:salamander');
      return {
        loaded: el.packs.loaded.some((p) => p.id === 'lava'),
        open: el.state.openGates.includes('lava'),
        stage: lava?.punkt?.stage,
        bett: lava?.bett,
        punkt: d ? el.world.realm(d.x, d.y) : '',
        ballon: el.rides.some((b) => b.id === 'ride:ballon'),
        sleeping: el.state.sleeping,
      };
    });
  // das Paket ist schon da, Pünktchen noch nicht
  expect(await look()).toMatchObject({ loaded: true, open: false, stage: undefined, punkt: '' });
  // ins Bett der Lichtung: Pünktchen wird fällig
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lichtung!.bed;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await ticks(page, 40);
  expect(await look()).toMatchObject({ sleeping: true, stage: 'faellig', bett: 'lichtung', open: false });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await reloadGame(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  await render(page, 3);
  expect(await look()).toMatchObject({ loaded: true, stage: 'faellig', punkt: 'lichtung', ballon: true, open: false });
  expect(errors).toEqual([]);
});

// Die Wald-Welt für das Kind (#147, Aufgabe 12 „Freischalten“), ohne Entwickler-Schalter, mit echtem Spielstand (fester
// Seed 1, 2D, Test-Uhr): ein Spielstand nach der Lava-Welt (Eis-, Höhlen-, Wolken- und Lavator offen, jede Art von
// Lichtung, Eis-Welt, Grotte, Wolken- und Lava-Welt getroffen, Glitzi Begleiter, Pünktchen zu Hause), wie ihn das Spiel
// vor dem Freischalten schrieb. Das Spiel holt das Paket der Wald-Welt schon vor ihrem Tor (der alte Specht kann
// kommen), das Tor im Spechtbaum ist zu. Schläft die Figur im Bett der Lichtung ein, wird der Specht fällig (gespeichert
// samt Bett); nach dem Neuladen und Aufwachen wartet der Traktor mit ihm auf dem Dach neben dem Bett. Die Fahrt danach
// (Baumscheibe, Ritual, Waldbett) prüft der Test mit `?entwickler=wald&specht=1`, ohne Schalter samt Speichern und
// Neuladen bis zum offenen Tor „Freigeschaltet: das Tor im Spechtbaum …“ in mitwachsen-specht.test.ts
test('Spiel: Wald-Welt für das Kind – nach der Lava-Welt kommt der alte Specht beim Einschlafen, gespeichert, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: { seed: number; homes: Record<string, { bed: [number, number] }>; realm(x: number, y: number): string };
    state: {
      player: { x: number; y: number; dir: string };
      sleeping: boolean;
      wokeAt: number;
      openGates: string[];
      met: string[];
      packs: Record<string, unknown>;
    };
    packs: { loaded: { id: string }[] };
    rides: { id: string; key: string; x: number; y: number }[];
    apply(cmd: { type: 'move'; dir: string }): void;
    save(): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true });
  const met = REGIONS.filter((r) => r.id !== 'wald').flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  await game.evaluate((node, ids) => {
    const el = node as unknown as Game;
    const packs = {
      ...el.state.packs,
      fahrt: { wolken: { stage: 'offen' } },
      wolken: { bett: 'lichtung' },
      lava: { punkt: { stage: 'offen' } },
    };
    el.state = { ...el.state, openGates: ['eis', 'hoehle', 'wolken', 'lava'], met: ids, packs };
    el.save();
  }, met);
  await reloadGame(page);
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  const look = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const wald = el.state.packs.wald as { specht?: { stage?: string }; bett?: string } | undefined;
      const tractor = el.rides.find((r) => r.id === 'ride:traktor:zug');
      return {
        loaded: el.packs.loaded.some((p) => p.id === 'wald'),
        open: el.state.openGates.includes('wald'),
        stage: wald?.specht?.stage,
        bett: wald?.bett,
        traktor: tractor ? el.world.realm(tractor.x, tractor.y) : '',
        sleeping: el.state.sleeping,
      };
    });
  // das Paket ist schon da, der Specht noch nicht, kein Traktor an diesem Bett
  expect(await look()).toMatchObject({ loaded: true, open: false, stage: undefined });
  // ins Bett der Lichtung: der Specht wird fällig
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lichtung!.bed;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await ticks(page, 40);
  expect(await look()).toMatchObject({ sleeping: true, stage: 'faellig', bett: 'lichtung', open: false });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await reloadGame(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  await render(page, 3);
  expect(await look()).toMatchObject({ loaded: true, stage: 'faellig', traktor: 'lichtung', open: false });
  expect(errors).toEqual([]);
});

// Die Wüstenwelt für das Kind (#217, Aufgabe 14 „Messung und Freischalten“), ohne Entwickler-Schalter, mit echtem
// Spielstand (fester Seed 1, 2D, Test-Uhr): ein Spielstand nach der Wald-Welt (Eis-, Höhlen-, Wolken-, Lava- und Wald-Tor
// offen, jede Art vor der Wüste getroffen, Glitzi Begleiter, Pünktchen und der Specht zu Hause), wie ihn das Spiel vor
// dem Freischalten schrieb (Jonas' Stand). Das Spiel holt das Paket der Wüste schon vor ihrem Tor (die Erdmännchen
// können kommen), das Sandtor ist zu. Schläft die Figur im Bett der Lichtung ein, werden die Erdmännchen fällig
// (gespeichert samt Bett); nach dem Neuladen und Aufwachen wartet der Sandsegler neben dem Bett. Die Fahrt danach
// (Ritual, Oase) prüft der Test „Öffnung der Wüste vom Bett …“ mit `?entwickler=sand&erdmaennchen=1`, ohne Schalter samt
// Speichern und Neuladen bis zum offenen Tor „Freigeschaltet: das Sandtor …“ in mitwachsen-erdmaennchen.test.ts
test('Spiel: Wüste für das Kind – nach der Wald-Welt kommen die Erdmännchen beim Einschlafen, gespeichert, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: { seed: number; homes: Record<string, { bed: [number, number] }>; realm(x: number, y: number): string };
    state: {
      player: { x: number; y: number; dir: string };
      sleeping: boolean;
      wokeAt: number;
      openGates: string[];
      met: string[];
      packs: Record<string, unknown>;
    };
    packs: { loaded: { id: string }[] };
    rides: { id: string; key: string; x: number; y: number }[];
    apply(cmd: { type: 'move'; dir: string }): void;
    save(): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true });
  const met = REGIONS.filter((r) => r.id !== 'sand').flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  await game.evaluate((node, ids) => {
    const el = node as unknown as Game;
    const packs = {
      ...el.state.packs,
      fahrt: { wolken: { stage: 'offen' } },
      wolken: { bett: 'lichtung' },
      lava: { punkt: { stage: 'offen' } },
      wald: { specht: { stage: 'offen' } },
    };
    el.state = { ...el.state, openGates: ['eis', 'hoehle', 'wolken', 'lava', 'wald'], met: ids, packs };
    el.save();
  }, met);
  await reloadGame(page);
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  const look = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const sand = el.state.packs.sand as { erdmaennchen?: { stage?: string }; bett?: string } | undefined;
      const sailer = el.rides.find((r) => r.id === 'ride:segler');
      return {
        loaded: el.packs.loaded.some((p) => p.id === 'sand'),
        open: el.state.openGates.includes('sand'),
        stage: sand?.erdmaennchen?.stage,
        bett: sand?.bett,
        segler: sailer ? el.world.realm(sailer.x, sailer.y) : '',
        sleeping: el.state.sleeping,
      };
    });
  // das Paket ist schon da, die Erdmännchen noch nicht, kein Segler an diesem Bett
  await expect.poll(look).toMatchObject({ loaded: true, open: false, stage: undefined });
  // ins Bett der Lichtung: die Erdmännchen werden fällig
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lichtung!.bed;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await ticks(page, 40);
  expect(await look()).toMatchObject({ sleeping: true, stage: 'faellig', bett: 'lichtung', open: false });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await reloadGame(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  await render(page, 3);
  await expect.poll(look).toMatchObject({ loaded: true, stage: 'faellig', segler: 'lichtung', open: false });
  expect(errors).toEqual([]);
});

// Die Wasserwelt für das Kind (#235 W12 „Messen und Schalter an“), ohne Entwickler-Schalter, mit echtem Spielstand
// (fester Seed 1, 2D, Test-Uhr): ein Spielstand nach der Wüste (Eis-, Höhlen-, Wolken-, Lava-, Wald- und Sandtor offen,
// jede Art vor der Wasserwelt getroffen, Glitzi Begleiter, Pünktchen, der Specht und die Erdmännchen zu Hause), wie ihn
// das Spiel vor dem Freischalten schrieb. Das Spiel holt das Paket der Wasserwelt schon vor ihrem Tor (die Otter können
// kommen), das Muscheltor ist zu. Schläft die Figur im Bett der Lichtung ein, werden die Otter fällig (gespeichert samt
// Bett); nach dem Neuladen und Aufwachen wartet das Muschelboot neben dem Bett. Die Fahrt danach (Wellensteine, Strand)
// prüft ohne Schalter samt Speichern und Neuladen bis zum offenen Tor „Freigeschaltet: das Muscheltor …“ in
// mitwachsen-otter.test.ts. Muster: der Test „Spiel: Wüste für das Kind …“ oben
test('Spiel: Wasserwelt für das Kind – nach der Wüste kommen die Otter beim Einschlafen, gespeichert, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: { seed: number; homes: Record<string, { bed: [number, number] }>; realm(x: number, y: number): string };
    state: {
      player: { x: number; y: number; dir: string };
      sleeping: boolean;
      wokeAt: number;
      openGates: string[];
      met: string[];
      packs: Record<string, unknown>;
    };
    packs: { loaded: { id: string }[] };
    rides: { id: string; key: string; x: number; y: number }[];
    apply(cmd: { type: 'move'; dir: string }): void;
    save(): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true });
  const met = REGIONS.filter((r) => r.id !== 'wasser').flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  await game.evaluate((node, ids) => {
    const el = node as unknown as Game;
    const packs = {
      ...el.state.packs,
      fahrt: { wolken: { stage: 'offen' } },
      wolken: { bett: 'lichtung' },
      lava: { punkt: { stage: 'offen' } },
      wald: { specht: { stage: 'offen' } },
      sand: { erdmaennchen: { stage: 'offen' } },
    };
    el.state = { ...el.state, openGates: ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'], met: ids, packs };
    el.save();
  }, met);
  await reloadGame(page);
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  const look = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const wasser = el.state.packs.wasser as { otter?: { stage?: string }; bett?: string } | undefined;
      const boat = el.rides.find((r) => r.id === 'ride:muschelboot');
      return {
        loaded: el.packs.loaded.some((p) => p.id === 'wasser'),
        open: el.state.openGates.includes('wasser'),
        stage: wasser?.otter?.stage,
        bett: wasser?.bett,
        boot: boat ? el.world.realm(boat.x, boat.y) : '',
        sleeping: el.state.sleeping,
      };
    });
  // das Paket ist schon da, die Otter noch nicht, kein Muschelboot an diesem Bett
  await expect.poll(look).toMatchObject({ loaded: true, open: false, stage: undefined, boot: '' });
  // ins Bett der Lichtung: die Otter werden fällig
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lichtung!.bed;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await ticks(page, 40);
  expect(await look()).toMatchObject({ sleeping: true, stage: 'faellig', bett: 'lichtung', open: false });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await reloadGame(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  await render(page, 3);
  await expect.poll(look).toMatchObject({ loaded: true, stage: 'faellig', boot: 'lichtung', open: false });
  expect(errors).toEqual([]);
});

// Der Pilzwald für das Kind (#298 PZ15 „Messen und Schalter an“), ohne Entwickler-Schalter, mit echtem Spielstand
// (fester Seed 1, 2D, Test-Uhr): ein Spielstand nach der Wasserwelt (Eis-, Höhlen-, Wolken-, Lava-, Wald-, Sand- und
// Muscheltor offen, jede Art vor dem Pilzwald getroffen, Glitzi Begleiter, Pünktchen, der Specht, die Erdmännchen und
// die Otter zu Hause), wie ihn das Spiel vor dem Freischalten schrieb. Das Spiel holt das Paket des Pilzwalds schon vor
// seinem Tor (Schnirkel kann kommen), das Pilztor ist zu. Schläft die Figur im Bett der Lichtung ein, wird Schnirkel
// fällig (gespeichert samt Bett); nach dem Neuladen und Aufwachen wartet das Blattwägelchen neben dem Bett. Die Fahrt
// danach (Pilzhut, Ranken) prüft ohne Schalter samt Speichern und Neuladen bis zum offenen Tor „Freigeschaltet: das
// Pilztor …“ in mitwachsen-schnirkel-bote.test.ts. Muster: der Test „Spiel: Wasserwelt für das Kind …“ oben
test('Spiel: Pilzwald für das Kind – nach der Wasserwelt kommt Schnirkel beim Einschlafen, gespeichert, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    world: { seed: number; homes: Record<string, { bed: [number, number] }>; realm(x: number, y: number): string };
    state: {
      player: { x: number; y: number; dir: string };
      sleeping: boolean;
      wokeAt: number;
      openGates: string[];
      met: string[];
      packs: Record<string, unknown>;
    };
    packs: { loaded: { id: string }[] };
    rides: { id: string; key: string; x: number; y: number }[];
    apply(cmd: { type: 'move'; dir: string }): void;
    save(): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true });
  const met = REGIONS.filter((r) => r.id !== 'pilze').flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  await game.evaluate((node, ids) => {
    const el = node as unknown as Game;
    const packs = {
      ...el.state.packs,
      fahrt: { wolken: { stage: 'offen' } },
      wolken: { bett: 'lichtung' },
      lava: { punkt: { stage: 'offen' } },
      wald: { specht: { stage: 'offen' } },
      sand: { erdmaennchen: { stage: 'offen' } },
      wasser: { otter: { stage: 'offen' } },
    };
    const openGates = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'];
    el.state = { ...el.state, openGates, met: ids, packs };
    el.save();
  }, met);
  await reloadGame(page);
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  const look = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const pilze = el.state.packs.pilze as { bote?: { stage?: string }; bett?: string } | undefined;
      const cart = el.rides.find((r) => r.id === 'ride:schnirkel');
      return {
        loaded: el.packs.loaded.some((p) => p.id === 'pilze'),
        open: el.state.openGates.includes('pilze'),
        stage: pilze?.bote?.stage,
        bett: pilze?.bett,
        wagen: cart ? el.world.realm(cart.x, cart.y) : '',
        sleeping: el.state.sleeping,
      };
    });
  // das Paket ist schon da, Schnirkel noch nicht, kein Blattwägelchen an diesem Bett
  await expect.poll(look).toMatchObject({ loaded: true, open: false, stage: undefined, wagen: '' });
  // ins Bett der Lichtung: Schnirkel wird fällig
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.lichtung!.bed;
    el.state = { ...el.state, sleeping: false, wokeAt: -1e6, player: { x: bx, y: by + 1, dir: 'n' } };
    el.apply({ type: 'move', dir: 'n' });
  });
  await ticks(page, 40);
  expect(await look()).toMatchObject({ sleeping: true, stage: 'faellig', bett: 'lichtung', open: false });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await reloadGame(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  await render(page, 3);
  await expect.poll(look).toMatchObject({ loaded: true, stage: 'faellig', wagen: 'lichtung', open: false });
  expect(errors).toEqual([]);
});

// Glitzi fliegt von Bett zu Bett (#47), über den Entwickler-Schalter (`?entwickler=wolken&tor=1`): Die Figur wacht am
// Lichtungsbett auf, er mit ihr, und liegt sofort mit Sattel auf seinem Kissen (#73); aufgesessen fliegt er bis neben das
// Wolkenbett (in 2D und 3D gezeichnet), die Figur steigt ab, er hat das Bett übernommen und liegt sofort wieder mit
// Sattel auf seinem Kissen dort (#73). Ein gehaltener Pfeil zu ihm steigt nie ein, ein neuer Druck sofort. Gespeichert
// wird nichts
test(
  'Spiel: Glitzi fliegt von Bett zu Bett und liegt dort sofort wieder mit Sattel, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Body = { id: string; x: number; y: number; aloft?: boolean };
    type Animal = { id: string; x: number; y: number; nap?: boolean };
    type Game = {
      world: {
        cell(x: number, y: number): { solid: boolean; ground: string };
        realm(x: number, y: number): string;
        homes: Record<string, { bed: [number, number] }>;
      };
      state: {
        player: { x: number; y: number; dir: string };
        animals: Animal[];
        packs: Record<string, unknown>;
        ride?: { id: string };
      };
      rides: readonly Body[];
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
    };
    const game = await openGame(page, { clock: true, dev: 'wolken&tor=1' });
    const webgl = await expectView(page);
    // neben den Sattel stellen und zu ihm drücken: neu (`fresh`) oder gehalten
    const into = (fresh: boolean) =>
      game.evaluate((node, pressed) => {
        const el = node as unknown as Game;
        const d = el.rides.find((b) => b.id === 'ride:wolken');
        if (!d) return false;
        const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
        for (const [dir, [dx, dy]] of Object.entries(steps)) {
          const [x, y] = [Math.round(d.x) - dx, Math.round(d.y) - dy];
          const c = el.world.cell(x, y);
          if (c.solid || c.ground === 'water' || el.state.animals.some((a) => a.x === x && a.y === y)) continue;
          el.state = { ...el.state, player: { x, y, dir } };
          el.lift();
          el.apply(pressed ? { type: 'move', dir, fresh: true } : { type: 'move', dir });
          return true;
        }
        return false;
      }, fresh);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 3); // er wacht mit ihr auf und liegt sofort mit Sattel auf seinem Kissen (#73)
    await render(page, 3);
    expect(await into(true)).toBe(true);
    await ticks(page, 120);
    await render(page, 3);
    expect(await game.evaluate((el) => (el as unknown as Game).state.ride?.id)).toBe('wolken');
    expect(await game.evaluate((el) => !!(el as unknown as { r3d: unknown }).r3d)).toBe(webgl);
    // fliegen, bis die Figur abgestiegen ist (der längste Flug dauert knapp 27 s)
    for (let i = 0; i < 8 && (await game.evaluate((el) => !!(el as unknown as Game).state.ride)); i++)
      await ticks(page, 50);
    await ticks(page, 2);
    await render(page, 3);
    const landed = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const d = el.state.animals.find((a) => a.id === 'wolken:drache');
      const bed = el.world.homes.wolken!.bed;
      const p = el.state.player;
      const wolken = el.state.packs.wolken as { bett?: string } | undefined;
      return {
        ride: el.state.ride?.id,
        realm: el.world.realm(p.x, p.y),
        bett: wolken?.bett,
        walker: !!d,
        saddle: el.rides.some(
          (b) =>
            b.id === 'ride:wolken' &&
            el.world.realm(Math.round(b.x), Math.round(b.y)) === 'wolken' &&
            Math.max(Math.abs(b.x - bed[0]), Math.abs(b.y - bed[1])) <= 4,
        ),
      };
    });
    // sofort wieder mit Sattel auf seinem Kissen am Wolkenbett (#73): kein Wesen, nie zwei Glitzis
    expect(landed).toEqual({ ride: undefined, realm: 'wolken', bett: 'wolken', walker: false, saddle: true });
    // ein gehaltener Pfeil zu ihm steigt nie ein (2,5 s); ein neuer Druck steigt sofort ein: gleich weiterfliegen
    expect(await into(false)).toBe(true);
    await ticks(page, 25);
    expect(await game.evaluate((el) => (el as unknown as Game).state.ride?.id)).toBeUndefined();
    expect(await into(true)).toBe(true);
    await ticks(page, 3);
    expect(await game.evaluate((el) => (el as unknown as Game).state.ride?.id)).toBe('wolken');
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Glitzi fliegt aus der Grotte bis zum Wolkenbett (#52, Umbau U8), über den Entwickler-Schalter
// (`?entwickler=wolken&tor=1&bett=hoehle`): Die Figur wacht am Höhlenbett auf, er mit ihr, und liegt sofort mit Sattel
// auf seinem Kissen (#73); aufgesessen steigt er senkrecht auf und fliegt (in 2D und 3D gezeichnet) bis auf sein Kissen
// neben dem Wolkenbett; die Figur steigt dort ab, er hat das Bett übernommen und liegt sofort wieder mit Sattel auf dem
// Kissen (#73). Der Flug dauert so lange, wie sein Weg es verlangt (keine feste Dauer, #199). Gespeichert wird nichts
/** So viele der Bilder in der Luft liegen beim Flug aus der Grotte mindestens schräg zwischen den Feldern (gemessen 0,2) */
const OFF_GRID = 0.1;
test('Spiel: Glitzi fliegt aus der Grotte bis zum Wolkenbett, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Body = { id: string; x: number; y: number; yaw?: number };
  type Animal = { id: string; x: number; y: number };
  type Game = {
    world: {
      cell(x: number, y: number): { solid: boolean; ground: string };
      realm(x: number, y: number): string;
      homes: Record<string, { bed: [number, number] }>;
    };
    state: {
      player: { x: number; y: number; dir: string };
      animals: Animal[];
      packs: Record<string, unknown>;
      ride?: { id: string };
    };
    rides: readonly Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
  };
  const game = await openGame(page, { clock: true, dev: 'wolken&tor=1&bett=hoehle' });
  const webgl = await expectView(page);
  // neben den Sattel stellen und zu ihm drücken
  const into = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      const d = el.rides.find((b) => b.id === 'ride:wolken');
      if (!d) return false;
      const steps = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      for (const [dir, [dx, dy]] of Object.entries(steps)) {
        const [x, y] = [Math.round(d.x) - dx, Math.round(d.y) - dy];
        const c = el.world.cell(x, y);
        if (c.solid || c.ground === 'water' || el.state.animals.some((a) => a.x === x && a.y === y)) continue;
        el.state = { ...el.state, player: { x, y, dir } };
        el.lift();
        el.apply({ type: 'move', dir, fresh: true });
        return true;
      }
      return false;
    });
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 3);
  expect(
    await game.evaluate((el) =>
      (el as unknown as Game).world.realm(
        (el as unknown as Game).state.player.x,
        (el as unknown as Game).state.player.y,
      ),
    ),
  ).toBe('hoehle');
  await render(page, 3); // er wacht mit ihr auf und liegt sofort mit Sattel auf seinem Kissen (#73)
  expect(await into()).toBe(true);
  // fliegen, bis die Figur abgestiegen ist (nach 12 s noch in der Luft); unterwegs glatt (#65): das Bild liegt auch
  // schräg zwischen den Feldern, in 3D dreht er stufenlos nach dem Kurs (`yaw`), nicht nur in 90°-Schritten. Je 2 s eine
  // Pose ab dem Aufsitzen fürs Modell: Liegt das Höhlenbett nah am Wolkenbett, landet er nach knapp 20 s, und Proben erst
  // ab 12 s je 2,5 s gaben dann nur drei Posen (#72, Seeds 345175160 und 2846729558). Schräg zwischen den Feldern zählt
  // jedes Bild (`rideFrames`): Bis #199 zählten nur die Posen je 2 s, und flog er lange fast längs einer Achse, lag in
  // manchen Welten keine davon schräg. Wie lange er fliegt, folgt aus dem Weg (keine feste Dauer): bis #199 höchstens
  // 32 s, in manchen Welten liegen die Betten aber über 260 Felder auseinander (Seed 2839841109: 36 s). Die Grenze hier
  // fängt nur einen Flug ab, der nicht ankommt: höchstens ein Feld je 0,2 s Luftlinie, dazu 20 s für Start und Landung
  type Pose = { x: number; y: number; yaw?: number; turn?: number };
  const poses: Pose[] = [];
  const frames: RidePose[] = [];
  const riding = () => game.evaluate((el) => (el as unknown as Game).state.ride?.id);
  const apart = await game.evaluate((node) => {
    const { hoehle, wolken } = (node as unknown as Game).world.homes;
    return Math.hypot(hoehle!.bed[0] - wolken!.bed[0], hoehle!.bed[1] - wolken!.bed[1]);
  });
  const longest = Math.ceil(2 * apart + 200); // Takte
  if (webgl) await drawEvery(page, 20); // Posen und Modell, nicht Pixel: Software-WebGL in der Pipeline ist langsam
  let flown = 0;
  do {
    frames.push(...(await rideFrames(page, 'ride:wolken', { max: 20 })));
    flown += 20;
    if (flown === 120) expect(await riding()).toBe('wolken');
    await render(page, 1);
    const pose = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:wolken');
      const mesh = (
        node as unknown as { r3d?: { bodies?: Map<string, { rotation: { y: number } }> } }
      ).r3d?.bodies?.get('ride:wolken');
      return b && { x: b.x, y: b.y, yaw: b.yaw, turn: mesh?.rotation.y };
    });
    if (pose) poses.push(pose);
  } while (flown < longest && (await riding()) === 'wolken');
  if (webgl) await drawEvery(page, 1);
  expect(flown).toBeGreaterThan(120);
  expect(await game.evaluate((el) => !!(el as unknown as { r3d: unknown }).r3d)).toBe(webgl);
  const frac = (v: number) => Math.abs(v - Math.round(v)) > 0.05;
  const off = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  expect(poses.length).toBeGreaterThan(3);
  // schräg zwischen den Feldern, nicht auf der Treppe: ein Anteil der Bilder in der Luft (`go`), nicht ein einzelnes Bild
  // (das läge auch in einer Kurve, beim Start oder bei der Landung). Gemessen über 203 Welten (Seeds 1–40, 160
  // gestreute aus dem ganzen Bereich, die Seeds aus #72 und #199): je Flug mindestens 20 % der Bilder schräg, in fast
  // allen Welten über die Hälfte; ein Flug, der meist längs der Achsen stufte, läge darunter
  const aloft = frames.filter((p) => p.go);
  expect(aloft.length).toBeGreaterThan(100);
  expect(aloft.filter((p) => frac(p.x) && frac(p.y)).length / aloft.length).toBeGreaterThanOrEqual(OFF_GRID);
  expect(poses.every((p) => Number.isFinite(p.yaw))).toBe(true);
  if (webgl) {
    // nur Bilder mit Modell: Über noch Unerkundetem verbirgt der Nebel ihn in 3D (wie in 2D), das hängt am Seed
    const shown = poses.filter((p) => p.turn !== undefined);
    expect(shown.length).toBeGreaterThan(2);
    expect(shown.every((p) => off(p.turn! + p.yaw!) < 1e-6)).toBe(true);
    expect(shown.some((p) => Math.min(...[0, 1, 2, 3].map((k) => off(p.turn! - (k * Math.PI) / 2))) > 0.05)).toBe(true);
  }
  await ticks(page, 2);
  await render(page, 3);
  const landed = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const d = el.state.animals.find((a) => a.id === 'wolken:drache');
    const bed = el.world.homes.wolken!.bed;
    const p = el.state.player;
    const wolken = el.state.packs.wolken as { bett?: string } | undefined;
    return {
      ride: el.state.ride?.id,
      realm: el.world.realm(p.x, p.y),
      bett: wolken?.bett,
      walker: !!d,
      saddle: el.rides.some(
        (b) =>
          b.id === 'ride:wolken' &&
          el.world.realm(Math.round(b.x), Math.round(b.y)) === 'wolken' &&
          Math.max(Math.abs(b.x - bed[0]), Math.abs(b.y - bed[1])) <= 4,
      ),
    };
  });
  // sofort wieder mit Sattel auf seinem Kissen am Wolkenbett (#73): kein Wesen, nie zwei Glitzis
  expect(landed).toEqual({ ride: undefined, realm: 'wolken', bett: 'wolken', walker: false, saddle: true });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Kurzer Steg zur Wolkenwelt (Umbau U4, #48), fester Seed 48 (vorher der längste Steg, 184 Felder: die Welt lag hinter
// der Eis-Welt): Die Wolkenwelt liegt jetzt neben ihrem Gang, der Steg biegt einmal. Über den Entwickler-Schalter
// (`?entwickler=wolken&tor=1`) geht die Figur von der Mündung auf der Ankunftswolke den Steg entlang bis ans Ende des
// Gangs (in 2D und 3D gezeichnet, an der Ecke ringsum Wulst), Schritt für Schritt wie mit den Pfeilen; gespeichert wird
// im Entwickler-Schalter nichts
test('Spiel: der Steg zur Wolkenwelt biegt einmal und ist kurz, ohne Fehler', { tag: '@3d' }, async ({ page }) => {
  const errors = watchErrors(page);
  type Cell = { ground: string; solid: boolean; deco: string | null; h: number; biome?: string };
  type Game = {
    world: {
      seed: number;
      cell(x: number, y: number): Cell;
      realm(x: number, y: number): string;
      homes: { wolken: { bed: [number, number] } };
      gates: Map<string, { mid: [number, number]; out: [number, number]; deep: number }>;
    };
    state: { player: { x: number; y: number; dir: string }; animals: { x: number; y: number }[] };
    apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
    lift(): void;
    r3d: unknown;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(48) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const game = await openGame(page, { clock: true, dev: 'wolken&tor=1' });
  const webgl = await expectView(page);
  expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(48);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  // Weg von der Mündung bis ans Ende des Gangs (Felder ohne Ding, Himmel oder Wasser, Stufen höhstens eins); die Figur
  // steht an der Mündung (Kuschelwolke seit U5 #49 [−9, 14] am Bett, Mündung [0, 1])
  const way = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const g = el.world.gates.get('wolken')!;
    const across = g.out[0] ? [0, 1] : [1, 0];
    const [bx, by] = el.world.homes.wolken.bed;
    const mouth: [number, number] = [bx + across[0]! * 9 - g.out[0] * 13, by + across[1]! * 9 - g.out[1] * 13];
    const end = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep].join();
    const k = (p: readonly number[]) => p.join();
    const from = new Map<string, string | null>([[k(mouth), null]]);
    const queue: [number, number][] = [mouth];
    const steps: Record<string, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
    for (let i = 0; i < queue.length && !from.has(end) && i < 20000; i++) {
      const [x, y] = queue[i]!;
      const here = el.world.cell(x, y);
      for (const [dx, dy] of Object.values(steps)) {
        const q: [number, number] = [x + dx, y + dy];
        const c = el.world.cell(...q);
        if (from.has(k(q)) || c.solid || c.ground === 'sky' || c.ground === 'water' || Math.abs(c.h - here.h) > 1)
          continue;
        from.set(k(q), k([x, y]));
        queue.push(q);
      }
    }
    const path: string[] = [];
    for (let at: string | null | undefined = end; at; at = from.get(at)) path.unshift(at);
    const dirs = path.slice(1).map((p, i) => {
      const [x, y] = p.split(',').map(Number) as [number, number];
      const [px, py] = path[i]!.split(',').map(Number) as [number, number];
      return Object.entries(steps).find(([, [dx, dy]]) => dx === x - px && dy === y - py)![0];
    });
    el.state = { ...el.state, player: { x: mouth[0], y: mouth[1], dir: dirs[0] ?? 'n' } };
    el.lift();
    return { dirs, found: from.has(end), mouth, end };
  });
  expect(way.found).toBe(true);
  expect(way.dirs.length).toBeLessThanOrEqual(50); // vor U4: 184 Felder
  expect(new Set(way.dirs).size).toBeGreaterThan(1); // mit Ecke
  await ticks(page, 2);
  await render(page, 2);
  // Schritt für Schritt wie mit den Pfeilen; an der Ecke einmal zeichnen und den Wulst ringsum prüfen
  const turn = way.dirs.findIndex((d, i) => i > 0 && d !== way.dirs[i - 1]);
  let walls = 0;
  for (const [i, dir] of way.dirs.entries()) {
    await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
    await ticks(page, 3);
    if (i === turn) {
      await render(page, 2);
      walls = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        let n = 0;
        for (let dy = -4; dy <= 4; dy++)
          for (let dx = -4; dx <= 4; dx++) if (el.world.cell(x + dx, y + dy).deco === 'cloudpuff') n++;
        return n;
      });
    }
  }
  expect(walls).toBeGreaterThan(4);
  await render(page, 2);
  const there = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    return { at: [x, y].join(), realm: el.world.realm(x, y) };
  });
  expect(there).toEqual({ at: way.end, realm: 'wolken' });
  expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Plätze der Wolkenwelt (Umbau U6, #50), fester Seed 7 (Lage Ost: Gang nach Osten): Die Ausbuchtung mit dem Portal am
// Bett liegt zum Tor hin, nicht mehr vier Felder vor dem Portal am Tor; Gieß-Wölkchen und mindestens sechs Sternlaternen
// stehen in der Welt. Über den Entwickler-Schalter (`?entwickler=wolken`) geht die Figur von der Mündung bis ans Bett,
// Schritt für Schritt wie mit den Pfeilen, und wird neben der Ausbuchtung und am Gieß-Wölkchen in 2D und 3D gezeichnet;
// gespeichert wird im Entwickler-Schalter nichts
test(
  'Spiel: Plätze der Wolkenwelt – Ausbuchtung zum Tor hin, Weg zum Bett frei, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = {
      ground: string;
      solid: boolean;
      deco: string | null;
      h: number;
      portal?: { side: string; at: string };
    };
    type Game = {
      world: {
        seed: number;
        cell(x: number, y: number): Cell;
        realm(x: number, y: number): string;
        homes: { wolken: { bed: [number, number]; wake: [number, number][] } };
        gates: Map<string, { out: [number, number] }>;
      };
      state: { player: { x: number; y: number; dir: string }; animals: { x: number; y: number }[] };
      apply(cmd: { type: 'move'; dir: string; fresh?: true }): void;
      lift(): void;
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(7) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'wolken' });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(7);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    const spots = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const g = el.world.gates.get('wolken')!;
      const [bx, by] = el.world.homes.wolken.bed;
      const found: Record<string, [number, number][]> = {};
      for (let y = by - 40; y <= by + 40; y++)
        for (let x = bx - 40; x <= bx + 40; x++) {
          const c = el.world.cell(x, y);
          const what = c.portal?.at === 'centre' ? `portal-${c.portal.side}` : c.deco;
          if (what && el.world.realm(x, y) === 'wolken') (found[what] ??= []).push([x, y]);
        }
      const d = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
      const home = found['portal-home']![0]!;
      const gate = found['portal-gate']![0]!;
      return {
        out: g.out,
        bed: d(home, [bx, by]),
        apart: d(home, gate),
        // zum Tor hin: die Ausbuchtung liegt näher an der Mündung (gegen `out`) als das Bett
        toGate: (home[0] - bx) * g.out[0] + (home[1] - by) * g.out[1],
        rain: found.raincloud?.length ?? 0,
        lamps: found.starlantern?.length ?? 0,
      };
    });
    expect(spots.out).toEqual([1, 0]); // Lage Ost
    expect(Math.abs(spots.bed - 9)).toBeLessThanOrEqual(0.5);
    expect(spots.apart).toBeGreaterThanOrEqual(6); // vor U6: vier Felder vor dem Portal am Tor
    expect(spots.toGate).toBe(-9);
    expect(spots.rain).toBe(1);
    expect(spots.lamps).toBeGreaterThanOrEqual(6);
    // Weg von der Mündung (Kuschelwolke [−9, 14] am Bett, Mündung [0, 1]) bis neben das Bett, nie über ein Portal
    const way = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const g = el.world.gates.get('wolken')!;
      const across = g.out[0] ? [0, 1] : [1, 0];
      const [bx, by] = el.world.homes.wolken.bed;
      const mouth: [number, number] = [bx + across[0]! * 9 - g.out[0] * 13, by + across[1]! * 9 - g.out[1] * 13];
      const end = el.world.homes.wolken.wake[0]!.join();
      const k = (p: readonly number[]) => p.join();
      const from = new Map<string, string | null>([[k(mouth), null]]);
      const queue: [number, number][] = [mouth];
      const steps: Record<string, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
      for (let i = 0; i < queue.length && !from.has(end) && i < 20000; i++) {
        const [x, y] = queue[i]!;
        const here = el.world.cell(x, y);
        for (const [dx, dy] of Object.values(steps)) {
          const q: [number, number] = [x + dx, y + dy];
          const c = el.world.cell(...q);
          if (from.has(k(q)) || c.solid || c.portal || c.ground === 'sky' || c.ground === 'water' || c.h - here.h > 1)
            continue;
          from.set(k(q), k([x, y]));
          queue.push(q);
        }
      }
      const path: string[] = [];
      for (let at: string | null | undefined = end; at; at = from.get(at)) path.unshift(at);
      const dirs = path.slice(1).map((p, i) => {
        const [x, y] = p.split(',').map(Number) as [number, number];
        const [px, py] = path[i]!.split(',').map(Number) as [number, number];
        return Object.entries(steps).find(([, [dx, dy]]) => dx === x - px && dy === y - py)![0];
      });
      el.state = { ...el.state, animals: [], player: { x: mouth[0], y: mouth[1], dir: dirs[0] ?? 'n' } };
      el.lift();
      return { dirs, found: from.has(end), end };
    });
    expect(way.found).toBe(true);
    expect(way.dirs.length).toBeLessThanOrEqual(25); // gebaut seit U5: höchstens 23
    for (const dir of way.dirs) {
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d }), dir);
      await ticks(page, 3);
    }
    const stand = await game.evaluate((node) => {
      const { x, y } = (node as unknown as Game).state.player;
      return [x, y].join();
    });
    expect(stand).toBe(way.end);
    // neben der Ausbuchtung und am Gieß-Wölkchen zeichnen (in 3D kommen Portal und Wölkchen aus dem Paket)
    for (const near of ['portal-home', 'raincloud']) {
      const stood = await game.evaluate((node, what) => {
        const el = node as unknown as Game;
        const [bx, by] = el.world.homes.wolken.bed;
        let at: [number, number] | undefined;
        for (let y = by - 12; y <= by + 12 && !at; y++)
          for (let x = bx - 12; x <= bx + 12 && !at; x++) {
            const c = el.world.cell(x, y);
            if ((c.portal?.at === 'centre' ? `portal-${c.portal.side}` : c.deco) === what) at = [x, y];
          }
        if (!at) return false;
        for (let r = 2; r <= 3; r++)
          for (const [dx, dy] of [
            [r, 0],
            [-r, 0],
            [0, r],
            [0, -r],
          ] as const) {
            const c = el.world.cell(at[0] + dx, at[1] + dy);
            if (c.ground !== 'cloud' || c.solid || c.portal) continue;
            el.state = { ...el.state, player: { x: at[0] + dx, y: at[1] + dy, dir: 's' } };
            el.lift();
            return true;
          }
        return false;
      }, near);
      expect(stood, near).toBe(true);
      await ticks(page, 3);
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node) => {
            const el = node as unknown as Game;
            if (el.r3d) return !!el.gl3d?.views.decos.decos.raincloud; // der 3D-Teil der Wolkenwelt ist da
            const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
            const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
            const colors = new Set<number>();
            for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
            return colors.size > 8;
          });
        }, near)
        .toBe(true);
    }
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Höhe und Himmel der Wolkenwelt (Umbau U7, #51), fester Seed 7: Wolkentürmchen stehen auf Hüpfwolke, Blütenwolke und
// Berg; die Figur steht neben einem, gezeichnet in 2D und in 3D aus dem 3D-Teil. Über dem Himmel treiben 6–8 Wölkchen
// (Körper aus dem Paket) hin und her; bei reduzierter Bewegung und beim Elternschalter „Kamera bewegen: aus“ stehen sie
// still. Über den Entwickler-Schalter (`?entwickler=wolken`), gespeichert wird nichts
test(
  'Spiel: Höhe und Himmel der Wolkenwelt – Türmchen, treibende Wölkchen, still bei reduzierter Bewegung, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ground: string; solid: boolean; deco: string | null };
    type Game = HTMLElement & {
      world: {
        seed: number;
        cell(x: number, y: number): Cell;
        realm(x: number, y: number): string;
        homes: { wolken: { bed: [number, number] } };
      };
      state: { player: { x: number; y: number; dir: string }; animals: { x: number; y: number }[] };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      rides: { id: string; x: number; y: number; z: number }[];
      r3d: unknown;
      gl3d: { views: { decos: { decos: Record<string, unknown> } } } | null;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(7) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'wolken' });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(7);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    // neben ein Türmchen stellen
    const towers = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.wolken.bed;
      const found: [number, number][] = [];
      for (let y = by - 60; y <= by + 60; y++)
        for (let x = bx - 60; x <= bx + 60; x++)
          if (el.world.realm(x, y) === 'wolken' && el.world.cell(x, y).deco === 'cloudtower') found.push([x, y]);
      const sides = [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
      ] as const;
      for (const [tx, ty] of found)
        for (const [dx, dy] of sides) {
          const c = el.world.cell(tx + dx, ty + dy);
          if (c.ground !== 'cloud' || c.solid) continue;
          el.state = { ...el.state, animals: [], player: { x: tx + dx, y: ty + dy, dir: 's' } };
          el.lift();
          return { n: found.length, by: true };
        }
      return { n: found.length, by: false };
    });
    expect(towers.n).toBeGreaterThanOrEqual(10);
    expect(towers.n).toBeLessThanOrEqual(12);
    expect(towers.by).toBe(true);
    await ticks(page, 3);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game;
          if (el.r3d) return !!el.gl3d?.views.decos.decos.cloudtower; // das Türmchen kommt aus dem 3D-Teil
          const cv = node.querySelector<HTMLCanvasElement>('canvas.mw-canvas')!;
          const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
          const colors = new Set<number>();
          for (let i = 0; i < data.length; i += 64) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
          return colors.size > 8;
        });
      })
      .toBe(true);
    // treibende Wölkchen: 6–8 Körper über dem Himmel, sie treiben
    const drift = () =>
      game.evaluate((node) =>
        (node as unknown as Game).rides
          .filter((r) => r.id.startsWith('wolken:drift:'))
          .map((r) => ({
            id: r.id,
            x: r.x,
            y: r.y,
            sky: (node as unknown as Game).world.cell(Math.round(r.x), Math.round(r.y)).ground,
          })),
      );
    await render(page);
    const before = await drift();
    expect(before.length).toBeGreaterThanOrEqual(6);
    expect(before.length).toBeLessThanOrEqual(8);
    expect(before.every((d) => d.sky === 'sky')).toBe(true);
    await render(page, 20, 250); // fünf Sekunden
    const later = await drift();
    expect(later.map((d) => d.id)).toEqual(before.map((d) => d.id));
    expect(later.some((d, i) => Math.abs(d.x - before[i]!.x) > 0.1)).toBe(true);
    expect(later.every((d, i) => d.y === before[i]!.y)).toBe(true);
    // still bei reduzierter Bewegung und bei „Kamera bewegen: aus“
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await render(page);
    const calm1 = await drift();
    await render(page, 20, 250);
    expect(await drift()).toEqual(calm1);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await game.evaluate((node) => node.setAttribute('data-calm', '1')); // wie das Menü den Schalter setzt
    await render(page);
    const calm2 = await drift();
    await render(page, 20, 250);
    expect(await drift()).toEqual(calm2);
    expect(calm2).toEqual(calm1); // still an der Mitte ihrer Spur
    await game.evaluate((node) => node.setAttribute('data-calm', '0'));
    await render(page, 20, 250);
    expect((await drift()).some((d, i) => Math.abs(d.x - calm2[i]!.x) > 0.1)).toBe(true);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

test(
  'Spiel: Gletscherkessel hinter dem Eistor wird gezeichnet (Tor im Test offen), alle zehn Eis-Tiere, Pustewind, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
    if (webgl) await expect(game).toHaveClass(/three/); // gezeichnet wird in 3D
    await withIce(game);
    type Game = {
      world: {
        homes: { eis: { bed: [number, number]; wake: [number, number][] } };
        realm(x: number, y: number): string;
      };
      state: {
        player: { x: number; y: number; dir: string };
        openGates: string[];
        sleeping: boolean;
        wokeAt: number;
        animals: { id: string; species: string; realm: string; x: number; y: number; rest: number }[];
      };
      apply(cmd: { type: 'move'; dir: string } | { type: 'tick' }): void;
      lift(): void;
      bodies: Map<string, unknown>;
      fog: { has(x: number, y: number): boolean };
      r3d: { bodies: Map<string, unknown> } | null; // in 3D: Modelle in der Szene nach Kennung
    };
    /** Was der Wind-Teil zusätzlich braucht: Felder, Takt, Wetter dort, wo die Figur ist, und das nachgeladene Eis-Wetter */
    type WindGame = {
      world: { cell(x: number, y: number): { garden?: boolean; solid: boolean; roof?: boolean } };
      state: { dayStart: number; tick: number };
      air: { frame(world: unknown, state: unknown, quiet: boolean, reduced: boolean): { weather: { wind: number } } };
      renderer: { views: Map<string, { sky: { weather?: unknown } }> };
    };
    // Über die Komponente (wie die Regeln es sehen): Tor offen, die Figur steht wach neben dem Schneebett
    const realm = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [x, y] = el.world.homes.eis.wake[0]!;
      el.state = { ...el.state, openGates: ['eis'], sleeping: false, wokeAt: -100, player: { x, y, dir: 'n' } };
      el.lift();
      return el.world.realm(x, y);
    });
    expect(realm).toBe('eis');
    await render(page);
    // Je Art ein Eis-Tier in einer Reihe hinter das Schneebett (im Erkundeten), dann zeichnen: alle zehn Modelle ohne Fehler
    const shown = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.eis.bed;
      const ice = el.state.animals.filter((a) => a.realm === 'eis');
      const first = [...new Map(ice.map((a) => [a.species, a.id])).values()];
      const animals = el.state.animals.map((a) => {
        const i = first.indexOf(a.id);
        return i < 0 ? a : { ...a, x: bx - 5 + i, y: by - 2, rest: 999 };
      });
      el.state = { ...el.state, animals };
      return { ids: first, count: ice.length, at: first.map((_, i) => [bx - 5 + i, by - 2] as const) };
    });
    expect(shown.count).toBe(49); // das Tor ist nur im Test offen: Der verlaufene Pinguin wohnt noch nicht im Kessel
    expect(shown.ids).toHaveLength(10);
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node, { ids, at }) => {
          const el = node as unknown as Game;
          // In 3D steht für jedes gezeichnete Tier ein Modell in der Szene; in 2D zeichnet die Karte jedes Tier im Erkundeten
          return ids.every((id, i) =>
            el.r3d ? el.r3d.bodies.has(id) : el.bodies.has(id) && el.fog.has(at[i]![0], at[i]![1]),
          );
        }, shown);
      })
      .toBe(true);
    // Pustewind: Die Eis-Tiere wohnen auf der Schneewiese (mit dem Pinguin), ein Abschnitt mit Wind läuft – die Tiere
    // gehen ins Iglu, Flocken, Wirbel, Fahnen und Wimpel werden gezeichnet (das Eis-Wetter ist nachgeladen), ohne Fehler
    const windy = await game.evaluate((node) => {
      const el = node as unknown as Game & WindGame;
      const [bx, by] = el.world.homes.eis.bed;
      const free: [number, number][] = [];
      for (let y = by - 6; y <= by + 6; y++)
        for (let x = bx - 6; x <= bx + 6; x++) {
          const c = el.world.cell(x, y);
          if (c.garden && !c.solid && !c.roof && (x !== el.state.player.x || y !== el.state.player.y))
            free.push([x, y]);
        }
      const ice = el.state.animals.filter((a) => a.realm === 'eis');
      // Wer keinen Platz auf der Wiese bekommt, geht zurück an seinen eigenen Platz und ruht nicht mehr: Die Reihe zum
      // Zeichnen (oben, `rest: 999`) stünde sonst bei manchen Seeds als Wand vor dem Iglu, keiner käme mehr hinein
      const animals = el.state.animals.map((a) => {
        const i = ice.indexOf(a);
        const at = free[i * 3];
        if (i < 0) return a;
        if (!at) {
          const [x, y] = (a as typeof a & { spawn: [number, number] }).spawn;
          return { ...a, x, y, rest: 0 };
        }
        return { ...a, x: at[0], y: at[1], spawn: at, mode: 'home', home: { kind: 'garden' } };
      });
      // mit dem Pinguin, der heimgefunden hat: erst dann weht Pustewind (nicht am Tag seines Einzugs)
      const garden = [...ice, { id: 'eis:pinguin', species: 'pinguin' }].map((a) => ({ id: a.id, species: a.species }));
      const met = garden.map((a) => a.id);
      let b = 1;
      const at = (k: number) => ({
        ...el.state,
        animals,
        garden,
        met,
        calm: -1,
        tick: el.state.dayStart + k * 3000 + 400,
      });
      while (b < 80 && el.air.frame(el.world, at(b), true, false).weather.wind < 1) b++;
      el.state = at(b);
      for (let i = 0; i < 300; i++) el.apply({ type: 'tick' });
      return b < 80;
    });
    expect(windy).toBe(true);
    // gezeichnet, bis das Eis-Wetter nachgeladen ist
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => {
          const el = node as unknown as Game & WindGame;
          const sheltered = el.state.animals.filter((a) => a.realm === 'eis' && el.world.cell(a.x, a.y).roof).length;
          return { sheltered: sheltered > 5, loaded: typeof el.renderer.views.get('eis')?.sky.weather === 'function' };
        });
      })
      .toEqual({ sheltered: true, loaded: true });
    // Das Tal ist lang: Ganz hinten am Talende steht die Plattform des Eis-Portals (wach), dort gezeichnet ohne Fehler;
    // auf ihrer Mitte geht es mit einem Glitzern zurück ans Schneebett
    type PortalGame = {
      world: {
        homes: { eis: { bed: [number, number] } };
        gates: Map<string, { out: [number, number] }>;
        portals: Map<string, { gate: [number, number]; home: [number, number] }>;
        realm(x: number, y: number): string;
      };
      state: { player: { x: number; y: number; dir: string }; portals: string[]; animals: unknown[] };
      apply(cmd: { type: 'move'; dir: string } | { type: 'tick' }): void;
      lift(): void;
    };
    await game.evaluate((node) => {
      const el = node as unknown as PortalGame;
      const [gx, gy] = el.world.portals.get('eiskessel')!.gate;
      const out = el.world.gates.get('eis')!.out;
      const dir = out[0] > 0 ? 'e' : out[0] < 0 ? 'w' : out[1] > 0 ? 's' : 'n';
      // vor die Plattform am Talende (auf der Seite zum Bett), das Portal ist wach
      el.state = {
        ...el.state,
        player: { x: gx - out[0] * 2, y: gy - out[1] * 2, dir },
        portals: [...new Set([...el.state.portals, 'eiskessel'])],
      };
      el.lift();
    });
    await render(page);
    const trip = await game.evaluate((node) => {
      const el = node as unknown as PortalGame;
      const p = el.world.portals.get('eiskessel')!;
      const out = el.world.gates.get('eis')!.out;
      const dir = out[0] > 0 ? 'e' : out[0] < 0 ? 'w' : out[1] > 0 ? 's' : 'n';
      const [bx, by] = el.world.homes.eis.bed;
      const [gx, gy] = p.gate;
      const far = Math.hypot(gx - bx, gy - by);
      el.apply({ type: 'move', dir });
      el.apply({ type: 'move', dir });
      const [x, y] = [el.state.player.x, el.state.player.y];
      return { far: far > 100, home: [x, y].join() === p.home.join(), realm: el.world.realm(x, y) };
    });
    expect(trip).toEqual({ far: true, home: true, realm: 'eis' });
    await render(page);
    // ein paar Schritte durch den Kessel, dann ins Schneebett (der Schläfer liegt jetzt dort, darüber das Polarlicht)
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      for (const dir of ['s', 's', 'e', 'n', 'n', 'w']) el.apply({ type: 'move', dir });
      const [bx, by] = el.world.homes.eis.bed;
      el.state = { ...el.state, player: { x: bx + 1, y: by, dir: 'w' }, wokeAt: -100 };
      el.apply({ type: 'move', dir: 'w' });
    });
    await render(page);
    expect(await game.evaluate((el) => (el as unknown as Game).state.sleeping)).toBe(true);
    expect(errors).toEqual([]);
  },
);

test(
  'Spiel: Schneemann bauen im Gletschertal (Tor im Test offen): dreimal hinein, er steht und übersteht Neuladen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    await withIce(game);
    type Game = {
      world: { homes: { eis: { bed: [number, number] } }; cell(x: number, y: number): { deco: string | null } };
      state: {
        player: { x: number; y: number; dir: string };
        openGates: string[];
        sleeping: boolean;
        wokeAt: number;
        packs: Record<string, { snow?: Record<string, number> } | undefined>;
      };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
    };
    /** Die Figur steht wach vor dem Schneehaufen (südlich davon, schaut zu ihm), das Tor ist offen */
    const stand = (heap: readonly [number, number]) =>
      game.evaluate((node, [x, y]) => {
        const el = node as unknown as Game;
        el.state = {
          ...el.state,
          openGates: ['eis'],
          sleeping: false,
          wokeAt: -100,
          player: { x, y: y + 1, dir: 'n' },
        };
        el.lift();
      }, heap);
    const stage = (heap: readonly [number, number]) =>
      game.evaluate((node, [x, y]) => (node as unknown as Game).state.packs.eis?.snow?.[`${x},${y}`] ?? 0, heap);
    // der Schneehaufen, der dem Schneebett am nächsten liegt
    const heap = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.eis.bed;
      for (let r = 1; r < 200; r++)
        for (let y = by - r; y <= by + r; y++)
          for (let x = bx - r; x <= bx + r; x++)
            if (Math.max(Math.abs(x - bx), Math.abs(y - by)) === r && el.world.cell(x, y).deco === 'snowheap')
              return [x, y] as const;
      return null;
    });
    expect(heap).not.toBeNull();
    await stand(heap!);
    await render(page);
    // Jedes Hineinlaufen lässt eine Kugel wachsen, beim dritten Mal steht der Schneemann (gezeichnet nach jedem Schritt)
    for (let i = 1; i <= 3; i++) {
      await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n' }));
      expect(await stage(heap!)).toBe(i);
      await render(page);
    }
    // Noch einmal hinein: Er bleibt, wie er ist
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n' }));
    expect(await stage(heap!)).toBe(3);
    // Neu laden: Der Schneemann steht noch da (gespeichert, sobald er gewachsen ist) und wird gezeichnet
    await reloadGame(page);
    expect(await stage(heap!)).toBe(3);
    await stand(heap!);
    await render(page);
    /** Farben der Quader, die eine Ansicht für den Schneehaufen zeichnet (3D: aus dem 3D-Teil des Pakets) */
    type Drawn = { decos: Record<string, ((...a: unknown[]) => unknown[][] | null) | undefined> } | null | undefined;
    type Views = Game & {
      gl3d: { views: { decos: Drawn }; at: unknown } | null;
      renderer: { later: unknown[][] };
      r3d: unknown;
    };
    const carrot = '#e8892a'; // Möhrennase (SNOWMAN_COLORS.carrot)
    // In 3D baut das Stück des Felds den Schneemann mit Möhrennase (sobald der 3D-Teil des Pakets da ist)
    const in3d = await game.evaluate((node) => !!(node as unknown as Views).gl3d);
    if (in3d)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node, [x, y]) => {
            const el = node as unknown as Views;
            const draw = el.gl3d!.views.decos?.decos.snowheap; // Zeichnungen der geladenen 3D-Teile
            return (draw?.(el.world, el.world.cell(x, y), x, y, el.gl3d!.at) ?? []).map((b) => b[6]);
          }, heap!);
        })
        .toContain(carrot);
    // In 2D steht er ebenso da: Die Quader des Schneemanns liegen im gezeichneten Bild
    await game.evaluate((node) => {
      (node as unknown as Views).r3d = null; // ohne 3D: so zeichnet die 2D-Ansicht von vorn
    });
    await stand(heap!);
    await render(page);
    const later = () => game.evaluate((node) => (node as unknown as Views).renderer.later.map((b) => b[6] as string));
    expect(await later()).toContain(carrot);
    // Auch in 2D wächst ein Haufen (dort wackelt die frische Kugel kurz): der nächste Haufen, eine Kugel
    const next = await game.evaluate((node, [hx, hy]) => {
      const el = node as unknown as Game;
      for (let r = 1; r < 200; r++)
        for (let y = hy - r; y <= hy + r; y++)
          for (let x = hx - r; x <= hx + r; x++)
            if (Math.max(Math.abs(x - hx), Math.abs(y - hy)) === r && el.world.cell(x, y).deco === 'snowheap')
              return [x, y] as const;
      return null;
    }, heap!);
    expect(next).not.toBeNull();
    await stand(next!);
    await render(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n' }));
    expect(await stage(next!)).toBe(1);
    await render(page);
    expect(errors).toEqual([]);
  },
);

test(
  'Spiel: Eiszapfen-Glockenspiel im Gletschertal (Tor im Test offen): die Reihe entlang klingt eine Tonleiter, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    await withIce(game);
    type Drawn = { decos: Record<string, ((...a: unknown[]) => unknown[][] | null) | undefined> } | null | undefined;
    type Game = {
      world: {
        homes: { eis: { bed: [number, number] } };
        cell(x: number, y: number): { deco: string | null; note?: number };
      };
      state: {
        player: { x: number; y: number; dir: string };
        openGates: string[];
        sleeping: boolean;
        wokeAt: number;
        animals: { id: string; x: number; y: number }[];
        followers: string[];
      };
      apply(cmd: { type: 'move'; dir: string }): void;
      lift(): void;
      sfx: { score(notes: [number, ...unknown[]][]): void };
      gl3d: { views: { decos: Drawn }; at: unknown } | null;
      renderer: { later: unknown[][] };
      r3d: unknown;
    };
    // die Reihe der Eiszapfen (von West nach Ost), gesucht vom Schneebett aus
    const row = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.eis.bed;
      const icicle = (x: number, y: number) => el.world.cell(x, y).deco === 'icicle';
      let hit: [number, number] | null = null;
      for (let r = 1; r < 200 && !hit; r++)
        for (let y = by - r; y <= by + r && !hit; y++)
          for (let x = bx - r; x <= bx + r; x++) if (icicle(x, y)) hit = [x, y];
      if (!hit) return [];
      let [w] = hit;
      const y = hit[1];
      while (icicle(w - 1, y)) w--;
      const out: [number, number][] = [];
      while (icicle(w + out.length, y)) out.push([w + out.length, y]);
      return out;
    });
    expect(row.length).toBeGreaterThanOrEqual(5);
    /** Die Figur steht wach vor dem ersten Zapfen (südlich davon), das Tor ist offen; die Töne werden mitgeschrieben */
    const stand = () =>
      game.evaluate((node, [x, y]) => {
        const el = node as unknown as Game & { heard?: number[] };
        // kein Tier in der Nähe der Reihe, das im Weg stünde
        const near = (a: { id: string; x: number; y: number }) =>
          !el.state.followers.includes(a.id) && Math.abs(a.y - y) <= 4 && a.x >= x - 4 && a.x <= x + 12;
        const animals = el.state.animals.filter((a) => !near(a));
        el.state = {
          ...el.state,
          animals,
          openGates: ['eis'],
          sleeping: false,
          wokeAt: -100,
          player: { x, y: y + 1, dir: 'n' },
        };
        if (!el.heard) {
          const score = el.sfx.score.bind(el.sfx);
          el.sfx.score = (notes) => {
            if (notes[0]) el.heard!.push(notes[0][0]);
            score(notes);
          };
        }
        el.heard = [];
        el.lift();
      }, row[0]);
    /**
     * Zum ersten Zapfen hin, dann die Reihe entlang nach Osten, Schritt für Schritt mit gezeichneten Bildern dazwischen;
     * liefert die gehörten Töne
     */
    const walkRow = async () => {
      for (const [i, [x, y]] of row.entries()) {
        await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir }), i ? 'e' : 'n');
        expect(
          await game.evaluate((node) => [
            (node as unknown as Game).state.player.x,
            (node as unknown as Game).state.player.y,
          ]),
        ).toEqual([x, y]);
        await render(page);
      }
      return game.evaluate((node) => (node as unknown as Game & { heard: number[] }).heard);
    };
    await stand();
    await render(page);
    // Jeder Zapfen klingt beim Hinlaufen, die Figur läuft ohne Halt weiter: eine Tonleiter von tief nach hoch
    // genau die Töne der Zapfen; nach dem allerersten zwitschert einmal der Funkelfreund: Das Glockenspiel ist gefunden
    // (Hinführen, Issue 28) und lockt nie wieder. Beim zweiten Mal unten klingt nur noch die Tonleiter
    const FOUND_CHIRP = 1318.5;
    expect(await walkRow()).toEqual([SCALE[0], FOUND_CHIRP, ...SCALE.slice(1, row.length)]);
    expect(await game.evaluate((node) => (node as unknown as { state: { found: string[] } }).state.found)).toEqual([
      'eis:glockenspiel',
    ]);
    // gegen die Wand gedrückt klingt der letzte Zapfen noch einmal, die Figur bleibt
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n' }));
    expect(await game.evaluate((node) => (node as unknown as Game & { heard: number[] }).heard.at(-1))).toBe(
      SCALE[row.length - 1],
    );
    // In 3D baut das Stück des Felds den Zapfen (sobald der 3D-Teil des Pakets da ist)
    const in3d = await game.evaluate((node) => !!(node as unknown as Game).gl3d);
    if (in3d)
      await expect
        .poll(async () => {
          await render(page);
          return game.evaluate((node, [x, y]) => {
            const el = node as unknown as Game;
            const draw = el.gl3d!.views.decos?.decos.icicle; // Zeichnungen der geladenen 3D-Teile
            return (draw?.(el.world, el.world.cell(x, y), x, y, el.gl3d!.at) ?? []).length;
          }, row[0]);
        })
        .toBeGreaterThan(1);
    // In 2D ebenso: Die Zapfen liegen im gezeichneten Bild, und sie schwingen beim Anschlagen
    await game.evaluate((node) => {
      (node as unknown as Game).r3d = null; // ohne 3D: so zeichnet die 2D-Ansicht von vorn
    });
    await stand();
    await render(page);
    const drawn = await game.evaluate(
      (node, [x, y]) => (node as unknown as Game).renderer.later.filter((b) => b[1] === y && b[0] === x).length,
      row[0],
    );
    expect(drawn).toBeGreaterThan(0); // die Eiskante liegt genau im Feld
    expect(await walkRow()).toEqual(SCALE.slice(0, row.length));
    await render(page);
    expect(errors).toEqual([]);
  },
);

test('Spiel: Weltgrenze am Eistor (Tor im Test offen): Tiere der Lichtung warten in der Bucht, die Leiste klappt um, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const game = await openGame(page, { clock: true });
  type Game = {
    world: {
      gates: Map<string, { mid: [number, number]; out: [number, number] }>;
      realm(x: number, y: number): string;
    };
    state: {
      player: { x: number; y: number; dir: string };
      openGates: string[];
      sleeping: boolean;
      followers: string[];
      animals: { id: string; realm: string; mode: string; x: number; y: number; home: { kind: string } }[];
    };
    apply(cmd: { type: 'move'; dir: string }): void;
    lift(): void;
    renderer: { views: Map<string, { sky: { waitArrow?: unknown } }>; album: { turn: { shown?: string } } };
  };
  await withIce(game);
  // Über die Komponente: Tor offen, die Figur steht wach in der Bucht vor dem Eistor, drei Tiere der Lichtung folgen ihr
  const ids = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { mid, out } = el.world.gates.get('eis')!;
    const at = (k: number) => [mid[0] - out[0] * k, mid[1] - out[1] * k] as const;
    const chain = el.state.animals.filter((a) => a.realm === 'lichtung' && a.home.kind === 'region').slice(0, 3);
    const animals = el.state.animals.map((a) => {
      const i = chain.indexOf(a);
      return i < 0 ? a : { ...a, mode: 'follow', x: at(i + 2)[0], y: at(i + 2)[1] };
    });
    const [x, y] = at(1);
    el.state = {
      ...el.state,
      openGates: ['eis'],
      sleeping: false,
      animals,
      followers: chain.map((a) => a.id),
      player: { x, y, dir: 'n' },
    };
    el.lift();
    return chain.map((a) => a.id);
  });
  await render(page);
  /** Schritte zum Kessel hin: `n` Schritte, mit `until` so viele, bis die Figur in dieser Gegend steht (höchstens 80) */
  const inward = (n: number, until = '') =>
    game.evaluate(
      (node, [steps, goal]) => {
        const el = node as unknown as Game;
        const { out } = el.world.gates.get('eis')!;
        const dir = out[0] > 0 ? 'e' : out[0] < 0 ? 'w' : out[1] > 0 ? 's' : 'n';
        const there = () => el.world.realm(el.state.player.x, el.state.player.y) === goal;
        for (let i = 0; i < steps && !there(); i++) el.apply({ type: 'move', dir });
        return {
          waiting: el.state.animals.filter((a) => a.mode === 'wait').map((a) => a.id),
          realm: el.world.realm(el.state.player.x, el.state.player.y),
        };
      },
      [n, until] as const,
    );
  // In die Torreihe: Die drei setzen sich in die Bucht; das Bild der Weltgrenze ist nachgeladen (Pfeil, Zeichen)
  expect((await inward(1)).waiting.sort()).toEqual([...ids].sort());
  await expect
    .poll(async () => {
      await render(page);
      return game.evaluate((el) => typeof (el as unknown as Game).renderer.views.get('eis')?.sky.waitArrow);
    })
    .toBe('function');
  // Durch den Gang bis in den Kessel: Die Leiste zeigt die Eis-Welt
  expect((await inward(80, 'eis')).realm).toBe('eis');
  await expect.poll(() => albumShows(page, game)).toBe('eis');
  // Zurück in die Bucht: Die Wartenden reihen sich wieder ein
  const back = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { out } = el.world.gates.get('eis')!;
    const dir = out[0] > 0 ? 'w' : out[0] < 0 ? 'e' : out[1] > 0 ? 'n' : 's';
    for (let i = 0; i < 100 && el.state.followers.length < 3; i++) el.apply({ type: 'move', dir });
    return { followers: el.state.followers, realm: el.world.realm(el.state.player.x, el.state.player.y) };
  });
  expect(back.realm).toBe('lichtung');
  expect([...back.followers].sort()).toEqual([...ids].sort());
  await expect.poll(() => albumShows(page, game)).toBe('lichtung');
  expect(errors).toEqual([]);
});

test(
  'Spiel: Der Pinguin holt die Figur ab, das Eistor geht auf, er zieht im Kessel ein; nach dem Neuladen offen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    type Animal = { id: string; species: string; realm: string; mode: string; x: number; y: number };
    type Game = {
      world: {
        gates: Map<string, { mid: [number, number]; out: [number, number] }>;
        homes: { eis: { bed: [number, number]; wake: [number, number][] } };
        realm(x: number, y: number): string;
      };
      state: {
        player: { x: number; y: number; dir: string };
        openGates: string[];
        portals: string[];
        sleeping: boolean;
        guideDue: number;
        still: number;
        tick: number;
        ritual: number;
        animals: (Animal & { home: { kind: string } })[];
        garden: { id: string; species: string }[];
      };
      saved: { id: string };
      apply(cmd: { type: 'move'; dir: string } | { type: 'tick' }): void;
      lift(): void;
      save(): void;
      openWorld(id: string): Promise<void>;
      renderer: { album: { turn: { shown?: string } } };
      r3d: { turn?: { view: { yaw: number } } | null } | null; // Drehung zur Torfront, nachgeladen
    };
    const penguin = () =>
      game.evaluate((el) => (el as unknown as Game).state.animals.find((a) => a.id === 'eis:pinguin')?.mode ?? 'fehlt');
    // Alle Tiere der Lichtung wohnen auf der Wiese (gespeichert, wie nach vielen Abenden), die Welt öffnet neu
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const lichtung = el.state.animals.filter((a) => a.realm === 'lichtung' && a.home.kind === 'region');
      el.state = { ...el.state, garden: lichtung.map((a) => ({ id: a.id, species: a.species })) };
      el.save();
      return el.openWorld(el.saved.id); // die Leiste ist voll: Der Pinguin ist fällig, die Welt wartet auf sein Paket
    });
    expect(await penguin()).toBe('fehlt'); // verlaufen: Er wohnt nicht im Kessel
    // Aufwachen: Die Regeln des Pinguins (Welt-Paket Eis) greifen, gut 2 s später taucht er neben ihr auf und führt
    await page.keyboard.press('ArrowDown');
    await expect
      .poll(async () => {
        await ticks(page, 10);
        return penguin();
      })
      .toBe('lead');
    // Pinguin in die Bucht vor dem Eistor, die Figur mitten auf die Torplatte (über die Komponente, in einem Zug, damit
    // kein Takt der Seite dazwischenkommt): Nach 0,4 s Stehen (vier Takte, die Stehzeit beginnt neu) geht das Tor auf
    const standing = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { mid, out } = el.world.gates.get('eis')!;
      const at = (k: number) => [mid[0] - out[0] * k, mid[1] - out[1] * k] as const;
      const animals = el.state.animals.map((a) => (a.id === 'eis:pinguin' ? { ...a, x: at(1)[0], y: at(1)[1] } : a));
      el.state = { ...el.state, animals, guideDue: -1, still: 0, player: { x: at(2)[0], y: at(2)[1], dir: 'n' } };
      el.lift();
      const seen: string[][] = [];
      for (let i = 0; i < 4; i++) {
        el.apply({ type: 'tick' });
        seen.push([...el.state.openGates]);
      }
      return seen;
    });
    expect(standing).toEqual([[], [], [], ['eis']]);
    // Das offene Tor fordert die Pakete der Bahn und der Fahrzeuge an: erst eingebaut, dann die Takte des Rituals (#77)
    await packed(page);
    const open = () => game.evaluate((el) => (el as unknown as Game).state.openGates);
    expect(await open()).toEqual(['eis']);
    // sofort gespeichert
    const stored = await page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('larmic.games.world.'))
        .map((k) => (JSON.parse(localStorage.getItem(k)!) as { openGates: string[] }).openGates),
    );
    expect(stored).toEqual([['eis']]);
    // Erst das Vorspiel (ohne Sperre, die Kamera dreht zur Front), dann das Ritual: Während es läuft, hüpft die Figur nur
    await render(page);
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      while (el.state.tick < el.state.ritual) el.apply({ type: 'tick' });
    });
    await packed(page); // was die Takte des Rituals anfordern, ist vor dem Pfeil eingebaut (#77)
    const before = await game.evaluate((el) => ({ ...(el as unknown as Game).state.player }));
    await page.keyboard.press('ArrowUp');
    expect(await game.evaluate((el) => ({ ...(el as unknown as Game).state.player }))).toMatchObject({
      x: before.x,
      y: before.y,
    });
    // Türflügel, Eiszapfen, Umriss werden gezeichnet (die Flügel schwingen im Takt der Regeln)
    await ticks(page, 5);
    await render(page);
    // Nach 2,4 s rutscht er durch den Gang hinter die Mündung (in der Eis-Welt) und wartet dort; nach 3 s ist es vorbei
    await ticks(page, 30);
    expect(
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const g = el.state.animals.find((a) => a.id === 'eis:pinguin')!;
        return el.world.realm(g.x, g.y);
      }),
    ).toBe('eis');
    // In 3D fährt die Kamera nach dem Ritual je Bild zurück (höchstens 50 ms Drehung je Bild). Steht sie noch weit zur
    // Front gedreht, wartet der erste Schritt aufs Blinzeln (300 ms) und die übrigen Pfeile im selben Zug verfallen: erst
    // gehen, wenn kein Blinzeln mehr nötig ist
    const yaw = () => game.evaluate((el) => (el as unknown as Game).r3d?.turn?.view.yaw ?? 0);
    await expect
      .poll(async () => {
        await render(page, 4);
        return needsBlink(await yaw());
      })
      .toBe(false);
    // Durch den Gang in den Kessel: Er rutscht voraus zum Schneebett und zieht als erstes Tier ein
    const realm = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { out } = el.world.gates.get('eis')!;
      const dir = out[0] > 0 ? 'e' : out[0] < 0 ? 'w' : out[1] > 0 ? 's' : 'n';
      for (let i = 0; i < 80 && el.world.realm(el.state.player.x, el.state.player.y) !== 'eis'; i++)
        el.apply({ type: 'move', dir });
      return el.world.realm(el.state.player.x, el.state.player.y);
    });
    await packed(page); // was die Schritte anfordern, ist eingebaut (#77)
    expect(realm).toBe('eis');
    await ticks(page, 200);
    expect(await penguin()).toBe('home');
    // Am Schneebett erwacht das Eis-Portal im nächsten Takt; die Leiste zeigt die Eis-Welt
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [x, y] = el.world.homes.eis.wake[0]!;
      el.state = { ...el.state, player: { x, y, dir: 's' } };
      el.lift();
    });
    await ticks(page, 1);
    expect(await game.evaluate((el) => (el as unknown as Game).state.portals)).toContain('eiskessel');
    await expect.poll(() => albumShows(page, game)).toBe('eis');
    // Nach dem Neuladen ist das Tor offen, der Pinguin wohnt auf der Schneewiese, die Figur wacht am Schneebett auf
    await reloadGame(page);
    const after = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        open: el.state.openGates,
        home: el.state.garden.some((p) => p.id === 'eis:pinguin'),
        realm: el.world.realm(el.state.player.x, el.state.player.y),
      };
    });
    expect(after).toEqual({ open: ['eis'], home: true, realm: 'eis' });
    await page.keyboard.press('ArrowDown');
    await render(page);
    expect(errors).toEqual([]);
  },
);

test.describe('ohne Welt-Paket', () => {
  // Der Service Worker käme sonst am Abfangen vorbei (er hätte das Paket im Speicher)
  test.use({ serviceWorkers: 'block' });
  test(
    'Spiel: Ohne das Paket der Eis-Welt startet es auf der Lichtung, ohne Loch und ohne Fehler; der Spielstand bleibt',
    { tag: '@3d' },
    async ({ page }) => {
      const errors = watchErrors(page);
      const game = await openGame(page, { clock: true });
      await expectView(page);
      type Game = {
        world: {
          homes: { eis: { wake: [number, number][] }; lichtung: { bed: [number, number] } };
          portals: Map<string, unknown>;
          spotsOf(realm: string): unknown[];
        };
        state: {
          player: { x: number; y: number; dir: string };
          openGates: string[];
          portals: string[];
          sleeping: boolean;
          animals: { realm: string }[];
          garden: { id: string; species: string }[];
        };
        save(): void;
      };
      await withIce(game); // für die Lage des Kessels
      // Alter Spielstand: Eistor offen, Eis-Portal wach, zwei Eis-Tiere zu Hause, die Figur schläft im Kessel
      const kessel = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const [x, y] = el.world.homes.eis.wake[0]!;
        const garden = [
          ...el.state.garden,
          { id: 'eis:pinguin', species: 'pinguin' },
          { id: 'eis:robbe:2', species: 'robbe' },
        ];
        el.state = { ...el.state, openGates: ['eis'], portals: ['eiskessel'], garden, player: { x, y, dir: 's' } };
        el.save();
        return [x, y];
      });
      // Das Paket lädt nicht (Netz kaputt): Das Spiel startet trotzdem, ohne Kessel
      await page.route(/\/welt-eis\.[\w-]+\.js$/, (r) => r.abort());
      await reloadGame(page);
      await expectView(page); // in 3D auch ohne das Paket
      const bare = await game.evaluate((node) => {
        const el = node as unknown as Game;
        return {
          player: [el.state.player.x, el.state.player.y],
          bed: el.world.homes.lichtung.bed,
          kessel: el.world.spotsOf('eis').length,
          portal: el.world.portals.has('eiskessel'),
          iceAnimals: el.state.animals.filter((a) => a.realm === 'eis').length,
          open: el.state.openGates,
        };
      });
      expect(bare).toEqual({ player: bare.bed, bed: bare.bed, kessel: 0, portal: false, iceAnimals: 0, open: ['eis'] });
      const sleeping = () => game.evaluate((el) => (el as unknown as Game).state.sleeping);
      await page.keyboard.press('ArrowDown');
      await expect.poll(sleeping).toBe(false);
      await render(page, 5);
      // Gespeichert wird weiter die Position im Kessel, dazu alles andere aus dem alten Stand
      await game.evaluate((el) => (el as unknown as Game).save());
      const stored = await page.evaluate(() =>
        Object.keys(localStorage)
          .filter((k) => k.startsWith('larmic.games.world.'))
          .map(
            (k) =>
              JSON.parse(localStorage.getItem(k)!) as {
                position: number[];
                portals: string[];
                homeAnimals: { id: string }[];
              },
          ),
      );
      expect(stored).toHaveLength(1);
      expect(stored[0]!.position).toEqual(kessel);
      expect(stored[0]!.portals).toContain('eiskessel');
      expect(stored[0]!.homeAnimals.map((a) => a.id)).toEqual(expect.arrayContaining(['eis:pinguin', 'eis:robbe:2']));
      // Nur das abgebrochene Laden selbst meldet der Browser; sonst keine Fehler
      expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
    },
  );
});

test.describe('Welt-Paket nur bei Bedarf', () => {
  // Der Service Worker holte beim Einrichten alles vorab, auch das Paket: Hier zählt, was die Seite selbst lädt
  test.use({ serviceWorkers: 'block' });
  test(
    'Spiel: Mit geschlossenem Eistor startet es ohne das Paket der Eis-Welt, nah am Tor kommt es nach; mit offenem Eistor gleich beim Start',
    { tag: '@3d' },
    async ({ page }) => {
      const errors = watchErrors(page);
      const fetched: string[] = [];
      page.on('request', (r) => {
        if (/\/welt-eis\.[\w-]+\.js$/.test(r.url())) fetched.push(r.url());
      });
      const game = await openGame(page, { clock: true });
      await expectView(page);
      type Game = {
        world: {
          gates: Map<string, { mid: [number, number]; out: [number, number] }>;
          portals: Map<string, unknown>;
          spotsOf(realm: string): unknown[];
        };
        state: { player: { x: number; y: number; dir: string }; openGates: string[]; animals: { realm: string }[] };
        packs: { get(id: string): unknown };
        apply(cmd: { type: 'tick' }): void;
        save(): void;
      };
      const ice = () =>
        game.evaluate((node) => {
          const el = node as unknown as Game;
          return {
            pack: !!el.packs.get('eis'),
            kessel: el.world.spotsOf('eis').length > 0,
            portal: el.world.portals.has('eiskessel'),
            animals: el.state.animals.filter((a) => a.realm === 'eis').length,
          };
        });
      const sleeping = () => game.evaluate((el) => (el as unknown as { state: { sleeping: boolean } }).state.sleeping);
      await page.keyboard.press('ArrowDown');
      await expect.poll(sleeping).toBe(false);
      await render(page);
      // Neue Welt, Eistor zu, die Figur am Bett: kein Paket, kein Kessel, kein Eis-Tier
      expect(fetched).toEqual([]);
      expect(await ice()).toEqual({ pack: false, kessel: false, portal: false, animals: 0 });
      // Die Figur kommt nah ans Eistor (über die Komponente): Im nächsten Takt kommt das Paket und wird eingebaut
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { mid, out } = el.world.gates.get('eis')!;
        el.state = { ...el.state, player: { x: mid[0] - out[0] * 12, y: mid[1] - out[1] * 12, dir: 'n' } };
        el.apply({ type: 'tick' });
      });
      await expect.poll(ice).toEqual({ pack: true, kessel: true, portal: true, animals: 49 }); // der Pinguin ist verlaufen
      expect(fetched).toHaveLength(1);
      await view3d(page, 'eis'); // in 3D kommt sein 3D-Teil nach, die laufende Ansicht baut ihn ein
      // Spielstand mit offenem Eistor: Das Paket kommt gleich beim Start, die Welt entsteht mit ihm
      await game.evaluate((node) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, openGates: ['eis'] };
        el.save();
      });
      fetched.length = 0;
      await reloadGame(page);
      await expectView(page);
      expect(fetched).toHaveLength(1);
      expect(await ice()).toEqual({ pack: true, kessel: true, portal: true, animals: 50 });
      await view3d(page, 'eis');
      expect(errors).toEqual([]);
    },
  );

  // Freischalten der Pyramide (#234 P11) mit dem echten Schalter, ohne Entwickler-Schalter: Ein Spielstand mit offenem
  // Sandtor auf Stufe 3 holt das Paket der Pyramide nie (`insideWanted`), die Welt hat keine Pyramide von innen. Stellen
  // die Eltern Stufe 4 ein (`setStage`, wie das Menü nach der Sperre), kommt es im nächsten Takt und wird eingebaut, ohne
  // Neuladen (`State.age` erreicht `Packs.want`, `World.attach`); die Tür schläft weiter, sie wacht erst über Schlaf.
  // Neu geladen mit Stufe 4 und der Figur drinnen wartet der Start auf das Paket (`openWorld` gibt die Stufe weiter) und
  // die Figur wacht im Himmelbett der Bettkammer auf, nicht im Zeltbett der Wüste
  test('Spiel: Pyramide von innen erst ab Stufe 4 – mit Stufe 3 kein Paket, hochgestellt kommt es ohne Neuladen, die Tür schläft', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const fetched: string[] = [];
    page.on('request', (r) => {
      if (/\/welt-pyramide\.[\w-]+\.js$/.test(r.url())) fetched.push(r.url());
    });
    type Game = {
      world: {
        worlds: readonly string[];
        realm(x: number, y: number): string;
        insides?: Map<string, { stairs: Map<string, { to: [number, number] }> }>;
        homes: Record<string, { bed: [number, number] } | undefined>;
      };
      state: {
        age?: number;
        openGates: string[];
        sleeping: boolean;
        player: { x: number; y: number; dir: string };
        packs: { innen?: { wach?: string[] } };
      };
      packs: { get(id: string): unknown };
      setStage(age: number): void;
      save(): void;
    };
    const game = await openGame(page, { clock: true, seed: 3 });
    const look = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        return {
          age: el.state.age ?? 3,
          sand: !!el.packs.get('sand'),
          pack: !!el.packs.get('pyramide'),
          worlds: el.world.worlds.includes('pyramide'),
          inside: !!el.world.insides?.get('pyramide'),
          wach: (el.state.packs.innen?.wach ?? []).includes('pyramide'),
        };
      });
    // Spielstand wie bei Jonas: Sandtor offen, Stufe 3; gespeichert und neu geladen, so öffnet die Welt damit
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      el.state = { ...el.state, openGates: ['eis', 'sand'] };
      el.save();
    });
    await reloadGame(page);
    await ticks(page, 5);
    expect(await look()).toEqual({ age: 3, sand: true, pack: false, worlds: false, inside: false, wach: false });
    expect(fetched).toEqual([]);
    // Stufe 4 wie aus dem Menü: im nächsten Takt kommt das Paket, die Gegend ist da, ohne Neuladen; die Tür schläft
    await game.evaluate((node) => (node as unknown as Game).setStage(4));
    await ticks(page, 2);
    await expect.poll(look).toEqual({ age: 4, sand: true, pack: true, worlds: true, inside: true, wach: false });
    expect(fetched).toHaveLength(1);
    // die Figur drinnen (an der ersten Treppe, tief in der Halle), gespeichert, neu geladen: Der Start wartet auf das
    // Paket, die Figur wacht im Himmelbett der Bettkammer auf, nicht im Zeltbett
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [x, y] = [...el.world.insides!.get('pyramide')!.stairs.values()][0]!.to;
      el.state = { ...el.state, player: { x, y, dir: 'n' } };
      el.save();
    });
    // das Paket hängt beim Neuladen im Netz: Die Welt öffnet erst, wenn es da ist (`opening` noch nicht `live`); ohne die
    // Stufe in `Packs.wait` öffnete sie gleich, ohne Pyramide, und fragte es erst im nächsten Takt an
    fetched.length = 0;
    let asked = false;
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route(/\/welt-pyramide\.[\w-]+\.js$/, async (route) => {
      asked = true;
      await held;
      await route.continue();
    });
    await page.reload();
    await expect.poll(() => asked).toBe(true);
    const waiting = await game.evaluate((node) => {
      const el = node as unknown as { opening: string; live: string };
      return el.opening !== el.live;
    });
    release();
    expect(waiting).toBe(true);
    await settled(page);
    await render(page);
    const woke = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      const at = (b?: { bed: [number, number] }) => !!b && b.bed[0] === x && b.bed[1] === y;
      return {
        realm: el.world.realm(x, y),
        pyramidBed: at(el.world.homes.pyramide),
        tentBed: at(el.world.homes.sand),
        sleeping: el.state.sleeping,
      };
    });
    expect(woke).toEqual({ realm: 'pyramide', pyramidBed: true, tentBed: false, sleeping: true });
    expect(fetched).toHaveLength(1);
    expect(await look()).toMatchObject({ age: 4, pack: true, worlds: true, wach: false });
    expect(errors).toEqual([]);
  });

  test('Spiel: 2D mit reduzierter Bewegung zeigt Kessel, Iglu und Fischkisten aus dem Welt-Paket, ohne Fehler', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    await withIce(game);
    type Game = {
      world: {
        homes: { eis: { bed: [number, number]; wake: [number, number][] } };
        cell(x: number, y: number): { deco: string | null };
      };
      state: { player: { x: number; y: number; dir: string }; openGates: string[]; sleeping: boolean; wokeAt: number };
      r3d: unknown;
      lift(): void;
      renderer: { later: unknown[][] };
    };
    /** Die Figur wach an einen Platz im Kessel, nur die 2D-Ansicht zeichnet; danach die Quader der Eis-Dinge im Bild */
    const look = (where: 'bed' | 'fishcrate') =>
      game.evaluate((node, w) => {
        const el = node as unknown as Game;
        const [bx, by] = el.world.homes.eis.bed;
        let at = el.world.homes.eis.wake[0]!;
        for (let y = by - 25; y <= by + 25 && w === 'fishcrate'; y++)
          for (let x = bx - 25; x <= bx + 25; x++) if (el.world.cell(x, y).deco === 'fishcrate') at = [x, y + 1];
        el.r3d = null; // ohne 3D: so zeichnet die 2D-Ansicht von vorn
        el.state = {
          ...el.state,
          openGates: ['eis'],
          sleeping: false,
          wokeAt: -100,
          player: { x: at[0], y: at[1], dir: 's' },
        };
        el.lift();
      }, where);
    const boxes = () =>
      game.evaluate((node) => {
        const later = (node as unknown as Game).renderer.later;
        return {
          see: later.filter((b) => b[8] === 'see').length,
          crate: later.filter((b) => b[6] === '#7d6a55').length,
        };
      });
    await look('bed');
    await render(page);
    expect((await boxes()).see).toBeGreaterThan(20); // das Iglu aus Schneeblöcken, nicht nur ein Block
    await look('fishcrate');
    await render(page);
    expect((await boxes()).crate).toBeGreaterThan(4); // Fischkiste aus Treibholz
    // Bei reduzierter Bewegung zuckt keine Flosse: Über gut 4 s (länger als der Abstand zweier Zuckungen) steht jede
    // Schwanzflosse genau 0,3 über dem Boden ihrer Kiste
    const fins = () =>
      game.evaluate((node) =>
        (node as unknown as Game).renderer.later
          .filter((b) => b[3] === 0.06 && b[4] === 0.1 && b[5] === 0.24)
          .map((b) => Math.round(((b[2] as number) % 1) * 1000)),
      );
    for (let i = 0; i < 8; i++) {
      const lifts = await fins();
      expect(lifts.length).toBeGreaterThan(0);
      expect(new Set(lifts)).toEqual(new Set([300]));
      await render(page, 550 / FRAME_MS);
    }
    // Ganz hinten am Talende, gut 100 Felder hinter dem Schneebett, zeichnet auch die 2D-Ansicht die Plattform des
    // Eis-Portals: schlafend ohne Gold, wach mit Gold-Rahmen (die Plattform im Ring am Bett ist weit außer Sicht)
    await page.evaluate(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const fill = Object.getOwnPropertyDescriptor(proto, 'fillStyle')!;
      const seen = new Set<string>();
      (window as unknown as { fills: Set<string> }).fills = seen;
      Object.defineProperty(proto, 'fillStyle', {
        ...fill,
        set(v: string | CanvasGradient | CanvasPattern) {
          if (typeof v === 'string') seen.add(v.toLowerCase());
          fill.set!.call(this, v);
        },
      });
    });
    const valleyEnd = (awake: boolean) =>
      game.evaluate((node, awake) => {
        type EndGame = Game & {
          world: {
            gates: Map<string, { out: [number, number] }>;
            portals: Map<string, { gate: [number, number] }>;
          };
          state: { portals: string[] };
        };
        const el = node as unknown as EndGame;
        const [gx, gy] = el.world.portals.get('eiskessel')!.gate;
        const [bx, by] = el.world.homes.eis.bed;
        const out = el.world.gates.get('eis')!.out;
        el.state = {
          ...el.state,
          player: { x: gx - out[0] * 3, y: gy - out[1] * 3, dir: 's' },
          portals: awake ? ['eiskessel'] : [],
        };
        el.lift();
        (window as unknown as { fills: Set<string> }).fills.clear();
        return Math.hypot(gx - bx, gy - by);
      }, awake);
    const gold = () =>
      page.evaluate(() => {
        const seen = (window as unknown as { fills: Set<string> }).fills;
        return seen.has('#f0a531') || seen.has('#b46a0c'); // GOLD.top, GOLD.side (mitwachsen-portals.ts)
      });
    expect(await valleyEnd(false)).toBeGreaterThan(100);
    await render(page);
    expect(await gold()).toBe(false);
    await valleyEnd(true);
    await render(page);
    expect(await gold()).toBe(true);
    expect(errors).toEqual([]);
  });

  test(
    'Spiel: Eine gelöschte Welt kommt nicht zurück, während die nächste auf ihr Welt-Paket wartet',
    { tag: '@3d' },
    async ({ page }) => {
      const errors = watchErrors(page);
      // Das Paket der Eis-Welt hängt im Netz, bis der Test es freigibt
      let release = () => {};
      const held = new Promise<void>((done) => (release = done));
      await page.route(/\/welt-eis\.[\w-]+\.js$/, async (route) => {
        await held;
        await route.continue();
      });
      const game = await openGame(page, { clock: true });
      await expectView(page);
      type Game = {
        saved: { id: string };
        state: { openGates: string[] };
        opening: string;
        live: string;
        packs: { get(id: string): unknown; waitMs: number };
        world: { spotsOf(realm: string): unknown[] };
        save(): void;
        apply(cmd: { type: 'tick' }): void;
        removeWorld(button: HTMLElement, id: string): Promise<void>;
      };
      const index = () =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem('larmic.games.index') ?? '{}') as {
              current: string;
              worlds: { id: string }[];
            },
        );
      // Welt A mit offenem Eistor (braucht das Paket), dann eine neue Welt B anlegen: Sie braucht es nicht und öffnet sofort
      const a = await game.evaluate((node) => {
        const el = node as unknown as Game;
        el.state = { ...el.state, openGates: ['eis'] };
        el.save();
        return el.saved.id;
      });
      await page.locator('.mw-settings [data-act="new"]').evaluate((b) => (b as HTMLElement).click());
      await expect.poll(() => game.evaluate((el) => (el as unknown as Game).live)).not.toBe(a);
      const b = await game.evaluate((el) => (el as unknown as Game).saved.id);
      expect((await index()).worlds.map((w) => w.id).sort()).toEqual([a, b].sort());
      // B löschen (bestätigt): A öffnet und wartet auf das hängende Paket, B ruht. Der Start wartet sonst höchstens
      // PACK_WAIT_MS und öffnete A ohne Paket; hier wartet er, bis der Test das Paket freigibt, auch auf langsamen Rechnern
      await game.evaluate((node, id) => {
        const el = node as unknown as Game;
        el.packs.waitMs = 10 * 60_000;
        const button = document.createElement('button');
        button.dataset.armed = '1'; // zweiter Klick der Rückfrage
        void el.removeWorld(button, id);
      }, b);
      await expect.poll(() => game.evaluate((el) => (el as unknown as Game).opening)).toBe(a);
      // Speichern in dieser Zeit (Seite verlassen, Takt, Menü) bringt B nicht zurück; in einem Zug geprüft
      const waiting = await game.evaluate((node) => {
        const el = node as unknown as Game;
        el.save();
        window.dispatchEvent(new Event('pagehide'));
        document.dispatchEvent(new Event('visibilitychange'));
        for (let i = 0; i < 10; i++) el.apply({ type: 'tick' });
        const index = JSON.parse(localStorage.getItem('larmic.games.index') ?? '{}') as unknown;
        return { live: el.live, index };
      });
      // A wartet noch, B ist weg
      expect(waiting).toMatchObject({ live: b, index: { current: a, worlds: [{ id: a }] } });
      // Das Paket kommt an: A steht mit Kessel, B bleibt weg
      release();
      await expect.poll(() => game.evaluate((el) => (el as unknown as Game).live)).toBe(a);
      await expect
        .poll(() => game.evaluate((el) => (el as unknown as Game).world.spotsOf('eis').length > 0))
        .toBe(true);
      await view3d(page, 'eis'); // in 3D zeichnet die gewechselte Welt samt dem 3D-Teil des Pakets
      expect((await index()).worlds.map((w) => w.id)).toEqual([a]);
      expect(await game.evaluate((el) => (el as unknown as Game).state.openGates)).toEqual(['eis']);
      expect(errors).toEqual([]);
    },
  );
});

// Spielstufe je Welt (#234 P2): Hochstellen nur mit Sperre aus 3 s Halten, Rechnen und Bestätigen, herunter frei.
// Mit Test-Uhr: `holdLock` stellt sie beim Halten 3 s vor, der Ring füllt sich ohne Warten auf Uhrzeit
test('Menü für Eltern: Spielstufe – ohne Halten und Rechnen ändert ein Klick nichts, herunter geht frei', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  const three = menu.getByRole('button', { name: /^ab 3/ });
  const four = menu.getByRole('button', { name: /^ab 4/ });
  const lock = menu.locator('.mw-lock');
  const ageOf = () =>
    page.evaluate(() => {
      const id = (JSON.parse(localStorage.getItem('larmic.games.index') ?? '{}') as { current?: string }).current;
      return (JSON.parse(localStorage.getItem(`larmic.games.world.${id}`) ?? '{}') as { age?: number }).age;
    });
  await expect(three).toHaveAttribute('aria-pressed', 'true');
  await expect(menu.getByRole('button', { name: /^ab 5/ })).toBeDisabled();
  await expect(lock).toBeHidden();
  // die Liste der Orte (#255 K1): alle Geheimorte in der Reihe der Tür-Kette, ohne Schalter jeder „(noch im Bau)“; die
  // Pyramide ist seit #234 P11 freigeschaltet und steht ohne
  await expect(menu.locator('.mw-places-title')).toHaveText(['Neu für Stufe 4:']);
  const places = menu.locator('[data-place]');
  expect(await places.evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.place))).toEqual(
    STAGE_PLACES.map((p) => p.id),
  );
  for (const p of STAGE_PLACES) {
    const soon = expect(menu.locator(`[data-place="${p.id}"] .mw-place-soon`), p.id);
    await (p.id === 'pyramide' ? soon.toBeHidden() : soon.toBeVisible());
  }
  // Ein Klick auf „ab 4“ öffnet nur die Sperre; ein kurzer Druck auf „Halten“ und „Abbrechen“ ändern nichts
  await four.click();
  await expect(lock).toBeVisible();
  await expect(lock).toContainText('Stufe 4 einstellen?');
  const hold = lock.getByRole('button', { name: 'Halten' });
  await hold.click();
  await expect(hold).toBeVisible(); // noch im ersten Schritt
  await lock.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(lock).toBeHidden();
  await expect(three).toHaveAttribute('aria-pressed', 'true');
  expect(await ageOf()).toBe(3);
  // Mit der Sperre: 3 s halten, rechnen, bestätigen
  await four.click();
  const sum = await holdLock(page, lock);
  const [a, b] = (await sum.innerText()).split('+').map((n) => Number(n.trim()));
  await lock.getByRole('button', { name: String(a! + b!), exact: true }).click();
  await expect(lock.locator('.mw-lock-wakes')).toHaveText(`3. ${wakesOf(4)}`); // ein Satz für alle Orte (#255 K1)
  await expect(lock).toContainText('Die Tür wacht nach dem nächsten Schlafen auf.');
  expect(await ageOf()).toBe(3); // erst „Einstellen“ stellt um
  await lock.getByRole('button', { name: 'Einstellen' }).click();
  await expect(four).toHaveAttribute('aria-pressed', 'true');
  await expect(lock).toBeHidden();
  await expect(four).toBeFocused(); // der Fokus bleibt im Menü, auf dem neuen Feld
  expect(await ageOf()).toBe(4);
  // Herunter geht frei, mit einem Klick
  await three.click();
  await expect(three).toHaveAttribute('aria-pressed', 'true');
  expect(await ageOf()).toBe(3);
  expect(errors).toEqual([]);
});

// Zwei Tests mit je einem Laden statt einem mit zweien: Jeder Schritt in der Seite wartet auf Bilder, und die zeichnet
// die Pipeline ohne Grafikkarte; zwei Ladevorgänge samt Menü sprengten dort die 30 s eines Tests
test('Menü für Eltern: Schalter „Kamera bewegen“ ist an und lässt sich umlegen, ohne neues Format des Spielstands', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  const motion = menu.getByRole('button', { name: /^Kamera bewegen/ });
  const sound = menu.getByRole('button', { name: /^Ton ist/ });
  // Ohne Eintrag im Speicher ist er an, neben dem Ton
  await expect(motion).toHaveText('Kamera bewegen: an');
  await expect(motion).toHaveAttribute('aria-pressed', 'true');
  await motion.click();
  await expect(motion).toHaveText('Kamera bewegen: aus');
  await expect(motion).toHaveAttribute('aria-pressed', 'false');
  await expect(sound).toHaveAttribute('aria-pressed', 'true'); // der Ton bleibt, wie er war
  // Gespeichert unter eigenem Schlüssel, kein neues Format des Spielstands: Die Welt speichert ihn nicht
  const stored = await page.evaluate(() => ({
    calm: localStorage.getItem('larmic.games.calm'),
    worlds: Object.keys(localStorage)
      .filter((k) => k.startsWith('larmic.games.world.'))
      .map((k) => localStorage.getItem(k) ?? ''),
  }));
  expect(stored.calm).toBe('1');
  expect(stored.worlds.some((w) => w.includes('calm'))).toBe(false);
  expect(errors).toEqual([]);
});

test('Menü für Eltern: Schalter „Kamera bewegen“ bleibt nach dem Neuladen aus und lässt sich wieder anlegen', async ({
  page,
}) => {
  const errors = watchErrors(page);
  // Wie nach dem Umlegen im Test davor und neu geladen: Der Speicher sagt „aus“
  await page.addInitScript(() => localStorage.setItem('larmic.games.calm', '1'));
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  const motion = menu.getByRole('button', { name: /^Kamera bewegen/ });
  await expect(motion).toHaveText('Kamera bewegen: aus');
  await expect(motion).toHaveAttribute('aria-pressed', 'false');
  await motion.click(); // wieder an
  await expect(motion).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('larmic.games.calm'))).toBe('0');
  expect(errors).toEqual([]);
});

// Seit #234 P11 (Pyramide freigeschaltet) gibt es einen Innenraum: Der Schalter heißt „Dunkle Orte hell“ (#255 K1),
// gedrückt heißt hell; dieselbe Einstellung unter demselben Schlüssel wie vorher „Höhle dunkel“
test('Menü für Eltern: Schalter „Dunkle Orte hell“ ist aus und lässt sich umlegen, ohne neues Format des Spielstands', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  const cave = menu.getByRole('button', { name: /^Dunkle Orte hell/ });
  const motion = menu.getByRole('button', { name: /^Kamera bewegen/ });
  // Ohne Eintrag im Speicher ist die Höhle dunkel, neben „Kamera bewegen“; die Spielfläche weiß es für die Maske
  await expect(cave).toHaveText('Dunkle Orte hell: aus');
  await expect(cave).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('larmic-mitwachsen')).toHaveAttribute('data-cave', '0');
  await cave.click();
  await expect(cave).toHaveText('Dunkle Orte hell: an');
  await expect(cave).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('larmic-mitwachsen')).toHaveAttribute('data-cave', '1');
  await expect(motion).toHaveAttribute('aria-pressed', 'true'); // die Kamera bleibt, wie sie war
  // Gespeichert unter eigenem Schlüssel, kein neues Format des Spielstands: Die Welt speichert ihn nicht
  const stored = await page.evaluate(() => ({
    cave: localStorage.getItem('larmic.games.cave'),
    calm: localStorage.getItem('larmic.games.calm'),
    worlds: Object.keys(localStorage)
      .filter((k) => k.startsWith('larmic.games.world.'))
      .map((k) => localStorage.getItem(k) ?? ''),
  }));
  expect(stored.cave).toBe('1');
  expect(stored.calm).toBeNull();
  expect(stored.worlds.some((w) => w.includes('cave'))).toBe(false);
  expect(errors).toEqual([]);
});

test('Menü für Eltern: Schalter „Dunkle Orte hell“ bleibt nach dem Neuladen an und lässt sich wieder umlegen', async ({
  page,
}) => {
  const errors = watchErrors(page);
  // Wie nach dem Umlegen im Test davor und neu geladen: Der Speicher sagt „Höhle hell“
  await page.addInitScript(() => localStorage.setItem('larmic.games.cave', '1'));
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  const cave = menu.getByRole('button', { name: /^Dunkle Orte hell/ });
  await expect(cave).toHaveText('Dunkle Orte hell: an');
  await expect(cave).toHaveAttribute('aria-pressed', 'true');
  await cave.click(); // wieder dunkel
  await expect(cave).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('larmic-mitwachsen')).toHaveAttribute('data-cave', '0');
  expect(await page.evaluate(() => localStorage.getItem('larmic.games.cave'))).toBe('0');
  expect(errors).toEqual([]);
});

// Elternschalter „Feine Wände drinnen“ (#234 P6, Rückfall „einfache Wände“ aus P1): Bis zum Freischalten der Pyramide
// (#234 P11) war er im Menü des Kinds nicht zu sehen; seitdem gibt es einen Innenraum, er steht immer da. Mit Innenraum (`?entwickler=sand&innen=1`) ist er an, ein Klick
// legt ihn um (Etikett, `aria-pressed`, `data-walls="einfach"` an der Spielfläche für die Ansicht drinnen), ein zweiter
// wieder zurück; mit dem Entwickler-Schalter landet nichts im Speicher (den Schlüssel prüft mitwachsen-menu-walls.test.ts). Welche Wände die Ansicht drinnen dann zeigt, prüft der Test der
// Ansicht drinnen (oben, „Ansicht drinnen über der Schulter“)
test('Menü für Eltern: seit dem Freischalten der Pyramide der Schalter „Feine Wände drinnen“ auch ohne Entwickler-Schalter', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await openGame(page, { clock: true });
  const menu = await openMenu(page);
  await expect(menu.getByRole('button', { name: 'Feine Wände drinnen: an' })).toBeVisible();
  await expect(menu.getByRole('button', { name: /^Dunkle Orte hell/ })).toBeVisible();
  await expect(menu.getByRole('button', { name: /^Höhle dunkel/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Menü für Eltern: Schalter „Feine Wände drinnen“ mit Innenraum an, umgelegt einfache Wände', async ({ page }) => {
  const errors = watchErrors(page);
  await openGame(page, { clock: true, dev: 'sand&innen=1' });
  const menu = await openMenu(page);
  const walls = menu.getByRole('button', { name: /^Feine Wände drinnen/ });
  const host = page.locator('larmic-mitwachsen');
  await expect(walls).toBeVisible();
  await expect(walls).toHaveText('Feine Wände drinnen: an');
  await expect(walls).toHaveAttribute('aria-pressed', 'true');
  await expect(host).toHaveAttribute('data-walls', 'fein');
  await walls.click();
  await expect(walls).toHaveText('Feine Wände drinnen: aus');
  await expect(walls).toHaveAttribute('aria-pressed', 'false');
  await expect(host).toHaveAttribute('data-walls', 'einfach');
  await walls.click();
  await expect(walls).toHaveText('Feine Wände drinnen: an');
  await expect(walls).toHaveAttribute('aria-pressed', 'true');
  await expect(host).toHaveAttribute('data-walls', 'fein');
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => localStorage.getItem('larmic.games.walls'))).toBeNull();
  expect(errors).toEqual([]);
});

// Elternschalter „Hinweis-Rufe“ (#122): an ohne Eintrag, umgelegt gespeichert wie der Ton; aus fliegt der Funkelfreund
// stumm voraus (kein Ruf, kein Zwitschern), alle anderen Töne bleiben. Nach dem Neuladen gilt der Speicher, schon bevor
// das Menü zum ersten Mal offen war (`calls()` in larmic-mitwachsen.ts liest ihn, solange `data-calls` fehlt)
test('Menü für Eltern: Schalter „Hinweis-Rufe“ ist an, lässt sich umlegen und bleibt nach dem Neuladen aus; aus fliegt der Funkelfreund stumm', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    state: { lure?: { friend?: { id: string } } };
    sfx: { score(notes: unknown[]): void };
    sight(e: { what: string }): void;
    told?: { what: string; notes: number }[];
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  /** je Ereignis des Hinführens mitschreiben, wie viele Töne es spielt; aufwachen, 20 s warten, ein Schritt */
  const lure = async (game: Locator) => {
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [score, sight] = [el.sfx.score.bind(el.sfx), el.sight.bind(el)];
      let notes = 0;
      el.told = [];
      el.sfx.score = (n) => {
        notes += n.length;
        score(n);
      };
      el.sight = (e) => {
        notes = 0;
        sight(e);
        el.told!.push({ what: e.what, notes });
      };
      el.apply({ type: 'move', dir: 's' });
    });
    await ticks(page, 230);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' }));
    await ticks(page, 10);
    return game.evaluate((node) => {
      const el = node as unknown as Game;
      return { friend: el.state.lure?.friend?.id, told: el.told ?? [] };
    });
  };
  const game = await openGame(page, { clock: true });
  const menu = await openMenu(page);
  const calls = menu.getByRole('button', { name: /^Hinweis-Rufe/ });
  const sound = menu.getByRole('button', { name: /^Ton ist/ });
  await expect(calls).toHaveText('Hinweis-Rufe: an');
  await expect(calls).toHaveAttribute('aria-pressed', 'true');
  await calls.click();
  await expect(calls).toHaveText('Hinweis-Rufe: aus');
  await expect(calls).toHaveAttribute('aria-pressed', 'false');
  await expect(game).toHaveAttribute('data-calls', '0');
  await expect(sound).toHaveAttribute('aria-pressed', 'true'); // der Ton bleibt an
  expect(await page.evaluate(() => localStorage.getItem('larmic.games.calls'))).toBe('0');
  await menu.getByRole('button', { name: 'Weiterspielen' }).click();
  const seen = await lure(game);
  expect(seen.friend).toBe('klangstein'); // der Freund fliegt voraus
  expect(seen.told.map((t) => t.what)).toContain('friend');
  expect(seen.told.filter((t) => t.notes > 0)).toEqual([]); // stumm: kein Ruf, kein Zwitschern
  // neu geladen, das Menü noch nie offen: Der Speicher sagt „aus“, der Freund fliegt wieder stumm voraus
  await reloadGame(page);
  await expect(game).not.toHaveAttribute('data-calls');
  const again = await lure(game);
  expect(again.friend).toBe('klangstein');
  expect(again.told.map((t) => t.what)).toContain('friend');
  expect(again.told.filter((t) => t.notes > 0)).toEqual([]);
  // und das Menü zeigt den Schalter aus
  const reopened = await openMenu(page);
  const after = reopened.getByRole('button', { name: /^Hinweis-Rufe/ });
  await expect(after).toHaveText('Hinweis-Rufe: aus');
  await expect(after).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

for (const mode of ['3D mit „Kamera bewegen: aus“', '2D mit reduzierter Bewegung'] as const)
  test(
    `Postkarte der Torfront (${mode}): nach 1 s auf der Torplatte oben die Front, herunter blendet sie aus`,
    {
      tag: mode.startsWith('3D') ? '@3d' : [],
    },
    async ({ page }) => {
      const three = mode.startsWith('3D');
      if (three)
        await page.addInitScript(() => localStorage.setItem('larmic.games.calm', '1')); // Elternschalter aus
      else await page.emulateMedia({ reducedMotion: 'reduce' });
      const errors = watchErrors(page);
      const game = await openGame(page, { clock: true });
      type Game = {
        world: { gates: Map<string, { mid: [number, number]; out: [number, number] }> };
        state: { player: { x: number; y: number; dir: string }; sleeping: boolean; wokeAt: number };
        r3d: unknown;
        lift(): void;
      };
      const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
      test.skip(three && !webgl, 'ohne WebGL keine 3D-Ansicht (2D: der Fall mit reduzierter Bewegung)');
      if (three) await expect(game).toHaveClass(/three/);
      // Tore im Norden zeigt die Kamera von Süden ohnehin von vorn: dort keine Postkarte
      const [front, north] = await game.evaluate((node) => {
        const gates = [...(node as unknown as Game).world.gates.entries()];
        return [gates.find(([, g]) => g.out[1] !== -1)![0], gates.find(([, g]) => g.out[1] === -1)?.[0]];
      });
      /** Die Figur wach vor das Tor `id`: `row` Reihen vor der Tür (2: mitten auf der Torplatte) */
      const stand = (row: number, id = front) =>
        game.evaluate(
          (node, [r, flat, gate]) => {
            const el = node as unknown as Game;
            if (flat) el.r3d = null; // ohne 3D: Die 2D-Ansicht zeichnet, auch die Postkarte
            const { mid, out } = el.world.gates.get(gate)!;
            const player = { x: mid[0] - r * out[0], y: mid[1] - r * out[1], dir: 'n' };
            el.state = { ...el.state, player, sleeping: false, wokeAt: -100 };
            el.lift();
          },
          [row, !three, id] as const,
        );
      const card = page.locator('canvas.mw-card');
      await expect(card).toHaveAttribute('aria-hidden', 'true');
      /** Ist die Postkarte an? Je Frage ein Bild weiter (die Postkarte lädt mit der ersten nach) */
      const on = async () => {
        await render(page);
        return card.evaluate((c) => c.classList.contains('on'));
      };
      /** Gut eine Sekunde dort stehen: Der Körper kommt an, dann zwei Bilder in großem Abstand (nur die Uhr zählt) */
      const linger = async () => {
        expect(await arrive(page)).toBe(true);
        await render(page, 2, 600);
      };
      await stand(4);
      await linger(); // länger als die Sekunde, nach der sie auf der Platte käme
      await expect(card).not.toHaveClass(/on/);
      await stand(2);
      await linger(); // gut 1 s auf der Torplatte
      await expect.poll(on).toBe(true);
      // Die Front ist gezeichnet: viele verschiedene Farben, nicht leer
      await expect
        .poll(async () => {
          await render(page);
          return card.evaluate((c) => {
            const cv = c as HTMLCanvasElement;
            const data = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
            const colors = new Set<number>();
            for (let i = 0; i < data.length; i += 16)
              if (data[i + 3]! > 0) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
            return colors.size;
          });
        })
        .toBeGreaterThan(8);
      // oben mittig, klein, nicht über dem Steuerkreuz
      const box = (await card.boundingBox())!;
      const view = page.viewportSize()!;
      expect(Math.abs(box.x + box.width / 2 - view.width / 2)).toBeLessThan(2);
      expect(box.width).toBeLessThanOrEqual(0.3 * view.width + 1);
      expect(box.y + box.height).toBeLessThan(view.height / 2);
      await expect(card).toHaveCSS('opacity', '1');
      // Auf dem schmalen Handy rückt sie unter die Karte oben rechts, nie darunter versteckt
      await page.setViewportSize({ width: 320, height: 640 });
      await expect
        .poll(async () => {
          await render(page);
          const [c, m] = [(await card.boundingBox())!, (await page.locator('canvas.mw-map').boundingBox())!];
          return c.y >= m.y + m.height || c.x + c.width <= m.x;
        })
        .toBe(true);
      await page.setViewportSize(view);
      await stand(3); // eine Reihe herunter in die Bucht
      await expect.poll(on).toBe(false);
      await expect(card).toHaveCSS('opacity', '0');
      if (north) {
        await stand(2, north); // auf der Platte eines Tors im Norden: keine Postkarte über dem echten Tor
        await linger(); // länger als die Sekunde, nach der sie sonst käme
        await expect(card).not.toHaveClass(/on/);
      }
      expect(errors).toEqual([]);
    },
  );

test(
  'Drehung zur Torfront (3D): Stehen auf der Platte schwenkt zur Front, Fächer auf der Karte, ein Pfeil blinzelt zurück',
  {
    tag: '@3d',
  },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
    test.skip(!webgl, 'ohne WebGL gibt es keine 3D-Ansicht (dort kommt die Postkarte, Test oben)');
    await expect(game).toHaveClass(/three/);
    // Gut 200 Bilder bis zum Ende, geprüft werden Kamera, Karte, Sonne und Schritt, nicht die Pixel: Gezeichnet wird
    // jedes zehnte (alle 0,5 s der Test-Uhr) und zum Schluss wieder jedes, sonst kostet allein das Software-WebGL 25–30 s
    await drawEvery(page, 10);
    type Game = {
      world: { gates: Map<string, { mid: [number, number]; out: [number, number] }> };
      state: { player: { x: number; y: number; dir: string }; sleeping: boolean; wokeAt: number };
      gl3d: { turn: { view: { yaw: number }; front: string | null } | null };
      lift(): void;
    };
    // ein Tor im Süden: Dort ist der Weg am weitesten (−155°), also blinzelt der erste Pfeil zurück
    const south = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [id, g] = [...el.world.gates.entries()].find(([, gate]) => gate.out[1] === 1)!;
      const player = { x: g.mid[0], y: g.mid[1] - 2, dir: 's' }; // mitten auf der Torplatte
      el.state = { ...el.state, player, sleeping: false, wokeAt: -100 };
      el.lift();
      return { id, y: player.y };
    });
    const yaw = () => game.evaluate((node) => (node as unknown as Game).gl3d.turn?.view.yaw ?? 0);
    const css = (name: string) => game.evaluate((node, n) => (node as HTMLElement).style.getPropertyValue(n), name);
    // nachgeladen, zur Front gebaut, dann weich hin: im Schnitt 40°/s, also gut 4 s bis −155° (Takte zählen die
    // Stehzeit, die Bilder drehen)
    await expect
      .poll(async () => {
        await render(page);
        return game.evaluate((node) => (node as unknown as Game).gl3d.turn?.front);
      })
      .toBe(south.id);
    await play(page, 5000);
    expect(await yaw()).toBeLessThan(-140);
    await expect(page.locator('canvas.mw-card')).not.toHaveClass(/on/); // mit Bewegung keine Postkarte
    expect(await css('--mw-fan')).toBe('1'); // die genordete Karte zeigt, wohin die Kamera schaut
    expect(Number.parseFloat(await css('--mw-look'))).toBeGreaterThan(140);
    // Schatten flimmern beim Pendeln nicht: Die Sonne pendelt nicht mit, und das Ziel der Schattenkamera liegt in jedem
    // Bild auf dem Raster der Schattenkarte, quer zum Licht in ganzen Pixeln (snapToShadowTexel im Lichtraum der
    // gedrehten Sonne); so verschiebt ein kleiner Kameraschritt die Schatten nur um ganze Pixel, also gleiche Pixel.
    // Erst wenn sie angekommen ist (bis dahin dreht die Sonne mit): Fortschritt 1, Winkel ohne Pendeln am Ziel
    const arrived = async () => {
      await play(page, 500);
      return game.evaluate((node) => {
        const st = (node as unknown as { gl3d: { turn: { st: { p: number; yaw: number } } | null } }).gl3d.turn?.st;
        return !!st && st.p === 1 && Math.abs(st.yaw + 155) < 0.05;
      });
    };
    await expect.poll(arrived).toBe(true);
    // 60 Bilder der Test-Uhr: Die Kamera pendelt, Sonne und Schatten bleiben
    const sway = await game.evaluate((node, ms) => {
      type V = { x: number; y: number; z: number };
      type Sun = { position: V; target: { position: V } };
      const el = node as unknown as Game & { gl3d: { sun: Sun }; frame(t: number): void };
      const clock = (window as unknown as { __MW_TEST: { ms: number } }).__MW_TEST;
      const texel = 36 / 2048; // SHADOW_TEXEL in mitwachsen-3d.ts
      const [yaws, dirs] = [[] as number[], [] as string[]];
      let off = 0;
      for (let i = 0; i < 60; i++) {
        clock.ms += ms;
        el.frame(performance.now());
        const { position: p, target } = el.gl3d.sun;
        const t = target.position;
        // Lichtraum wie Matrix4.lookAt(offset, 0, oben): z zur Sonne, x = oben × z, y = z × x
        const o = [p.x - t.x, p.y - t.y, p.z - t.z];
        const n = Math.hypot(...o);
        const z = o.map((c) => c / n) as [number, number, number];
        const xl = Math.hypot(z[2], z[0]);
        const x = [z[2] / xl, 0, -z[0] / xl];
        const y = [z[1] * x[2]! - z[2] * x[1]!, z[2] * x[0]! - z[0] * x[2]!, z[0] * x[1]! - z[1] * x[0]!];
        for (const a of [x, y]) {
          const v = (t.x * a[0]! + t.y * a[1]! + t.z * a[2]!) / texel;
          off = Math.max(off, Math.abs(v - Math.round(v)));
        }
        dirs.push(z.map((c) => c.toFixed(4)).join());
        yaws.push(el.gl3d.turn?.view.yaw ?? 0);
      }
      return { yaws, dirs, off };
    }, FRAME_MS);
    expect(Math.max(...sway.yaws) - Math.min(...sway.yaws)).toBeGreaterThan(0.05); // die Kamera bewegt sich
    expect(new Set(sway.dirs).size).toBe(1); // die Sonne nicht
    expect(sway.off).toBeLessThan(1e-3); // ganze Pixel der Schattenkarte
    // erster Pfeil: erst blinzeln (abdunkeln), dann läuft die Figur, die Pfeile bleiben, wie sie sind (↑ ist Norden).
    // Bild für Bild auf der Test-Uhr, bis sie gegangen ist (höchstens 2 s); zwischen den Bildern läuft der Schritt, den das
    // Blinzeln freigibt (queueMicrotask in mitwachsen-turn-3d.ts)
    const waited = await game.evaluate(
      async (node, [y, ms]) => {
        const el = node as unknown as Game & { frame(t: number): void };
        const clock = (window as unknown as { __MW_TEST: { ms: number } }).__MW_TEST;
        const t0 = performance.now();
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
        document.body.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp', bubbles: true }));
        for (let i = 0; i < 2000 / ms && el.state.player.y === y; i++) {
          clock.ms += ms;
          el.frame(performance.now());
          await Promise.resolve();
        }
        return el.state.player.y === y ? -1 : performance.now() - t0;
      },
      [south.y, FRAME_MS] as const,
    );
    expect(waited).toBeGreaterThanOrEqual(290); // der Schritt wartet aufs Blinzeln (300 ms), er geht nicht verloren
    expect(await game.evaluate((node) => (node as unknown as Game).state.player.y)).toBe(south.y - 1);
    expect(Math.abs(await yaw())).toBeLessThan(5);
    await drawEvery(page, 1);
    await render(page);
    expect(await css('--mw-fan')).toBe('0');
    expect(errors).toEqual([]);
  },
);

// ---------- Der Schlitten (Welt-Paket der Eis-Welt, Spec „Der Schlitten“) ----------

/** Körper eines Fahrzeugs in diesem Bild (`rides` der Komponente, aus `View2D.bodies`) */
type RideBody = { id: string; x: number; y: number; z: number };
/** Was die Schlitten-Tests an der Komponente nutzen */
type SledGame = {
  world: {
    homes: { eis: { bed: [number, number]; wake: [number, number][] } };
    cell(x: number, y: number): { solid: boolean; ground: string; h: number; gate?: string };
    realm(x: number, y: number): string;
  };
  state: {
    player: { x: number; y: number; dir: string };
    openGates: string[];
    portals: string[];
    sleeping: boolean;
    wokeAt: number;
    tick: number;
    rideDue: number;
    ride?: { phase: string };
    packs: Record<string, unknown> & { fahrt?: { schlitten?: { stage: string } } };
    animals: { id: string; species: string; realm: string; x: number; y: number }[];
    garden: { id: string; species: string }[];
  };
  saved: { id: string };
  rides: readonly RideBody[];
  r3d: { bodies: Map<string, unknown> } | null;
  save(): void;
  lift(): void;
  openWorld(id: string): Promise<void>;
  project(x: number, y: number, z: number): [number, number];
};
const SLED = 'ride:schlitten';

/**
 * Eistor offen, Eis-Portal wach, die Leiste der Eis-Welt voll (je Eis-Art ein Tier auf der Schneewiese), die Figur wach
 * neben dem Schneebett. `stage`: Der Schlitten ist schon da (sonst erscheint er erst, `DUE` Takte später)
 */
const iceAtHome = (game: Locator, stage?: 'bereit' | 'fest') =>
  game.evaluate((node, st) => {
    const el = node as unknown as SledGame;
    const species = [...new Set(el.state.animals.filter((a) => a.realm === 'eis').map((a) => a.species)), 'pinguin'];
    const garden = [...el.state.garden, ...species.map((s) => ({ id: `eis:${s}`, species: s }))];
    const [x, y] = el.world.homes.eis.wake.find(([wx, wy]) => !el.state.animals.some((a) => a.x === wx && a.y === wy))!;
    const packs = st ? { ...el.state.packs, fahrt: { schlitten: { stage: st } } } : el.state.packs;
    el.state = {
      ...el.state,
      openGates: ['eis'],
      portals: [...new Set([...el.state.portals, 'eiskessel'])],
      garden,
      packs,
      sleeping: false,
      wokeAt: -100,
      player: { x, y, dir: 's' },
    };
    el.lift();
  }, stage);

/** Stufe des Schlittens im Spielstand der Komponente */
const sledStage = (game: Locator) =>
  game.evaluate((el) => (el as unknown as SledGame).state.packs.fahrt?.schlitten?.stage ?? 'fehlt');

/**
 * Die Figur wach `gap` Felder neben den Sitz des Schlittens stellen (zuerst quer zur Strecke, sonst hinter ihn auf den
 * freien Platz; nie aufs Zugtier), auf freie, begehbare Felder, von denen sie Schritt für Schritt zum Sitz kommt. In
 * etwa einer von hundert Welten stehen auf beiden Seiten Kristalle oder Tannen (gemessen über 400 Seeds am 26.11.2026):
 * Seit dort kein Schuppen mehr steht (Issue 25), ist das Feld dahinter frei. Liefert die Pfeiltaste zum Sitz und die
 * zurück (null: kein Platz, dann scheitert der Test mit dem Seed)
 */
const besideSeat = (page: Page, game: Locator, gap: 1 | 2) =>
  render(page).then(() =>
    game.evaluate(
      (node, [n, id]) => {
        const el = node as unknown as SledGame;
        const seat = el.rides.find((r) => r.id === id);
        const pull = el.rides.find((r) => r.id === `${id}:rentier`);
        if (!seat || !pull) return null;
        const [sx, sy, px, py] = [seat.x, seat.y, pull.x, pull.y].map(Math.round) as [number, number, number, number];
        const stand = (x: number, y: number) => {
          const c = el.world.cell(x, y);
          if (c.gate) return el.state.openGates.includes(c.gate) ? 1 : null;
          return c.solid || ['water', 'lava', 'sky'].includes(c.ground) ? null : c.h;
        };
        const free = (x: number, y: number) =>
          stand(x, y) !== null && !el.state.animals.some((a) => a.x === x && a.y === y);
        const step = (fx: number, fy: number, tx: number, ty: number) => {
          const [a, b] = [stand(fx, fy), stand(tx, ty)];
          return a !== null && b !== null && b - a <= 1;
        };
        const keys: Record<string, string> = {
          '0,-1': 'ArrowUp',
          '0,1': 'ArrowDown',
          '-1,0': 'ArrowLeft',
          '1,0': 'ArrowRight',
        };
        const behind = ([dx, dy]: readonly [number, number]) => +(sx - dx === px && sy - dy === py);
        const around = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const;
        for (const [dx, dy] of [...around].sort((a, b) => behind(a) - behind(b))) {
          if (sx + dx === px && sy + dy === py) continue; // dort steht das Zugtier
          const cells = Array.from({ length: n }, (_, i) => [sx + dx * (i + 1), sy + dy * (i + 1)] as const);
          if (!cells.every(([x, y]) => free(x, y))) continue;
          const chain = [...cells].reverse().concat([[sx, sy] as const]);
          if (!chain.every((c, i) => i === 0 || step(...chain[i - 1]!, ...c))) continue;
          const [x, y] = cells.at(-1)!;
          el.state = { ...el.state, sleeping: false, wokeAt: -100, player: { x, y, dir: 's' } };
          el.lift();
          return { to: keys[`${-dx},${-dy}`]!, back: keys[`${dx},${dy}`]! };
        }
        return null;
      },
      [gap, SLED] as const,
    ),
  );

/**
 * Test-Uhr: fahren lassen, bis die Figur am Ziel ausgestiegen ist (eine Fahrt dauert seit #175 Aufgabe D4 so lange, wie
 * der Schlitten auf seinem Bogen braucht, 15–34 s, dazu 2 s bis zur Abfahrt und 1 s Aussteigen). Abfahrt und erste Strecke wie die Seite (Takt und Bild), danach Takte mit wenigen Bildern: Die
 * Fahrt läuft im Takt der Regeln, jedes Bild kostet in der Pipeline ohne Grafikkarte ein Vielfaches
 */
const rideToEnd = async (page: Page, game: Locator) => {
  await play(page, 3000);
  await expect
    .poll(async () => {
      await ticks(page, 50);
      await render(page, 2);
      return game.evaluate((el) => !!(el as unknown as SledGame).state.ride);
    })
    .toBe(false);
};

/** Ein Bild einer Fahrt: Lage und Kurs des Körpers mit der Figur, das Feld der Figur */
type RideSample = { x: number; y: number; yaw?: number; px: number; py: number };

/**
 * Fährt eine Fahrt Bild für Bild je zwei Takte (0,2 s) bis zum Aussteigen ab (#175 Aufgabe D4: Schlitten, Schneeraupe
 * und Rodelreifen auf dem gemeinsamen Bogen-Modul wie der Traktor; seit D5 die Rutschen, seit D6 Glitzi, Glitzerblase
 * und Trage-Wölkchen): Lage und Kurs des Körpers `id` und das
 * Feld der Figur je Bild. Er springt nie (höchstens `jump` Felder je 0,2 s), fährt wirklich, und unterwegs dreht er sich
 * in 3D immer stufenlos (`yaw`) und ohne Ruck: je Probe (vier Bilder zu 50 ms) höchstens die Grenze des Guards je Bild
 * mal vier (`MAX_TURN` 0,12 in mitwachsen-bogen-guard.test.ts), nur gezählt, wo er fährt
 */
async function sampleRide(page: Page, game: Locator, id: string, jump: number, max = 600): Promise<RideSample[]> {
  type El = {
    state: { ride?: unknown; player: { x: number; y: number } };
    rides: { id: string; x: number; y: number; yaw?: number }[];
  };
  const samples: RideSample[] = [];
  for (let i = 0; i < max; i++) {
    const now = await game.evaluate((node, id) => {
      const el = node as unknown as El;
      const b = el.rides.find((r) => r.id === id);
      if (!el.state.ride || !b) return null;
      return { x: b.x, y: b.y, yaw: b.yaw, px: el.state.player.x, py: el.state.player.y };
    }, id);
    if (!now) break;
    samples.push(now);
    await ticks(page, 2);
    await render(page);
  }
  const jumps = samples.slice(1).map((m, i) => Math.hypot(m.x - samples[i]!.x, m.y - samples[i]!.y));
  expect(Math.max(...jumps)).toBeLessThan(jump);
  const moving = samples.slice(1).flatMap((m, i) => (jumps[i]! > 0.05 ? [[samples[i]!, m] as const] : []));
  expect(moving.length).toBeGreaterThan(10); // er fährt wirklich
  if (test.info().project.name === '3d')
    expect(moving.filter(([a, b]) => a.yaw === undefined || b.yaw === undefined)).toEqual([]);
  const turns = moving
    .filter(([a, b]) => a.yaw !== undefined && b.yaw !== undefined)
    .map(([a, b]) => Math.abs(Math.atan2(Math.sin(b.yaw! - a.yaw!), Math.cos(b.yaw! - a.yaw!))));
  if (test.info().project.name === '3d') expect(turns.length).toBeGreaterThan(10);
  expect(Math.max(0, ...turns)).toBeLessThan(4 * 0.12);
  return samples;
}

/** Wo die Figur steht: Gegend und Abstand (Schachbrett) zum Sitz des Schlittens */
const whereRider = (page: Page, game: Locator) =>
  render(page).then(() =>
    game.evaluate((node, id) => {
      const el = node as unknown as SledGame;
      const { x, y } = el.state.player;
      const seat = el.rides.find((r) => r.id === id);
      const near = seat ? Math.max(Math.abs(Math.round(seat.x) - x), Math.abs(Math.round(seat.y) - y)) : -1;
      return { realm: el.world.realm(x, y), near };
    }, SLED),
  );

test('Spiel: Schlitten bringt heim – erscheint am Schneebett, Fest bei der ersten Fahrt auf seinem Bogen, zurück und mit Antippen, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const game = await openGame(page, { clock: true });
  await withIce(game);
  // Gespeichert wie nach vielen Abenden: Eistor offen, alle Eis-Tiere zu Hause, die Figur am Schneebett; die Welt öffnet neu
  await iceAtHome(game);
  await game.evaluate((node) => {
    const el = node as unknown as SledGame;
    el.save();
    return el.openWorld(el.saved.id);
  });
  expect(await sledStage(game)).toBe('fehlt');
  await page.keyboard.press('ArrowDown'); // aufwachen neben dem Schneebett
  // gut 2 s später trabt er herbei: Stufe `bereit`
  await expect
    .poll(async () => {
      await ticks(page, 10);
      return sledStage(game);
    })
    .toBe('bereit');
  await ticks(page, 20); // herbeigetrabt
  // Ein neuer Druck zum Sitz steigt ein; die Fahrt geht von selbst durch den Gang über die Lichtung (Festfahrt)
  const keys = await besideSeat(page, game, 1);
  expect(keys).not.toBeNull();
  await page.keyboard.press(keys!.to);
  expect(await game.evaluate((el) => (el as unknown as SledGame).state.ride?.phase)).toBe('seated');
  // die ganze Festfahrt Bild für Bild (#175 D4): auf dem Bogen ohne Sprung und Ruck (8 Felder je s: 1,6 je 0,2 s)
  await sampleRide(page, game, SLED, 1.8);
  await rideToEnd(page, game);
  // am Halt auf der Lichtung ausgestiegen, Fest gefeiert und sofort gespeichert
  const out = await whereRider(page, game);
  expect(out.realm).toBe('lichtung');
  expect(out.near).toBeGreaterThanOrEqual(0); // der Schlitten steht jetzt auch auf der Lichtung
  expect(out.near).toBeLessThanOrEqual(2);
  expect(await sledStage(game)).toBe('fest');
  const stored = await page.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith('larmic.games.world.'))
      .map(
        (k) =>
          (JSON.parse(localStorage.getItem(k)!) as { packs?: { fahrt?: { schlitten?: { stage: string } } } }).packs
            ?.fahrt?.schlitten?.stage,
      ),
  );
  expect(stored).toEqual(['fest']);
  // zurück in die Eis-Welt
  const back = await besideSeat(page, game, 1);
  expect(back).not.toBeNull();
  await page.keyboard.press(back!.to);
  expect(await game.evaluate((el) => !!(el as unknown as SledGame).state.ride)).toBe(true);
  await rideToEnd(page, game);
  const home = await whereRider(page, game);
  expect(home.realm).toBe('eis');
  expect(home.near).toBeLessThanOrEqual(2);
  // Antippen des Schlittens (ein Finger, wie auf dem Tablet) steigt ein
  await render(page, 4);
  const spot = await game.evaluate((node, id) => {
    const el = node as unknown as SledGame;
    const seat = el.rides.find((r) => r.id === id)!;
    return el.project(seat.x + 0.5, seat.y + 0.5, seat.z + 0.4);
  }, SLED);
  await page.locator('canvas.mw-canvas').click({ position: { x: spot[0], y: spot[1] } });
  expect(await game.evaluate((el) => (el as unknown as SledGame).state.ride?.phase)).toBe('seated');
  expect(errors).toEqual([]);
});

test('Spiel: Schlitten – ein gehaltener Pfeil stößt nur an, ein neuer Druck steigt ein, ein Pfeil weg steigt wieder aus', async ({
  page,
}) => {
  const errors = watchErrors(page);
  const game = await openGame(page, { clock: true });
  await withIce(game);
  await iceAtHome(game, 'bereit');
  const keys = await besideSeat(page, game, 2);
  expect(keys).not.toBeNull();
  const before = await game.evaluate((el) => (el as unknown as SledGame).state.tick);
  // gehalten: erst ein Schritt neben den Sitz, nach der Wartezeit drückt der Pfeil gegen ihn – kein Einsteigen
  await page.keyboard.down(keys!.to);
  await play(page, 1500);
  const held = await game.evaluate((node) => {
    const el = node as unknown as SledGame;
    return { ride: !!el.state.ride, nudged: el.state.rideDue };
  });
  await page.keyboard.up(keys!.to);
  expect(held.ride).toBe(false);
  expect(held.nudged).toBeGreaterThan(before); // angestoßen (Tür geht auf, Tuten), gedrosselt über `rideDue`
  // ein neuer Druck steigt ein
  await render(page, 6); // ein Schritt-Takt (260 ms) seit dem letzten Schritt
  await page.keyboard.press(keys!.to);
  await render(page, 6);
  expect(await game.evaluate((el) => (el as unknown as SledGame).state.ride?.phase)).toBe('seated');
  // in den 2 s vor der Abfahrt: ein Pfeil weg steigt wieder aus
  await page.keyboard.press(keys!.back);
  await render(page, 6);
  expect(await game.evaluate((el) => !!(el as unknown as SledGame).state.ride)).toBe(false);
  expect(errors).toEqual([]);
});

/**
 * Aufzeichnendes WebAudio (#354), vor dem ersten Skript der Seite: Das Spiel spielt gegen einen AudioContext, der jeden
 * Knoten aufzeichnet (Oszillator und Puffer-Quelle), mit Beginn und geplantem Ende in Sekunden und dem Ort im Code, der
 * ihn anlegte. Ohne `stop` endet ein Oszillator oder eine Schleife nie (unendlich), ein Puffer ohne Schleife mit seinem
 * Ende. Seine Uhr ist die Test-Uhr (`performance.now`), und ein Knoten meldet sein Ende (`onended`), sobald sie es
 * erreicht (`__MW_AUDIO()`): So zählt die Klangmaschine ihre Stimmen wie im Spiel, auch wenn der Test zehn Minuten in
 * einer Sekunde abspielt (ein echter AudioContext liefe in echter Zeit, und nach sechs Tönen bliebe das Spiel stumm)
 */
function hookAudio() {
  type Rec = { start: number; end: number; by: string; ended?: boolean; node: { onended: null | (() => void) } };
  const made: Rec[] = [];
  const now = () => performance.now() / 1000;
  /** Knoten, deren Ende die Uhr erreicht hat, melden es */
  const settle = () => {
    for (const r of made)
      if (!r.ended && r.end <= now()) {
        r.ended = true;
        r.node.onended?.();
      }
  };
  const w = window as unknown as { __MW_NODES: Rec[]; __MW_AUDIO: () => void };
  w.__MW_NODES = made;
  w.__MW_AUDIO = settle;
  const param = () => ({
    value: 1,
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
    setTargetAtTime: () => undefined,
    cancelScheduledValues: () => undefined,
  });
  const plain = () => ({ connect: <T>(d: T) => d, disconnect: () => undefined });
  class RecordingAudio {
    state = 'running';
    sampleRate = 8000;
    destination = plain();
    get currentTime() {
      return now();
    }
    source(stack: string) {
      const rec: Rec = { start: NaN, end: Infinity, by: stack.split('\n')[3]?.trim() ?? '', node: { onended: null } };
      const node = {
        ...plain(),
        type: 'sine',
        loop: false,
        buffer: null as { duration: number } | null,
        onended: null as null | (() => void),
        frequency: param(),
        detune: param(),
        start: (when = 0) => {
          rec.start = Math.max(when, now());
          if (node.buffer && !node.loop) rec.end = Math.min(rec.end, rec.start + node.buffer.duration);
          made.push(rec);
        },
        stop: (when = 0) => void (rec.end = Math.min(rec.end, Math.max(when, now()))),
        addEventListener: () => undefined,
      };
      rec.node = node;
      return node;
    }
    createOscillator() {
      return this.source(new Error().stack ?? '');
    }
    createBufferSource() {
      return this.source(new Error().stack ?? '');
    }
    createGain = () => ({ ...plain(), gain: param() });
    createBiquadFilter = () => ({ ...plain(), type: 'lowpass', frequency: param(), Q: param(), gain: param() });
    createDynamicsCompressor = () => ({ ...plain(), threshold: param(), ratio: param() });
    createBuffer = (_: number, length: number, rate: number) => ({
      duration: length / rate,
      getChannelData: () => new Float32Array(length),
    });
    resume = () => ((this.state = 'running'), Promise.resolve());
    suspend = () => ((this.state = 'suspended'), Promise.resolve());
    close = () => ((this.state = 'closed'), Promise.resolve());
  }
  Object.defineProperty(window, 'AudioContext', { value: RecordingAudio, configurable: true, writable: true });
}

/**
 * Länger klingt beim Stehen, Gehen und Fahren kein Knoten (#354; der Glockenton am Gang hat 1,1 s und Nachklang). Töne auf
 * eine Handlung dürfen länger sein (der Abzug in der Wüste, 2,6 s), enden aber geplant
 */
const LONGEST_S = 1.2;

/** Knoten, die der Haken (`hookAudio`) gesehen hat: wie viele, und die, die länger als `LONGEST_S` klingen */
const heardNodes = (page: Page) =>
  page.evaluate((longest) => {
    const made = (window as unknown as { __MW_NODES: { start: number; end: number; by: string }[] }).__MW_NODES;
    const long = made.filter((n) => !(n.end - n.start <= longest));
    return { count: made.length, long: long.map((n) => `${(n.end - n.start).toFixed(1)} s: ${n.by}`) };
  }, LONGEST_S);

/** Was der Ruhe-Test an der Komponente nutzt: Takt, Töne je Bild (`sounds`) und Wetter-Töne (`air`) */
type QuietGame = {
  state: { player: { x: number; y: number; dir?: string }; sleeping: boolean; tick: number; ride?: unknown };
  world: { realm(x: number, y: number): string };
  pace: { held(): unknown };
  sfx: { unlock(): void };
  apply(cmd: { type: 'tick'; held: unknown } | { type: 'move'; dir: string }): void;
  frame(t: number): void;
  sounds(t: number): void;
  paused(): boolean;
  air: { frame(world: unknown, state: unknown, quiet: boolean, reduced: boolean): { weather: { wind: number } } };
};

/**
 * Test-Uhr: `ms` Spielzeit mit allen Tönen wie die Seite (#354): je Takt (0,1 s) die Regeln samt ihren Tönen (`apply`),
 * je Bild (0,05 s) die Töne der Umgebung, der Nacht und des Wetters (`sounds`, `air.frame`), so wie `frame` sie spielt.
 * Gezeichnet wird nur alle 10 s ein ganzes Bild: Zehn Minuten Bild für Bild kosteten in der Pipeline Minuten, und das
 * Zeichnen spielt keinen Ton. `walk`: alle 2 s ein Schritt, hin und her zwischen zwei Feldern (in eine Richtung, in
 * der die Figur zwei Felder weit kommt). Wartet wie `ticks` auf Welt-Pakete, die noch laden
 */
const soundsFor = (game: Locator, ms: number, walk = false) =>
  game.evaluate(
    async (node, [total, frame, tick, pace, walking]) => {
      const el = node as unknown as QuietGame;
      const clock = (window as unknown as { __MW_TEST: { ms: number; idle(el: unknown): Promise<void> | null } })
        .__MW_TEST;
      el.sfx.unlock(); // der AudioContext entsteht wie nach der ersten Geste
      const move = (dir: string) => el.apply({ type: 'move', dir });
      const back: Record<string, string> = { n: 's', s: 'n', e: 'w', w: 'e' };
      if (el.state.sleeping) move('s'); // aufwachen (ein Druck), wie das Kind am Morgen
      let dir = '';
      if (walking) {
        const { x, y } = el.state.player;
        const realm = el.world.realm(x, y);
        for (const d of ['s', 'e', 'w', 'n']) {
          move(d);
          move(d);
          const moved = Math.abs(el.state.player.x - x) + Math.abs(el.state.player.y - y);
          const left = el.world.realm(el.state.player.x, el.state.player.y) !== realm;
          if (moved === 2 && !left && !el.state.sleeping) {
            dir = d;
            break;
          }
          // zurück an den Anfang, statt zurückzugehen (#255 X2b): Ein Zurückgehen liefe weiter, wenn der Weg hin
          // versperrt war, und durch eine Tür hinaus (im Riff liegt sie drinnen gleich südlich der Ankunft) führte es
          // nicht zurück
          el.state = { ...el.state, player: { ...el.state.player, x, y } };
        }
      }
      let steps = 0;
      for (let t = frame; t <= total; t += frame) {
        if (t % tick === 0) await clock.idle(el);
        clock.ms += frame;
        (window as unknown as { __MW_AUDIO: () => void }).__MW_AUDIO(); // was zu Ende geklungen hat, meldet sich
        if (dir && t % pace === 0) move(steps++ % 2 ? dir : back[dir]!);
        if (t % tick === 0) el.apply({ type: 'tick', held: el.pace.held() });
        if (t % 10_000 === 0) el.frame(performance.now());
        else {
          el.sounds(performance.now());
          el.air.frame(el.world, el.state, el.paused(), false);
        }
      }
      await clock.idle(el);
      return { realm: el.world.realm(el.state.player.x, el.state.player.y), awake: !el.state.sleeping, dir };
    },
    [ms, FRAME_MS, TICK_MS, 2000, walk] as const,
  );

/** Zehn Minuten Spielzeit (ms) */
const TEN_MINUTES = 600_000;

/**
 * Die Eis-Welt wie beim Kind (#354): Eistor offen, alle Eis-Tiere samt Pinguin zu Hause (erst dann weht Pustewind), der
 * Schlitten bereit, die Figur wach neben dem Schneebett; der Tag steht eine Minute vor dem ersten Abschnitt mit
 * Pustewind (gefunden über die Wetter-Töne der Komponente), damit die zehn Minuten einen ganzen Abschnitt Wind enthalten
 */
async function windyIce(game: Locator) {
  await withIce(game);
  await iceAtHome(game, 'bereit');
  return game.evaluate((node, block) => {
    type El = QuietGame & {
      state: { dayStart: number; calm: number };
      lift(): void;
    };
    const el = node as unknown as El;
    const at = (b: number) => ({ ...el.state, calm: -1, tick: el.state.dayStart + b * block - 600 });
    let b = 1;
    while (b < 80 && el.air.frame(el.world, { ...at(b), tick: at(b).tick + 1000 }, true, false).weather.wind < 1) b++;
    el.state = at(b);
    el.lift();
    return b < 80;
  }, BLOCK);
}

test('Spiel: kein Dauerton (#354): zehn Minuten in der Eis-Welt durch den Pustewind, stehend und gehend – kein Knoten klingt länger als 1,2 s', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.addInitScript(hookAudio);
  const game = await openGame(page, { clock: true });
  expect(await windyIce(game)).toBe(true);
  const still = await soundsFor(game, TEN_MINUTES);
  expect(still).toEqual({ realm: 'eis', awake: true, dir: '' });
  const idle = await heardNodes(page);
  expect(idle.count).toBeGreaterThan(0); // es klingt etwas: das Windspiel an der Spitze der Böen
  expect(idle.long).toEqual([]);
  // derselbe Abschnitt noch einmal, hin und her gehend (Knirschen im Schnee)
  expect(await windyIce(game)).toBe(true);
  const walked = await soundsFor(game, TEN_MINUTES, true);
  expect(walked.realm).toBe('eis');
  expect(walked.dir).not.toBe('');
  const both = await heardNodes(page);
  expect(both.count).toBeGreaterThan(idle.count + 100); // je Schritt ein Knirschen
  expect(both.long).toEqual([]);
  expect(errors).toEqual([]);
});

test('Spiel: kein Dauerton (#354): mit dem Schlitten aus der Eis-Welt im Pustewind heim und zurück – kein Knoten klingt länger als 1,2 s', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await page.addInitScript(hookAudio);
  const game = await openGame(page, { clock: true });
  expect(await windyIce(game)).toBe(true);
  await soundsFor(game, 70_000); // in den Wind hinein
  for (const to of ['lichtung', 'eis']) {
    const keys = await besideSeat(page, game, 1);
    expect(keys).not.toBeNull();
    await page.keyboard.press(keys!.to);
    expect(await game.evaluate((el) => !!(el as unknown as SledGame).state.ride)).toBe(true);
    // fahren, bis ausgestiegen (eine Fahrt dauert höchstens gut 40 s)
    await soundsFor(game, 60_000);
    expect(await game.evaluate((el) => !!(el as unknown as SledGame).state.ride)).toBe(false);
    expect((await whereRider(page, game)).realm).toBe(to);
  }
  const heard = await heardNodes(page);
  expect(heard.count).toBeGreaterThan(0);
  expect(heard.long).toEqual([]);
  expect(errors).toEqual([]);
});

/** Welten mit Bett, für den Ruhe-Test (#354): Entwickler-Schalter, mit dem die Figur dort im Bett aufwacht */
const BED_WORLDS = ['lichtung', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'] as const;

for (const world of BED_WORLDS)
  test(`Spiel: kein Dauerton (#354): zehn Minuten am Bett (${world}), stehend und gehend – kein Knoten klingt länger als 1,2 s`, async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.addInitScript(hookAudio);
    const game = await openGame(page, { clock: true, dev: world === 'lichtung' ? '' : world });
    const still = await soundsFor(game, TEN_MINUTES);
    expect(still.realm).toBe(world);
    expect((await heardNodes(page)).long).toEqual([]);
    const walked = await soundsFor(game, TEN_MINUTES, true);
    expect(walked).toMatchObject({ realm: world, awake: true });
    expect(walked.dir).not.toBe('');
    const heard = await heardNodes(page);
    expect(heard.count).toBeGreaterThan(0); // Schritte klingen: Der Haken hört mit
    expect(heard.long).toEqual([]);
    expect(errors).toEqual([]);
  });

/**
 * Innenräume für den Ruhe-Test (#354): Entwickler-Schalter (`&innen=1`, wie die Tests der Innenräume), mit dem die Figur
 * drinnen im Bett aufwacht; Garten und Riff haben kein Bett drinnen, die Figur geht von ihrer Tür hinein (`porch`,
 * Richtung gegen `outward` der Tür: Der Grundriss der Wasserwelt liegt je Seed anders gedreht).
 * Dazu die Grubenbahn (`grube`): Funkel wartet an seinem Halt in der Grotte, die Figur wacht im Höhlenbett auf
 */
const INSIDE_WORLDS = [
  { dev: 'eis&innen=1', realm: 'eisgrotte' },
  { dev: 'sand&innen=1', realm: 'pyramide' },
  { dev: 'wald&innen=1', realm: 'biberbau' },
  { dev: 'lava&innen=1', realm: 'glutkueche' },
  { dev: 'wolken&innen=1', realm: 'wolkenschloss' },
  { dev: 'pilze&innen=1', realm: 'lichternetz' },
  { dev: 'hoehle&innen=1', realm: 'garten', porch: true },
  { dev: 'wasser&innen=1', realm: 'riff', porch: true }, // #255 X2b: kein Bett drinnen, vom Strand am Tauchsteg hinein
  { dev: 'grube', realm: 'hoehle' },
] as const;

for (const { dev, realm, ...way } of INSIDE_WORLDS)
  test(`Spiel: kein Dauerton (#354): zehn Minuten drinnen (${realm}, ${dev}), stehend und gehend – kein Knoten klingt länger als 1,2 s`, async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.addInitScript(hookAudio);
    const game = await openGame(page, { clock: true, dev });
    if ('porch' in way)
      await game.evaluate((node, id) => {
        type Way = { porch: [number, number][]; outward: 'n' | 's' | 'e' | 'w' };
        type El = QuietGame & { world: { insides: Map<string, Way> } };
        const el = node as unknown as El;
        if (el.state.sleeping) el.apply({ type: 'move', dir: 's' }); // aufwachen
        const way = el.world.insides.get(id)!;
        const [px, py] = way.porch[0]!;
        const dir = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[way.outward];
        el.state = { ...el.state, player: { ...el.state.player, x: px, y: py, dir } };
        el.apply({ type: 'move', dir }); // gegen die wache Tür: hinein
      }, realm);
    const still = await soundsFor(game, TEN_MINUTES);
    expect(still.realm).toBe(realm);
    expect((await heardNodes(page)).long).toEqual([]);
    const walked = await soundsFor(game, TEN_MINUTES, true);
    expect(walked).toMatchObject({ realm, awake: true });
    expect(walked.dir).not.toBe('');
    const heard = await heardNodes(page);
    expect(heard.count).toBeGreaterThan(0); // Schritte klingen: Der Haken hört mit
    expect(heard.long).toEqual([]);
    expect(errors).toEqual([]);
  });

test(
  'Spiel: Schlitten wird gezeichnet (Laternenpfahl, Schlitten, Rentier; die Figur sitzt darin), ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    const game = await openGame(page, { clock: true });
    const webgl = await expectView(page);
    await withIce(game);
    await view3d(page, 'eis');
    await iceAtHome(game, 'bereit');
    const keys = await besideSeat(page, game, 1);
    expect(keys).not.toBeNull();
    // Geprüft wird die Szene, nicht die Pixel: in 3D nur jedes fünfte Bild an WebGL
    if (webgl) await drawEvery(page, 5);
    const shown = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as SledGame;
        const ids = [id, `${id}:rentier`, `${id}:laterne`];
        const has = (k: string) => (el.r3d ? el.r3d.bodies.has(k) : el.rides.some((r) => r.id === k));
        return { sled: ids.every(has), player: el.r3d ? el.r3d.bodies.has('player') : true };
      }, SLED);
    await expect
      .poll(async () => {
        await render(page);
        return shown();
      })
      .toEqual({ sled: true, player: true });
    await page.keyboard.press(keys!.to); // eingestiegen: Die Figur sitzt im Modell des Schlittens, kein eigener Körper
    await play(page, 3000); // los
    expect(await game.evaluate((el) => (el as unknown as SledGame).state.ride?.phase)).toMatch(/^(go|stop)$/);
    await render(page);
    expect(await shown()).toEqual({ sled: true, player: !webgl });
    if (webgl) await drawEvery(page, 1);
    await render(page);
    expect(errors).toEqual([]);
  },
);

// Das Grubenbähnchen Funkel per Entwickler-Schalter (`?entwickler=grube`, fester Seed 1; @3d, weil sein schmales Gleis
// und seine Wagen auch in 3D gezeichnet werden): Die Figur wacht im Höhlenbett auf, Funkel steht an seinem Halt; vom
// Bahnsteig aus eingestiegen fährt es eine ganze Runde (immer vorwärts, durch den Glitzergang, seit #175 D3 auf dem
// gebogenen Gleis wie der Traktor: Bild für Bild auf der Mittellinie, ohne Sprung und Ruck) und hält wieder am selben
// Halt, die Figur steigt auf den Bahnsteig aus, die erste Fahrt ist gemerkt. Gespeichert wird im Blick hinein nichts
test(
  'Spiel: Grubenbähnchen Funkel per Entwickler-Schalter: eine ganze Runde vom Bahnsteig zum Bahnsteig, speichert nichts, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ride?: string; stop?: string; lane?: { at?: number; spots?: [number, number][] } };
    type Game = {
      world: { seed: number; homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        packs: Record<string, unknown>;
        ride?: { id: string; pos: number };
      };
      rides: { id: string; x: number; y: number; seat?: true; yaw?: number }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'grube' });
    await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const boarded = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.hoehle!.bed;
      let seat: [number, number] | undefined;
      for (let y = by - 30; y <= by + 30 && !seat; y++)
        for (let x = bx - 30; x <= bx + 30 && !seat; x++) {
          const c = el.world.cell(x, y);
          if (c.ride === 'grube' && c.lane?.at === 5) seat = [x, y];
        }
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const [dir, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(seat![0] - dx, seat![1] - dy).stop === 'grube')!;
      el.state = { ...el.state, animals: [], player: { x: seat![0] - dx, y: seat![1] - dy, dir: 's' } };
      const parked = el.rides.filter((r) => r.id.startsWith('ride:grube:')).map((r) => r.id);
      el.apply({ type: 'move', dir, fresh: true });
      return { ride: el.state.ride?.id, parked };
    });
    expect(boarded.ride).toBe('grube');
    // die ganze Runde, Bild für Bild je zwei Takte (#175 D3): Der Sitzwagen liegt in jedem Bild auf der Mittellinie des
    // gebogenen schmalen Gleises (`Lane.spots`, daraus zeichnet es Schienen und Schwellen), springt nie (höchstens 1,8
    // Felder je 0,2 s, das Tempo ist 8 Felder je s), die Figur sitzt darin, und er dreht sich ohne Ruck
    const samples: { x: number; y: number; yaw?: number; off: number; seat: string[] }[] = [];
    for (let i = 0; i < 400; i++) {
      const now = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const car = el.rides.find((r) => r.id === 'ride:grube:seat');
        if (!el.state.ride || !car) return null;
        let off = Infinity;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            for (const [x, y] of el.world.cell(Math.round(car.x) + dx, Math.round(car.y) + dy).lane?.spots ?? [])
              off = Math.min(off, Math.hypot(x - car.x, y - car.y));
        return { x: car.x, y: car.y, yaw: car.yaw, off, seat: el.rides.filter((r) => r.seat).map((r) => r.id) };
      });
      if (!now) break;
      samples.push(now);
      await ticks(page, 2);
      await render(page);
    }
    expect(samples.length).toBeGreaterThan(100);
    expect(samples.slice(20, -20).every((m) => m.seat.join() === 'ride:grube:seat')).toBe(true);
    expect(Math.max(...samples.map((m) => m.off))).toBeLessThan(0.15);
    const jumps = samples.slice(1).map((m, i) => Math.hypot(m.x - samples[i]!.x, m.y - samples[i]!.y));
    expect(Math.max(...jumps)).toBeLessThan(1.8);
    expect(jumps.filter((d) => d > 0.05).length).toBeGreaterThan(60); // er fährt wirklich
    // ohne Ruck: unterwegs in 3D immer ein stufenloser Kurs (`yaw`), je Probe (0,2 s, vier Bilder zu 50 ms) höchstens die
    // Grenze des Guards je Bild mal vier (`MAX_TURN` 0,12 in mitwachsen-bogen-guard.test.ts), nur gezählt, wo er fährt
    const moving = samples.slice(1).flatMap((m, i) => (jumps[i]! > 0.05 ? [[samples[i]!, m] as const] : []));
    if (test.info().project.name === '3d')
      expect(moving.filter(([a, b]) => a.yaw === undefined || b.yaw === undefined)).toEqual([]);
    const turns = moving
      .filter(([a, b]) => a.yaw !== undefined && b.yaw !== undefined)
      .map(([a, b]) => Math.abs(Math.atan2(Math.sin(b.yaw! - a.yaw!), Math.cos(b.yaw! - a.yaw!))));
    if (test.info().project.name === '3d') expect(turns.length).toBeGreaterThan(60);
    expect(Math.max(0, ...turns)).toBeLessThan(4 * 0.12);
    for (let i = 0; i < 30; i++) {
      if (!(await game.evaluate((node) => !!(node as unknown as Game).state.ride))) break;
      await ticks(page, 10);
      await render(page, 1);
    }
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        ride: el.state.ride?.id ?? null,
        stop: el.world.cell(el.state.player.x, el.state.player.y).stop ?? null,
        grube: (el.state.packs.fahrt as { grube?: unknown }).grube,
      };
    });
    expect(done).toEqual({ ride: null, stop: 'grube', grube: { stage: 'bereit', gefahren: true } });
    expect(boarded.parked).toEqual(['ride:grube:loco', 'ride:grube:seat', 'ride:grube:rear']);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Spielorte in der Grotte (Issue 56, `?entwickler=hoehle`, fester Seed 1; @3d, weil Pilze, Türmchen und Zahlen-Kristalle
// auch in 3D gezeichnet werden und die 3D-Ansicht gewachsene Dinge neu baut): Die Figur weckt einen schlafenden
// Leuchtpilz (er bleibt wach und bekommt eine Lichtinsel), baut ein Kristalltürmchen in drei Stößen und lässt die
// Echo-Wand antworten. Über die Test-Uhr; im Blick hinein wird nichts gespeichert
test(
  'Spiel: Spielorte in der Grotte: Leuchtpilz wecken, Kristalltürmchen bauen, Echo-Wand, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { deco?: string | null; note?: number; solid?: boolean };
    type Save = { lit?: string[]; towers?: Record<string, number> };
    type Game = {
      world: { homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string }; animals: unknown[]; packs: { hoehle?: Save } };
      rides: { id: string; beacon?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'hoehle' });
    await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    /** Das nächste Ding dieser Art am Bett suchen, die Figur südlich davor stellen und `times`-mal hineinlaufen */
    const into = (deco: string, times: number) =>
      game.evaluate(
        (node, [kind, n]) => {
          const el = node as unknown as Game;
          const [bx, by] = el.world.homes.hoehle!.bed;
          let at: [number, number] | undefined;
          let count = 0;
          for (let y = by - 150; y <= by + 150; y++)
            for (let x = bx - 150; x <= bx + 150; x++) {
              if (el.world.cell(x, y).deco !== kind) continue;
              count++;
              if (!at || Math.hypot(x - bx, y - by) < Math.hypot(at[0] - bx, at[1] - by)) at = [x, y];
            }
          if (!at) return null;
          el.state = { ...el.state, animals: [], player: { x: at[0], y: at[1] + 1, dir: 'n' } };
          for (let i = 0; i < n; i++) el.apply({ type: 'move', dir: 'n', fresh: true });
          const p = el.state.player;
          return {
            key: `${at[0]},${at[1]}`,
            count,
            stayed: p.x === at[0] && p.y === at[1] + 1,
            save: el.state.packs.hoehle,
          };
        },
        [deco, times] as const,
      );
    const lights = () =>
      game.evaluate((node) => (node as unknown as Game).rides.filter((r) => r.id.startsWith('hoehle:licht:')).length);
    const shroom = await into('sleepshroom', 1);
    expect(shroom).toMatchObject({ count: 12, stayed: true });
    expect(shroom!.save?.lit).toEqual([shroom!.key]);
    await ticks(page, 3);
    await render(page, 2);
    expect(await lights()).toBe(1); // der wache Pilz hat seine Lichtinsel
    const tower = await into('crystalheap', 4); // drei Stufen, der vierte Stoß ändert nichts mehr
    expect(tower).toMatchObject({ count: 10, stayed: true });
    expect(tower!.save).toEqual({ v: 1, lit: [shroom!.key], towers: { [tower!.key]: 3 } });
    await ticks(page, 3);
    await render(page, 2);
    expect(await lights()).toBeGreaterThanOrEqual(1); // das fertige Türmchen leuchtet
    const echo = await into('echostone', 2);
    expect(echo).toMatchObject({ count: 1, stayed: true });
    expect(echo!.save).toEqual(tower!.save); // die Echo-Wand merkt sich nichts
    await ticks(page, 3);
    await render(page, 2);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Schneeraupe, die Rundfahrt der Eis-Welt (Issue 54, `?entwickler=eis`, fester Seed 3; @3d, weil Raupe und Runde auch in
// 3D gezeichnet werden und die Kamera ihr folgt): Seit #96 steht sie vom ersten Besuch an am Halt, ohne Vorspiel.
// Die Figur steigt ein, fährt einmal um das Tal, seit #175 D4 auf dem Bogen der Runde wie der Traktor (Bild für Bild
// ohne Sprung und Ruck), und steigt am selben Halt wieder aus. Alles über die Test-Uhr, gespeichert wird im Blick
// hinein nichts
test(
  'Spiel: Schneeraupe: am Halt einsteigen, eine Runde um das Tal, am selben Halt aussteigen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { stop?: string; ride?: string; solid?: boolean; deco?: string | null };
    type Game = {
      world: { seed: number; homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: unknown[];
        packs: Record<string, object>;
        ride?: { id: string; pos: number; phase: string };
      };
      rides: { id: string; key: string; x: number; y: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(3) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'eis' });
    await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(3);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    // erster Besuch: kein Eintrag der Raupe im Spielstand. Sie steht am Halt (seit #175 D4 auf dem Feld unter dem Bogen
    // ihrer Runde, höchstens eins neben dem Halt der Runde); daneben stellen
    const cat = () =>
      game.evaluate((node) => {
        const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:raupe');
        return b ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat } : null;
      });
    await render(page, 2);
    const at = (await cat())!;
    const halt = await game.evaluate(
      (node, [x, y]) => {
        const el = node as unknown as Game;
        if ((el.state.packs.fahrt as Record<string, unknown> | undefined)?.raupe) return null;
        let stop = false;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) stop ||= el.world.cell(x + dx, y + dy).stop === 'raupe';
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        const found = dirs.find(([, ax, ay]) => {
          const c = el.world.cell(x - ax, y - ay);
          return !c.solid && !c.ride && !c.deco;
        });
        if (!stop || !found) return null;
        const [dir, dx, dy] = found;
        el.state = { ...el.state, animals: [], player: { x: x - dx, y: y - dy, dir } };
        return { x, y, dir };
      },
      [at.x, at.y] as const,
    );
    expect(halt).not.toBeNull();
    // der goldene Tritt kommt, sobald die Fahr-Engine nachgeladen ist (die Figur steht nah am Halt)
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await cat();
      })
      .toMatchObject({ x: halt!.x, y: halt!.y, seat: false, key: expect.stringMatching(/:.10$/) });
    await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir, fresh: true }), halt!.dir);
    await render(page, 2);
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id)).toBe('raupe');
    // die ganze Runde Bild für Bild (#175 D4): auf dem Bogen ohne Sprung und Ruck (8 Felder je s), die Figur immer auf
    // der Runde oder höchstens zwei Felder daneben (die Felder unter dem Bogen), weit herum
    const samples = await sampleRide(page, game, 'ride:raupe', 1.8, 800);
    const off = await game.evaluate(
      (node, cells) => {
        const el = node as unknown as Game;
        return cells.filter(([x, y]) => {
          for (let dy = -2; dy <= 2; dy++)
            for (let dx = -2; dx <= 2; dx++) if (el.world.cell(x + dx, y + dy).ride === 'raupe') return false;
          return true;
        });
      },
      samples.map((m) => [m.px, m.py] as const),
    );
    expect(off).toEqual([]);
    expect(new Set(samples.map((m) => `${m.px},${m.py}`)).size).toBeGreaterThan(100); // eine lange Runde
    for (let i = 0; i < 20 && (await game.evaluate((node) => !!(node as unknown as Game).state.ride)); i++) {
      await ticks(page, 10);
      await render(page, 1);
    }
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const p = el.state.player;
      return { ride: el.state.ride?.id ?? null, on: el.world.cell(p.x, p.y).ride ?? null, x: p.x, y: p.y };
    });
    expect(done.ride).toBeNull();
    expect(done.on).toBeNull(); // neben der Runde ausgestiegen
    expect(Math.max(Math.abs(done.x - halt!.x), Math.abs(done.y - halt!.y))).toBeLessThanOrEqual(2); // am selben Halt
    await render(page, 2);
    expect(await cat()).toMatchObject({ x: halt!.x, y: halt!.y, seat: false });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Schleife mit Halten (#217 Aufgabe 7, Konzept W7): Bis die Dattelbahn der Wüste kommt (Aufgabe 8), fährt die neue Fahrart
// nur in der Probe: `?entwickler=eis&halte=raupe` gibt der Schneeraupe zwei weitere Halte bei einem und zwei Dritteln
// ihrer Runde (worlds/fahrt/mitwachsen-ride-probe.ts), fester Seed 3, @3d. Am ersten Halt einsteigen, Bild für Bild wie
// auf einem Tablet (60 Bilder je s, `smoothFrames`): sanft in den Halt bei einem Drittel, dort steht sie, sanft wieder an,
// sanft in den Halt bei zwei Dritteln; nie zurück, kein Ruck, kein Stillstand außer an den Halten. Dort das Fahrzeug
// antippen (echter Druck): Die Figur steigt am Halt aus, die Raupe bleibt dort stehen. Dort wieder einsteigen: Sie fährt
// sanft an, über das Ende der Runde hinaus. Gespeichert wird nichts
test(
  'Spiel: Schleife mit Halten (Probe an der Schneeraupe): sanft an jedem Halt, am Halt aussteigen und wieder einsteigen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { stop?: string; ride?: string; solid?: boolean; deco?: string | null };
    type Ride = { id: string; pos: number; phase: string; halt?: number; wrap?: true; stay?: { at: number } };
    type Game = {
      world: { seed: number; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: unknown[];
        ride?: Ride;
        stand?: Record<string, number>;
      };
      rides: { id: string; key: string; x: number; y: number; z: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean; tap?: true; ride?: string }): void;
      project(x: number, y: number, z: number): [number, number];
      r3d: unknown;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(3) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'eis&halte=raupe' });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(3);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const cat = () =>
      game.evaluate((node) => {
        const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:raupe');
        return b ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat } : null;
      });
    // neben die Raupe am ersten Halt stellen, ohne Tiere
    const besideCat = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === 'ride:raupe')!;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        const found = dirs.find(([, ax, ay]) => {
          const c = el.world.cell(x - ax, y - ay);
          return !c.solid && !c.ride && !c.deco;
        });
        if (!found) return null;
        const [dir, dx, dy] = found;
        el.state = { ...el.state, animals: [], player: { x: x - dx, y: y - dy, dir } };
        return { x, y, dir };
      });
    const home = await besideCat();
    expect(home).not.toBeNull();
    // die Fahr-Engine lädt nach (bis dahin schläft sie, `dozing`): dann lockt ihr goldener Tritt
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await cat();
      })
      .toMatchObject({ x: home!.x, y: home!.y, seat: false, key: expect.stringMatching(/:.10$/) });
    await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir, fresh: true }), home!.dir);
    const boarded = await game.evaluate((node) => (node as unknown as Game).state.ride ?? null);
    expect(boarded).toMatchObject({ id: 'raupe', halt: 0, pos: 0 });
    // Bild für Bild bis zum Halt bei zwei Dritteln (an ihm beginnt sie zu stehen)
    await drawEvery(page, 10);
    const frames = await smoothFrames(page, 'ride:raupe', 60 * 90, 2);
    const run = frames.filter((f) => f.phase === 'go');
    const d = run.slice(1).map((f, i) => Math.hypot(f.x - run[i]!.x, f.y - run[i]!.y));
    const from = d.findIndex((x) => x > 1e-6);
    let [still, jerk, back, slow] = [0, 0, 0, 0];
    const sorted = d.filter((x) => x > 1e-6).sort((a, b) => a - b);
    const usual = sorted[Math.floor(sorted.length / 2)] ?? 0;
    let [standing, slowRun] = [0, 0];
    for (let i = from; i < d.length; i++) {
      const stay = run[i]!.stay || run[i + 1]!.stay;
      standing = d[i]! < 1e-6 && !stay ? standing + 1 : 0;
      still = Math.max(still, standing);
      if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
      back = Math.max(back, (run[i]!.pos ?? 0) - (run[i + 1]!.pos ?? 0));
      // langsamer als halb so schnell vor dem Halt (die Einfahrt), gezählt bis zum ersten Bild am Halt
      slowRun = !stay && d[i]! < usual / 2 ? slowRun + 1 : stay ? slowRun : 0;
      if (run[i + 1]!.stay && !run[i]!.stay) [slow, slowRun] = [Math.max(slow, slowRun), 0];
    }
    const stays = run.filter((f, i) => f.stay && !run[i - 1]?.stay).length;
    expect(stays).toBe(2); // am Halt bei einem Drittel gestanden, am Halt bei zwei Dritteln angekommen
    expect(run.filter((f) => f.stay).length).toBeGreaterThan(150); // stand dort gut 3 s (60 Bilder je s)
    expect(back).toBeLessThanOrEqual(0); // nie zurück
    expect(still).toBeLessThanOrEqual(2); // kein Stillstand außer an den Halten
    expect(jerk).toBeLessThan(0.022); // kein Ruck, auch nicht in den Halt hinein und wieder hinaus (`MAX_JERK` im Guard)
    expect(slow).toBeGreaterThan(5); // sanft hinein
    expect(slow).toBeLessThanOrEqual(180); // höchstens 3 s langsamer als halb so schnell (`MAX_ARRIVE` im Guard)
    expect(frames.some((f) => f.swap)).toBe(false);
    // am Halt: das Bild holt auf, dann die Raupe antippen (ein echter Druck auf die Stelle, an der sie gezeichnet ist)
    await drawEvery(page, 1);
    await render(page, 6);
    const stop = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const b = el.rides.find((r) => r.id === 'ride:raupe')!;
      return { at: el.project(b.x + 0.5, b.y + 0.5, b.z + 0.4), x: Math.round(b.x), y: Math.round(b.y) };
    });
    expect(await game.evaluate((node) => !!(node as unknown as Game).state.ride?.stay)).toBe(true);
    await page.locator('canvas.mw-canvas').click({ position: { x: stop.at[0], y: stop.at[1] } });
    const off = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const { x, y } = el.state.player;
      return { ride: el.state.ride?.id ?? null, x, y, on: el.world.cell(x, y).ride ?? null, stand: el.state.stand };
    });
    expect(off.ride).toBeNull();
    expect(off.on).toBeNull(); // neben der Runde
    expect(Math.max(Math.abs(off.x - stop.x), Math.abs(off.y - stop.y))).toBeLessThanOrEqual(2);
    expect(off.stand?.raupe).toBeGreaterThan(0);
    await ticks(page, 3);
    await render(page, 2);
    expect(await cat()).toMatchObject({ x: stop.x, y: stop.y, seat: false }); // sie bleibt am Halt stehen
    // dort wieder einsteigen: einmal herum, über das Ende der Runde, sanft an
    await game.evaluate((node) =>
      (node as unknown as Game).apply({ type: 'move', dir: 's', fresh: true, tap: true, ride: 'raupe' }),
    );
    const again = await game.evaluate((node) => (node as unknown as Game).state.ride ?? null);
    expect(again).toMatchObject({ id: 'raupe', halt: off.stand!.raupe, wrap: true });
    await drawEvery(page, 10);
    const out = (await smoothFrames(page, 'ride:raupe', 60 * 6)).filter((f) => f.phase === 'go');
    const step = out.slice(1).map((f, i) => Math.hypot(f.x - out[i]!.x, f.y - out[i]!.y));
    const go = step.findIndex((x) => x > 1e-6);
    expect(go).toBeGreaterThanOrEqual(0);
    expect(step[go]!).toBeLessThan(usual / 2); // sanft an
    expect(Math.max(...step.slice(go + 1).map((x, i) => Math.abs(x - step[go + i]!)))).toBeLessThan(0.022);
    expect(out.every((f, i) => i === 0 || (f.pos ?? 0) >= (out[i - 1]!.pos ?? 0))).toBe(true);
    await drawEvery(page, 1);
    await render(page);
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Dattelbahn der Wüste (#217 Aufgabe 8): die erste Schleife mit Halten im echten Spiel, `?entwickler=sand` (bis Aufgabe 14
// nur mit dem Schalter), fester Seed 1, @3d. Die Figur steht auf der Bohle am Halt der Oase; sobald die Fahr-Engine da ist,
// hat der erste Bankwagen den goldenen Tritt. Einsteigen und Bild für Bild wie auf einem Tablet (60 Bilder je s,
// `smoothFrames`): sanft in den Halt an der Rutsche, dort 3 s stehen, sanft weiter und in den Halt auf dem Vorplatz; nie
// zurück, kein Ruck, kein Stillstand außer an den Halten, Einfahrt höchstens 3 s. Dort die Bahn antippen (echter Druck auf
// die Stelle, an der der Wagen der Figur gezeichnet ist): Die Figur steigt am Vorplatz aus, die Bahn bleibt dort. Wieder
// einsteigen und zurück: über das Ende der Runde sanft an, Bild für Bild bis in den Halt der Oase, dort aussteigen. Das
// Gleis liegt als Bohlen unter ihr; gespeichert wird nichts. Unterwegs gibt die 3D-Ansicht nur jedes 30. Bild an WebGL
// (`drawEvery`, wie beim Sandsegler; Lage und Regeln rechnet jedes Bild): Mit jedem 10. brauchte der Test in der Pipeline
// 16 bis 26 s von 30 s und riss sie auf langsamen Runnern (in Teil 3/3 der 3D-Tests seit dem 26.12.2026)
test(
  'Spiel: Dattelbahn fährt von der Oase zum Vorplatz und zurück, hält sanft an jedem Halt, aussteigen am Halt, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ride?: string; solid?: boolean; deco?: string | null; note?: number };
    type Ride = { id: string; pos: number; phase: string; halt?: number; wrap?: true; stay?: { at: number } };
    type Game = {
      world: { seed: number; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: unknown[];
        ride?: Ride;
        stand?: Record<string, number>;
        dozing?: string[];
      };
      rides: { id: string; key: string; x: number; y: number; z: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean; tap?: true; ride?: string }): void;
      project(x: number, y: number, z: number): [number, number];
      lift(): void;
      r3d: unknown;
    };
    const SEAT = 'ride:dattelbahn:seat';
    const game = await openGame(page, { clock: true, dev: 'sand', seed: 1 });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const train = () =>
      game.evaluate((node, id) => {
        const b = (node as unknown as Game).rides.find((r) => r.id === id);
        return b ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat } : null;
      }, SEAT);
    // auf die Bohle neben dem Wagen am Halt der Oase, zu ihm schauend, ohne Tiere
    const onBoard = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id);
        if (!b) return null;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        const found = dirs.find(([, ax, ay]) => el.world.cell(x - ax, y - ay).deco === 'dattelhalt');
        if (!found) return null;
        const [dir, dx, dy] = found;
        el.state = { ...el.state, animals: [], player: { x: x - dx, y: y - dy, dir } };
        el.lift();
        return { x, y, dir };
      }, SEAT);
    await expect.poll(async () => (await ticks(page, 1), await render(page), await train())).not.toBeNull();
    const home = await onBoard();
    expect(home).not.toBeNull();
    // das Gleis: Bohlen auf den Feldern der Runde (`Cell.ride`)
    expect(
      await game.evaluate((node, [x, y]) => (node as unknown as Game).world.cell(x!, y!).ride, [home!.x, home!.y]),
    ).toBe('dattelbahn');
    // die Fahr-Engine lädt nach (bis dahin schläft sie): dann lockt der goldene Tritt
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await train();
      })
      .toMatchObject({ x: home!.x, y: home!.y, seat: false, key: expect.stringMatching(/:.01$/) });
    await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir, fresh: true }), home!.dir);
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
      id: 'dattelbahn',
      halt: 0,
      pos: 0,
    });
    /** Bild für Bild bis zum `stays`-ten Halt unterwegs: Was nicht stimmt, und die Bilder */
    const leg = async (stays: number) => {
      await drawEvery(page, 30);
      const frames = await smoothFrames(page, SEAT, 60 * 90, stays);
      const run = frames.filter((f) => f.phase === 'go');
      const d = run.slice(1).map((f, i) => Math.hypot(f.x - run[i]!.x, f.y - run[i]!.y));
      const from = d.findIndex((x) => x > 1e-6);
      const sorted = d.filter((x) => x > 1e-6).sort((a, b) => a - b);
      const usual = sorted[Math.floor(sorted.length / 2)] ?? 0;
      let [still, jerk, back, slow, standing, slowRun] = [0, 0, 0, 0, 0, 0];
      for (let i = from; i < d.length; i++) {
        const stay = run[i]!.stay || run[i + 1]!.stay;
        standing = d[i]! < 1e-6 && !stay ? standing + 1 : 0;
        still = Math.max(still, standing);
        if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
        const [p, q] = [run[i]!.pos ?? 0, run[i + 1]!.pos ?? 0];
        if (q > p - 5) back = Math.max(back, p - q); // über das Ende der Runde springt der Fortschritt zurück auf 0
        slowRun = !stay && d[i]! < usual / 2 ? slowRun + 1 : stay ? slowRun : 0;
        if (run[i + 1]!.stay && !run[i]!.stay) [slow, slowRun] = [Math.max(slow, slowRun), 0];
      }
      await drawEvery(page, 1);
      await render(page, 6);
      return {
        stays: run.filter((f, i) => f.stay && !run[i - 1]?.stay).length,
        held: run.filter((f) => f.stay).length,
        back,
        still,
        jerk,
        slow,
        usual,
        swap: frames.some((f) => f.swap),
      };
    };
    // zur Rutsche (dort 3 s), weiter bis in den Halt auf dem Vorplatz
    const there = await leg(2);
    expect(there.stays).toBe(2);
    expect(there.held).toBeGreaterThan(150); // stand an der Rutsche gut 3 s (60 Bilder je s)
    expect(there.back).toBeLessThanOrEqual(0); // nie zurück
    expect(there.still).toBeLessThanOrEqual(2); // kein Stillstand außer an den Halten
    expect(there.jerk).toBeLessThan(0.022); // kein Ruck (`MAX_JERK` im Guard)
    expect(there.slow).toBeGreaterThan(5); // sanft hinein
    expect(there.slow).toBeLessThanOrEqual(180); // höchstens 3 s langsamer als halb so schnell (`MAX_ARRIVE`)
    expect(there.swap).toBe(false);
    // am Vorplatz: den Wagen antippen (ein echter Druck auf die Stelle, an der er gezeichnet ist)
    const tapTrain = async () => {
      const at = await game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id)!;
        return { at: el.project(b.x + 0.5, b.y + 0.5, b.z + 0.4), x: Math.round(b.x), y: Math.round(b.y) };
      }, SEAT);
      expect(await game.evaluate((node) => !!(node as unknown as Game).state.ride?.stay)).toBe(true);
      await page.locator('canvas.mw-canvas').click({ position: { x: at.at[0], y: at.at[1] } });
      const off = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        return { ride: el.state.ride?.id ?? null, x, y, on: el.world.cell(x, y).ride ?? null, stand: el.state.stand };
      });
      expect(off.ride).toBeNull();
      expect(off.on).toBeNull(); // neben dem Gleis
      expect(Math.max(Math.abs(off.x - at.x), Math.abs(off.y - at.y))).toBeLessThanOrEqual(2);
      await ticks(page, 3);
      await render(page, 2);
      expect(await train()).toMatchObject({ x: at.x, y: at.y, seat: false }); // sie bleibt am Halt stehen
      return off;
    };
    const vorplatz = await tapTrain();
    expect(vorplatz.stand?.dattelbahn).toBeGreaterThan(0);
    // ausgestiegen auf die Bohle des Vorplatzes (`Vehicle.exitAt`)
    expect(
      await game.evaluate(
        (node, [x, y]) => (node as unknown as Game).world.cell(x!, y!).deco,
        [vorplatz.x, vorplatz.y],
      ),
    ).toBe('dattelhalt');
    // wieder einsteigen und zurück zur Oase: über das Ende der Runde sanft an, bis in den Halt der Oase
    await game.evaluate((node) =>
      (node as unknown as Game).apply({ type: 'move', dir: 's', fresh: true, tap: true, ride: 'dattelbahn' }),
    );
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
      id: 'dattelbahn',
      halt: vorplatz.stand!.dattelbahn,
      wrap: true,
    });
    const back = await leg(1);
    expect(back.stays).toBe(1);
    expect(back.back).toBeLessThanOrEqual(0);
    expect(back.still).toBeLessThanOrEqual(2);
    expect(back.jerk).toBeLessThan(0.022);
    expect(back.slow).toBeGreaterThan(5);
    expect(back.slow).toBeLessThanOrEqual(180);
    const oase = await tapTrain();
    expect(oase.stand?.dattelbahn ?? 0).toBe(0); // am ersten Halt, an der Oase
    expect(Math.max(Math.abs(oase.x - home!.x), Math.abs(oase.y - home!.y))).toBeLessThanOrEqual(1); // auf ihrer Bohle
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Schneckenbahn des Pilzwalds (#352 F5): die Schleife mit Halten im echten Spiel, `?entwickler=pilze`, fester Seed 1 (wie
// die Dattelbahn, in 2D: Bild und Regeln sind dieselben, die Fahrt Bild für Bild prüft auch der Unit-Test). Die Figur
// steht auf dem Halteplatz am Pilzbett, daneben das Schild der Schneckenbahn; sobald die Fahr-Engine da ist, einsteigen
// mit einem Schritt auf den Sitz. Bild für Bild wie auf einem Tablet (60 Bilder je s, `smoothFrames`) bis in den Halt am
// Weltenpilz: nie zurück, kein Ruck, kein Stillstand außer am Halt. Dort Schnirkel antippen (echter Druck auf die
// Stelle, an der sie gezeichnet ist): Die Figur steigt auf den Halteplatz am Weltenpilz aus (`schneckeExit`), neben der
// Moosbahn; die Bahn mit dem zweiten Blatt bleibt dort stehen. Gespeichert wird nichts
test('Spiel: Schneckenbahn vom Pilzbett zum Weltenpilz, aussteigen mit einem Antippen, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Cell = { ride?: string; solid?: boolean };
  type Ride = { id: string; pos: number; phase: string; halt?: number; stay?: { at: number } };
  type Body = { id: string; key: string; x: number; y: number; z: number; seat?: true };
  type Game = {
    world: {
      seed: number;
      cell(x: number, y: number): Cell;
      realm(x: number, y: number): string;
      homes: { pilze: { wake: [number, number][] } };
    };
    state: {
      player: { x: number; y: number; dir: string };
      animals: unknown[];
      ride?: Ride;
      stand?: Record<string, number>;
      dozing?: string[];
    };
    rides: Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: boolean; tap?: true; ride?: string }): void;
    project(x: number, y: number, z: number): [number, number];
    lift(): void;
  };
  const SNAIL = 'ride:schneckenbahn';
  const game = await openGame(page, { clock: true, dev: 'pilze', seed: 1 });
  await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  await ticks(page, 5);
  // in den Pilzwald ans Bett, ohne Tiere: Dort stehen die Halteplätze der Bahn
  await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [x, y] = el.world.homes.pilze.wake[0]!;
    el.state = { ...el.state, animals: [], player: { x, y, dir: 's' } };
    el.lift();
  });
  await ticks(page, 1);
  await render(page, 2);
  const bodyOf = (id: string) =>
    game.evaluate((node, b) => {
      const r = (node as unknown as Game).rides.find((x) => x.id === b);
      return r ? { x: r.x, y: r.y, z: r.z, key: r.key, seat: !!r.seat } : null;
    }, id);
  const pad = await bodyOf('schneckenbahn:platz:pilzbett');
  expect(pad).not.toBeNull();
  // das Schild der Schneckenbahn gleich neben ihrem Halteplatz (Schnirkels Pendel am Vorplatz hat keins)
  const sign = await bodyOf('schneckenbahn:schild:pilzbett');
  expect(Math.hypot(sign!.x - pad!.x, sign!.y - pad!.y)).toBeLessThan(0.7);
  // auf den Halteplatz, zum Sitz auf der Moosbahn schauend
  const home = await game.evaluate(
    (node, [px, py]) => {
      const el = node as unknown as Game;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const found = dirs.find(([, dx, dy]) => el.world.cell(px! + dx, py! + dy).ride === 'schneckenbahn');
      if (!found) return null;
      const [dir] = found;
      el.state = { ...el.state, animals: [], player: { x: px!, y: py!, dir } };
      el.lift();
      return { x: px!, y: py!, dir };
    },
    [pad!.x, pad!.y],
  );
  expect(home).not.toBeNull();
  // die Fahr-Engine lädt nach (bis dahin schläft die Bahn)
  await expect
    .poll(async () => {
      await ticks(page, 1);
      await render(page);
      return await game.evaluate((node) => (node as unknown as Game).state.dozing?.includes('schneckenbahn') ?? false);
    })
    .toBe(false);
  expect(await bodyOf(SNAIL)).not.toBeNull();
  await game.evaluate((node, dir) => (node as unknown as Game).apply({ type: 'move', dir, fresh: true }), home!.dir);
  expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
    id: 'schneckenbahn',
    halt: 0,
    pos: 0,
  });
  // Bild für Bild bis in den Halt am Weltenpilz
  const frames = await smoothFrames(page, SNAIL, 60 * 60, 1);
  const run = frames.filter((f) => f.phase === 'go');
  const d = run.slice(1).map((f, i) => Math.hypot(f.x - run[i]!.x, f.y - run[i]!.y));
  const from = d.findIndex((x) => x > 1e-6);
  let [still, standing, jerk, back] = [0, 0, 0, 0];
  for (let i = from; i < d.length; i++) {
    const stay = run[i]!.stay || run[i + 1]!.stay;
    standing = d[i]! < 1e-6 && !stay ? standing + 1 : 0;
    still = Math.max(still, standing);
    if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
    back = Math.max(back, (run[i]!.pos ?? 0) - (run[i + 1]!.pos ?? 0));
  }
  expect(run.some((f) => f.stay)).toBe(true); // am Weltenpilz angekommen
  expect(back).toBeLessThanOrEqual(0); // nie zurück
  expect(still).toBeLessThanOrEqual(2); // kein Stillstand außer am Halt
  expect(jerk).toBeLessThan(0.022); // kein Ruck (`MAX_JERK` im Guard)
  expect(frames.some((f) => f.swap)).toBe(false);
  // am Weltenpilz: Schnirkel antippen (ein echter Druck auf die Stelle, an der sie gezeichnet ist)
  await render(page, 2);
  const at = await game.evaluate((node, id) => {
    const el = node as unknown as Game;
    const b = el.rides.find((r) => r.id === id)!;
    return el.project(b.x + 0.5, b.y + 0.5, b.z + 0.4);
  }, SNAIL);
  expect(await game.evaluate((node) => !!(node as unknown as Game).state.ride?.stay)).toBe(true);
  await page.locator('canvas.mw-canvas').click({ position: { x: at[0], y: at[1] } });
  const off = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const { x, y } = el.state.player;
    return { ride: el.state.ride?.id ?? null, x, y, on: el.world.cell(x, y).ride ?? null, stand: el.state.stand };
  });
  expect(off.ride).toBeNull();
  expect(off.on).toBeNull(); // neben der Moosbahn
  expect(off.stand?.schneckenbahn).toBeGreaterThan(0); // sie steht am Halt am Weltenpilz
  await ticks(page, 3);
  await render(page, 2);
  // ausgestiegen auf den Halteplatz am Weltenpilz (`schneckeExit`), die Bahn mit dem zweiten Blatt bleibt dort
  const there = await bodyOf('schneckenbahn:platz:weltenpilz');
  expect([there!.x, there!.y]).toEqual([off.x, off.y]);
  expect(await bodyOf(`${SNAIL}:wagen`)).not.toBeNull();
  expect(await bodyOf(SNAIL)).toMatchObject({ seat: false });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual([]);
  expect(errors).toEqual([]);
});

// Sandsegler der Wüste (#217 Aufgabe 9): das Pendel zwischen Lichtung und Oase im echten Spiel,
// `?entwickler=sand,wolken&tor=1` (bis Aufgabe 14 nur mit dem Schalter: Das Sandtor ist offen, die Fahr-Engine kommt
// mit; die Wolkenwelt für Glitzi), fester Seed 1, @3d. Die Figur wacht im Lichtungsbett auf; sobald die Fahr-Engine da
// ist, steht der Segler an seinem Halt am Portalstein mit goldenem Tritt. Neben ihn stellen (Glitzi als Begleiter dabei)
// und hineinlaufen, Bild für Bild wie auf einem Tablet (60 Bilder je s, `smoothFrames`): durch den Sandsteinbogen in die
// Oase, nie zurück, kein Ruck, kein Stillstand, gleichmäßig in den Halt (höchstens 3 s langsamer als halbes Tempo);
// Glitzi sitzt die ganze Fahrt im Ausguck-Korb (`+glitzi` im Schlüssel des Wagens), das Segel schwingt je Bild höchstens
// um eine Stufe; die Figur steigt in der Oase aus, der Segler steht dort. Wieder einsteigen und zurück auf die Lichtung,
// ebenso Bild für Bild. Gespeichert wird nichts. Unterwegs gibt die 3D-Ansicht nur jedes 30. Bild an WebGL (`drawEvery`,
// Lage und Regeln rechnet jedes Bild): mit jedem 10. brauchte der Test in der Pipeline 25 s von 30 s und riss sie auf einem
// langsamen Runner; so lokal auf 2 CPUs 9,6 statt 14,8 s
test(
  'Spiel: Sandsegler fährt von der Oase auf die Lichtung und zurück, geschmeidig, gleichmäßig in den Halt, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { solid?: boolean; deco?: string | null; ride?: string; garden?: true; plate?: unknown };
    type Game = {
      world: { seed: number; cell(x: number, y: number): Cell; realm(x: number, y: number): string };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        ride?: { id: string; pos: number; phase: string; to: string };
        openGates: string[];
        packs: Record<string, Record<string, unknown> | undefined>;
      };
      rides: { id: string; key: string; x: number; y: number; z: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
      r3d: unknown;
    };
    const CART = 'ride:segler';
    const game = await openGame(page, { clock: true, dev: 'sand,wolken&tor=1', seed: 1 });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    expect(await game.evaluate((node) => (node as unknown as Game).state.openGates)).toContain('sand');
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const cart = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id);
        return b
          ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat, realm: el.world.realm(b.x, b.y) }
          : null;
      }, CART);
    // neben den Wagen stellen (in seiner Gegend, begehbar, nicht auf seiner Strecke), zu ihm schauend, ohne Tiere außer
    // Glitzi als Begleiter neben ihr (die Wolkenwelt ist offen, er ist ihr Begleiter)
    const beside = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id)!;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const realm = el.world.realm(x, y);
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        for (const [dir, dx, dy] of dirs) {
          const [px, py] = [x - dx, y - dy];
          const c = el.world.cell(px, py);
          const flat = !c.deco || ['flower', 'fern', 'mushroom'].includes(c.deco);
          if (c.solid || !flat || c.garden || c.plate || c.ride || el.world.realm(px, py) !== realm) continue;
          const glitzi = {
            id: 'wolken:drache',
            species: 'drache',
            x: px,
            y: py,
            dir: 's',
            mode: 'herald',
            home: { kind: 'region', region: 'wolken' },
            realm: 'wolken',
            spawn: [px, py],
            rest: 200,
            buddy: true,
            solo: true,
            aloft: true,
          };
          el.state = { ...el.state, animals: [glitzi], player: { x: px, y: py, dir } };
          el.lift();
          return dir;
        }
        return null;
      }, CART);
    // die Fahr-Engine lädt nach (bis dahin schläft er): dann steht er auf der Lichtung, der Tritt mit goldenem Rand
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await cart();
      })
      .toMatchObject({ realm: 'lichtung', seat: false, key: expect.stringMatching(/1$/) });
    // Glitzi ist ihr Begleiter (Wolkenwelt offen, sein Bett auf der Lichtung); danach warten, bis die Welt fertig gebaut
    // ist (was das nachlädt, baut sie vor der Fahrt ein, nicht unterwegs)
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const fahrt = { ...el.state.packs.fahrt, wolken: { stage: 'offen' } };
      el.state = {
        ...el.state,
        openGates: [...new Set([...el.state.openGates, 'wolken'])],
        packs: { ...el.state.packs, fahrt, wolken: { bett: 'lichtung' } },
      };
      el.lift();
    });
    let built: unknown = null;
    await expect
      .poll(async () => {
        await ticks(page, 10);
        await render(page);
        const same = await game.evaluate((node, was) => {
          const w = (node as unknown as Game).world;
          const keep = (window as unknown as { __mwWorld?: unknown }).__mwWorld === w;
          (window as unknown as { __mwWorld?: unknown }).__mwWorld = w;
          return keep && was !== null;
        }, built);
        built = 1;
        return same;
      })
      .toBe(true);
    /** Einsteigen und Bild für Bild bis zum Aussteigen: Was nicht stimmt, und wo die Figur danach steht */
    const leg = async () => {
      const dir = await beside();
      expect(dir).not.toBeNull();
      await ticks(page, 2);
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir!);
      expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
        id: 'segler',
        phase: 'seated',
      });
      await drawEvery(page, 30);
      const frames = await smoothFrames(page, CART, 60 * 120);
      const run = frames.filter((f) => f.phase === 'go');
      const d = run.slice(1).map((f, i) => Math.hypot(f.x - run[i]!.x, f.y - run[i]!.y));
      const from = d.findIndex((x) => x > 1e-6);
      const sorted = d.filter((x) => x > 1e-6).sort((a, b) => a - b);
      const usual = sorted[Math.floor(sorted.length / 2)] ?? 0;
      let [still, jerk, back, standing, slow] = [0, 0, 0, 0, 0];
      for (let i = from; i < d.length; i++) {
        standing = d[i]! < 1e-6 ? standing + 1 : 0;
        still = Math.max(still, standing);
        if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
        back = Math.max(back, (run[i]!.pos ?? 0) - (run[i + 1]!.pos ?? 0));
        slow = d[i]! < usual / 2 ? slow + 1 : 0; // vom Ende her: wie lange es zuletzt langsamer als halb so schnell fuhr
      }
      // Glitzi im Ausguck-Korb die ganze Fahrt; das Segel (Stufe im Schlüssel `ride:segler:<Stufe>:…`) schwingt je Bild
      // höchstens um eine Stufe
      const perched = run.every((f) => f.key.includes('+glitzi'));
      const billow = run.map((f) => Number(f.key.split(':')[2]));
      const sway = Math.max(0, ...billow.slice(1).map((b, i) => Math.abs(b - billow[i]!)));
      await drawEvery(page, 1);
      await ticks(page, 15); // aussteigen
      await render(page, 2);
      const off = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        const c = el.world.cell(x, y);
        return { ride: el.state.ride?.id ?? null, realm: el.world.realm(x, y), ground: !c.solid };
      });
      // keine Welt neu gebaut, solange sie fährt (`Packs.hold`; ein unterwegs angekommenes Paket baut sie danach ein)
      const swap = frames.some((f) => f.swap && f.phase !== null);
      return { going: run.length, still, jerk, back, slow, usual, swap, off, perched, sway };
    };
    const there = await leg();
    expect(there.going).toBeGreaterThan(300); // gut 5 s unterwegs und mehr (60 Bilder je s)
    expect(there.back).toBeLessThanOrEqual(0); // nie zurück
    expect(there.still).toBeLessThanOrEqual(2); // kein Stillstand
    expect(there.jerk).toBeLessThan(0.022); // kein Ruck (`MAX_JERK` im Guard)
    expect(there.slow).toBeGreaterThan(5); // sanft hinein
    expect(there.slow).toBeLessThanOrEqual(180); // höchstens 3 s langsamer als halb so schnell (`MAX_ARRIVE`)
    expect(there.usual * 60).toBeGreaterThan(6); // Reisetempo wie Schlitten und Zug (Felder je s)
    expect(there.usual * 60).toBeLessThan(9.5);
    expect(there.swap).toBe(false);
    expect(there.perched).toBe(true); // Glitzi sitzt im Ausguck-Korb
    expect(there.sway).toBeLessThanOrEqual(1);
    expect(there.off).toEqual({ ride: null, realm: 'sand', ground: true });
    expect(await cart()).toMatchObject({ realm: 'sand', seat: false, key: expect.stringMatching(/0$/) }); // gefahren: kein Gold mehr
    // zurück auf die Lichtung
    const home = await leg();
    expect(home.back).toBeLessThanOrEqual(0);
    expect(home.still).toBeLessThanOrEqual(2);
    expect(home.jerk).toBeLessThan(0.022);
    expect(home.slow).toBeGreaterThan(5);
    expect(home.slow).toBeLessThanOrEqual(180);
    expect(home.swap).toBe(false);
    expect(home.perched).toBe(true);
    expect(home.sway).toBeLessThanOrEqual(1);
    expect(home.off).toEqual({ ride: null, realm: 'lichtung', ground: true });
    expect(await cart()).toMatchObject({ realm: 'lichtung', seat: false });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Muschelboot der Wasserwelt (#235 W10b): das Pendel zwischen Lichtung und Strand im echten Spiel,
// `?entwickler=wasser,wolken&tor=1` (mit dem Schalter, wie vor W12: Das Muscheltor ist offen, die Fahr-Engine kommt mit;
// die Wolkenwelt für Glitzi), fester Seed 1, @3d. Wie beim Sandsegler: Die Figur wacht im Lichtungsbett auf; sobald die
// Fahr-Engine da ist, steht das Muschelboot an seinem Halt am Portalstein mit goldenem Tritt. Neben es stellen (Glitzi als
// Begleiter dabei) und hineinlaufen, Bild für Bild wie auf einem Tablet (60 Bilder je s, `smoothFrames`): durch das
// Muscheltor an den Strand neben dem Pfahlhaus, nie zurück, kein Ruck, kein Stillstand, gleichmäßig in den Halt
// (höchstens 3 s langsamer als halbes Tempo); Glitzi sitzt die ganze Fahrt oben auf der eingerollten Spitze (`+glitzi`
// im Schlüssel), die Schaufeln drehen sich (alle Stellungen im Schlüssel `ride:muschelboot:<Stellung>:…`); die Figur
// steigt am Strand aus, nie ins Wasser. Wieder einsteigen und zurück auf die Lichtung, ebenso Bild für Bild. Gespeichert
// wird nichts. Unterwegs gibt die 3D-Ansicht nur jedes 30. Bild an WebGL (`drawEvery`, wie beim Segler)
test(
  'Spiel: Muschelboot fährt vom Strand auf die Lichtung und zurück, nur an Land, geschmeidig, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = {
      solid?: boolean;
      deco?: string | null;
      ride?: string;
      garden?: true;
      plate?: unknown;
      ground?: string;
    };
    type Game = {
      world: { seed: number; cell(x: number, y: number): Cell; realm(x: number, y: number): string };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        ride?: { id: string; pos: number; phase: string; to: string };
        openGates: string[];
        packs: Record<string, Record<string, unknown> | undefined>;
      };
      rides: { id: string; key: string; x: number; y: number; z: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
      r3d: unknown;
    };
    const CART = 'ride:muschelboot';
    const game = await openGame(page, { clock: true, dev: 'wasser,wolken&tor=1', seed: 1 });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    expect(await game.evaluate((node) => (node as unknown as Game).state.openGates)).toContain('wasser');
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const cart = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id);
        return b
          ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat, realm: el.world.realm(b.x, b.y) }
          : null;
      }, CART);
    // neben den Wagen stellen (in seiner Gegend, begehbar, nicht auf seiner Strecke), zu ihm schauend, ohne Tiere außer
    // Glitzi als Begleiter neben ihr (die Wolkenwelt ist offen, er ist ihr Begleiter)
    const beside = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id)!;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const realm = el.world.realm(x, y);
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        for (const [dir, dx, dy] of dirs) {
          const [px, py] = [x - dx, y - dy];
          const c = el.world.cell(px, py);
          const flat = !c.deco || ['flower', 'fern', 'mushroom'].includes(c.deco);
          if (c.solid || !flat || c.garden || c.plate || c.ride || el.world.realm(px, py) !== realm) continue;
          const glitzi = {
            id: 'wolken:drache',
            species: 'drache',
            x: px,
            y: py,
            dir: 's',
            mode: 'herald',
            home: { kind: 'region', region: 'wolken' },
            realm: 'wolken',
            spawn: [px, py],
            rest: 200,
            buddy: true,
            solo: true,
            aloft: true,
          };
          el.state = { ...el.state, animals: [glitzi], player: { x: px, y: py, dir } };
          el.lift();
          return dir;
        }
        return null;
      }, CART);
    // die Fahr-Engine lädt nach (bis dahin schläft er): dann steht er auf der Lichtung, der Tritt mit goldenem Rand
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await cart();
      })
      .toMatchObject({ realm: 'lichtung', seat: false, key: expect.stringMatching(/1$/) });
    // Glitzi ist ihr Begleiter (Wolkenwelt offen, sein Bett auf der Lichtung); danach warten, bis die Welt fertig gebaut
    // ist (was das nachlädt, baut sie vor der Fahrt ein, nicht unterwegs)
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const fahrt = { ...el.state.packs.fahrt, wolken: { stage: 'offen' } };
      el.state = {
        ...el.state,
        openGates: [...new Set([...el.state.openGates, 'wolken'])],
        packs: { ...el.state.packs, fahrt, wolken: { bett: 'lichtung' } },
      };
      el.lift();
    });
    let built: unknown = null;
    await expect
      .poll(async () => {
        await ticks(page, 10);
        await render(page);
        const same = await game.evaluate((node, was) => {
          const w = (node as unknown as Game).world;
          const keep = (window as unknown as { __mwWorld?: unknown }).__mwWorld === w;
          (window as unknown as { __mwWorld?: unknown }).__mwWorld = w;
          return keep && was !== null;
        }, built);
        built = 1;
        return same;
      })
      .toBe(true);
    /** Einsteigen und Bild für Bild bis zum Aussteigen: Was nicht stimmt, und wo die Figur danach steht */
    const leg = async () => {
      const dir = await beside();
      expect(dir).not.toBeNull();
      await ticks(page, 2);
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir!);
      expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
        id: 'muschelboot',
        phase: 'seated',
      });
      await drawEvery(page, 30);
      const frames = await smoothFrames(page, CART, 60 * 120);
      const run = frames.filter((f) => f.phase === 'go');
      const d = run.slice(1).map((f, i) => Math.hypot(f.x - run[i]!.x, f.y - run[i]!.y));
      const from = d.findIndex((x) => x > 1e-6);
      const sorted = d.filter((x) => x > 1e-6).sort((a, b) => a - b);
      const usual = sorted[Math.floor(sorted.length / 2)] ?? 0;
      let [still, jerk, back, standing, slow] = [0, 0, 0, 0, 0];
      for (let i = from; i < d.length; i++) {
        standing = d[i]! < 1e-6 ? standing + 1 : 0;
        still = Math.max(still, standing);
        if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
        back = Math.max(back, (run[i]!.pos ?? 0) - (run[i + 1]!.pos ?? 0));
        slow = d[i]! < usual / 2 ? slow + 1 : 0; // vom Ende her: wie lange es zuletzt langsamer als halb so schnell fuhr
      }
      // Glitzi oben auf der Spitze die ganze Fahrt; die Schaufeln drehen sich (Stellung im Schlüssel
      // `ride:muschelboot:<Stellung>:…`)
      const perched = run.every((f) => f.key.includes('+glitzi'));
      const sway = new Set(run.map((f) => f.key.split(':')[2])).size;
      await drawEvery(page, 1);
      await ticks(page, 15); // aussteigen
      await render(page, 2);
      const off = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        const c = el.world.cell(x, y);
        return {
          ride: el.state.ride?.id ?? null,
          realm: el.world.realm(x, y),
          ground: !c.solid && c.ground !== 'water',
        };
      });
      // keine Welt neu gebaut, solange sie fährt (`Packs.hold`; ein unterwegs angekommenes Paket baut sie danach ein)
      const swap = frames.some((f) => f.swap && f.phase !== null);
      return { going: run.length, still, jerk, back, slow, usual, swap, off, perched, sway };
    };
    const there = await leg();
    expect(there.going).toBeGreaterThan(300); // gut 5 s unterwegs und mehr (60 Bilder je s)
    expect(there.back).toBeLessThanOrEqual(0); // nie zurück
    expect(there.still).toBeLessThanOrEqual(2); // kein Stillstand
    expect(there.jerk).toBeLessThan(0.022); // kein Ruck (`MAX_JERK` im Guard)
    expect(there.slow).toBeGreaterThan(5); // sanft hinein
    expect(there.slow).toBeLessThanOrEqual(180); // höchstens 3 s langsamer als halb so schnell (`MAX_ARRIVE`)
    expect(there.usual * 60).toBeGreaterThan(6); // Reisetempo wie Schlitten und Zug (Felder je s)
    expect(there.usual * 60).toBeLessThan(9.5);
    expect(there.swap).toBe(false);
    expect(there.perched).toBe(true); // Glitzi sitzt oben auf der Spitze
    expect(there.sway).toBe(3); // alle drei Stellungen der Schaufeln
    expect(there.off).toEqual({ ride: null, realm: 'wasser', ground: true });
    expect(await cart()).toMatchObject({ realm: 'wasser', seat: false, key: expect.stringMatching(/0$/) }); // gefahren: kein Gold mehr
    // zurück auf die Lichtung
    const home = await leg();
    expect(home.back).toBeLessThanOrEqual(0);
    expect(home.still).toBeLessThanOrEqual(2);
    expect(home.jerk).toBeLessThan(0.022);
    expect(home.slow).toBeGreaterThan(5);
    expect(home.slow).toBeLessThanOrEqual(180);
    expect(home.swap).toBe(false);
    expect(home.perched).toBe(true);
    expect(home.sway).toBe(3);
    expect(home.off).toEqual({ ride: null, realm: 'lichtung', ground: true });
    expect(await cart()).toMatchObject({ realm: 'lichtung', seat: false });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Schnecke Schnirkel mit dem Blattwägelchen des Pilzwalds (#298 PZ10): das Pendel zwischen Lichtung und Vorplatz im
// echten Spiel, `?entwickler=pilze,wolken&tor=1` (mit dem Schalter, seit PZ15 ohne Wirkung: Das Pilztor ist offen, die
// Fahr-Engine kommt mit; die Wolkenwelt für Glitzi), fester Seed 1, @3d. Wie beim Muschelboot (W10b): Sobald die
// Fahr-Engine da ist, steht Schnirkel an ihrem Halt am Portalstein mit goldenem Saum. Neben sie stellen (Glitzi als
// Begleiter dabei) und hineinlaufen, Bild für Bild wie auf einem Tablet (60 Bilder je s, `smoothFrames`): durch das
// Pilztor an den Vorplatz neben dem Pilzbett, nie zurück, kein Ruck, kein Stillstand, gleichmäßig in den Halt
// (höchstens 3 s langsamer als halbes Tempo), im Tempo von Schlitten und Zug; Glitzi sitzt die ganze Fahrt oben auf dem
// Haus (`+glitzi` im Schlüssel), der Fuß wellt (alle Stellungen im Schlüssel `ride:schnirkel:<Stellung>:…`); die Figur
// steigt am Vorplatz aus, nie in den Tauteich. Wieder einsteigen und zurück auf die Lichtung, ebenso Bild für Bild.
// Gespeichert wird nichts. Unterwegs gibt die 3D-Ansicht nur jedes 30. Bild an WebGL (`drawEvery`, wie beim Segler)
test(
  'Spiel: Schnirkel gleitet vom Vorplatz auf die Lichtung und zurück, nur an Land, geschmeidig, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = {
      solid?: boolean;
      deco?: string | null;
      ride?: string;
      garden?: true;
      plate?: unknown;
      ground?: string;
    };
    type Game = {
      world: { seed: number; cell(x: number, y: number): Cell; realm(x: number, y: number): string };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { id: string; x: number; y: number }[];
        ride?: { id: string; pos: number; phase: string; to: string };
        openGates: string[];
        packs: Record<string, Record<string, unknown> | undefined>;
      };
      rides: { id: string; key: string; x: number; y: number; z: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
      r3d: unknown;
    };
    const CART = 'ride:schnirkel';
    const game = await openGame(page, { clock: true, dev: 'pilze,wolken&tor=1', seed: 1 });
    const webgl = await expectView(page);
    expect(await game.evaluate((node) => (node as unknown as Game).world.seed)).toBe(1);
    expect(await game.evaluate((node) => (node as unknown as Game).state.openGates)).toContain('pilze');
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    const cart = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id);
        return b
          ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat, realm: el.world.realm(b.x, b.y) }
          : null;
      }, CART);
    // neben den Wagen stellen (in seiner Gegend, begehbar, nicht auf seiner Strecke), zu ihm schauend, ohne Tiere außer
    // Glitzi als Begleiter neben ihr (die Wolkenwelt ist offen, er ist ihr Begleiter)
    const beside = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id)!;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const realm = el.world.realm(x, y);
        const dirs: [string, number, number][] = [
          ['e', 1, 0],
          ['w', -1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        for (const [dir, dx, dy] of dirs) {
          const [px, py] = [x - dx, y - dy];
          const c = el.world.cell(px, py);
          const flat = !c.deco || ['flower', 'fern', 'mushroom', 'pilzchen'].includes(c.deco);
          if (c.solid || !flat || c.garden || c.plate || c.ride || el.world.realm(px, py) !== realm) continue;
          const glitzi = {
            id: 'wolken:drache',
            species: 'drache',
            x: px,
            y: py,
            dir: 's',
            mode: 'herald',
            home: { kind: 'region', region: 'wolken' },
            realm: 'wolken',
            spawn: [px, py],
            rest: 200,
            buddy: true,
            solo: true,
            aloft: true,
          };
          el.state = { ...el.state, animals: [glitzi], player: { x: px, y: py, dir } };
          el.lift();
          return dir;
        }
        return null;
      }, CART);
    // die Fahr-Engine lädt nach (bis dahin schläft sie): dann steht sie auf der Lichtung, der Saum mit Gold
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await cart();
      })
      .toMatchObject({ realm: 'lichtung', seat: false, key: expect.stringMatching(/1$/) });
    // Glitzi ist ihr Begleiter (Wolkenwelt offen, sein Bett auf der Lichtung); danach warten, bis die Welt fertig gebaut
    // ist (was das nachlädt, baut sie vor der Fahrt ein, nicht unterwegs)
    await game.evaluate((node) => {
      const el = node as unknown as Game;
      const fahrt = { ...el.state.packs.fahrt, wolken: { stage: 'offen' } };
      el.state = {
        ...el.state,
        openGates: [...new Set([...el.state.openGates, 'wolken'])],
        packs: { ...el.state.packs, fahrt, wolken: { bett: 'lichtung' } },
      };
      el.lift();
    });
    let built: unknown = null;
    await expect
      .poll(async () => {
        await ticks(page, 10);
        await render(page);
        const same = await game.evaluate((node, was) => {
          const w = (node as unknown as Game).world;
          const keep = (window as unknown as { __mwWorld?: unknown }).__mwWorld === w;
          (window as unknown as { __mwWorld?: unknown }).__mwWorld = w;
          return keep && was !== null;
        }, built);
        built = 1;
        return same;
      })
      .toBe(true);
    /** Einsteigen und Bild für Bild bis zum Aussteigen: Was nicht stimmt, und wo die Figur danach steht */
    const leg = async () => {
      const dir = await beside();
      expect(dir).not.toBeNull();
      await ticks(page, 2);
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir!);
      expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
        id: 'schnirkel',
        phase: 'seated',
      });
      await drawEvery(page, 30);
      const frames = await smoothFrames(page, CART, 60 * 120);
      const run = frames.filter((f) => f.phase === 'go');
      const d = run.slice(1).map((f, i) => Math.hypot(f.x - run[i]!.x, f.y - run[i]!.y));
      const from = d.findIndex((x) => x > 1e-6);
      const sorted = d.filter((x) => x > 1e-6).sort((a, b) => a - b);
      const usual = sorted[Math.floor(sorted.length / 2)] ?? 0;
      let [still, jerk, back, standing, slow] = [0, 0, 0, 0, 0];
      for (let i = from; i < d.length; i++) {
        standing = d[i]! < 1e-6 ? standing + 1 : 0;
        still = Math.max(still, standing);
        if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
        back = Math.max(back, (run[i]!.pos ?? 0) - (run[i + 1]!.pos ?? 0));
        slow = d[i]! < usual / 2 ? slow + 1 : 0; // vom Ende her: wie lange es zuletzt langsamer als halb so schnell fuhr
      }
      // Glitzi oben auf dem Haus die ganze Fahrt; der Fuß wellt (Stellung im Schlüssel `ride:schnirkel:<Stellung>:…`)
      const perched = run.every((f) => f.key.includes('+glitzi'));
      const sway = new Set(run.map((f) => f.key.split(':')[2])).size;
      await drawEvery(page, 1);
      await ticks(page, 15); // aussteigen
      await render(page, 2);
      const off = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        const c = el.world.cell(x, y);
        return {
          ride: el.state.ride?.id ?? null,
          realm: el.world.realm(x, y),
          ground: !c.solid && c.ground !== 'water',
        };
      });
      // keine Welt neu gebaut, solange sie fährt (`Packs.hold`; ein unterwegs angekommenes Paket baut sie danach ein)
      const swap = frames.some((f) => f.swap && f.phase !== null);
      return { going: run.length, still, jerk, back, slow, usual, swap, off, perched, sway };
    };
    const there = await leg();
    expect(there.going).toBeGreaterThan(300); // gut 5 s unterwegs und mehr (60 Bilder je s)
    expect(there.back).toBeLessThanOrEqual(0); // nie zurück
    expect(there.still).toBeLessThanOrEqual(2); // kein Stillstand
    expect(there.jerk).toBeLessThan(0.022); // kein Ruck (`MAX_JERK` im Guard)
    expect(there.slow).toBeGreaterThan(5); // sanft hinein
    expect(there.slow).toBeLessThanOrEqual(180); // höchstens 3 s langsamer als halb so schnell (`MAX_ARRIVE`)
    expect(there.usual * 60).toBeGreaterThan(6); // Reisetempo wie Schlitten und Zug (Felder je s)
    expect(there.usual * 60).toBeLessThan(9.5);
    expect(there.swap).toBe(false);
    expect(there.perched).toBe(true); // Glitzi sitzt oben auf dem Haus
    expect(there.sway).toBe(3); // alle drei Stellungen der Welle des Fußes
    expect(there.off).toEqual({ ride: null, realm: 'pilze', ground: true });
    expect(await cart()).toMatchObject({ realm: 'pilze', seat: false, key: expect.stringMatching(/0$/) }); // gefahren: kein Gold mehr
    // zurück auf die Lichtung
    const home = await leg();
    expect(home.back).toBeLessThanOrEqual(0);
    expect(home.still).toBeLessThanOrEqual(2);
    expect(home.jerk).toBeLessThan(0.022);
    expect(home.slow).toBeGreaterThan(5);
    expect(home.slow).toBeLessThanOrEqual(180);
    expect(home.swap).toBe(false);
    expect(home.perched).toBe(true);
    expect(home.sway).toBe(3);
    expect(home.off).toEqual({ ride: null, realm: 'lichtung', ground: true });
    expect(await cart()).toMatchObject({ realm: 'lichtung', seat: false });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Der Schirmchenflug des Pilzwalds (#352 F6): im echten Spiel, `?entwickler=pilze`, fester Seed 1, @3d. Am großen
// Pustepilz schwebt das Schirmchen mit goldenem Ring; neben den Halt stellen und hineinlaufen, Bild für Bild wie auf
// einem Tablet (60 Bilder je s, `smoothFrames`): hinauf über die Hüte auf den Hut des Weltenpilzes, im Raum samt Höhe nie
// zurück, kein Ruck, kein Stillstand, die Flugrichtung dreht sich sanft, im Tempo von Schlitten und Zug, hoch über dem
// Moos nach allen Reihen gezeichnet; die Figur steigt oben auf dem Hut aus. Zurück bei reduzierter Bewegung: kein Flug,
// das Schirmchen bleibt mit dem Kind oben, solange die Regeln fliegen, und springt erst kurz vor der Ankunft nach unten;
// genau dann blendet das Bild kurz ab (`.mw-fade`), gleich danach steigt das Kind aus. Gespeichert wird nichts.
// Unterwegs gibt die 3D-Ansicht nur jedes 30. Bild an WebGL (`drawEvery`, wie bei Schnirkel)
test(
  'Spiel: Schirmchenflug vom großen Pustepilz auf den Weltenpilz, geschmeidig, zurück mit Abblenden, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { solid?: boolean; deco?: string | null; h: number };
    type Game = {
      world: { seed: number; cell(x: number, y: number): Cell; realm(x: number, y: number): string };
      state: {
        player: { x: number; y: number; dir: string };
        animals: unknown[];
        ride?: { id: string; phase: string };
      };
      rides: { id: string; key: string; x: number; y: number; z: number; seat?: true; aloft?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
      lift(): void;
      r3d: unknown;
    };
    const SEAT = 'ride:schirmchen';
    const game = await openGame(page, { clock: true, dev: 'pilze', seed: 1 });
    const webgl = await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // neben den Halt stellen (freies Moos, nicht der große Pustepilz), zu ihm schauend, ohne Tiere
    const beside = () =>
      game.evaluate((node, id) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === id);
        if (!b) return null;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const dirs: [string, number, number][] = [
          ['w', -1, 0],
          ['e', 1, 0],
          ['s', 0, 1],
          ['n', 0, -1],
        ];
        for (const [dir, dx, dy] of dirs) {
          const [px, py] = [x - dx, y - dy];
          const c = el.world.cell(px, py);
          if (c.solid || (c.deco && c.deco !== 'weltenpilz') || c.h !== el.world.cell(x, y).h) continue;
          el.state = { ...el.state, animals: [], player: { x: px, y: py, dir } };
          el.lift();
          return dir;
        }
        return null;
      }, SEAT);
    const key = () =>
      game.evaluate((node, id) => (node as unknown as Game).rides.find((r) => r.id === id)?.key ?? null, SEAT);
    // die Fahr-Engine lädt nach (bis dahin schläft es, ohne Gold): dann schwebt es am Halt, bis zur ersten Fahrt mit
    // goldenem Ring (`:01` im Schlüssel: ohne Kind, mit Gold)
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        await beside();
        return await key();
      })
      .toMatch(/:01$/);
    const board = async () => {
      const dir = await beside();
      await ticks(page, 2);
      await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir!);
      expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toMatchObject({
        id: 'schirmchen',
        phase: 'seated',
      });
    };
    await board();
    await drawEvery(page, 30);
    const frames = await smoothFrames(page, SEAT, 60 * 60);
    const run = frames.filter((f) => f.phase === 'go');
    const v = run.slice(1).map((f, i) => [f.x - run[i]!.x, f.y - run[i]!.y, f.z - run[i]!.z] as const);
    const d = v.map((q) => Math.hypot(...q));
    const from = d.findIndex((x) => x > 1e-6);
    const sorted = d.filter((x) => x > 1e-6).sort((a, b) => a - b);
    // Reisetempo: das Tempo, das es unterwegs hält (ohne das lange sanfte Steigen und Sinken, `EASE` 8 Felder an jedem
    // Ende: das obere Zehntel der Bilder)
    const cruise = sorted[Math.floor(sorted.length * 0.9)] ?? 0;
    let [still, jerk, back, standing, turn] = [0, 0, 0, 0, 0];
    for (let i = from; i < d.length; i++) {
      standing = d[i]! < 1e-6 ? standing + 1 : 0;
      still = Math.max(still, standing);
      if (i > from + 1) jerk = Math.max(jerk, Math.abs(d[i]! - d[i - 1]!));
      back = Math.max(back, (run[i]!.pos ?? 0) - (run[i + 1]!.pos ?? 0));
      const [a, q] = [v[i - 1], v[i]!];
      if (i > from && a && d[i]! > 1e-6 && d[i - 1]! > 1e-6) {
        const cos = (a[0] * q[0] + a[1] * q[1] + a[2] * q[2]) / (d[i]! * d[i - 1]!);
        turn = Math.max(turn, Math.acos(Math.max(-1, Math.min(1, cos))));
      }
    }
    expect(run.length).toBeGreaterThan(150); // gut 2,5 s in der Luft und mehr (60 Bilder je s)
    expect(back).toBeLessThanOrEqual(0); // nie zurück
    expect(still).toBeLessThanOrEqual(2); // kein Stillstand
    expect(jerk).toBeLessThan(0.022); // kein Ruck im Raum (`MAX_JERK` im Guard)
    expect(turn).toBeLessThan(0.12); // die Flugrichtung dreht sich sanft (`MAX_TURN`)
    expect(cruise * 60).toBeGreaterThan(6); // Reisetempo wie Schlitten und Zug (Felder je s, samt Höhe)
    expect(cruise * 60).toBeLessThan(9.5);
    const top = Math.max(...run.map((f) => f.z));
    expect(top).toBeGreaterThan(6); // hoch über den Hüten
    // die Kamera in 2D hebt sich mit, Bild für Bild ruhig (#352 F6 Review: mit dem Feld darunter sprang sie über Rampe,
    // Moos und Hut 3,7 Felder in einem Bild); bei 60 Bildern je s höchstens ein Drittel der Grenze im Unit-Test (0,55)
    const cams = run.flatMap((f) => (f.cam ? [f.cam] : []));
    if (cams.length) {
      const c = cams.slice(1).map((q, i) => Math.hypot(q.x - cams[i]!.x, q.y - cams[i]!.y));
      expect(Math.max(...c)).toBeLessThan(0.55 / 3);
      expect(Math.max(...c.slice(2).map((q, i) => Math.abs(q - c[i + 1]!)))).toBeLessThan(0.022);
    }
    await drawEvery(page, 1);
    await ticks(page, 15); // aussteigen
    await render(page, 2);
    const off = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const { x, y } = el.state.player;
        return { ride: el.state.ride?.id ?? null, h: el.world.cell(x, y).h, deco: el.world.cell(x, y).deco ?? null };
      });
    expect(await off()).toEqual({ ride: null, h: 5, deco: 'weltenpilz' }); // oben auf dem Hut des Weltenpilzes
    // zurück bei reduzierter Bewegung: kein Flug; oben, solange die Regeln fliegen, kurz vor der Ankunft mit Abblenden
    // unten, gleich danach aussteigen
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await board();
    const fades = () => game.evaluate((node) => node.querySelector<HTMLElement>('.mw-fade')!.getAnimations().length);
    const spots: { at: string; z: number; i: number; fading: number }[] = [];
    let [fadedBefore, end] = [0, -1];
    for (let i = 0; i < 160; i++) {
      await ticks(page, 1);
      await render(page);
      const fading = await fades();
      const b = await game.evaluate((node, id) => (node as unknown as Game).rides.find((r) => r.id === id), SEAT);
      const ride = await game.evaluate((node) => (node as unknown as Game).state.ride?.phase ?? null);
      if (!ride) {
        end = i;
        break;
      }
      if (ride === 'seated' || !b) continue;
      const at = `${b.x.toFixed(2)},${b.y.toFixed(2)},${b.z.toFixed(2)}`;
      if (spots.at(-1)?.at !== at) spots.push({ at, z: b.z, i, fading });
      if (spots.length === 1) fadedBefore = Math.max(fadedBefore, fading);
    }
    // zwei Stände: oben auf dem Hut (auch während die Regeln fliegen), dann unten am Halt; kein Flug dazwischen
    expect(spots.map((x) => x.z)).toEqual([5, 1]);
    expect(fadedBefore).toBe(0); // oben blendet nichts ab
    expect(spots[1]!.fading).toBeGreaterThan(0); // im Bild des Sprungs blendet es ab
    expect(end - spots[1]!.i).toBeGreaterThan(0);
    expect(end - spots[1]!.i).toBeLessThanOrEqual(22); // aussteigen gleich danach (höchstens gut 2 s)
    await ticks(page, 15);
    await render(page, 2);
    expect(await off()).toMatchObject({ ride: null, h: 1 });
    expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Spielorte im Eis (Issue 52, `?entwickler=eis`, fester Seed 1; @3d, weil Fähnchen und Laternen auch in 3D gezeichnet
// werden): Neun Zahlen-Fähnchen stehen im Tal. Die Figur läuft in eine Laternen-Tanne: Ihre Laterne geht an und bleibt
// an (im Zustand der Eis-Welt gemerkt), noch einmal hinein stößt sie nur an. Über die Test-Uhr; im Blick hinein wird
// nichts gespeichert
test(
  'Spiel: Spielorte im Eis: neun Zahlen-Fähnchen, eine Laternen-Tanne geht an und bleibt an, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { deco?: string | null; note?: number; lamp?: true; solid?: boolean; ground?: string; region?: string };
    type Game = {
      world: { homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
      state: { player: { x: number; y: number; dir: string }; animals: unknown[]; packs: { eis?: { lit?: string[] } } };
      rides: { id: string; key: string }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'eis' });
    await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    // Fähnchen zählen und die nächste Laternen-Tanne mit freiem Feld südlich davon suchen; dorthin stellen
    const found = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.eis!.bed;
      const flags: number[] = [];
      let lamp: [number, number] | undefined;
      for (let y = by - 140; y <= by + 140; y++)
        for (let x = bx - 100; x <= bx + 100; x++) {
          const c = el.world.cell(x, y);
          if (c.deco === 'numflag') flags.push(c.note!);
          const south = el.world.cell(x, y + 1);
          const free = !south.solid && !south.deco && south.ground === 'snow' && south.region === 'eis';
          const nearer = !lamp || Math.hypot(x - bx, y - by) < Math.hypot(lamp[0] - bx, lamp[1] - by);
          if (c.lamp && free && nearer) lamp = [x, y];
        }
      if (lamp) el.state = { ...el.state, animals: [], player: { x: lamp[0], y: lamp[1] + 1, dir: 'n' } };
      return { flags: flags.sort((a, b) => a - b), lamp };
    });
    expect(found.flags).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(found.lamp).toBeDefined();
    await render(page, 2);
    const id = `eis:laterne:${found.lamp!.join(',')}`;
    const look = () =>
      game.evaluate((node, want) => (node as unknown as Game).rides.find((r) => r.id === want)?.key, id);
    expect(await look()).toBe('eis:laterne:aus');
    const bump = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const before = { ...el.state.player };
        el.apply({ type: 'move', dir: 'n', fresh: true });
        return {
          stayed: el.state.player.x === before.x && el.state.player.y === before.y,
          lit: el.state.packs.eis?.lit,
        };
      });
    expect(await bump()).toEqual({ stayed: true, lit: [found.lamp!.join(',')] });
    await ticks(page, 3);
    await render(page, 2);
    expect(await look()).toBe('eis:laterne:an');
    expect(await bump()).toEqual({ stayed: true, lit: [found.lamp!.join(',')] }); // brennt schon: nur anstoßen
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Rodelberg in der Eis-Welt (Issue 50, `?entwickler=eis`, fester Seed 1; @3d, weil Berg, Treppe, Bahn und Reifen auch in
// 3D gezeichnet werden und die Kamera dem Reifen folgt): Der Reifen steht vom ersten Besuch an oben auf dem Gipfel. Die
// Figur steht oben auf der Treppe und läuft hinein: Sie sitzt im Reifen, 2 s später geht es die Bahn hinab (seit #175 D4
// in einem Schwung auf dem Bogen, Bild für Bild ohne Sprung und Ruck), nie bergauf, unten steigt sie aus, und der Reifen
// steht wieder oben. Alles über die Test-Uhr, gespeichert wird im Blick hinein nichts
test(
  'Spiel: Rodelberg: oben in den Reifen, die Bahn hinab, unten aussteigen, der Reifen steht wieder oben, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { stop?: string; ride?: string; h: number; deco?: string | null };
    type Game = {
      world: { seed: number; homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: unknown[];
        packs: Record<string, unknown>;
        ride?: { id: string; pos: number; phase: string };
      };
      rides: { id: string; key: string; x: number; y: number; seat?: true }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'eis' });
    await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    // auf die oberste Stufe der Treppe, links neben den Gipfel
    const top = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.eis!.bed;
      for (let y = by - 72; y <= by + 72; y++)
        for (let x = bx - 72; x <= bx + 72; x++)
          if (el.world.cell(x, y).stop === 'rodel') {
            el.state = { ...el.state, animals: [], player: { x: x - 1, y, dir: 'e' } };
            return { x, y, h: el.world.cell(x, y).h, step: el.world.cell(x - 1, y).deco };
          }
      return null;
    });
    expect(top).toMatchObject({ h: 7, step: 'hillstep' });
    await render(page, 2);
    const tube = () =>
      game.evaluate((node) => {
        const b = (node as unknown as Game).rides.find((r) => r.id === 'ride:rodel');
        return b ? { x: Math.round(b.x), y: Math.round(b.y), key: b.key, seat: !!b.seat } : null;
      });
    // immer da; der goldene Griff kommt, sobald die Fahr-Engine nachgeladen ist (bis dahin lädt er nicht ein)
    await expect
      .poll(async () => {
        await ticks(page, 1);
        await render(page);
        return await tube();
      })
      .toEqual({ x: top!.x, y: top!.y, key: 'ride:rodel:gold', seat: false });
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'e', fresh: true }));
    await render(page, 2);
    expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id)).toBe('rodel');
    expect(await tube()).toMatchObject({ key: 'ride:rodel:figur', seat: true });
    // die ganze Abfahrt Bild für Bild (#175 D4): auf dem Bogen der Bahn ohne Sprung und Ruck (6 Felder je s), die Figur
    // immer auf der Bahn oder auf einem Feld daneben (die Felder unter dem Bogen), nie bergauf
    const samples = await sampleRide(page, game, 'ride:rodel', 1.4);
    const cells = await game.evaluate(
      (node, all) => {
        const el = node as unknown as Game;
        return all.map(([x, y]) => {
          let near = false;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) near ||= el.world.cell(x + dx, y + dy).ride === 'rodel';
          return { h: el.world.cell(x, y).h, near };
        });
      },
      samples.map((m) => [m.px, m.py] as const),
    );
    expect(cells.every((c) => c.near)).toBe(true);
    const heights = cells.map((c) => c.h);
    for (let i = 0; i < 10 && (await game.evaluate((node) => !!(node as unknown as Game).state.ride)); i++) {
      await ticks(page, 5);
      await render(page, 1);
    }
    expect(heights[0]).toBe(7);
    expect(heights.at(-1)).toBeLessThanOrEqual(2);
    expect(heights.every((h, i) => i === 0 || h <= heights[i - 1]!)).toBe(true); // nie bergauf
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const p = el.state.player;
      return {
        ride: el.state.ride?.id ?? null,
        h: el.world.cell(p.x, p.y).h,
        on: el.world.cell(p.x, p.y).ride ?? null,
      };
    });
    expect(done.ride).toBeNull();
    expect(done.on).toBeNull(); // neben der Bahn ausgestiegen
    expect(done.h).toBeLessThanOrEqual(3);
    // im Bild wird der Reifen hochgezogen; nach 3 s steht er wieder oben, jetzt ohne goldenen Griff
    await ticks(page, 35);
    await render(page, 2);
    expect(await tube()).toEqual({ x: top!.x, y: top!.y, key: 'ride:rodel:leer', seat: false });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Zahlensteine an Funkel (Issue 48, `?entwickler=grube`, fester Seed 1; @3d, weil Steine und Lichter auf dem Dach auch
// in 3D gezeichnet werden): Drei Steine (seit #76, vorher vier) stehen am Bahnsteig. Die Figur läuft in den Stein 2: Er ist gewählt (Petrol),
// auf dem Dach des zweiten Wagens leuchten zwei Lichter. Eingestiegen fährt Funkel zwei Runden ohne Halt (nach der ersten
// geht ein Licht aus), erst dann steigt die Figur aus. Alles über die Test-Uhr, gespeichert wird im Blick hinein nichts
test(
  'Spiel: Zahlensteine an Funkel: 2 gewählt, zwei Runden ohne Halt, ein Licht je Runde, dann aussteigen, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ride?: string; stop?: string; deco?: string; note?: number; solid?: boolean; lane?: { at?: number } };
    type Game = {
      world: { seed: number; homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
      state: {
        player: { x: number; y: number; dir: string };
        animals: { x: number; y: number }[];
        laps?: Record<string, number>;
        ride?: { id: string; pos: number; laps?: number; phase: string };
      };
      rides: { id: string; key: string }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'grube' });
    await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    /** Bilder der Steine und des zweiten Wagens: welcher Stein gewählt ist, wie viele Lichter leuchten */
    const look = () =>
      game.evaluate((node) => {
        const el = node as unknown as Game;
        const stones = el.rides.filter((r) => r.id.startsWith('grube:stein:'));
        return {
          stones: stones.map((r) => r.id),
          chosen: stones.filter((r) => r.key.endsWith(':1')).map((r) => r.id),
          lights: Number(el.rides.find((r) => r.id === 'ride:grube:rear')?.key.at(-1)),
        };
      });
    expect(await look()).toEqual({
      stones: ['grube:stein:1', 'grube:stein:2', 'grube:stein:3'],
      chosen: ['grube:stein:1'],
      lights: 1,
    });
    // neben den Stein 2 stellen und hineinlaufen
    const picked = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.hoehle!.bed;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      for (let y = by - 40; y <= by + 40; y++)
        for (let x = bx - 40; x <= bx + 40; x++) {
          const c = el.world.cell(x, y);
          if (c.deco !== 'lapstone' || c.note !== 2) continue;
          const [dir, dx, dy] = dirs.find(([, ax, ay]) => {
            const n = el.world.cell(x - ax, y - ay);
            return !n.solid && !n.ride;
          })!;
          const from = { x: x - dx, y: y - dy };
          el.state = { ...el.state, animals: [], player: { ...from, dir: 's' } };
          el.apply({ type: 'move', dir, fresh: true });
          return { stayed: el.state.player.x === from.x && el.state.player.y === from.y, laps: el.state.laps };
        }
      return null;
    });
    expect(picked).toEqual({ stayed: true, laps: { grube: 2 } });
    await render(page, 2);
    expect(await look()).toMatchObject({ chosen: ['grube:stein:2'], lights: 2 });
    // einsteigen: zwei Runden
    const boarded = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.hoehle!.bed;
      let seat: [number, number] | undefined;
      for (let y = by - 30; y <= by + 30 && !seat; y++)
        for (let x = bx - 30; x <= bx + 30 && !seat; x++) {
          const c = el.world.cell(x, y);
          if (c.ride === 'grube' && c.lane?.at === 5) seat = [x, y];
        }
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const [dir, dx, dy] = dirs.find(([, ax, ay]) => el.world.cell(seat![0] - ax, seat![1] - ay).stop === 'grube')!;
      el.state = { ...el.state, player: { x: seat![0] - dx, y: seat![1] - dy, dir: 's' } };
      el.apply({ type: 'move', dir, fresh: true });
      return el.state.ride?.laps;
    });
    expect(boarded).toBe(2);
    const seen: number[] = [];
    let wraps = 0;
    let last = 0;
    for (let i = 0; i < 100; i++) {
      await ticks(page, 10);
      await render(page, 1);
      const now = await game.evaluate((node) => {
        const r = (node as unknown as Game).state.ride;
        return r ? { pos: r.pos, laps: r.laps ?? 1 } : null;
      });
      if (!now) break;
      if (now.pos < last) wraps++;
      last = now.pos;
      const { lights } = await look();
      expect(lights).toBe(now.laps); // so viele Lichter wie Runden, die noch kommen
      if (seen.at(-1) !== lights) seen.push(lights);
    }
    expect(seen).toEqual([2, 1]);
    expect(wraps).toBe(1);
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        ride: el.state.ride?.id ?? null,
        stop: el.world.cell(el.state.player.x, el.state.player.y).stop ?? null,
        laps: el.state.laps,
      };
    });
    expect(done).toEqual({ ride: null, stop: 'grube', laps: { grube: 2 } }); // die Wahl bleibt
    await render(page, 2);
    expect(await look()).toMatchObject({ chosen: ['grube:stein:2'], lights: 2 });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Der Maulwurf gräbt den Glitzergang (Schritt 17, `?entwickler=grube&graben=1`, fester Seed 1; @3d, weil die Welt mitten
// im Spiel neu gebaut wird und Erdwelle, Gang und Bähnchen auch in 3D gezeichnet werden): Der erste Maulwurf wohnt zu
// Hause, das Graben ist fällig (hier über die alte Stufe `faellig`), der Gang ist noch Fels und Funkel nicht da. Die Figur geht an den Grubenhalt: Der Maulwurf
// hüpft neben den Halt, die Erdwelle läuft, die Figur hüpft dabei nur; dann sind Gang, Gleis und der Klangstein `grube`
// da (Stufe `bereit`), und Funkel steht an seinem Halt. Danach eine ganze Runde vom Bahnsteig zum Bahnsteig, alles über
// die Test-Uhr. Gespeichert wird im Blick hinein nichts
test(
  'Spiel: Der Maulwurf gräbt den Glitzergang: Erdwelle, Gang und Klangstein, Funkel rollt an den Halt, dann eine ganze Runde, ohne Fehler',
  { tag: '@3d' },
  async ({ page }) => {
    const errors = watchErrors(page);
    type Cell = { ride?: string; stop?: string; deco?: string; story?: string; lane?: { at?: number } };
    type Game = {
      world: {
        homes: Record<string, { bed: [number, number] }>;
        stones: Map<string, [number, number]>;
        cell(x: number, y: number): Cell;
      };
      state: {
        tick: number;
        player: { x: number; y: number; dir: string };
        animals: { id: string; species: string; mode: string; x: number; y: number }[];
        packs: Record<string, unknown>;
        ride?: { id: string; pos: number };
        dig?: { from: number; to: number; laid?: true };
      };
      rides: { id: string; x: number; y: number }[];
      apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
    };
    await page.addInitScript(() => {
      const real = crypto.getRandomValues.bind(crypto);
      const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
      Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    });
    const game = await openGame(page, { clock: true, dev: 'grube&graben=1' });
    await expectView(page);
    await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
    await ticks(page, 5);
    await render(page, 2);
    // an den Bahnsteig neben dem künftigen Sitz (der Gang ist noch Fels, das Gleis fehlt), nur der Maulwurf bleibt
    const before = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const [bx, by] = el.world.homes.hoehle!.bed;
      let seat: [number, number] | undefined;
      for (let y = by - 30; y <= by + 30 && !seat; y++)
        for (let x = bx - 30; x <= bx + 30 && !seat; x++) if (el.world.cell(x, y).lane?.at === 5) seat = [x, y];
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const [, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(seat![0] - dx, seat![1] - dy).stop === 'grube')!;
      const mole = el.state.animals.filter((a) => a.species === 'maulwurf' && a.mode === 'home');
      el.state = { ...el.state, animals: mole, player: { x: seat![0] - dx, y: seat![1] - dy, dir: 's' } };
      return {
        seat,
        mole: mole.length,
        ride: el.world.cell(...seat!).ride ?? null,
        grube: (el.state.packs.fahrt as { grube?: unknown }).grube,
        funkel: el.rides.filter((r) => r.id.startsWith('ride:grube:')).length,
      };
    });
    expect(before).toMatchObject({ mole: 1, ride: null, grube: { stage: 'faellig' }, funkel: 0 });
    // der nächste Takt: Es klopft, der Maulwurf hüpft neben den Halt, die Erdwelle läuft
    await ticks(page, 1);
    const started = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const mole = el.state.animals.find((a) => a.species === 'maulwurf')!;
      const at = [el.state.player.x, el.state.player.y];
      el.apply({ type: 'move', dir: 'n', fresh: true }); // die Figur hüpft nur
      return {
        dig: !!el.state.dig,
        mole: [mole.x, mole.y],
        moved: at.join() !== `${el.state.player.x},${el.state.player.y}`,
      };
    });
    expect(started.dig).toBe(true);
    expect(started.moved).toBe(false);
    expect(
      Math.max(Math.abs(started.mole[0]! - before.seat![0]), Math.abs(started.mole[1]! - before.seat![1])),
    ).toBeLessThanOrEqual(3);
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      await ticks(page, 5);
      await render(page, 1);
      const now = await game.evaluate((node) => {
        const el = node as unknown as Game;
        return { dig: !!el.state.dig, ids: el.rides.map((r) => r.id) };
      });
      now.ids.forEach((id) => seen.add(id));
      if (!now.dig) break;
    }
    expect(seen.has('grube-erde')).toBe(true); // die Erdwelle war zu sehen
    expect([...seen].some((id) => id.startsWith('grube-bau:'))).toBe(true); // hinter ihr wuchs das Gleis mit
    const dug = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const stone = el.world.stones.get('grube');
      const seat = el.rides.find((r) => r.id === 'ride:grube:seat');
      return {
        dig: el.state.dig ?? null,
        grube: (el.state.packs.fahrt as { grube?: unknown }).grube,
        stone: stone ? [el.world.cell(...stone).deco, el.world.cell(...stone).story] : null,
        seat: seat ? [Math.round(seat.x), Math.round(seat.y)] : null,
      };
    });
    expect(dug).toEqual({
      dig: null,
      grube: { stage: 'bereit' },
      stone: ['klangstein', 'grube'],
      seat: before.seat,
    });
    // eine ganze Runde vom Bahnsteig aus
    const boarded = await game.evaluate((node) => {
      const el = node as unknown as Game;
      const dirs: [string, number, number][] = [
        ['e', 1, 0],
        ['w', -1, 0],
        ['s', 0, 1],
        ['n', 0, -1],
      ];
      const [sx, sy] = [el.state.player.x, el.state.player.y];
      const seat = el.rides.find((r) => r.id === 'ride:grube:seat')!;
      const [dir] = dirs.find(([, dx, dy]) => sx + dx === Math.round(seat.x) && sy + dy === Math.round(seat.y))!;
      el.state = { ...el.state, animals: [] };
      el.apply({ type: 'move', dir, fresh: true });
      return el.state.ride?.id;
    });
    expect(boarded).toBe('grube');
    for (let i = 0; i < 60; i++) {
      if (!(await game.evaluate((node) => !!(node as unknown as Game).state.ride))) break;
      await ticks(page, 10);
      await render(page, 1);
    }
    const done = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return {
        ride: el.state.ride?.id ?? null,
        stop: el.world.cell(el.state.player.x, el.state.player.y).stop ?? null,
        grube: (el.state.packs.fahrt as { grube?: unknown }).grube,
      };
    });
    expect(done).toEqual({ ride: null, stop: 'grube', grube: { stage: 'bereit', gefahren: true } });
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
      [],
    );
    expect(errors).toEqual([]);
  },
);

// Klingeltore und Glitzergang der Grubenbahn (Schritt 16, `?entwickler=grube`, fester Seed 1, in 2D): Zu Fuß gegen das
// Tor am Ausgang gelaufen klingt es, die Figur bleibt davor stehen, und Funkel am Halt blinkt; danach eine ganze Runde
// durch den Glitzergang: Die Tore heben ihre Scheibe, die Röhren singen, in der Mitte tutet Funkel mit Echo. Gezählt
// werden alle Töne, die die Seite spielt (Oszillatoren mit Beginn und Ende auf der Uhr des Spiels): nie mehr als sechs
// zugleich (sfx.ts begrenzt nur sofortige Töne, eingeplante nicht)
test('Spiel: Funkel durch den Glitzergang: Klingeltor zu Fuß, Tore und Echo beim Durchfahren, höchstens sechs Stimmen, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Cell = { ride?: string; stop?: string; chimeGate?: string; lane?: { at?: number; part?: string } };
  type Body = { id: string; z: number; glow?: true };
  type Game = {
    world: { homes: Record<string, { bed: [number, number] }>; cell(x: number, y: number): Cell };
    state: {
      player: { x: number; y: number; dir: string };
      animals: unknown[];
      ride?: { id: string; pos: number };
      sleeping: boolean;
    };
    rides: Body[];
    apply(cmd: { type: 'move'; dir: string; fresh?: boolean }): void;
  };
  await page.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
    // jeder Ton der Seite: Beginn und Ende in Sekunden auf der Uhr des Spiels (Test-Uhr), aus start/stop des Oszillators
    const log: [number, number][] = [];
    (window as unknown as { __mwVoices: typeof log }).__mwVoices = log;
    const on = (node: OscillatorNode, when: number) => performance.now() / 1000 + (when - node.context.currentTime);
    // start und stop erbt der Oszillator von AudioScheduledSourceNode: eigene davor, die weiterreichen
    const base = AudioScheduledSourceNode.prototype;
    const index = new WeakMap<OscillatorNode, number>();
    OscillatorNode.prototype.start = function (this: OscillatorNode, when = 0) {
      index.set(this, log.push([on(this, when), Infinity]) - 1);
      base.start.call(this, when);
    };
    OscillatorNode.prototype.stop = function (this: OscillatorNode, when = 0) {
      const i = index.get(this);
      if (i !== undefined) log[i]![1] = on(this, when);
      base.stop.call(this, when);
    };
  });
  const game = await openGame(page, { clock: true, dev: 'grube' });
  await page.keyboard.press('ArrowDown'); // weckt die Figur und gibt den Ton frei (eine Geste)
  await ticks(page, 5);
  await render(page, 2);
  const voices = () =>
    page.evaluate(() => {
      const log = (window as unknown as { __mwVoices: [number, number][] }).__mwVoices;
      const most = Math.max(0, ...log.map(([a]) => log.filter(([b, e]) => b <= a && a < e).length));
      return { notes: log.length, most };
    });
  // zu Fuß vor das Tor am Ausgang (auf das offene Gleis davor) und hineinlaufen
  const rung = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.hoehle!.bed;
    const dirs: [string, number, number][] = [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ];
    for (let y = by - 30; y <= by + 30; y++)
      for (let x = bx - 30; x <= bx + 30; x++) {
        if (el.world.cell(x, y).chimeGate !== 'out') continue;
        const [dir, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(x - dx, y - dy).lane?.part === 'open')!;
        el.state = { ...el.state, animals: [], player: { x: x - dx, y: y - dy, dir: 's' } };
        el.apply({ type: 'move', dir, fresh: true });
        return { gate: [x, y], at: [el.state.player.x, el.state.player.y], from: [x - dx, y - dy] };
      }
    return undefined;
  });
  expect(rung).toBeDefined();
  expect(rung!.at).toEqual(rung!.from); // vor dem Tor stehen geblieben
  await render(page, 1);
  const blink = await game.evaluate(
    (node) => !!(node as unknown as Game).rides.find((r) => r.id === 'ride:grube:loco')?.glow,
  );
  expect(blink).toBe(true); // Funkel am Halt antwortet: die Lampe blinkt
  const foot = await voices();
  expect(foot.notes).toBeGreaterThanOrEqual(5); // drei Töne des Tors und das Signal von Funkel
  // einsteigen vom Bahnsteig neben dem Sitz und eine ganze Runde fahren
  const boarded = await game.evaluate((node) => {
    const el = node as unknown as Game;
    const [bx, by] = el.world.homes.hoehle!.bed;
    let seat: [number, number] | undefined;
    for (let y = by - 30; y <= by + 30 && !seat; y++)
      for (let x = bx - 30; x <= bx + 30 && !seat; x++) {
        const c = el.world.cell(x, y);
        if (c.ride === 'grube' && c.lane?.at === 5) seat = [x, y];
      }
    const dirs: [string, number, number][] = [
      ['e', 1, 0],
      ['w', -1, 0],
      ['s', 0, 1],
      ['n', 0, -1],
    ];
    const [dir, dx, dy] = dirs.find(([, dx, dy]) => el.world.cell(seat![0] - dx, seat![1] - dy).stop === 'grube')!;
    el.state = { ...el.state, animals: [], player: { x: seat![0] - dx, y: seat![1] - dy, dir: 's' } };
    el.apply({ type: 'move', dir, fresh: true });
    return el.state.ride?.id;
  });
  expect(boarded).toBe('grube');
  const seen = new Set<string>();
  let lifted = false;
  for (let i = 0; i < 120; i++) {
    const now = await game.evaluate((node) => {
      const el = node as unknown as Game;
      return { riding: !!el.state.ride, ids: el.rides.map((r) => r.id) };
    });
    now.ids.forEach((id) => seen.add(id));
    if (!now.riding) break;
    // je halbe Sekunde fünf Takte und ein Bild (nicht zehn): Geprüft werden Tore, Körper und Töne, nicht die Bewegung
    // Bild für Bild (das tut „Grubenbähnchen Funkel … eine ganze Runde“); die Töne spielt `ambient` aus dem, was seit dem
    // letzten Bild überfahren wurde. Seit D3 dauert eine Runde gut 36 s statt 15–20 s, mit zehn Bildern je Schritt
    // reichte die Zeit eines Tests in der Pipeline nicht mehr
    await ticks(page, 5);
    await render(page, 1, 0);
    lifted ||= await game.evaluate((node) => {
      const rides = (node as unknown as Game).rides;
      const z = (id: string) => rides.find((r) => r.id === id)?.z ?? 0;
      return z('grube-tor:in:scheibe') - z('grube-tor:out:scheibe') > 0.1;
    });
  }
  expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toBeNull();
  expect([...seen].filter((id) => id.startsWith('grube-tor:') || id === 'grube-fall').sort()).toEqual([
    'grube-fall',
    'grube-tor:in',
    'grube-tor:in:scheibe',
    'grube-tor:out',
    'grube-tor:out:scheibe',
  ]);
  expect(lifted).toBe(true); // durch das Tor am Eingang: die Scheibe hebt sich
  const ride = await voices();
  // beim Durchfahren: Röhren aufwärts, Tuten mit zwei Echos, Röhren abwärts (je 6) und die Töne von Funkel
  expect(ride.notes - foot.notes).toBeGreaterThanOrEqual(18);
  expect(ride.most).toBeLessThanOrEqual(6);
  expect(errors).toEqual([]);
});

// Hinführen zu Sehenswürdigkeiten (Issue 28, in 2D): In einer neuen Welt ruft nach den ersten 20 s der Klangstein am
// Bett, sobald das Kind läuft (#122: im Stehen still), und der Funkelfreund erscheint als kleiner Körper zwischen Figur
// und Stein. Läuft die Figur in den Stein, erklingt
// seine Geschichte, und der Freund ist fort: Der Stein lockt nie wieder. Regeln je Fall: mitwachsen-sight.test.ts
test('Spiel: Hinführen – der Funkelfreund zeigt zum Klangstein am Bett und verschwindet, wenn er gehört ist, ohne Fehler', async ({
  page,
}) => {
  const errors = watchErrors(page);
  type Game = {
    state: {
      player: { x: number; y: number; dir: string };
      heard: string[];
      lure?: { goal?: { id: string }; friend?: { id: string; x: number; y: number; at: [number, number] } };
    };
    rides: { id: string; x: number; y: number }[];
    world: { stones: Map<string, [number, number]> };
    apply(cmd: { type: 'move'; dir: string }): void;
  };
  const game = await openGame(page, { clock: true });
  await expectView(page);
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
  const friend = () =>
    game.evaluate((node) => {
      const el = node as unknown as Game;
      return { lure: el.state.lure?.friend, body: el.rides.find((r) => r.id === 'freund') };
    });
  await ticks(page, 150);
  await render(page);
  expect((await friend()).body).toBeUndefined(); // in den ersten 20 s lockt nichts
  await ticks(page, 80);
  await render(page);
  expect((await friend()).body).toBeUndefined(); // wer nur steht, wird nicht gelockt (#122)
  await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // das Kind läuft
  await ticks(page, 10);
  await render(page);
  const shown = await friend();
  expect(shown.lure?.id).toBe('klangstein');
  const stone = await game.evaluate((node) => (node as unknown as Game).world.stones.get('bett')!);
  expect(shown.lure!.at).toEqual(stone);
  expect(shown.body).toBeDefined(); // im Bild, als Körper wie die Fahrzeuge
  // neben den Stein und hinein: Die Geschichte erklingt, der Stein ist gehört
  await game.evaluate((node, [x, y]) => {
    const el = node as unknown as Game;
    el.state = { ...el.state, player: { x: x + 1, y, dir: 'w' } };
    el.apply({ type: 'move', dir: 'w' });
  }, stone);
  expect(await game.evaluate((node) => (node as unknown as Game).state.heard)).toContain('bett');
  await ticks(page, 10);
  await render(page);
  expect(await friend()).toEqual({ lure: undefined, body: undefined });
  expect(errors).toEqual([]);
});

// Öffnung der Wüste (#217 Aufgabe 10) über den Entwickler-Schalter (`?entwickler=sand&erdmaennchen=1&bett=…`: die
// Erdmännchen sind fällig, die Figur wacht in diesem Bett auf), je Bett-Art ein Test: das Lichtungsbett, das Wolkenbett
// (Glitzi fliegt das Kind zum Fuß der Treppe; ihr Übergang vom Aufstieg in den Flug Bild für Bild gemessen, geerbter
// Punkt aus #217 Aufgabe 1) und das Grottenbett (der Segler fährt durch den Gang). Am Morgen: der Sandhügel gleich neben
// dem Bett (höchstens 3 Felder, auf der Wiese), die drei Erdmännchen ploppen und buddeln, der Segler kommt hervor, sie sitzen auf der Bordwand. Einsteigen, er
// fährt bis vor den Sandsteinbogen (nie auf die Torplatte), dort Kamel, Sandlöcher, Erdmännchen und die Kanne mit der
// goldenen Mulde; ein Pfeil gießt, die anderen Güsse kommen von selbst, das Tor geht auf, er fährt durch den Bogen bis in
// die Oase, das Kamel trottet hinterher und legt sich ans Wasserloch. 2D und 3D, gespeichert wird im Entwickler-Schalter
// nichts. Gewartet wird nur auf Zustände
for (const bett of ['lichtung', 'wolken', 'hoehle'] as const)
  test(
    `Spiel: Öffnung der Wüste vom Bett ${bett}: Erdmännchen, Sandsegler, Wasser für das Kamel, Oase, ohne Fehler`,
    { tag: '@3d' },
    async ({ page }) => {
      const errors = watchErrors(page);
      type Body = { id: string; key: string; x: number; y: number; z: number; seat?: true };
      type Game = {
        world: {
          cell(x: number, y: number): { plate?: string; solid: boolean; deco: string | null };
          realm(x: number, y: number): string;
          homes: Record<string, { bed: readonly [number, number] }>;
        };
        state: {
          tick: number;
          player: { x: number; y: number; dir: string };
          openGates: string[];
          heave?: { gate: string; n: number };
          ride?: { id: string };
          packs: Record<string, Record<string, unknown> | undefined>;
        };
        rides: readonly Body[];
        apply(cmd: { type: 'move'; dir: string; fresh?: true; tap?: true; ride?: string }): void;
        lift(): void;
        r3d: unknown;
      };
      const game = await openGame(page, { clock: true, dev: `sand&erdmaennchen=1&bett=${bett}`, seed: 7 });
      const webgl = await expectView(page);
      await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 's' })); // aufwachen
      await ticks(page, 2);
      await render(page);
      /**
       * Die Figur neben den Körper `id` stellen (begehbar, in seiner Gegend, keine Torplatte) und hinein; auch auf der Wiese:
       * Dort wartet der Segler am Morgen gleich neben dem Bett
       */
      const board = async (id: string) => {
        const dir = await game.evaluate((node, body) => {
          const el = node as unknown as Game;
          const b = el.rides.find((r) => r.id === body);
          if (!b) return null;
          const [x, y] = [Math.round(b.x), Math.round(b.y)];
          const dirs: [string, number, number][] = [
            ['e', 1, 0],
            ['w', -1, 0],
            ['s', 0, 1],
            ['n', 0, -1],
          ];
          for (const [dir, dx, dy] of dirs) {
            const [px, py] = [x - dx, y - dy];
            const c = el.world.cell(px, py);
            const flat = !c.deco || ['flower', 'fern', 'mushroom'].includes(c.deco);
            if (c.solid || !flat || c.plate || el.world.realm(px, py) !== el.world.realm(x, y)) continue;
            el.state = { ...el.state, player: { x: px, y: py, dir } };
            el.lift();
            return dir;
          }
          return null;
        }, id);
        expect(dir, `Platz neben ${id}`).not.toBeNull();
        await ticks(page, 2);
        await game.evaluate((node, d) => (node as unknown as Game).apply({ type: 'move', dir: d, fresh: true }), dir!);
      };
      if (bett === 'wolken') {
        // Glitzi liegt mit Sattel am Kissen; einsteigen, sie fliegt zum Fuß der Treppe: Bild für Bild ihre Lage samt Höhe
        await expect
          .poll(async () => {
            await ticks(page, 1);
            await render(page);
            return game.evaluate((node) => (node as unknown as Game).rides.some((r) => r.id === 'ride:wolken'));
          })
          .toBe(true);
        await game.evaluate((node) =>
          (node as unknown as Game).apply({ type: 'move', dir: 's', fresh: true, tap: true, ride: 'wolken' }),
        );
        expect(await game.evaluate((node) => (node as unknown as Game).state.ride?.id)).toBe('wolken');
        // geprüft werden Lagen, nicht Pixel: an WebGL nur jedes 40. Bild (alle 2 s), Software-WebGL braucht in der Pipeline
        // je Bild 80–150 ms und holt sie beim nächsten Aufruf nach (bei jedem 10. waren es rund 40 Bilder)
        await drawEvery(page, 40);
        const frames = await game.evaluate(async (node, frame) => {
          type Clock = { ms: number; idle(el: unknown): Promise<void> };
          const el = node as unknown as Game & { frame(t: number): void; pace: { held(): unknown } };
          const clock = (window as unknown as { __MW_TEST: Clock }).__MW_TEST;
          const out: { x: number; y: number; z: number; go: boolean }[] = [];
          for (let i = 0; i < 2000 && el.state.ride; i++) {
            await clock.idle(el);
            for (const half of [0, 1]) {
              clock.ms += frame;
              if (!half) (el as unknown as { apply(c: unknown): void }).apply({ type: 'tick', held: el.pace.held() });
              el.frame(performance.now());
              const b = el.rides.find((r) => r.id === 'ride:wolken');
              const go = (el.state.ride as { phase?: string } | undefined)?.phase === 'go';
              if (b && el.state.ride) out.push({ x: b.x, y: b.y, z: b.z, go });
            }
          }
          await clock.idle(el);
          return out;
        }, FRAME_MS);
        await drawEvery(page, 1);
        // Übergang vom Aufstieg in den Flug: die Änderung der Geschwindigkeit je Bild (Felder, mit Höhe), solange sie
        // fliegt (vorher hüpft das Kind beim Aufsitzen); gemessen 0,049 je Bild von 50 ms, wo der Aufstieg in den Flug
        // übergeht (sonst um 0,01), auf 60 Bilder je s umgerechnet 0,005 (Grenze des Bogen-Guards `MAX_JERK` 0,022)
        const v = frames.slice(1).map((f, i) => [f.x - frames[i]!.x, f.y - frames[i]!.y, f.z - frames[i]!.z]);
        const jerk = v
          .slice(1)
          .map((d, i) => Math.hypot(d[0]! - v[i]![0]!, d[1]! - v[i]![1]!, d[2]! - v[i]![2]!))
          .filter((_, i) => frames[i]!.go && frames[i + 2]!.go);
        test.info().annotations.push({
          type: 'glitzi-aufstieg',
          description: `Bilder ${frames.length}, größter Ruck im Flug ${Math.max(...jerk).toFixed(3)}`,
        });
        expect(jerk.length).toBeGreaterThan(100);
        expect(Math.max(...jerk)).toBeLessThan(0.06); // kein Ruck beim Übergang vom Aufstieg in den Flug
        expect(await game.evaluate((node) => (node as unknown as Game).state.ride ?? null)).toBeNull();
      }
      // der Morgen der Öffnung: Hügel, drei Erdmännchen, der Segler kommt hervor, sie sitzen auf der Bordwand; je Blick
      // 3 Takte wie die Seite, an WebGL nur jedes 40. Bild (vorher je Blick eines, rund 20 Bilder)
      const seen = new Set<string>();
      await drawEvery(page, 40);
      await expect
        .poll(
          async () => {
            await play(page, 3 * TICK_MS);
            const now = await game.evaluate((node) => {
              const el = node as unknown as Game;
              return { ids: el.rides.map((r) => r.id), key: el.rides.find((r) => r.id === 'ride:segler')?.key ?? '' };
            });
            for (const id of now.ids) seen.add(id);
            return now.key;
          },
          { intervals: [0] },
        )
        .toMatch(/:wach:/);
      await drawEvery(page, 1);
      expect(['sand:huegel', 'sand:erd:0', 'sand:erd:1', 'sand:erd:2'].filter((id) => !seen.has(id))).toEqual([]);
      const cart = await game.evaluate((node) => {
        const el = node as unknown as Game;
        const b = el.rides.find((r) => r.id === 'ride:segler')!;
        const [x, y] = [Math.round(b.x), Math.round(b.y)];
        const bed = el.world.homes[el.world.realm(x, y)]?.bed;
        return { realm: el.world.realm(x, y), near: bed ? Math.max(Math.abs(x - bed[0]), Math.abs(y - bed[1])) : -1 };
      });
      expect(cart.realm).toBe(bett === 'wolken' ? 'lichtung' : bett);
      if (bett !== 'wolken') expect(cart.near).toBeLessThanOrEqual(3); // gleich neben dem Bett
      /**
       * Im Bildausschnitt (Review nach Aufgabe 10, Pflichtpunkt 1: Vorher blieb die Kamera auf dem Segler, Kamel und Mulde
       * lagen unten aus dem Bild oder unter Tierleiste und Steuerkreuz): Sobald das Kind gießen kann, liegen Mulde (Boden)
       * und Kamel (Boden und Kopf) im Bild, mit Rand zu den Ecken, über der Tierleiste und neben dem Steuerkreuz, auf
       * dem Tablet und dem Handy, quer und hoch, gemessen mit der Projektion der Seite (2D wie 3D). Das Steuerkreuz
       * zeigt die Seite sonst nur bei Berührung: Für die Messung zeigt sie es (Klasse `touch`), danach wieder nicht.
       * Die Tierleiste misst der Test dort, wo die Seite sie gezeichnet hat (`Album.drawn`, Review C: auf dem Handy hoch
       * bricht sie in zwei Reihen um und rückt über das Steuerkreuz, ein fester Rand unten prüfte das nicht)
       */
      const framed = async () => {
        const sizes = [
          [1024, 768],
          [768, 1024],
          [390, 844],
          [844, 390],
        ] as const;
        const before = page.viewportSize()!;
        await drawEvery(page, 1);
        for (const [width, height] of sizes) {
          await page.setViewportSize({ width, height });
          await render(page, 2);
          const seen = await game.evaluate((node) => {
            const el = node as unknown as Game & {
              project(x: number, y: number, z: number): [number, number];
              frame(t: number): void;
              classList: DOMTokenList;
              querySelector(s: string): Element | null;
              renderer: { album: { drawn?: { top: number; bottom: number; left: number; right: number } } };
            };
            el.classList.add('touch');
            el.frame(performance.now()); // mit Steuerkreuz rückt die Leiste darüber: so gezeichnet messen
            const canvas = el.querySelector('canvas.mw-canvas')!.getBoundingClientRect();
            const pad = el.querySelector('.mw-pad')!.getBoundingClientRect();
            const bar = el.renderer.album.drawn;
            el.classList.remove('touch');
            const at = (id: string, up: number) => {
              const b = el.rides.find((r) => r.id === id);
              return b ? el.project(b.x + 0.5, b.y + 0.5, b.z + up) : null;
            };
            return {
              w: canvas.width,
              h: canvas.height,
              pad: {
                l: pad.left - canvas.left,
                t: pad.top - canvas.top,
                r: pad.right - canvas.left,
                b: pad.bottom - canvas.top,
              },
              bar: bar ?? null,
              points: { mulde: at('sand:mulde', 0), kamel: at('sand:kamel', 0), kopf: at('sand:kamel', 1.6) },
            };
          });
          for (const [what, p] of Object.entries(seen.points)) {
            const name = `${what} bei ${width} × ${height}`;
            expect(p, name).not.toBeNull();
            const [x, y] = p!;
            expect(x > 24 && x < seen.w - 24 && y > 24, `${name}: ${x}, ${y}`).toBe(true);
            expect(seen.bar, `${name}: Tierleiste gezeichnet`).not.toBeNull();
            const bar = seen.bar!;
            const under = y > bar.top - 8 && x > bar.left - 8 && x < bar.right + 8;
            expect(under, `${name}: über der Tierleiste (${x}, ${y}; Leiste ${JSON.stringify(bar)})`).toBe(false);
            const { l, t, r, b } = seen.pad;
            expect(
              x > l - 8 && x < r + 8 && y > t - 8 && y < b + 8,
              `${name}: neben dem Steuerkreuz (${x}, ${y}; Steuerkreuz ${l}, ${t}, ${r}, ${b})`,
            ).toBe(false);
          }
        }
        await page.setViewportSize(before);
        await render(page, 2);
        await drawEvery(page, 20);
      };
      // einsteigen und fahren: Halt vor dem Sandtor, das Ritual, ein Pfeil gießt, weiter bis in die Oase
      await board('ride:segler');
      const ritual = new Set<string>();
      let poured = false;
      let onPlate = false;
      // Je Aufruf bis zu 10 Takte, nach jedem die Torplatte und ein Bild mit den Körpern des Rituals. An WebGL geht nur
      // jedes 20. Bild (alle 2 s, `drawEvery`): Geprüft werden Lagen, nicht Pixel. Vorher je Schritt ein eigenes Bild und
      // zwei Aufrufe mehr, im Ritual (rund 140 Takte) alle 2 Takte: rund 100 Bilder in Software-WebGL zu 80–150 ms, die
      // Seite holt sie beim nächsten Aufruf nach; auf dem Runner über 30 s (#217, Deploy von 6a93bdc rot)
      await drawEvery(page, 20);
      for (let i = 0; i < 400; i++) {
        const now = await game.evaluate(
          async (node, [count, ms, from, gate, pouring]) => {
            type Clock = { ms: number; idle(el: unknown): Promise<void> };
            const el = node as unknown as Game & {
              apply(c: unknown): void;
              frame(t: number): void;
              pace: { held(): unknown };
            };
            const clock = (window as unknown as { __MW_TEST: Clock }).__MW_TEST;
            const heave = () => {
              const h = el.state.heave as { gate: string; n: number; at: number } | undefined;
              return h?.gate === gate ? h : undefined;
            };
            /** Darf das Kind gießen (ab `POUR_FROM` Takten nach dem Halt, die Kanne im Bild)? Dort hält der Schritt an */
            const can = () => {
              const h = heave();
              return (
                pouring && h?.n === 0 && el.state.tick - h.at >= from && el.rides.some((r) => r.id === 'sand:kanne')
              );
            };
            let plate = false;
            const seen = new Set<string>();
            const shot = () => {
              el.frame(performance.now());
              if (heave())
                for (const r of el.rides)
                  if (r.id.startsWith('sand:') || r.id === 'ride:segler:kind') seen.add(r.id.replace(/:\d$/, ''));
            };
            for (let k = 0; k < count; k++) {
              await clock.idle(el);
              clock.ms += ms;
              el.apply({ type: 'tick', held: el.pace.held() });
              const { x, y } = el.state.player;
              plate ||= el.world.cell(x, y).plate === gate;
              shot();
              if (can()) break;
            }
            await clock.idle(el);
            return { plate, seen: [...seen], ride: el.state.ride?.id ?? null, pour: can() };
          },
          [10, TICK_MS, POUR_FROM, 'sand', !poured] as const,
        );
        for (const id of now.seen) ritual.add(id);
        onPlate ||= now.plate;
        if (now.pour) {
          await framed(); // Kamel und Mulde im Bildausschnitt, Tablet und Handy, quer und hoch
          await game.evaluate((node) => (node as unknown as Game).apply({ type: 'move', dir: 'n', fresh: true }));
          await ticks(page, 1);
          poured = (await game.evaluate((node) => (node as unknown as Game).state.heave?.n ?? 0)) === 1;
          expect(poured).toBe(true); // ein Pfeil: der erste Guss
        }
        if (!now.ride && i > 3) break;
      }
      await drawEvery(page, 1);
      expect(poured).toBe(true);
      expect(onPlate).toBe(false); // die Fahrt der Öffnung fährt nie über die Torplatte
      for (const id of [
        'sand:kamel',
        'sand:loch',
        'sand:erd',
        'sand:mulde',
        'sand:mulde:rand',
        'sand:kanne',
        'ride:segler:kind',
      ])
        expect(ritual.has(id), id).toBe(true);
      await ticks(page, 15); // aussteigen
      await render(page, 2);
      expect(
        await game.evaluate((node) => {
          const el = node as unknown as Game;
          const { x, y } = el.state.player;
          return {
            ride: el.state.ride?.id ?? null,
            realm: el.world.realm(x, y),
            open: el.state.openGates.includes('sand'),
            stage: (el.state.packs.sand?.erdmaennchen as { stage?: string } | undefined)?.stage,
          };
        }),
      ).toEqual({ ride: null, realm: 'sand', open: true, stage: 'offen' });
      // das Kamel trottet zum Wasserloch und legt sich
      await expect
        .poll(
          async () => {
            await ticks(page, 5);
            await render(page);
            return game.evaluate((node) => (node as unknown as Game).rides.find((r) => r.id === 'sand:kamel')?.key);
          },
          { intervals: [0] },
        )
        .toBe('sand:kamel:liegt');
      expect(webgl).toBe(await game.evaluate((el) => !!(el as unknown as Game).r3d));
      await page.evaluate(() => dispatchEvent(new Event('pagehide')));
      expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('larmic.games.')))).toEqual(
        [],
      );
      expect(errors).toEqual([]);
    },
  );
