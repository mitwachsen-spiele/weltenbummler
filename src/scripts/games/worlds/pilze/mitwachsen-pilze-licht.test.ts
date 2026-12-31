// Tag, Abend und Nacht im Pilzwald (#298 PZ12, Plan docs/games/pilzwelt.md): die Wetterreihe `pilze` im Kern (Sonne und
// sanfter Nieselregen, jeder Tag mit Sonne, weich, nie Gewitter), der Unterstand (die Tiere der Wiese unter den
// Schirmpilz, die frei umherlaufenden unter die großen Hüte; im Herbstregen des Walds sucht weiter niemand Schutz), das
// Bild in 2D und 3D (Dunst und Tau am Morgen, Tau nach dem Regen, Tropfen nie unter einem Hut, Glimmen am Abend einer
// nach dem anderen vom Weltenpilz aus, Leuchten in der Nacht blau und lila, Sporen nur nachts und höchstens 30; bei
// reduzierter Bewegung keine Tropfen und Sporen, das Leuchten bleibt), die Hütchen mit tief geklapptem Hut, alles stumm,
// kein Gold, kein Rot. Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich (`tryLive('pilze')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { REGIONS, SPECIES } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { HUETCHEN_TIEF, PILZE_FINE_MODELS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze-models';
import type { Part } from '../../../../lib/games/front';
import { HALO_MAX } from '../../../../lib/games/shade';
import { ridesByRow, wideRow } from '../../mitwachsen-crowns';
import { COVER_REACH, coverSpots, shelterPlaces } from '../../mitwachsen-meadow';
import { cellsOf } from '../../mitwachsen-sight';
import { addModels } from '../../mitwachsen-packs';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { curledOf } from '../../mitwachsen-roost';
import { initialState, step, type State } from '../../mitwachsen-state';
import { BLOCK, FADE, kindOf, sheltering } from '../../mitwachsen-weather';
import type { World } from '../../mitwachsen-world';
import { contrast } from '../../test-contrast';
import { PILZE_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { GLANZ, LICHT, LEUCHT, dry, glimm, huete, pilzSky, topOf, twinkle, type Hut } from './mitwachsen-pilze-licht';
import { FLECK, GLOW_HALOS, KERN, fleckenOf, lichtBodies } from './mitwachsen-pilze-licht-look';
import { schirmBoxes } from './mitwachsen-pilze-home-look';
import { hutBoxes, riesenAnchors, riesenWide } from './mitwachsen-pilze-riesen-look';
import { weltenpilzOf } from './mitwachsen-weltenpilz';
import { weltenpilzBoxes } from './mitwachsen-weltenpilz-look';
import { pack } from '.';

beforeAll(() => {
  tryLive('pilze');
  addModels(pack.models, pack.roosts, {}, pack.outlines, pack.curls); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('pilze', false));

const SEEDS = seedsFor(seedRange(1, 12), [1, 2, 309]);
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const AT: RideAt = { now: 50_000, frac: 1, reduced: false, lit: false };
const L = PILZE_COLORS.licht;
const colorsOf = (parts: readonly Part[]) => parts.flatMap((p) => [p[6], p[7] ?? p[6]]);
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/** Kühl oder weiß: Blau mindestens so stark wie Grün (kein Gold, kein Gelb, kein Rot) */
const cool = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return b >= g && b >= r - 40;
};
const byKind = (bodies: readonly RideBody[], kind: string) => bodies.filter((b) => b.id.startsWith(`pilze:${kind}:`));

/** Erster Abschnitt (ab 1) eines Tages mit diesem Wetter im Pilzwald */
const blockOf = (seed: number, want: 'sun' | 'drizzle', day = 0, from = 1) => {
  let b = from;
  while (kindOf(seed, day, b, 'pilze') !== want) b++;
  return b;
};
/** Erster sonniger Abschnitt nach einem sonnigen (kein Tau vom Regen, kein Morgen) */
const plainSun = (seed: number) => {
  let b = 2;
  while (kindOf(seed, 0, b, 'pilze') !== 'sun' || kindOf(seed, 0, b - 1, 'pilze') !== 'sun') b++;
  return b;
};

/** Wach im Pilzwald, `into` Takte in den Tag hinein, die Figur auf `p` (sonst zwei Felder vor dem Pilzbett) */
function at(w: World, into: number, p?: readonly [number, number], extra: Partial<State> = {}): State {
  const s = initialState(w);
  const [x, y] = p ?? [w.homes.pilze.bed[0], w.homes.pilze.bed[1] + 2];
  return { ...s, sleeping: false, player: { ...s.player, x, y }, tick: 10_000 + into, dayStart: 10_000, ...extra };
}
/**
 * Oberseite des gezeichneten Huts `h` unter dem Punkt (x, y) der Körper (Mitte des Körpers bei x + 0,5): aus den Quadern,
 * die ihn zeichnen, unabhängig vom Licht gerechnet; null neben dem Hut
 */
function hatTop(w: World, h: Hut, x: number, y: number): number | null {
  const [px, py] = [x + 0.5, y + 0.5];
  if (h.id === 'schirm') {
    const stem = w.homes.pilze.shelterStem;
    return topOf(schirmBoxes(w, w.cell(...stem), ...stem), px, py);
  }
  if (h.id === 'weltenpilz') {
    const [fx, fy] = [Math.floor(px), Math.floor(py)];
    return w.cell(fx, fy).deco === 'weltenpilz' ? topOf(weltenpilzBoxes(w, w.cell(fx, fy), fx, fy), px, py) : null;
  }
  const [ax, ay] = h.id.slice('riese:'.length).split(',').map(Number) as [number, number];
  return topOf(hutBoxes(w.cell(ax, ay), ax, ay), px, py);
}
/** Das Feld im Pilzwald mit den meisten Riesenpilzen im Umkreis 8 (mitten im Wald, wie `dicht-echt` beim Messen) */
function densest(w: World): [number, number] {
  const stems = riesenAnchors(w);
  const [bx, by] = w.homes.pilze.bed;
  let best: [number, number, number] = [bx, by + 2, 0];
  for (let y = by - 60; y <= by + 60; y++)
    for (let x = bx - 60; x <= bx + 60; x++) {
      if (w.realm(x, y) !== 'pilze' || w.cell(x, y).solid) continue;
      const n = stems.filter(([sx, sy]) => Math.hypot(sx - x, sy - y) <= 8).length;
      if (n > best[2]) best = [x, y, n];
    }
  return [best[0], best[1]];
}
const halosOf = (bodies: readonly RideBody[]) => bodies.flatMap((b) => b.parts).filter((p) => p[9]?.halo).length;

/** Mitten in einem Hut: die Figur neben dem Riesenpilz, der dem Weltenpilz am nächsten steht */
function nearHat(w: World): [number, number] {
  const mid = weltenpilzOf(w)!.mid;
  const [x, y] = [...riesenAnchors(w)].sort(
    (a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]),
  )[0]!;
  return [x, y + 2];
}

