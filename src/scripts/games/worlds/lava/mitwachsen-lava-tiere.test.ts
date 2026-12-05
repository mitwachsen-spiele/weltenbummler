// Die acht Tierarten der Lava-Welt (#96, Aufgabe 3 „Alle acht Tierarten“, Plan docs/games/lavawelt.md, Entwurf Teil C):
// Namen, Töne, Gangarten, Modelle (fein, Grundform als Umriss), Lieblingsorte, Treffen und Folgen, Leiste und Begegnung
// (Glitzi führt hin); wie die Tests der Tiere der Wolkenwelt. Gebaut nur mit dem Schalter (`tryLive('lava')`); ohne ihn
// haben die Tiere keine Wohnorte, die Welt des Kindes bleibt (mitwachsen-lava-live.test.ts). Ganze Welten: im tiefen
// Lauf Seeds 1–20.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ACTION_GOLD,
  REGIONS,
  SPECIES,
  animalId,
  regionAnimalList,
  speciesOf,
  type Point,
} from '../../../../data/games/mitwachsen';
import { LAVA_SPECIES, type LavaSpeciesId } from '../../../../data/games/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import {
  LAVA_ANIMAL_COLORS,
  LAVA_ANIMAL_FINE,
  LAVA_FINE_MODELS,
  LAVA_MODELS,
} from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { slots } from '../../mitwachsen-album';
import { addModels } from '../../mitwachsen-packs';
import { scatter } from '../../mitwachsen-scatter';
import { SIGHT_OF, goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type State } from '../../mitwachsen-state';
import { canStep, kesselPlace, standHeight } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, PACKS, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placeLava } from './mitwachsen-lava';
import { LAVA_IDS, MEET_SIGHTS, meetId, meetScore } from './mitwachsen-lava-tiere';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('lava');
  addModels(pack.models, {}, {}, pack.outlines); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const lavaRegion = REGIONS.find((r) => r.id === 'lava')!;
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/** Rot im Sinn des Plans („kein Rot“): kräftiger Rotanteil ohne Grün und Blau */
const red = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
  return r > 150 && g < 90 && b < 90;
};
/** Farbton in Grad (0 … 360) und Sättigung */
function hueSat(hex: string): [number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  if (d === 0) return [0, 0];
  const hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, d / (1 - Math.abs(max + min - 1))];
}

/** Lage einer Stelle des Grundrisses in der Welt eines Seeds */
const fieldOf = (seed: number, p: readonly [number, number]): Point =>
  (kesselPlace(seed, LAVA_PACK) as ReturnType<typeof placeLava>).at(...p);
/** Felder im Umkreis `r` (Chebyshev) um (x, y) */
const around = (x: number, y: number, r: number): Point[] =>
  Array.from({ length: (2 * r + 1) ** 2 }, (_, i) => [x - r + (i % (2 * r + 1)), y - r + Math.floor(i / (2 * r + 1))]);

