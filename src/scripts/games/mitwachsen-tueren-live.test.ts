// Tore von Anfang an sichtbar (#327, Teil von #255). Entscheidung des Vaters vom 28.12.2026: „Ich würde gerne alle
// Tore sehen. Die sollten für jeden von Anfang an sichtbar sein. Aber die sind halt noch verschlossen. Also mit Feld
// davor und die Kamera schwenkt entsprechend um.“ Geprüft wird an der ganzen Welt des Kindes mit allen Schaltern der
// Geheimorte aus: Jede gebaute Tür steht da, verschlossen, mit Vorfeld und Blickplatte; gegenüber dem Stand vor #327
// (`withoutTueren`) sind nur die Felder der Türen anders, kein Ort, kein Paket, nichts an der Stelle weit weg.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Tore von Anfang an sichtbar (#327)“)

import { afterEach, describe, expect, it } from 'vitest';
import type { RegionId } from '../../data/games/mitwachsen';
import { FERNE } from '../../data/games/mitwachsen-geheimorte';
import { INSIDE_IDS, tryInside, withoutTueren, type InsideId } from '../../data/games/mitwachsen-live';
import type { InsideDoor } from './mitwachsen-pack-types';
import { withAwake } from './mitwachsen-stage-door';
import { DOOR_REACH, VORFELD_ID, doorFronts, lookAt, vorfeldBodies, vorfeldOf } from './mitwachsen-vorfeld';
import { createWorld, type World } from './mitwachsen-world';
import {
  BAHN_PACK,
  BIBERBAU_PACK,
  BUILT,
  EISGROTTE_PACK,
  GARTEN_PACK,
  GLUTKUECHE_PACK,
  LAVA_PACK,
  PACKS,
  WALD_PACK,
  WOLKENSCHLOSS_PACK,
  WOLKEN_PACK,
  walkSteps,
} from './test-worlds';

afterEach(() => {
  for (const id of INSIDE_IDS) tryInside(id, false);
});

/** Die Welt des Kindes mit allen Welten, in denen heute eine Tür gebaut ist */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
/** Dazu die Pakete der Orte: ohne Schalter bauen sie nichts */
const WITH_PLACES = [
  ...CHILD,
  GARTEN_PACK,
  EISGROTTE_PACK,
  GLUTKUECHE_PACK,
  WOLKENSCHLOSS_PACK,
  BIBERBAU_PACK,
] as const;
/** Gebaute Tür je Ort und die Welt, in der sie steht */
const HOSTS: Readonly<Record<string, RegionId>> = {
  garten: 'hoehle',
  eisgrotte: 'eis',
  glutkueche: 'lava',
  wolkenschloss: 'wolken',
  biberbau: 'wald',
};
const SEEDS = [1, 7, 42, 2026, 11] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/**
 * Weiteste Schritte vom Aufwachen je Welt: 80 (Regel der neueren Welten); das Gletschertal ist länger (Abschnitt „Das
 * Gletschertal“: das fernste Feld 130 bis 150 Schritte vom Bett), der Spalt sitzt dort am Eisfall am Talende (#255 X3b)
 */
const MOST: Readonly<Partial<Record<RegionId, number>>> = { eis: 150 };
/** Die Felder der Tür und die gleich dahinter (vom Vorfeld aus gesehen) */
const doorCells = (d: InsideDoor): Set<string> => {
  const [ox, oy] = lookAt(vorfeldOf(d), d.gate);
  return new Set(d.gate.flatMap(([x, y]) => [key([x, y]), key([x + ox, y + oy])]));
};
const sameCell = (w: World, v: World, x: number, y: number) =>
  JSON.stringify(w.cell(x, y)) === JSON.stringify(v.cell(x, y));

