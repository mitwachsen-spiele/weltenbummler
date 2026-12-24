// Wetter, Abend, Sternenhimmel und Gute Nacht der Wüstenwelt (#217 Aufgabe 12, Plan docs/games/wuestenwelt.md): die
// Wetterreihe `sand` im Kern (Sonne, sanfter Sandwind, weich, nie Regen oder Sturm, kein Schutzsuchen, die Palmwedel
// wiegen sich etwas mehr), das Bild in 2D und 3D (Körner und flache Schleier nur über freiem Sand, nie auf Wegen, auf
// dem Vorplatz und dem Eingang der Pyramide oder bei der Figur, klein und flach; bei reduzierter Bewegung und nachts
// keine), das Abendrot in Orange und Rosa, das leuchtende Zelt, der klare Sternenhimmel mit der Sternschnuppe, die gute
// Nacht im Zeltbett (ein Windhauch, leise, Pentatonik) und der eingerollte Fennek. Alles stumm bis auf den Windhauch; die
// zehn Minuten Stillstand im Zeltbett prüft mitwachsen-ruhe.test.ts. Bis Aufgabe 14 nur mit Schalter
// (`tryLive('sand')`); die Welt des Kindes prüft mitwachsen-sand-live.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import { ACTION_GOLD, GAME_COLORS } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { FENNEK_CURLED, SAND_FINE_MODELS } from '../../../../data/games/worlds/sand/mitwachsen-sand-models';
import { BEDTIME, bedtime } from '../../mitwachsen-bedtime';
import { SHOOTING, STARS, shootingAt, starsOf } from '../../mitwachsen-night-sky';
import { addModels } from '../../mitwachsen-packs';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { curledOf } from '../../mitwachsen-roost';
import { initialState, type State } from '../../mitwachsen-state';
import { BLOCK, FADE, kindOf, sheltering, weatherLook, windAt } from '../../mitwachsen-weather';
import type { Climate, World } from '../../mitwachsen-world';
import { SAND_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { HAUCH, SANDWIND, grainAt, nearFigure, openSand, sandSky, wispAt } from './mitwachsen-sand-wetter';
import {
  DUSK,
  DUSK_LOW,
  SAND_STARS,
  WETTER_COLORS,
  lanternAt,
  sandNight,
  wetterBodies,
} from './mitwachsen-sand-wetter-look';
import { SEGLER } from './mitwachsen-segler';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('sand');
  addModels(pack.models, pack.roosts, {}, pack.outlines, pack.curls); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('sand', false));

/** Seeds 1–20 im tiefen Lauf (alle Lagen der Wüste), sonst die üblichen */
const SEEDS = seedsFor(seedRange(1, 20));
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const AT: RideAt = { now: 50_000, frac: 1, reduced: false, lit: false };
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 60;
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const colorsOf = (parts: readonly Part[]) => parts.flatMap((p) => [p[6], p[7] ?? p[6]]);

/** Erster Abschnitt (ab 1) eines Tages mit diesem Wetter in der Wüste */
const blockOf = (seed: number, want: 'sun' | 'sandwind', day = 0) => {
  let b = 1;
  while (kindOf(seed, day, b, 'sand') !== want) b++;
  return b;
};

