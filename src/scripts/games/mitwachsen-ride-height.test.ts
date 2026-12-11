// Kein Fahrzeug fährt unter der Oberfläche (#137 Aufgabe 1, Spieltest des Vaters am 06.12.2026: „die reise in dem Topf
// um den Berg scheint zu tief zu sein. das gefährt ist unter der lava und dann schaut nur der kopf heraus“): Für jedes
// Fahrzeug jeder Welt, an jedem Feld seiner Strecke, mit und ohne reduzierte Bewegung und zu jeder Zeit des Wiegens,
// liegt der Körper mit der Figur (`RideBody.seat`) auf dem, was darunter gezeichnet wird (`surfaceOf`: Lava und Wasser
// liegen im Bild auf ihrer eigenen Höhe, nicht auf der ihres Felds). Seine Unterkante liegt höchstens `DIP` unter der
// tiefsten Oberfläche der Felder, über denen er gerade ist (das Topfboot taucht ein wenig ein; zwischen zwei Feldern
// verschiedener Höhe, am Hang, zählt das tiefere), seine Oberkante mindestens `ABOVE` über der Oberfläche seines Felds.
// Was fliegt (Glutballon, Glitzi, Glitzerblase), schneidet dazu nie in eine Oberfläche unter sich: Seine Unterkante liegt
// nie unter der höchsten Oberfläche unter dem, was unten an ihm ist (`FLY`, Review zu #137 Aufgabe 1: Ein Mittel zweier
// Felder ließ den Korb mit der Hälfte durch die höhere Stufe fahren). Über einigen Seeds (`SAMPLE_SEEDS`; Strecken,
// Halte und Stufen hängen am Seed) und an mehreren Stellen zwischen zwei Takten (`GLIDES`, nach der glatten Uhr).
// Im Kern, weil ein Welt-Paket kein anderes importiert (world-packs-stay-apart). Seit #147 Aufgabe 6 auch die
// Eichelgondel der Wald-Welt (hinter `WALD_LIVE`: ihre Welten baut der Test mit dem Schalter, die anderen ohne)
import { describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import type { GateId } from '../../data/games/mitwachsen';
import type { RideId } from '../../data/games/mitwachsen-rides';
import type { Ride } from './mitwachsen-pack-types';
import { withRide } from './mitwachsen-ride-save';
import { ownSeat, seatOf, type RideAt, type RideBody } from './mitwachsen-ride-view';
import type { Vehicle } from './mitwachsen-rider';
import { initialState, type State } from './mitwachsen-state';
import { LAVA_TOP, WATER_TOP, surfaceOf, type World } from './mitwachsen-world';
import {
  BAHN_PACK,
  EIS_PACK,
  GRUBE_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  SAMPLE_SEEDS,
  WALD_PACK,
  WOLKEN_PACK,
  worldOf,
} from './test-worlds';

/** So tief darf die Unterkante höchstens unter der Oberfläche liegen (Topfboot: eingetaucht 0,08, wiegt ±0,04) */
const DIP = 0.15;
/** So hoch muss die Oberkante mindestens über der Oberfläche liegen */
const ABOVE = 0.3;
/** Was fliegt: Seine Unterkante liegt nie unter der höchsten Oberfläche unter ihm */
const FLY: readonly RideId[] = ['ballon', 'wolken', 'blase', 'krone'];
/** Was zur Unterseite zählt: Teile, die höchstens so viel über der Unterkante beginnen (Felder) */
const BOTTOM = 0.2;

const PACKS = [EIS_PACK, HOEHLE_PACK, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK] as const;
/** Gleis ganz gebaut, Gang der Grubenbahn gegraben */
const SAVED = { bahn: { built: 2 }, fahrt: { grube: { stage: 'bereit' } } };
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava'];
const VIEWS = PACKS.flatMap((p) => (p.view ? [p.view] : []));
const VEHICLES: Vehicle[] = PACKS.flatMap((p) => {
  const r = p.rules as { vehicle?: Vehicle; more?: readonly Vehicle[] } | undefined;
  return [...(r?.vehicle ? [r.vehicle] : []), ...(r?.more ?? [])];
});
/** Spielstand, in dem ein Fahrzeug fährt: der Schlitten ab `fest`, Glitzi als Begleiter (`offen`), alle anderen so */
const packsFor = (id: RideId) =>
  id === 'schlitten' ? withRide(SAVED, id, 'fest') : id === 'wolken' ? withRide(SAVED, id, 'offen') : SAVED;
/** Zeiten (ms) im Wiegen des Topfboots (2,4 s) und des Ballons: oben, Mitte, unten */
const NOWS = [0, 600, 1800];
/** Bruchteile zwischen zwei Takten (glatte Uhr, −1 … 1): ein halber Takt dahinter bis kurz vor dem nächsten */
const GLIDES = [-0.5, 0, 0.25, 0.5, 0.75];
/** Jedes Bild, das gemessen wird: mit und ohne reduzierte Bewegung, zu jeder Zeit des Wiegens, an jeder Stelle im Takt */
const ATS: RideAt[] = [false, true].flatMap((reduced) =>
  (reduced ? [0] : NOWS).flatMap((now) =>
    GLIDES.map((glide) => ({ now, frac: Math.max(0, glide), glide, reduced, lit: true })),
  ),
);

/** Unter- und Oberkante eines Körpers (Felder) */
const edges = (b: RideBody) => ({
  lo: b.z + Math.min(...b.parts.map((p) => p[2])),
  hi: b.z + Math.max(...b.parts.map((p) => p[2] + p[5])),
});

/** Tiefste Oberfläche der Felder, über denen ein Körper bei (x, y) gerade ist (Mitte bei x + 0,5); null über Himmel */
function lowest(w: World, x: number, y: number): number | null {
  const all = [Math.floor(x), Math.ceil(x)].flatMap((cx) =>
    [Math.floor(y), Math.ceil(y)].map((cy) => surfaceOf(w.cell(cx, cy))),
  );
  return all.some((s) => s === null) ? null : Math.min(...(all as number[]));
}

/**
 * Höchste Oberfläche unter der Unterseite eines Körpers (Teile bis `BOTTOM` über der Unterkante, ihr größter Abstand
 * zur Mitte bei x + 0,5 als halbe Breite); Himmel zählt nicht
 */
function highest(w: World, b: RideBody, lo: number): number {
  const low = b.parts.filter((p) => b.z + p[2] <= lo + BOTTOM);
  const r = Math.max(
    ...low.flatMap((p) => [Math.abs(p[0]), Math.abs(p[0] + p[3]), Math.abs(p[1]), Math.abs(p[1] + p[4])]),
  );
  const [cx, cy] = [b.x + 0.5, b.y + 0.5];
  const span = (c: number) => {
    const out: number[] = [];
    for (let i = Math.floor(c - r + 1e-6); i <= Math.floor(c + r - 1e-6); i++) out.push(i);
    return out;
  };
  const all = span(cx).flatMap((gx) => span(cy).map((gy) => surfaceOf(w.cell(gx, gy))));
  return Math.max(...all.filter((s): s is number => s !== null));
}

type Worst = { dip: number; above: number; cut: number; seats: number; where: string };
/** Tiefste Unterkante, niedrigste Oberkante und tiefster Schnitt in eine Oberfläche längs der ganzen Strecke von `v` */
function measure(w: World, v: Vehicle, views = VIEWS): Worst | undefined {
  const s0 = initialState(w, { packs: packsFor(v.spec.id), openGates: OPEN });
  const r = v.route(w, s0);
  if (!r) return undefined;
  const worst: Worst = { dip: -Infinity, above: Infinity, cut: -Infinity, seats: 0, where: '' };
  for (const at of ATS)
    for (let i = 0; i < r.path.length; i++) {
      const ride: Ride = {
        id: v.spec.id,
        phase: 'go',
        at: 0,
        pos: i,
        speed: 1,
        to: 'out',
        feast: false,
        jingleAt: 0,
        greeted: [],
      };
      const [px, py] = r.path[i]!;
      const s: State = { ...s0, sleeping: false, player: { x: px, y: py, dir: 's' }, ride };
      const seat = seatOf(
        ownSeat(
          views.flatMap((view) => view.bodies?.(s, w, at) ?? []),
          v.spec.id,
        ),
      );
      const under = seat && surfaceOf(w.cell(Math.round(seat.x), Math.round(seat.y)));
      const low = seat && lowest(w, seat.x, seat.y);
      if (!seat || under === null || under === undefined || low === null || low === undefined) continue;
      const { lo, hi } = edges(seat);
      const cut = highest(w, seat, lo) - lo;
      if (cut > worst.cut) worst.where = `Feld ${i} bei (${seat.x.toFixed(2)}, ${seat.y.toFixed(2)})`;
      worst.dip = Math.max(worst.dip, low - lo);
      worst.above = Math.min(worst.above, hi - under);
      worst.cut = Math.max(worst.cut, cut);
      worst.seats++;
    }
  return worst;
}

describe('Fahrzeuge fahren auf der Oberfläche, nie darunter (#137)', () => {
  it('die Lava liegt im Bild eine Stufe unter dem Saum, ihr Feld hat die Höhe 0', () => {
    expect(surfaceOf({ ground: 'lava', h: 0 })).toBe(LAVA_TOP);
    expect(surfaceOf({ ground: 'water', h: 0 })).toBe(WATER_TOP);
    expect(surfaceOf({ ground: 'sky', h: 0 })).toBeNull();
    expect(surfaceOf({ ground: 'basalt', h: 3 })).toBe(3);
  });

  const ids = VEHICLES.map((v) => v.spec.id);
  it('jedes Fahrzeug jeder Welt ist dabei', () => {
    expect(ids).toEqual(expect.arrayContaining(['schlitten', 'rodel', 'raupe', 'hoehle', 'grube', 'wolken', 'blase']));
    expect(ids).toEqual(expect.arrayContaining(['ballon', 'topf', 'kran', 'obsidian', 'rutsche']));
    expect(ids).toEqual(expect.arrayContaining(FLY.filter((id) => id !== 'krone')));
  });

  describe.each(SAMPLE_SEEDS)('Seed %i', (seed) => {
    const w = worldOf(seed, PACKS, SAVED);
    it.each(VEHICLES.map((v) => [v.spec.id, v] as const))('%s: über der Oberfläche', (id, v) => {
      const m = measure(w, v);
      // Seed 1 hat jedes Fahrzeug; andere Seeds haben nicht für jedes Platz (etwa für Bahnhof Bär)
      if (seed === 1) expect(m, `Seed ${seed}, ${id}: keine Strecke`).toBeDefined();
      if (!m) return;
      expect(m.seats, `Seed ${seed}, ${id}: nirgends ein Körper mit der Figur`).toBeGreaterThan(0);
      expect(m.dip, `Seed ${seed}, ${id}: Unterkante zu tief`).toBeLessThanOrEqual(DIP);
      expect(m.above, `Seed ${seed}, ${id}: Oberkante zu niedrig`).toBeGreaterThanOrEqual(ABOVE);
      if (FLY.includes(id))
        expect(m.cut, `Seed ${seed}, ${id}: schneidet in eine Oberfläche, ${m.where}`).toBeLessThanOrEqual(1e-9);
    });
  });
});

describe('Die Eichelgondel der Wald-Welt fährt über der Oberfläche, nie darunter (#147 Aufgabe 6)', () => {
  const r = WALD_PACK.rules as { more?: readonly Vehicle[] } | undefined;
  const krone = r?.more?.find((v) => v.spec.id === 'krone');
  it('sie ist im Paket der Wald-Welt und fliegt', () => {
    expect(krone).toBeDefined();
    expect(FLY).toContain('krone');
  });

  it.each(SAMPLE_SEEDS)('Seed %i: über der Oberfläche, schneidet nie in sie hinein', (seed) => {
    tryLive('wald');
    try {
      const w = worldOf(seed, [WALD_PACK]);
      const m = measure(w, krone!, WALD_PACK.view ? [WALD_PACK.view] : []);
      expect(m, `Seed ${seed}: keine Strecke`).toBeDefined();
      expect(m!.seats).toBeGreaterThan(0);
      expect(m!.dip, `Seed ${seed}: Unterkante zu tief`).toBeLessThanOrEqual(DIP);
      expect(m!.above, `Seed ${seed}: Oberkante zu niedrig`).toBeGreaterThanOrEqual(ABOVE);
      expect(m!.cut, `Seed ${seed}: schneidet in eine Oberfläche, ${m!.where}`).toBeLessThanOrEqual(1e-9);
    } finally {
      tryLive('wald', false);
    }
  });
});
