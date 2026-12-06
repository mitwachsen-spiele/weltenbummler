// Die acht Feuerwesen der Lava-Welt (#96, Aufgabe 3 „Alle acht Tierarten“, Plan docs/games/lavawelt.md; seit #137
// Aufgabe 5 „Acht Feuerwesen“): Namen, Töne, Gangarten, Modelle (fein, Grundform als Umriss, Flammen), Lieblingsorte an
// ihren Orten, Treffen und Folgen, Leiste und Begegnung (Glitzi führt hin, die Wesen zeigen sich statt zu rufen); die
// Lavaschwimmer in mitwachsen-lava-schwimmer.test.ts; wie die Tests der Tiere der Wolkenwelt. Gebaut nur mit dem Schalter (`tryLive('lava')`); ohne ihn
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
import { LAVA_SPECIES, LAVA_SWIMMERS, type LavaSpeciesId } from '../../../../data/games/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import {
  LAVA_ANIMAL_COLORS,
  LAVA_ANIMAL_FINE,
  LAVA_CURLED,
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
import { LAND_IDS, LAVA_IDS, MEET_SIGHTS, meetId, meetScore } from './mitwachsen-lava-tiere';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('lava');
  addModels(pack.models, pack.roosts, {}, pack.outlines); // wie im Spiel, wenn das Paket ankommt (samt Ruhehaltung)
});
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const lavaRegion = REGIONS.find((r) => r.id === 'lava')!;
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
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

