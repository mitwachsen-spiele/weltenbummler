// Sonnenregen, kleiner Regenbogen und kleine Szenen der Wolkenwelt (#28, Plan docs/games/wolkenwelt.md, Lieferung 8):
// je Seed in allen vier Lagen (auch neben dem Gang) liegt das Gieß-Wölkchen am Wolkenbett, fern von Blasenring und
// Zahlensteinen, sein kleiner Regenbogen steht darüber; Tropfen fallen nur auf Wolkenboden der Wolkenwelt, nie auf
// Strecke und Schleife der Glitzerblase (samt Regenbogenring), Blasenring und Zahlensteine, keine bei reduzierter
// Bewegung und `calm`; die Tiere der Wiese gehen beim Sonnenregen unter das Regenbogendach und danach zurück; Töne
// („tipp-tipp“, „Hatschi!“ mit wachsendem Regenbogen) je Schauer einmal, leise, pentatonisch; im Wolkenbett gehen die
// Sterne am Dach an, „Gute Nacht, Sterne“ passt in die gute Nacht; „Halt dich gut fest!“ beim ersten Einsteigen in die
// Blase; Stimmen nur, wenn die Aufnahme da ist, Sätze wortgleich in der Doku; kein Gold, kein neues Spielstand-Format.
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { VOICES } from '../../../../data/games/worlds/wolken/mitwachsen-wolken-stimmen';
import { LINES } from '../../../../data/games/worlds/wolken/mitwachsen-wolken-saetze';
import { BEDTIME, bedtime } from '../../mitwachsen-bedtime';
import { initialState, regionAnimals, step, type Cmd, type State } from '../../mitwachsen-state';
import { BLOCK, SHOWER, kindOf, weatherLook } from '../../mitwachsen-weather';
import { createWorld, type World } from '../../mitwachsen-world';
import type { RideEvent } from '../../mitwachsen-pack-types';
import {
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  BAHN_PACK,
  WOLKEN_PACK,
  seedRange,
  seedsFor,
} from '../../test-worlds';
import { BLASE, blaseRoute, lanePath, stonesIn } from './mitwachsen-blase';
import { HOLD_ON, blaseFx } from './mitwachsen-blase-look';
import { dracheFx } from './mitwachsen-drache-look';
import { DRACHE } from './mitwachsen-drache';
import { wolkenField } from './mitwachsen-ferry';
import {
  BOW_SCORE,
  DRIP,
  DROPS,
  DRY,
  HEAR,
  SNEEZE_AT,
  STARS,
  STARS_SCORE,
  ShowerSound,
  dry,
  rainCloud,
  regenBodies,
  starsNight,
} from './mitwachsen-regen-look';