describe('Wetterreihe des Pilzwalds (Kern)', () => {
  it('nur Sonne und sanfter Nieselregen, jeder Tag beginnt mit Sonne, etwa 75 / 25 %', () => {
    const count = { sun: 0, drizzle: 0 } as Record<string, number>;
    for (let seed = 1; seed <= 30; seed++)
      for (let day = 0; day < 4; day++) {
        expect(kindOf(seed, day, 0, 'pilze')).toBe('sun');
        for (let b = 0; b < 20; b++) {
          const k = kindOf(seed, day, b, 'pilze');
          expect(['sun', 'drizzle']).toContain(k);
          count[k] = (count[k] ?? 0) + 1;
        }
      }
    expect(count.sun! / 2400).toBeGreaterThan(0.65);
    expect(count.drizzle! / 2400).toBeGreaterThan(0.18);
  });

  it('bei Nieselregen suchen die Tiere im Pilzwald Schutz, im Herbstregen des Walds weiter nicht', () => {
    const b = blockOf(1, 'drizzle');
    expect(sheltering(1, 0, b * BLOCK + 10, 'pilze')).toBe(true);
    expect(sheltering(1, 0, plainSun(1) * BLOCK + 10, 'pilze')).toBe(false);
    for (let k = 1; k < 40; k++)
      if (kindOf(1, 0, k, 'wald') === 'drizzle') expect(sheltering(1, 0, k * BLOCK + 10, 'wald')).toBe(false);
  });
});

