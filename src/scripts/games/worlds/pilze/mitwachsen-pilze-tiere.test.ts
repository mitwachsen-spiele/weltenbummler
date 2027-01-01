// Die acht Tierarten des Pilzwalds (#298 PZ6 „Tiere“, Plan docs/games/pilzwelt.md, Konzept „Tiere: 8 Arten zu je 4“):
// Namen, Töne (Pentatonik, keiner über A5 oder unter 220 Hz), Gangarten, Tricks, Modelle (fein, Grundform als Umriss,
// Rot nur beim Marienkäfer und auf dem Hut des Hütchens, kein Gold, Lila nur im Haus der Kristallschnecke),
// Lieblingsorte an ihren Plätzen, Treffen und Folgen, nie ins Wasser, Leiste und Begegnung (Glitzi führt hin), Futter
// am Pilzbett (Walderdbeeren, nie Pilze), Funken beim Einzug. Die Dopplung über alle Gegenden prüft
// src/data/games/mitwachsen-arten.test.ts. Wie die Tests der Wasserwelt (worlds/wasser/mitwachsen-wasser-tiere.test.ts).
// Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich gebaut (`tryLive('pilze')`); ohne ihn bleibt die Welt des Kindes, wie sie ist
// (mitwachsen-pilz-live.test.ts). Ganze Welten: im tiefen Lauf Seeds 1–20.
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
import { ERDBEER_EATERS, PILZE_SPECIES, type PilzeSpeciesId } from '../../../../data/games/mitwachsen-pilze';
import { PILZE, PILZE_COLORS, type PilzHaunt } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import {
  ICON_REACH,
  PILZE_ANIMAL_COLORS,
  PILZE_ANIMAL_FINE,
  PILZE_FINE_MODELS,
  PILZE_MODELS,
} from '../../../../data/games/worlds/pilze/mitwachsen-pilze-models';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { slots } from '../../mitwachsen-album';
import { chore, type ChoreEvent, type Hands } from '../../mitwachsen-chores';
import { snaps } from '../../mitwachsen-gait';
import { SPARKS, homeSparks } from '../../mitwachsen-glyphs';
import { PUFFY, greetPose } from '../../mitwachsen-greet';
import { addModels } from '../../mitwachsen-packs';
import { labelHeight } from '../../mitwachsen-roost';
import { goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, kesselPlace, standHeight } from '../../mitwachsen-world';
import { PACKS, PILZE_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placePilze } from './mitwachsen-pilze';
import { MEET_SIGHTS, PILZE_IDS, PILZE_SPECIES_MARK, meetScore } from './mitwachsen-pilze-tiere';
import { ORTE_SIGHTS } from './mitwachsen-pilze-orte';
import { pack } from '.';