/** Ein Zustand mit der Figur auf (x, y) bzw. vor dem Zeltbett, `into` Takte in den Tag hinein, wach */
function at(w: World, into: number, p?: readonly [number, number], extra: Partial<State> = {}): State {
  const s = initialState(w);
  const [x, y] = p ?? [w.homes.sand.bed[0], w.homes.sand.bed[1] + 2];
  return { ...s, sleeping: false, player: { ...s.player, x, y }, tick: 10_000 + into, dayStart: 10_000, ...extra };
}
/** Mitten im ersten Sandwind des Tages */
const windy = (w: World) => blockOf(w.seed, 'sandwind') * BLOCK + FADE + 50;
const byKind = (bodies: readonly RideBody[], kind: string) => bodies.filter((b) => b.id.startsWith(`sand:${kind}:`));
/** Körner und Schleier über viele Bilder (alle 137 ms, 12 s lang) */
function frames(w: World, s: State, at: Partial<RideAt> = {}): RideBody[] {
  const out: RideBody[] = [];
  for (let now = 0; now < 12_000; now += 137)
    out.push(
      ...wetterBodies(s, w, { ...AT, ...at, now }).filter(
        (b) => b.id.startsWith('sand:korn:') || b.id.startsWith('sand:schleier:'),
      ),
    );
  return out;
}
/** Die goldene Pyramidenplatte (Aufgabe 11c) */
function plateOf(w: World): [number, number] {
  const [bx, by] = w.homes.sand.bed;
  for (let y = by - 120; y <= by + 120; y++)
    for (let x = bx - 120; x <= bx + 120; x++) if (w.cell(x, y).deco === 'pyramidenplatte') return [x, y];
  throw new Error('keine Platte');
}

describe('Wetterreihe der Wüste (Kern, Reihe `sand`)', () => {
  it('Sonne und sanfter Sandwind; jeder Tag beginnt mit Sonne; etwa 75 / 25 %; nie Regen, Wolken oder Sturm', () => {
    const kinds = new Map<string, number>();
    for (let seed = 1; seed <= 30; seed++)
      for (let day = 0; day < 4; day++) {
        expect(kindOf(seed, day, 0, 'sand')).toBe('sun');
        for (let b = 1; b <= 20; b++) {
          const k = kindOf(seed, day, b, 'sand');
          kinds.set(k, (kinds.get(k) ?? 0) + 1);
        }
      }
    expect([...kinds.keys()].sort()).toEqual(['sandwind', 'sun']);
    const n = 30 * 4 * 20;
    expect(kinds.get('sun')! / n).toBeGreaterThan(0.65);
    expect(kinds.get('sandwind')! / n).toBeGreaterThan(0.18);
  });

  it('die anderen Gegenden kennen keinen Sandwind, ihre Reihen bleiben', () => {
    for (let seed = 1; seed <= 20; seed++)
      for (let b = 0; b < 30; b++)
        for (const realm of ['lichtung', 'eis', 'wolken', 'hoehle', 'lava', 'wald'] as const) {
          expect(kindOf(seed, 0, b, realm)).not.toBe('sandwind');
          expect(weatherLook(seed, 0, b * BLOCK + 100, realm).sandwind).toBeUndefined();
        }
  });

  it('weich ein- und ausgeblendet, der Himmel bleibt hell, kein Regen; die Tiere suchen nie Schutz', () => {
    const seed = 2;
    const look = (t: number) => weatherLook(seed, 0, t, 'sand');
    const b = blockOf(seed, 'sandwind');
    expect(look(b * BLOCK + FADE).sandwind).toBe(1);
    if (kindOf(seed, 0, b - 1, 'sand') !== 'sandwind') expect(look(b * BLOCK).sandwind ?? 0).toBe(0);
    expect(look(b * BLOCK + FADE / 2).sandwind).toBeCloseTo(0.5, 1);
    for (let t = 0; t < 30 * BLOCK; t += 97) {
      const l = look(t);
      expect([l.cloud, l.rain, l.snow, l.wind, l.rainbow]).toEqual([0, 0, 0, 0, 0]);
      expect(sheltering(seed, 0, t, 'sand')).toBe(false);
    }
  });

  it('im Sandwind wiegen sich die Palmwedel etwas mehr, nie über 1', () => {
    const mood = { id: 'sand', strength: 1 } as unknown as Climate;
    const calm = weatherLook(2, 0, FADE, 'sand');
    const blow = weatherLook(2, 0, blockOf(2, 'sandwind') * BLOCK + FADE, 'sand');
    expect(windAt(mood, blow)).toBeGreaterThan(windAt(mood, calm) + 0.25);
    expect(windAt(mood, blow)).toBeLessThanOrEqual(1);
  });
});