describe('Die acht Tierarten der Lava-Welt', () => {
  it('Namen und Reihenfolge wie im Entwurf, je vier, nur in der Lava-Welt; Pünktchen zählt nicht mit', () => {
    expect(LAVA_IDS).toEqual([
      'wasserschwein',
      'guerteltier',
      'glutschnecke',
      'panda',
      'glutkueken',
      'badeaeffchen',
      'kiwi',
      'dino',
    ]);
    expect(LAVA_IDS.map((id) => LAVA_SPECIES[id].name)).toEqual([
      'Wasserschwein',
      'Gürteltier',
      'Glutschnecke',
      'Kleiner Panda',
      'Glutküken',
      'Badeäffchen',
      'Kiwi',
      'Langhals-Dino',
    ]);
    expect(lavaRegion.animals.map((a) => a.species)).toEqual(LAVA_IDS);
    expect(regionAnimalList(lavaRegion)).toHaveLength(32);
    expect(lavaRegion.animals.some((a) => a.species === 'salamander')).toBe(false);
    const names = Object.values(SPECIES).map((s) => s.name);
    for (const id of LAVA_IDS) {
      expect(SPECIES[id], id).toBe(LAVA_SPECIES[id]);
      for (const r of REGIONS.filter((g) => g.id !== 'lava'))
        expect(r.animals.some((a) => a.species === id)).toBe(false);
      expect(speciesOf(`lava:${id}:4`)).toBe(id);
      // keine Dopplung mit den anderen Welten, auch nicht im Namen
      expect(
        names.filter((n) => n === LAVA_SPECIES[id].name),
        id,
      ).toHaveLength(1);
    }
    expect(LAVA.animals.map((a) => a.species)).toEqual(LAVA_IDS);
  });

  it('Töne wie im Entwurf, pentatonisch; Gangarten', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const tone = (id: LavaSpeciesId) => LAVA_SPECIES[id].tone;
    expect(tone('wasserschwein').notes[0]).toBe(130.81); // tiefes C
    expect(tone('guerteltier').notes).toEqual([783.99, 392]); // „klick-klack“ in G
    expect(tone('glutschnecke').notes.at(-1)).toBe(880); // hoher, langer Ton A
    expect(tone('panda').notes).toEqual([1174.66, 1318.51]); // zwei Pfeiftöne D, E aufwärts
    expect(tone('glutkueken').notes).toEqual([1046.5, 1318.51, 1567.98, 1567.98]); // hohes C, E, G (das G lang)
    expect(tone('badeaeffchen').notes).toEqual([329.63, 392]); // „uuh-uuh“ E, G
    expect(tone('kiwi').notes).toEqual([783.99, 659.25]); // „Ki-wi!“ G abwärts zu E
    expect(tone('dino').notes).toEqual([220, 261.63]); // „mmmuh-hu“ A, C
    for (const id of LAVA_IDS)
      for (const f of tone(id).notes)
        expect(PENTA, `${id} ${f}`).toContain(((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12);
    expect(Object.fromEntries(LAVA_IDS.map((id) => [id, LAVA_SPECIES[id].gait]))).toEqual({
      wasserschwein: 'watscheln',
      guerteltier: 'huepfen',
      glutschnecke: 'robben',
      panda: 'huschen',
      glutkueken: 'huepfen',
      badeaeffchen: 'huepfen',
      kiwi: 'huschen',
      dino: 'watscheln',
    });
    // der Dino ist das größte Tier der Welt
    for (const id of LAVA_IDS.filter((x) => x !== 'dino'))
      expect(LAVA_SPECIES[id].scale).toBeLessThan(LAVA_SPECIES.dino.scale);
  });

  it('das Paket trägt die Modelle ein (fein, die Grundform als Umriss), samt Pünktchen', () => {
    for (const id of LAVA_IDS) {
      expect(SPECIES[id].parts, id).toBe(LAVA_FINE_MODELS[id]);
      expect(SPECIES[id].outline, id).toBe(LAVA_MODELS[id]);
      expect(LAVA_MODELS[id].length, id).toBeGreaterThan(8);
    }
    expect(Object.keys(pack.models ?? {})).toEqual([...LAVA_IDS, 'salamander']);
    expect(Object.keys(pack.outlines ?? {})).toEqual([...LAVA_IDS, 'salamander']);
  });
});

type Q = Part;
const lo = (q: Q) => [q[0], q[1], q[2]] as const;
const hi = (q: Q) => [q[0] + q[3], q[1] + q[4], q[2] + q[5]] as const;
const overlap = (a: Q, b: Q) => [0, 1, 2].map((i) => Math.min(hi(a)[i]!, hi(b)[i]!) - Math.max(lo(a)[i]!, lo(b)[i]!));
const shared = (a: Q, b: Q) => overlap(a, b).reduce((v, o) => v * Math.max(0, o), 1);
const touching = (a: Q, b: Q) => overlap(a, b).every((o) => o >= -1e-6);
const hull = (all: readonly Q[]) =>
  [0, 1, 2].map((i) => [Math.min(...all.map((p) => lo(p)[i]!)), Math.max(...all.map((p) => hi(p)[i]!))] as const);

describe('Feinheit und Farben der Tiere der Lava-Welt', () => {
  it('Zusatzteile in der Hülle (±0,05), stecken in nichts, berühren ihr Teil; Muster je Material; Grundform bleibt', () => {
    const bad: string[] = [];
    for (const id of LAVA_IDS) {
      const { extra, by } = LAVA_ANIMAL_FINE[id];
      const base = LAVA_MODELS[id];
      const fine = LAVA_FINE_MODELS[id];
      if (
        JSON.stringify(fine.slice(0, base.length).map((p) => p.slice(0, 7))) !==
        JSON.stringify(base.map((p) => p.slice(0, 7)))
      )
        bad.push(`${id}: Grundform geändert`);
      const added = fine.slice(base.length);
      if (added.length !== extra.length) bad.push(`${id}: Zusatzteile`);
      const h0 = hull(base);
      for (const p of added) {
        if (hull([p]).some(([a, b], i) => a < h0[i]![0] - 0.05 || b > h0[i]![1] + 0.05)) bad.push(`${id}: ragt heraus`);
        if (fine.some((q) => q !== p && shared(p, q) > 1e-9)) bad.push(`${id}: steckt in etwas ${JSON.stringify(p)}`);
        if (!base.some((q) => touching(p, q))) bad.push(`${id}: lose ${JSON.stringify(p)}`);
      }
      if (!fine.some((p) => p[9]?.skin && by[p[6]])) bad.push(`${id}: ohne Muster`);
    }
    expect(bad).toEqual([]);
  });

  it('kein Rot, kein Aktionsgold; Augen mit Glanzpunkt, nie leuchtend; Leuchten nur an der Spirale der Schnecke', () => {
    const bad: string[] = [];
    const golds = new Set<string>([ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light]);
    for (const id of LAVA_IDS) {
      const parts = LAVA_FINE_MODELS[id];
      for (const p of parts) {
        for (const c of [p[6], p[7]].filter((x): x is string => !!x)) {
          if (red(c)) bad.push(`${id}: Rot ${c}`);
          if (golds.has(c)) bad.push(`${id}: Gold ${c}`);
        }
        if (p[8] && p[9]?.halo) bad.push(`${id}: Auge leuchtet`);
        if (p[9]?.halo && (id !== 'glutschnecke' || p[6] !== LAVA_ANIMAL_COLORS.glow || !haloCompact(p[3], p[4], p[5])))
          bad.push(`${id}: Leuchten ${p[6]}`);
      }
      // große Augen mit Glanzpunkt (vier Flächen Auge, vier Glanzpunkte: `eyes`)
      if (parts.filter((p) => p[8] && p[6] === '#ffffff').length !== 4) bad.push(`${id}: Glanzpunkte`);
    }
    expect(bad).toEqual([]);
    expect(LAVA_FINE_MODELS.glutschnecke.filter((p) => p[9]?.halo)).toHaveLength(2); // die Spirale an beiden Seiten
  });

  it('jede Art auf einen Blick: Panda in Bernstein-Orange mit weißem Gesicht und Ringelschwanz, Dino nie Mint oder Türkis', () => {
    const colors = (id: LavaSpeciesId) => new Set(LAVA_MODELS[id].flatMap((p) => [p[6], p[7] ?? p[6]]));
    const C = LAVA_ANIMAL_COLORS;
    expect(colors('panda').has(C.cream) && colors('panda').has(C.ring)).toBe(true);
    const [hue] = hueSat(C.fur);
    expect(hue).toBeGreaterThan(18); // Orange, nicht Rot
    expect(hue).toBeLessThan(40);
    for (const c of colors('dino')) {
      const [h, s] = hueSat(c);
      expect(h >= 140 && h <= 200 && s > 0.2, `Dino ${c}`).toBe(false); // kein Verwandter von Glitzi
    }
    // das Küken hat einen Schopf aus drei runden Federkugeln, das Schwänzchen aus Bernsteinkügelchen
    expect(LAVA_MODELS.glutkueken.filter((p) => p[2] === 0.48)).toHaveLength(3);
    expect(LAVA_MODELS.glutkueken.filter((p) => p[6] === C.amber)).toHaveLength(2);
    // Gürteltier: vier Bänder in Basaltgrau, drei Fugen in Bernstein; das Kiwi braun, das Küken gelb
    expect(LAVA_MODELS.guerteltier.filter((p) => p[6] === C.band && p[4] === 0.28)).toHaveLength(4);
    expect(LAVA_MODELS.guerteltier.filter((p) => p[6] === C.amber)).toHaveLength(3);
    expect(colors('kiwi').has(C.chick)).toBe(false);
  });
});

/** Panda und Küken am großen Glutbaum auf dem Terrassenberg (Entwurf: in seinen Ästen, im Nest): was nicht stimmt */
function atNest(seed: number, w: ReturnType<typeof lavaWorld>, first: (id: LavaSpeciesId) => Point): string[] {
  const nest = fieldOf(seed, LAVA.nest);
  if (w.cell(...nest).deco !== 'glutbaum') return ['kein großer Glutbaum auf dem Terrassenberg'];
  return (['panda', 'glutkueken'] as const).flatMap((id) => {
    const [x, y] = first(id);
    const next = around(x, y, 2).some(([u, v]) => w.cell(u, v).deco === 'glutbaum');
    return next && Math.hypot(x - nest[0], y - nest[1]) <= 3 ? [] : [`${id} nicht am großen Glutbaum`];
  });
}

describe('Wohnorte, Lieblingsorte, Treffen', () => {
  it.each(SEEDS)(
    'Seed %i: alle 32 Tiere wohnen auf eigenen, zu Fuß erreichbaren Feldern der Lava-Welt, die ersten an ihrem Lieblingsort',
    (seed) => {
      const w = lavaWorld(seed);
      const reach = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(key)); // das Bett selbst ist fest
      const bad: string[] = [];
      const seen = new Set<string>();
      for (const { id } of regionAnimalList(lavaRegion)) {
        const at = w.spawns.get(id);
        if (!at) {
          bad.push(`${id}: kein Wohnort`);
          continue;
        }
        if (seen.has(key(at))) bad.push(`${id}: Feld doppelt`);
        seen.add(key(at));
        const c = w.cell(...at);
        if (w.realm(...at) !== 'lava' || c.solid || c.garden || c.ground === 'lava' || c.lane || !reach.has(key(at)))
          bad.push(`${id}: ${key(at)} ${c.ground}`);
      }
      const first = (id: LavaSpeciesId) => w.spawns.get(animalId('lava', id))!;
      const near = (id: LavaSpeciesId, deco: string) =>
        around(...first(id), 2).some(([x, y]) => w.cell(x, y).deco === deco);
      if (!near('wasserschwein', 'warmspring')) bad.push('Wasserschwein fern der Warmquelle');
      if (!near('badeaeffchen', 'stonebowl')) bad.push('Badeäffchen fern der Steinschale');
      if (!near('dino', 'lavamud')) bad.push('Dino fern vom Blubberschlamm');
      // Glutschnecke am Westufer des Sees, Kiwi im Farnhain (#125 Aufgabe 2: die Insel gehört dem Kochtopfberg)
      for (const id of ['glutschnecke', 'kiwi'] as const) {
        const [x, y] = fieldOf(seed, LAVA.animals.find((a) => a.species === id)!.at);
        if (Math.hypot(first(id)[0] - x, first(id)[1] - y) > 3) bad.push(`${id} fern von ihrem Lieblingsort`);
      }
      if (w.cell(...first('panda')).h < 4) bad.push('Panda nicht oben am Terrassenberg');
      if (w.cell(...first('glutkueken')).h < 3) bad.push('Glutküken nicht auf einer Terrasse');
      bad.push(...atNest(seed, w, first));
      const pillars = fieldOf(seed, LAVA.zones.saeulen.at); // seit #125 Basalt statt Sand: gezählt wird die Gegend
      if (
        Math.hypot(first('guerteltier')[0] - pillars[0], first('guerteltier')[1] - pillars[1]) >= LAVA.zones.saeulen.r
      )
        bad.push('Gürteltier nicht zwischen den Säulen');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 8)))(
    'Seed %i: jedes Tier lässt sich treffen: Hineinlaufen, dann ist es getroffen und folgt',
    (seed) => {
      const w = lavaWorld(seed);
      const s0 = { ...initialState(w, { openGates: [...OPEN] }), sleeping: false };
      const bad: string[] = [];
      for (const { id } of regionAnimalList(lavaRegion)) {
        const a = s0.animals.find((t) => t.id === id);
        if (!a) {
          bad.push(`${id} fehlt`);
          continue;
        }
        const from = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(([, [dx, dy]]) => {
          const [x, y] = [a.x - dx, a.y - dy];
          return standHeight(w, [], x, y) !== null && canStep(w, [], x, y, a.x, a.y);
        });
        if (!from) {
          bad.push(`${id}: kein Nachbarfeld`);
          continue;
        }
        const [dir, [dx, dy]] = from;
        const others = s0.animals.filter((t) => t.x !== a.x - dx || t.y !== a.y - dy);
        const s = step({ ...s0, animals: others, player: { x: a.x - dx, y: a.y - dy, dir } }, w, {
          type: 'move',
          dir,
        }).state;
        if (!s.met.includes(id)) bad.push(`${id}: nicht getroffen`);
        if (s.animals.find((t) => t.id === id)?.mode !== 'follow') bad.push(`${id}: folgt nicht`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 6), [1, 7]))(
    'Seed %i: Tiere laufen nie auf Lava; im Gänsemarsch am Saum entlang nur, wo die Figur ging',
    (seed) => {
      const w = lavaWorld(seed);
      const ids = regionAnimalList(lavaRegion).map((a) => a.id);
      let s: State = { ...initialState(w, { openGates: [...OPEN] }), sleeping: false };
      const bad: string[] = [];
      const check = (when: string) => {
        for (const a of s.animals)
          if (
            ids.includes(a.id) &&
            (standHeight(w, s.openGates, a.x, a.y) === null || w.cell(a.x, a.y).ground === 'lava')
          )
            bad.push(`${when}: ${a.id} auf ${a.x},${a.y}`);
      };
      // frei umher: 400 Takte
      for (let i = 0; i < 400; i++) s = step(s, w, { type: 'tick' }).state;
      check('frei');
      // alle acht ersten Tiere folgen, die Figur geht vom Südufer des Glutsees den Saum entlang (#125: keine Brücke mehr)
      const firsts = LAVA_IDS.map((id) => animalId('lava', id));
      s = {
        ...s,
        followers: firsts,
        animals: s.animals.map((a) => (firsts.includes(a.id) ? { ...a, mode: 'follow' } : a)),
      };
      const isle = fieldOf(seed, [LAVA.lake.at[0], LAVA.lake.at[1] - Math.ceil(LAVA.lake.ry)]); // Saum am Südufer
      const path: Point[] = [];
      const steps = new Set(reachable(w, [], isle).map(key));
      for (const a of s.animals) if (firsts.includes(a.id)) [a.x, a.y] = isle;
      s.player = { x: isle[0], y: isle[1], dir: 's' };
      const walked = new Set<string>([key(isle)]);
      // 60 Schritte: wohin es geht, ohne Rückweg, lieber auf dem Saum (neben Lava)
      for (let i = 0; i < 60; i++) {
        const options = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).filter(([, [dx, dy]]) => {
          const [x, y] = [s.player.x + dx, s.player.y + dy];
          return (
            steps.has(key([x, y])) && !walked.has(key([x, y])) && canStep(w, s.openGates, s.player.x, s.player.y, x, y)
          );
        });
        const rim = options.find(([, [dx, dy]]) =>
          around(s.player.x + dx, s.player.y + dy, 1).some(([x, y]) => w.cell(x, y).ground === 'lava'),
        );
        const pick = rim ?? options[0];
        if (!pick) break;
        const cmd: Cmd = { type: 'move', dir: pick[0], fresh: true };
        s = step(s, w, cmd).state;
        walked.add(key([s.player.x, s.player.y]));
        path.push([s.player.x, s.player.y]);
        for (const a of s.animals)
          if (
            firsts.includes(a.id) &&
            s.followers.includes(a.id) &&
            !walked.has(key([a.x, a.y])) &&
            key([a.x, a.y]) !== key(isle)
          )
            bad.push(`${a.id} neben dem Weg ${a.x},${a.y}`);
      }
      expect(path.length).toBeGreaterThan(10);
      check('Gänsemarsch');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne ihr Paket haben die Tiere der Lava-Welt keine Wohnorte und fehlen (noch nicht da)', () => {
    const w = worldOf(1, PACKS);
    expect([...w.spawns.keys()].filter((id) => id.startsWith('lava:'))).toEqual([]);
    expect(initialState(w, {}).animals.some((a) => a.id.startsWith('lava:'))).toBe(false);
  });
});

