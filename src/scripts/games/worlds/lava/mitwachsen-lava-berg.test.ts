// Der filigrane Kochtopfberg (#137 Aufgabe 4, Spieltest des Vaters am 06.12.2026: „der berg in der mitte darf
// filigraner sein - wie die bäume oder so“): ein feines Modell aus runden Stufen statt eines Blockhaufens, auf demselben
// Platz (Insel im Glutsee) mit demselben Fuß; Kraterrand, Lavarinnen, Flamme und Rauch; ruhig bei reduzierter Bewegung
// und im Schlaf; durchscheinend nur, wenn er im Bild vor der Figur steht. Spec: docs/specs/mitwachsen.md („Kochtopfberg“)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import { LAVA, LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { initialState, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { EIS_PACK, LAVA_PACK, reachable, worldOf } from '../../test-worlds';
import { lavaField } from './mitwachsen-lava-wetter';
import {
  BERG_AT,
  CRATER,
  RAUCH,
  RIM,
  TIERS,
  bergFlame,
  bergParts,
  bergSheer,
  glutPalette,
  rauchAt,
  rauchParts,
} from './mitwachsen-lava-berg-look';
import { COOL_STEPS } from '../../mitwachsen-glut-block';
import { CRUST } from '../../mitwachsen-ground-2d';
import { wetterBodies } from './mitwachsen-lava-wetter-look';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const w = (seed = 1) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
function atBed(world: World, extra: Partial<State> = {}): State {
  const s = initialState(world);
  const [x, y] = world.homes.lava.bed;
  return { ...s, sleeping: false, player: { ...s.player, x: x + 1, y }, tick: 10_010, dayStart: 10_000, ...extra };
}
const bodies = (s: State, at: Partial<RideAt> = {}) =>
  wetterBodies(s, w(), { ...AT, ...at }).filter((b) => /^lava:(berg|rauch|fall|ring)/.test(b.id));
const STONE = new Set<string>(Object.values(C.berg));
const stoneOf = (parts: readonly Part[]) => parts.filter((p) => STONE.has(p[6]) && p[6] !== C.berg.crack);
/** Rauminhalt, in dem sich zwei Quader überschneiden */
const overlap = (a: Part, b: Part) => {
  const span = (p: Part, i: 0 | 1 | 2) => [p[i], p[i] + p[(i + 3) as 3 | 4 | 5]] as const;
  return ([0, 1, 2] as const).reduce<number>((v, i) => {
    const [a0, a1] = span(a, i);
    const [b0, b1] = span(b, i);
    return v * Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  }, 1);
};

