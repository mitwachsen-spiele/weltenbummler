// Wetter und Licht der Lava-Welt (#96, Aufgabe 9, Plan docs/games/lavawelt.md): Reihe `lava` mit Sonne und Dampfzeit,
// nie Regen; Geysirsteine, Glutbäume und Blubberschlamm stehen im Grundriss und in der Welt (fest, erreichbar, nie im
// Zuhause oder im Ring des Stapftopfs); der ruhige Takt von Geysiren, Dampfringen und Blasen; Glutbäume gehen am Abend
// nacheinander zum Bett hin an; die Lava kühlt zur Bettzeit und nachts ab wie eine Herdplatte (2D-Farben und 3D-Haken);
// Körper je Bild in der Dampfzeit, am Abend und in der Nacht, ohne Teilchen bei reduzierter Bewegung; Töne leise und nur
// nah; kein Rot. Nur mit dem Schalter (`tryLive('lava')`); ohne ihn bleibt die Welt des Kindes (mitwachsen-lava-live.test.ts).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { REGIONS } from '../../../../data/games/mitwachsen';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { LAVA, LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { initialState, type State } from '../../mitwachsen-state';
import { RULE_TICK_MS } from '../../mitwachsen-turn-pace';
import { BLOCK, FADE, kindOf, sheltering, weatherLook } from '../../mitwachsen-weather';
import type { World } from '../../mitwachsen-world';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { GameEvent } from '../../mitwachsen-state';
import type { PackEvent } from '../../mitwachsen-pack-types';
import { EIS_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lanePath, lavaPlan } from './mitwachsen-lava';
import { GLUT_DAY, GLUT_NIGHT, ringColors } from '../../mitwachsen-glut-block';
import {
  BUBBLES,
  BUMP_DELAY,
  GEYSER_SIGHT,
  POP,
  SWELL,
  bubbleStage,
  bumpPuff,
  coolOf,
  fieldsOf,
  geyserBump,
  geyserPuff,
  lakeBubbles,
  lavaField,
  ringAt,
  treesLit,
} from './mitwachsen-lava-wetter';
import {
  COOL_STEPS,
  CROWN_LIT,
  crownParts,
  MUD,
  arcParts,
  cloudParts,
  coolNow,
  coolStep,
  wetterBodies,
  wetterBoxes,
} from './mitwachsen-lava-wetter-look';
import { BERG_AT, CRATER, bergParts, facing, fallBand, glutPalette, ringParts } from './mitwachsen-lava-berg-look';
import { CROWN_TOP } from './mitwachsen-lava-feuer-look';
import { HEAR, SPOT, WetterSound, geyserScore, lag, voiced } from './mitwachsen-lava-wetter-ton';
import { anyContext } from '../../test-canvas';
import { moodLife, type SkyScene } from '../../mitwachsen-sky';
import { pack } from '.';
import { view } from './view-2d';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
const key = (x: number, y: number) => `${x},${y}`;
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };

/** Erster Abschnitt eines Tages mit Dampfzeit bzw. Sonne in der Lava-Welt (ab Abschnitt 1) */
const blockOf = (seed: number, want: 'steam' | 'sun', day = 0) => {
  let b = 1;
  while (kindOf(seed, day, b, 'lava') !== want) b++;
  return b;
};

/** Ein Zustand mit der Figur am Bett der Lava-Welt, `into` Takte in den Tag hinein */
function atBed(w: World, into: number, extra: Partial<State> = {}): State {
  const s = initialState(w);
  const [x, y] = w.homes.lava.bed;
  return {
    ...s,
    sleeping: false,
    player: { ...s.player, x: x + 1, y },
    tick: 10_000 + into,
    dayStart: 10_000,
    ...extra,
  };
}

/** Ist eine Farbe rot (viel Rot, wenig Grün)? Orange #ff7a1a ist es nicht, Rost #b8380a schon */
const reddish = (hex: string) => {
  const [r, g] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16)];
  return r > 150 && g < 0.45 * r;
};
const colorsOf = (parts: readonly Part[]) => parts.flatMap((p) => [p[6], p[7] ?? p[6]]);

