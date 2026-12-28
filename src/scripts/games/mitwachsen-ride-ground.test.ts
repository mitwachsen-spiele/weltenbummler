// Der gemeinsame Weg und die Fahrt der Öffnung eines Bodenfahrzeugs für Pakete (#235 W10a, aus dem Sandsegler gezogen):
// `groundOf` und `torOf` sind allgemein gefasst, das Paket sagt nur, was sein Fahrzeug unterscheidet. Der Sandsegler
// selbst wird weiter von seinen eigenen Tests geprüft (mitwachsen-segler.test.ts, mitwachsen-segler-tor.test.ts,
// Bogen-Guard), unverändert; hier nur, dass die Regel nicht an der Wüste hängt: ein zweiter Weg mit derselben Angabe
// rechnet dasselbe, einer mit anderer Welt und anderem Tor fährt nur dort und auf der Lichtung, und die Betten der
// Fahrt der Öffnung kommen aus seiner Welt (`bedsBefore`). So kann das Muschelboot der Wasserwelt (W10b) beides nutzen.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { BED_ORDER } from './mitwachsen-bedside';
import { STUB, gateAt, groundOf } from './mitwachsen-ride-ground';
import { torOf } from './mitwachsen-ride-tor';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import { EASE, SEGLER_SPEC, seglerRoute } from './worlds/sand/mitwachsen-segler';
import { BOX, GROUND, SOFT, WIDTH } from './worlds/sand/mitwachsen-segler-weg';
import { BEDS } from './worlds/sand/mitwachsen-segler-tor';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt der Wüste */
const worldFor = (seed: number) =>
  worldOf(seed, [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK], { ...DUG, ...BUILT });
/** So weit (Felder) um die Tür des Sandtors prüfen die Tests jedes Feld */
const AROUND_GATE = 40;
/** Jedes Feld um die Tür `mid` */
function cellsNear(mid: Point): Point[] {
  const out: Point[] = [];
  for (let y = mid[1] - AROUND_GATE; y <= mid[1] + AROUND_GATE; y++)
    for (let x = mid[0] - AROUND_GATE; x <= mid[0] + AROUND_GATE; x++) out.push([x, y]);
  return out;
}

describe('Gemeinsamer Weg der Bodenfahrzeuge (#235 W10a)', () => {
  afterEach(() => forgetWorlds(1));

  it('der Segler legt seinen Weg mit seiner Angabe an: Tor und Welt der Wüste, seine Zierde, Breite und Suchrahmen', () => {
    expect(GROUND.gate).toBe('sand');
    expect(GROUND.region).toBe('sand');
    expect(GROUND.realms).toEqual(['lichtung', 'sand']);
    expect(GROUND.soft).toBe(SOFT);
    expect(GROUND.width).toBe(WIDTH);
    expect(GROUND.box).toBe(BOX);
  });

  it('ein zweiter Weg mit derselben Angabe rechnet dasselbe (die Regel hängt nur an der Angabe)', () => {
    const w = worldFor(1);
    const twin = groundOf({ gate: 'sand', region: 'sand', soft: SOFT, width: WIDTH, box: BOX });
    const mid = w.gates.get('sand')!.mid;
    const differ = cellsNear(mid).filter(
      ([x, y]) =>
        twin.drivable(w, x, y) !== GROUND.drivable(w, x, y) || twin.heightAt(w, x, y) !== GROUND.heightAt(w, x, y),
    );
    expect(differ).toEqual([]);
    const halt = seglerRoute(w)!.stops.home;
    expect(twin.stubOf(w, halt, mid)).toEqual(GROUND.stubOf(w, halt, mid));
    expect(twin.stubOf(w, halt, mid).length).toBe(STUB + 1);
  });

  it('ein Fahrzeug einer anderen Welt fährt nur dort und auf der Lichtung, nie in der Wüste', () => {
    const w = worldFor(1);
    const wald = groundOf({ gate: 'wald', region: 'wald', soft: SOFT, width: WIDTH, box: BOX });
    expect(wald.realms).toEqual(['lichtung', 'wald']);
    const mid = w.gates.get('sand')!.mid;
    const inSand = cellsNear(mid).filter(([x, y]) => w.realm(x, y) === 'sand');
    expect(inSand.length).toBeGreaterThan(0);
    expect(inSand.filter(([x, y]) => wald.drivable(w, x, y))).toEqual([]);
    expect(inSand.some(([x, y]) => GROUND.drivable(w, x, y))).toBe(true);
    // durch das Sandtor fährt es nicht (das Tor ist nicht seins), der Segler schon
    const door = cellsNear(mid).filter(([x, y]) => (w.cell(x, y) as { gate?: string }).gate === 'sand');
    expect(door.length).toBeGreaterThan(0);
    expect(door.filter(([x, y]) => wald.drivable(w, x, y))).toEqual([]);
    expect(door.some(([x, y]) => GROUND.drivable(w, x, y))).toBe(true);
  });

  it('`gateAt`: Reihe 0 ist die Tür, positive Reihen führen in den Gang, quer steht senkrecht dazu', () => {
    const g = { mid: [10, 20] as Point, out: [0, -1] as Point };
    expect(gateAt(g, 0, 0)).toEqual([10, 20]);
    expect(gateAt(g, 3, 0)).toEqual([10, 17]);
    expect(gateAt(g, -2, 0)).toEqual([10, 22]);
    expect(gateAt(g, 0, 1)).toEqual([11, 20]);
  });
});