describe('Unterstand bei Nieselregen', () => {
  it('die frei umherlaufenden Tiere gehen unter die großen Hüte, jedes an ein eigenes Feld, nie weit', () => {
    for (const seed of SEEDS) {
      const w = pilzWorld(seed);
      const spots = coverSpots(w, 'pilze');
      expect(spots.length).toBeGreaterThan(50);
      for (const [x, y] of spots) expect(w.cell(x, y).solid).toBe(false);
      const animals = initialState(w).animals.filter((a) => a.realm === 'pilze' && a.mode === 'wander');
      expect(animals.length).toBeGreaterThan(20);
      const places = shelterPlaces(w, animals, (realm) => realm === 'pilze');
      const taken = [...places.values()].map(([x, y]) => `${x},${y}`);
      expect(new Set(taken).size).toBe(taken.length);
      expect(places.size).toBeGreaterThan(animals.length / 3);
      for (const a of animals) {
        const p = places.get(a.id);
        if (p) expect(Math.abs(p[0] - a.x) + Math.abs(p[1] - a.y)).toBeLessThanOrEqual(COVER_REACH);
      }
      // keine Wolke über anderen Gegenden: dort keine Plätze unter Hüten
      expect(coverSpots(w, 'lichtung')).toEqual([]);
    }
  });

  it('im Spiel laufen sie bei Nieselregen hin und bleiben trocken stehen; ohne Regen laufen sie weiter umher', () => {
    const w = pilzWorld(1);
    const b = blockOf(1, 'drizzle');
    let s = at(w, b * BLOCK + FADE, undefined, { followers: [] });
    const wild = s.animals.filter((a) => a.realm === 'pilze' && a.mode === 'wander');
    const places = shelterPlaces(w, wild, () => true);
    for (let i = 0; i < 900; i++) s = step(s, w, { type: 'tick' }, undefined, undefined, [PILZE_PACK]).state;
    const there = [...places].filter(([id, [x, y]]) => {
      const a = s.animals.find((q) => q.id === id)!;
      return a.x === x && a.y === y;
    });
    expect(there.length).toBeGreaterThan(places.size * 0.7);
    for (const [id] of there) {
      const a = s.animals.find((q) => q.id === id)!;
      expect(dry(w, a.x, a.y)).toBe(true);
    }
  });

  it('die Tiere der Wiese gehen unter den Schirmpilz', () => {
    const w = pilzWorld(1);
    const home = initialState(w)
      .animals.filter((a) => a.realm === 'pilze')
      .slice(0, 4)
      .map((a) => ({ ...a, mode: 'home' as const }));
    const places = shelterPlaces(w, home, () => true);
    expect(places.size).toBe(4);
    for (const [x, y] of places.values()) expect(w.cell(x, y).roof).toBe(true);
  });
});