describe('Bild: sanfter Sandwind (2D und 3D, `View2D.bodies`)', () => {
  it.each(SEEDS)(
    'Seed %i: Körner und Schleier nur über freiem Sand der Wüste, nie bei der Figur, klein und flach, höchstens 28 und 8',
    (seed) => {
      const w = sandWorld(seed);
      const s = at(w, windy(w));
      expect(sandSky(w, s)?.wind).toBe(1);
      let most = [0, 0];
      for (let now = 0; now < 12_000; now += 137) {
        const bodies = wetterBodies(s, w, { ...AT, now });
        const [grains, wisps] = [byKind(bodies, 'korn'), byKind(bodies, 'schleier')];
        most = [Math.max(most[0]!, grains.length), Math.max(most[1]!, wisps.length)];
        for (const b of [...grains, ...wisps]) {
          const [cx, cy] = [Math.round(b.x), Math.round(b.y)];
          expect(openSand(w, cx, cy), `${cx},${cy}`).toBe(true);
          const c = w.cell(cx, cy);
          expect([c.ground, c.deco, c.solid]).toEqual(['sand', null, false]); // kein Weg, kein Pflaster, kein Ding
          expect(nearFigure(cx, cy, s.player.x, s.player.y)).toBe(false);
          expect(b.foot).toBe(0);
          for (const p of b.parts) expect(Math.max(p[4], p[5])).toBeLessThanOrEqual(0.1); // schmal und niedrig
          for (const p of b.parts) expect(p[3]).toBeLessThanOrEqual(0.75); // kurz
        }
        for (const g of grains) {
          expect(g.z - w.cell(Math.round(g.x), Math.round(g.y)).h).toBeLessThanOrEqual(SANDWIND.hop + 0.01);
          // ein rundliches Klümpchen in einer Farbe (Review: kein heller Schaft mit dunkler Spitze, kein Streichholz)
          for (const p of g.parts) expect(Math.max(p[3], p[4], p[5])).toBeLessThanOrEqual(0.08);
          expect(new Set(colorsOf(g.parts))).toEqual(new Set([WETTER_COLORS.grain]));
          const xs = g.parts.flatMap((p) => [p[0], p[0] + p[3]]);
          expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(0.16); // nicht länger als zwei Körner
        }
        for (const v of wisps) {
          expect([v.sheer, v.veil]).toEqual([true, true]);
          for (const p of v.parts) expect(p[2] + p[5]).toBeLessThanOrEqual(0.04); // flach am Boden
        }
      }
      expect(most[0]).toBeGreaterThan(4); // man sieht den Wind …
      expect(most[0]).toBeLessThanOrEqual(SANDWIND.grains); // … aber nur ein paar Körner
      expect(most[1]).toBeLessThanOrEqual(SANDWIND.wisps);
    },
  );

  it.each(SEEDS)(
    'Seed %i: auf der Pyramidenplatte bleiben Platte, Treppe, Vorplatz und Eingang frei; auf dem Ringweg der Weg',
    (seed) => {
      const w = sandWorld(seed);
      const s = at(w, windy(w), plateOf(w));
      const cells = frames(w, s).map((b) => w.cell(Math.round(b.x), Math.round(b.y)));
      for (const c of cells) expect([c.ground, c.deco]).toEqual(['sand', null]);
      // auf dem Weg: kein Korn auf einem Feld des Wegs
      const [bx, by] = w.homes.sand.bed;
      let path: [number, number] | null = null;
      for (let r = 2; r < 40 && !path; r++)
        for (let dx = -r; dx <= r && !path; dx++)
          if (w.cell(bx + dx, by - r).ground === 'path' && w.realm(bx + dx, by - r) === 'sand')
            path = [bx + dx, by - r];
      if (path)
        for (const b of frames(w, at(w, windy(w), path)))
          expect(w.cell(Math.round(b.x), Math.round(b.y)).ground).toBe('sand');
    },
  );

  it('bei reduzierter Bewegung, mit „Kamera bewegen: aus“, nachts und ohne Wind keine Körner und Schleier', () => {
    const w = sandWorld(1);
    const s = at(w, windy(w));
    expect(frames(w, s).length).toBeGreaterThan(0);
    expect(frames(w, s, { reduced: true })).toEqual([]);
    expect(frames(w, s, { calm: true })).toEqual([]);
    expect(frames(w, s, { night: 1 })).toEqual([]);
    expect(sandSky(w, s, 0.3)!.wind).toBeCloseTo(0.5, 5); // abends legt er sich
    expect(frames(w, at(w, FADE + 50))).toEqual([]); // Sonne
  });

  it('außerhalb der Wüste nichts (auf der Lichtung, im Gang)', () => {
    const w = sandWorld(1);
    const s0 = initialState(w);
    const lichtung = at(w, windy(w), [s0.player.x, s0.player.y]);
    expect(w.realm(lichtung.player.x, lichtung.player.y)).not.toBe('sand');
    expect(sandSky(w, lichtung)).toBeNull();
    expect(wetterBodies(lichtung, w, { ...AT, lit: true })).toEqual([]);
  });

  it('Körner hüpfen weich mit dem Wind nach rechts, jede Runde woanders; die Schleier ebenso', () => {
    for (let i = 0; i < SANDWIND.grains; i++) {
      const a = grainAt(i, 10_000, 0, 0);
      const b = grainAt(i, 10_050, 0, 0);
      if (Math.abs(b.x - a.x) < 1) expect(b.x - a.x).toBeGreaterThanOrEqual(-0.02); // nach rechts, je Bild ein Stück
      expect(Math.abs(b.x - a.x) < 0.1 || b.fade < 0.2 || a.fade < 0.2).toBe(true);
      expect(a.lift).toBeGreaterThanOrEqual(0);
      expect(a.lift).toBeLessThanOrEqual(SANDWIND.hop);
    }
    for (let i = 0; i < SANDWIND.wisps; i++) {
      const a = wispAt(i, 10_000, 0, 0);
      const b = wispAt(i, 10_050, 0, 0);
      expect(Math.abs(b.x - a.x) < 0.1 || b.fade < 0.3 || a.fade < 0.3).toBe(true);
    }
  });

  it('Farben: Ocker und heller Sand, Laterne warm; kein Rot, kein Aktionsgold', () => {
    const w = sandWorld(1);
    const s = at(w, windy(w));
    const parts = [...frames(w, s), ...wetterBodies({ ...s, sleeping: true }, w, { ...AT, lit: true })].flatMap(
      (b) => b.parts,
    );
    for (const c of [...colorsOf(parts), WETTER_COLORS.lit, WETTER_COLORS.glow]) {
      expect(notRed(c), c).toBe(true);
      expect(c.toLowerCase(), c).not.toBe(ACTION_GOLD);
    }
  });
});