describe('Modell', () => {
  it('ein schlanker Kegel aus sieben runden Stufen: jede schmaler als die darunter, oben ein Drittel des Fußes', () => {
    expect(TIERS).toHaveLength(7);
    TIERS.forEach(([r, z0, z1], i) => {
      expect(z1).toBeGreaterThan(z0);
      const below = TIERS[i - 1];
      if (below) {
        expect(r).toBeLessThan(below[0]);
        expect(z0).toBe(below[2]); // ohne Lücke
      }
    });
    expect(TIERS[0][1]).toBe(0);
    expect(TIERS[6][2]).toBe(CRATER);
    expect(TIERS[6][0] / TIERS[0][0]).toBeLessThanOrEqual(1 / 3);
  });

  it('derselbe Fuß: die unterste Stufe deckt die Insel und bleibt vor dem Ufer; nichts Steinernes ragt darüber hinaus', () => {
    const shore = LAVA.lake.island + 0.4;
    expect(TIERS[0][0]).toBeGreaterThanOrEqual(LAVA.lake.island);
    expect(TIERS[0][0]).toBeLessThanOrEqual(shore);
    for (const p of stoneOf(bergParts(0)))
      for (const [x, y] of [
        [p[0], p[1]],
        [p[0] + p[3], p[1]],
        [p[0], p[1] + p[4]],
        [p[0] + p[3], p[1] + p[4]],
      ] as const)
        expect(Math.hypot(x, y), JSON.stringify(p)).toBeLessThanOrEqual(TIERS[0][0] * 1.13);
  });

  it('fein wie die Bäume: Stufen in Tönen von dunkel unten bis hell oben, Stein mit Feinheit, Teile stecken nicht ineinander', () => {
    const parts = bergParts(0);
    const stone = stoneOf(parts);
    expect(stone.length).toBeGreaterThanOrEqual(7 * 5 + RIM);
    for (const p of stone) expect(p[9], JSON.stringify(p)).toBeDefined();
    const sideAt = (z: number) => stone.find((p) => p[2] === z)![6];
    const lum = (hex: string) =>
      parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    expect(lum(sideAt(TIERS[6][1]))).toBeGreaterThan(lum(sideAt(TIERS[0][1])));
    // Quader der Stufen und des Rands stoßen aneinander (2D malt nacheinander, Durchdringendes malte es falsch)
    stone.forEach((a, i) =>
      stone.slice(i + 1).forEach((b) => expect(overlap(a, b), JSON.stringify([a, b])).toBeLessThan(1e-9)),
    );
  });

  it('der Stein hebt sich von der Kruste ab (WCAG-Kontrast ≥ 1,6 : 1 wie der Boden), sonst läge er in 3D von vorn als dunkler Klotz da', () => {
    const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const luminance = (hex: string) =>
      [1, 3, 5]
        .map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const contrast = (a: string, b: string) => {
      const [lo, hi] = [luminance(a), luminance(b)].sort((p, q) => p - q) as [number, number];
      return (hi + 0.05) / (lo + 0.05);
    };
    const b = C.berg;
    const stone = [b.under, b.side, b.main, b.light, b.top, b.rim, b.rimTop];
    // gemessen: der dunkelste Ton `under` 1,81 : 1 gegen die Krustenoberseite, 1,63 : 1 gegen ihre Seite
    for (const tone of stone)
      for (const crust of [CRUST.top, CRUST.side])
        expect(contrast(tone, crust), `${tone} ${crust}`).toBeGreaterThanOrEqual(1.6);
  });

  it('Krater mit Rand: acht helle Steine im Kreis, Lücken vorn, hinten, links und rechts, wo die Rinnen über den Rand laufen; das Herz leuchtet', () => {
    const parts = bergParts(0);
    const rim = parts.filter((p) => p[6] === C.berg.rim);
    expect(rim).toHaveLength(RIM);
    for (const p of rim) {
      expect(p[2] + p[5]).toBeGreaterThan(CRATER);
      const [cx, cy] = [p[0] + p[3] / 2, p[1] + p[4] / 2];
      expect(Math.min(Math.abs(cx), Math.abs(cy))).toBeGreaterThan(0.2); // nie auf einer Achse
    }
    const heart = parts.filter((p) => p[9]?.halo);
    expect(heart.map((p) => p[6])).toEqual([C.glut.glint]);
    expect(heart[0]![2]).toBeGreaterThan(CRATER);
  });

  it('Lavarinnen auf allen vier Seiten vom Krater bis zum Fuß, vorn der große Lavafall bis in den See; in den Farben der Glut', () => {
    for (const step of [0, COOL_STEPS]) {
      const g = glutPalette(step / COOL_STEPS);
      const lava = bergParts(step).filter((p) => !STONE.has(p[6]));
      for (const p of lava) expect([g.orange, g.yellow, g.glint]).toContain(p[6]);
      const front = lava.filter((p) => p[0] > TIERS[0][0] - 0.1 && p[2] === 0);
      expect(front.length).toBeGreaterThan(0);
      expect(lava.some((p) => p[2] < 0)).toBe(true); // fällt eine Stufe tief in den See
      const back = lava.filter((p) => p[0] < -TIERS[0][0]);
      const right = lava.filter((p) => p[1] >= TIERS[0][0] - 0.02);
      const left = lava.filter((p) => p[1] < -TIERS[0][0]);
      for (const side of [back, right, left]) {
        expect(side.length).toBeGreaterThan(0);
        expect(Math.min(...side.map((p) => p[2]))).toBe(0);
      }
      // oben beginnen sie am Krater
      for (const sel of [
        (p: Part) => p[0] < 0 && Math.abs(p[1]) < 0.2,
        (p: Part) => p[1] > 0 && Math.abs(p[0]) < 0.2,
        (p: Part) => p[1] < 0 && Math.abs(p[0]) < 0.2,
      ])
        expect(Math.max(...lava.filter(sel).map((p) => p[2] + p[5]))).toBeGreaterThanOrEqual(CRATER);
    }
  });

  it('die Risse glühen rot nur an den unteren Stufen, schmal', () => {
    const cracks = bergParts(0).filter((p) => p[6] === C.berg.crack);
    expect(cracks.length).toBeGreaterThanOrEqual(6);
    for (const p of cracks) {
      expect(p[2]).toBeLessThan(TIERS[4][1]);
      expect(Math.min(p[3], p[4])).toBeLessThanOrEqual(0.06);
    }
  });
});

