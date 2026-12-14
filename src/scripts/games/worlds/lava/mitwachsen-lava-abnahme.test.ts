// Lücken aus der Abnahme der Lava-Welt (Nachtrag zu #96, Aufgabe 13, Plan docs/games/lavawelt.md): Ockergras statt des
// Lilas der Pilzwelt (2D, 3D, Karte), Pünktchen tagsüber auf seinem warmen Stein am Kachelofen-Bett (antwortet, führt
// nie), die Begegnungen führen zum Tier, wo es gerade ist (auch wenn es weiterläuft), der Entwickler-Schalter
// `&salamander=1` lässt keinen führenden Pinguin zurück, warme Luft in 3D, matte Fugen im offenen Lavator, Bernstein
// statt Rost an den Türmen in 2D und die Postkarte am Lavator. Ganze Welten nur für wenige Seeds (Regel „Welten bauen
// ~20 Seeds tief“: hier reichen zwei, die Lage prüfen die anderen Dateien).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { THEME_COLORS, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { PUENKTCHEN_COLORS, puenktchenParts } from '../../../../data/games/worlds/lava/mitwachsen-ballon-model';
import { BELLY, PUNKT_FINE, PUNKT_MODEL } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import { devProgress } from '../../mitwachsen-dev';
import { flow, FUGE, FUGE_DIM, voxels } from '../../mitwachsen-gate-lava';
import { BASALT, OCHRE, flatColors } from '../../mitwachsen-ground-2d';
import { leader } from '../../mitwachsen-guide';
import { mapColor } from '../../mitwachsen-map';
import { postcard } from '../../mitwachsen-plate';
import { CALM, GIVE_UP, goalsOf, quiet, sightStep, sightsOf, type Lure, type SightEvent } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, worldOf } from '../../test-worlds';
import { yardOf } from './mitwachsen-lava';
import { LAND_IDS, LAVA_IDS, MEET_SIGHTS, meetId } from './mitwachsen-lava-tiere';
import { SWIM_SIGHTS } from './mitwachsen-lava-schwimmer';
import { KOMM_FOR, PUNKT, greetedAt } from './mitwachsen-puenktchen';
import { KEEPER_PARTS, KOMM_TICKS, ON_STONE, dayBodies } from './mitwachsen-puenktchen-look';
import { LAVA_AIR } from './view-3d';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava'];
const TICK: Cmd = { type: 'tick' };
const AT = { now: 0, frac: 0, reduced: false, lit: false };
const LILAC = ['#8a76cc', '#7462b4', '#a594e3'];
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
/** Nach dem Öffnen: Pünktchen hat das Lavator aufgemacht (`packs.lava.punkt` Stufe `offen`) */
const OPENED = { lava: { punkt: { stage: 'offen' }, bett: 'lichtung', platten: 7 } };

function run(s: State, w: World, cmds: readonly Cmd[], rules = [LAVA_PACK]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, rules);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach am Kachelofen-Bett, mit Spielstand `packs` */
function awake(w: World, packs: Record<string, unknown> = OPENED): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs, position: [...w.homes.lava.bed] });
  return run(s0, w, [{ type: 'move', dir: 's' }, TICK, TICK, TICK]).s;
}

/** Farbton in Grad (0 … 360) */
function hue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b),
    d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}

