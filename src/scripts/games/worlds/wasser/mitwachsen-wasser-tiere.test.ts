// Die acht Tierarten der Wasserwelt (#235 W5 „Tiere“, Plan docs/games/wasserwelt.md, Konzept „Tiere: 8 Arten zu je 4“):
// Namen, Töne (Pentatonik, einer je Treffen), Gangarten, Modelle (fein, Grundform als Umriss, kein Rot, kein Gold),
// Lieblingsorte der sechs Arten an Land an ihren Orten, Treffen und Folgen, nie ins Wasser, Leiste und Begegnung (Glitzi
// führt hin), Futter am Pfahlhaus (Kokosnüsse und Seegras). Die Schwimmer prüft mitwachsen-wasser-schwimmer.test.ts, die
// Dopplung über alle Gegenden src/data/games/mitwachsen-arten.test.ts. Wie die Tests der Wüste
// (worlds/sand/mitwachsen-sand-tiere.test.ts). Bis W12 nur mit dem Schalter gebaut (`tryLive('wasser')`); ohne ihn
// bleibt die Welt des Kindes, wie sie ist (mitwachsen-wasser-live.test.ts). Ganze Welten: im tiefen Lauf Seeds 1–20.
import { OTTER_FINE, OTTER_UP } from '../../../../data/games/worlds/wasser/mitwachsen-otter-model';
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
import { tryLive, withoutLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import {
  KOKOS_EATERS,
  SEEGRAS_EATERS,
  WASSER_SPECIES,
  WASSER_SWIMMERS,
  type WasserSpeciesId,
} from '../../../../data/games/mitwachsen-wasser';
import { WASSER, type WasserHaunt } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import {
  ICON_FIT,
  ICON_REACH,
  WASSER_ANIMAL_COLORS,
  WASSER_ANIMAL_FINE,
  WASSER_FINE_MODELS,
  WASSER_MODELS,
} from '../../../../data/games/worlds/wasser/mitwachsen-wasser-models';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { slots } from '../../mitwachsen-album';
import { chore, type ChoreEvent, type Hands } from '../../mitwachsen-chores';
import { snaps } from '../../mitwachsen-gait';
import { addModels } from '../../mitwachsen-packs';
import { labelHeight } from '../../mitwachsen-roost';
import { goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, kesselPlace, standHeight } from '../../mitwachsen-world';
import { PACKS, WASSER_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placeWasser } from './mitwachsen-wasser';
import { LAND_IDS, MEET_SIGHTS, WASSER_IDS, WASSER_SPECIES_MARK, meetScore } from './mitwachsen-wasser-tiere';
import { pack } from '.';

beforeAll(() => {
  tryLive('wasser');
  addModels(pack.models, pack.roosts, {}, pack.outlines, pack.curls, pack.tints); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('wasser', false));

const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 7]), 209, 660])];
const wasserRegion = REGIONS.find((r) => r.id === 'wasser')!;
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/** Lage einer Stelle des Grundrisses in der Welt eines Seeds */
const fieldOf = (seed: number, p: readonly [number, number]): Point =>
  (kesselPlace(seed, WASSER_PACK) as ReturnType<typeof placeWasser>).at(...p);
const cheb = (p: Point, q: Point) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));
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
const isRed = (c: string) => {
  const [h, sat] = hueSat(c);
  return (h < 15 || h > 330) && sat > 0.5;
};
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test der Wüste */
const labOf = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const [fx, fy, fz] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ].map(f) as [number, number, number];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)] as const;
};
const deltaE = (a: string, b: string) => Math.hypot(...labOf(a).map((v, i) => v - labOf(b)[i]!));
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const colorsOf = (parts: readonly Part[]) =>
  [...new Set(parts.flatMap((p) => [p[6], p[7] ?? p[6]]))].filter((c): c is string => !!c);