describe('Wetter der Lava-Welt (Reihe `lava`)', () => {
  it('nur Sonne und Dampfzeit, jeder Tag beginnt mit Sonne, etwa ein Viertel Dampfzeit, nie Regen', () => {
    const kinds = new Map<string, number>();
    for (let seed = 1; seed <= 30; seed++)
      for (let day = 0; day < 4; day++) {
        expect(kindOf(seed, day, 0, 'lava')).toBe('sun');
        for (let b = 1; b <= 20; b++) {
          const k = kindOf(seed, day, b, 'lava');
          kinds.set(k, (kinds.get(k) ?? 0) + 1);
        }
      }
    expect([...kinds.keys()].sort()).toEqual(['steam', 'sun']);
    const share = kinds.get('steam')! / (30 * 4 * 20);
    expect(share).toBeGreaterThan(0.18);
    expect(share).toBeLessThan(0.32);
  });

  it('die Lichtung und die anderen Welten kennen keine Dampfzeit, ihre Reihen bleiben', () => {
    for (let seed = 1; seed <= 20; seed++)
      for (let b = 0; b < 30; b++)
        for (const realm of ['lichtung', 'eis', 'wolken', 'hoehle'] as const) {
          expect(kindOf(seed, 0, b, realm)).not.toBe('steam');
          expect(weatherLook(seed, 0, b * BLOCK + 100, realm).steam).toBeUndefined();
        }
  });

  it('Dampfzeit weich ein- und ausgeblendet, ohne Wolken über dem Himmel; die Tiere suchen keinen Schutz', () => {
    const seed = 3;
    const b = blockOf(seed, 'steam');
    const before = kindOf(seed, 0, b - 1, 'lava');
    const look = (t: number) => weatherLook(seed, 0, t, 'lava');
    expect(look(b * BLOCK + FADE).steam).toBe(1);
    expect(look(b * BLOCK + FADE).cloud).toBe(0);
    expect(look(b * BLOCK + FADE).rain).toBe(0);
    if (before === 'sun') expect(look(b * BLOCK + FADE / 2).steam).toBeCloseTo(0.5);
    for (let t = b * BLOCK; t < (b + 1) * BLOCK; t += 97) expect(sheltering(seed, 0, t, 'lava')).toBe(false);
    const sunny = blockOf(seed, 'sun');
    if (kindOf(seed, 0, sunny - 1, 'lava') === 'sun') expect(look(sunny * BLOCK + 10).steam).toBeUndefined();
  });

  it('die Nacht der Lava-Welt bleibt ein warmes Nachtlicht (`Region.night` 0,75)', () => {
    expect(REGIONS.find((r) => r.id === 'lava')!.night).toBe(0.75);
  });
});

describe('Geysirsteine, Glutbäume und Blubberschlamm im Grundriss', () => {
  const plan = lavaPlan();
  const at = (p: readonly [number, number]) => plan.get(key(...p))!;

  it('alle stehen, fest auf ebenem Boden, nie im Zuhause, im Ring samt Nachbarn oder auf dem Saum', () => {
    const things = [
      ...LAVA.geysers.map((p, i) => [p, 'geysir', i + 1] as const),
      ...LAVA.trees.map((p, i) => [p, 'glutbaum', i] as const),
      [LAVA.nest, 'glutbaum', LAVA.trees.length] as const, // der große Glutbaum auf dem Terrassenberg (Aufgabe 3)
      [LAVA.mud, 'lavamud', 0] as const,
    ];
    for (const [p, deco, note] of things) {
      const c = at(p);
      expect({ deco: c.deco, note: c.note, kind: c.kind, keep: c.keep, lane: c.lane }).toEqual({
        deco,
        note,
        kind: 'floor',
        keep: undefined,
        lane: undefined,
      });
      expect(Math.hypot(p[0] - LAVA.bed[0], p[1] - LAVA.bed[1])).toBeGreaterThan(LAVA.home);
    }
  });

  it('die Geysire liegen im Dampftal, der Schlamm im Säulenfeld; die Glutbäume führen vom Glutsee zum Bett', () => {
    for (const p of LAVA.geysers) expect(at(p).zone).toBe('dampftal');
    expect(at(LAVA.mud).zone).toBe('saeulen');
    const far = LAVA.trees.map(([u, o]) => Math.hypot(u - LAVA.bed[0], o - LAVA.bed[1]));
    expect(far).toEqual([...far].sort((a, b) => b - a));
    // der erste steht nah am Ring des Stapftopfs um den See (Aufgabe 15: das Bett liegt seitdem gleich an der Mündung)
    const ring = lanePath();
    const [u0, o0] = LAVA.trees[0]!;
    expect(Math.min(...ring.map(([u, o]) => Math.hypot(u - u0, o - o0)))).toBeLessThan(4);
  });
});