describe('Abend und Nacht', () => {
  it('Abendrot: oben Orange, unten Rosa, nicht der goldene Abend der Lichtung, kein Rot', () => {
    expect(view.dusk).toEqual(DUSK);
    expect(view.duskLow).toEqual(DUSK_LOW);
    expect(DUSK).not.toEqual(GAME_COLORS.evening);
    // Orange und Rosa, nie reines Rot: Grün mindestens 45 % vom Rot (wie der goldene Abend der Lichtung)
    for (const [r, g] of [DUSK, DUSK_LOW]) expect(g / r).toBeGreaterThanOrEqual(0.45);
    expect(DUSK[2]).toBeLessThan(DUSK[1]); // oben Orange …
    expect(DUSK_LOW[2]).toBeGreaterThan(DUSK_LOW[1]); // … unten Rosa (mehr Blau als Grün)
  });

  it('das Zelt leuchtet von innen: am Abend und die ganze Nacht, Laterne warm mit Halo hoch über dem Bett, Schein flach am Boden; am Tag nicht', () => {
    for (const seed of SEEDS) {
      const w = sandWorld(seed);
      const day = at(w, 100);
      const lamp = (s: State, a: Partial<RideAt>) =>
        wetterBodies(s, w, { ...AT, ...a }).find((b) => b.id === 'sand:zelt:licht');
      expect(lamp(day, {})).toBeUndefined();
      const lit = lamp(day, { lit: true });
      expect(lit?.glow).toBe(true);
      expect(lit!.parts.some((p) => p[9]?.halo)).toBe(true);
      const night = lamp(
        { ...day, sleeping: true, player: { ...day.player, x: w.homes.sand.bed[0], y: w.homes.sand.bed[1] } },
        {},
      );
      expect(night?.glow).toBe(true); // auch nach der guten Nacht
      // darunter ein weicher warmer Schein flach auf dem Zeltboden (Review: die kleine Laterne allein sah man kaum)
      const glowOf = (s: State, a: Partial<RideAt>) =>
        wetterBodies(s, w, { ...AT, ...a }).find((b) => b.id === 'sand:zelt:schein');
      expect(glowOf(day, {})).toBeUndefined();
      const glow = glowOf(day, { lit: true })!;
      expect([glow.sheer, glow.glow]).toEqual([true, true]);
      expect(glow.z - w.cell(...w.homes.sand.bed).h).toBeLessThan(0.05);
      for (const q of glow.parts) {
        expect(q[2] + q[5]).toBeLessThanOrEqual(0.03); // flach am Boden
        expect([q[6], q[9]?.halo]).toEqual([WETTER_COLORS.glow, true]); // warm, leuchtet
      }
      expect(glow.parts.reduce((a, q) => a + q[3] * q[4], 0)).toBeGreaterThan(1); // groß: über ein Feld
      // still: gleich bei reduzierter Bewegung und in jedem Bild
      expect(glowOf(day, { lit: true, now: 1 })).toEqual(glowOf(day, { lit: true, now: 7777, reduced: true }));
      // unter dem First, hinter dem Bett, weit über der Figur
      const p = lanternAt(w)!;
      const [bx, by] = w.homes.sand.bed;
      expect(p.z - w.cell(bx, by).h).toBeGreaterThan(0.8);
      expect(p.y).toBeLessThan(by);
      expect(Math.abs(p.x - bx)).toBeLessThanOrEqual(2);
    }
  });

  it('klarer Nachthimmel: viel mehr Sterne als anderswo (die 46 von überall darunter, wie sie waren), eine Sternschnuppe', () => {
    expect(view.stars).toEqual(SAND_STARS);
    expect(SAND_STARS.count).toBeGreaterThanOrEqual(2.5 * STARS);
    const stars = starsOf(SAND_STARS.count);
    // die ersten 46 wie vor Aufgabe 12 (so bleibt jede andere Welt, wie sie war)
    stars.slice(0, STARS).forEach((s, i) => {
      expect(s.x).toBe(((i * 7919) % 1000) / 1000);
      expect(s.y).toBeCloseTo((((i * 104729) % 1000) / 1000) * 0.7, 10);
      expect(s.big).toBe(i % 3 === 0);
    });
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(1);
      expect(s.y).toBeLessThan(0.7);
    }
    expect(new Set(stars.map((s) => `${s.x},${s.y}`)).size).toBe(stars.length); // kein Stern doppelt
  });

  it('die Sternschnuppe: einmal je Nacht, erst wenn die gute Nacht verklungen ist, kurz und weich, stumm', () => {
    expect(SHOOTING.from).toBeGreaterThanOrEqual((BEDTIME.from + BEDTIME.max) * 1000);
    expect(shootingAt(0)).toBeNull();
    expect(shootingAt(SHOOTING.from - 1)).toBeNull();
    const seen: number[] = [];
    for (let t = 0; t < 120_000; t += 50) if (shootingAt(t)) seen.push(t);
    expect(seen[0]).toBeGreaterThanOrEqual(SHOOTING.from);
    expect(seen.at(-1)! - seen[0]!).toBeLessThan(SHOOTING.ms); // ein Zug, danach nie wieder
    const mid = shootingAt(SHOOTING.from + SHOOTING.ms / 2)!;
    expect(mid.alpha).toBe(1);
    expect(mid.head[0]).toBeGreaterThan(mid.end[0]); // zieht nach rechts unten …
    expect(mid.head[1]).toBeLessThan(0.7); // … und bleibt oben am Himmel
    expect(shootingAt(SHOOTING.from + 10)!.alpha).toBeLessThan(0.2); // weich
  });
});