describe('Die acht Tierarten der Wasserwelt', () => {
  it('Namen und Reihenfolge wie im Konzept, je vier, nur in der Wasserwelt; die Schwimmer laufen nie an Land', () => {
    expect(WASSER_IDS).toEqual([
      'reiher',
      'pelikan',
      'krabbe',
      'seestern',
      'zwergflusspferd',
      'moewe',
      'seekuh',
      'delfin',
    ]);
    expect(WASSER_IDS.map((id) => WASSER_SPECIES[id].name)).toEqual([
      'Reiher',
      'Pelikan',
      'Krabbe',
      'Seestern',
      'Zwergflusspferd',
      'Möwe',
      'Seekuh',
      'Delfin',
    ]);
    expect(wasserRegion.animals.map((a) => a.species)).toEqual(WASSER_IDS);
    expect(wasserRegion.herd).toBe(4);
    expect([...WASSER_SWIMMERS]).toEqual(['seekuh', 'delfin']);
    for (const a of wasserRegion.animals)
      expect(a.herd, a.species).toBe((WASSER_SWIMMERS as readonly string[]).includes(a.species) ? 0 : undefined);
    expect(LAND_IDS).toEqual(['reiher', 'pelikan', 'krabbe', 'seestern', 'zwergflusspferd', 'moewe']);
    expect(regionAnimalList(wasserRegion)).toHaveLength(24); // sechs Arten an Land zu je vier; je vier Schwimmer zeichnet das Paket
    for (const id of WASSER_IDS) {
      expect(SPECIES[id], id).toBe(WASSER_SPECIES[id]);
      for (const r of REGIONS.filter((g) => g.id !== 'wasser'))
        expect(r.animals.some((a) => a.species === id)).toBe(false);
      expect(speciesOf(`wasser:${id}:4`)).toBe(id);
    }
    expect(WASSER.animals.map((a) => a.species)).toEqual(LAND_IDS);
  });

  it('Töne: einer je Art, aus der Pentatonik, aufsteigend wie im Konzept, kurz und leise, je höher desto leiser', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const tone = (id: WasserSpeciesId) => WASSER_SPECIES[id].tone;
    expect(WASSER_IDS.map((id) => tone(id).notes[0])).toEqual([
      261.63, 293.66, 329.63, 392, 440, 523.25, 659.25, 783.99,
    ]);
    expect(tone('krabbe').notes).toEqual([329.63, 329.63]); // zwei leise „klick“, einmal
    for (const id of WASSER_IDS) {
      const t = tone(id);
      expect(t.notes.length, id).toBeLessThanOrEqual(2);
      for (const f of t.notes)
        expect(PENTA, `${id} ${f}`).toContain(((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12);
      expect(t.slide ?? 1, id).toBe(1); // kein Gleiten aus der Pentatonik hinaus
      expect(t.notes.length * t.len + (t.notes.length - 1) * t.gap, id).toBeLessThanOrEqual(0.4); // ein kurzer Ruf
      expect(t.gain ?? 0, id).toBeLessThanOrEqual(0.12);
      if (Math.max(...t.notes) > 523.25) expect(t.gain ?? 0, `${id}: hoch und leise`).toBeLessThanOrEqual(0.06);
    }
    expect(new Set(WASSER_IDS.map((id) => JSON.stringify(tone(id)))).size).toBe(8);
    expect(Object.fromEntries(WASSER_IDS.map((id) => [id, WASSER_SPECIES[id].gait]))).toEqual({
      reiher: undefined,
      pelikan: 'watscheln',
      krabbe: 'huschen',
      seestern: 'robben',
      zwergflusspferd: 'watscheln',
      moewe: 'flattern',
      seekuh: undefined, // die Schwimmer laufen nie
      delfin: undefined,
    });
    expect(Object.fromEntries(WASSER_IDS.map((id) => [id, WASSER_SPECIES[id].greet]))).toEqual({
      reiher: 'stilt',
      pelikan: 'pouch',
      krabbe: 'sidle',
      seestern: 'twirl',
      zwergflusspferd: 'bubble',
      moewe: 'loop',
      seekuh: undefined, // die Schwimmer grüßen im Wasser (mitwachsen-wasser-schwimmer-look.ts)
      delfin: undefined,
    });
  });

  it('das Paket trägt die Modelle ein (fein, die Grundform als Umriss)', () => {
    for (const id of WASSER_IDS) {
      expect(SPECIES[id].parts, id).toBe(WASSER_FINE_MODELS[id]);
      expect(SPECIES[id].outline, id).toBe(WASSER_MODELS[id]);
      expect(WASSER_MODELS[id].length, id).toBeGreaterThan(8);
      expect(SPECIES[id].roost, id).toBeUndefined();
      expect(SPECIES[id].tints, id).toBeUndefined();
    }
    // dazu die Otter, der Bote der Öffnung (#235 W11): ihr Modell fein, die Grundform als Umriss in „Noch nicht“
    expect(Object.keys(pack.models ?? {})).toEqual([...WASSER_IDS, 'otter']);
    expect(Object.keys(pack.outlines ?? {})).toEqual([...WASSER_IDS, 'otter']);
    expect(pack.models?.otter).toBe(OTTER_FINE);
    expect(pack.outlines?.otter).toBe(OTTER_UP);
    expect(SPECIES.otter.parts).toBe(OTTER_FINE);
    expect(SPECIES.otter.outline).toBe(OTTER_UP);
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

describe('Feinheit und Farben der Tiere der Wasserwelt', () => {
  // #235 W5 Review: Seekuh und Delfin füllten ihren Platz bis an den Rahmen des Nachbarn. In der Leiste (mitwachsen-album.ts,
  // `slot`) ist ein Feld des Modells `size · 1,15 / (0,9 · scale)` Pixel breit, gezeichnet mit `scale`: Die Größe der Art
  // fällt heraus, es zählt nur die Länge der Teile. Der Platz ist höchstens 52 px groß (`albumLayout`, `cap`), sein
  // Pixel-Rahmen 3 px breit, der Rahmen des Nachbarn beginnt gleich dahinter (Abstand 6 px)
  it('in der Leiste bleibt jedes Tier in seinem Platz samt Rahmen und stößt nie an den Nachbarn', () => {
    const [SLOT, FRAME, LARGEST] = [1.15 / 0.9, 3, 52];
    expect(ICON_REACH * SLOT).toBeLessThanOrEqual(0.5 + FRAME / LARGEST);
    for (const id of WASSER_IDS)
      for (const parts of [WASSER_FINE_MODELS[id], WASSER_MODELS[id]]) {
        const back = Math.min(...parts.map(([f]) => f));
        const nose = Math.max(...parts.map(([f, , , l]) => f + l));
        expect(-back, `${id} hinten`).toBeLessThanOrEqual(ICON_REACH + 1e-9);
        expect(nose, `${id} vorn`).toBeLessThanOrEqual(ICON_REACH + 1e-9);
      }
    // gestaucht nur ein wenig: Breite und Höhe bleiben, die Länge höchstens 7 % kürzer
    for (const { k } of Object.values(ICON_FIT)) expect(k).toBeGreaterThanOrEqual(0.93);
  });

  it('Zusatzteile in der Hülle (±0,05), stecken in nichts, berühren ihr Teil; Muster je Material; Grundform bleibt', () => {
    const bad: string[] = [];
    for (const id of WASSER_IDS) {
      const { extra, by } = WASSER_ANIMAL_FINE[id];
      const base = WASSER_MODELS[id];
      const fine = WASSER_FINE_MODELS[id];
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

  it('freundlich: kein Rot, kein Gold (ΔE ≥ 15 von jedem Gold des Spiels), nichts leuchtet, kein Lila; große Augen mit Glanzpunkt', () => {
    const bad: string[] = [];
    for (const id of WASSER_IDS) {
      const parts = WASSER_FINE_MODELS[id];
      for (const c of colorsOf(parts)) {
        if (isRed(c)) bad.push(`${id}: Rot ${c}`);
        if (Math.min(...GOLDS.map((g) => deltaE(c, g))) < 15) bad.push(`${id}: Gold ${c}`);
        const [h, sat] = hueSat(c);
        if (h >= 250 && h <= 320 && sat > 0.25) bad.push(`${id}: Lila ${c}`);
      }
      for (const p of parts) if (p[9]?.halo) bad.push(`${id}: leuchtet ${p[6]}`);
      if (parts.filter((p) => p[8] && p[6] === '#ffffff').length !== 4) bad.push(`${id}: Glanzpunkte`);
    }
    expect(bad).toEqual([]);
  });

  it('das Fragezeichen und das Herz stehen über dem Kopf: kein Modell ragt über ihre Höhe (`labelHeight`)', () => {
    const c = { h: 1, ground: 'sand', deco: null, region: 'wasser', solid: false } as const;
    for (const id of WASSER_IDS) {
      const top = Math.max(...WASSER_FINE_MODELS[id].map((p) => p[2] + p[5])) * WASSER_SPECIES[id].scale;
      expect(top, id).toBeLessThan(labelHeight({ species: id, mode: 'wander' }, c, 0));
    }
  });

  it('jede Art sieht aus wie im Konzept; die kleinen sind groß genug zu sehen', () => {
    const C = WASSER_ANIMAL_COLORS;
    const top = (ps: readonly Part[]) => Math.max(...ps.map((p) => p[2] + p[5]));
    const of = (ps: readonly Part[], color: string) => ps.filter((p) => p[6] === color);
    const size = (id: WasserSpeciesId) => {
      const h = hull(WASSER_FINE_MODELS[id]);
      return Math.max(...h.map(([a, b]) => b - a)) * WASSER_SPECIES[id].scale;
    };
    // der Reiher: lange Beine, weißer Hals, schwarzer Schopf, langer Schnabel; der höchste der acht
    const heron = WASSER_MODELS.reiher;
    expect(Math.max(...heron.filter((p) => p[2] === 0).map((p) => p[5]))).toBeGreaterThanOrEqual(0.3);
    expect(of(heron, C.crest).length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...of(heron, C.heronBeak).map((p) => p[3]))).toBeGreaterThanOrEqual(0.15);
    for (const id of WASSER_IDS.filter((x) => x !== 'reiher'))
      expect(top(heron) * WASSER_SPECIES.reiher.scale, id).toBeGreaterThan(
        top(WASSER_MODELS[id]) * WASSER_SPECIES[id].scale,
      );
    // der Pelikan: langer Schnabel mit der Tasche darunter
    expect(of(WASSER_MODELS.pelikan, C.pouch)).toHaveLength(1);
    expect(Math.max(...of(WASSER_MODELS.pelikan, C.pelBeak).map((p) => p[3]))).toBeGreaterThanOrEqual(0.2);
    // die Krabbe: flach und breiter als lang, zwei runde Scheren, drei Beinchen je Seite
    const crab = hull(WASSER_MODELS.krabbe);
    expect(crab[1]![1] - crab[1]![0]).toBeGreaterThan(crab[0]![1] - crab[0]![0]);
    expect(of(WASSER_MODELS.krabbe, C.crab).filter((p) => p[3] === 0.1 && p[5] === 0.11)).toHaveLength(2);
    expect(WASSER_MODELS.krabbe.filter((p) => p[2] === 0)).toHaveLength(6);
    // der Seestern: flach, mit fünf Armen um die Mitte
    expect(top(WASSER_MODELS.seestern)).toBeLessThan(0.15);
    expect(WASSER_MODELS.seestern.filter((p) => p[2] === 0 && p[6] === C.star && p[5] === 0.05)).toHaveLength(3);
    expect(WASSER_MODELS.seestern.filter((p) => p[2] === 0 && p[6] === C.star && p[5] === 0.04)).toHaveLength(2);
    // das Zwergflusspferd: breite Schnauze, nie ein offenes Maul (nichts Dunkles im Maul außer dem Lächeln)
    expect(of(WASSER_MODELS.zwergflusspferd, C.snout).length).toBeGreaterThanOrEqual(2);
    // die Möwe: weiß mit grauen Flügeln und dunklen Spitzen
    expect(of(WASSER_MODELS.moewe, C.wingTip)).toHaveLength(2);
    // Seekuh mit Paddelschwanz, Delfin mit Rückenflosse und Fluke
    expect(of(WASSER_MODELS.seekuh, C.manaDeep).length).toBeGreaterThanOrEqual(3);
    expect(of(WASSER_MODELS.delfin, C.dolDeep).length).toBeGreaterThanOrEqual(3);
    // die Kleinen sind im Spiel mindestens eine halbe Feldbreite groß
    for (const id of ['krabbe', 'seestern', 'moewe'] as const) expect(size(id), id).toBeGreaterThanOrEqual(0.7);
    for (const id of WASSER_IDS) expect(size(id), id).toBeLessThan(1.6);
  });
});

describe('Wohnorte, Lieblingsorte, Treffen', () => {
  it('jeder Lieblingsort liegt in seinem Ort des Grundrisses (Konzept, Spalte „Wo“)', () => {
    for (const { species, place, at } of WASSER.animals as readonly WasserHaunt[]) {
      if (place === 'bruecke') {
        const b = WASSER.bridge;
        expect(Math.abs(at[0] - (b.x0 + b.x1) / 2), species).toBeLessThanOrEqual(2);
        expect(b.y0 - at[1], species).toBeGreaterThanOrEqual(1); // am Fuß der Brücke, auf dem Strand
        expect(b.y0 - at[1], species).toBeLessThanOrEqual(3);
        continue;
      }
      const p = WASSER.places[place];
      expect(Math.hypot(at[0] - p.at[0], at[1] - p.at[1]), species).toBeLessThan(p.r);
    }
    expect(Object.fromEntries((WASSER.animals as readonly WasserHaunt[]).map((a) => [a.species, a.place]))).toEqual({
      reiher: 'schilf',
      pelikan: 'bruecke',
      krabbe: 'gezeitenbecken',
      seestern: 'gezeitenbecken',
      zwergflusspferd: 'schilf',
      moewe: 'insel',
    });
  });

  it.each(SEEDS)(
    'Seed %i: alle 24 Tiere an Land wohnen auf eigenen, zu Fuß erreichbaren Feldern der Wasserwelt, die ersten an ihrem Lieblingsort',
    (seed) => {
      const w = wasserWorld(seed);
      const reach = new Set(reachable(w, [], w.homes.wasser.wake[0]!).map(key));
      const bad: string[] = [];
      const seen = new Set<string>();
      for (const { id } of regionAnimalList(wasserRegion)) {
        const at = w.spawns.get(id);
        if (!at) {
          bad.push(`${id}: kein Wohnort`);
          continue;
        }
        if (seen.has(key(at))) bad.push(`${id}: Feld doppelt`);
        seen.add(key(at));
        const c = w.cell(...at);
        if (w.realm(...at) !== 'wasser' || c.solid || c.garden || c.deco || c.ground === 'water' || !reach.has(key(at)))
          bad.push(`${id}: ${key(at)} ${c.ground} ${c.deco}`);
      }
      for (const sp of WASSER_SWIMMERS) expect([...w.spawns.keys()].some((id) => speciesOf(id) === sp)).toBe(false);
      const first = (id: WasserSpeciesId) => w.spawns.get(animalId('wasser', id))!;
      for (const { species, place, at } of WASSER.animals as readonly WasserHaunt[]) {
        const [want, r] = place === 'bruecke' ? [at, 2] : [WASSER.places[place].at, WASSER.places[place].r];
        if (cheb(first(species), fieldOf(seed, want)) > Math.ceil(r)) bad.push(`${species} nicht an seinem Ort`);
      }
      // die Möwe auf der Insel, Krabbe und Seestern nah am Wasser
      const [mx, my] = first('moewe');
      if (
        Math.hypot(...([0, 1] as const).map((i) => [mx, my][i]! - fieldOf(seed, WASSER.island.at)[i])) > WASSER.island.r
      )
        bad.push('moewe nicht auf der Insel');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 6), [1, 7]))(
    'Seed %i: jedes Tier an Land lässt sich treffen: Hineinlaufen, es singt einmal, ist getroffen und folgt',
    (seed) => {
      const w = wasserWorld(seed);
      const s0 = { ...initialState(w, {}), sleeping: false };
      const bad: string[] = [];
      for (const { id } of regionAnimalList(wasserRegion)) {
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
        const r = step({ ...s0, animals: others, player: { x: a.x - dx, y: a.y - dy, dir } }, w, { type: 'move', dir });
        const sings = r.events.filter((e): e is Extract<GameEvent, { type: 'sing' }> => e.type === 'sing');
        if (sings.length !== 1 || sings[0]!.id !== id || !sings[0]!.first) bad.push(`${id}: singt nicht einmal`);
        if (!r.state.met.includes(id)) bad.push(`${id}: nicht getroffen`);
        if (r.state.animals.find((t) => t.id === id)?.mode !== 'follow') bad.push(`${id}: folgt nicht`);
        let s = r.state;
        for (let i = 0; i < 30; i++) {
          const n = step(s, w, { type: 'tick' });
          if (n.events.some((e) => e.type === 'sing' && e.id === id)) bad.push(`${id}: ruft beim Folgen`);
          s = n.state;
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 4), [1, 7]))(
    'Seed %i: frei umher laufen die Tiere nie ins Wasser, nie auf Festes, nie aus der Wasserwelt',
    (seed) => {
      const w = wasserWorld(seed);
      let s: State = { ...initialState(w, {}), sleeping: false };
      const ids = new Set(regionAnimalList(wasserRegion).map((a) => a.id));
      for (let i = 0; i < 400; i++) s = step(s, w, { type: 'tick' }).state;
      const bad = s.animals
        .filter((a) => ids.has(a.id))
        .filter(
          (a) =>
            standHeight(w, s.openGates, a.x, a.y) === null ||
            w.cell(a.x, a.y).ground === 'water' ||
            w.realm(a.x, a.y) !== 'wasser',
        )
        .map((a) => `${a.id} auf ${a.x},${a.y}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne ihr Paket und ohne Schalter haben die Tiere der Wasserwelt keine Wohnorte und fehlen', () => {
    const w = worldOf(1, PACKS);
    expect([...w.spawns.keys()].filter((id) => id.startsWith('wasser:'))).toEqual([]);
    expect(initialState(w, {}).animals.some((a) => a.id.startsWith('wasser:'))).toBe(false);
    // ohne Schalter (seit W12 an, zum Vergleich zurückgehalten): auch mit ihrem Paket keine Wohnorte
    const off = withoutLive('wasser', () => createWorld(2, [...PACKS, WASSER_PACK]));
    expect([...off.spawns.keys()].filter((id) => id.startsWith('wasser:'))).toEqual([]);
  });
});

describe('Leiste, Begegnung, Futter', () => {
  it('die Leiste zeigt in der Wasserwelt genau ihre acht Arten; getroffen genügt zum Abhaken, auch für die Schwimmer', () => {
    const w = wasserWorld(1);
    const s = { ...initialState(w, {}), met: ['wasser:reiher:3', 'wasser:seekuh', 'wasser:moewe'] };
    const groups = slots(s, 'wasser');
    expect(groups).toHaveLength(1);
    const bar = groups[0]!;
    expect(bar.map((x) => x.species)).toEqual(WASSER_IDS);
    expect(bar.filter((x) => x.met).map((x) => x.species)).toEqual(['reiher', 'moewe', 'seekuh']);
  });

  it('je Art an Land eine Begegnung bei ihren Tieren, wo sie gerade sind, gefunden mit dem ersten getroffenen Tier, ohne Zeichen', () => {
    const w = wasserWorld(1);
    const s = initialState(w, {});
    expect(MEET_SIGHTS.map((x) => x.id)).toEqual(LAND_IDS.map((id) => `wasser:${id}`));
    expect(pack.sights).toEqual(expect.arrayContaining([...MEET_SIGHTS]));
    for (const [i, sight] of MEET_SIGHTS.entries()) {
      const id = LAND_IDS[i]!;
      const first = s.animals.find((a) => a.id === animalId('wasser', id))!;
      expect(sight.cells(w, s)).toContainEqual([first.x, first.y]);
      expect(sight.roams).toBe(true);
      expect(sight.once).toBe(true);
      expect(sight.cells(w, { ...s, animals: [] })).toEqual([w.spawns.get(animalId('wasser', id))]);
      expect(sight.done?.(s)).toBe(false);
      expect(sight.done?.({ ...s, met: [`wasser:${id}:4`] })).toBe(true);
      expect(sight.done?.({ ...s, met: [`sand:${id}`] })).toBe(false);
      expect(sight.marks?.(w, s)).toEqual([]);
      expect(sight.call(w, [3, 4])).toEqual({ type: 'meet', x: 3, y: 4, voice: id });
    }
    expect(Math.min(...GOLDS.map((g) => deltaE(WASSER_SPECIES_MARK, g)))).toBeGreaterThanOrEqual(15);
  });

  it.each([1, 7])(
    'Seed %i: Glitzi führt vom Pfahlhaus aus zu den Tieren; wer getroffen ist, lockt nicht mehr',
    (seed) => {
      const w = wasserWorld(seed);
      const bed = w.homes.wasser.bed;
      const s = { ...initialState(w, {}), sleeping: false, player: { x: bed[0], y: bed[1] + 1, dir: 's' as Dir } };
      const ids = goalsOf(s, w, sightsOf([WASSER_PACK])).map((g) => g.sight.id);
      expect(ids).toEqual(expect.arrayContaining(WASSER_IDS.map((id) => `wasser:${id}`)));
      const met = { ...s, met: ['wasser:reiher', 'wasser:krabbe:2', 'wasser:delfin'] };
      const left = goalsOf(met, w, sightsOf([WASSER_PACK])).map((g) => g.sight.id);
      expect(left).not.toContain('wasser:reiher');
      expect(left).not.toContain('wasser:krabbe');
      expect(left).not.toContain('wasser:delfin');
      expect(left).toContain('wasser:seekuh');
    },
  );

  it('der Ruf: die eigene Stimme der Art, leise; die Ansicht spielt ihn, andere Ereignisse und andere Arten nicht', () => {
    for (const id of WASSER_IDS) {
      const score = meetScore(id);
      expect(score.map((t) => t[0])).toEqual([...WASSER_SPECIES[id].tone.notes]);
      for (const t of score) expect(t[3]).toBeLessThanOrEqual(0.05);
      expect(pack.view?.score?.({ type: 'meet', x: 0, y: 0, voice: id })).toEqual(score);
    }
    expect(meetScore('hase')).toEqual([]);
    expect(meetScore('kamel')).toEqual([]);
    expect(meetScore('toString')).toEqual([]);
    expect(pack.view?.score?.({ type: 'geysir', x: 0, y: 0, n: 1 })).toBeUndefined();
  });

  it('Futter am Pfahlhaus: die Tiere zu Hause freuen sich; Kokos- und Seegrasfresser schnappen danach', () => {
    expect([...KOKOS_EATERS].sort()).toEqual(['moewe', 'pelikan', 'reiher']);
    expect([...SEEGRAS_EATERS].sort()).toEqual(['krabbe', 'seestern', 'zwergflusspferd']);
    for (const sp of WASSER_SWIMMERS) expect(KOKOS_EATERS.has(sp) || SEEGRAS_EATERS.has(sp)).toBe(false); // wohnen nie zu Hause
    const w = wasserWorld(1);
    const { food } = w.homes.wasser;
    const home = LAND_IDS.map((id) => ({ id: animalId('wasser', id), mode: 'home', realm: 'wasser' as const }));
    const hands = (more: Partial<Hands>): Hands => ({
      tick: 10,
      picked: {},
      basket: false,
      shrooms: false,
      fish: false,
      bucket: false,
      packs: {},
      animals: home,
      ...more,
    });
    for (const fruit of ['kokos', 'seegras'] as const) {
      const events: ChoreEvent[] = [];
      expect(chore(hands({ basket: true, fruit }), w, ...food, events)).toBe(true);
      const fed = events.find((e): e is Extract<ChoreEvent, { type: 'feed' }> => e.type === 'feed')!;
      expect(fed.fruit).toBe(fruit);
      expect(fed.ids).toEqual(home.map((a) => a.id));
      const eaters = fruit === 'kokos' ? KOKOS_EATERS : SEEGRAS_EATERS;
      expect(
        fed.ids
          .filter((id) => snaps(id, fed.food, fed.fruit))
          .map(speciesOf)
          .sort(),
      ).toEqual([...eaters].sort());
    }
  });
});