const RULES = [WOLKEN_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const AT = { now: 0, frac: 1, reduced: false, lit: false };
const GOLD = ['#ffd45a', '#f2b632', '#ffc83d'];
const PENTA = [0, 2, 4, 7, 9]; // Halbtöne über C
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Stichprobe und Welten neben dem Gang: alle vier Lagen (wie „Plätze (U6 #50)“) */
const PLACES = [...new Set([...seedsFor(seedRange(1, 40)), 48, 123, 147, 273, 6, 39, 5, 4])];

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

/** Erster Abschnitt eines Tages mit Sonnenregen in der Wolkenwelt */
const showerBlock = (seed: number, day = 0) => {
  let b = 1;
  while (kindOf(seed, day, b, 'wolken') !== 'shower') b++;
  return b;
};

/** Wach in der Wolkenwelt am Wolkenbett, `into` Takte in einem Abschnitt mit Sonnenregen; alle Wolken-Tiere zu Hause */
function inShower(w: World, into: number, garden = false): State {
  const s0 = initialState(w, {
    openGates: [...OPEN],
    position: [...w.homes.wolken.bed],
    ...(garden ? { garden: regionAnimals('wolken').map((id) => ({ id, species: id.split(':')[1] as 'hase' })) } : {}),
  });
  const s = step(s0, w, { type: 'move', dir: 's' }, undefined, undefined, RULES).state;
  return { ...s, sleeping: false, dayStart: 0, tick: showerBlock(w.seed, s.day) * BLOCK + into };
}

const semis = (hz: number) => ((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12;
const colorsOf = (parts: readonly Part[]) => parts.flatMap((p) => [p[6], p[7]]);

describe('Sonnenregen: Wetter der Wolkenwelt', () => {
  it('nur Sonne und Sonnenregen, nie graue Wolken, Regen, Schnee oder Wind; erster Abschnitt sonnig; etwa jeder vierte', () => {
    let showers = 0,
      all = 0;
    for (let seed = 1; seed <= 20; seed++)
      for (let day = 0; day < 10; day++) {
        expect(kindOf(seed, day, 0, 'wolken')).toBe('sun');
        for (let b = 1; b < 12; b++) {
          const kind = kindOf(seed, day, b, 'wolken');
          expect(['sun', 'shower']).toContain(kind);
          showers += +(kind === 'shower');
          all++;
          for (const t of [0, 100, SHOWER - 1, SHOWER + 100, BLOCK - 1]) {
            const look = weatherLook(seed, day, b * BLOCK + t, 'wolken');
            expect([look.cloud, look.rain, look.snow, look.wind, look.rainbow, look.sparkle]).toEqual([
              0, 0, 0, 0, 0, 0,
            ]);
          }
        }
      }
    expect(showers / all).toBeGreaterThan(0.18);
    expect(showers / all).toBeLessThan(0.32);
  });

  it('kurz: Tropfen nur in den ersten 45 s des Abschnitts, weich ein und aus, danach eine Minute der kleine Regenbogen', () => {
    const b = showerBlock(5);
    const at = (t: number) => weatherLook(5, 0, b * BLOCK + t, 'wolken');
    expect(at(0).shower).toBe(0);
    expect(at(100).shower).toBe(1);
    expect(at(SHOWER).shower).toBe(0);
    expect(at(SHOWER + 1000).shower).toBe(0);
    expect(at(100).bow).toBe(0);
    expect(at(SHOWER + 200).bow).toBe(1);
    expect(at(SHOWER + 700).bow).toBe(0);
    for (let t = 0; t < BLOCK; t += 7) {
      const l = at(t);
      for (const v of [l.shower!, l.bow!]) expect(v >= 0 && v <= 1).toBe(true);
    }
  });
});

describe('Sonnenregen: Lage in allen vier Lagen', () => {
  it.each(PLACES)(
    'Seed %i: Gieß-Wölkchen am Wolkenbett, fern von Ring und Zahlensteinen; Tropfen nie auf der Strecke der Blase',
    (seed) => {
      const w = worldFor(seed);
      const p = rainCloud(w);
      expect(p, 'Gieß-Wölkchen').not.toBeNull();
      expect(cheb(p!, w.homes.wolken.bed)).toBeLessThanOrEqual(8);
      const at = wolkenField(w)!;
      const route = blaseRoute(w);
      const blocked = [...lanePath().map(([u, o]) => at(u, o)), ...stonesIn(w), ...(route?.path ?? [])];
      // der kleine Regenbogen schwebt über dem Gieß-Wölkchen: nie über Schleife, Regenbogenring und Strecke der Blase,
      // nicht über Ring und Zahlensteinen (in Lage Nord liegt ein Zahlenstein gleich daneben, flach am Boden)
      for (const q of [...lanePath().map(([u, o]) => at(u, o)), ...(route?.path ?? [])])
        expect(cheb(p!, q), 'Gieß-Wölkchen fern der Blase').toBeGreaterThan(DRY);
      for (const q of stonesIn(w)) expect(cheb(p!, q), 'nicht auf einem Zahlenstein').toBeGreaterThan(0);
      expect(dry(w).size).toBeGreaterThan(lanePath().length);
      // Tropfen über viele Bilder, die Figur an verschiedenen Stellen rings um das Wolkenbett und den Ring
      const spots: Point[] = [w.homes.wolken.bed, ...(route ? [route.stops.home] : []), p!];
      for (const spot of spots) {
        const s = { ...inShower(w, 100), player: { x: spot[0], y: spot[1], dir: 's' as const } };
        for (let now = 0; now < 6000; now += 230) {
          const bodies = regenBodies(s, w, { ...AT, now }).filter((b) => b.id.startsWith('wolken:regen'));
          expect(bodies.length).toBeLessThanOrEqual(DROPS.count);
          for (const d of bodies) {
            const [x, y] = [Math.round(d.x), Math.round(d.y)];
            const c = w.cell(x, y);
            expect(c.ground, `${x},${y}`).toBe('cloud');
            expect(w.realm(x, y)).toBe('wolken');
            for (const q of blocked) expect(cheb([x, y], q), `Tropfen ${x},${y} an der Blase`).toBeGreaterThan(DRY - 1);
            expect(d.z).toBeGreaterThanOrEqual(c.h);
            expect(d.z).toBeLessThanOrEqual(c.h + DROPS.from);
          }
        }
      }
    },
  );
});

describe('Sonnenregen: Bild', () => {
  const w = worldFor(1);

  it('Tropfen rings um die Figur, einer von dreien funkelt; bei reduzierter Bewegung und `calm` keine', () => {
    const s = inShower(w, 100);
    const now = (n: number) => regenBodies(s, w, { ...AT, now: n }).filter((b) => b.id.startsWith('wolken:regen'));
    expect(Math.max(...[0, 400, 800, 1200].map((n) => now(n).length))).toBeGreaterThan(4);
    expect(now(0).some((b) => b.key === 'wolken:funkel')).toBe(true);
    for (const at of [
      { ...AT, reduced: true },
      { ...AT, calm: true },
    ])
      expect(regenBodies(s, w, at).filter((b) => b.id.startsWith('wolken:regen'))).toEqual([]);
    // die Tropfen fallen: etwas später tiefer (oder schon neu oben)
    const first = now(0)[0]!;
    const later = now(100).find((b) => b.id === first.id);
    if (later && later.x === first.x) expect(later.z).toBeLessThan(first.z);
  });

  it('ohne Sonnenregen, außerhalb der Wolkenwelt und vor dem Ende keine Tropfen und kein Regenbogen', () => {
    const sun = { ...inShower(w, 100), tick: BLOCK * 0 + 10 };
    expect(regenBodies(sun, w, AT)).toEqual([]);
    const away = { ...inShower(w, 100), player: { x: 0, y: 3, dir: 's' as const } };
    expect(w.realm(0, 3)).toBe('lichtung');
    expect(regenBodies(away, w, AT)).toEqual([]);
    expect(regenBodies(inShower(w, 100), w, AT).some((b) => b.id === 'wolken:bogen')).toBe(false);
  });

  it('nach dem Regen wächst über dem Gieß-Wölkchen Band für Band ein kleiner Regenbogen; es niest dabei Glitzer', () => {
    const p = rainCloud(w)!;
    const bow = (into: number, at = AT) => regenBodies(inShower(w, into), w, at).find((b) => b.id === 'wolken:bogen');
    const full = bow(SHOWER + 200)!;
    expect([full.x, full.y]).toEqual(p);
    expect(full.z).toBeGreaterThan(w.cell(...p).h + 1);
    expect(full.key).toBe('wolken:bogen:6');
    expect(new Set(colorsOf(full.parts)).size).toBe(6);
    const early = bow(SNEEZE_AT + 10)!;
    expect(Number(early.key.split(':')[2])).toBeLessThan(6);
    expect(bow(SNEEZE_AT + 10, { ...AT, reduced: true })!.key).toBe('wolken:bogen:6'); // gleich ganz
    expect(regenBodies(inShower(w, SNEEZE_AT + 5), w, AT).some((b) => b.id === 'wolken:niesen')).toBe(true);
    expect(
      regenBodies(inShower(w, SNEEZE_AT + 5), w, { ...AT, calm: true }).some((b) => b.id === 'wolken:niesen'),
    ).toBe(false);
    expect(bow(SHOWER + 900)).toBeUndefined();
  });

  it('kein Gold, kein Rot: Tropfen, Regenbogen, Puff und Sterne', () => {
    const asleep = { ...inShower(w, SNEEZE_AT + 5), sleeping: true };
    const parts = [
      ...regenBodies(inShower(w, 100), w, AT),
      ...regenBodies(inShower(w, SNEEZE_AT + 5), w, AT),
      ...regenBodies(asleep, w, { ...AT, reduced: true }),
    ].flatMap((b) => b.parts);
    expect(parts.length).toBeGreaterThan(0);
    for (const c of colorsOf(parts)) {
      expect(GOLD).not.toContain(c);
      expect(c).not.toBe('#e8504a');
    }
  });
});

describe('Sonnenregen: Tiere unter dem Regenbogendach', () => {
  it('regnet es, gehen die Tiere der Wolken-Wiese unter das Regenbogendach; danach zurück an ihre Plätze', () => {
    const w = worldFor(1);
    let s = inShower(w, 0, true);
    const home = () => s.animals.filter((a) => a.mode === 'home' && a.realm === 'wolken');
    expect(home().length).toBeGreaterThan(4);
    for (let i = 0; i < 300; i++) s = step(s, w, TICK, undefined, undefined, RULES).state;
    const under = home().filter((a) => w.cell(a.x, a.y).roof);
    expect(under.length).toBeGreaterThanOrEqual(Math.min(home().length, 14));
    for (let i = 0; i < 700; i++) s = step(s, w, TICK, undefined, undefined, RULES).state;
    for (const a of home())
      expect(Math.abs(a.x - a.spawn[0]) + Math.abs(a.y - a.spawn[1]), a.id).toBeLessThanOrEqual(4);
  });
});

describe('Sonnenregen: Töne', () => {
  const w = worldFor(1);
  const all = () => true;

  it('„tipp-tipp“ beim Beginn, „Hatschi!“ mit wachsendem Regenbogen am Ende, je Schauer einmal', () => {
    const sound = new ShowerSound();
    const bed = inShower(w, 30);
    expect(sound.take(w, bed, all)).toEqual(DRIP);
    expect(sound.take(w, { ...bed, tick: bed.tick + 50 }, all)).toEqual([]);
    const end = { ...bed, tick: bed.tick - 30 + SNEEZE_AT + 1 };
    const hatschi = sound.take(w, end, all);
    expect(hatschi.length).toBe(2 + BOW_SCORE.length);
    expect(sound.take(w, { ...end, tick: end.tick + 5 }, all)).toEqual([]);
    // weit weg vom Gieß-Wölkchen oder im Nebel: kein Hatschi
    const far = new ShowerSound();
    far.take(w, bed, all);
    expect(far.take(w, end, () => false)).toEqual([]);
    const p = rainCloud(w)!;
    expect(HEAR).toBeLessThan(20);
    expect(cheb(p, [bed.player.x, bed.player.y])).toBeLessThanOrEqual(HEAR);
    // auf der Lichtung: nichts
    expect(new ShowerSound().take(w, { ...bed, player: { x: 0, y: 3, dir: 's' } }, all)).toEqual([]);
  });

  it('leise und pentatonisch, leiser als die Tiere', () => {
    for (const [hz, , , gain] of [...DRIP, ...BOW_SCORE, ...STARS_SCORE, ...HOLD_ON]) {
      expect(PENTA, `${hz}`).toContain(semis(hz));
      expect(gain).toBeLessThanOrEqual(0.03);
    }
  });
});

describe('Kleine Szenen', () => {
  const w = worldFor(1);

  it('„Gute Nacht, Sterne“: im Wolkenbett gehen nacheinander die Sterne am Regenbogendach an, das Bett singt leise', () => {
    const asleep = { ...inShower(w, 1000), sleeping: true };
    const stars = (now: number, reduced = false) =>
      regenBodies(asleep, w, { ...AT, now, reduced }).filter((b) => b.id.startsWith('wolken:stern'));
    regenBodies({ ...asleep, sleeping: false }, w, AT); // wach: vergessen, wann sie einschlief
    expect(stars(1000)).toHaveLength(1);
    expect(stars(1000 + 5000)).toHaveLength(STARS);
    const { x0, x1, y1 } = w.homes.wolken.shelter;
    for (const b of stars(9000)) {
      expect(b.x).toBeGreaterThanOrEqual(x0);
      expect(b.x).toBeLessThanOrEqual(x1);
      expect(b.y).toBeCloseTo(y1 + 0.3);
      expect(b.parts.some((p) => p[9]?.halo)).toBe(true);
    }
    regenBodies({ ...asleep, sleeping: false }, w, AT);
    expect(stars(0, true)).toHaveLength(STARS);
    expect(regenBodies({ ...asleep, sleeping: false }, w, AT).some((b) => b.id.startsWith('wolken:stern'))).toBe(false);
    // die gute Nacht: nur im Wolkenbett, passt ganz hinein
    const night = starsNight(asleep, w)!;
    expect(night.score).toBe(STARS_SCORE);
    expect(bedtime([night]).tones).toHaveLength(STARS_SCORE.length);
    expect(Math.max(...STARS_SCORE.map((n) => n[1] + n[5]))).toBeLessThanOrEqual(BEDTIME.max);
    expect(starsNight({ ...asleep, sleeping: false }, w)).toBeUndefined();
    expect(starsNight({ ...asleep, player: { x: 0, y: 3, dir: 's' } }, w)).toBeUndefined();
  });

  it('„Halt dich gut fest!“ beim ersten Einsteigen in die Glitzerblase, danach nur noch „blubb“', () => {
    const e: RideEvent = { type: 'ride', what: 'board', id: BLASE, x: 0, y: 0 };
    const first = blaseFx(e, { packs: { fahrt: { blase: { stage: 'bereit' } } } })!;
    expect(first.score).toEqual(expect.arrayContaining([...HOLD_ON]));
    expect(first.voice).toBe(VOICES.festhalten);
    const again = blaseFx(e, { packs: { fahrt: { blase: { stage: 'bereit', gefahren: true } } } })!;
    expect(again.score).toHaveLength(1);
    expect(again.voice).toBeUndefined();
  });

  it('Glitzerfeuer: Stimmen „pfffff“ und „Hatschi“ nur, wenn es die Aufnahme gibt', () => {
    const at = (n: number) => dracheFx({ type: 'herald', what: 'glitter', id: DRACHE, x: 0, y: 0, n } as never)!;
    expect(at(1).voice).toBe(VOICES.pusten);
    expect(at(2).voice).toBe(VOICES.hatschi);
  });
});

describe('Stimmen der Wolkenwelt', () => {
  it('jede eingetragene Aufnahme liegt unter public/; jeder Satz wortgleich in der Doku', () => {
    for (const [id, url] of Object.entries(VOICES)) {
      expect(url, id).toBe(`/games/mitwachsen/stimme/wolken-${id}.m4a`);
      expect(existsSync(`public${url}`), url).toBe(true);
    }
    const doc = readFileSync('docs/games/wolkenwelt.md', 'utf8').replace(/\s+/g, ' ');
    for (const [id, text] of Object.entries(LINES)) expect(doc.includes(`„${text}“`), id).toBe(true);
  });
});
