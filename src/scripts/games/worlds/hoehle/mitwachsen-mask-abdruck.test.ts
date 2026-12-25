// Abdruck der Dunkelmaske der Grotte (#234 P8, Konzeptseite „Die Pyramide von innen“: „Dafür wandert der Kern der
// Höhlen-Dunkelheit in ein gemeinsames Modul, das ist ein reiner Umzug mit Abdruck-Test vorher und nachher“): Jeder
// Aufruf an die Zeichenflächen (Bild und Maske, mit allen Zahlen, Farben, Verläufen und Mischarten) über eine Reihe von
// Bildern in zwei Welten wird zu einer Prüfsumme. Gemessen vor dem Umzug (auf main, 828b289) und nachher gleich: Das
// gemeinsame Modul (mitwachsen-dark.ts) zeichnet die Grotte Bild für Bild wie vorher.
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { GROTTE } from '../../../../data/games/worlds/hoehle/mitwachsen-grotte';
import type { Projection } from '../../../../lib/games/front';
import { withoutLive } from '../../../../data/games/mitwachsen-live';
import { HOEHLE_PACK } from '../../test-worlds';
import { createWorld } from '../../mitwachsen-world';
import { caveFrame, caveMask, type Lit, type MaskCanvas, type MaskFx } from './mitwachsen-mask';

/** Zahl gerundet (Gleitkomma-Rauschen der Plattform zählt nicht) */
const num = (v: unknown): string => (typeof v === 'number' ? String(Number(v.toFixed(4))) : String(v));

/** Zeichenfläche, die jeden Aufruf und jedes gesetzte Feld mit allen Werten aufschreibt */
function tape(name: string, log: string[]) {
  const state: Record<string, unknown> = {};
  let grads = 0;
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get(_, key: string) {
      if (key in state) return state[key];
      if (key === 'canvas') return undefined;
      return (...args: unknown[]) => {
        const shown = args.map((a) => (typeof a === 'object' && a ? ((a as { tag?: string }).tag ?? 'obj') : num(a)));
        log.push(`${name}.${key}(${shown.join(',')})`);
        if (key === 'createRadialGradient' || key === 'createLinearGradient') {
          const tag = `${name}-g${grads++}`;
          return { tag, addColorStop: (o: number, c: string) => log.push(`${tag}.stop(${num(o)},${c})`) };
        }
        return undefined;
      };
    },
    set(_, key: string, value: unknown) {
      state[key] = value;
      const shown = typeof value === 'object' && value ? ((value as { tag?: string }).tag ?? 'obj') : num(value);
      log.push(`${name}.${key}=${shown}`);
      return true;
    },
  });
  return ctx as unknown as CanvasRenderingContext2D;
}

/** Kleine Prüfsumme (FNV-1a, 32 Bit) über alle Zeilen */
function fnv(lines: readonly string[]): string {
  let h = 0x811c9dc5;
  for (const line of lines)
    for (let i = 0; i < line.length; i++) h = Math.imul(h ^ line.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

const P: Projection = (x, y, z) => [x * 31.5 - 2000, (y - z) * 18.25 - 900];

/** Bilder einer Welt: am Bett, mit Laterne, durch die Grotte, in den Gang, im Schlaf, „Höhle hell“ */
function film(seed: number): { lines: number; sum: string } {
  // die Welten wie beim Messen, ohne die Wüste: Seit sie freigeschaltet ist (#217 Aufgabe 14), rückt die Grotte in Seed 28
  // (gemessen in Aufgabe 0); der Abdruck prüft den Umzug, nicht die Lage
  const w = withoutLive('sand', () => createWorld(seed, [HOEHLE_PACK]));
  const bed = w.homes.hoehle.bed;
  const frame = caveFrame(w)!;
  const log: string[] = [];
  const inner = tape('maske', log);
  const canvas = { width: 0, height: 0, getContext: () => inner } as unknown as MaskCanvas;
  const m: MaskFx = { fade: {}, make: () => canvas };
  const main = tape('bild', log);
  const lit = (p: Point, extra: Partial<Lit> = {}): Lit => ({
    player: { x: p[0], y: p[1] },
    picked: {},
    animals: [],
    ...extra,
  });
  const shot = (now: number, p: Point, extra: Partial<Lit> = {}, more: object = {}, since?: number) => {
    const bodies = new Map([['player', { x: p[0] + 0.25, y: p[1], z: w.cell(...p).h, hop: 0 }]]);
    const sc = { width: 961, height: 601, now, reduced: false, cam: { x: p[0], y: p[1] }, bodies, ...more };
    caveMask(main, w, sc, P, lit(p, extra), m, since);
  };
  shot(0, bed);
  shot(16, bed, { lamp: 'hoehle' }, {}, 0);
  shot(400, bed, { lamp: 'hoehle' }, {}, 0);
  for (const [i, [u, o]] of [
    [0, 3],
    [4, 10],
    [-6, 16],
    [2, 22],
    [-3, 28],
    [5, 34],
  ].entries())
    shot(1000 + i * 50, frame.at(u!, o!), {
      animals: [{ id: 'olm', x: frame.at(u!, o!)[0] + 2, y: frame.at(u!, o!)[1] }],
    });
  shot(2000, frame.at(0, -3));
  shot(2050, frame.at(0, -7));
  shot(5000, bed);
  shot(5500, bed);
  shot(7000, bed, {}, { night: GROTTE.dark.night / 3 });
  const pale: MaskFx = { fade: {}, make: () => canvas, brightAt: true };
  caveMask(
    main,
    w,
    { width: 961, height: 601, now: 9000, reduced: true, cam: { x: bed[0], y: bed[1] } },
    P,
    lit(bed),
    pale,
  );
  return { lines: log.length, sum: fnv(log) };
}

describe('Dunkelmaske der Grotte: Abdruck vor und nach dem Umzug ins gemeinsame Modul (#234 P8)', () => {
  it('zeichnet Bild für Bild wie vorher (Seeds 1 und 28)', () => {
    expect([film(1), film(28)]).toEqual(ABDRUCK);
  });
});

/** Gemessen vor dem Umzug (main, 828b289) */
const ABDRUCK = [
  { lines: 8391, sum: '32bc5646' },
  { lines: 7877, sum: 'd566e12f' },
];
