// Die Tür zum Wolkenschloss (#255 X5b): das Aufzug-Wölkchen am Rand der Kuschelwolke, seine Suche und sein Bild.
// Draußen ändert es kein Feld (mitwachsen-wolkenschloss-live.test.ts); hier: wo es sitzt, schlafend und wach, Gold nur
// wach und nur als schmaler Rand, der Wach-Stern, reduzierte Bewegung.
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { AUFZUG_BREATH, aufzugBreath, aufzugParts } from '../../../../data/games/mitwachsen-aufzug-model';
import { WOLKENSCHLOSS_REGENBOGEN } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside, withoutTueren } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { Cell } from '../../mitwachsen-cell';
import { STERN_COLORS } from '../../mitwachsen-inside-stern';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { WOLKENSCHLOSS_PACK, WOLKEN_PACK } from '../../test-worlds';
import { aufzugAt, aufzugWach } from './mitwachsen-wolkenschloss-tuer';
import {
  ANDENKEN_BOGEN,
  andenkenParts,
  aufzugBodies as aufzugBodiesAll,
  aufzugOf,
} from './mitwachsen-wolkenschloss-tuer-look';
import { isTor } from '../../mitwachsen-inside-tor';

/** Die Körper der kleinen Tür (seit #355 steht dazu das große Tor, `isTor`; geprüft in mitwachsen-tore-gross.test.ts) */
const aufzugBodies = (...a: Parameters<typeof aufzugBodiesAll>) => aufzugBodiesAll(...a).filter((b) => !isTor(b));

afterEach(() => tryInside('wolkenschloss', false));

const AT = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const colorsOf = (parts: readonly (readonly unknown[])[]) => new Set(parts.flatMap((p) => [p[6], p[7]]));

function state(w: World, wach: boolean, age: 3 | 4 = 4): State {
  const packs = wach ? { innen: { wach: ['wolkenschloss'] } } : {};
  return initialState(w, { openGates: ['eis', 'wolken'], packs }, 1, age);
}

describe('Modell des Aufzug-Wölkchens (#255 X5b)', () => {
  it('schlafend: Augen zu, kein Gold; wach: der goldene Rand, schmal (eine Kante, keine Fläche)', () => {
    for (const g of GOLDS) expect(colorsOf(aufzugParts(1, 'schlaf')).has(g)).toBe(false);
    const wach = aufzugParts(1, 'wach', 0, true);
    const gold = wach.filter((p) => GOLDS.includes(p[6]) || GOLDS.includes(p[7] ?? ''));
    expect(gold).toHaveLength(1);
    expect(gold[0]![3]).toBeLessThan(0.2);
    for (const g of GOLDS) expect(colorsOf(aufzugParts(1, 'wach')).has(g)).toBe(false);
  });

  it('kein Rot, kleiner mit `size`', () => {
    const big = aufzugParts(1, 'lacht');
    const small = aufzugParts(0.5, 'lacht');
    const w = (ps: typeof big) => Math.max(...ps.map((p) => p[1] + p[4])) - Math.min(...ps.map((p) => p[1]));
    expect(w(small)).toBeLessThan(w(big) * 0.6);
    // kein Rot: in keiner Farbe überwiegt Rot deutlich (Rosa ist hell, Rot satt)
    for (const c of colorsOf(big)) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(String(c).slice(i, i + 2), 16)) as [number, number, number];
      expect(r - Math.min(g, b), String(c)).toBeLessThan(100);
    }
  });

  it('der Atem: langsam (alle paar Sekunden), still nie', () => {
    expect(AUFZUG_BREATH.period).toBeGreaterThanOrEqual(3000);
    const seen = new Set(Array.from({ length: 20 }, (_, i) => aufzugBreath(i * 500, false)));
    expect(seen).toEqual(new Set([0, 1]));
    for (let t = 0; t < 10000; t += 500) expect(aufzugBreath(t, true)).toBe(0);
  });
});

