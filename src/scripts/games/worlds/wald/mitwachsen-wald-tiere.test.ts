// Die acht Tierarten der Wald-Welt „Der Baumwald“ (#147, Aufgabe 4 „Alle acht Tierarten“, Plan docs/games/waldwelt.md,
// Entwurf Abschnitt A): Namen, Dopplung gegen alle Arten-Listen (auch die geplanten Welten), Töne (Pentatonik, einer je
// Treffen), Gangarten, Modelle (fein, Grundform als Umriss, nur die Kappe des Spechts rot), Lieblingsorte an ihren Orten,
// die jungen Spechte in ihren Löchern im Riesenbaum, Treffen und Folgen, Leiste und Begegnung (Glitzi führt hin), die
// Eicheln des Eichelhähers im Futtertrog. Wie die Tests der Tiere der Lava-Welt. Bis Aufgabe 12 nur mit dem Schalter
// gebaut (`tryLive('wald')`, hier geblieben); seit der Freischaltung ist `WALD_LIVE` an (mitwachsen-wald-live.test.ts).
// Ganze Welten: im tiefen Lauf Seeds 1–20.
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
import { WALD_BEINGS, WALD_SPECIES, type WaldSpeciesId } from '../../../../data/games/mitwachsen-wald';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { WALD, WALD_COLORS } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import {
  EICHELN,
  SPECHT_PEEK,
  WALD_ANIMAL_COLORS,
  WALD_ANIMAL_FINE,
  WALD_FINE_MODELS,
  WALD_MODELS,
} from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { slots } from '../../mitwachsen-album';
import { addModels } from '../../mitwachsen-packs';
import { roostDir } from '../../mitwachsen-roost';
import { SIGHT_OF, goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, kesselPlace, standHeight } from '../../mitwachsen-world';
import { PACKS, WALD_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placeWald } from './mitwachsen-wald';
import { burgSpots } from './mitwachsen-wald';
import { HOLES } from './mitwachsen-wald-baum-look';
import { waldBoxes } from './mitwachsen-wald-look';
import { MEET_SIGHTS, WALD_IDS, holesOf, jayHome, meetId, meetScore } from './mitwachsen-wald-tiere';
import { EICHEL_Z, acornBodies } from './mitwachsen-wald-tiere-look';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('wald');
  addModels(pack.models, pack.roosts, {}, pack.outlines); // wie im Spiel, wenn das Paket ankommt (samt Ruhehaltung)
});
afterAll(() => tryLive('wald', false));

const SEEDS = seedsFor(seedRange(1, 20));
const waldRegion = REGIONS.find((r) => r.id === 'wald')!;
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/** Lage einer Stelle des Grundrisses in der Welt eines Seeds */
const fieldOf = (seed: number, p: readonly [number, number]): Point =>
  (kesselPlace(seed, WALD_PACK) as ReturnType<typeof placeWald>).at(...p);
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

/**
 * Alle Arten-Listen (Entwurf Abschnitt A, „Dopplungsprüfung gegen alle Welten“): die gebauten aus dem Spiel und die
 * geplanten der Wasserwelt und des Pilzwalds (nur in der Doku, darum hier als Namen)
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
];
/** Kern eines Namens ohne Beiwort: „Waldkauz-Küken“ → „waldkauz“, „Eisbärkind“ bleibt */
const stem = (name: string) => name.toLowerCase().replace(/-(küken|kind|baby)$/, '');

