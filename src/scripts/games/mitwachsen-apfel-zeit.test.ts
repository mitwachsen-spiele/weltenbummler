// Wann die Äpfel auf der Krone nachwachsen (#168 Aufgabe C3, mitwachsen-apfel-zeit.ts): 4 Minuten wache Spielzeit je
// Nest, eins nach dem anderen in der Reihenfolge des Pflückens, der Eintrag `packs.wald.aepfel` (lesen, Kaputtes, andere
// Felder bleiben) und dass ein Takt ohne leere Nester den Zustand der Pakete nicht anfasst.
import { describe, expect, it } from 'vitest';
import { APPLE_REGROW, aepfelOf, emptied, growApples, isEmptied } from './mitwachsen-apfel-zeit';

type Ev = { type: 'regrow'; x: number; y: number; apple: true };

/** `n` wache Takte; die Ereignisse mit dem Takt (1 …), an dem sie kamen */
function ticks(packs: Record<string, unknown>, n: number) {
  const s = { packs };
  const at: [number, Ev][] = [];
  for (let i = 1; i <= n; i++) growApples(s, { push: (e: Ev) => at.push([i, e]) });
  return { packs: s.packs, at };
}

describe('Äpfel: langsam nachwachsen (#168 C3)', () => {
  it('4 Minuten Spielzeit je Nest (2400 Takte zu 100 ms)', () => {
    expect(APPLE_REGROW).toBe(4 * 60 * 10);
  });

  it('ein Nest: leer bis zum Takt `APPLE_REGROW`, dann voll (Ereignis `regrow` mit `apple`), nicht früher', () => {
    const p = emptied({}, 3, -4);
    expect(isEmptied(p, 3, -4)).toBe(true);
    const before = ticks(p, APPLE_REGROW - 1);
    expect(before.at).toEqual([]);
    expect(isEmptied(before.packs, 3, -4)).toBe(true);
    const r = ticks(p, APPLE_REGROW + 500);
    expect(r.at).toEqual([[APPLE_REGROW, { type: 'regrow', x: 3, y: -4, apple: true }]]);
    expect(isEmptied(r.packs, 3, -4)).toBe(false);
  });

  it('eins nach dem anderen: drei Nester wachsen in der Reihenfolge des Pflückens, je volle `APPLE_REGROW` Takte nacheinander', () => {
    let p = emptied({}, 1, 1);
    p = ticks(p, 1000).packs; // das erste wächst schon eine Weile
    p = emptied(p, 2, 2);
    p = emptied(p, 3, 3);
    expect(aepfelOf(p)).toEqual({ leer: ['1,1', '2,2', '3,3'], wuchs: 1000 });
    const r = ticks(p, 4 * APPLE_REGROW);
    expect(r.at.map(([t, e]) => [t, `${e.x},${e.y}`])).toEqual([
      [APPLE_REGROW - 1000, '1,1'],
      [2 * APPLE_REGROW - 1000, '2,2'],
      [3 * APPLE_REGROW - 1000, '3,3'],
    ]);
    expect(aepfelOf(r.packs)).toEqual({ leer: [], wuchs: 0 });
  });

  it('wieder gepflückt, während andere warten: hinten anstellen; schon leer: nichts ändert sich; alleine: von vorn', () => {
    let p = emptied({}, 1, 1);
    p = emptied(p, 2, 2);
    expect(emptied(p, 1, 1)).toBe(p);
    const r = ticks(p, APPLE_REGROW);
    expect(aepfelOf(r.packs)).toEqual({ leer: ['2,2'], wuchs: 0 });
    const again = emptied(r.packs, 1, 1);
    expect(aepfelOf(again).leer).toEqual(['2,2', '1,1']);
    // war die Schlange leer, beginnt das neue Nest bei 0
    expect(aepfelOf(emptied(ticks(emptied({}, 5, 5), APPLE_REGROW).packs, 6, 6))).toEqual({ leer: ['6,6'], wuchs: 0 });
  });

  it('ohne leere Nester fasst ein Takt die Pakete nicht an (dasselbe Objekt, kein Speichern ohne Grund)', () => {
    const p = { eis: { x: 1 } };
    const s = { packs: p };
    growApples(s, { push: () => undefined });
    expect(s.packs).toBe(p);
    const done = ticks(emptied({}, 1, 1), APPLE_REGROW).packs;
    const s2 = { packs: done };
    growApples(s2, { push: () => undefined });
    expect(s2.packs).toBe(done);
  });

  it('Eintrag lesen: ohne, kaputt oder unbekannt alle voll; doppelte und kaputte Felder fallen weg, `wuchs` bleibt im Rahmen; andere Felder von `packs.wald` und andere Pakete bleiben', () => {
    expect(aepfelOf({})).toEqual({ leer: [], wuchs: 0 });
    expect(aepfelOf({ wald: 3 })).toEqual({ leer: [], wuchs: 0 });
    expect(aepfelOf({ wald: { aepfel: 'x' } })).toEqual({ leer: [], wuchs: 0 });
    expect(aepfelOf({ wald: { aepfel: { leer: 'x' } } })).toEqual({ leer: [], wuchs: 0 });
    expect(aepfelOf({ wald: { aepfel: { leer: ['1,2', 7, '1,2', 'a,b', '-3,4'], wuchs: 12.7 } } })).toEqual({
      leer: ['1,2', '-3,4'],
      wuchs: 12,
    });
    expect(aepfelOf({ wald: { aepfel: { leer: ['1,2'], wuchs: -5 } } }).wuchs).toBe(0);
    expect(aepfelOf({ wald: { aepfel: { leer: ['1,2'], wuchs: 1e9 } } }).wuchs).toBe(APPLE_REGROW - 1);
    expect(aepfelOf({ wald: { aepfel: { leer: ['1,2'], wuchs: 'x' } } }).wuchs).toBe(0);
    const p = emptied({ eis: { a: 1 }, wald: { specht: { stage: 'offen' }, bett: 'wald' } }, 4, 5);
    expect(p).toEqual({
      eis: { a: 1 },
      wald: { specht: { stage: 'offen' }, bett: 'wald', aepfel: { leer: ['4,5'], wuchs: 0 } },
    });
    // als JSON gespeichert und wieder gelesen: derselbe Stand
    expect(aepfelOf(JSON.parse(JSON.stringify(ticks(p, 77).packs)) as Record<string, unknown>)).toEqual({
      leer: ['4,5'],
      wuchs: 77,
    });
  });
});