describe('Ockergras statt Lila (Abnahme, Punkt 1; seit #125 dunkles Bernstein ohne grüne Polster)', () => {
  it.each([1, 7])('Seed %i: Dampftal und Wiese am Kachelofen-Bett sind Bernstein ohne Polster, nie Lila', (seed) => {
    const w = lavaWorld(seed);
    const [bx, by] = w.homes.lava.bed;
    let grass = 0;
    for (let y = by - 12; y <= by + 12; y++)
      for (let x = bx - 12; x <= bx + 12; x++) {
        const c = w.cell(x, y);
        if (w.realm(x, y) !== 'lava') continue;
        expect(c.ground, `${x},${y}`).not.toBe('moss'); // das Moos der Pilzwelt gibt es hier nicht
        if (c.ground !== 'ochre') continue;
        grass++;
        expect(c.color, `${x},${y}`).toBeUndefined(); // keine grünen Polster mehr (#125)
        for (const color of [...flatColors(c)!, mapColor(c)]) expect(LILAC, `${x},${y}`).not.toContain(color);
      }
    expect(w.cell(bx + 2, by + 2)).toMatchObject({ ground: 'ochre', garden: true }); // die Wiese
    expect(grass).toBeGreaterThan(150); // gemessen 170 und 175: Vorn ist der runde Krater schmaler, der Rundweg ist Basalt (#125)
  });

  it('Ockergras: dunkles Bernstein (Farbton 25–45°), kein Lila, kein Grün; in 2D, 3D und auf der Karte gleich', async () => {
    expect(hue(OCHRE.top)).toBeGreaterThan(25);
    expect(hue(OCHRE.top)).toBeLessThan(45);
    const plain: Cell = { h: 1, ground: 'ochre', deco: null, region: 'lava', solid: false, biome: 'lava' };
    expect(flatColors(plain)).toEqual([OCHRE.side, OCHRE.top]);
    expect(mapColor(plain)).toBe(OCHRE.top);
    const v3 = await pack.view3d!();
    expect(v3.ground(plain, OPEN, 0, 0)).toEqual({ tiles: ['fur', 'fur', 'fur'], top: OCHRE.top, side: OCHRE.side });
  });

  it('die Pilzwelt bleibt: Moos in Lila wie bisher (2D und Karte)', () => {
    const moss: Cell = { h: 1, ground: 'moss', deco: null, region: 'wild', solid: false };
    expect(flatColors(moss)).toEqual(['#6a4a3a', '#8a76cc']);
    expect(mapColor(moss)).toBe('#8a76cc');
  });
});