describe('Leiste und Begegnung', () => {
  it('die Leiste zeigt in der Lava-Welt genau ihre acht Arten; getroffen genügt zum Abhaken', () => {
    const w = lavaWorld(1);
    const s = { ...initialState(w, { openGates: [...OPEN] }), met: ['lava:kiwi', 'lava:panda:3'] };
    const groups = slots(s, 'lava');
    expect(groups).toHaveLength(1);
    const bar = groups[0]!;
    expect(bar.map((x) => x.species)).toEqual(LAVA_IDS);
    expect(bar.filter((x) => x.met).map((x) => x.species)).toEqual(['panda', 'kiwi']);
  });

  it('je Art eine Begegnung bei ihren Tieren, wo sie gerade sind, gefunden mit dem ersten getroffenen Tier, ohne Zeichen', () => {
    const w = lavaWorld(1);
    const s = initialState(w, { openGates: [...OPEN] });
    expect(MEET_SIGHTS.map((x) => x.id)).toEqual(LAVA_IDS.map(meetId));
    expect(pack.sights).toEqual(expect.arrayContaining([...MEET_SIGHTS]));
    for (const [i, sight] of MEET_SIGHTS.entries()) {
      const id = LAVA_IDS[i]!;
      const first = s.animals.find((a) => a.id === animalId('lava', id))!;
      expect(sight.cells(w, s)).toContainEqual([first.x, first.y]); // beim Tier, nicht auf seinem Tagesplatz (Nachtrag)
      expect(sight.roams).toBe(true);
      // ohne das Tier (noch nicht da): der Wohnort der Welt
      expect(sight.cells(w, { ...s, animals: [] })).toEqual([w.spawns.get(animalId('lava', id))]);
      expect(sight.done?.(s)).toBe(false);
      expect(sight.done?.({ ...s, met: [`lava:${id}:4`] })).toBe(true);
      expect(sight.done?.({ ...s, met: [`wolken:${id}`] })).toBe(false);
      expect(sight.marks?.(w, s)).toEqual([]);
      expect(sight.call(w, [3, 4])).toEqual({ type: 'meet', x: 3, y: 4, voice: id });
      expect(sight.color).not.toBe(ACTION_GOLD);
    }
    expect(SIGHT_OF.meet).toBeNull();
  });

  it.each([1, 7])(
    'Seed %i: an jedem neuen Morgen lockt die Begegnung beim ersten Tier der Art, nah an seinem Tagesplatz',
    (seed) => {
      const w = lavaWorld(seed);
      let moved = 0;
      for (const rng of [1, 2, 3, 4]) {
        const s = initialState(w, { openGates: [...OPEN] }, rng);
        let r = rng * 7919;
        scatter(s, w, () => (r = (r * 48271) % 2147483647) / 2147483647); // ein neuer Morgen
        for (const [i, sight] of MEET_SIGHTS.entries()) {
          const id = animalId('lava', LAVA_IDS[i]!);
          const a = s.animals.find((x) => x.id === id)!;
          expect(sight.cells(w, s), id).toContainEqual([a.x, a.y]); // beim Tier
          expect(Math.max(Math.abs(a.spawn[0] - a.x), Math.abs(a.spawn[1] - a.y)), id).toBeLessThanOrEqual(1);
          if (key(a.spawn) !== key(w.spawns.get(id)!)) moved++;
        }
      }
      expect(moved).toBeGreaterThan(0); // es wohnt nicht jeden Tag auf dem Feld der Welt
    },
  );

  it.each([1, 7])(
    'Seed %i: Glitzi führt vom Bett aus auch zu den Tieren; wer getroffen ist, lockt nicht mehr',
    (seed) => {
      const w = lavaWorld(seed);
      const bed = w.homes.lava.bed;
      const s = {
        ...initialState(w, { openGates: [...OPEN] }),
        sleeping: false,
        player: { x: bed[0], y: bed[1], dir: 's' as Dir },
      };
      const ids = goalsOf(s, w, sightsOf([LAVA_PACK])).map((g) => g.sight.id);
      expect(ids).toEqual(expect.arrayContaining(LAVA_IDS.map(meetId)));
      const met = { ...s, met: ['lava:wasserschwein', 'lava:dino:2'] };
      const left = goalsOf(met, w, sightsOf([LAVA_PACK])).map((g) => g.sight.id);
      expect(left).not.toContain(meetId('wasserschwein'));
      expect(left).not.toContain(meetId('dino'));
      expect(left).toContain(meetId('kiwi'));
    },
  );

  it('der Ruf: die eigene Stimme der Art, leise; die Ansicht spielt ihn', () => {
    for (const id of LAVA_IDS) {
      const score = meetScore(id);
      expect(score.map((t) => t[0])).toEqual([...LAVA_SPECIES[id].tone.notes]);
      for (const t of score) expect(t[3]).toBeLessThanOrEqual(0.05);
      expect(view.score?.({ type: 'meet', x: 0, y: 0, voice: id })).toEqual(score);
    }
    expect(meetScore('hase')).toEqual([]);
  });
});