describe('Morgen: Dunst und Tau', () => {
  it('am Morgen lila Dunst und Tau auf den Hüten, mitten am Tag keiner, nach dem Nieselregen wieder Tau', () => {
    for (const seed of SEEDS) {
      const w = pilzWorld(seed);
      const morning = pilzSky(w, at(w, 200))!;
      expect(morning.dunst).toBeGreaterThan(0.9);
      expect(morning.tau).toBeGreaterThan(0.9);
      const noon = pilzSky(w, at(w, plainSun(seed) * BLOCK + 500))!;
      expect(noon.dunst).toBe(0);
      expect(noon.tau).toBe(0);
      const rain = blockOf(seed, 'drizzle');
      if (kindOf(seed, 0, rain + 1, 'pilze') === 'sun') {
        const after = pilzSky(w, at(w, (rain + 1) * BLOCK + FADE + 100))!;
        expect(after.tau).toBeGreaterThan(0.9);
        expect(after.dunst).toBe(0);
      }
      // abends und nachts weder Dunst noch Tau
      expect(pilzSky(w, at(w, 200), 0.6)!.tau).toBe(0);
      expect(pilzSky(w, at(w, 200), 0, 1)!.dunst).toBe(0);
      // außerhalb des Pilzwalds nichts
      expect(pilzSky(w, at(w, 200, [0, 0]))).toBeNull();
      expect(lichtBodies(at(w, 200, [0, 0]), w, AT)).toEqual([]);
    }
  });

  it('Tau glitzert als winzige weiße Punkte auf den Hüten, höchstens wie gemessen; Dunst flach und durchscheinend', () => {
    const w = pilzWorld(1);
    const s = at(w, 200, nearHat(w));
    const bodies = lichtBodies(s, w, AT);
    const tau = byKind(bodies, 'tau');
    expect(tau.length).toBeGreaterThan(4);
    expect(tau.length).toBeLessThanOrEqual(LICHT.glints);
    for (const b of tau)
      for (const p of b.parts) {
        expect(Math.max(p[3], p[4], p[5])).toBeLessThanOrEqual(0.08);
        expect(p[9]?.halo).toBeUndefined(); // so klein, dass er keinen Schein braucht (Review PZ12)
      }
    const dunst = byKind(bodies, 'dunst');
    expect(dunst.length).toBeGreaterThan(0);
    for (const b of dunst) {
      expect(b.sheer).toBe(true);
      for (const p of b.parts) expect(p[5]).toBeLessThan(0.02);
    }
    // bei reduzierter Bewegung liegt der Tau ruhig: in jedem Bild derselbe
    const still = (now: number) => byKind(lichtBodies(s, w, { ...AT, reduced: true, now }), 'tau');
    expect(still(1000).map((b) => b.parts)).toEqual(still(2300).map((b) => b.parts));
  });

  it('jeder Glanzpunkt liegt auf der Lage des Huts unter ihm, nicht in der Luft über einer tieferen (Review PZ12)', () => {
    for (const seed of SEEDS.slice(0, 6)) {
      const w = pilzWorld(seed);
      const hats = new Map(huete(w).map((h) => [h.id, h]));
      for (const p of [nearHat(w), densest(w), w.homes.pilze.bed]) {
        const tau = byKind(lichtBodies(at(w, 200, p), w, AT), 'tau');
        expect(tau.length).toBeGreaterThan(0);
        for (const b of tau) {
          const h = hats.get(b.id.split(':').slice(2, -1).join(':'))!;
          const top = hatTop(w, h, b.x, b.y);
          expect(top).not.toBeNull();
          expect(Math.abs(b.z - 0.02 - top!)).toBeLessThanOrEqual(0.05);
        }
      }
    }
  });

  it('der Tau blitzt ab und zu weich auf, mit langen, verschieden langen Pausen: kein fester Takt (Review PZ12)', () => {
    for (let n = 1; n < 400; n += 37) {
      const starts: number[] = [];
      let dark = 0;
      let prev = 0;
      const STEP = 20;
      for (let now = 0; now < 180_000; now += STEP) {
        const v = twinkle(n * 7919, now);
        if (v === 0) dark++;
        if (prev === 0 && v > 0) starts.push(now);
        // weich: von einem Bild zum nächsten nie ein Sprung
        expect(Math.abs(v - prev)).toBeLessThan(0.1);
        prev = v;
      }
      const gaps = starts.slice(1).map((t, i) => t - starts[i]!);
      expect(gaps.length).toBeGreaterThan(10);
      expect(new Set(gaps.map((g) => Math.round(g / 100))).size).toBeGreaterThan(gaps.length / 2); // kein Takt
      expect(Math.min(...gaps)).toBeGreaterThan(GLANZ.rise); // nie zwei Blitze auf einmal
      expect(dark / (180_000 / STEP)).toBeGreaterThan(0.5); // meist dunkel
    }
  });
});

describe('Nieselregen', () => {
  it('feine Tropfen um die Figur, nie unter einem großen Hut, keine bei reduzierter Bewegung oder in der Sonne', () => {
    for (const seed of SEEDS.slice(0, 6)) {
      const w = pilzWorld(seed);
      const s = at(w, blockOf(seed, 'drizzle') * BLOCK + FADE + 50, nearHat(w));
      let seen = 0;
      for (let now = 0; now < 8000; now += 137) {
        const drops = byKind(lichtBodies(s, w, { ...AT, now }), 'niesel');
        seen += drops.length;
        expect(drops.length).toBeLessThanOrEqual(LICHT.drops);
        for (const d of drops) {
          expect(dry(w, d.x, d.y)).toBe(false);
          expect(w.realm(d.x, d.y)).toBe('pilze');
          for (const c of colorsOf(d.parts)) expect(cool(c)).toBe(true);
        }
      }
      expect(seen).toBeGreaterThan(100);
      expect(byKind(lichtBodies(s, w, { ...AT, reduced: true }), 'niesel')).toEqual([]);
      expect(byKind(lichtBodies(s, w, { ...AT, calm: true }), 'niesel')).toEqual([]);
      const sun = at(w, plainSun(seed) * BLOCK + 500, nearHat(w));
      expect(byKind(lichtBodies(sun, w, AT), 'niesel')).toEqual([]);
    }
  });

  it('unter jedem Riesenpilz und unter dem Schirmpilz ist es trocken', () => {
    const w = pilzWorld(1);
    for (const [x, y] of riesenAnchors(w)) {
      expect(dry(w, x + 1, y)).toBe(true);
      expect(dry(w, x, y - 1)).toBe(true);
    }
    const { x0, y0 } = w.homes.pilze.shelter;
    expect(dry(w, x0, y0)).toBe(true);
  });
});

