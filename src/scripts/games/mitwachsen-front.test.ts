// Blickplatte (mitwachsen-front.ts, #217 Aufgabe 11c): Platte einer Front aus einem Welt-Paket, Betreten und Verlassen
// in der Ansicht (`frontToy`), Postkarte nach einer Sekunde auch im Norden (`frontCard`); die Drehung zur Front mit
// eigenem Ziel (`turnView` mit `reach`) und an den Toren unverändert.
import { describe, expect, it } from 'vitest';
import { CAM_REST, DIST, LOOK_SHIFT, LOOK_Y, TILT_DEG } from './mitwachsen-camera';
import { frontAt, frontCard, frontToy, type Front } from './mitwachsen-front';
import { POSTCARD_MS } from './mitwachsen-plate';
import { TURN_REST, turnStep, turnView, type Turn } from './mitwachsen-turn';

const FRONT: Front = {
  id: 'paket:ort',
  mid: [10, 0],
  at: [11, 0.5],
  out: [0, 1],
  plate: [
    [10, -8],
    [11, -8],
  ],
  reach: { shift: 3, lookY: 3, tilt: 40, dist: 20 },
};
const NORD: Front = { ...FRONT, id: 'paket:nord', out: [0, -1], plate: [[30, 30]] };

describe('Blickplatte', () => {
  it('die Front, deren Platte auf einem Feld liegt', () => {
    expect(frontAt([FRONT, NORD], 11, -8)).toBe(FRONT);
    expect(frontAt([FRONT, NORD], 30, 30)).toBe(NORD);
    expect(frontAt([FRONT], 12, -8)).toBeUndefined();
  });

  it('Betreten und Verlassen merkt sich die Ansicht; neue Welt: gleich da; schlafend oder im Fahrzeug steht niemand darauf', () => {
    const toy = frontToy();
    const world = {};
    expect(toy([FRONT], world, { x: 0, y: 0 }, false, 0)).toBeNull();
    expect(toy([FRONT], world, { x: 10.2, y: -7.9 }, false, 100)).toEqual({ id: FRONT.id, since: 100, on: true });
    expect(toy([FRONT], world, { x: 11, y: -8 }, false, 200)).toEqual({ id: FRONT.id, since: 100, on: true }); // weiter drauf
    expect(toy([FRONT], world, { x: 11, y: -7 }, false, 300)).toEqual({ id: FRONT.id, since: 300, on: false });
    expect(toy([FRONT], world, { x: 11, y: -8 }, true, 400)).toEqual({ id: FRONT.id, since: 300, on: false });
    expect(toy([FRONT], {}, { x: 11, y: -8 }, false, 500)).toEqual({ id: FRONT.id, since: -Infinity, on: true });
  });

  it('Postkarte nach einer Sekunde auf der Platte, auch wenn die Front nach Süden schaut (anders als die Tore im Norden)', () => {
    const on = { id: FRONT.id, since: 0, on: true };
    expect(frontCard(on, POSTCARD_MS - 1, [FRONT])).toBeNull();
    expect(frontCard(on, POSTCARD_MS, [FRONT])).toBe(FRONT);
    expect(frontCard({ ...on, id: NORD.id }, POSTCARD_MS, [FRONT, NORD])).toBe(NORD);
    expect(frontCard({ ...on, on: false }, 5000, [FRONT])).toBeNull();
    expect(frontCard(null, 5000, [FRONT])).toBeNull();
  });

  it('Drehung mit dem Ziel der Front: bei p = 0 wie immer, am Ziel deren Werte; ohne Ziel wie an den Torplatten', () => {
    expect(turnView(TURN_REST, FRONT.reach)).toEqual(CAM_REST);
    let st: Turn = TURN_REST;
    for (let i = 0; i < 200; i++)
      st = turnStep(st, { lage: 'S', onPlate: true, moving: false, held: false, ready: true }, 0.05);
    expect(st.p).toBe(1);
    const there = turnView(st, FRONT.reach);
    expect([there.tilt, there.dist, there.lookY, there.shift]).toEqual([40, 20, 3, 3]);
    const gate = turnView(st);
    expect([gate.tilt, gate.dist, gate.lookY, gate.shift]).toEqual([TILT_DEG[1], DIST[1], LOOK_Y[1], LOOK_SHIFT]);
    expect(there.yaw).toBe(gate.yaw); // derselbe Winkel, dieselbe Feder
  });
});