describe('Pünktchen tagsüber auf seinem warmen Stein (Abnahme, Punkt 2)', () => {
  it('nach dem Öffnen sitzt er auf dem warmen Stein am Kachelofen-Bett, ruhig, Augen offen, Punkte glimmen weich', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const [x, y] = yardOf(w.homes.lava.bed).warm;
    expect(w.cell(x, y).deco).toBe('warmstone');
    const body = dayBodies(s, w, AT);
    expect(body).toHaveLength(1); // keine leuchtenden Punkte über dem Rücken, solange niemand hineinläuft
    expect(body[0]).toMatchObject({ id: 'lava:punkt:tag', x, y, z: w.cell(x, y).h + ON_STONE, foot: 0 });
    expect(body[0]!.parts).toBe(KEEPER_PARTS); // fein, mit offenen Augen; die Punkte leuchten weich (`halo`)
    expect(KEEPER_PARTS).toHaveLength(PUNKT_FINE.length); // als Hüter am Bett größer (#125 Aufgabe 5)
    expect(PUNKT_FINE.some((p) => p[9]?.halo)).toBe(true);
    const [dx, dy] = DIRS[body[0]!.dir];
    expect(Math.sign(s.player.x - x) === dx || Math.sign(s.player.y - y) === dy).toBe(true); // schaut zur Figur
    expect(view.bodies?.(s, w, AT).some((b) => b.id === 'lava:punkt:tag')).toBe(true);
    // er ist kein Wesen: Er folgt nie und führt nie (Entscheidung 2)
    expect(s.animals.some((a) => a.id === PUNKT)).toBe(false);
  });

  it('auf dunklem Basalt gut zu sehen (#125, seit #137 Grau statt Schokobraun): heller Bauch in Creme seitlich unter dem Körper, Kinnfleck, Punkte leuchten', () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => {
      const [lo, hi] = [lum(a), lum(b)].sort((p, q) => p - q) as [number, number];
      return (hi + 0.05) / (lo + 0.05);
    };
    for (const belly of [BELLY, PUENKTCHEN_COLORS.belly[0]])
      for (const ground of [BASALT.top, BASALT.side]) expect(contrast(belly, ground), belly).toBeGreaterThanOrEqual(4);
    // der Bauch ragt seitlich unter dem Körper hervor (sonst sähe man ihn nur von unten), vorn ein Kinnfleck
    for (const parts of [PUNKT_MODEL, puenktchenParts(5)]) {
      const color = (p: Part) => p[6];
      const bellies = parts.filter((p) => color(p) === BELLY || color(p) === PUENKTCHEN_COLORS.belly[0]);
      const body = parts.reduce((a, p) => (p[3] * p[4] > a[3] * a[4] && color(p) !== color(bellies[0]!) ? p : a));
      expect(bellies.some((p) => p[4] > body[4])).toBe(true);
      expect(bellies.length).toBeGreaterThanOrEqual(2);
    }
    expect(PUNKT_FINE.some((p) => p[9]?.halo)).toBe(true); // die Punkte leuchten weich
    expect(puenktchenParts(5).some((p) => p[9]?.halo)).toBe(true);
  });

  it('vor dem Öffnen und im Schlaf nicht (dann liegt er zur guten Nacht eingerollt dort)', () => {
    const w = lavaWorld(1);
    expect(dayBodies(awake(w, {}), w, AT)).toEqual([]);
    expect(dayBodies(awake(w, { lava: { punkt: { stage: 'bereit' } } }), w, AT)).toEqual([]);
    expect(dayBodies({ ...awake(w), sleeping: true }, w, AT)).toEqual([]);
  });

  it('Hineinlaufen: Er antwortet freundlich mit seinen fünf Tönen, die Punkte leuchten nacheinander auf; die Figur bleibt stehen', () => {
    const w = lavaWorld(1);
    const [x, y] = yardOf(w.homes.lava.bed).warm;
    const from = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => standHeight(w, OPEN, x - dx, y - dy) !== null,
    )!;
    const [dir, [dx, dy]] = from;
    let s: State = { ...awake(w), player: { x: x - dx, y: y - dy, dir } };
    s = { ...s, tick: s.tick + 1000 }; // nach jeder früheren Antwort
    const r = run(s, w, [{ type: 'move', dir }]);
    expect(r.events).toContainEqual({ type: 'punkt', x, y });
    expect([r.s.player.x, r.s.player.y]).toEqual([x - dx, y - dy]);
    expect(greetedAt(r.s.tick)).toBeDefined();
    // gleich noch einmal: Die Antwort läuft noch, es bleibt still
    const again = run(r.s, w, [{ type: 'move', dir }]);
    expect(again.events.some((e) => e.type === 'punkt')).toBe(false);
    // die Punkte leuchten nacheinander auf, dann glimmen sie wieder nur weich
    const lit = (t: number, reduced = false) =>
      dayBodies({ ...r.s, tick: r.s.tick + t }, w, { ...AT, reduced }).length - 1;
    expect(lit(0)).toBe(1);
    expect(lit(KOMM_TICKS * 2)).toBe(3);
    expect(lit(KOMM_TICKS * 4)).toBe(5);
    expect(lit(KOMM_FOR)).toBe(0);
    expect(lit(0, true)).toBe(5); // reduzierte Bewegung: alle zugleich
    // nach der Antwort antwortet er wieder
    const later = run({ ...r.s, tick: r.s.tick + KOMM_FOR }, w, [{ type: 'move', dir }]);
    expect(later.events.filter((e) => e.type === 'punkt')).toHaveLength(1);
    // seine fünf Töne aufwärts (C–D–E–G–A) nach dem „tschipp“, leise
    const score = view.score?.({ type: 'punkt', x, y }) ?? [];
    expect(score.slice(-5).map((t) => t[0])).toEqual([523.25, 587.33, 659.25, 783.99, 880]);
    for (const t of score) expect(t[3]).toBeLessThanOrEqual(0.05);
  });

  it('vor dem Öffnen antwortet der Stein nicht (dort sitzt noch niemand)', () => {
    const w = lavaWorld(1);
    const [x, y] = yardOf(w.homes.lava.bed).warm;
    const c = w.cell(x, y);
    const events: unknown[] = [];
    const s = { ...awake(w, {}), tick: 5000 };
    const move = { here: c, walks: false, cell: (a: number, b: number) => w.cell(a, b) };
    expect(pack.rules!.bump(s, c, x, y, { push: (e) => events.push(e) }, move)).toBe(false);
    expect(events).toEqual([]);
  });
});

