// Die acht Tierarten der Wüstenwelt „Sandwelt“ (#217, Aufgabe 4 „Tiere“, Plan docs/games/wuestenwelt.md, Entwurf Teil C):
// Namen, Dopplung gegen alle Arten-Listen (auch die geplanten Welten), Töne (Pentatonik, einer je Treffen), Gangarten,
// Modelle (fein, Grundform als Umriss, kein Rot, kein Gold), das Chamäleon in seinen Farbtönen, Lieblingsorte an ihren
// Orten, Treffen und Folgen, Leiste und Begegnung (Glitzi führt hin), Futter und Wasser an der Oase. Wie die Tests der
// Tiere der Wald-Welt (worlds/wald/mitwachsen-wald-tiere.test.ts). Bis Aufgabe 14 nur mit dem Schalter gebaut
// (`tryLive('sand')`); ohne ihn bleibt die Welt des Kindes, wie sie ist (mitwachsen-sand-live.test.ts). Ganze Welten: im
// tiefen Lauf Seeds 1–20.
import { ERD_FINE, ERD_UP } from '../../../../data/games/worlds/sand/mitwachsen-erdmaennchen-model';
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
import {
  DATE_EATERS,
  DRINKERS,
  FIG_EATERS,
  SAND_BEINGS,
  SAND_SPECIES,
  type SandSpeciesId,
} from '../../../../data/games/mitwachsen-sand';
import { tryLive, withoutLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { SAND, type SandHaunt } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import {
  CHAMAELEON_HUES,
  CHAMAELEON_TINTS,
  SAND_ANIMAL_COLORS,
  SAND_ANIMAL_FINE,
  SAND_FINE_MODELS,
  SAND_MODELS,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-models';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { slots } from '../../mitwachsen-album';
import { chore, type ChoreEvent, type Hands } from '../../mitwachsen-chores';
import { snaps } from '../../mitwachsen-gait';
import { migrate, newWorld, progressFrom, withProgress } from '../../mitwachsen-save';
import { addModels } from '../../mitwachsen-packs';
import { TINT_TICKS, labelHeight, tintOf } from '../../mitwachsen-roost';
import { SIGHT_OF, goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, kesselPlace, standHeight } from '../../mitwachsen-world';
import { PACKS, SAND_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placeSand } from './mitwachsen-sand';
import { MEET_SIGHTS, SAND_IDS, meetId, meetScore } from './mitwachsen-sand-tiere';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('sand');
  addModels(pack.models, pack.roosts, {}, pack.outlines, pack.curls, pack.tints); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('sand', false));

const SEEDS = seedsFor(seedRange(1, 20), [1, 140]);
const sandRegion = REGIONS.find((r) => r.id === 'sand')!;
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/** Lage einer Stelle des Grundrisses in der Welt eines Seeds */
const fieldOf = (seed: number, p: readonly [number, number]): Point =>
  (kesselPlace(seed, SAND_PACK) as ReturnType<typeof placeSand>).at(...p);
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
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test der Oase */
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

/**
 * Alle Arten-Listen (Entwurf Teil C, „Dopplungsprüfung gegen alle Arten-Listen wie im Wald“): die gebauten aus dem Spiel
 * und die geplanten der Wasserwelt und des Pilzwalds (nur in der Doku, darum hier als Namen), dazu die gestrichenen
 * Wüstentiere, die eine Art doppeln würden (Wüstenigel, Gecko) und die Wesen der Pyramide, die keine Arten werden
 */
const PLANNED = [
  'Otter',
  'Krebs',
  'Seestern',
  'Möwe',
  'Fisch',
  'Pelikan',
  'Delfin',
  'Kristallschnecke',
  'Schnecke',
  'Maus',
  'Erdmännchen',
];
/** Kern eines Namens ohne Beiwort: „Waldkauz-Küken“ → „waldkauz“, „Eisbärkind“ bleibt */
const stem = (name: string) => name.toLowerCase().replace(/-(küken|kind|baby)$/, '');

describe('Die acht Tierarten der Wüste', () => {
  it('Namen und Reihenfolge wie im Entwurf, je vier, nur in der Wüste', () => {
    expect(SAND_IDS).toEqual([
      'kamel',
      'fennek',
      'springmaus',
      'strauss',
      'sandflughuhn',
      'oryx',
      'klippschliefer',
      'chamaeleon',
    ]);
    expect(SAND_IDS.map((id) => SAND_SPECIES[id].name)).toEqual([
      'Kamel',
      'Fennek',
      'Springmaus',
      'Strauß',
      'Sandflughuhn',
      'Oryx',
      'Klippschliefer',
      'Chamäleon',
    ]);
    expect(sandRegion.animals.map((a) => a.species)).toEqual(SAND_IDS);
    expect(sandRegion.herd).toBe(4);
    expect(regionAnimalList(sandRegion)).toHaveLength(32);
    expect(Object.keys(SAND_BEINGS)).toEqual([...SAND_IDS, 'erdmaennchen']); // dazu die Erdmännchen, der Bote (Aufgabe 10)
    for (const id of SAND_IDS) {
      expect(SPECIES[id], id).toBe(SAND_SPECIES[id]);
      for (const r of REGIONS.filter((g) => g.id !== 'sand'))
        expect(r.animals.some((a) => a.species === id)).toBe(false);
      expect(speciesOf(`sand:${id}:4`)).toBe(id);
    }
    expect(SAND.animals.map((a) => a.species)).toEqual(SAND_IDS);
  });

  it('keine Dopplung gegen alle Arten-Listen: gebaute Welten, Boten und die geplanten Welten', () => {
    const others = Object.values(SPECIES).filter((s) => !(s.id in SAND_BEINGS));
    const taken = new Set([...others.map((s) => stem(s.name)), ...PLANNED.map(stem)]);
    for (const id of SAND_IDS) {
      expect(taken.has(stem(SAND_SPECIES[id].name)), id).toBe(false);
      expect(others.some((s) => s.id === id)).toBe(false);
    }
    expect(new Set(SAND_IDS.map((id) => stem(SAND_SPECIES[id].name))).size).toBe(8);
    // die Grenzfälle des Entwurfs sind andere Arten: der Fennek ist der dritte Fuchs (behalten), das Chamäleon keine Eidechse
    expect(SPECIES.fuchs.name).not.toBe(SAND_SPECIES.fennek.name);
    expect(SPECIES.polarfuchs.name).not.toBe(SAND_SPECIES.fennek.name);
    expect(SPECIES.eidechse.name).not.toBe(SAND_SPECIES.chamaeleon.name);
    // gestrichen: Wüstenigel (doppelt den Igel) und Gecko (zu nah an der Eidechse), Skorpione und Schlangen gibt es nicht
    for (const name of SAND_IDS.map((id) => SAND_SPECIES[id].name))
      expect(name).not.toMatch(/igel|gecko|skorpion|schlange/i);
  });

  it('Töne: einer je Art, aus der Pentatonik, kurz und leise, je höher desto leiser; jeder Ruf anders', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const tone = (id: SandSpeciesId) => SAND_SPECIES[id].tone;
    expect(tone('kamel').notes).toEqual([196]); // tiefes Brummen G3
    expect(tone('fennek').notes).toEqual([659.25]); // Fiepen E5
    expect(tone('springmaus').notes).toEqual([523.25]); // „pip“ C5
    expect(tone('strauss').notes).toEqual([220]); // „Umm“ A3
    expect(tone('sandflughuhn').notes).toEqual([293.66]); // Gurren D4
    expect(tone('oryx').notes).toEqual([196]); // „Mmh“ G3
    expect(tone('klippschliefer').notes).toEqual([440]); // Quieken A4
    expect(tone('chamaeleon').notes).toEqual([329.63]); // ganz leises „plopp“ E4
    for (const id of SAND_IDS) {
      const t = tone(id);
      expect(t.notes, id).toHaveLength(1); // einmal (Entwurf: „einmal“)
      for (const f of t.notes)
        expect(PENTA, `${id} ${f}`).toContain(((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12);
      expect(t.slide ?? 1, id).toBe(1); // kein Gleiten aus der Pentatonik hinaus
      expect(t.notes.length * t.len + (t.notes.length - 1) * t.gap, id).toBeLessThanOrEqual(0.4); // ein kurzer Ruf
      expect(t.gain ?? 0, id).toBeLessThanOrEqual(0.12);
      if (Math.max(...t.notes) > 523.25) expect(t.gain ?? 0, `${id}: hoch und leise`).toBeLessThanOrEqual(0.08);
    }
    // jeder Ruf ist anders (Kamel und Oryx beide G3: das Kamel brummt lang im Dreieck, der Oryx kurz und weich)
    expect(new Set(SAND_IDS.map((id) => JSON.stringify(tone(id)))).size).toBe(8);
    expect(tone('kamel').wave).not.toBe(tone('oryx').wave);
    expect(tone('kamel').len).toBeGreaterThan(tone('oryx').len);
    // das Chamäleon ist das leiseste (im Entwurf stumm: seine Antwort ist die Farbe)
    for (const id of SAND_IDS.filter((x) => x !== 'chamaeleon'))
      expect(tone('chamaeleon').gain!, id).toBeLessThan(tone(id).gain!);
    expect(Object.fromEntries(SAND_IDS.map((id) => [id, SAND_SPECIES[id].gait]))).toEqual({
      kamel: 'watscheln',
      fennek: 'huschen',
      springmaus: 'huepfen',
      strauss: 'huschen',
      sandflughuhn: 'flattern',
      oryx: undefined,
      klippschliefer: 'watscheln',
      chamaeleon: 'robben',
    });
  });

  it('das Paket trägt die Modelle ein (fein, die Grundform als Umriss) und die Farbtöne des Chamäleons', () => {
    for (const id of SAND_IDS) {
      expect(SPECIES[id].parts, id).toBe(SAND_FINE_MODELS[id]);
      expect(SPECIES[id].outline, id).toBe(SAND_MODELS[id]);
      expect(SAND_MODELS[id].length, id).toBeGreaterThan(8);
      expect(SPECIES[id].roost, id).toBeUndefined();
      if (id === 'chamaeleon') expect(SPECIES[id].tints, id).toBe(CHAMAELEON_TINTS);
      else expect(SPECIES[id].tints, id).toBeUndefined();
    }
    // dazu die Erdmännchen, der Bote (Aufgabe 10): aufrecht, fein; die Grundform als Umriss von „Noch nicht“
    expect(Object.keys(pack.models ?? {})).toEqual([...SAND_IDS, 'erdmaennchen']);
    expect(Object.keys(pack.outlines ?? {})).toEqual([...SAND_IDS, 'erdmaennchen']);
    expect(SPECIES.erdmaennchen.parts).toBe(ERD_FINE);
    expect(SPECIES.erdmaennchen.outline).toBe(ERD_UP);
    expect(pack.tints).toEqual({ chamaeleon: CHAMAELEON_TINTS });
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

describe('Feinheit und Farben der Tiere der Wüste', () => {
  it('Zusatzteile in der Hülle (±0,05), stecken in nichts, berühren ihr Teil; Muster je Material; Grundform bleibt', () => {
    const bad: string[] = [];
    for (const id of SAND_IDS) {
      const { extra, by } = SAND_ANIMAL_FINE[id];
      const base = SAND_MODELS[id];
      const fine = SAND_FINE_MODELS[id];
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
    const models = [
      ...SAND_IDS.map((x) => [x, SAND_FINE_MODELS[x]] as const),
      ...CHAMAELEON_TINTS.map((t, i) => [`chamaeleon-${i}`, t] as const),
    ];
    for (const [id, parts] of models) {
      for (const c of colorsOf(parts)) {
        if (isRed(c)) bad.push(`${id}: Rot ${c}`);
        if (Math.min(...GOLDS.map((g) => deltaE(c, g))) < 15) bad.push(`${id}: Gold ${c}`);
        const [h, sat] = hueSat(c);
        if (h >= 250 && h <= 320 && sat > 0.25) bad.push(`${id}: Lila ${c}`);
      }
      for (const p of parts) if (p[9]?.halo) bad.push(`${id}: leuchtet ${p[6]}`);
      // große Augen mit Glanzpunkt (vier Flächen Auge, vier Glanzpunkte: `eyes`)
      if (parts.filter((p) => p[8] && p[6] === '#ffffff').length !== 4) bad.push(`${id}: Glanzpunkte`);
    }
    expect(bad).toEqual([]);
  });

  it('das Fragezeichen und das Herz stehen über dem Kopf: kein Modell ragt über ihre Höhe (`labelHeight`)', () => {
    const c = { h: 1, ground: 'sand', deco: null, region: 'sand', solid: false } as const;
    for (const id of SAND_IDS) {
      const top = Math.max(...SAND_FINE_MODELS[id].map((p) => p[2] + p[5])) * SAND_SPECIES[id].scale;
      expect(top, id).toBeLessThan(labelHeight({ species: id, mode: 'wander' }, c, 0));
    }
  });

  it('die kleinen Arten sind seit dem Review der Wüste (#217) im Spiel 1,5-mal so groß wie vorher; Kamel und Strauß bleiben', () => {
    // vorher (bis zum Review): Größe je Art und Höhe bzw. Länge des Modells mal Größe im Spiel (Felder)
    const BEFORE = {
      fennek: { scale: 1.3, high: 0.62 * 1.3 },
      springmaus: { scale: 1.5, high: 0.39 * 1.5 },
      sandflughuhn: { scale: 1.25, high: 0.53 * 1.25 },
      klippschliefer: { scale: 1.3, high: 0.27 * 1.3 },
      chamaeleon: { scale: 1.35, high: 0.32 * 1.35 },
    } as const;
    const high = (id: SandSpeciesId) =>
      Math.max(...SAND_FINE_MODELS[id].map((p) => p[2] + p[5])) * SAND_SPECIES[id].scale;
    for (const [id, was] of Object.entries(BEFORE) as [keyof typeof BEFORE, (typeof BEFORE)[keyof typeof BEFORE]][]) {
      expect(high(id), id).toBeGreaterThanOrEqual(1.45 * was.high);
      expect(high(id), id).toBeLessThan(1.4); // nie viel höher als das Kamel (1,2) und die Figur
    }
    expect([SAND_SPECIES.kamel.scale, SAND_SPECIES.strauss.scale]).toEqual([1.6, 1.5]);
    // der Oryx war schon vorher fast so hoch wie das Kamel (0,75 × 1,45 Felder): 1,5-mal so groß ginge nicht unter die
    // Höhe von 1,4 Feldern. Er wird so groß, wie es darunter geht, mindestens 1,25-mal so groß (Größe 1,45 → 1,8)
    const oryxBefore = 0.75 * 1.45;
    expect(high('oryx')).toBeGreaterThanOrEqual(1.25 * oryxBefore);
    expect(high('oryx')).toBeLessThan(1.4);
    expect(SAND_SPECIES.oryx.scale / 1.45).toBeGreaterThanOrEqual(1.24);
  });

  it('jede Art sieht aus wie im Entwurf', () => {
    const C = SAND_ANIMAL_COLORS;
    const top = (ps: readonly Part[]) => Math.max(...ps.map((p) => p[2] + p[5]));
    const of = (ps: readonly Part[], color: string) => ps.filter((p) => p[6] === color);
    // das Kamel: zwei runde Höcker obenauf, lange Beine, Wimpern über den Augen
    const camel = SAND_MODELS.kamel;
    const humps = of(camel, C.camelDeep).filter((p) => p[2] >= 0.48 && p[2] < 0.6 && p[5] >= 0.1);
    expect(humps).toHaveLength(2);
    expect(Math.max(...camel.filter((p) => p[2] === 0).map((p) => p[5]))).toBeGreaterThanOrEqual(0.3);
    expect(of(camel, C.lash).filter((p) => p[2] > 0.7).length).toBeGreaterThanOrEqual(4);
    // der Fennek: riesige Ohren, zusammen höher als der Kopf
    const fox = SAND_MODELS.fennek;
    const head = fox.find((p) => p[6] === C.fox && p[2] === 0.18)!;
    expect(top(fox) - (head[2] + head[5])).toBeGreaterThan(head[5]);
    expect(of(fox, C.foxEar)).toHaveLength(4);
    // die Springmaus: steht aufrecht (höher als lang ohne Schwanz), langer Schwanz (länger als ihr Körper) mit dunklem
    // Puschel, große Hinterfüße und kräftige Sprungbeine
    const jerboa = SAND_MODELS.springmaus;
    expect(-Math.min(...jerboa.map((p) => p[0]))).toBeGreaterThan(0.5);
    expect(of(jerboa, C.tuft)).toHaveLength(1);
    const trunk = jerboa.filter((p) => p[0] > -0.2);
    expect(top(trunk)).toBeGreaterThan(
      Math.max(...trunk.map((p) => p[0] + p[3])) - Math.min(...trunk.map((p) => p[0])),
    );
    expect(
      Math.max(
        ...of(jerboa, C.jerboaDeep)
          .filter((p) => p[2] === 0)
          .map((p) => p[3]),
      ),
    ).toBeGreaterThanOrEqual(0.2);
    // der Strauß: dunkle Federkugel auf langen Beinen, weißer Schwanz, langer Hals; der größte Kopf hoch oben
    const ostrich = SAND_MODELS.strauss;
    const legs = Math.max(...ostrich.filter((p) => p[2] === 0).map((p) => p[5]));
    expect(legs).toBeGreaterThanOrEqual(0.3); // höher als die Federkugel dick ist
    expect(legs).toBeGreaterThan(Math.max(...of(ostrich, C.ostrich).map((p) => p[5])));
    expect(of(ostrich, C.white).length).toBeGreaterThanOrEqual(3);
    expect(top(ostrich)).toBeGreaterThan(0.7);
    // das Sandflughuhn: dunkles Brustband vorn und an den Seiten; helle Tupfen (fein)
    expect(of(SAND_MODELS.sandflughuhn, C.band)).toHaveLength(3);
    expect(of(SAND_FINE_MODELS.sandflughuhn, C.dot).length).toBeGreaterThanOrEqual(6);
    // der Oryx: weiß mit braunem Band, braunen Socken und zwei langen, geraden Spießhörnern schräg nach hinten hinauf
    // (Review der Wüste, #217; vorher kurze Hörnchen): je Horn länger als der Kopf, oben stumpf
    const oryx = SAND_MODELS.oryx;
    const horns = of(oryx, C.horn);
    expect(horns).toHaveLength(8);
    const oryxHead = oryx.find((p) => p[6] === C.oryx && p[3] === 0.2)!;
    const hornLen = Math.hypot(
      Math.max(...horns.map((p) => p[0] + p[3])) - Math.min(...horns.map((p) => p[0])),
      top(horns) - Math.min(...horns.map((p) => p[2])),
    );
    expect(hornLen).toBeGreaterThan(oryxHead[3]);
    expect(top(horns)).toBeGreaterThan(oryxHead[2] + oryxHead[5] + 0.15);
    expect(of(oryx, C.oryxBrown).length).toBeGreaterThanOrEqual(6);
    // der Klippschliefer: rund und niedrig, rundes Gesicht mit Ohren seitlich am Scheitel
    const hyrax = SAND_MODELS.klippschliefer;
    expect(top(hyrax)).toBeLessThan(0.3);
    expect(of(hyrax, C.hyraxDeep).filter((p) => p[2] >= 0.2)).toHaveLength(2);
    // das Chamäleon: Ringelschwanz (der Schwanz läuft nach hinten, hinunter und wieder nach vorn), Kugelaugen
    const cham = SAND_MODELS.chamaeleon;
    const tail = cham.filter((p) => p[0] < -0.16);
    expect(tail.length).toBeGreaterThanOrEqual(3);
    expect(Math.min(...tail.map((p) => p[2]))).toBeLessThan(0.05);
    expect(cham.filter((p) => p[6] === C.cham && p[4] === 0.045)).toHaveLength(2); // große Kugelaugen
    expect(Math.max(...tail.map((p) => p[2] + p[5])) - Math.min(...tail.map((p) => p[2]))).toBeGreaterThan(0.2);
  });

  it('das Chamäleon wechselt langsam reihum die Farbe: je Tier versetzt, gleiche Form, nur andere Farben', () => {
    expect(CHAMAELEON_TINTS.length).toBe(2 * CHAMAELEON_HUES.length - 2); // hin und zurück, ohne Sprung
    expect(CHAMAELEON_TINTS[0]).toBe(SAND_FINE_MODELS.chamaeleon);
    for (const t of CHAMAELEON_TINTS) {
      expect(t.map((p) => p.slice(0, 6))).toEqual(SAND_FINE_MODELS.chamaeleon.map((p) => p.slice(0, 6)));
      expect(t.map((p) => p[9])).toEqual(SAND_FINE_MODELS.chamaeleon.map((p) => p[9]));
    }
    expect(new Set(CHAMAELEON_TINTS.map((t) => t.find((p) => p[6] !== '#ffffff' && !p[8])?.[6])).size).toBe(
      CHAMAELEON_HUES.length,
    );
    // Augen, Glanzpunkte und Lächeln behalten ihre Farbe
    const C = SAND_ANIMAL_COLORS;
    for (const t of CHAMAELEON_TINTS)
      expect(t.filter((p) => p[6] === C.eye || p[6] === C.smile).length).toBeGreaterThan(4);
    // langsam: jeder Ton bleibt `TINT_TICKS` Takte (2 s), ein Tier läuft einmal durch alle, zwei Tiere wechseln versetzt
    expect(TINT_TICKS).toBeGreaterThanOrEqual(20);
    const a = { id: 'sand:chamaeleon', species: 'chamaeleon' as const };
    const seen = Array.from({ length: CHAMAELEON_TINTS.length * TINT_TICKS }, (_, t) => tintOf(a, t)!.i);
    expect(new Set(seen).size).toBe(CHAMAELEON_TINTS.length);
    for (let t = 1; t < seen.length; t++) if (seen[t] !== seen[t - 1]) expect(t % TINT_TICKS).toBe(0);
    expect(tintOf(a, 0)!.parts).toBe(CHAMAELEON_TINTS[tintOf(a, 0)!.i]);
    const ids = [1, 2, 3, 4].map((n) => tintOf({ id: animalId('sand', 'chamaeleon', n), species: 'chamaeleon' }, 0)!.i);
    expect(new Set(ids).size).toBeGreaterThan(1);
    // alle anderen Arten haben keine Farbtöne
    expect(tintOf({ id: 'sand:kamel', species: 'kamel' }, 100)).toBeUndefined();
  });
});

describe('Wohnorte, Lieblingsorte, Treffen', () => {
  it('jeder Lieblingsort liegt in seinem Ort des Grundrisses (Entwurf Teil C, „wohnt …“)', () => {
    for (const { species, place, at } of SAND.animals as readonly SandHaunt[]) {
      const p = SAND.places[place];
      expect(Math.hypot(at[0] - p.at[0], at[1] - p.at[1]), species).toBeLessThan(p.r);
    }
    expect(Object.fromEntries((SAND.animals as readonly SandHaunt[]).map((a) => [a.species, a.place]))).toEqual({
      kamel: 'wasserloch',
      fennek: 'spurenfeld',
      springmaus: 'kakteengarten',
      strauss: 'duenenkamm',
      sandflughuhn: 'wasserloch',
      oryx: 'singende',
      klippschliefer: 'felsen',
      chamaeleon: 'kruege',
    });
  });

  it.each(SEEDS)(
    'Seed %i: alle 32 Tiere wohnen auf eigenen, zu Fuß erreichbaren Feldern der Wüste, die ersten an ihrem Lieblingsort',
    (seed) => {
      const w = sandWorld(seed);
      const reach = new Set(reachable(w, [], w.homes.sand.wake[0]!).map(key));
      const bad: string[] = [];
      const seen = new Set<string>();
      for (const { id } of regionAnimalList(sandRegion)) {
        const at = w.spawns.get(id);
        if (!at) {
          bad.push(`${id}: kein Wohnort`);
          continue;
        }
        if (seen.has(key(at))) bad.push(`${id}: Feld doppelt`);
        seen.add(key(at));
        const c = w.cell(...at);
        if (w.realm(...at) !== 'sand' || c.solid || c.garden || c.ground === 'water' || !reach.has(key(at)))
          bad.push(`${id}: ${key(at)} ${c.ground}`);
      }
      const first = (id: SandSpeciesId) => w.spawns.get(animalId('sand', id))!;
      for (const { species, place } of SAND.animals as readonly SandHaunt[]) {
        const p = SAND.places[place];
        if (cheb(first(species), fieldOf(seed, p.at)) > Math.ceil(p.r)) bad.push(`${species} nicht an seinem Ort`);
      }
      // der Klippschliefer gleich am Sandsteinfelsen
      const [kx, ky] = first('klippschliefer');
      if (![-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => w.cell(kx + dx, ky + dy).deco === 'sandfels')))
        bad.push('klippschliefer nicht am Felsen');
      // Kamel und Sandflughuhn gleich am Wasserloch (höchstens zwei Felder vom Wasser)
      for (const id of ['kamel', 'sandflughuhn'] as const) {
        const [x, y] = first(id);
        const wet = [-2, -1, 0, 1, 2].some((dx) =>
          [-2, -1, 0, 1, 2].some((dy) => w.cell(x + dx, y + dy).ground === 'water'),
        );
        if (!wet) bad.push(`${id} nicht am Wasserloch`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 8), [1, 7]))(
    'Seed %i: jedes Tier lässt sich treffen: Hineinlaufen, es singt einmal, ist getroffen und folgt',
    (seed) => {
      const w = sandWorld(seed);
      const s0 = { ...initialState(w, {}), sleeping: false };
      const bad: string[] = [];
      for (const { id } of regionAnimalList(sandRegion)) {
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
        // Folgen ist stumm: 40 Takte hinterher kein Ruf mehr
        let s = r.state;
        for (let i = 0; i < 40; i++) {
          const n = step(s, w, { type: 'tick' });
          if (n.events.some((e) => e.type === 'sing' && e.id === id)) bad.push(`${id}: ruft beim Folgen`);
          s = n.state;
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 4), [1, 7]))(
    'Seed %i: frei umher laufen die Tiere nie ins Wasser, nie auf Festes, nie aus der Wüste',
    (seed) => {
      const w = sandWorld(seed);
      let s: State = { ...initialState(w, {}), sleeping: false };
      const ids = new Set(regionAnimalList(sandRegion).map((a) => a.id));
      for (let i = 0; i < 400; i++) s = step(s, w, { type: 'tick' }).state;
      const bad = s.animals
        .filter((a) => ids.has(a.id))
        .filter(
          (a) =>
            standHeight(w, s.openGates, a.x, a.y) === null ||
            w.cell(a.x, a.y).ground === 'water' ||
            w.realm(a.x, a.y) !== 'sand',
        )
        .map((a) => `${a.id} auf ${a.x},${a.y}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne ihr Paket und ohne Schalter haben die Tiere der Wüste keine Wohnorte und fehlen (noch nicht da)', () => {
    const w = worldOf(1, PACKS);
    expect([...w.spawns.keys()].filter((id) => id.startsWith('sand:'))).toEqual([]);
    expect(initialState(w, {}).animals.some((a) => a.id.startsWith('sand:'))).toBe(false);
    // ohne Schalter (seit #217 Aufgabe 14 an, zum Vergleich mit `withoutLive`; `worldOf` merkte sich die Welt mit ihm)
    const off = withoutLive('sand', () => createWorld(2, [...PACKS, SAND_PACK]));
    expect([...off.spawns.keys()].filter((id) => id.startsWith('sand:'))).toEqual([]);
  });
});

describe('Leiste, Begegnung, Futter und Wasser', () => {
  it('Spielstand: getroffene Arten und Tiere zu Hause bleiben über Speichern und Laden; zu Hause wohnen sie wieder am Zeltbett', () => {
    const w = sandWorld(1);
    const s0 = { ...initialState(w, {}), sleeping: false };
    const met = ['sand:kamel', 'sand:chamaeleon:3', 'sand:oryx'];
    const garden = [
      { id: 'sand:kamel', species: 'kamel' as const },
      { id: 'sand:chamaeleon:3', species: 'chamaeleon' as const },
    ];
    const saved = withProgress(newWorld('w1', 1, 'Wüste'), {
      met,
      garden,
      openGates: [],
      portals: [],
      position: [s0.player.x, s0.player.y],
      day: 2,
      heard: [],
      found: [],
      razed: [],
      packs: {},
    });
    const back = progressFrom(migrate(JSON.parse(JSON.stringify(saved)))!);
    expect(back.met).toEqual([...met].sort());
    expect(back.garden).toEqual(garden);
    const s = initialState(w, back);
    expect(s.met).toEqual([...met].sort());
    for (const { id } of garden) {
      const a = s.animals.find((t) => t.id === id)!;
      expect([a.mode, a.realm], id).toEqual(['home', 'sand']);
    }
    // die Leiste hakt sie ab, die Begegnung lockt nicht mehr
    expect(
      slots(s, 'sand')[0]!
        .filter((x) => x.met)
        .map((x) => x.species),
    ).toEqual(['kamel', 'oryx', 'chamaeleon']);
    expect(MEET_SIGHTS.filter((x) => x.done?.(s)).map((x) => x.id)).toEqual([
      'sand:kamel',
      'sand:oryx',
      'sand:chamaeleon',
    ]);
  });

  it('die Leiste zeigt in der Wüste genau ihre acht Arten; getroffen genügt zum Abhaken', () => {
    const w = sandWorld(1);
    const s = { ...initialState(w, {}), met: ['sand:oryx', 'sand:kamel:3', 'sand:chamaeleon'] };
    const groups = slots(s, 'sand');
    expect(groups).toHaveLength(1);
    const bar = groups[0]!;
    expect(bar.map((x) => x.species)).toEqual(SAND_IDS);
    expect(bar.filter((x) => x.met).map((x) => x.species)).toEqual(['kamel', 'oryx', 'chamaeleon']);
  });

  it('je Art eine Begegnung bei ihren Tieren, wo sie gerade sind, gefunden mit dem ersten getroffenen Tier, ohne Zeichen', () => {
    const w = sandWorld(1);
    const s = initialState(w, {});
    expect(MEET_SIGHTS.map((x) => x.id)).toEqual(SAND_IDS.map(meetId));
    expect(pack.sights).toEqual(expect.arrayContaining([...MEET_SIGHTS]));
    for (const [i, sight] of MEET_SIGHTS.entries()) {
      const id = SAND_IDS[i]!;
      const first = s.animals.find((a) => a.id === animalId('sand', id))!;
      expect(sight.cells(w, s)).toContainEqual([first.x, first.y]);
      expect(sight.roams).toBe(true);
      expect(sight.once).toBe(true); // höchstens ein leiser Ruf je Spieltag
      expect(sight.cells(w, { ...s, animals: [] })).toEqual([w.spawns.get(animalId('sand', id))]);
      expect(sight.done?.(s)).toBe(false);
      expect(sight.done?.({ ...s, met: [`sand:${id}:4`] })).toBe(true);
      expect(sight.done?.({ ...s, met: [`wald:${id}`] })).toBe(false);
      expect(sight.marks?.(w, s)).toEqual([]);
      expect(sight.call(w, [3, 4])).toEqual({ type: 'meet', x: 3, y: 4, voice: id });
      expect(Math.min(...GOLDS.map((g) => deltaE(sight.color, g)))).toBeGreaterThanOrEqual(15);
    }
    expect(SIGHT_OF.meet).toBeNull();
  });

  it.each([1, 7])(
    'Seed %i: Glitzi führt vom Zeltbett aus zu den Tieren; wer getroffen ist, lockt nicht mehr',
    (seed) => {
      const w = sandWorld(seed);
      const bed = w.homes.sand.bed;
      const s = { ...initialState(w, {}), sleeping: false, player: { x: bed[0], y: bed[1] + 1, dir: 's' as Dir } };
      const ids = goalsOf(s, w, sightsOf([SAND_PACK])).map((g) => g.sight.id);
      expect(ids).toEqual(expect.arrayContaining(SAND_IDS.map(meetId)));
      const met = { ...s, met: ['sand:kamel', 'sand:fennek:2'] };
      const left = goalsOf(met, w, sightsOf([SAND_PACK])).map((g) => g.sight.id);
      expect(left).not.toContain(meetId('kamel'));
      expect(left).not.toContain(meetId('fennek'));
      expect(left).toContain(meetId('chamaeleon'));
    },
  );

  it('der Ruf: die eigene Stimme der Art, leise; die Ansicht spielt ihn, andere Ereignisse und andere Arten nicht', () => {
    for (const id of SAND_IDS) {
      const score = meetScore(id);
      expect(score.map((t) => t[0])).toEqual([...SAND_SPECIES[id].tone.notes]);
      for (const t of score) expect(t[3]).toBeLessThanOrEqual(0.05);
      expect(view.score?.({ type: 'meet', x: 0, y: 0, voice: id })).toEqual(score);
    }
    expect(meetScore('hase')).toEqual([]);
    expect(meetScore('rehkitz')).toEqual([]);
    expect(view.score?.({ type: 'geysir', x: 0, y: 0, n: 1 })).toBeUndefined();
  });

  it('Futter und Wasser an der Oase: die Tiere zu Hause freuen sich; Datteln- und Feigenfresser schnappen, Kamel und Flughuhn trinken', () => {
    expect([...DATE_EATERS].sort()).toEqual(['kamel', 'klippschliefer', 'springmaus', 'strauss']);
    expect([...FIG_EATERS].sort()).toEqual(['chamaeleon', 'fennek', 'oryx', 'sandflughuhn']);
    expect([...DRINKERS].sort()).toEqual(['kamel', 'sandflughuhn']);
    const w = sandWorld(1);
    const { food, water } = w.homes.sand;
    // ein Tier jeder Art wohnt schon zu Hause auf der Wiese am Zeltbett
    const home = SAND_IDS.map((id) => ({ id: animalId('sand', id), mode: 'home', realm: 'sand' as const }));
    const away = { id: animalId('sand', 'kamel', 2), mode: 'wander', realm: 'sand' as const }; // nicht zu Hause
    const hands = (more: Partial<Hands>): Hands => ({
      tick: 10,
      picked: {},
      basket: false,
      shrooms: false,
      fish: false,
      bucket: false,
      packs: {},
      animals: [...home, away],
      ...more,
    });
    for (const fruit of ['datteln', 'feigen'] as const) {
      const events: ChoreEvent[] = [];
      expect(chore(hands({ basket: true, fruit }), w, ...food, events)).toBe(true);
      const fed = events.find((e): e is Extract<ChoreEvent, { type: 'feed' }> => e.type === 'feed')!;
      expect(fed.fruit).toBe(fruit);
      expect(fed.ids).toEqual(home.map((a) => a.id)); // alle zu Hause freuen sich …
      const eaters = fruit === 'datteln' ? DATE_EATERS : FIG_EATERS;
      // … und genau die Liebhaber dieser Frucht schnappen danach
      expect(
        fed.ids
          .filter((id) => snaps(id, fed.food, fed.fruit))
          .map(speciesOf)
          .sort(),
      ).toEqual([...eaters].sort());
    }
    const events: ChoreEvent[] = [];
    expect(chore(hands({ bucket: true }), w, ...water, events)).toBe(true);
    const poured = events.find((e): e is Extract<ChoreEvent, { type: 'pour' }> => e.type === 'pour')!;
    expect(poured.ids).toEqual(home.map((a) => a.id));
    expect(
      poured.ids
        .filter((id) => snaps(id, 'water'))
        .map(speciesOf)
        .sort(),
    ).toEqual(['kamel', 'sandflughuhn']);
  });
});