describe('Tore von Anfang an sichtbar (#327): alle Schalter der Orte aus', () => {
  it.each(SEEDS)('Seed %i: jede gebaute Tür steht da, verschlossen; kein Ort ist gebaut', (seed) => {
    const w = createWorld(seed, WITH_PLACES, BUILT);
    expect([...(w.doors?.keys() ?? [])].sort()).toEqual(Object.keys(HOSTS).sort());
    for (const id of Object.keys(HOSTS)) expect(w.insides?.get(id as RegionId), id).toBeUndefined();
    for (const [id, d] of w.doors ?? []) {
      expect(d.gate.length, id).toBeGreaterThan(0);
      // zu, auch bei Stufe 4 mit der Tür als wach im Spielstand: ohne Schalter wacht keine Tür
      expect(d.open({}, 4), id).toBe(false);
      expect(d.open(withAwake({}, [id as InsideId]), 4), id).toBe(false);
    }
  });

  it.each(SEEDS)(
    'Seed %i: nur die Felder der Türen sind anders als vor #327; an der Stelle weit weg liegt nichts',
    (seed) => {
      const w = createWorld(seed, WITH_PLACES, BUILT);
      const before = withoutTueren(() => createWorld(seed, WITH_PLACES, BUILT));
      expect(before.doors?.size ?? 0).toBe(0);
      for (const [id, d] of w.doors ?? []) {
        const gate = doorCells(d);
        const [cx, cy] = d.gate[0]!;
        const changed: string[] = [];
        for (let y = cy - 30; y <= cy + 30; y++)
          for (let x = cx - 30; x <= cx + 30; x++) if (!sameCell(w, before, x, y)) changed.push(key([x, y]));
        // höchstens die Felder der Tür und die gleich dahinter (die Wurzeltreppe ist 2 × 2 Felder); das Aufzug-Wölkchen
        // liegt nur im Bild, seine Felder bleiben
        for (const k of changed) expect(gate.has(k), `${id} ${k}`).toBe(true);
        // die Felder davor sind dieselben wie vorher: nichts gelegt, man läuft darüber
        for (const p of vorfeldOf(d)) expect(sameCell(w, before, ...p), `${id} ${key(p)}`).toBe(true);
      }
      for (let y = FERNE.y0; y <= FERNE.y1; y += 3)
        for (let x = FERNE.x0; x <= FERNE.x1; x += 3) expect(sameCell(w, before, x, y), key([x, y])).toBe(true);
    },
  );

  it.each(SEEDS)(
    'Seed %i: das Vorfeld jeder Tür ist begehbar und vom Aufwachen in ihrer Welt aus zu Fuß erreichbar, so weit wie vorher und in der Grenze ihrer Welt; nichts wird unerreichbar',
    (seed) => {
      const w = createWorld(seed, WITH_PLACES, BUILT);
      const before = withoutTueren(() => createWorld(seed, WITH_PLACES, BUILT));
      for (const [id, d] of w.doors ?? []) {
        const host = HOSTS[id]!;
        const wake = w.homes[host].wake[0]!;
        const steps = walkSteps(w, [], wake);
        const was = walkSteps(before, [], wake);
        for (const p of vorfeldOf(d)) {
          const n = steps.get(key(p));
          expect(n, `${id} ${key(p)}`).toBeDefined();
          expect(n, `${id} ${key(p)}`).toBe(was.get(key(p))); // kein Umweg durch die Tür
          expect(n!, `${id} ${key(p)}`).toBeLessThanOrEqual(MOST[host] ?? 80);
          expect(w.realm(...p), `${id} ${key(p)}`).toBe(host);
        }
        // die Tür versperrt keinen Weg: Was vorher erreichbar war, ist es noch (außer der Tür selbst)
        const gate = doorCells(d);
        const lost = [...was.keys()].filter((k) => !gate.has(k) && !steps.has(k));
        expect(lost, id).toEqual([]);
        expect(steps.has(key(w.homes[host].wake[0]!)), id).toBe(true);
      }
    },
  );

  it.each(SEEDS)(
    'Seed %i: Vorfeld und Blickplatte vor jeder verschlossenen Tür (2D und 3D aus einer Liste)',
    (seed) => {
      const w = createWorld(seed, WITH_PLACES, BUILT);
      const fronts = doorFronts(w, {}, 3);
      expect(fronts.map((f) => f.id).sort()).toEqual(
        Object.keys(HOSTS)
          .map((id) => `${VORFELD_ID}${id}`)
          .sort(),
      );
      for (const f of fronts) {
        const d = w.doors!.get(f.id.slice(VORFELD_ID.length) as RegionId)!;
        expect(f.plate).toEqual(vorfeldOf(d));
        expect(f.reach).toBe(DOOR_REACH);
        // der Blick geht vom Vorfeld zur Tür, entlang einer Achse
        const [ox, oy] = f.out;
        expect(Math.abs(ox) + Math.abs(oy)).toBe(1);
        expect(f.out).toEqual(lookAt(vorfeldOf(d), d.gate));
        // die Tür liegt in dieser Richtung vor jedem Feld davor, höchstens 6 Felder weit (die Klappe über die Lava)
        for (const [px, py] of vorfeldOf(d)) {
          const ahead = d.gate.some(([gx, gy]) => {
            const n = ox ? (gx - px) * ox : (gy - py) * oy;
            return n >= 1 && n <= 6 && (ox ? Math.abs(gy - py) <= 1 : Math.abs(gx - px) <= 1);
          });
          expect(ahead, `${f.id} ${px},${py}`).toBe(true);
        }
      }
      const bodies = vorfeldBodies(w, {}, 3);
      const doorCount = [...w.doors!.values()].reduce((n, d) => n + vorfeldOf(d).length, 0);
      expect(bodies).toHaveLength(doorCount);
      for (const b of bodies) {
        expect(b.id.startsWith('ride:')).toBe(false); // kein Fahrzeug: Antippen meint es nicht
        expect(b.fixed).toBe(true);
      }
    },
  );

  it('wach (Schalter an, Stufe 4, über Schlaf): kein Stein, keine Drehung an dieser Tür; die anderen bleiben', () => {
    tryInside('eisgrotte');
    const w = createWorld(1, WITH_PLACES, BUILT);
    expect(w.insides?.get('eisgrotte')).toBeDefined();
    const packs = withAwake({}, ['eisgrotte']);
    const ids = doorFronts(w, packs, 4).map((f) => f.id);
    expect(ids).not.toContain(`${VORFELD_ID}eisgrotte`);
    expect(ids).toContain(`${VORFELD_ID}garten`);
    expect(vorfeldBodies(w, packs, 4).some((b) => b.id.startsWith('vorfeld:eisgrotte:'))).toBe(false);
    // bei Stufe 3 schläft sie: Stein und Drehung wie an den anderen
    expect(doorFronts(w, packs, 3).map((f) => f.id)).toContain(`${VORFELD_ID}eisgrotte`);
  });
});