describe('Gute Nacht im Zeltbett', () => {
  /** Die Figur schläft im Zeltbett */
  const asleep = (w: World): State => ({ ...at(w, 100, w.homes.sand.bed), sleeping: true });

  it('einmal ein leiser Windhauch in den Palmwedeln (G4 → E4, darunter G3), Pentatonik, unter der Kennung des Seglers', () => {
    const w = sandWorld(1);
    const night = sandNight(asleep(w), w);
    expect(night).toEqual({ id: SEGLER, score: HAUCH });
    expect(view.goodNight!(asleep(w), w)).toEqual(night);
    expect(HAUCH).toHaveLength(2);
    for (const [f, len, wave, gain, slide] of HAUCH) {
      expect(penta(f)).toBe(true);
      expect(penta(f * slide)).toBe(true); // auch das Ziel des Gleitens
      expect(wave).toBe('sine');
      expect(gain).toBeLessThanOrEqual(0.025);
      expect(len).toBeLessThanOrEqual(1.2);
    }
    // passt in die gute Nacht, danach klingt nichts mehr
    const plan = bedtime([night!]);
    expect(plan.tones).toHaveLength(2);
    expect(plan.off[SEGLER]).toBeLessThanOrEqual(BEDTIME.from + BEDTIME.max);
  });

  it('wach, in einem anderen Bett oder außerhalb der Wüste kein Windhauch', () => {
    const w = sandWorld(1);
    expect(sandNight({ ...asleep(w), sleeping: false }, w)).toBeUndefined();
    const s0 = initialState(w);
    expect(sandNight({ ...s0, sleeping: true }, w)).toBeUndefined(); // im Bett der Lichtung
  });

  it('der Fennek rollt sich im Schlaf ein (Augen zu, flach), wach steht er; wer folgt, steht', () => {
    const w = sandWorld(1);
    const [bx, by] = w.homes.sand.bed;
    const fennek = { species: 'fennek' as const, mode: 'home', x: bx + 2, y: by + 1 };
    expect(curledOf(asleep(w), w, fennek)).toBe(FENNEK_CURLED);
    expect(curledOf({ ...asleep(w), sleeping: false }, w, fennek)).toBeUndefined();
    expect(curledOf(asleep(w), w, { ...fennek, mode: 'follow' })).toBeUndefined();
    expect(curledOf({ ...asleep(w), sleeping: false }, w, fennek, 1)).toBeUndefined(); // am Abend noch nicht
    // flacher als im Stand, ohne Glanzpunkt in den Augen; kein Rot, kein Aktionsgold
    const top = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));
    expect(top(FENNEK_CURLED)).toBeLessThan(top(SAND_FINE_MODELS.fennek) * 0.5);
    expect(FENNEK_CURLED.some((p) => p[6] === '#ffffff')).toBe(false);
    for (const c of colorsOf(FENNEK_CURLED)) {
      expect(notRed(c), c).toBe(true);
      expect(c.toLowerCase()).not.toBe(ACTION_GOLD);
    }
    // die anderen Arten schlafen wie gebaut im Stehen
    expect(pack.curls).toEqual({ fennek: FENNEK_CURLED });
  });
});