describe('Abend und Nacht: Glimmen und Leuchten', () => {
  it('Schirmpilz und Weltenpilz zuerst, dann die Riesenpilze vom Weltenpilz nach außen, alle bis zur „Ins Bett“-Zeit', () => {
    for (const seed of SEEDS) {
      const w = pilzWorld(seed);
      const hats = huete(w);
      const orte = hats.filter((h) => h.ort);
      expect(hats.length - orte.length).toBe(riesenAnchors(w).length + 2);
      expect(hats.filter((h) => h.on === 0).map((h) => h.id)).toEqual(['schirm', 'weltenpilz']);
      const mid = weltenpilzOf(w)!.mid;
      const riesen = hats.filter((h) => h.id.startsWith('riese'));
      const d = (h: (typeof riesen)[number]) => Math.hypot(h.x - mid[0], h.y - mid[1]);
      const near = [...riesen].sort((a, b) => d(a) - d(b));
      const half = Math.floor(near.length / 2);
      const avg = (l: typeof riesen) => l.reduce((a, h) => a + h.on, 0) / l.length;
      expect(avg(near.slice(0, half))).toBeLessThan(avg(near.slice(half))); // innen früher als außen
      for (const h of hats) {
        expect(glimm(h, 0, 0)).toBe(0); // am Tag nichts
        expect(glimm(h, LICHT.all, 0)).toBe(1); // zur „Ins Bett“-Zeit alle
        expect(glimm(h, 0, 1)).toBe(1); // nachts alle
      }
      // einer nach dem anderen: nie viele auf einmal (kein Takt)
      const ons = riesen.map((h) => h.on);
      expect(new Set(ons.map((o) => o.toFixed(3))).size).toBeGreaterThan(ons.length * 0.8);
      // blaue Hüte leuchten blau, alle anderen lila
      for (const h of hats) expect([LEUCHT.blau, LEUCHT.lila]).toContain(h.color);
      // die Orte, die antworten (PZ7): jeder Hüpfhut und jeder Glockenpilz glimmt gleich zu Beginn des Abends mit,
      // je mit einem kleinen Fleck, ohne Tau
      const hupf = cellsOf(w, 'pilze', 'pilze:huete', (c) => c.deco === 'huepfhut');
      const glocken = cellsOf(w, 'pilze', 'pilze:glocken', (c) => c.deco === 'glockenpilz');
      expect(hupf.length).toBeGreaterThan(0);
      expect(glocken.length).toBeGreaterThan(0);
      expect(orte.length).toBe(hupf.length + glocken.length);
      for (const h of orte) {
        expect(h.on).toBe(LICHT.first);
        expect(fleckenOf(h)).toEqual([[0, 0, h.ort]]);
        expect(h.ort!).toBeLessThan(FLECK);
      }
    }
  });

  it('am Tag kein Leuchten; am frühen Abend nur ein Teil, zur Bettzeit alle um die Figur; nachts alle, auch reduziert', () => {
    const w = pilzWorld(1);
    const s = at(w, 500, nearHat(w));
    const glow = (a: Partial<RideAt>) => byKind(lichtBodies(s, w, { ...AT, ...a }), 'glimm');
    expect(glow({})).toEqual([]);
    const early = glow({ evening: 0.2 }).length;
    const late = glow({ evening: LICHT.all }).length;
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(late);
    expect(glow({ night: 1 }).length).toBe(late);
    expect(glow({ night: 1, reduced: true }).length).toBe(late);
    for (const b of glow({ night: 1 })) {
      expect(b.fixed).toBe(true);
      for (const p of b.parts) {
        expect(Math.max(p[3], p[4], p[5])).toBeLessThanOrEqual(Math.min(FLECK, HALO_MAX));
        for (const c of colorsOf([p])) expect([LEUCHT.blau, LEUCHT.lila, L.kernBlau, L.kernLila]).toContain(c);
      }
      // mitten im Fleck ein heller Kern in seiner Farbe, kleiner als er (Review PZ14)
      const [spot, core] = b.parts;
      expect(core![6]).toBe(spot![6] === LEUCHT.blau ? L.kernBlau : L.kernLila);
      expect(core![3]).toBeCloseTo(spot![3] * KERN, 5);
    }
  });

  it('auf jedem Hut sticht der Fleck oder sein heller Kern ab, auch wo der Fleck allein es nicht tat (Review PZ14)', () => {
    const glow = { rot: LEUCHT.lila, blau: LEUCHT.blau, orange: LEUCHT.lila } as const;
    for (const k of ['rot', 'blau', 'orange'] as const) {
      const spot = glow[k];
      const core = spot === LEUCHT.blau ? L.kernBlau : L.kernLila;
      for (const top of [...PILZE_COLORS.hut[k].cap, PILZE_COLORS.hut[k].kuppe[1]])
        expect(Math.max(contrast(spot, top), contrast(core, top)), `${k} ${top}`).toBeGreaterThanOrEqual(1.6);
    }
    // vorher: Blau auf der blauen Kuppe und Lila auf der orangen fast gleich hell
    expect(contrast(LEUCHT.blau, PILZE_COLORS.hut.blau.kuppe[1])).toBeLessThan(1.2);
    expect(contrast(LEUCHT.lila, PILZE_COLORS.hut.orange.kuppe[1])).toBeLessThan(1.2);
  });

  it('2D: Leuchtflecken und Tau auf einem Riesenpilz kommen in der Reihe der Vorderkante seines Huts, nach dem Hut (Review PZ14)', () => {
    const w = pilzWorld(1);
    const p = densest(w);
    const stems = new Map(riesenAnchors(w).map(([x, y]) => [`riese:${x},${y}`, [x, y] as const]));
    const night = lichtBodies(at(w, 200, p), w, { ...AT, night: 1 });
    const morning = lichtBodies(at(w, 200, p), w, AT);
    const onHats = [...byKind(night, 'glimm'), ...byKind(morning, 'tau')];
    const bad: string[] = [];
    let later = 0;
    for (const b of onHats) {
      const id = b.id.split(':').slice(2, 4).join(':');
      const stem = stems.get(id);
      if (!stem) {
        if (b.row !== undefined) bad.push(`${b.id}: eigene Reihe ohne Riesenpilz`);
        continue;
      }
      const hat = wideRow(stem[1], riesenWide(w, ...stem)!);
      if (b.row !== hat) bad.push(`${b.id}: Reihe ${b.row}, Hut ${hat}`);
      if (hat > Math.ceil(b.y - 1e-6)) later++;
      // die Reihe gilt auch beim Zeichnen
      if (!ridesByRow([b], 999, []).rows.get(hat)?.includes(b)) bad.push(`${b.id}: nicht in Reihe ${hat}`);
    }
    expect(onHats.filter((b) => b.row !== undefined).length).toBeGreaterThan(20);
    expect(later).toBeGreaterThan(10); // vorher lagen sie in einer Reihe vor dem Hut, der sie zumalte
    expect(bad).toEqual([]);
  });

  it('jeder Leuchtfleck liegt ganz auf der Lage des Huts unter ihm, auf jedem Hut (Review PZ12)', () => {
    for (const seed of SEEDS) {
      const w = pilzWorld(seed);
      for (const h of huete(w).filter((x) => !x.ort))
        fleckenOf(h).forEach(([dx, dy, most], k) => {
          const r = (most / 2) * 0.98;
          const under = [
            [0, 0],
            [-r, -r],
            [r, -r],
            [-r, r],
            [r, r],
          ].map(([u, v]) => hatTop(w, h, h.x + dx + u!, h.y + dy + v!));
          expect(
            under.every((z) => z !== null),
            `${h.id}:${k}`,
          ).toBe(true);
          const zs = under as number[];
          expect(Math.max(...zs) - Math.min(...zs), `${h.id}:${k} über einer Stufe`).toBeLessThanOrEqual(0.05);
        });
    }
    // im Spiel: die Höhe jedes Flecks ist die des Huts unter ihm (± 0,05)
    for (const seed of SEEDS.slice(0, 6)) {
      const w = pilzWorld(seed);
      const hats = new Map(huete(w).map((h) => [h.id, h]));
      for (const p of [nearHat(w), densest(w), w.homes.pilze.bed]) {
        const glow = byKind(lichtBodies(at(w, 500, p), w, { ...AT, night: 1 }), 'glimm');
        expect(glow.length).toBeGreaterThan(0);
        for (const b of glow) {
          const h = hats.get(b.id.split(':').slice(2, -1).join(':'))!;
          const top = h.ort ? h.z : hatTop(w, h, b.x, b.y);
          expect(top, b.id).not.toBeNull();
          expect(Math.abs(b.z - 0.01 - top!), b.id).toBeLessThanOrEqual(0.05);
        }
      }
    }
  });

  it('Licht, Dunst, Tropfen und Sporen werfen keinen Schatten und keinen Fleck am Boden (Review PZ12)', () => {
    const w = pilzWorld(1);
    const all: RideBody[] = [];
    for (const into of [200, blockOf(1, 'drizzle') * BLOCK + FADE + 50])
      for (const a of [{}, { evening: 0.6 }, { night: 1 }])
        all.push(...lichtBodies(at(w, into, nearHat(w)), w, { ...AT, ...a }));
    const [bx, by] = w.homes.pilze.bed;
    all.push(...lichtBodies(at(w, 500, [bx, by], { sleeping: true }), w, { ...AT, night: 1 }));
    for (const kind of ['glimm', 'tau', 'dunst', 'niesel', 'spore'])
      expect(byKind(all, kind).length, kind).toBeGreaterThan(0);
    for (const b of all) {
      expect(b.shadowless, b.id).toBe(true);
      expect(b.foot, b.id).toBe(0);
    }
  });

  it('höchstens 48 Scheine aus allen Körpern des Pakets, mitten im Wald am Abend und nachts am Bett (Review PZ12)', () => {
    for (const seed of SEEDS.slice(0, 6)) {
      const w = pilzWorld(seed);
      const [bx, by] = w.homes.pilze.bed;
      const spots: [State, Partial<RideAt>][] = [
        [at(w, 15_000, densest(w)), { evening: LICHT.all, lit: true }],
        [at(w, 15_000, densest(w)), { night: 1, lit: true }],
        [at(w, 15_000, nearHat(w)), { night: 1, lit: true }],
        [at(w, 15_000, [bx, by], { sleeping: true }), { night: 1, lit: true }],
        [at(w, 200, densest(w)), {}],
      ];
      for (const [s, a] of spots)
        for (let now = 0; now < 30_000; now += 2_500) {
          const bodies = pack.view!.bodies!(s, w, { ...AT, ...a, now });
          expect(halosOf(bodies)).toBeLessThanOrEqual(48);
          expect(halosOf(byKind(bodies, 'glimm'))).toBeLessThanOrEqual(GLOW_HALOS);
        }
      // die Scheine gehören den nächsten Hüten: kein Fleck mit Schein steht weiter weg als einer ohne
      const s = at(w, 15_000, densest(w));
      const glow = byKind(lichtBodies(s, w, { ...AT, night: 1 }), 'glimm');
      const d = (b: RideBody) => Math.hypot(b.x - s.player.x, b.y - s.player.y);
      const lit = glow.filter((b) => b.parts.some((p) => p[9]?.halo));
      const dim = glow.filter((b) => !b.parts.some((p) => p[9]?.halo));
      expect(lit.length).toBeGreaterThan(0);
      if (dim.length) expect(Math.min(...dim.map(d))).toBeGreaterThan(Math.min(...lit.map(d)));
    }
  });

  it('am Pilzbett leuchtet nachts der Schirmpilz: nie dunkel um das Kind', () => {
    const w = pilzWorld(1);
    const [bx, by] = w.homes.pilze.bed;
    const s = at(w, 500, [bx, by], { sleeping: true });
    const glow = byKind(lichtBodies(s, w, { ...AT, night: 1 }), 'glimm');
    expect(glow.filter((b) => b.id.startsWith('pilze:glimm:schirm:')).length).toBe(5);
  });
});