describe('Flamme und Rauch', () => {
  it('die Flamme brennt im Krater, wiegt sich langsam am Tag, groß; in der Glut-Nacht und im Schlaf klein und still', () => {
    const s = atBed(w());
    const flame = (st: State, at: Partial<RideAt>) => bodies(st, at).find((b) => b.id === 'lava:bergfeuer');
    const day = new Set<string>();
    for (let now = 0; now < 3000; now += 160) {
      const b = flame(s, { now })!;
      expect(b.z).toBe(w().cell(b.x, b.y).h + CRATER + 0.06);
      expect(b.landmark).toBe(true);
      day.add(b.key);
    }
    expect([...day].every((k) => k.startsWith('lava:bergfeuer:true:'))).toBe(true);
    expect(day.size).toBe(3); // drei Stufen des Wiegens, nie mehr
    const night = flame({ ...s, sleeping: true }, { now: 1234, night: 0.75, warm: true })!;
    expect(night.key).toBe('lava:bergfeuer:false:1');
    expect(night.parts).toBe(bergFlame(false, 1));
    // wach in der Glut-Nacht (die Lava ganz abgekühlt): klein; am Abend, solange die Lava noch glüht: groß
    const cooled = flame(s, { now: 1234, night: 1 })!;
    expect(cooled.key.startsWith('lava:bergfeuer:false:'), cooled.key).toBe(true);
    const evening = flame(s, { now: 1234, evening: 0.5 })!;
    expect(evening.key.startsWith('lava:bergfeuer:true:'), evening.key).toBe(true);
    const top = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));
    expect(top(bergFlame(true, 1))).toBeGreaterThan(top(bergFlame(false, 1)));
    for (const still of [{ reduced: true }, { calm: true }])
      for (let now = 0; now < 5000; now += 333) expect(flame(s, { now, ...still })!.key).toBe('lava:bergfeuer:true:1');
  });

  it('drei Rauchwölkchen steigen nacheinander, wachsen und treiben zur Seite; nie im Takt', () => {
    const s = atBed(w());
    let seen = 0;
    const counts = new Set<number>();
    for (let now = 0; now < 60_000; now += 250) {
      const smoke = bodies(s, { now }).filter((b) => b.id.startsWith('lava:rauch:'));
      counts.add(smoke.length);
      seen += smoke.length;
      for (const b of smoke) {
        expect(b.aloft).toBe(true);
        expect(b.z).toBeGreaterThan(w().cell(...lavaField(w())!(...BERG_AT)).h + CRATER);
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(Math.max(...counts)).toBeLessThanOrEqual(RAUCH);
    // jedes Wölkchen steigt und wächst
    for (let i = 0; i < RAUCH; i++) {
      let t = 0;
      while (rauchAt(i, t) === null || rauchAt(i, t)! > 0.05) t += 50;
      expect(rauchAt(i, t + 3000)!).toBeGreaterThan(rauchAt(i, t)!);
    }
    const size = (s: number) => Math.max(...rauchParts(s).map((p) => p[3]));
    expect(size(4)).toBeGreaterThan(size(1));
    for (const p of rauchParts(4)) expect([C.berg.smoke, C.berg.smokeTop]).toContain(p[6]);
    // die Runden beginnen nicht im festen Abstand
    const starts: number[] = [];
    for (let t = 0; t < 20 * T.rauch[0] && starts.length < 12; t += 20)
      if (rauchAt(0, t) !== null && rauchAt(0, t - 20) === null) starts.push(t);
    const gaps = new Set(starts.slice(1).map((t, k) => t - starts[k]!));
    expect(gaps.size).toBeGreaterThan(2);
  });

  it('kein Rauch und keine Funken bei reduzierter Bewegung, ruhiger Kamera und im Schlaf', () => {
    const s = atBed(w());
    for (const [st, at] of [
      [s, { reduced: true }],
      [s, { calm: true }],
      [
        { ...s, sleeping: true },
        { night: 0.75, warm: true },
      ],
    ] as const)
      for (let now = 0; now < 30_000; now += 500)
        expect(wetterBodies(st, w(), { ...AT, ...at, now }).some((b) => /^lava:(rauch|bergfunke)/.test(b.id))).toBe(
          false,
        );
  });
});

