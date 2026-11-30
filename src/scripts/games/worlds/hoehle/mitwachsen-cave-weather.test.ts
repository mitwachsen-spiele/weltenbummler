// Wetter der Kristallgrotte (#67): Unter Tage gibt es kein Wetter. Die Grotte hat ihre eigene Reihe im Kern
// (`kindOf(…, 'hoehle')`): immer stille Höhlenluft, nie Wolken, Regen, Regenbogen, Schnee oder Wind, und ihre Tiere
// suchen nie Schutz. Regnet es auf der Lichtung, gehen deren Tiere unter den Riesenpilz, die Tiere der Grotte bleiben
// an ihren Plätzen – je Seed in allen Lagen der Grotte (gerade hinter dem Gang oder um eine Ecke, alle vier Drehungen).
import { describe, expect, it } from 'vitest';
import { initialState, regionAnimals, step, type Cmd, type State } from '../../mitwachsen-state';
import { BLOCK, kindOf, raining, sheltering, weatherLook } from '../../mitwachsen-weather';
import { HOEHLE_PACK, SAMPLE_SEEDS, seedRange, seedsFor, worldOf } from '../../test-worlds';

const TICK: Cmd = { type: 'tick' };
const CAVE = [HOEHLE_PACK];
/**
 * Lagen der Grotte: die Seeds, für die „Kristallgrotte: Lage“ alle vier Drehungen und die Grotte um die Ecke prüft
 * (mitwachsen-grotte.test.ts), auch im tiefen Lauf nur diese: Jeder baut eine ganze Welt und lässt sie laufen
 */
const LAGEN = [...SAMPLE_SEEDS, 26, 30];
const SEEDS = seedsFor(LAGEN, LAGEN);

describe('Wetter der Grotte', () => {
  it('nie Wetter: stille Höhlenluft zu jeder Zeit, auch wenn es auf der Lichtung regnet; nie Schutz suchen', () => {
    let wet = 0;
    for (const seed of seedsFor(seedRange(0, 499), seedRange(0, 99)))
      for (let day = 0; day < 4; day++)
        for (let b = 0; b < 12; b++) {
          expect(kindOf(seed, day, b, 'hoehle')).toBe('sun');
          expect(kindOf(seed, day, b, 'hoehle', false)).toBe('sun');
          wet += +raining(seed, day, b * BLOCK + 7);
          for (const t of [0, 120, 1500]) {
            const look = weatherLook(seed, day, b * BLOCK + t, 'hoehle');
            expect(look).toEqual({ cloud: 0, rain: 0, rainbow: 0, snow: 0, wind: 0, gust: 0, sparkle: 0 });
            expect(sheltering(seed, day, b * BLOCK + t, 'hoehle')).toBe(false);
          }
        }
    expect(wet).toBeGreaterThan(0); // auf der Lichtung hat es in der Zeit geregnet
  });

  it.each(SEEDS)('Seed %i: Regnet es auf der Lichtung, bleiben die Tiere der Grotte an ihren Plätzen', (seed) => {
    const w = worldOf(seed, CAVE);
    const garden = [...regionAnimals('lichtung'), ...regionAnimals('hoehle')].map((id) => ({
      id,
      species: id.split(':')[1] as 'hase',
    }));
    let b = 1;
    while (!raining(seed, 0, b * BLOCK)) b++;
    let s: State = { ...initialState(w, { garden, openGates: ['hoehle'] }), sleeping: false, dayStart: 0 };
    s = { ...s, tick: b * BLOCK };
    for (let i = 0; i < 200; i++) s = step(s, w, TICK, undefined, undefined, CAVE).state;
    const home = (realm: string) => s.animals.filter((a) => a.mode === 'home' && a.realm === realm);
    expect(home('hoehle').length).toBeGreaterThan(20);
    for (const a of home('hoehle'))
      expect(Math.abs(a.x - a.spawn[0]) + Math.abs(a.y - a.spawn[1]), a.id).toBeLessThanOrEqual(4);
    // zum Vergleich: Auf der Lichtung regnet es wirklich, ihre Tiere stehen unter dem Riesenpilz
    expect(home('lichtung').filter((a) => w.cell(a.x, a.y).roof).length).toBeGreaterThan(10);
  });
});
