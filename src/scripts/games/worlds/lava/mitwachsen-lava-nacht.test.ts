// Gute Nacht in der Lava-Welt (#96, Aufgabe 10, Plan docs/games/lavawelt.md): nur im Kachelofen-Bett; die Tiere je Art
// ganz leise, Pünktchens Punkte gehen fünf, vier, drei, zwei, eins aus mit fünf Tönen abwärts (die Ziffer zählt mit),
// der letzte große blasse Ring des Kochtopfbergs, „klapp“ des Stapftopfs als letzter Ton und danach sein Deckel zu;
// zusammen in der Zeit der guten Nacht (`BEDTIME`); bei reduzierter Bewegung ein ruhiges Bild ohne Wechsel; kein Rot.
// Der Satz zum Vorlesen wortgleich in der Doku. Nur mit dem Schalter (`tryLive('lava')`).
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAVA_SPECIES } from '../../../../data/games/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA_LINES, LAVA_VOICES } from '../../../../data/games/worlds/lava/mitwachsen-lava-saetze';
import { DOT, DOT_OUT, curledParts } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { LAVA_CURLED, LAVA_FINE_MODELS } from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { BEDTIME, bedtime } from '../../mitwachsen-bedtime';
import type { RideAt } from '../../mitwachsen-ride-view';
import { curledOf } from '../../mitwachsen-roost';
import { initialState, step, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, worldOf } from '../../test-worlds';
import { yardOf } from './mitwachsen-lava';
import {
  KLAPP,
  NIGHT,
  NIGHT_ID,
  bigRingParts,
  countAt,
  dotsLit,
  lavaNight,
  LAKE_DREAM,
  NIGHT_VOICES,
  nightBodies,
  nightScore,
  sleepers,
} from './mitwachsen-lava-nacht-look';
import { TOPF_ID, topfBodies } from './mitwachsen-topf-look';
import { view } from './view-2d';
import { addModels } from '../../mitwachsen-packs';
import { pack } from '.';

beforeAll(() => {
  tryLive('lava');
  addModels({}, {}, {}, {}, {}, pack.curls); // wie im Spiel, wenn das Paket ankommt: eingerollt im Schlaf
});
afterAll(() => tryLive('lava', false));

const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
/** Im Kachelofen-Bett eingeschlafen, vor `secs` s (Takte zu 0,1 s), mit diesen Arten zu Hause */
function asleep(w: World, secs: number, species: (keyof typeof LAVA_SPECIES)[] = []): State {
  const s = initialState(w);
  const [x, y] = w.homes.lava.bed;
  return {
    ...s,
    sleeping: true,
    openGates: [...s.openGates, 'lava'],
    player: { ...s.player, x, y },
    tick: 5000,
    sleptAt: 5000 - Math.round(secs * 10),
    garden: species.map((sp, i) => ({ id: `lava:${sp}:${i}`, species: sp })),
  };
}
const reddish = (hex: string) => {
  const [r, g] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16)];
  return r > 150 && g < 0.45 * r;
};
const colors = (ps: readonly Part[]) => ps.flatMap((p) => [p[6], p[7] ?? p[6]]);