describe('Durchscheinend', () => {
  it('nur wenn der Berg im Bild vor der Figur steht: sie ist hinter ihm, nah und quer nicht weiter als sein Fuß', () => {
    expect(bergSheer(10, 5, 10, 12)).toBe(true);
    expect(bergSheer(14, 0, 10, 12)).toBe(true);
    expect(bergSheer(10, -3, 10, 12)).toBe(false); // zu weit
    expect(bergSheer(16, 6, 10, 12)).toBe(false); // daneben
    expect(bergSheer(10, 14, 10, 12)).toBe(false); // davor
    expect(bergSheer(10, 12, 10, 12)).toBe(false);
  });

  it('in der Welt: vom Steg vor dem Bett aus (hinter dem Berg) durchscheinend, vom anderen Ufer aus fest', () => {
    const world = w();
    const [x, y] = lavaField(world)!(...BERG_AT);
    const at = (px: number, py: number) =>
      bodies(atBed(world, { player: { ...initialState(world).player, x: px, y: py } })).find(
        (b) => b.id === 'lava:berg',
      )!;
    const g = world.gates.get('lava')!;
    // „hinter“ heißt im Bild oben: kleinere Reihe
    expect(at(x, y - 8).sheer).toBe(true);
    expect(at(x, y + 9).sheer).toBeUndefined();
    expect(at(x - 10, y).sheer).toBeUndefined();
    expect(g).toBeDefined();
  });

  it('ein Kind kommt nie an den Berg heran: jedes Feld unter seinem Fuß ist Lava oder fest', () => {
    for (const seed of [1, 2, 3]) {
      const world = w(seed);
      const [x, y] = lavaField(world)!(...BERG_AT);
      const reach = new Set(reachable(world, [], world.homes.lava.wake[0]!).map(([a, b]) => `${a},${b}`));
      const r = Math.ceil(TIERS[0][0]);
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++)
          if (Math.hypot(dx, dy) <= TIERS[0][0]) expect(reach.has(`${x + dx},${y + dy}`)).toBe(false);
    }
  });
});

describe('Körper', () => {
  it('Berg, Flamme und Rauch stehen an derselben Stelle wie vorher (`BERG_AT`, auf der Insel), auch über dem Nebel', () => {
    const world = w();
    const [x, y] = lavaField(world)!(...BERG_AT);
    const all: RideBody[] = bodies(atBed(world), { now: 2000 });
    const berg = all.find((b) => b.id === 'lava:berg')!;
    expect([berg.x, berg.y, berg.z]).toEqual([x, y, world.cell(x, y).h]);
    for (const b of all) expect(b.landmark).toBe(true);
  });
});