describe('Begegnungen führen zum Tier, wo es gerade ist (Abnahme, Punkt 3)', () => {
  /** Ein begehbares, freies Feld der Lava-Welt, `far` Felder (Schachbrett) vom Feld `p` entfernt */
  function away(w: World, s: State, p: Point, far: number): Point {
    for (let r = far; r < far + 6; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const q: Point = [p[0] + dx, p[1] + dy];
          const c = w.cell(...q);
          if (w.realm(...q) !== 'lava' || c.region !== 'lava' || c.garden || c.deco) continue;
          if (standHeight(w, s.openGates, ...q) === null) continue;
          if (s.animals.some((a) => a.x === q[0] && a.y === q[1])) continue;
          return q;
        }
    throw new Error('kein Feld');
  }

  it.each(LAND_IDS)('%s: lief das Tier 9 Felder fort, lockt die Begegnung dort, wo es jetzt ist', (species) => {
    const w = lavaWorld(1);
    const s = awake(w, {});
    const sight = MEET_SIGHTS.find((x) => x.id === meetId(species))!;
    const first = s.animals.find((a) => a.id === animalId('lava', species))!;
    const to = away(w, s, first.spawn, 9);
    [first.x, first.y] = to;
    const cells = sight.cells(w, s).map((p) => p.join(','));
    expect(cells).toContain(to.join(','));
    expect(cells).not.toContain(first.spawn.join(',')); // nicht mehr der leere Tagesplatz
    // jedes Tier der Art, das frei umherläuft, zählt; das Hinführen nimmt das nächste zur Figur
    const all = s.animals.filter((a) => a.id.startsWith(`lava:${species}`) && a.mode === 'wander');
    expect(cells.sort()).toEqual(all.map((a) => `${a.x},${a.y}`).sort());
    const near: State = { ...s, player: { x: to[0] + 1, y: to[1], dir: 'w' } };
    const goal = goalsOf(near, w, sightsOf([LAVA_PACK])).find((g) => g.sight.id === sight.id);
    expect(goal?.at).toEqual(to);
    // wer folgt oder zu Hause ist, lockt nicht
    first.mode = 'follow';
    expect(sight.cells(w, s).map((p) => p.join(','))).not.toContain(to.join(','));
  });

  it('läuft das Tier weiter, während Glitzi (oder der Funkelfreund) führt, bleibt der Freund und führt dorthin', () => {
    const w = lavaWorld(1);
    const base = awake(w, {});
    const id = meetId('glutraupe');
    const tier = base.animals.find((a) => a.id === animalId('lava', 'glutraupe'))!;
    const others = base.animals.filter((a) => !a.id.startsWith('lava:glutraupe'));
    const s: State = {
      ...base,
      animals: [...others, tier], // von den Glutraupen nur das erste: das einzige Ziel
      tick: 1000,
      wokeAt: 0,
      found: ['klangstein'], // die Klangsteine sind gehört: nur die Begegnung lockt
      player: { x: tier.x + 8, y: tier.y, dir: 'w' },
    };
    const only = sightsOf([{ sights: MEET_SIGHTS.filter((x) => x.id === id) }]); // nur die Begegnung der Glutraupe
    expect(quiet(s)).toBe(false);
    const goal = goalsOf(s, w, only)[0]!;
    expect(goal.sight.id).toBe(id);
    const at: Point = [tier.x, tier.y];
    const lure: Lure = {
      day: s.day,
      tries: {},
      callAt: s.tick,
      restUntil: 0,
      goal: { id, at },
      friend: { id, at, x: s.player.x - 3, y: s.player.y, best: 8, stalled: 0, from: `${s.player.x},${s.player.y}` },
    };
    s.lure = lure;
    const to = away(w, s, at, 3);
    [tier.x, tier.y] = to;
    const events: SightEvent[] = [];
    sightStep(s, w, 'tick', events, only);
    expect(events.filter((e) => e.what === 'leave')).toEqual([]);
    expect(s.lure?.friend?.at).toEqual(to);
    expect(s.lure?.goal?.at).toEqual(to);
    // das Tier läuft weiter fort, schneller, als das Kind folgt: Der Fortschritt zählt je neuem Feld, kein Fehlversuch
    for (let n = 1; n <= GIVE_UP * 2; n++) {
      s.tick++;
      if (n % 10 === 0 && w.realm(tier.x - 1, tier.y) === 'lava') tier.x--;
      if (n % 20 === 0) s.player = { ...s.player, x: s.player.x - 1 };
      sightStep(s, w, 'tick', events, only);
      expect(s.lure?.friend?.id).toBe(id);
    }
    expect(s.lure?.tries[id] ?? 0).toBe(0);
    expect(events.filter((e) => e.what === 'leave')).toEqual([]);
  });

  it('mehrere Arten zugleich ungetroffen, die Tiere laufen umher: Der Freund bleibt bei seiner Art, solange das Kind folgt', () => {
    for (const seed of [1, 2]) {
      const w = lavaWorld(seed);
      // nur die Begegnungen locken: Die übrigen Sehenswürdigkeiten gelten als gefunden (seit Aufgabe 15 liegt der
      // Zahlenpfad gleich neben dem Bett und käme sonst zwischen die Arten)
      const others = sightsOf([LAVA_PACK])
        .map((x) => x.id)
        // die Begegnungen samt dem Glutseepferdchen in der Pfütze; den Lavawal trifft man nur vom Topfboot aus (Einsteigen
        // braucht einen frischen Druck), seine Begegnung zählt hier wie die Halte als gefunden
        .filter((id) => ![...MEET_SIGHTS, ...SWIM_SIGHTS].some((m) => m.id === id));
      let s: State = { ...awake(w), found: ['klangstein', ...others], wokeAt: -CALM };
      expect(LAVA_IDS.every((sp) => !s.met.some((m) => m.startsWith(`lava:${sp}`)))).toBe(true);
      /** Nächster Schritt der Figur zum Tier auf `to`: kürzester Weg bis daneben, dann hinein (wie ein Kind, das folgt) */
      const toward = (to: Point): Dir | undefined => {
        const { x: px, y: py } = s.player;
        const dirTo = (nx: number, ny: number) =>
          (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
            ([, [dx, dy]]) => dx === nx - px && dy === ny - py,
          )?.[0];
        const beside = (x: number, y: number) => Math.abs(x - to[0]) + Math.abs(y - to[1]) === 1;
        if (beside(px, py)) return dirTo(...to);
        const prev = new Map<string, string>([[`${px},${py}`, '']]);
        const queue: Point[] = [[px, py]];
        for (let i = 0; i < queue.length && i < 4000; i++) {
          const [x, y] = queue[i]!;
          if (beside(x, y)) {
            let k = `${x},${y}`;
            while (prev.get(k) !== `${px},${py}`) k = prev.get(k)!;
            return dirTo(...(k.split(',').map(Number) as [number, number]));
          }
          for (const [dx, dy] of Object.values(DIRS)) {
            const [nx, ny] = [x + dx, y + dy];
            if (prev.has(`${nx},${ny}`) || !canStep(w, s.openGates, x, y, nx, ny)) continue;
            if (s.animals.some((a) => a.x === nx && a.y === ny && !a.aloft)) continue;
            prev.set(`${nx},${ny}`, `${x},${y}`);
            queue.push([nx, ny]);
          }
        }
        return undefined;
      };
      const sights = sightsOf([LAVA_PACK]);
      const guided = new Set<string>();
      // fort darf der Freund nur, wenn das Kind das Tier getroffen hat (dann ist die Begegnung erledigt)
      const met = (id: string) => s.found.includes(id) || !!sights.find((x) => x.id === id)?.done?.(s);
      let led: string | undefined;
      let switched = 0;
      const leaves: GameEvent[] = [];
      for (let n = 0; n < 1500; n++) {
        const f = s.lure?.friend;
        const cmds: Cmd[] = [TICK];
        if (f && n % 3 === 0) {
          const dir = toward(f.at);
          if (dir) cmds.push({ type: 'move', dir });
        }
        const r = run(s, w, cmds);
        s = { ...r.s, late: false };
        leaves.push(...r.events.filter((e) => e.type === 'sight' && e.what === 'leave' && !met(e.id)));
        const now = s.lure?.friend?.id;
        if (led && now && now !== led && !met(led)) switched++;
        if (now) guided.add(now);
        led = now ?? (led && met(led) ? undefined : led);
      }
      expect(leaves).toEqual([]);
      expect(switched).toBe(0);
      // geführt und getroffen: mehrere Arten nacheinander
      expect([...guided].filter((id) => id.startsWith('lava:') && met(id)).length).toBeGreaterThan(1);
    }
  });
});

