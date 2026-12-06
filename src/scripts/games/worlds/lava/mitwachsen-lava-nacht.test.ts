// Gute Nacht in der Lava-Welt (#96, Aufgabe 10, Plan docs/games/lavawelt.md): nur im Kachelofen-Bett; die Tiere je Art
// ganz leise, Pünktchens Punkte gehen fünf, vier, drei, zwei, eins aus mit fünf Tönen abwärts (die Ziffer zählt mit);
// seit #125 Aufgabe 6 alles am Bett: Der kleine Topf auf dem Kachelofen klappt zu („klapp“, ein einziger weicher Ton, der
// letzte), sein letzter kleiner Dampfring steigt stumm auf; danach steht das Topfboot mit geschlossenem Deckel am Steg;
// zusammen in der Zeit der guten Nacht (`BEDTIME`); bei reduzierter Bewegung ein ruhiges Bild ohne Wechsel; Rot nur
// in den Farben der Glut (seit #137), kein Aktionsgold.
// Die Sätze zum Vorlesen wortgleich in der Doku. Nur mit dem Schalter (`tryLive('lava')`).
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { LAVA_SPECIES } from '../../../../data/games/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA_LINES, LAVA_VOICES } from '../../../../data/games/worlds/lava/mitwachsen-lava-saetze';
import { NACHT_TOP, TOPF_COLORS, nachtTopfParts } from '../../../../data/games/worlds/lava/mitwachsen-topf-model';
import { DOT, DOT_OUT, curledParts } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { LAVA_CURLED, LAVA_FINE_MODELS } from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import { DIRS, LEVEL_H, TILE_D, TILE_W, type Dir, type Part } from '../../../../lib/games/front';
import { BEDTIME, bedtime } from '../../mitwachsen-bedtime';
import type { RideAt } from '../../mitwachsen-ride-view';
import { curledOf } from '../../mitwachsen-roost';
import { initialState, step, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, worldOf } from '../../test-worlds';
import { yardOf } from './mitwachsen-lava';
import {
  KLAPP,
  NACHT_POT_AT,
  NIGHT,
  NIGHT_ID,
  bedPotBodies,
  lastRingParts,
  lidShut,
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

  it('die Töne: je schlafendes Tier einer ganz leise (höchstens acht), fünf abwärts, ein weiches „klapp“ zuletzt; alles in der Zeit', () => {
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
    const down = score.filter((n) => n[5] >= NIGHT.dots && n[5] < NIGHT.lid).map((n) => n[0]);
    expect(down).toHaveLength(5);
    for (let i = 1; i < 5; i++) expect(down[i]!).toBeLessThan(down[i - 1]!);
    const last = Math.max(...score.map((n) => n[5]));
    expect(score.filter((n) => n[5] >= NIGHT.lid).map((n) => n[0])).toEqual(KLAPP.map((k) => k[0]));
    // „klapp“ ist ein einziger weicher Ton (kein heller Anschlag), der Ring danach stumm: nach den fünf Tönen genau einer
    expect(KLAPP).toHaveLength(1);
    expect(KLAPP[0]![2]).toBe('sine');
    expect(KLAPP[0]![3]).toBeLessThanOrEqual(0.035);
    expect(score.filter((n) => n[5] > NIGHT.dots + 4 * NIGHT.gap)).toHaveLength(1);
    expect(NIGHT.ring).toBeGreaterThan(NIGHT.lid); // erst zu, dann der Ring
    expect(last).toBeGreaterThanOrEqual(NIGHT.lid);
    expect(Math.max(...score.map((n) => n[5] + n[1]))).toBeLessThanOrEqual(BEDTIME.max);
    // die Spielseite nimmt alle Töne in den Plan, danach ist der Stapftopf „aus“ (sein Deckel zu)
    const plan = bedtime([{ id: NIGHT_ID, score }]);
    expect(plan.tones).toHaveLength(score.length);
    expect(plan.off[NIGHT_ID]).toBeGreaterThan(BEDTIME.from + NIGHT.lid);
    // ohne Tiere: nur Punkte und Deckel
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
  it('Pünktchen eingerollt auf seinem warmen Stein links neben dem Bett, Punkte gehen aus; Ziffer, letzter Ring über dem kleinen Topf', () => {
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
    expect(ring.sheer).toBeUndefined(); // ganz weiß, nicht durchscheinend
    // am Bett, nicht fern am Kochtopfberg: auf dem Feld des Betts, über dem kleinen Topf, und er steigt
    expect([ring.x, ring.y]).toEqual(w.homes.lava.bed);
    const mid = (ps: readonly Part[]) => {
      const f = ps.map((p) => p[0] + p[3] / 2);
      const r = ps.map((p) => p[1] + p[4] / 2);
      return [(Math.min(...f) + Math.max(...f)) / 2, (Math.min(...r) + Math.max(...r)) / 2];
    };
    expect(mid(ring.parts)[0]).toBeCloseTo(NACHT_POT_AT.f, 5);
    expect(mid(ring.parts)[1]).toBeCloseTo(NACHT_POT_AT.r, 5);
    const low = (ps: readonly Part[]) => Math.min(...ps.map((p) => p[2]));
    expect(low(lastRingParts(1))).toBeGreaterThan(NACHT_POT_AT.z + NACHT_TOP);
    for (let s = 2; s <= 4; s++) expect(low(lastRingParts(s))).toBeGreaterThan(low(lastRingParts(s - 1)));
    expect(body(NIGHT.ring + NIGHT.rise + 0.1).some((b) => b.id === 'lava:letzter-ring')).toBe(false);
    // ruhiges Bild: Punkte aus, kein Ring, keine Ziffer
    const calm = body(NIGHT.ring + 0.5, true);
    expect(calm.find((b) => b.id === 'lava:punkt:nacht')!.key).toBe('lava:punkt:nacht:0');
    expect(calm.some((b) => b.id === 'lava:letzter-ring' || b.id === 'lava:zaehlt')).toBe(false);
    // wach: nichts
    expect(nightBodies({ ...asleep(w, 3), sleeping: false }, w, AT)).toEqual([]);
  });

  it('man sieht, was am Bett passiert: kleiner Topf und letzter Ring liegen im Bild neben dem Schlafbild, nie in ihm', () => {
    const w = lavaWorld(1);
    // Rechteck eines Körpers mit Blick `s` im Bild (Ansicht von vorn, front.ts): „vorn“ geht nach unten, „rechts“ des
    // Körpers nach links im Bild, Höhe nach oben
    const rect = (ps: readonly Part[]) => {
      const xs = ps.flatMap(([, r, , , dr]) => [-(r + dr) * TILE_W, -r * TILE_W]);
      const ys = ps.flatMap(([f, , z, df, , dz]) => [f * TILE_D - (z + dz) * LEVEL_H, (f + df) * TILE_D - z * LEVEL_H]);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    };
    type Rect = ReturnType<typeof rect>;
    const apart = (a: Rect, b: Rect) => a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0;
    // die Wolke selbst: ihre beiden Quader mit dem Glutsee darin (ohne die drei Wölkchen, die vom Bett aufsteigen)
    const dream = rect(LAKE_DREAM.slice(3));
    const pot = (s: State) => bedPotBodies(s, w, AT)[0]!.parts;
    expect(apart(rect(pot({ ...asleep(w, 0), sleeping: false })), dream)).toBe(true);
    expect(apart(rect(pot(asleep(w, 30))), dream)).toBe(true);
    for (let s = 1; s <= 4; s++) {
      expect(apart(rect(lastRingParts(s)), dream)).toBe(true);
      expect(apart(rect(lastRingParts(s)), rect(LAKE_DREAM))).toBe(true); // auch nicht in den Wölkchen
      // der Ring steigt gerade über dem Topf auf: im Bild über ihm, nicht zur Seite
      const [ring, under] = [rect(lastRingParts(s)), rect(pot(asleep(w, 30)))];
      expect((ring.x0 + ring.x1) / 2).toBeCloseTo((under.x0 + under.x1) / 2, 5);
      expect(ring.y0).toBeLessThan(under.y0);
    }
    // der Ring ist dick genug, dass man ihn im Bild sieht (mindestens 3 Pixel je Leiste)
    for (let s = 1; s <= 4; s++)
      expect(Math.min(...lastRingParts(s).map((p) => Math.min(p[3], p[4])))).toBeGreaterThanOrEqual(3 / TILE_W);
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

  it('Blick auf den Glutsee: ein ruhiges Schlafbild über dem Bett, solange die Figur dort schläft; Lava in der Glut-Nacht', () => {
    const w = lavaWorld(1);
    const [bx, by] = w.homes.lava.bed;
    for (const reduced of [false, true])
      for (const secs of [0, 1, BEDTIME.from + NIGHT.lid, 30]) {
        const dream = nightBodies(asleep(w, secs), w, { ...AT, reduced }).find((b) => b.id === 'lava:seebild')!;
        expect(dream).toMatchObject({ x: bx, y: by, key: 'lava:seebild', parts: LAKE_DREAM });
        expect(dream.z).toBe(w.cell(bx, by).h);
      }
    // Rot nur in der Lava (seit #137 Aufgabe 3 Feuerfarben): in den Farben der Glut-Nacht
    for (const c of colors(LAKE_DREAM).filter((c) => c && reddish(c))) expect(Object.values(C.cool)).toContain(c);
    expect(colors(LAKE_DREAM)).toEqual(expect.arrayContaining([C.cool.orange, C.berg.top, C.steam.white])); // Berg im See (#125)
    expect(Math.min(...LAKE_DREAM.map((p) => p[2]))).toBeGreaterThan(0.8); // über Bett und Rückwand
    expect(nightBodies({ ...asleep(w, 3), sleeping: false }, w, AT)).toEqual([]);
  });

  it('Pünktchen eingerollt: so viele Punkte in Orange, wie leuchten, die anderen dunkel; kein Aktionsgold; der Ring blass', () => {
    for (let lit = 0; lit <= 5; lit++) {
      const parts = curledParts(lit);
      expect(parts.filter((p) => p[6] === DOT)).toHaveLength(lit);
      expect(parts.filter((p) => p[6] === DOT_OUT)).toHaveLength(5 - lit);
      expect(colors(parts)).not.toContain(ACTION_GOLD);
    }
    // der Ring weiß, nie grau
    for (let s = 1; s <= 4; s++) expect(new Set(colors(lastRingParts(s)))).toEqual(new Set(TOPF_COLORS.steam));
  });

  it('der kleine Topf auf dem Kachelofen-Bett: tags offen, zur guten Nacht beim „klapp“ zu, bis die Figur aufwacht', () => {
    const w = lavaWorld(1);
    const bed = w.homes.lava.bed;
    const pot = (s: State, reduced = false) => {
      const all = bedPotBodies(s, w, { ...AT, reduced });
      expect(all).toHaveLength(1);
      return all[0]!;
    };
    const day = pot({ ...asleep(w, 0), sleeping: false });
    expect([day.x, day.y, day.z]).toEqual([...bed, w.cell(...bed).h]);
    expect(day.key).toBe('lava:nachttopf:offen');
    expect(pot(asleep(w, BEDTIME.from + NIGHT.lid - 0.2)).key).toBe('lava:nachttopf:offen');
    expect(pot(asleep(w, BEDTIME.from + NIGHT.lid + 0.1)).key).toBe('lava:nachttopf:zu');
    expect(pot(asleep(w, 30)).key).toBe('lava:nachttopf:zu');
    expect(pot(asleep(w, 0), true).key).toBe('lava:nachttopf:zu'); // ruhiges Bild: gleich zu
    expect([lidShut(0, false), lidShut(NIGHT.lid, false), lidShut(0, true)]).toEqual([false, true, true]);
    // klein, oben auf der Kachelrückwand (hinten), am linken Ende im Bild; der Deckel zu ist niedriger als offen
    const top = (ps: readonly Part[]) => Math.max(...ps.map((p) => p[2] + p[5]));
    const [open, shut] = [nachtTopfParts(false), nachtTopfParts(true)];
    expect(top(shut)).toBeLessThan(top(open));
    expect(top(shut)).toBeCloseTo(NACHT_TOP, 5);
    for (const ps of [open, shut]) {
      // höchstens gut ein Viertel Feld breit und tief
      expect(Math.max(...ps.flatMap((p) => [Math.abs(p[0]), Math.abs(p[0] + p[3])]))).toBeLessThan(0.15);
      expect(Math.max(...ps.flatMap((p) => [Math.abs(p[1]), Math.abs(p[1] + p[4])]))).toBeLessThan(0.15);
      expect(colors(ps)).not.toContain(ACTION_GOLD);
    }
    expect(Math.min(...day.parts.map((p) => p[2]))).toBeCloseTo(NACHT_POT_AT.z, 5);
    expect(NACHT_POT_AT.f).toBeLessThan(-0.35);
    // ohne Lava-Welt kein Topf
    const bare = worldOf(1, [EIS_PACK]);
    expect(bedPotBodies(initialState(bare), bare, AT)).toEqual([]);
  });

  it('Deckel drauf: Nach der guten Nacht steht das Topfboot mit geschlossenem Deckel am Steg', () => {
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

describe('Lava-Welt: Sätze zum Vorlesen', () => {
  it('fünf Sätze wie in der Wolkenwelt, „Deckel drauf, gute Nacht, Lava-Welt.“ zuerst; wortgleich in der Doku; noch keine Aufnahme', () => {
    expect(LAVA_LINES.deckel).toBe('Deckel drauf, gute Nacht, Lava-Welt.');
    expect(Object.keys(LAVA_LINES)).toHaveLength(5);
    const doc = readFileSync('docs/games/lavawelt.md', 'utf8').replace(/\s+/g, ' ');
    for (const line of Object.values(LAVA_LINES)) {
      expect(doc).toContain(`„${line}“`);
      expect(line, line).not.toMatch(/Feuer|heiß|brennt|Gefahr|Flamme/i);
      expect(line.length, line).toBeLessThan(60); // kurz, gut 1 s gesprochen
    }
    expect(LAVA_VOICES).toEqual({});
  });
});
