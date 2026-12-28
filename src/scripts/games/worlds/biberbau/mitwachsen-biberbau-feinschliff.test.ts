// Biberbau, Schritt e „Feinschliff mit zweiter Messung“ (#255 X6e, Plan docs/games/biberbau.md): jede Zone ihr Licht
// (neutral `zoneLift`, `zoneOpen`), über der Schulter die Lichterkette als ein Körper (`joinBodies`). Die Damm-Aufgabe
// draußen prüft worlds/wald/mitwachsen-damm.test.ts, die Töne mitwachsen-biberbau-toene.test.ts. Nur mit
// `tryInside('biberbau')`; ohne Schalter prüft mitwachsen-biberbau-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { RideBody } from '../../mitwachsen-ride-view';
import { joinBodies, partIn } from '../../mitwachsen-body-join';
import { placeMap } from '../../mitwachsen-inside-zonen';
import { createWorld, type World } from '../../mitwachsen-world';
import { BIBERBAU_PACK, WALD_PACK } from '../../test-worlds';
import { BIBERBAU_PLACE, BIBERBAU_PLANS, WALK } from './mitwachsen-biberbau';
import {
  BIBERBAU_BOUNCE,
  BIBERBAU_HIMMEL,
  BIBERBAU_LIFT,
  BIBERBAU_OPEN,
  biberbauHimmel,
  biberbauLift,
} from './mitwachsen-biberbau-licht';
import { BIBERBAU_LOOK } from './mitwachsen-biberbau-look';

beforeEach(() => tryInside('biberbau'));
afterEach(() => tryInside('biberbau', false));

let cached: World | undefined;
const world = () => (cached ??= createWorld(1, [WALD_PACK, BIBERBAU_PACK]));
const hex = (s: string) => parseInt(s.slice(1), 16);
const rgb = (s: string) => [(hex(s) >> 16) & 255, (hex(s) >> 8) & 255, hex(s) & 255] as const;
const GOLDS = Object.values(GOLD).map((g) => g.toLowerCase());

describe('Biberbau: jede Zone ihr Licht, dämmrig und warm (#255 X6e)', () => {
  it('jedes begehbare Feld einer Zone hat die Helligkeit seiner Zone, der Teichfenster-Gang sein Blau', () => {
    const w = world();
    const at = placeMap(w, 'biberbau', BIBERBAU_PLACE)!;
    let n = 0;
    for (const plan of BIBERBAU_PLANS) {
      const lift = BIBERBAU_LIFT[plan.id as keyof typeof BIBERBAU_LIFT];
      expect(lift, plan.id).toBeDefined();
      plan.rows.forEach((row, r) =>
        [...row].forEach((ch, c) => {
          if (!WALK.has(ch)) return;
          n++;
          const p = at(plan.id, c, r);
          expect(biberbauLift(w, ...p), `${plan.id} ${c},${r}`).toBe(lift);
          expect(biberbauHimmel(w, ...p)).toBe(BIBERBAU_HIMMEL[plan.id]);
          // das Aussehen nimmt beides
          expect(BIBERBAU_LOOK.lift?.(w, ...p)).toBe(lift);
          expect(BIBERBAU_LOOK.openAt?.(w, ...p)).toBe(BIBERBAU_HIMMEL[plan.id]);
        }),
      );
    }
    expect(n).toBeGreaterThan(1800);
    expect(biberbauLift(w, 0, 0)).toBe(0);
    expect(biberbauHimmel(w, 0, 0)).toBeUndefined();
    expect(BIBERBAU_LOOK.open).toBe(BIBERBAU_OPEN);
    expect(BIBERBAU_LOOK.light.bounce).toBe(BIBERBAU_BOUNCE);
  });

  it('dämmrig: jede Zone zwischen einem Drittel und knapp zwei Dritteln hell, der Wohnkessel am hellsten', () => {
    const v = Object.values(BIBERBAU_LIFT);
    for (const x of v) {
      expect(x).toBeGreaterThanOrEqual(0.33);
      expect(x).toBeLessThanOrEqual(0.62);
    }
    expect(Math.max(...v)).toBe(BIBERBAU_LIFT.wohnkessel);
  });

  it('warmes Bernstein, kein Gold; der Teichfenster-Gang kühles Blau', () => {
    for (const c of [BIBERBAU_OPEN, BIBERBAU_BOUNCE, ...Object.values(BIBERBAU_HIMMEL)])
      expect(GOLDS).not.toContain(c.toLowerCase());
    const [r, g, b] = rgb(BIBERBAU_OPEN);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    const [r2, g2, b2] = rgb(BIBERBAU_HIMMEL.teichgang!);
    expect(b2).toBeGreaterThan(g2);
    expect(g2).toBeGreaterThan(r2);
  });
});