beforeAll(() => {
  tryLive('pilze');
  addModels(pack.models, pack.roosts, {}, pack.outlines, pack.curls, pack.tints); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('pilze', false));

/** Seeds 1–20 im tiefen Lauf (alle Lagen), sonst die üblichen; dazu die Seeds, in denen die Grotte am weitesten rückt (PZ0) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 7]), 309, 729])];
const pilzeRegion = REGIONS.find((r) => r.id === 'pilze')!;
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/** Lage einer Stelle des Grundrisses in der Welt eines Seeds */
const fieldOf = (seed: number, p: readonly [number, number]): Point =>
  (kesselPlace(seed, PILZE_PACK) as ReturnType<typeof placePilze>).at(...p);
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
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test der Wasserwelt */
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
/** Fliegenpilzrot: nur auf Hüten und beim Marienkäfer (Konzept Teil G) */
const FLIEGENPILZROT = PILZE_COLORS.hut.rot.cap[0];

describe('Die acht Tierarten des Pilzwalds', () => {
  it('Namen und Reihenfolge wie im Konzept, je vier, alle an Land, nur im Pilzwald', () => {
    expect(PILZE_IDS).toEqual([
      'kristallschnecke',
      'spitzmaus',
      'marienkaefer',
      'rotkehlchen',
      'kroete',
      'hirschkaefer',
      'huetchen',
      'pustling',
    ]);
    expect(PILZE_IDS.map((id) => PILZE_SPECIES[id].name)).toEqual([
      'Kristallschnecke',
      'Spitzmaus',
      'Marienkäfer',
      'Rotkehlchen',
      'Kröte',
      'Hirschkäfer',
      'Hütchen',
      'Pustling',
    ]);
    expect(pilzeRegion.animals.map((a) => a.species)).toEqual(PILZE_IDS);
    expect(pilzeRegion.herd).toBe(4);
    for (const a of pilzeRegion.animals) expect(a.herd, a.species).toBeUndefined(); // keine Schwimmer
    expect(regionAnimalList(pilzeRegion)).toHaveLength(32);
    for (const id of PILZE_IDS) {
      expect(SPECIES[id], id).toBe(PILZE_SPECIES[id]);
      for (const r of REGIONS.filter((g) => g.id !== 'pilze'))
        expect(r.animals.some((a) => a.species === id)).toBe(false);
      expect(speciesOf(`pilze:${id}:4`)).toBe(id);
    }
    expect(PILZE.animals.map((a) => a.species)).toEqual(PILZE_IDS);
    // Schnirkel, der Bote (PZ10, PZ11), ist keine Art der Leiste
    expect(PILZE_IDS.some((id) => /schnirkel/i.test(id + PILZE_SPECIES[id].name))).toBe(false);
  });

  it('Töne: einer je Art, aus der Pentatonik, keiner über A5 oder unter 220 Hz, kurz und leise, je höher desto leiser', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const tone = (id: PilzeSpeciesId) => PILZE_SPECIES[id].tone;
    for (const id of PILZE_IDS) {
      const t = tone(id);
      expect(t.notes.length, id).toBeLessThanOrEqual(2);
      for (const f of t.notes) {
        expect(PENTA, `${id} ${f}`).toContain(((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12);
        expect(f, `${id}: nicht unter 220 Hz`).toBeGreaterThanOrEqual(220);
        expect(f, `${id}: nicht über A5`).toBeLessThanOrEqual(880);
      }
      expect(t.slide ?? 1, id).toBe(1); // kein Gleiten aus der Pentatonik hinaus
      expect(t.notes.length * t.len + (t.notes.length - 1) * t.gap, id).toBeLessThanOrEqual(0.4); // ein kurzer Ruf
      expect(t.gain ?? 0, id).toBeLessThanOrEqual(0.12);
      if (Math.max(...t.notes) > 523.25) expect(t.gain ?? 0, `${id}: hoch und leise`).toBeLessThanOrEqual(0.06);
    }
    expect(new Set(PILZE_IDS.map((id) => JSON.stringify(tone(id)))).size).toBe(8);
    // die Kröte am tiefsten („tiefes, weiches ung“), die Spitzmaus am höchsten („zartes pii“), das Rotkehlchen zweistimmig
    expect(tone('kroete').notes).toEqual([220]);
    expect(tone('spitzmaus').notes).toEqual([880]);
    expect(new Set(tone('rotkehlchen').notes).size).toBe(2);
    // die Kristallschnecke leiser und tiefer als Schnirkel (C5 bis E5, Konzept)
    expect(Math.max(...tone('kristallschnecke').notes)).toBeLessThan(523.25);
    expect(Object.fromEntries(PILZE_IDS.map((id) => [id, PILZE_SPECIES[id].gait]))).toEqual({
      kristallschnecke: 'robben',
      spitzmaus: 'huschen',
      marienkaefer: 'huschen',
      rotkehlchen: 'huepfen',
      kroete: 'watscheln',
      hirschkaefer: undefined,
      huetchen: 'watscheln',
      pustling: 'robben',
    });
    expect(Object.fromEntries(PILZE_IDS.map((id) => [id, PILZE_SPECIES[id].greet]))).toEqual({
      kristallschnecke: 'feel',
      spitzmaus: 'sniff',
      marienkaefer: 'buzz',
      rotkehlchen: 'tilt',
      kroete: 'cheeks',
      hirschkaefer: 'antlers',
      huetchen: 'doff',
      pustling: 'pust',
    });
  });

  it('das Paket trägt die Modelle ein (fein, die Grundform als Umriss)', () => {
    for (const id of PILZE_IDS) {
      expect(SPECIES[id].parts, id).toBe(PILZE_FINE_MODELS[id]);
      expect(SPECIES[id].outline, id).toBe(PILZE_MODELS[id]);
      expect(PILZE_MODELS[id].length, id).toBeGreaterThan(8);
      expect(SPECIES[id].roost, id).toBeUndefined();
      expect(SPECIES[id].tints, id).toBeUndefined();
    }
    // dazu Schnirkel, der Bote (PZ11): ihr Modell als Wesen und ihr Umriss in „Noch nicht“
    expect(Object.keys(pack.models ?? {})).toEqual([...PILZE_IDS, 'schnirkel']);
    expect(Object.keys(pack.outlines ?? {})).toEqual([...PILZE_IDS, 'schnirkel']);
  });

  it('der Pustling pustet beim Treffen ein Wölkchen, sonst niemand; bei reduzierter Bewegung kein Trick', () => {
    expect([...PUFFY]).toEqual(['pust']);
    for (const id of PILZE_IDS) {
      expect(greetPose(PILZE_SPECIES[id].greet, 500, 'e', false), id).not.toBeNull();
      expect(greetPose(PILZE_SPECIES[id].greet, 500, 'e', true), id).toBeNull();
    }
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

describe('Feinheit und Farben der Tiere des Pilzwalds', () => {
  // wie in der Wasserwelt (#235 W5 Review): In der Leiste (mitwachsen-album.ts, `slot`) fällt die Größe der Art heraus,
  // es zählt nur die Länge der Teile. Der Platz ist höchstens 52 px groß, sein Pixel-Rahmen 3 px breit
  it('in der Leiste bleibt jedes Tier in seinem Platz samt Rahmen und stößt nie an den Nachbarn', () => {
    const [SLOT, FRAME, LARGEST] = [1.15 / 0.9, 3, 52];
    expect(ICON_REACH * SLOT).toBeLessThanOrEqual(0.5 + FRAME / LARGEST);
    for (const id of PILZE_IDS)
      for (const parts of [PILZE_FINE_MODELS[id], PILZE_MODELS[id]]) {
        const back = Math.min(...parts.map(([f]) => f));
        const nose = Math.max(...parts.map(([f, , , l]) => f + l));
        expect(-back, `${id} hinten`).toBeLessThanOrEqual(ICON_REACH + 1e-9);
        expect(nose, `${id} vorn`).toBeLessThanOrEqual(ICON_REACH + 1e-9);
      }
  });

  it('Zusatzteile in der Hülle (±0,05), stecken in nichts, berühren ihr Teil; Muster je Material; Grundform bleibt', () => {
    const bad: string[] = [];
    for (const id of PILZE_IDS) {
      const { extra, by } = PILZE_ANIMAL_FINE[id];
      const base = PILZE_MODELS[id];
      const fine = PILZE_FINE_MODELS[id];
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

  it('freundlich: Rot nur beim Marienkäfer und auf dem Hut des Hütchens, kein Gold (ΔE ≥ 15), Lila nur im Kristallhaus, nichts leuchtet, große Augen mit Glanzpunkt', () => {
    const C = PILZE_ANIMAL_COLORS;
    const REDS: Partial<Record<PilzeSpeciesId, readonly string[]>> = {
      marienkaefer: [C.ladybug, C.ladybugTop],
      huetchen: [C.hat, C.hatTop],
    };
    const LILAS: Partial<Record<PilzeSpeciesId, readonly string[]>> = {
      kristallschnecke: [C.crystal, C.crystalTop, C.crystalDeep],
      pustling: [C.puff, C.puffTop, C.puffDeep], // ein Hauch Lila im Weiß (Sättigung unter der Schwelle, Test unten)
    };
    expect(C.ladybug).toBe(FLIEGENPILZROT); // Fliegenpilzrot wie die Hüte
    expect(C.hat).toBe(FLIEGENPILZROT);
    const bad: string[] = [];
    for (const id of PILZE_IDS) {
      const parts = PILZE_FINE_MODELS[id];
      for (const c of colorsOf(parts)) {
        if (isRed(c) && !REDS[id]?.includes(c)) bad.push(`${id}: Rot ${c}`);
        if (Math.min(...GOLDS.map((g) => deltaE(c, g))) < 15) bad.push(`${id}: Gold ${c}`);
        const [h, sat] = hueSat(c);
        if (h >= 250 && h <= 320 && sat > 0.25 && !LILAS[id]?.includes(c)) bad.push(`${id}: Lila ${c}`);
      }
      for (const p of parts) if (p[9]?.halo) bad.push(`${id}: leuchtet ${p[6]}`);
      if (parts.filter((p) => p[8] && p[6] === '#ffffff').length !== 4) bad.push(`${id}: Glanzpunkte`);
    }
    expect(bad).toEqual([]);
    // der Pustling ist weiß (kaum Farbe: Abstand zwischen hellstem und dunkelstem Kanal unter 10 %), nicht lila
    const chroma = (c: string) => {
      const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
      return Math.max(...v) - Math.min(...v);
    };
    for (const c of LILAS.pustling!) expect(chroma(c), c).toBeLessThan(0.1);
  });

  it('das Fragezeichen und das Herz stehen über dem Kopf: kein Modell ragt über ihre Höhe (`labelHeight`)', () => {
    const c = { h: 1, ground: 'moss', deco: null, region: 'pilze', solid: false } as const;
    for (const id of PILZE_IDS) {
      const top = Math.max(...PILZE_FINE_MODELS[id].map((p) => p[2] + p[5])) * PILZE_SPECIES[id].scale;
      expect(top, id).toBeLessThan(labelHeight({ species: id, mode: 'wander' }, c, 0));
    }
  });

  it('jede Art sieht aus wie im Konzept; die kleinen sind groß genug zu sehen', () => {
    const C = PILZE_ANIMAL_COLORS;
    const M = PILZE_MODELS;
    const top = (ps: readonly Part[]) => Math.max(...ps.map((p) => p[2] + p[5]));
    const of = (ps: readonly Part[], color: string) => ps.filter((p) => p[6] === color);
    const size = (id: PilzeSpeciesId) => {
      const h = hull(PILZE_FINE_MODELS[id]);
      return Math.max(...h.map(([a, b]) => b - a)) * PILZE_SPECIES[id].scale;
    };
    // die Kristallschnecke: ein Haus aus lila Kristall auf einem flachen Fuß, zwei Fühler
    expect(of(M.kristallschnecke, C.crystal).length).toBeGreaterThanOrEqual(2);
    expect(of(M.kristallschnecke, C.snailDeep).length).toBeGreaterThanOrEqual(2);
    // die Spitzmaus: eine lange Nase vorn mit Spitze in Pfirsich, ein dünner Schwanz
    expect(of(M.spitzmaus, C.nose)).toHaveLength(1);
    expect(Math.max(...M.spitzmaus.map(([f, , , l]) => f + l))).toBeGreaterThanOrEqual(0.32);
    // der Marienkäfer: rot mit schwarzen Punkten, sechs Beinchen
    expect(of(M.marienkaefer, C.black).filter((p) => p[5] <= 0.05 && p[2] > 0).length).toBeGreaterThanOrEqual(6);
    expect(M.marienkaefer.filter((p) => p[2] === 0)).toHaveLength(6);
    // das Rotkehlchen: orange Brust und Gesicht
    expect(of(M.rotkehlchen, C.breast)).toHaveLength(2);
    // die Kröte: breiter als lang, flach, Augenhöcker
    const toad = hull(M.kroete);
    expect(toad[1]![1] - toad[1]![0]).toBeGreaterThanOrEqual(0.3);
    expect(top(M.kroete)).toBeLessThan(0.25);
    // der Hirschkäfer: rötliches Geweih vorn (kein Rot), mit runden Enden
    expect(of(M.hirschkaefer, C.antler).length).toBeGreaterThanOrEqual(6);
    expect(isRed(C.antler)).toBe(false);
    // das Hütchen: ein Pilzkind mit rotem Hut und cremeweißen Tupfen, der Hut breiter als der Stiel
    expect(of(M.huetchen, C.dot).length).toBeGreaterThanOrEqual(4);
    const hat = of(M.huetchen, C.hat);
    const stalk = of(M.huetchen, C.stalk);
    expect(Math.max(...hat.map((p) => p[4]))).toBeGreaterThan(Math.max(...stalk.map((p) => p[4])) * 1.5);
    // der Pustling: ein runder Ball, etwa so breit wie hoch wie lang
    const ball = hull(M.pustling).map(([a, b]) => b - a);
    expect(Math.max(...ball) / Math.min(...ball)).toBeLessThan(1.25);
    // die Kleinen sind im Spiel mindestens eine halbe Feldbreite groß, keins länger oder höher als 1,6 Felder
    for (const id of PILZE_IDS) expect(size(id), id).toBeGreaterThanOrEqual(0.7);
    for (const id of PILZE_IDS) expect(size(id), id).toBeLessThan(1.6);
    // der Marienkäfer ist groß wie ein Huhn: so hoch wie das Rotkehlchen ohne Kopf, so breit wie die Kröte
    expect(hull(M.marienkaefer)[1]![1] * PILZE_SPECIES.marienkaefer.scale).toBeGreaterThan(0.3);
  });
});

describe('Wohnorte, Lieblingsorte, Treffen', () => {
  const { ring, pond } = PILZE;
  /** Abstand (in Felder) eines Platzes zum Ring der Ellipse um `at` (0: auf ihr) */
  const toEllipse = (p: readonly [number, number], at: readonly [number, number], rx: number, ry: number) =>
    Math.abs(Math.hypot((p[0] - at[0]) / rx, (p[1] - at[1]) / ry) - 1) * Math.min(rx, ry);

  it('jeder Lieblingsort liegt an seinem Ort (Platz, Ringweg, Ufer des Tauteichs)', () => {
    for (const { species, place, at } of PILZE.animals as readonly PilzHaunt[]) {
      if (place === 'ringweg') expect(toEllipse(at, ring.at, ring.rx, ring.ry), species).toBeLessThanOrEqual(1);
      else if (place === 'tauteich') expect(toEllipse(at, pond.at, pond.rx, pond.ry), species).toBeLessThanOrEqual(2);
      else {
        const p = PILZE.places[place];
        expect(Math.hypot(at[0] - p.at[0], at[1] - p.at[1]), species).toBeLessThan(p.r);
      }
    }
    expect(Object.fromEntries((PILZE.animals as readonly PilzHaunt[]).map((a) => [a.species, a.place]))).toEqual({
      kristallschnecke: 'ringweg',
      spitzmaus: 'beerenwest',
      marienkaefer: 'huepfhuete',
      rotkehlchen: 'beerenost',
      kroete: 'tauteich',
      hirschkaefer: 'moospolster',
      huetchen: 'tanzkreis',
      pustling: 'pustepilze',
    });
  });

  it.each(SEEDS)(
    'Seed %i: alle 32 Tiere wohnen auf eigenen, zu Fuß erreichbaren Feldern des Pilzwalds, die ersten an ihrem Lieblingsort',
    (seed) => {
      const w = pilzWorld(seed);
      const reach = new Set(reachable(w, [], w.homes.pilze.wake[0]!).map(key));
      const bad: string[] = [];
      const seen = new Set<string>();
      for (const { id } of regionAnimalList(pilzeRegion)) {
        const at = w.spawns.get(id);
        if (!at) {
          bad.push(`${id}: kein Wohnort`);
          continue;
        }
        if (seen.has(key(at))) bad.push(`${id}: Feld doppelt`);
        seen.add(key(at));
        const c = w.cell(...at);
        // kleine Pilze (flach, begehbar) dürfen auf einem Wohnplatz liegen (PZ4)
        const deco = c.deco && c.deco !== 'pilzchen';
        if (w.realm(...at) !== 'pilze' || c.solid || c.garden || deco || c.ground === 'water' || !reach.has(key(at)))
          bad.push(`${id}: ${key(at)} ${c.ground} ${c.deco}`);
      }
      const first = (id: PilzeSpeciesId) => w.spawns.get(animalId('pilze', id))!;
      for (const { species, place, at } of PILZE.animals as readonly PilzHaunt[]) {
        const r = place === 'ringweg' || place === 'tauteich' ? 2 : PILZE.places[place].r;
        if (cheb(first(species), fieldOf(seed, at)) > Math.ceil(r) + 1) bad.push(`${species} nicht an seinem Ort`);
      }
      // die Kröte am Ufer: ein Nachbarfeld (auch schräg, bis zwei weit) ist Wasser des Tauteichs
      const [tx, ty] = first('kroete');
      let wet = false;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) if (w.cell(tx + dx, ty + dy).ground === 'water') wet = true;
      if (!wet) bad.push('kroete nicht am Tauteich');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 6), [1, 7]))(
    'Seed %i: jedes Tier lässt sich treffen: Hineinlaufen, es singt einmal, ist getroffen und folgt stumm',
    (seed) => {
      const w = pilzWorld(seed);
      const s0 = { ...initialState(w, {}), sleeping: false };
      const bad: string[] = [];
      for (const { id } of regionAnimalList(pilzeRegion)) {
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
    'Seed %i: frei umher laufen die Tiere nie ins Wasser, nie auf Festes, nie aus dem Pilzwald',
    (seed) => {
      const w = pilzWorld(seed);
      let s: State = { ...initialState(w, {}), sleeping: false };
      const ids = new Set(regionAnimalList(pilzeRegion).map((a) => a.id));
      for (let i = 0; i < 400; i++) s = step(s, w, { type: 'tick' }).state;
      const bad = s.animals
        .filter((a) => ids.has(a.id))
        .filter(
          (a) =>
            standHeight(w, s.openGates, a.x, a.y) === null ||
            w.cell(a.x, a.y).ground === 'water' ||
            w.realm(a.x, a.y) !== 'pilze',
        )
        .map((a) => `${a.id} auf ${a.x},${a.y}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne sein Paket und ohne Schalter haben die Tiere des Pilzwalds keine Wohnorte und fehlen', () => {
    const w = worldOf(1, PACKS);
    expect([...w.spawns.keys()].filter((id) => id.startsWith('pilze:'))).toEqual([]);
    expect(initialState(w, {}).animals.some((a) => a.id.startsWith('pilze:'))).toBe(false);
    const off = withoutLive('pilze', () => createWorld(2, [...PACKS, PILZE_PACK]));
    expect([...off.spawns.keys()].filter((id) => id.startsWith('pilze:'))).toEqual([]);
    expect(initialState(off, {}).animals.some((a) => a.id.startsWith('pilze:'))).toBe(false);
  });
});

describe('Leiste, Begegnung, Futter, Einzug', () => {
  it('die Leiste zeigt im Pilzwald genau seine acht Arten; getroffen genügt zum Abhaken', () => {
    const w = pilzWorld(1);
    const s = { ...initialState(w, {}), met: ['pilze:kroete:3', 'pilze:pustling', 'pilze:spitzmaus'] };
    const groups = slots(s, 'pilze');
    expect(groups).toHaveLength(1);
    const bar = groups[0]!;
    expect(bar.map((x) => x.species)).toEqual(PILZE_IDS);
    expect(bar.filter((x) => x.met).map((x) => x.species)).toEqual(['spitzmaus', 'kroete', 'pustling']);
  });

  it('je Art eine Begegnung bei ihren Tieren, wo sie gerade sind, gefunden mit dem ersten getroffenen Tier, ohne Zeichen', () => {
    const w = pilzWorld(1);
    const s = initialState(w, {});
    expect(MEET_SIGHTS.map((x) => x.id)).toEqual(PILZE_IDS.map((id) => `pilze:${id}`));
    // zuerst Schnirkel am Bett während der Öffnung (PZ11, mitwachsen-schnirkel-bote.test.ts), die Arten, die Orte, die
    // antworten (PZ7), dann das Blatt der Hutrutsche (PZ8, mitwachsen-hutrutsche.test.ts), Schnirkel (PZ10,
    // mitwachsen-schnirkel.test.ts), der Sitz am Halt des Karussells (PZ9, mitwachsen-karussell.test.ts), der Sitz der
    // Schneckenbahn am Pilzbett (#352 F5, mitwachsen-schneckenbahn.test.ts), das Schirmchen (#352 F6,
    // mitwachsen-schirmchen.test.ts) und der Fuß der Rampe des Weltenpilzes bis zum Rückblick (PZ13,
    // mitwachsen-pilze-fest.test.ts)
    expect(pack.sights![0]!.id).toBe('pilze:schnirkel-tor');
    expect(pack.sights!.slice(1, -6)).toEqual([...MEET_SIGHTS, ...ORTE_SIGHTS]);
    expect(pack.sights!.slice(-6).map((x) => x.id)).toEqual([
      'halt:hutrutsche',
      'halt:schnirkel',
      'halt:karussell',
      'halt:schneckenbahn',
      'halt:schirmchen',
      'pilze:weltenpilz',
    ]);
    for (const [i, sight] of MEET_SIGHTS.entries()) {
      const id = PILZE_IDS[i]!;
      const first = s.animals.find((a) => a.id === animalId('pilze', id))!;
      expect(sight.cells(w, s)).toContainEqual([first.x, first.y]);
      expect(sight.roams).toBe(true);
      expect(sight.once).toBe(true);
      expect(sight.cells(w, { ...s, animals: [] })).toEqual([w.spawns.get(animalId('pilze', id))]);
      expect(sight.done?.(s)).toBe(false);
      expect(sight.done?.({ ...s, met: [`pilze:${id}:4`] })).toBe(true);
      expect(sight.done?.({ ...s, met: [`wasser:${id}`] })).toBe(false);
      expect(sight.marks?.(w, s)).toEqual([]);
      expect(sight.call(w, [3, 4])).toEqual({ type: 'meet', x: 3, y: 4, voice: id });
    }
    expect(Math.min(...GOLDS.map((g) => deltaE(PILZE_SPECIES_MARK, g)))).toBeGreaterThanOrEqual(15);
  });

  it.each([1, 7])(
    'Seed %i: Glitzi führt vom Pilzbett aus zu den Tieren; wer getroffen ist, lockt nicht mehr',
    (seed) => {
      const w = pilzWorld(seed);
      const bed = w.homes.pilze.bed;
      const s = { ...initialState(w, {}), sleeping: false, player: { x: bed[0], y: bed[1] + 1, dir: 's' as Dir } };
      const ids = goalsOf(s, w, sightsOf([PILZE_PACK])).map((g) => g.sight.id);
      expect(ids).toEqual(expect.arrayContaining(PILZE_IDS.map((id) => `pilze:${id}`)));
      const met = { ...s, met: ['pilze:kroete', 'pilze:huetchen:2'] };
      const left = goalsOf(met, w, sightsOf([PILZE_PACK])).map((g) => g.sight.id);
      expect(left).not.toContain('pilze:kroete');
      expect(left).not.toContain('pilze:huetchen');
      expect(left).toContain('pilze:pustling');
    },
  );

  it('der Ruf: die eigene Stimme der Art, leise; die Ansicht spielt ihn, andere Ereignisse und andere Arten nicht', () => {
    for (const id of PILZE_IDS) {
      const score = meetScore(id);
      expect(score.map((t) => t[0])).toEqual([...PILZE_SPECIES[id].tone.notes]);
      for (const t of score) expect(t[3]).toBeLessThanOrEqual(0.05);
      expect(pack.view?.score?.({ type: 'meet', x: 0, y: 0, voice: id })).toEqual(score);
    }
    expect(meetScore('hase')).toEqual([]);
    expect(meetScore('reiher')).toEqual([]);
    expect(meetScore('toString')).toEqual([]);
    expect(pack.view?.score?.({ type: 'geysir', x: 0, y: 0, n: 1 })).toBeUndefined();
  });

  it('Futter am Pilzbett: die Tiere zu Hause freuen sich; Erdbeerfresser schnappen nach Walderdbeeren, nie nach Pilzen', () => {
    expect([...ERDBEER_EATERS].sort()).toEqual(['huetchen', 'kristallschnecke', 'rotkehlchen', 'spitzmaus']);
    const w = pilzWorld(1);
    const { food } = w.homes.pilze;
    const home = PILZE_IDS.map((id) => ({ id: animalId('pilze', id), mode: 'home', realm: 'pilze' as const }));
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
    const events: ChoreEvent[] = [];
    expect(chore(hands({ basket: true, fruit: 'walderdbeeren' }), w, ...food, events)).toBe(true);
    const fed = events.find((e): e is Extract<ChoreEvent, { type: 'feed' }> => e.type === 'feed')!;
    expect(fed.fruit).toBe('walderdbeeren');
    expect(fed.ids).toEqual(home.map((a) => a.id));
    expect(
      fed.ids
        .filter((id) => snaps(id, fed.food, fed.fruit))
        .map(speciesOf)
        .sort(),
    ).toEqual([...ERDBEER_EATERS].sort());
    // kein Tier des Pilzwalds frisst Pilze (Konzept: „Pilze sind hier nie Futter“)
    for (const id of PILZE_IDS) expect(snaps(animalId('pilze', id), 'pilze'), id).toBe(false);
  });

  it('Einzug am Pilzbett: Funken in Moos-Lila, Weiß und Stielcreme, nicht die der Pilzschale der Grotte; kein Gold', () => {
    expect(homeSparks('pilze')).toBe(SPARKS.pilzwald);
    expect(homeSparks('pilze')).not.toBe(SPARKS.pilze);
    expect(homeSparks('wasser')).toBe(SPARKS.wasser);
    expect(homeSparks('lichtung')).toBe(SPARKS.lichtung);
    for (const c of SPARKS.pilzwald) expect(Math.min(...GOLDS.map((g) => deltaE(c, g))), c).toBeGreaterThanOrEqual(15);
  });
});