describe('Gute Nacht in der Lava-Welt: wann und wie lange', () => {
  it('nur im Kachelofen-Bett (unter der Kennung des Stapftopfs), wach oder anderswo nicht', () => {
    const w = lavaWorld(1);
    expect(lavaNight(asleep(w, 0), w)?.id).toBe(NIGHT_ID);
    expect(lavaNight({ ...asleep(w, 0), sleeping: false }, w)).toBeUndefined();
    const [lx, ly] = w.homes.lichtung.bed;
    const lichtung = { ...asleep(w, 0), player: { ...asleep(w, 0).player, x: lx, y: ly } };
    expect(lavaNight(lichtung, w)).toBeUndefined();
    expect(view.goodNight!(asleep(w, 0), w)?.id).toBe(NIGHT_ID);
  });

  it('die Töne: je schlafendes Tier einer ganz leise (höchstens acht), fünf abwärts, „klapp“ zuletzt; alles in der Zeit', () => {
    const w = lavaWorld(1);
    const s = asleep(w, 0);
    const sleeping = sleepers(s, w);
    expect(sleeping.length).toBeGreaterThan(NIGHT_VOICES); // alle Tiere der Lava-Welt laufen dort umher
    const score = nightScore(s, w);
    const animals = score.filter((n) => n[5] < NIGHT.dots);
    expect(animals).toHaveLength(NIGHT_VOICES); // je Tier einer, die nächsten am Bett
    expect(animals.map((n) => n[0])).toEqual(
      sleeping.slice(0, NIGHT_VOICES).map((a) => LAVA_SPECIES[a.species as keyof typeof LAVA_SPECIES].tone.notes[0]),
    );
    expect(animals.every((n) => n[3] <= 0.02)).toBe(true); // ganz leise
    // zwei Tiere: zwei Töne, auch von derselben Art
    expect(nightScore({ animals: sleeping.slice(0, 2) }, w).filter((n) => n[5] < NIGHT.dots)).toHaveLength(2);
    const down = score.filter((n) => n[5] >= NIGHT.dots && n[5] < NIGHT.ring).map((n) => n[0]);
    expect(down).toHaveLength(5);
    for (let i = 1; i < 5; i++) expect(down[i]!).toBeLessThan(down[i - 1]!);
    const last = Math.max(...score.map((n) => n[5]));
    expect(score.filter((n) => n[5] >= NIGHT.lid).map((n) => n[0])).toEqual(KLAPP.map((k) => k[0]));
    expect(last).toBeGreaterThanOrEqual(NIGHT.lid);
    expect(Math.max(...score.map((n) => n[5] + n[1]))).toBeLessThanOrEqual(BEDTIME.max);
    // die Spielseite nimmt alle Töne in den Plan, danach ist der Stapftopf „aus“ (sein Deckel zu)
    const plan = bedtime([{ id: NIGHT_ID, score }]);
    expect(plan.tones).toHaveLength(score.length);
    expect(plan.off[NIGHT_ID]).toBeGreaterThan(BEDTIME.from + NIGHT.lid);
    // ohne Tiere: nur Punkte, Ring und Deckel
    expect(nightScore({ animals: [] }, w).filter((n) => n[5] < NIGHT.dots)).toEqual([]);
  });

  it('fünf, vier, drei, zwei, eins: je Ton abwärts geht ein Punkt aus, die Ziffer zählt mit', () => {
    const at = (k: number) => NIGHT.dots + k * NIGHT.gap + 0.05;
    expect(dotsLit(0, false)).toBe(5);
    expect([0, 1, 2, 3, 4].map((k) => dotsLit(at(k), false))).toEqual([4, 3, 2, 1, 0]);
    expect([0, 1, 2, 3, 4].map((k) => countAt(at(k), false))).toEqual([5, 4, 3, 2, 1]);
    expect(countAt(0, false)).toBeUndefined();
    expect(countAt(NIGHT.lid, false)).toBeUndefined();
    // reduzierte Bewegung: gleich das ruhige Bild, keine Ziffer
    expect(dotsLit(0, true)).toBe(0);
    expect(countAt(at(2), true)).toBeUndefined();
  });
});

