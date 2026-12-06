// Kein Fahrzeug fährt unter der Oberfläche (#137 Aufgabe 1, Spieltest des Vaters am 06.12.2026: „die reise in dem Topf
// um den Berg scheint zu tief zu sein. das gefährt ist unter der lava und dann schaut nur der kopf heraus“): Für jedes
// Fahrzeug jeder Welt, an jedem Feld seiner Strecke, mit und ohne reduzierte Bewegung und zu jeder Zeit des Wiegens,
// liegt der Körper mit der Figur (`RideBody.seat`) auf dem, was darunter gezeichnet wird (`surfaceOf`: Lava und Wasser
// liegen im Bild auf ihrer eigenen Höhe, nicht auf der ihres Felds). Seine Unterkante liegt höchstens `DIP` unter der
// tiefsten Oberfläche der Felder, über denen er gerade ist (das Topfboot taucht ein wenig ein; zwischen zwei Feldern
// verschiedener Höhe, am Hang, zählt das tiefere), seine Oberkante mindestens `ABOVE` über der Oberfläche seines Felds.
// Im Kern, weil ein Welt-Paket kein anderes importiert (world-packs-stay-apart)
import { describe, expect, it } from 'vitest';
import type { GateId } from '../../data/games/mitwachsen';
import type { RideId } from '../../data/games/mitwachsen-rides';
import type { Ride } from './mitwachsen-pack-types';
import { withRide } from './mitwachsen-ride-save';
import { ownSeat, seatOf, type RideAt, type RideBody } from './mitwachsen-ride-view';
import type { Vehicle } from './mitwachsen-rider';
import { initialState, type State } from './mitwachsen-state';
import { LAVA_TOP, surfaceOf } from './mitwachsen-world';
import { BAHN_PACK, EIS_PACK, GRUBE_PACK, HOEHLE_PACK, LAVA_PACK, WOLKEN_PACK, worldOf } from './test-worlds';

/** So tief darf die Unterkante höchstens unter der Oberfläche liegen (Topfboot: eingetaucht 0,08, wiegt ±0,04) */
const DIP = 0.15;
/** So hoch muss die Oberkante mindestens über der Oberfläche liegen */
const ABOVE = 0.3;

const PACKS = [EIS_PACK, HOEHLE_PACK, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK] as const;
/** Gleis ganz gebaut, Gang der Grubenbahn gegraben */
const SAVED = { bahn: { built: 2 }, fahrt: { grube: { stage: 'bereit' } } };
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava'];
const W = worldOf(1, PACKS, SAVED);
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

/** Unter- und Oberkante eines Körpers (Felder) */
const edges = (b: RideBody) => ({
  lo: b.z + Math.min(...b.parts.map((p) => p[2])),
  hi: b.z + Math.max(...b.parts.map((p) => p[2] + p[5])),
});

/** Tiefste Oberfläche der Felder, über denen ein Körper bei (x, y) gerade ist (Mitte bei x + 0,5); null über Himmel */
function lowest(x: number, y: number): number | null {
  const all = [Math.floor(x), Math.ceil(x)].flatMap((cx) =>
    [Math.floor(y), Math.ceil(y)].map((cy) => surfaceOf(W.cell(cx, cy))),
  );
  return all.some((s) => s === null) ? null : Math.min(...(all as number[]));
}

type Worst = { dip: number; above: number; seats: number };
/** Tiefste Unterkante und niedrigste Oberkante des Körpers mit der Figur längs der ganzen Strecke von `v` */
function measure(v: Vehicle): Worst | undefined {
  const s0 = initialState(W, { packs: packsFor(v.spec.id), openGates: OPEN });
  const r = v.route(W, s0);
  if (!r) return undefined;
  const worst: Worst = { dip: -Infinity, above: Infinity, seats: 0 };
  for (const reduced of [false, true])
    for (const now of reduced ? [0] : NOWS) {
      const at: RideAt = { now, frac: 0.5, reduced, lit: true };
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
            VIEWS.flatMap((view) => view.bodies?.(s, W, at) ?? []),
            v.spec.id,
          ),
        );
        const under = seat && surfaceOf(W.cell(Math.round(seat.x), Math.round(seat.y)));
        const low = seat && lowest(seat.x, seat.y);
        if (!seat || under === null || under === undefined || low === null || low === undefined) continue;
        const { lo, hi } = edges(seat);
        worst.dip = Math.max(worst.dip, low - lo);
        worst.above = Math.min(worst.above, hi - under);
        worst.seats++;
      }
    }
  return worst;
}

describe('Fahrzeuge fahren auf der Oberfläche, nie darunter (#137)', () => {
  it('die Lava liegt im Bild eine Stufe unter dem Saum, ihr Feld hat die Höhe 0', () => {
    expect(surfaceOf({ ground: 'lava', h: 0 })).toBe(LAVA_TOP);
    expect(surfaceOf({ ground: 'water', h: 0 })).toBe(0.8);
    expect(surfaceOf({ ground: 'sky', h: 0 })).toBeNull();
    expect(surfaceOf({ ground: 'basalt', h: 3 })).toBe(3);
  });

  const ids = VEHICLES.map((v) => v.spec.id);
  it('jedes Fahrzeug jeder Welt ist dabei', () => {
    expect(ids).toEqual(expect.arrayContaining(['schlitten', 'rodel', 'raupe', 'hoehle', 'grube', 'wolken', 'blase']));
    expect(ids).toEqual(expect.arrayContaining(['ballon', 'topf', 'kran', 'obsidian', 'rutsche']));
  });

  it.each(VEHICLES.map((v) => [v.spec.id, v] as const))('%s: über der Oberfläche', (id, v) => {
    const w = measure(v);
    expect(w, `${id}: keine Strecke`).toBeDefined();
    expect(w!.seats, `${id}: nirgends ein Körper mit der Figur`).toBeGreaterThan(0);
    expect(w!.dip, `${id}: Unterkante zu tief`).toBeLessThanOrEqual(DIP);
    expect(w!.above, `${id}: Oberkante zu niedrig`).toBeGreaterThanOrEqual(ABOVE);
  });
});