describe('viele Körper als einer (`joinBodies`, neutral)', () => {
  const box = (id: string, x: number, y: number, z: number, dir: RideBody['dir']): RideBody => ({
    id,
    key: id,
    x,
    y,
    z,
    dir,
    parts: [[0.2, -0.1, 0.5, 0.3, 0.2, 0.4, '#a07448']],
  });
  /** Die Ecken eines Teils auf der Karte (x, y) und die Höhe, für Körper und Teil */
  const footprint = (p: RideBody['parts'][number], b: Pick<RideBody, 'x' | 'y' | 'z' | 'dir'>) => {
    const n = partIn(p, b, [0, 0, 0]);
    // im Rahmen mit Blick nach Norden: vorn −y, rechts +x
    const r = (v: number) => Math.round(v * 1e9) / 1e9;
    return { x0: r(n[1]), x1: r(n[1] + n[4]), y0: r(-n[0] - n[3]), y1: r(-n[0]), z: r(n[2]), h: r(n[5]) };
  };

  it('ein Teil liegt nach dem Umrechnen an derselben Stelle, in jeder Blickrichtung', () => {
    const p = box('a', 0, 0, 0, 'n').parts[0]!;
    // nach Norden: vorn −y, rechts +x
    expect(footprint(p, { x: 5, y: 7, z: 1, dir: 'n' })).toEqual({
      x0: 4.9,
      x1: 5.1,
      y0: 6.5,
      y1: 6.8,
      z: 1.5,
      h: 0.4,
    });
    // nach Osten: vorn +x, rechts +y
    const e = footprint(p, { x: 5, y: 7, z: 0, dir: 'e' });
    expect([e.x0, e.x1, e.y0, e.y1]).toEqual([5.2, 5.5, 6.9, 7.1]);
    // nach Süden: vorn +y, rechts −x
    const s = footprint(p, { x: 5, y: 7, z: 0, dir: 's' });
    expect([s.x0, s.x1, s.y0, s.y1]).toEqual([4.9, 5.1, 7.2, 7.5]);
    // nach Westen: vorn −x, rechts −y
    const wv = footprint(p, { x: 5, y: 7, z: 0, dir: 'w' });
    expect([wv.x0, wv.x1, wv.y0, wv.y1]).toEqual([4.5, 4.8, 6.9, 7.1]);
  });

  it('alle Teile in einem Körper auf dem Feld des ersten, mit Blick nach Norden; ohne Körper keiner', () => {
    const bs = [box('a', 1, 1, 0, 'e'), box('b', 3, 2, 0.5, 's'), box('c', 2, 4, 0, 'w')];
    const one = joinBodies(bs, 'eins', 'eins:3')!;
    expect(one).toMatchObject({ id: 'eins', key: 'eins:3', x: 1, y: 1, z: 0, dir: 'n' });
    expect(one.parts).toHaveLength(3);
    one.parts.forEach((p, i) => expect(footprint(p, one)).toEqual(footprint(bs[i]!.parts[0]!, bs[i]!)));
    expect(joinBodies([], 'x', 'x')).toBeUndefined();
  });
});