describe('Wetter und Licht in der gebauten Welt', () => {
  it.each(SEEDS)('Seed %i: Dinge stehen an ihrem Platz, fest, und man kommt vom Bett aus an jedes heran', (seed) => {
    const w = lavaWorld(seed);
    const field = lavaField(w)!;
    expect(field(...LAVA.bed)).toEqual(w.homes.lava.bed);
    const reach = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(([x, y]) => key(x, y)));
    const spots: [Point, string][] = [
      ...fieldsOf(w, LAVA.geysers).map((p): [Point, string] => [p, 'geysir']),
      ...fieldsOf(w, LAVA.trees).map((p): [Point, string] => [p, 'glutbaum']),
      [field(...LAVA.nest), 'glutbaum'],
      [field(...LAVA.mud), 'lavamud'],
    ];
    for (const [[x, y], deco] of spots) {
      const c = w.cell(x, y);
      expect({ deco: c.deco, solid: c.solid, realm: w.realm(x, y) }).toEqual({ deco, solid: true, realm: 'lava' });
      const next = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => reach.has(key(x + dx!, y + dy!)));
      expect(next, `Seed ${seed}: ${deco} bei ${x},${y}`).toBe(true);
    }
    fieldsOf(w, LAVA.geysers).forEach((p, i) => expect(w.cell(...p).note).toBe(i + 1));
  });

  it.each(SEEDS)('Seed %i: Blasen atmen mitten im Glutsee, fern vom Saum, gut verteilt', (seed) => {
    const w = lavaWorld(seed);
    const list = lakeBubbles(w);
    expect(list).toHaveLength(BUBBLES);
    for (const [x, y] of list) {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) expect(w.cell(x + dx, y + dy).ground).toBe('lava');
    }
    list.forEach((p, i) =>
      list.slice(i + 1).forEach((q) => expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThanOrEqual(3)),
    );
  });

  it('ohne das Paket der Lava-Welt gibt es keine Felder, keine Körper und keine Töne', () => {
    const w = worldOf(1, [EIS_PACK]);
    expect(lavaField(w)).toBeUndefined();
    expect(fieldsOf(w, LAVA.geysers)).toEqual([]);
    expect(lakeBubbles(w)).toEqual([]);
    expect(wetterBodies(initialState(w), w, AT)).toEqual([]);
    expect(new WetterSound().take(w, initialState(w), 0, () => true)).toEqual([]);
  });
});