describe('Gute Nacht in der Lava-Welt: Bild', () => {
  it('Pünktchen eingerollt auf seinem warmen Stein links neben dem Bett, Punkte gehen aus; Ziffer, Steine, letzter Ring', () => {
    const w = lavaWorld(1);
    const warm = yardOf(w.homes.lava.bed).warm;
    const body = (secs: number, reduced = false) => nightBodies(asleep(w, BEDTIME.from + secs), w, { ...AT, reduced });
    const start = body(0.5);
    const punkt = start.find((b) => b.id === 'lava:punkt:nacht')!;
    expect([punkt.x, punkt.y]).toEqual(warm);
    expect(punkt.key).toBe('lava:punkt:nacht:5');
    expect(body(NIGHT.dots + 2 * NIGHT.gap + 0.05).find((b) => b.id === 'lava:punkt:nacht')!.key).toBe(
      'lava:punkt:nacht:2',
    );
    expect(body(NIGHT.dots + 0.05).find((b) => b.id === 'lava:zaehlt')?.key).toBe('lava:zaehlt:5');
    expect(start.some((b) => b.id === 'lava:letzter-ring')).toBe(false);
    const ring = body(NIGHT.ring + 0.5).find((b) => b.id === 'lava:letzter-ring')!;
    expect(ring.sheer).toBe(true);
    expect(body(NIGHT.ring + NIGHT.rise + 0.1).some((b) => b.id === 'lava:letzter-ring')).toBe(false);
    // ruhiges Bild: Punkte aus, kein Ring, keine Ziffer
    const calm = body(NIGHT.ring + 0.5, true);
    expect(calm.find((b) => b.id === 'lava:punkt:nacht')!.key).toBe('lava:punkt:nacht:0');
    expect(calm.some((b) => b.id === 'lava:letzter-ring' || b.id === 'lava:zaehlt')).toBe(false);
    // wach: nichts
    expect(nightBodies({ ...asleep(w, 3), sleeping: false }, w, AT)).toEqual([]);
  });

  it('jedes Tier, das in der Lava-Welt schläft, liegt eingerollt auf einem warmen Stein: zu Hause und frei unterwegs', () => {
    const w = lavaWorld(1);
    const s = asleep(w, 3);
    const [bx, by] = w.homes.lava.bed;
    const spot = [bx + 2, by + 2] as const;
    expect(w.cell(...spot).garden).toBe(true);
    const base = s.animals.find((a) => a.species === 'bimsschaefchen')!;
    const home = { ...base, id: 'lava:bimsschaefchen:9', x: spot[0], y: spot[1], mode: 'home' as const };
    const wander = s.animals.find((a) => a.species === 'guerteltier' && a.mode === 'wander')!;
    const follow = { ...base, id: 'lava:bimsschaefchen:8', x: bx + 3, y: by, mode: 'follow' as const };
    const night = { ...s, animals: [home, wander, follow] };
    const stones = nightBodies(night, w, AT).filter((b) => b.key === 'lava:schlafstein');
    expect(stones.map((b) => [b.x, b.y])).toEqual(
      expect.arrayContaining([
        [home.x, home.y],
        [wander.x, wander.y],
      ]),
    );
    expect(stones).toHaveLength(2); // wer noch folgt (gleich nach dem Einschlafen nie), bekommt keinen
    // eingerollt: das Modell der Art flach geduckt, Augen zu; die Ansichten zeigen es (`curledOf`)
    expect(curledOf(night, w, home)).toBe(LAVA_CURLED.bimsschaefchen);
    expect(curledOf(night, w, wander)).toBe(LAVA_CURLED.guerteltier);
    expect(curledOf(night, w, follow)).toBeUndefined();
    expect(curledOf({ ...night, sleeping: false }, w, home)).toBeUndefined();
    const top = (ps: readonly Part[]) => Math.max(...ps.map((p) => p[2] + p[5]));
    for (const sp of Object.keys(LAVA_SPECIES) as (keyof typeof LAVA_SPECIES)[]) {
      expect(top(LAVA_CURLED[sp])).toBeLessThan(top(LAVA_FINE_MODELS[sp]) * 0.7);
      expect(LAVA_CURLED[sp].filter((p) => p[6] === '#ffffff' && p[8] && p[3] * p[4] * p[5] < 0.001)).toEqual([]);
    }
  });

  it('wer der Figur folgt, geht beim Einschlafen im Kachelofen-Bett heim und liegt dort eingerollt auf einem Stein', () => {
    const w = lavaWorld(1);
    const [bx, by] = w.homes.lava.bed;
    const s0 = initialState(w, { openGates: ['lava'], position: [bx, by] });
    const woke = { ...s0, sleeping: false, wokeAt: -1000, tick: 5000 };
    const spot = w.homes.lava.wake.find(([x, y]) => standHeight(w, woke.openGates, x, y) !== null)!;
    const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => spot[0] + dx === bx && spot[1] + dy === by,
    )![0];
    const a = woke.animals.find((x) => x.id.startsWith('lava:') && x.mode === 'wander')!;
    const follower = { ...a, mode: 'follow' as const, x: spot[0] + 1, y: spot[1] };
    const awake: State = {
      ...woke,
      player: { x: spot[0], y: spot[1], dir },
      animals: woke.animals.map((x) => (x.id === a.id ? follower : x)),
      followers: [a.id],
    };
    const night = step(awake, w, { type: 'action' }).state;
    expect(night.sleeping).toBe(true);
    const home = night.animals.find((x) => x.id === a.id)!;
    expect(home.mode).toBe('wander'); // heim an seinen Platz
    const [sx, sy] = a.spawn ?? w.spawns.get(a.id)!;
    expect(Math.hypot(home.x - sx, home.y - sy)).toBeLessThanOrEqual(3); // an seinem Platz des Tages
    expect(night.followers).toEqual([]);
    expect(w.realm(home.x, home.y)).toBe('lava');
    expect(curledOf(night, w, home)).toBe(LAVA_CURLED[a.species as keyof typeof LAVA_SPECIES]);
    const stones = nightBodies(night, w, AT).filter((b) => b.id === `lava:schlafstein:${a.id}`);
    expect(stones.map((b) => [b.x, b.y])).toEqual([[home.x, home.y]]);
    const voices = nightScore(night, w).filter((n) => n[5] < NIGHT.dots);
    expect(voices.length).toBe(Math.min(NIGHT_VOICES, sleepers(night, w).length));
    expect(sleepers(night, w).map((x) => x.id)).toContain(a.id);
  });

  it('Blick auf den Glutsee: ein ruhiges Schlafbild über dem Bett, solange die Figur dort schläft; kein Rot', () => {
    const w = lavaWorld(1);
    const [bx, by] = w.homes.lava.bed;
    for (const reduced of [false, true])
      for (const secs of [0, 1, BEDTIME.from + NIGHT.lid, 30]) {
        const dream = nightBodies(asleep(w, secs), w, { ...AT, reduced }).find((b) => b.id === 'lava:seebild')!;
        expect(dream).toMatchObject({ x: bx, y: by, key: 'lava:seebild', parts: LAKE_DREAM });
        expect(dream.z).toBe(w.cell(bx, by).h);
      }
    expect(colors(LAKE_DREAM).filter((c) => c && reddish(c))).toEqual([]);
    expect(colors(LAKE_DREAM)).toEqual(expect.arrayContaining([C.cool.orange, C.berg.top, C.steam.white])); // Berg im See (#125)
    expect(Math.min(...LAKE_DREAM.map((p) => p[2]))).toBeGreaterThan(0.8); // über Bett und Rückwand
    expect(nightBodies({ ...asleep(w, 3), sleeping: false }, w, AT)).toEqual([]);
  });

  it('Pünktchen eingerollt: so viele Punkte in Orange, wie leuchten, die anderen dunkel; kein Rot; der Ring blass', () => {
    for (let lit = 0; lit <= 5; lit++) {
      const parts = curledParts(lit);
      expect(parts.filter((p) => p[6] === DOT)).toHaveLength(lit);
      expect(parts.filter((p) => p[6] === DOT_OUT)).toHaveLength(5 - lit);
      expect(colors(parts).filter((c) => c && reddish(c))).toEqual([]);
    }
    for (let s = 1; s <= 4; s++) expect(new Set(colors(bigRingParts(s)))).toEqual(new Set(['#e8eef4']));
  });

  it('Deckel drauf: Nach der guten Nacht steht der Stapftopf mit geschlossenem Deckel am Kreis', () => {
    const w = lavaWorld(1);
    const s = { ...asleep(w, 8), sleeping: false };
    const pot = (asleepIds: readonly string[]) =>
      topfBodies(s, w, { ...AT, asleep: asleepIds as never }).find((b) => b.id === TOPF_ID)!;
    const open = pot([]);
    const shut = pot([NIGHT_ID]);
    expect(open.key.endsWith(':zu')).toBe(false);
    expect(shut.key.endsWith(':zu')).toBe(true);
    expect(shut.parts).not.toEqual(open.parts);
    // der geschlossene Deckel liegt flach oben auf dem Topf (nichts ragt höher als Knauf und Pfeife)
    expect(Math.max(...shut.parts.map((p) => p[2] + p[5]))).toBeLessThan(
      Math.max(...open.parts.map((p) => p[2] + p[5])),
    );
  });
});

describe('Gute Nacht in der Lava-Welt: Satz zum Vorlesen', () => {
  it('„Deckel drauf, gute Nacht, Lava-Welt.“ wortgleich in der Doku; noch keine Aufnahme', () => {
    expect(LAVA_LINES.deckel).toBe('Deckel drauf, gute Nacht, Lava-Welt.');
    const doc = readFileSync('docs/games/lavawelt.md', 'utf8').replace(/\s+/g, ' ');
    expect(doc).toContain(`„${LAVA_LINES.deckel}“`);
    expect(LAVA_VOICES).toEqual({});
  });
});