describe('Sporen in der Nacht', () => {
  it('nur nachts, höchstens 30, winzig und blass; keine bei reduzierter Bewegung', () => {
    const w = pilzWorld(1);
    const [bx, by] = w.homes.pilze.bed;
    const s = at(w, 500, [bx, by], { sleeping: true });
    let most = 0;
    for (let now = 0; now < 20_000; now += 333) {
      const sp = byKind(lichtBodies(s, w, { ...AT, night: 1, now }), 'spore');
      most = Math.max(most, sp.length);
      expect(sp.length).toBeLessThanOrEqual(30);
      for (const b of sp)
        for (const p of b.parts) {
          expect(p[9]?.halo).toBeUndefined(); // ohne Schein: Sie wandern (Review PZ12)
          expect(Math.max(p[3], p[4], p[5])).toBeLessThanOrEqual(0.08);
          expect(cool(p[6])).toBe(true);
        }
    }
    expect(most).toBeGreaterThan(10);
    expect(byKind(lichtBodies(s, w, { ...AT, night: 1, reduced: true }), 'spore')).toEqual([]);
    expect(byKind(lichtBodies(s, w, { ...AT, night: 0, evening: 1 }), 'spore')).toEqual([]);
  });

  it('sie steigen langsam: in einer Sekunde kaum ein Zehntel Block', () => {
    const w = pilzWorld(1);
    const [bx, by] = w.homes.pilze.bed;
    const s = at(w, 500, [bx, by], { sleeping: true });
    const a = byKind(lichtBodies(s, w, { ...AT, night: 1, now: 30_000 }), 'spore');
    const b = byKind(lichtBodies(s, w, { ...AT, night: 1, now: 31_000 }), 'spore');
    for (const p of a) {
      const q = b.find((x) => x.id === p.id);
      if (q && Math.abs(q.y - p.y) < 1e-9) expect(Math.abs(q.z - p.z)).toBeLessThan(0.25);
    }
  });
});