describe('Die acht Tierarten der Wald-Welt', () => {
  it('Namen und Reihenfolge wie im Entwurf, je vier, nur in der Wald-Welt; der alte Specht ist keine Art', () => {
    expect(WALD_IDS).toEqual([
      'rehkitz',
      'jungspecht',
      'frischling',
      'biber',
      'eichelhaeher',
      'waldkauz',
      'waschbaer',
      'zapfling',
    ]);
    expect(WALD_IDS.map((id) => WALD_SPECIES[id].name)).toEqual([
      'Rehkitz',
      'Specht',
      'Frischling',
      'Biber',
      'Eichelhäher',
      'Waldkauz-Küken',
      'Waschbär',
      'Zapfling',
    ]);
    expect(waldRegion.animals.map((a) => a.species)).toEqual(WALD_IDS);
    expect(waldRegion.herd).toBe(4);
    expect(regionAnimalList(waldRegion)).toHaveLength(32);
    // der alte Specht, der Bote (Aufgabe 9), ist eine Art wie Pünktchen und Glitzi, zählt aber nie in der Leiste
    expect(SPECIES.specht).toBe(WALD_BEINGS.specht);
    expect(waldRegion.animals.some((a) => a.species === 'specht')).toBe(false);
    for (const id of WALD_IDS) {
      expect(SPECIES[id], id).toBe(WALD_SPECIES[id]);
      for (const r of REGIONS.filter((g) => g.id !== 'wald'))
        expect(r.animals.some((a) => a.species === id)).toBe(false);
      expect(speciesOf(`wald:${id}:4`)).toBe(id);
    }
    expect(WALD.animals.map((a) => a.species)).toEqual(WALD_IDS);
  });

  it('keine Dopplung gegen alle Arten-Listen: gebaute Welten, Boten und die geplanten Welten', () => {
    // der alte Specht (Aufgabe 9) ist der Bote der Wald-Welt, „Specht“ wie die jungen: keine Dopplung, dieselbe Familie
    const others = Object.values(SPECIES).filter((s) => !(s.id in WALD_BEINGS));
    const taken = new Set([...others.map((s) => stem(s.name)), ...PLANNED.map(stem)]);
    for (const id of WALD_IDS) {
      expect(taken.has(stem(WALD_SPECIES[id].name)), id).toBe(false);
      expect(others.some((s) => s.id === id)).toBe(false);
    }
    expect(new Set(WALD_IDS.map((id) => stem(WALD_SPECIES[id].name))).size).toBe(8);
    // die drei Grenzfälle des Entwurfs sind andere Arten: Waldkauz gegen Schneeeule, Waschbär gegen Bär, Biber gegen Otter
    expect(SPECIES.schneeeule.name).not.toBe(WALD_SPECIES.waldkauz.name);
    expect(SPECIES.baer.name).not.toBe(WALD_SPECIES.waschbaer.name);
    expect(PLANNED).toContain('Otter');
  });

  it('Töne: einer je Art, aus der Pentatonik, kurz und leise, je höher desto leiser; „tock“ nur beim Specht', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const tone = (id: WaldSpeciesId) => WALD_SPECIES[id].tone;
    expect(tone('rehkitz').notes).toEqual([440]); // „fiep“ A4
    expect(tone('jungspecht').notes).toEqual([196]); // „tock“ G3
    expect(tone('frischling').notes).toEqual([293.66]); // „grunz“ D4
    expect(tone('biber').notes).toEqual([261.63]); // „platsch“ C4
    expect(tone('eichelhaeher').notes).toEqual([659.25, 783.99]); // E5, G5
    expect(tone('waldkauz').notes).toEqual([329.63]); // „hu“ E4
    expect(tone('waschbaer').notes).toEqual([587.33]); // „tschirr“ D5
    expect(tone('zapfling').notes).toEqual([523.25]); // „klock“ C5
    for (const id of WALD_IDS) {
      const t = tone(id);
      for (const f of t.notes)
        expect(PENTA, `${id} ${f}`).toContain(((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12);
      expect(t.slide ?? 1, id).toBe(1); // kein Gleiten aus der Pentatonik hinaus
      expect(t.notes.length * t.len + (t.notes.length - 1) * t.gap, id).toBeLessThanOrEqual(0.4); // ein kurzer Ruf
      expect(t.gain ?? 0, id).toBeLessThanOrEqual(0.14);
      if (Math.max(...t.notes) > 523.25) expect(t.gain ?? 0, `${id}: hoch und leise`).toBeLessThanOrEqual(0.08);
    }
    // jeder Ruf ist anders; der kurze tiefe Holzton (Dreieck, G3) gehört nur dem Specht
    expect(new Set(WALD_IDS.map((id) => JSON.stringify(tone(id).notes))).size).toBe(8);
    for (const id of WALD_IDS.filter((x) => x !== 'jungspecht')) expect(tone(id).notes, id).not.toContain(196);
    expect(Object.fromEntries(WALD_IDS.map((id) => [id, WALD_SPECIES[id].gait]))).toEqual({
      rehkitz: 'huepfen',
      jungspecht: 'flattern',
      frischling: 'huschen',
      biber: 'watscheln',
      eichelhaeher: 'flattern',
      waldkauz: 'watscheln',
      waschbaer: 'huschen',
      zapfling: undefined,
    });
  });

  it('das Paket trägt die Modelle ein (fein, die Grundform als Umriss); nur der Specht hat eine Ruhehaltung im Loch', () => {
    for (const id of WALD_IDS) {
      expect(SPECIES[id].parts, id).toBe(WALD_FINE_MODELS[id]);
      expect(SPECIES[id].outline, id).toBe(WALD_MODELS[id]);
      expect(WALD_MODELS[id].length, id).toBeGreaterThan(8);
      if (id === 'jungspecht') expect(SPECIES[id].roost, id).toBe(SPECHT_PEEK);
      else expect(SPECIES[id].roost, id).toBeUndefined();
    }
    // dazu der alte Specht (Aufgabe 9): wie die jungen Spechte, seine Größe aus `Species.scale`
    expect(Object.keys(pack.models ?? {})).toEqual([...WALD_IDS, 'specht']);
    expect(Object.keys(pack.outlines ?? {})).toEqual([...WALD_IDS, 'specht']);
    expect(SPECIES.specht.parts).toBe(WALD_FINE_MODELS.jungspecht);
    expect(SPECIES.specht.outline).toBe(WALD_MODELS.jungspecht);
    expect(pack.roosts).toEqual({ jungspecht: SPECHT_PEEK });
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

describe('Feinheit und Farben der Tiere der Wald-Welt', () => {
  it('Zusatzteile in der Hülle (±0,05), stecken in nichts, berühren ihr Teil; Muster je Material; Grundform bleibt', () => {
    const bad: string[] = [];
    for (const id of WALD_IDS) {
      const { extra, by } = WALD_ANIMAL_FINE[id];
      const base = WALD_MODELS[id];
      const fine = WALD_FINE_MODELS[id];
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

  it('freundlich: kein Aktionsgold, nichts leuchtet; große Augen mit Glanzpunkt; kein Lila', () => {
    const bad: string[] = [];
    const golds = new Set<string>([ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light]);
    for (const [id, parts] of [
      ...WALD_IDS.map((x) => [x, WALD_FINE_MODELS[x]] as const),
      ['peek', SPECHT_PEEK] as const,
    ]) {
      for (const p of parts) {
        for (const c of [p[6], p[7]].filter((x): x is string => !!x)) {
          if (golds.has(c)) bad.push(`${id}: Gold ${c}`);
          const [h, sat] = hueSat(c);
          if (h >= 250 && h <= 320 && sat > 0.25) bad.push(`${id}: Lila ${c}`);
        }
        if (p[9]?.halo) bad.push(`${id}: leuchtet ${p[6]}`);
      }
      // große Augen mit Glanzpunkt (vier Flächen Auge, vier Glanzpunkte: `eyes`)
      if (parts.filter((p) => p[8] && p[6] === '#ffffff').length !== 4) bad.push(`${id}: Glanzpunkte`);
    }
    expect(bad).toEqual([]);
  });

  it('kein Rot außer der kleinen Kappe des Spechts (Entscheidung 6); jede Art sieht aus wie im Entwurf', () => {
    const C = WALD_ANIMAL_COLORS;
    const colors = (parts: readonly Part[]) => [...new Set(parts.flatMap((p) => [p[6], p[7] ?? p[6]]))];
    for (const id of WALD_IDS) {
      const red = colors(WALD_FINE_MODELS[id]).filter(isRed);
      expect(red, id).toEqual(id === 'jungspecht' ? [C.cap] : []);
    }
    expect(colors(SPECHT_PEEK).filter(isRed)).toEqual([C.cap]);
    expect(colors(EICHELN).filter(isRed)).toEqual([]);
    // die Kappe ist klein: höchstens ein Hundertstel des Spechts
    const vol = (ps: readonly Part[]) => ps.reduce((v, p) => v + p[3] * p[4] * p[5], 0);
    const spe = WALD_MODELS.jungspecht;
    expect(vol(spe.filter((p) => p[6] === C.cap)) / vol(spe)).toBeLessThan(0.05);
    // Rehkitz mit Tupfen zum Zählen und langen Beinen, Frischling mit drei Streifen, Eichelhäher mit blauem Feld
    expect(WALD_MODELS.rehkitz.filter((p) => p[6] === C.spot && p[5] < 0.01).length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...WALD_MODELS.rehkitz.filter((p) => p[2] === 0).map((p) => p[5]))).toBeGreaterThan(0.2);
    expect(WALD_MODELS.frischling.filter((p) => p[6] === C.stripe)).toHaveLength(3);
    expect(WALD_MODELS.eichelhaeher.filter((p) => p[6] === C.blue)).toHaveLength(2);
    // der Biber hat einen flachen Schwanz mit Gitterrillen, der Waschbär einen geringelten Schwanz und eine Maske
    expect(WALD_MODELS.biber.filter((p) => p[6] === C.groove).length).toBeGreaterThanOrEqual(4);
    expect(WALD_MODELS.waschbaer.filter((p) => p[6] === C.mask).length).toBeGreaterThanOrEqual(4);
    // das Waldkauz-Küken: sehr große Augen (mehr als ein Drittel seiner Breite), keine Federohren über dem Kopf
    const owl = WALD_MODELS.waldkauz;
    const eye = owl.find((p) => p[8] === 'f' && p[6] === C.eye)!;
    expect(eye[4] / 0.28).toBeGreaterThan(0.2);
    expect(Math.max(...owl.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(0.43); // nur flache Tupfen auf dem Kopf
    // der Zapfling: Holz in Stufen, ein Moosbüschel obenauf
    const top = Math.max(...WALD_MODELS.zapfling.map((p) => p[2] + p[5]));
    expect(WALD_MODELS.zapfling.find((p) => p[2] + p[5] === top)?.[6]).toBe(C.moss);
  });

  it('der Specht im Loch: nur Kopf und Brust, ganz hinten am Stamm, Blick nach vorn; Eicheln aus Holz', () => {
    const back = Math.min(...SPECHT_PEEK.map((p) => p[0]));
    const front = Math.max(...SPECHT_PEEK.map((p) => p[0] + p[3]));
    expect(back).toBeGreaterThan(-0.5); // knapp vor der Fläche des Stamms (Plättchen des Lochs)
    expect(back).toBeLessThan(-0.4);
    expect(front).toBeLessThan(-0.1); // ragt nur ein kleines Stück aus dem Loch
    const z = SPECHT_PEEK.map((p) => [p[2], p[2] + p[5]] as const);
    expect(Math.min(...z.map(([a]) => a))).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.max(...z.map(([, b]) => b))).toBeLessThan(0.52); // passt in das Loch (0,52 hoch)
    for (const p of EICHELN) expect(p[9]?.skin).toBe('holz');
  });
});

describe('Wohnorte, Lieblingsorte, Treffen', () => {
  it.each(SEEDS)(
    'Seed %i: alle 32 Tiere wohnen auf eigenen, zu Fuß erreichbaren Feldern der Wald-Welt, die ersten an ihrem Ort',
    (seed) => {
      const w = waldWorld(seed);
      const reach = new Set(reachable(w, [], w.homes.wald.wake[0]!).map(key));
      const bad: string[] = [];
      const seen = new Set<string>();
      for (const { id } of regionAnimalList(waldRegion)) {
        const at = w.spawns.get(id);
        if (!at) {
          bad.push(`${id}: kein Wohnort`);
          continue;
        }
        if (seen.has(key(at))) bad.push(`${id}: Feld doppelt`);
        seen.add(key(at));
        const c = w.cell(...at);
        if (w.realm(...at) !== 'wald' || c.solid || c.garden || c.ground === 'water' || !reach.has(key(at)))
          bad.push(`${id}: ${key(at)} ${c.ground}`);
      }
      const first = (id: WaldSpeciesId) => w.spawns.get(animalId('wald', id))!;
      const near = (id: WaldSpeciesId, spot: Point, r: number) =>
        cheb(first(id), fieldOf(seed, spot)) <= r ? [] : [`${id} nicht an seinem Ort`];
      const zone = (id: WaldSpeciesId, z: keyof typeof WALD.zones) =>
        near(id, WALD.zones[z].at, Math.ceil(WALD.zones[z].r));
      const at = (id: WaldSpeciesId, deco: string) =>
        [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => w.cell(first(id)[0] + dx, first(id)[1] + dy).deco === deco))
          ? []
          : [`${id} nicht an ${deco}`];
      bad.push(
        ...zone('rehkitz', 'lichtung'),
        ...near('jungspecht', [0, -5], 2),
        ...near('frischling', [-18, -13], 3),
        ...at('biber', 'biberburg'),
        ...zone('eichelhaeher', 'eichenhain'),
        ...near('waldkauz', [0, 28], 3),
        ...at('waschbaer', 'weidenstumpf'),
        ...zone('zapfling', 'tannenecke'),
      );
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: vier Spechtlöcher, vor jedem ein Sitzplatz auf Höhe des Lochs mit Blick vom Stamm weg; dort schauen die vier jungen Spechte heraus',
    (seed) => {
      const w = waldWorld(seed);
      const s = initialState(w, {});
      expect(holesOf(new Map(), new Set())).toEqual([]); // ohne Stamm keine Löcher
      const trunkCell = fieldOf(seed, [0, 0]);
      const trunkH = w.cell(...trunkCell).h;
      const perches: Point[] = [];
      const bad: string[] = [];
      for (let dy = -6; dy <= 6; dy++)
        for (let dx = -6; dx <= 6; dx++) {
          const p: Point = [trunkCell[0] + dx, trunkCell[1] + dy];
          const c = w.cell(...p);
          if (c.perch === undefined) continue;
          perches.push(p);
          if (c.solid || c.ground === 'water') bad.push(`${key(p)}: man steht dort nicht`);
          // Höhe des Lochs (unten im Loch plus ein wenig), über dem Feld
          if (Math.abs(c.h + c.perch - (trunkH + WALD.tree.holeAt + 0.12)) > 1e-9) bad.push(`${key(p)}: Höhe`);
          const [fx, fy] = DIRS[c.perchDir!];
          if (w.cell(p[0] - fx, p[1] - fy).deco !== 'riesenstamm') bad.push(`${key(p)}: schaut nicht vom Stamm weg`);
        }
      expect(perches, `Seed ${seed}`).toHaveLength(HOLES.length);
      expect(new Set(perches.map((p) => w.cell(...p).perchDir)), `Seed ${seed}`).toEqual(new Set(['s'])); // seit Aufgabe 5 alle vorn
      const spechte = s.animals.filter((a) => a.species === 'jungspecht');
      expect(spechte).toHaveLength(4);
      for (const a of spechte) {
        const c = w.cell(a.x, a.y);
        if (c.perch === undefined) bad.push(`${a.id}: nicht im Loch`);
        else expect(roostDir(a, c)).toBe(c.perchDir);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 8)))(
    'Seed %i: jedes Tier lässt sich treffen: Hineinlaufen, es singt einmal, ist getroffen und folgt (auch der Specht im Loch)',
    (seed) => {
      const w = waldWorld(seed);
      const s0 = { ...initialState(w, {}), sleeping: false };
      const bad: string[] = [];
      for (const { id } of regionAnimalList(waldRegion)) {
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
    'Seed %i: frei umher laufen die Tiere nie ins Wasser, nie auf Festes; die Spechte bleiben in ihren Löchern',
    (seed) => {
      const w = waldWorld(seed);
      let s: State = { ...initialState(w, {}), sleeping: false };
      const ids = new Set(regionAnimalList(waldRegion).map((a) => a.id));
      for (let i = 0; i < 400; i++) s = step(s, w, { type: 'tick' }).state;
      const bad = s.animals
        .filter((a) => ids.has(a.id))
        .filter((a) => standHeight(w, s.openGates, a.x, a.y) === null || w.cell(a.x, a.y).ground === 'water')
        .map((a) => `${a.id} auf ${a.x},${a.y}`);
      for (const a of s.animals.filter((x) => x.species === 'jungspecht'))
        if (w.cell(a.x, a.y).perch === undefined) bad.push(`${a.id} nicht im Loch`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('Biberburg im Teich und Weidenstumpf an den Trittsteinen: fest, an ihrem Platz', () => {
    const w = waldWorld(1);
    for (const p of burgSpots()) {
      const c = w.cell(...fieldOf(1, p));
      expect([c.deco, c.solid, c.ground]).toEqual(['biberburg', true, 'water']);
    }
    const stump = w.cell(...fieldOf(1, WALD.stump));
    expect([stump.deco, stump.solid]).toEqual(['weidenstumpf', true]);
    // gleich neben den Trittsteinen: höchstens zwei Reihen entfernt, am Wasser
    expect(Math.abs(WALD.stump[1] - WALD.stones.v)).toBeLessThanOrEqual(2);
    expect(
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([du, dv]) => w.cell(...fieldOf(1, [WALD.stump[0] + du!, WALD.stump[1] + dv!])).ground === 'water'),
    ).toBe(true);
    // sichtbar in 2D und 3D (mitwachsen-wald-look.ts): die vier Viertel der Burg haben ihre Spitze an derselben Ecke
    const tips = new Set(
      burgSpots().map((p) => {
        const [x, y] = fieldOf(1, p);
        const boxes = waldBoxes(w, w.cell(x, y), x, y)!;
        const tip = boxes.reduce((a, b) => (b[2] + b[5] > a[2] + a[5] ? b : a));
        const corner = (lo: number, len: number, at: number) => (Math.abs(lo - at) < 1e-9 ? lo : lo + len);
        return `${corner(tip[0], tip[3], x)},${corner(tip[1], tip[4], y)}`;
      }),
    );
    expect(tips.size).toBe(1);
    // die dunkle Öffnung des Stumpfs liegt an der Seite, hinter der Wasser kommt
    const [sx, sy] = fieldOf(1, WALD.stump);
    const hole = waldBoxes(w, w.cell(sx, sy), sx, sy)!.find((b) => b[6] === WALD_COLORS.hole && b[5] > 0.3)!;
    const [dx, dy] = [Math.sign(hole[0] + hole[3] / 2 - sx - 0.5), Math.sign(hole[1] + hole[4] / 2 - sy - 0.5)];
    expect([1, 2, 3].some((n) => w.cell(sx + dx * n, sy + dy * n).ground === 'water')).toBe(true);
  });

  it('ohne ihr Paket haben die Tiere der Wald-Welt keine Wohnorte und fehlen (noch nicht da)', () => {
    const w = worldOf(1, PACKS);
    expect([...w.spawns.keys()].filter((id) => id.startsWith('wald:'))).toEqual([]);
    expect(initialState(w, {}).animals.some((a) => a.id.startsWith('wald:'))).toBe(false);
  });
});

describe('Leiste, Begegnung und Eicheln', () => {
  it('die Leiste zeigt in der Wald-Welt genau ihre acht Arten; getroffen genügt zum Abhaken', () => {
    const w = waldWorld(1);
    const s = { ...initialState(w, {}), met: ['wald:biber', 'wald:rehkitz:3', 'wald:zapfling'] };
    const groups = slots(s, 'wald');
    expect(groups).toHaveLength(1);
    const bar = groups[0]!;
    expect(bar.map((x) => x.species)).toEqual(WALD_IDS);
    expect(bar.filter((x) => x.met).map((x) => x.species)).toEqual(['rehkitz', 'biber', 'zapfling']);
  });

  it('je Art eine Begegnung bei ihren Tieren, wo sie gerade sind, gefunden mit dem ersten getroffenen Tier, ohne Zeichen', () => {
    const w = waldWorld(1);
    const s = initialState(w, {});
    expect(MEET_SIGHTS.map((x) => x.id)).toEqual(WALD_IDS.map(meetId));
    expect(pack.sights).toEqual(expect.arrayContaining([...MEET_SIGHTS]));
    for (const [i, sight] of MEET_SIGHTS.entries()) {
      const id = WALD_IDS[i]!;
      const first = s.animals.find((a) => a.id === animalId('wald', id))!;
      expect(sight.cells(w, s)).toContainEqual([first.x, first.y]);
      expect(sight.roams).toBe(true);
      expect(sight.once).toBe(true); // höchstens ein leiser Ruf je Spieltag
      expect(sight.cells(w, { ...s, animals: [] })).toEqual([w.spawns.get(animalId('wald', id))]);
      expect(sight.done?.(s)).toBe(false);
      expect(sight.done?.({ ...s, met: [`wald:${id}:4`] })).toBe(true);
      expect(sight.done?.({ ...s, met: [`lava:${id}`] })).toBe(false);
      expect(sight.marks?.(w, s)).toEqual([]);
      expect(sight.call(w, [3, 4])).toEqual({ type: 'meet', x: 3, y: 4, voice: id });
      expect(sight.color).not.toBe(ACTION_GOLD);
    }
    expect(SIGHT_OF.meet).toBeNull();
  });

  it.each([1, 7])(
    'Seed %i: Glitzi führt vom Waldbett aus zu den Tieren; wer getroffen ist, lockt nicht mehr',
    (seed) => {
      const w = waldWorld(seed);
      const bed = w.homes.wald.bed;
      const s = { ...initialState(w, {}), sleeping: false, player: { x: bed[0], y: bed[1], dir: 's' as Dir } };
      const ids = goalsOf(s, w, sightsOf([WALD_PACK])).map((g) => g.sight.id);
      expect(ids).toEqual(expect.arrayContaining(WALD_IDS.map(meetId)));
      const met = { ...s, met: ['wald:rehkitz', 'wald:jungspecht:2'] };
      const left = goalsOf(met, w, sightsOf([WALD_PACK])).map((g) => g.sight.id);
      expect(left).not.toContain(meetId('rehkitz'));
      expect(left).not.toContain(meetId('jungspecht'));
      expect(left).toContain(meetId('zapfling'));
    },
  );

  it('der Ruf: die eigene Stimme der Art, leise; die Ansicht spielt ihn, andere Ereignisse nicht', () => {
    for (const id of WALD_IDS) {
      const score = meetScore(id);
      expect(score.map((t) => t[0])).toEqual([...WALD_SPECIES[id].tone.notes]);
      for (const t of score) expect(t[3]).toBeLessThanOrEqual(0.05);
      expect(view.score?.({ type: 'meet', x: 0, y: 0, voice: id })).toEqual(score);
    }
    expect(meetScore('hase')).toEqual([]);
    expect(view.score?.({ type: 'geysir', x: 0, y: 0, n: 1 })).toBeUndefined();
  });

  it('wohnt ein Eichelhäher auf der Wiese, liegen Eicheln im Futtertrog am Waldbett; sonst nicht', () => {
    const w = waldWorld(1);
    const s = initialState(w, {});
    expect(jayHome(s)).toBe(false);
    expect(acornBodies(s, w)).toEqual([]);
    const home = {
      ...s,
      animals: s.animals.map((a) => (a.id === animalId('wald', 'eichelhaeher') ? { ...a, mode: 'home' as const } : a)),
    };
    expect(jayHome(home)).toBe(true);
    const [food] = [w.homes.wald.food];
    expect(acornBodies(home, w)).toEqual([
      expect.objectContaining({
        id: 'wald:eicheln',
        x: food[0],
        y: food[1],
        z: w.cell(...food).h + EICHEL_Z,
        parts: EICHELN,
      }),
    ]);
    expect(w.cell(...food).deco).toBe('trough');
    // ein Eichelhäher zu Hause in einer anderen Welt zählt nicht; ein Rehkitz zu Hause auch nicht
    const other = {
      ...s,
      animals: s.animals.map((a) => (a.id === animalId('wald', 'rehkitz') ? { ...a, mode: 'home' as const } : a)),
    };
    expect(acornBodies(other, w)).toEqual([]);
    // die Ansicht zeichnet sie (dazu seit Aufgabe 5 die Klanghölzer und die Orte)
    expect(view.bodies?.(home, w, { now: 0, frac: 0, reduced: false, lit: false })).toEqual(
      expect.arrayContaining([...acornBodies(home, w)]),
    );
  });
});