describe('Entwickler-Schalter `&salamander=1`: kein führender Pinguin (Abnahme, Punkt 4)', () => {
  it('der Pinguin wohnt auf der Schneewiese; nichts hält das Hinführen auf (Glitzi führt in der Lava-Welt)', () => {
    const w = lavaWorld(1);
    const empty = { met: [], garden: [], openGates: [], portals: [], position: [0, 0] as [number, number] };
    const given = { ...empty, day: 1, heard: [], found: [], razed: [], packs: {} };
    const p = devProgress(['lava', 'eis', 'hoehle', 'wolken', 'fahrt'], '?entwickler=lava&salamander=1', given);
    const s0 = { ...initialState(w, { ...p, openGates: [...p.openGates, 'lava'] }), sleeping: false, wokeAt: -1000 };
    const { s } = run(s0, w, [TICK, TICK], [EIS_PACK, LAVA_PACK]);
    expect(s.animals.find((a) => a.id === 'eis:pinguin')?.mode).toBe('home');
    expect(leader(s)).toBeFalsy();
    expect(quiet(s)).toBe(false);
    // im Spiel stand er vorher an der Mündung der Eis-Welt in `lead` (`behind` in worlds/eis/mitwachsen-ritual.ts): Wer
    // zu Hause wohnt, geht dort nie hin (`guide` lässt ihn)
  });
});