describe('Suche nach dem Platz (#255 X5b)', () => {
  /** Eine kleine Karte: ein Kreis Wolke um (0,0), darum Wulst, draußen Himmel */
  function isle(r: number): Map<string, Cell> {
    const map = new Map<string, Cell>();
    for (let y = -r - 3; y <= r + 3; y++)
      for (let x = -r - 3; x <= r + 3; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y));
        const cell: Cell =
          d < r
            ? { h: 2, ground: 'cloud', deco: null, region: 'wolken', solid: false, biome: 'wolken' }
            : d === r
              ? { h: 2, ground: 'cloud', deco: 'cloudpuff', region: 'border', solid: true, biome: 'wolken' }
              : { h: 0, ground: 'sky', deco: null, region: 'wolken', solid: false, biome: 'wolken' };
        map.set(`${x},${y}`, cell);
      }
    return map;
  }

  it('zuerst im Osten in Höhe des Betts, Blick hinein nach Westen; Futter und Wasser bleiben frei', () => {
    const a = aufzugAt(isle(8), [0, 0], 2, new Set())!;
    expect(a.gate).toEqual([
      [8, 0],
      [8, 1],
    ]);
    expect(a.porch).toEqual([
      [7, 0],
      [7, 1],
    ]);
    expect(a.inward).toBe('e');
    const b = aufzugAt(isle(8), [0, 0], 2, new Set(['7,0']))!;
    expect(b.porch.some(([x, y]: Point) => x === 7 && y === 0)).toBe(false);
  });

  it('ohne Wulst mit Himmel dahinter kein Platz', () => {
    expect(aufzugAt(isle(20), [0, 0], 2, new Set())).toBeUndefined();
  });
});

describe('Bild an der Kuschelwolke (#255 X5b)', () => {
  it('wie vor #327 (`withoutTueren`) ohne Schalter kein Bild, auch mit dem Paket', () => {
    withoutTueren(() => {
      const w = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
      expect(aufzugOf(w)).toBeUndefined();
      expect(aufzugBodies(state(w, true), w, AT)).toEqual([]);
    });
  });

  it('seit #327 ohne Schalter (Vater, 28.12.2026): das Wölkchen steht, schlafend, auch mit `wach` im Spielstand', () => {
    const w = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    expect(w.insides?.get('wolkenschloss')).toBeUndefined();
    expect(aufzugOf(w)).toBeDefined();
    expect(aufzugBodies(state(w, true), w, AT).map((b) => b.id)).toEqual(['wolken:aufzug']);
  });

  it('schlafend: nur das Wölkchen, Augen zu, kein Gold; wach: Gold am Rand und der weiße Wach-Stern darüber', () => {
    tryInside('wolkenschloss');
    const w = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    const way = w.insides!.get('wolkenschloss')!;
    const asleep = aufzugBodies(state(w, false), w, AT);
    expect(asleep.map((b) => b.id)).toEqual(['wolken:aufzug']);
    for (const g of GOLDS) expect(colorsOf(asleep[0]!.parts).has(g)).toBe(false);
    const awake = aufzugBodies(state(w, true), w, AT);
    expect(awake.map((b) => b.id)).toEqual(['wolken:aufzug', 'wolken:stern']);
    expect(colorsOf(awake[0]!.parts).has(GOLD.top)).toBe(true);
    expect(colorsOf(awake[1]!.parts).has(STERN_COLORS.arm)).toBe(true);
    // es sitzt zwischen seinen zwei Feldern, auf der Höhe des Wulsts, das Gesicht zur Wolke
    const [g0, g1] = way.gate;
    const b = awake[0]!;
    expect(Math.abs(b.x - (g0![0] + g1![0]) / 2)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(b.y - (g0![1] + g1![1]) / 2)).toBeLessThanOrEqual(0.5);
    expect(b.z).toBe(w.cell(...g0!).h);
    expect(b.dir).toBe(way.outward);
  });

  it('wach erst ab Stufe 4 und wenn die Tür über Schlaf wach ist', () => {
    tryInside('wolkenschloss');
    expect(aufzugWach({ innen: { wach: ['wolkenschloss'] } }, 4)).toBe(true);
    expect(aufzugWach({ innen: { wach: ['wolkenschloss'] } }, 3)).toBe(false);
    expect(aufzugWach({}, 4)).toBe(false);
  });

  it('reduzierte Bewegung: schlafend atmet es nicht (ein festes Bild)', () => {
    tryInside('wolkenschloss');
    const w = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    const keys = new Set(
      Array.from(
        { length: 12 },
        (_, i) => aufzugBodies(state(w, false), w, { ...AT, now: i * 700, reduced: true })[0]!.key,
      ),
    );
    expect(keys.size).toBe(1);
  });
});