describe('Takt der Welt: Geysire, Kochtopfberg, Blasen', () => {
  it('die Geysire pusten nacheinander: eins, zwei, drei, dann Ruhe', () => {
    const starts = [0, 1, 2].map((k) => {
      for (let t = 0; t < T.geyser; t += 50) if (geyserPuff(k, t) !== null && geyserPuff(k, t - 50) === null) return t;
      return -1;
    });
    expect(starts).toEqual([0, T.step, 2 * T.step]);
    expect(geyserPuff(0, T.puff / 2)).toBeCloseTo(0.5);
    expect([0, 1, 2].every((k) => geyserPuff(k, 2 * T.step + T.puff + 100) === null)).toBe(true);
  });

  it('der Berg pustet am Tag alle 30 bis 40 s einen Ring, am Abend langsamer; ein Ring steigt 6 s', () => {
    const startsOf = (slow: number) => {
      const out: number[] = [];
      for (let t = 0; t < 1_200_000; t += 100)
        if (ringAt(t, slow) !== null && ringAt(t - 100, slow) === null) out.push(t);
      return out;
    };
    const gaps = (list: number[]) => list.slice(1).map((t, i) => t - list[i]!);
    const day = gaps(startsOf(1));
    expect(day.length).toBeGreaterThan(25);
    expect(Math.min(...day)).toBeGreaterThanOrEqual(T.ring[0] - T.ring[1]);
    expect(Math.max(...day)).toBeLessThanOrEqual(T.ring[0] + T.ring[1]);
    const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
    expect(mean(day)).toBeGreaterThan(28_000);
    expect(mean(day)).toBeLessThan(42_000);
    expect(mean(gaps(startsOf(T.evening)))).toBeGreaterThan(mean(day) * 1.3);
    const t0 = startsOf(1)[0]!;
    expect(ringAt(t0 + T.rise - 100)).not.toBeNull();
    expect(ringAt(t0 + T.rise + 100)).toBeNull();
  });

  it('eine Blase wächst in drei Stufen, platzt kurz und ruht, je Runde einmal', () => {
    const seen = new Map<number, number>();
    for (let t = 0; t < 8000; t += 50) {
      const { stage } = bubbleStage(t, 8000, 0);
      seen.set(stage, (seen.get(stage) ?? 0) + 1);
    }
    expect([...seen.keys()].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(seen.get(4)! * 50).toBe(POP);
    expect(bubbleStage(SWELL - 1, 8000, 0).stage).toBe(3);
    expect(bubbleStage(9000, 8000, 0).round).toBe(1);
  });

  it('Hineinlaufen in einen Geysirstein: Ereignis mit Ziffer, nach 1 s pustet er; anderes stößt wie immer an', () => {
    const w = lavaWorld(1);
    const [x, y] = fieldsOf(w, LAVA.geysers)[1]!;
    const s = atBed(w, 0, { tick: 500_000 }); // fern von den Takten der anderen Tests (der Stoß bleibt im Bild gemerkt)
    const events: GameEvent[] = [];
    expect(geyserBump(s, w.cell(x, y), x, y, events, { walks: false } as never)).toBe(true);
    expect(events).toEqual([{ type: 'geysir', x, y, n: 2, bumped: true }]);
    expect(bumpPuff(2, s.tick)).toBeNull();
    expect(bumpPuff(2, s.tick + BUMP_DELAY / 100 + 5)).not.toBeNull();
    expect(bumpPuff(2, s.tick + (BUMP_DELAY + T.puff) / 100 + 1)).toBeNull();
    expect(geyserBump(s, w.cell(...w.homes.lava.bed), ...w.homes.lava.bed, [], { walks: false } as never)).toBe(false);
    // das Paket reicht das Hineinlaufen an den Geysirstein weiter (neben Glutstein und Platten der Brücken)
    const viaPack: GameEvent[] = [];
    expect(pack.rules!.bump(s, w.cell(x, y), x, y, viaPack, { walks: false } as never)).toBe(true);
    expect(viaPack).toEqual([{ type: 'geysir', x, y, n: 2, bumped: true }]);
    expect(GEYSER_SIGHT.cells(w, s as never)).toEqual([fieldsOf(w, LAVA.geysers)[0]]);
    expect(GEYSER_SIGHT.call(w, [x, y])).toEqual({ type: 'geysir', x, y, n: 1 });
    expect(view.score?.({ type: 'geysir', x, y, n: 3 })).toEqual(geyserScore(3));
  });

  it('angestoßen: „fuuuh“ und Wolke beginnen zugleich, nach `BUMP_DELAY`; Glitzis Ruf klingt sofort', () => {
    const w = lavaWorld(1);
    const [x, y] = fieldsOf(w, LAVA.geysers)[0]!;
    const s = atBed(w, 0, { tick: 600_000 });
    const events: GameEvent[] = [];
    geyserBump(s, w.cell(x, y), x, y, events, { walks: false } as never);
    const tones = view.score!(events[0] as PackEvent)!;
    const start = Math.min(...tones.map((t) => t[5]));
    expect(start).toBe(BUMP_DELAY / 1000);
    // die Wolke erscheint am selben Takt, an dem der Ton beginnt, nicht früher
    const at = s.tick + (start * 1000) / RULE_TICK_MS;
    expect(bumpPuff(1, at - 1)).toBeNull();
    expect(bumpPuff(1, at)).toBe(0);
    const call = view.score!(GEYSER_SIGHT.call(w, [x, y]) as PackEvent)!;
    expect(Math.min(...call.map((t) => t[5]))).toBe(0);
  });
});

describe('Licht: Bernsteinabend, Glutbäume, Herdplatte', () => {
  it('die Lava kühlt erst ab der Bettzeit ab, ganz in der Nacht; der Rand bleibt Rot, nie Schwarz', () => {
    expect(coolOf(0, 0)).toBe(0);
    expect(coolOf(0.6, 0)).toBe(0);
    expect(coolOf(0.8, 0)).toBeCloseTo(0.5);
    expect(coolOf(1, 0)).toBe(1);
    expect(coolOf(0, 0.75)).toBe(1);
    expect(coolNow({ evening: 0.8 })).toBeCloseTo(0.5);
    expect(glutPalette(0)).toEqual(C.glut);
    expect(glutPalette(1)).toEqual(C.cool);
    for (let k = 0; k <= 1; k += 0.125)
      for (const c of Object.values(glutPalette(k))) {
        expect(parseInt(c.slice(1, 3), 16)).toBeGreaterThan(190); // Glut, nie Schwarz
        expect(parseInt(c.slice(3, 5), 16)).toBeGreaterThanOrEqual(parseInt(c.slice(5, 7), 16)); // warm, nie Rosa
      }
    for (const k of [0, 1]) expect(reddish(glutPalette(k).orange)).toBe(true); // Feuer (#137): der äußere Ring ist Rot
  });

  it('2D: die Block-Lava kühlt in der Lava-Welt mit Abend und Nacht ab (Haken `cool`), der Abend ist Bernstein', () => {
    expect(view.cool?.({ evening: 0, night: 0 })).toBe(0);
    expect(view.cool?.({ evening: 0.8, night: 0 })).toBeCloseTo(0.5);
    expect(view.cool?.({ evening: 0, night: 0.75 })).toBe(1);
    // die Lava zeichnet der Kern als Block (mitwachsen-glut-2d.ts): Das Paket legt auf Lava nichts
    expect(view.ground({ ground: 'lava', region: 'lava', h: 0 } as never, 3, 4, false, 0, 0)).toBeNull();
    // Lava-Dinge in den Farben der Ringe der Block-Lava: jede Lava sieht gleich aus (#125)
    expect(C.glut).toEqual({ orange: GLUT_DAY[0]!.base, yellow: GLUT_DAY[1]!.base, glint: GLUT_DAY[2]!.base });
    expect(C.cool).toEqual({ orange: GLUT_NIGHT[0]!.base, yellow: GLUT_NIGHT[1]!.base, glint: GLUT_NIGHT[2]!.base });
    expect(view.dusk).toEqual(C.amber);
  });

  it('3D: der Haken `cool` folgt Abend und Nacht', async () => {
    const v = await pack.view3d!();
    expect(v.cool?.({ evening: 0, night: 0 })).toBe(0);
    expect(v.cool?.({ evening: 0, night: 0.75 })).toBe(1);
    expect(v.decos.geysir).toBeDefined();
    expect(v.decos.glutbaum).toBeDefined();
    expect(v.decos.lavamud).toBeDefined();
  });

  it('Glutbäume: am Tag aus, am Abend einer nach dem anderen, bei reduzierter Bewegung gleich alle', () => {
    expect(treesLit(false, 0, false)).toBe(0);
    expect(treesLit(true, 1000, false)).toBe(1);
    expect(treesLit(true, 1000 + T.tree, false)).toBe(2);
    expect(treesLit(true, 1000 + 20 * T.tree, false)).toBe(LAVA.trees.length);
    expect(treesLit(false, 50_000, false)).toBe(0);
    expect(treesLit(true, 60_000, true)).toBe(LAVA.trees.length);
    treesLit(false, 0, false);
  });
});

describe('Körper je Bild', () => {
  const w = () => lavaWorld(1);
  const keys = (s: State, at: Partial<RideAt> = {}) => wetterBodies(s, w(), { ...AT, ...at }).map((b) => b.key);

  it('Dampfzeit: Geysire pusten nacheinander große weiße Wolken, darüber der kleine Regenbogen', () => {
    const b = blockOf(1, 'steam');
    const s = atBed(w(), b * BLOCK + FADE + 10);
    const at0 = keys(s, { now: 100 });
    expect(at0.filter((k) => k.startsWith('lava:dampf:'))).toHaveLength(1);
    expect(at0).toContain(`lava:bogen:${RAINBOW_SOFT.length}`);
    const at2 = keys(s, { now: 2 * T.step + 100 });
    expect(at2.filter((k) => k.startsWith('lava:dampf:')).length).toBeGreaterThanOrEqual(2);
    const bow = wetterBodies(s, w(), { ...AT, now: 100 }).find((x) => x.id === 'lava:bogen')!;
    expect([bow.x, bow.y]).toEqual(fieldsOf(w(), LAVA.geysers)[1]);
    for (const k of [1, 2, 3, 4])
      expect(colorsOf(cloudParts(k)).every((c) => c === C.steam.white || c === C.steam.shade)).toBe(true);
  });

  it('Sonne: keine Geysirwolken, kein Regenbogen; der Berg steht immer da', () => {
    const b = blockOf(1, 'sun');
    const s = atBed(w(), b * BLOCK + FADE + 10);
    if (kindOf(1, 0, b - 1, 'lava') !== 'sun') return;
    const k = keys(s, { now: 100 });
    expect(k.some((x) => x.startsWith('lava:dampf') || x.startsWith('lava:bogen'))).toBe(false);
    expect(k).toContain('lava:berg:0');
  });

  it('der Berg pustet am Tag und am Abend (langsamer) einen weißen Ring, nachts keinen und schläft', () => {
    let t = 0;
    while (ringAt(t) === null) t += 100;
    const s = atBed(w(), 10);
    expect(keys(s, { now: t + 10 })).toContain('lava:ring:1');
    let e = 0;
    while (ringAt(e, T.evening) === null) e += 100;
    expect(keys(s, { now: e + 10, warm: true, evening: 0.4 })).toContain('lava:ring:1');
    const night = keys({ ...s, sleeping: true }, { now: t + 10, warm: true, lit: true, night: 0.75 });
    expect(night.some((k) => k.startsWith('lava:ring'))).toBe(false);
    expect(night).toContain(`lava:berg:${COOL_STEPS}`);
    for (const k of [1, 2, 3, 4]) expect(colorsOf(ringParts(k)).every((c) => c === C.steam.white)).toBe(true);
  });

  it('Herdplatte: Mulde und Lavafall kühlen wie See und Fluss (`coolOf`), ganz abgekühlt ohne helles Band', () => {
    const s = atBed(w(), 10);
    const crater = (b: RideBody) => b.parts.find((p) => p[2] === CRATER)!;
    for (const [evening, night] of [
      [0, 0],
      [0.7, 0],
      [0.8, 0],
      [0.9, 0],
      [1, 0],
      [0, 0.75],
    ] as const) {
      const bodies = wetterBodies(s, w(), { ...AT, now: 100, evening, night });
      const step = coolStep(coolOf(evening, night));
      const pal = glutPalette(coolOf(evening, night));
      const berg = bodies.find((b) => b.id === 'lava:berg')!;
      expect(berg.key).toBe(`lava:berg:${step}`);
      // Mulde und Fall in denselben Farben wie die Block-Lava am Boden (äußerer Ring, gleiche Stufe des Abkühlens)
      expect(crater(berg)[6]).toBe(pal.orange);
      expect(crater(berg)[6]).toBe(ringColors(0, 0, step).base);
      const stone = new Set<string>(Object.values(C.berg));
      const lava = berg.parts.filter((p) => !stone.has(p[6]));
      expect(lava.length).toBeGreaterThan(1); // Mulde, Lavafall und Rinnen
      // fein (Aufgabe 16, #137 Aufgabe 4): Mulde rund, Fall in drei Lagen, alles in den Farben der Lava bei dieser Stufe
      expect(new Set(colorsOf(lava))).toEqual(new Set([pal.orange, pal.yellow, pal.glint]));
      const fall = bodies.find((b) => b.id === 'lava:fall');
      if (step < COOL_STEPS) expect(colorsOf(fall!.parts)).toEqual([pal.glint, pal.glint, pal.yellow, pal.yellow]);
      else expect(fall).toBeUndefined();
    }
    expect(fallBand(0, 0)[0]![6]).toBe(C.glut.glint);
  });

  it('reduzierte Bewegung und „Kamera bewegen: aus“: keine Teilchen, stehende Wolken, Regenbogen ganz', () => {
    const b = blockOf(1, 'steam');
    const s = atBed(w(), b * BLOCK + FADE + 10);
    for (const still of [{ reduced: true }, { calm: true }]) {
      for (let now = 0; now < 60_000; now += 777) {
        const k = keys(s, { now, ...still });
        expect(
          k.some((x) => /^lava:(ring|fall|blase|rauch|bergfunke)/.test(x)),
          `${now}`,
        ).toBe(false);
        expect(k.filter((x) => x.startsWith('lava:dampf:'))).toEqual(['lava:dampf:3', 'lava:dampf:3', 'lava:dampf:3']);
        expect(k).toContain(`lava:bogen:${RAINBOW_SOFT.length}`);
      }
    }
  });

  it('am Abend leuchten die Kronen der Glutbäume nacheinander, mit Halo und Flammen, die sich langsam wiegen', () => {
    treesLit(false, 0, false);
    const s = atBed(w(), 10);
    const keys = (st: State, at: Partial<RideAt>) =>
      wetterBodies(st, w(), { ...AT, ...at }).map((b) => (b.key.startsWith('lava:krone:') ? 'lava:krone' : b.key));
    expect(keys(s, { now: 100 }).filter((k) => k === 'lava:krone')).toHaveLength(0);
    expect(keys(s, { now: 1000, warm: true }).filter((k) => k === 'lava:krone')).toHaveLength(1);
    expect(keys(s, { now: 1000 + 10 * T.tree, warm: true }).filter((k) => k === 'lava:krone')).toHaveLength(
      LAVA.trees.length + 1, // mit dem letzten geht der große Glutbaum auf dem Terrassenberg an
    );
    expect(
      keys(s, { now: 1000 + (LAVA.trees.length - 2) * T.tree, warm: true }).filter((k) => k === 'lava:krone'),
    ).toHaveLength(LAVA.trees.length - 1);
    const first = wetterBodies(s, w(), { ...AT, now: 1000 + 10 * T.tree, warm: true }).find(
      (b) => b.id === 'lava:krone:0',
    )!;
    expect([first.x, first.y]).toEqual(fieldsOf(w(), LAVA.trees)[0]);
    expect(CROWN_LIT.some((p) => p[9]?.halo)).toBe(true);
    // Feuer (#137 Aufgabe 3): über der Krone drei Flammen, unten Rot, die Spitze gelbweiß und leuchtend
    expect(first.parts).toEqual(crownParts(Number(first.key.split(':')[2])));
    const flames = first.parts.slice(CROWN_LIT.length);
    expect(flames.length).toBe(12);
    expect(flames.some((p) => p[6] === C.orte.flame.red)).toBe(true);
    expect(flames.filter((p) => p[9]?.halo).every((p) => p[6] === C.orte.flame.tip)).toBe(true);
    expect(Math.min(...flames.map((p) => p[2]))).toBeGreaterThanOrEqual(CROWN_TOP); // auf der Krone
    // langsam: eine Stufe des Wiegens hält `flacker` ms, bei ruhigem Bild steht sie
    const at = (now: number, reduced = false) =>
      wetterBodies(s, w(), { ...AT, now, reduced, warm: true }).find((b) => b.id === 'lava:krone:0')!.key;
    const seen = new Set<string>();
    let changes = 0;
    for (let t = 20_000; t < 30_000; t += 20) {
      if (seen.size && !seen.has(at(t))) changes++;
      seen.add(at(t));
    }
    expect(changes).toBeGreaterThan(0); // sie wiegt sich …
    expect(changes).toBeLessThanOrEqual(10_000 / T.flacker + 1); // … höchstens eine Stufe je `flacker` ms
    expect(T.flacker).toBeGreaterThanOrEqual(250);
    expect(new Set(Array.from({ length: 50 }, (_, i) => at(20_000 + i * 97, true))).size).toBe(1);
    // in der Krone am Tag kleine feste Flammen
    const boxes = wetterBoxes({ deco: 'glutbaum', h: 1 } as never, 0, 0)!;
    expect(boxes.some((b) => b[6] === C.orte.flame.red)).toBe(true);
    expect(boxes.every((b) => !b[9]?.halo)).toBe(true); // am Tag ohne Leuchten
    treesLit(false, 0, false);
  });

  it('außerhalb der Lava-Welt keine Körper', () => {
    const s = initialState(w());
    const [x, y] = w().homes.lichtung.bed;
    expect(wetterBodies({ ...s, player: { ...s.player, x, y } }, w(), AT)).toEqual([]);
  });

  it('der Berg steht auf seiner Insel und schaut zum Tor; Rot nur in der Glut, nie an Stein, Ringen, Dingen und Regenbogen', () => {
    const g = w().gates.get('lava')!;
    const body = wetterBodies(atBed(w(), 10), w(), AT).find((b) => b.id === 'lava:berg')!;
    expect([body.x, body.y]).toEqual(lavaField(w())!(...BERG_AT));
    expect(body.dir).toBe(facing(g.out));
    expect(facing([0, -1])).toBe('s');
    expect(facing([0, 1])).toBe('n');
    expect(facing([1, 0])).toBe('w');
    expect(facing([-1, 0])).toBe('e');
    const all = [
      ...bergParts(0),
      ...bergParts(COOL_STEPS),
      ...ringParts(1),
      ...ringParts(4),
      ...arcParts(6),
      ...CROWN_LIT,
    ];
    // Rot gibt es seit #137 Aufgabe 3 in der Lava-Welt, aber nur als Glut (Mulde, Lavafall und Rinnen) und in den
    // glühenden Rissen des Bergs (#137 Aufgabe 4); Dampf, Regenbogen und die leuchtende Krone nie
    const glut = new Set([
      ...Array.from({ length: COOL_STEPS + 1 }, (_, k) => Object.values(glutPalette(k / COOL_STEPS))).flat(),
      C.berg.crack,
    ]);
    for (const c of colorsOf(all)) if (reddish(c)) expect(glut.has(c), c).toBe(true);
    for (const c of colorsOf([...ringParts(1), ...ringParts(4), ...arcParts(6), ...CROWN_LIT]))
      expect(reddish(c), c).toBe(false);
    // Rot an den Dingen nur im Feuer: die Flammen der Glutbäume (#137 Aufgabe 3)
    const fire = new Set<string>(Object.values(C.orte.flame));
    for (const deco of ['geysir', 'glutbaum', 'lavamud'] as const)
      for (const box of wetterBoxes({ deco, h: 1, note: 2 } as never, 0, 0)!)
        for (const c of [box[6], box[7] ?? box[6]]) if (reddish(c)) expect(fire.has(c), c).toBe(true);
  });
});

describe('Töne', () => {
  it('kein Takt (#122): Blasen, Schlamm und Geysire klingen von selbst nur jede zweite bis vierte Runde, Blasen und Schlamm versetzt', () => {
    const rounds = Array.from({ length: 300 }, (_, r) => r);
    for (const spot of [0, 1, 2, 3, SPOT.mud, SPOT.geysers]) {
      const on = rounds.filter((r) => voiced(r, spot));
      expect(on).toHaveLength(100); // je drei Runden eine
      const gaps = on.slice(1).map((r, i) => r - on[i]!);
      expect(new Set(gaps)).toEqual(new Set([2, 3, 4])); // nie zwei Runden hintereinander, verschiedene Abstände
      // derselbe Abstand nie zweimal hintereinander (kein Takt, auch nicht über drei Abstände)
      expect(gaps.filter((g, i) => i > 0 && g === gaps[i - 1])).toEqual([]);
      for (const r of rounds) expect(lag(r, spot)).toBeLessThan(0.4);
    }
    // der Schlamm in zehn Minuten am Säulenfeld: viel seltener als je Runde (2,6 s), nie im gleichen Abstand
    const w = lavaWorld(1);
    const mud = fieldsOf(w, MUD)[0]!;
    const s = atBed(w, 10);
    const at = { ...s, player: { ...s.player, x: mud[0], y: mud[1] } };
    const sound = new WetterSound();
    const times: number[] = [];
    for (let now = 0; now < 600_000; now += 50)
      for (const n of sound.take(w, at, now, () => true)) if (n[0] === 174.61) times.push(now / 1000 + n[5]);
    expect(times.length).toBeGreaterThan(30);
    expect(times.length).toBeLessThan((600_000 / T.mud) * 0.5);
    const gaps = times.slice(1).map((x, i) => +(x - times[i]!).toFixed(2));
    expect(new Set(gaps).size).toBeGreaterThan(gaps.length / 2);
  });

  it('in der Dampfzeit je Wolke einmal „fuuuh“, nur nah und an Erkundetem; leise, C, E, G', () => {
    const w = lavaWorld(1);
    const b = blockOf(1, 'steam');
    const [gx, gy] = fieldsOf(w, LAVA.geysers)[0]!;
    const s = atBed(w, b * BLOCK + FADE + 10);
    const near = { ...s, player: { ...s.player, x: gx + 2, y: gy } };
    const round = Array.from({ length: 30 }, (_, r) => r).find((r) => voiced(r, SPOT.geysers))!;
    const t = round * T.geyser + 10; // eine Runde, die von selbst klingt
    const sound = new WetterSound();
    expect(sound.take(w, near, t, () => true)).toEqual(expect.arrayContaining(geyserScore(1)));
    expect(sound.take(w, near, t + 10, () => true).some((n) => n[0] === geyserScore(1)[0]![0])).toBe(false);
    const fresh = new WetterSound();
    expect(fresh.take(w, near, t, () => false).some((n) => n[0] === geyserScore(1)[0]![0])).toBe(false);
    const far = { ...s, player: { ...s.player, x: gx + HEAR.geyser + 3, y: gy } };
    expect(new WetterSound().take(w, far, t, () => true).some((n) => n[0] === geyserScore(1)[0]![0])).toBe(false);
    expect(geyserScore(1)[0]![0]).toBeCloseTo(261.63);
    expect(geyserScore(3)[0]![0]).toBeCloseTo(392);
    for (const n of [1, 2, 3]) for (const t of geyserScore(n)) expect(t[3]).toBeLessThanOrEqual(0.03);
  });

  it('reduzierte Bewegung und „Kamera bewegen: aus“: kein „blobb“, kein Schlamm, kein „fuuuh“ im Takt; angestoßen klingt', () => {
    const w = lavaWorld(1);
    const b = blockOf(1, 'steam');
    const s = atBed(w, b * BLOCK + FADE + 10);
    const spots: Point[] = [fieldsOf(w, LAVA.geysers)[0]!, ...lakeBubbles(w), ...fieldsOf(w, MUD)];
    /** alles, was an diesen Stellen in 30 s klingt */
    const heard = (still: boolean) => {
      const sound = new WetterSound();
      const out = [];
      for (const [x, y] of spots)
        for (let now = 0; now < 30_000; now += 50)
          out.push(...sound.take(w, { ...s, player: { ...s.player, x, y } }, now, () => true, still));
      return out;
    };
    expect(heard(false).length).toBeGreaterThan(0); // Geysir, Blasen und Schlamm klingen sonst
    expect(heard(true)).toEqual([]);
    expect(view.ambient?.(w, s, 10, () => true, true)).toEqual([]);
    const [x, y] = fieldsOf(w, LAVA.geysers)[0]!;
    expect(view.score?.({ type: 'geysir', x, y, n: 1, bumped: true })).toEqual(geyserScore(1, BUMP_DELAY / 1000));
  });
});

describe('Himmel der Richtung Lava', () => {
  /** Farben, mit denen das Leben in der Luft Richtung Lava malt */
  const paints = () => {
    const fills: string[] = [];
    const ctx = anyContext((what) => {
      if (what === 'fillRect') fills.push(ctx.fillStyle as string);
    });
    const sc = {
      width: 800,
      height: 600,
      zoom: 1,
      now: 12_345,
      cam: { x: 0, y: 0 },
      reduced: false,
      mood: { id: 'lava', strength: 1 },
      wind: 0,
      weather: weatherLook(1, 0, 0),
      aurora: 0,
      explored: () => true,
    } as unknown as SkyScene;
    moodLife(ctx, sc);
    return fills;
  };

  it('weiße Dampfwölkchen statt oranger Pünktchen (bis Aufgabe 12 sah das Kind ohne Schalter die Pünktchen)', () => {
    const steam = paints();
    expect(steam.length).toBeGreaterThan(0);
    expect(steam.every((c) => c.startsWith('rgba(255,255,255,'))).toBe(true);
  });
});