describe('Kleine Farbpunkte (Abnahme, Punkt 5)', () => {
  it('3D: warme Luft in der Lava-Welt, Himmel und Nebel ohne Blau und ohne Rosa', () => {
    expect(LAVA_AIR.realm).toBe('lava');
    for (const c of [LAVA_AIR.sky, LAVA_AIR.mist]) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
      expect(r >= g && g >= b, c).toBe(true); // warm: Rot ≥ Grün ≥ Blau, also Bernstein und Creme, nie Rosa
      expect(hue(c)).toBeGreaterThan(25);
      expect(hue(c)).toBeLessThan(60);
    }
  });

  it('3D: im offenen Lavator sind die Fugen des Wegs matt (begehbar glüht nie offen); beim Erkalten glimmen sie', () => {
    expect(flow(1).sink).toBe(1);
    const open = [...voxels({ open: 1, outline: false, lit: 0, cam: [0, 1] }).voxels()];
    const floor = open.filter((v) => Math.abs(v.i) < 18 && v.j === 0 && v.k > -22 && v.k < 3);
    expect(floor.some((v) => v.c === FUGE_DIM)).toBe(true);
    expect(floor.filter((v) => v.c === FUGE_DIM).every((v) => v.part === 'solid')).toBe(true);
    expect(floor.some((v) => v.c === FUGE)).toBe(false);
    const cooling = [...voxels({ open: 0.5, outline: false, lit: 0, cam: [0, 1] }).voxels()];
    expect(cooling.some((v) => v.c === FUGE && v.part === 'bright')).toBe(true);
  });

  it('2D: Türme und Bogen des Lavators in Bernstein, kein Rost-Rot', () => {
    const { side, top } = THEME_COLORS.lava;
    for (const c of [side, top]) {
      expect(hue(c), c).toBeGreaterThan(25);
      expect(hue(c), c).toBeLessThan(50);
    }
  });
});

describe('Postkarte am Lavator in 2D (Abnahme, Punkt 6)', () => {
  it('wie an jedem Tor: nach einer Sekunde auf der Torplatte, nur nicht bei Toren im Norden (dort sieht man die Front)', () => {
    const fx = { id: 'lava' as const, since: 0, on: true };
    for (const out of [
      [1, 0],
      [-1, 0],
      [0, 1],
    ] as Point[])
      expect(postcard(fx, 1000, new Map([['lava', { out }]]))).toBe('lava');
    expect(postcard(fx, 999, new Map([['lava', { out: [1, 0] as Point }]]))).toBeNull();
    expect(postcard(fx, 5000, new Map([['lava', { out: [0, -1] as Point }]]))).toBeNull(); // im Norden: wie jedes Tor
  });
});