describe('Gemeinsame Fahrt der Öffnung von jedem Bett (#235 W10a)', () => {
  afterEach(() => forgetWorlds(1));

  it('die Betten kommen aus der Welt des Fahrzeugs: alle Betten davor (`bedsBefore`)', () => {
    expect(BEDS).toEqual(BED_ORDER.slice(0, BED_ORDER.indexOf('sand')));
    const wald = groundOf({ gate: 'wald', region: 'wald', soft: SOFT, width: WIDTH, box: BOX });
    const tor = torOf({ ground: wald, spec: SEGLER_SPEC, ease: EASE });
    expect(tor.beds).toEqual(BED_ORDER.slice(0, BED_ORDER.indexOf('wald')));
    const w = worldFor(1);
    expect(tor.seatAt(w, 'wald')).toBeNull(); // am Bett seiner eigenen Welt wartet es nicht
    expect(tor.seatAt(w, 'sand')).toBeNull();
    expect(tor.seatAt(w, 'wolken')).toEqual(tor.footSeat(w));
  });

  it('das Muschelboot (W10b) wartet an allen Betten vor der Wasserwelt, nach ihr steht nur der Pilzwald in `BED_ORDER`', () => {
    // seit W0 ist `wasser` eine Gegend (`RegionId`) in `BED_ORDER`, seit #298 PZ0 steht dahinter nur noch `pilze`: Das
    // Muschelboot bekommt ohne Änderung an `torOf` alle Betten davor, die Wüste eingeschlossen
    const ground = groundOf({ gate: 'wasser', region: 'wasser', soft: SOFT, width: WIDTH, box: BOX });
    expect(ground.realms).toEqual(['lichtung', 'wasser']);
    const tor = torOf({ ground, spec: SEGLER_SPEC, ease: EASE });
    expect(BED_ORDER.slice(-2)).toEqual(['wasser', 'pilze']);
    expect(tor.beds).toEqual(BED_ORDER.slice(0, -2));
    expect(tor.beds).toContain('sand');
  });

  it('eine zweite Fahrt mit derselben Angabe wie der Segler fährt dieselbe Strecke', () => {
    const w = worldFor(1);
    const halt = seglerRoute(w)!.stops.home;
    const a = torOf({ ground: GROUND, spec: SEGLER_SPEC, ease: EASE });
    const b = torOf({ ground: GROUND, spec: SEGLER_SPEC, ease: EASE });
    const ra = a.route(w, 'lichtung', halt);
    expect(ra).toBeDefined();
    expect(b.route(w, 'lichtung', halt)?.path).toEqual(ra!.path);
    expect(a.route(w, 'lichtung', undefined)).toBe(ra); // je Welt und Bett gemerkt
  });
});