describe('Hütchen am Abend', () => {
  it('legen sich am Abend zur Ruhe und klappen den Hut tief: Hut tiefer, keine Augen', () => {
    expect(SPECIES.huetchen.lies).toBe(true);
    expect(SPECIES.huetchen.curled).toBe(HUETCHEN_TIEF);
    const top = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));
    expect(top(HUETCHEN_TIEF)).toBeLessThan(top(PILZE_FINE_MODELS.huetchen));
    expect(HUETCHEN_TIEF.some((p) => p[8] === 'f')).toBe(false); // die Augen sind unter dem Hut
    expect(HUETCHEN_TIEF.length).toBeLessThan(PILZE_FINE_MODELS.huetchen.length);
    const w = pilzWorld(1);
    const a = { species: 'huetchen' as const, mode: 'wander', x: 5, y: 5 };
    const sc = { sleeping: false, player: { x: 0, y: 0 } };
    expect(curledOf(sc, w, a, 0.4)).toBe(HUETCHEN_TIEF);
    expect(curledOf(sc, w, a, 0)).toBeUndefined();
    expect(curledOf(sc, w, { ...a, mode: 'follow' }, 0.4)).toBeUndefined();
    // nur die Hütchen: keine andere Art des Pilzwalds legt sich hin
    const kinds = REGIONS.find((r) => r.id === 'pilze')!.animals.map((x) => x.species);
    expect(kinds.filter((k) => SPECIES[k].lies)).toEqual(['huetchen']);
  });
});

describe('Farben und Ton', () => {
  it('alles kühl oder weiß: kein Gold, kein Rot; nichts klingt', () => {
    const w = pilzWorld(1);
    const all: RideBody[] = [];
    for (const extra of [{ into: 200 }, { into: blockOf(1, 'drizzle') * BLOCK + 300 }])
      for (const a of [{}, { evening: 0.6 }, { night: 1 }])
        all.push(...lichtBodies(at(w, extra.into, nearHat(w)), w, { ...AT, ...a }));
    expect(all.length).toBeGreaterThan(20);
    for (const b of all) for (const c of colorsOf(b.parts)) expect(cool(c)).toBe(true);
    // das Wetter bringt keine Ereignisse und keine Töne mit: kein `score` für irgendetwas davon
    expect('ambient' in (pack.view ?? {})).toBe(false);
  });
});