describe('Andenken an der Kuschelwolke (#255 X5d)', () => {
  it('erst mit dem Wolkenlied: der Regenbogen neben dem Wölkchen, schlafend wie wach; ohne Schalter keiner', () => {
    const packs = (wach: boolean) => ({
      ...(wach
        ? { innen: { wach: ['wolkenschloss'], andenken: ['wolkenschloss'] } }
        : { innen: { andenken: ['wolkenschloss'] } }),
    });
    const w0 = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    const plain = initialState(w0, { openGates: ['eis', 'wolken'], packs: packs(true) }, 1, 4);
    // ohne Schalter kein Andenken; das Wölkchen steht seit #327 trotzdem, schlafend (Vater, 28.12.2026)
    expect(aufzugBodies(plain, w0, AT).map((b) => b.id)).toEqual(['wolken:aufzug']);
    tryInside('wolkenschloss');
    const w = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    expect(aufzugBodies(state(w, true), w, AT).map((b) => b.id)).not.toContain('wolken:andenken');
    for (const wach of [false, true]) {
      const s = initialState(w, { openGates: ['eis', 'wolken'], packs: packs(wach) }, 1, 4);
      const keep = aufzugBodies(s, w, AT).find((b) => b.id === 'wolken:andenken');
      expect(keep, String(wach)).toBeDefined();
    }
  });

  it('sechs Bänder in Pastell (dieselben wie drinnen), kein Gold, kein Rot; der Fuß auf dem Wulst neben dem Wölkchen, hinaus über den Himmel', () => {
    tryInside('wolkenschloss');
    const w = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    const way = w.insides!.get('wolkenschloss')!;
    const s = initialState(
      w,
      { openGates: ['eis', 'wolken'], packs: { innen: { andenken: ['wolkenschloss'] } } },
      1,
      4,
    );
    const keep = aufzugBodies(s, w, AT).find((b) => b.id === 'wolken:andenken')!;
    const parts = andenkenParts();
    expect(keep.parts).toEqual(parts);
    expect(new Set(parts.map((p) => p[6]))).toEqual(new Set(WOLKENSCHLOSS_REGENBOGEN));
    for (const g of GOLDS) expect(colorsOf(parts).has(g)).toBe(false);
    // hinaus: vorn ist der Himmel (gegen das Gesicht des Wölkchens), quer daneben
    expect(keep.dir).toBe(aufzugOf(w)!.inward);
    const [g0, g1] = way.gate;
    const mid = [(g0![0] + g1![0]) / 2, (g0![1] + g1![1]) / 2] as const;
    expect(Math.hypot(keep.x - mid[0], keep.y - mid[1])).toBeGreaterThan(ANDENKEN_BOGEN.side - 0.5);
    expect(keep.z).toBe(w.cell(...g0!).h);
    // nur Bild: kein Feld ändert sich
    expect(Math.min(...parts.map((p) => p[0]))).toBeGreaterThanOrEqual(-0.2);
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeLessThan(3.5);
  });
});