describe('Die acht Feuerwesen der Lava-Welt', () => {
  it('Namen und Reihenfolge wie in der Auswahl, je vier an Land, keins von den Lavaschwimmern; nur in der Lava-Welt; Pünktchen nicht', () => {
    expect(LAVA_IDS).toEqual([
      'phoenix',
      'feuersalamander',
      'lavawal',
      'glutseepferdchen',
      'flaemmchen',
      'glutqualle',
      'glutraupe',
      'glutdino',
    ]);
    expect(LAVA_IDS.map((id) => LAVA_SPECIES[id].name)).toEqual([
      'Phönix',
      'Feuersalamander',
      'Lavawal',
      'Glutseepferdchen',
      'Flämmchen',
      'Glutqualle',
      'Glutraupe',
      'Glutdino',
    ]);
    expect([...LAVA_SWIMMERS]).toEqual(['lavawal', 'glutseepferdchen']);
    expect(LAND_IDS).toEqual(LAVA_IDS.filter((id) => !(LAVA_SWIMMERS as readonly string[]).includes(id)));
    expect(lavaRegion.animals.map((a) => a.species)).toEqual(LAVA_IDS);
    expect(regionAnimalList(lavaRegion)).toHaveLength(24); // sechs Arten an Land zu je vier
    for (const id of LAVA_SWIMMERS)
      expect(
        regionAnimalList(lavaRegion).some((a) => a.species === id),
        id,
      ).toBe(false);
    expect(lavaRegion.animals.some((a) => a.species === 'salamander')).toBe(false);
    const names = Object.values(SPECIES).map((s) => s.name);
    for (const id of LAVA_IDS) {
      expect(SPECIES[id], id).toBe(LAVA_SPECIES[id]);
      for (const r of REGIONS.filter((g) => g.id !== 'lava'))
        expect(r.animals.some((a) => a.species === id)).toBe(false);
      expect(speciesOf(`lava:${id}:4`)).toBe(id);
      // keine Dopplung mit den anderen Welten, auch nicht im Namen; Pünktchen heißt anders
      expect(
        names.filter((n) => n === LAVA_SPECIES[id].name),
        id,
      ).toHaveLength(1);
    }
    expect(LAVA.animals.map((a) => a.species)).toEqual(LAVA_IDS);
    // die alten acht sind weg
    for (const old of ['wasserschwein', 'badeaeffchen', 'guerteltier', 'glutschnecke', 'glutklecks', 'dampfpuffchen'])
      expect(old in SPECIES, old).toBe(false);
  });

  it('Töne tief und weich, pentatonisch, unter C5; Gangarten verschieden verteilt, die Lavaschwimmer laufen nicht', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const tone = (id: LavaSpeciesId) => LAVA_SPECIES[id].tone;
    expect(tone('phoenix').notes).toEqual([440]); // „hu-uu“: A4 gleitet hinab …
    expect(tone('phoenix').slide).toBeLessThan(1); // … zu E4
    expect(tone('feuersalamander').notes).toEqual([220, 261.63]); // „rrr-lupp“ A3, C4
    expect(tone('lavawal').notes).toEqual([98]); // „fuuuh“: G2 gleitet hinauf …
    expect(98 * tone('lavawal').slide!).toBeCloseTo(130.81, 0); // … zu C3
    expect(tone('glutseepferdchen').notes).toEqual([329.63, 392]); // „plipp-plipp“ E4, G4
    expect(293.66 * tone('flaemmchen').slide!).toBeCloseTo(392, 0); // „wupp“ D4 hinauf zu G4
    expect(329.63 * tone('glutqualle').slide!).toBeCloseTo(261.63, 0); // „blubb-ooo“ E4 hinab zu C4
    expect(tone('glutraupe').notes).toEqual([196, 220]); // „mampf-mampf“ G3, A3
    expect(tone('glutdino').notes).toEqual([220, 261.63]); // „mmmuh-hu“ A3, C4
    for (const id of LAVA_IDS) {
      for (const f of tone(id).notes) {
        expect(PENTA, `${id} ${f}`).toContain(((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12);
        expect(f, `${id}: unter C5`).toBeLessThan(523.25);
      }
      expect(tone(id).gain ?? 0, id).toBeLessThanOrEqual(0.18); // weich
    }
    expect(Object.fromEntries(LAVA_IDS.map((id) => [id, LAVA_SPECIES[id].gait]))).toEqual({
      phoenix: 'flattern',
      feuersalamander: 'huschen',
      lavawal: undefined,
      glutseepferdchen: undefined,
      flaemmchen: 'huepfen',
      glutqualle: 'flattern',
      glutraupe: 'robben',
      glutdino: 'watscheln',
    });
    // der Lavawal ist das größte der acht
    for (const id of LAVA_IDS.filter((x) => x !== 'lavawal'))
      expect(LAVA_SPECIES[id].scale).toBeLessThan(LAVA_SPECIES.lavawal.scale);
  });

  it('das Paket trägt die Modelle ein (fein, die Grundform als Umriss), samt Pünktchen; niemand sitzt im Becken, nur der Feuersalamander liegt eingerollt auf dem Glutstern', () => {
    for (const id of LAVA_IDS) {
      expect(SPECIES[id].parts, id).toBe(LAVA_FINE_MODELS[id]);
      expect(SPECIES[id].outline, id).toBe(LAVA_MODELS[id]);
      expect(LAVA_MODELS[id].length, id).toBeGreaterThan(8);
      if (id === 'feuersalamander') expect(SPECIES[id].roost, id).toBe(LAVA_CURLED.feuersalamander);
      else expect(SPECIES[id].roost, id).toBeUndefined();
    }
    expect(Object.keys(pack.models ?? {})).toEqual([...LAVA_IDS, 'salamander']);
    expect(Object.keys(pack.outlines ?? {})).toEqual([...LAVA_IDS, 'salamander']);
    expect(pack.roosts).toEqual({ feuersalamander: LAVA_CURLED.feuersalamander });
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

  it('freundlich: kein Aktionsgold; Augen mit Glanzpunkt, nie leuchtend; leuchten dürfen nur die gelben Spitzen der Flammen', () => {
    const bad: string[] = [];
    const golds = new Set<string>([ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light]);
    for (const id of LAVA_IDS) {
      const parts = LAVA_FINE_MODELS[id];
      for (const p of parts) {
        for (const c of [p[6], p[7]].filter((x): x is string => !!x)) {
          if (golds.has(c)) bad.push(`${id}: Gold ${c}`);
        }
        if (p[8] && p[9]?.halo) bad.push(`${id}: Auge leuchtet`);
        if (p[9]?.halo && (p[6] !== LAVA_ANIMAL_COLORS.flameTip || !haloCompact(p[3], p[4], p[5])))
          bad.push(`${id}: Leuchten ${p[6]}`);
      }
      // große Augen mit Glanzpunkt (vier Flächen Auge, vier Glanzpunkte: `eyes`)
      if (parts.filter((p) => p[8] && p[6] === '#ffffff').length !== 4) bad.push(`${id}: Glanzpunkte`);
    }
    expect(bad).toEqual([]);
  });

  it('Feuerwesen: jedes trägt Rot und Flammen (außer dem Wal, er pustet sie), freundlich ohne Spitzes; keins wie Glitzi oder Pünktchen', () => {
    const C = LAVA_ANIMAL_COLORS;
    const colors = (id: LavaSpeciesId) => new Set(LAVA_FINE_MODELS[id].flatMap((p) => [p[6], p[7] ?? p[6]]));
    const flames = (id: LavaSpeciesId) => LAVA_FINE_MODELS[id].filter((p) => p[6] === C.flameTip).length;
    // Rot ist seit dem 06.12.2026 in der Lava-Welt gewollt: jedes Wesen zeigt es, in Flammen, Flügelspitzen oder Schirm
    for (const id of LAVA_IDS.filter((x) => x !== 'lavawal')) {
      expect(
        [...colors(id)].some((c) => {
          const [h, sat] = hueSat(c);
          return (h < 15 || h > 330) && sat > 0.5;
        }),
        id,
      ).toBe(true);
      if (id !== 'glutqualle') expect(flames(id), id).toBeGreaterThan(0); // eine Flamme, die oben gelb leuchtet
    }
    expect(flames('phoenix')).toBeGreaterThanOrEqual(4); // Schopf und Schweif
    expect(flames('glutdino')).toBe(4); // vier Flammenbüschel statt Rückenplatten
    // der Phönix hat einen langen Flammenschweif, weit nach hinten
    const back = (id: LavaSpeciesId) => Math.min(...LAVA_MODELS[id].map((p) => p[0]));
    expect(back('phoenix')).toBeLessThan(-0.45);
    // der Feuersalamander ist schlank und lang, schwarz mit Zitronengelb; ohne Pünktchens leuchtende Punkte
    const sal = LAVA_MODELS.feuersalamander;
    const len = Math.max(...sal.map((p) => p[0] + p[3])) - Math.min(...sal.map((p) => p[0]));
    const wide = Math.max(...sal.map((p) => p[1] + p[4])) - Math.min(...sal.map((p) => p[1]));
    expect(len / wide).toBeGreaterThan(2);
    expect(sal.filter((p) => p[6] === C.lemon).length).toBeGreaterThanOrEqual(4);
    expect(LAVA_FINE_MODELS.feuersalamander.filter((p) => p[9]?.halo && p[6] !== C.flameTip)).toEqual([]);
    // die Glutqualle schwebt über dem Boden, das Seepferdchen steht aufrecht
    expect(Math.min(...LAVA_MODELS.glutqualle.map((p) => p[2]))).toBeGreaterThan(0.05);
    const horse = LAVA_MODELS.glutseepferdchen;
    expect(Math.max(...horse.map((p) => p[2] + p[5]))).toBeGreaterThan(
      1.5 * (Math.max(...horse.map((p) => p[0] + p[3])) - Math.min(...horse.map((p) => p[0]))),
    );
    // die Glutraupe: sechs Glieder abwechselnd Kohle und Glut
    const seg = LAVA_MODELS.glutraupe.filter((p) => p[6] === C.coal || p[6] === C.ember).filter((p) => p[4] === 0.16);
    expect(seg.map((p) => p[6])).toEqual([C.coal, C.ember, C.coal, C.ember, C.coal, C.ember]);
    // keins ein Verwandter von Glitzi (Mint oder Türkis), keins schokobraun wie Pünktchen
    for (const id of LAVA_IDS)
      for (const c of colors(id)) {
        const [h, sat] = hueSat(c);
        expect(h >= 140 && h <= 200 && sat > 0.2, `${id} ${c}`).toBe(false);
        expect(h >= 15 && h <= 35 && sat > 0.3 && parseInt(c.slice(1, 3), 16) < 0x90, `${id} ${c} schokobraun`).toBe(
          false,
        );
      }
  });
});

/** Die Wesen an Land wohnen an ihren Orten: Phönix am großen Glutbaum oben auf dem Terrassenberg, die anderen an ihrem Ding */
function atHome(seed: number, w: ReturnType<typeof lavaWorld>, first: (id: LavaSpeciesId) => Point): string[] {
  const nest = fieldOf(seed, LAVA.nest);
  if (w.cell(...nest).deco !== 'glutbaum') return ['kein großer Glutbaum auf dem Terrassenberg'];
  const near = (id: LavaSpeciesId, deco: string, r = 2) =>
    around(...first(id), r).some(([u, v]) => w.cell(u, v).deco === deco) ? [] : [`${id} nicht bei ${deco}`];
  const bad = [
    ...near('phoenix', 'glutbaum'),
    ...near('feuersalamander', 'glutstern'),
    ...near('flaemmchen', 'glutblume'),
    ...near('glutqualle', 'dampfloch'),
    ...near('glutdino', 'splitter'),
    ...near('glutraupe', 'lavafarn', 3),
  ];
  if (w.cell(...first('phoenix')).h < 3) bad.push('Phönix nicht oben auf dem Terrassenberg');
  return bad;
}

describe('Wohnorte, Lieblingsorte, Treffen', () => {
  it.each(SEEDS)(
    'Seed %i: alle 24 Tiere an Land wohnen auf eigenen, zu Fuß erreichbaren Feldern der Lava-Welt, die ersten an ihrem Ort',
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
      bad.push(...atHome(seed, w, first));
      for (const id of LAVA_SWIMMERS) if (w.spawns.has(animalId('lava', id))) bad.push(`${id}: Wohnort an Land`);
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
          // auf den Glutstern (fest) läuft man nicht hinauf, aber an den Feuersalamander darauf heran
          const onto = canStep(w, [], x, y, a.x, a.y) || w.cell(a.x, a.y).perch !== undefined;
          return standHeight(w, [], x, y) !== null && onto;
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
            // der Feuersalamander liegt auf dem Glutstern (fest, ein Sitzplatz), bis man ihn trifft
            ((standHeight(w, s.openGates, a.x, a.y) === null && w.cell(a.x, a.y).perch === undefined) ||
              w.cell(a.x, a.y).ground === 'lava')
          )
            bad.push(`${when}: ${a.id} auf ${a.x},${a.y}`);
      };
      // frei umher: 400 Takte
      for (let i = 0; i < 400; i++) s = step(s, w, { type: 'tick' }).state;
      check('frei');
      // alle sechs ersten Tiere an Land folgen, die Figur geht vom Südufer des Glutsees den Saum entlang (#125: keine Brücke mehr)
      const firsts = LAND_IDS.map((id) => animalId('lava', id));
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
    const s = {
      ...initialState(w, { openGates: [...OPEN] }),
      met: ['lava:glutqualle', 'lava:phoenix:3', 'lava:lavawal'],
    };
    const groups = slots(s, 'lava');
    expect(groups).toHaveLength(1);
    const bar = groups[0]!;
    expect(bar.map((x) => x.species)).toEqual(LAVA_IDS);
    expect(bar.filter((x) => x.met).map((x) => x.species)).toEqual(['phoenix', 'lavawal', 'glutqualle']);
  });

  it('je Art eine Begegnung bei ihren Tieren, wo sie gerade sind, gefunden mit dem ersten getroffenen Tier, ohne Zeichen', () => {
    const w = lavaWorld(1);
    const s = initialState(w, { openGates: [...OPEN] });
    expect(MEET_SIGHTS.map((x) => x.id)).toEqual(LAND_IDS.map(meetId));
    expect(pack.sights).toEqual(expect.arrayContaining([...MEET_SIGHTS]));
    for (const [i, sight] of MEET_SIGHTS.entries()) {
      const id = LAND_IDS[i]!;
      const first = s.animals.find((a) => a.id === animalId('lava', id))!;
      expect(sight.cells(w, s)).toContainEqual([first.x, first.y]); // beim Tier, nicht auf seinem Tagesplatz (Nachtrag)
      expect(sight.roams).toBe(true);
      expect(sight.once).toBe(true); // zeigt sich, statt zu rufen (#125 Aufgabe 5)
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
          const id = animalId('lava', LAND_IDS[i]!);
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
      const met = { ...s, met: ['lava:phoenix', 'lava:glutdino:2', 'lava:glutseepferdchen'] };
      const left = goalsOf(met, w, sightsOf([LAVA_PACK])).map((g) => g.sight.id);
      expect(left).not.toContain(meetId('phoenix'));
      expect(left).not.toContain(meetId('glutdino'));
      expect(left).not.toContain(meetId('glutseepferdchen'));
      expect(left).toContain(meetId('glutqualle'));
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
