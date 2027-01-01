// Schnirkels Pendel im Tempo von Zug und Schlitten (#352 F1, Rückmeldung vom 31.12.2026: „Der Gang zur Pilzwelt ist
// sehr langsam“; Regel „Fahrten geschmeidig wie die anderen“). Gleiches `pace` wie sie (Eintrag in
// worlds/pilze/mitwachsen-schnirkel.test.ts), hier die Fahrt selbst: je Seed Länge längs des Bogens durch die Dauer
// leer gefahren (`emptyTicks`, samt sanftem An- und Abfahren und Langsamer in engen Bögen) für ihr Pendel zwischen
// Vorplatz und Lichtung, die Höhlenbahn und den Schlitten derselben Welt. Ihr Pendel fährt nie viel langsamer als das
// langsamere der beiden (`RATIO`) und nie unter `LEAST` Felder je s. Gemessen über Seeds 1–30 (docs/games/pilzwelt.md,
// „#352 F1 bis F3“): im Mittel 5,6 Felder je s (Zug 5,8, Schlitten 7,2), am langsamsten Seed 2 mit dem 0,72-Fachen
// und Seed 8 mit 4,2 Felder je s. Ausnahme Seed 24 (`CRAWL`): Gleich hinter dem Pilztor führt dort nur ein Streifen
// Schilf zwischen Teich und Felsen hindurch, mit S-Kurven von 0,35 Feldern Halbmesser (PZ10, offen für den Vater). Eigene
// Datei außerhalb des Pakets: Sie braucht Zug und Schlitten (ein Paket importiert kein anderes).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bendFor } from '../../lib/games/bend';
import { tryLive } from '../../data/games/mitwachsen-live';
import { RIDES } from '../../data/games/mitwachsen-rides';
import type { RideRoute } from './mitwachsen-rider';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  emptyTicks,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { trainRoute } from './worlds/bahn/mitwachsen-train';
import { sledRoute } from './worlds/eis/mitwachsen-sled-route';
import { SCHNIRKEL_SPEC, schnirkelRoute } from './worlds/pilze/mitwachsen-schnirkel';

const LIVE = ['lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
beforeAll(() => LIVE.forEach((g) => tryLive(g)));
afterAll(() => {
  LIVE.forEach((g) => tryLive(g, false));
  forgetWorlds();
});

/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt Pilzwald */
const worldFor = (seed: number) =>
  worldOf(
    seed,
    [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK],
    { ...DUG, ...BUILT },
  );
const spec = (id: string) => RIDES.find((r) => r.id === id)!;

/** So viele Felder je s fährt sie im Pendel mindestens, gemessen am langsameren von Zug und Schlitten (Anteil) */
const RATIO = 0.7;
/** So viele Felder je s fährt sie im Pendel mindestens */
const LEAST = 4;
/** Seeds, in denen sie hinter dem Pilztor kriecht, mit der gemessenen Grenze (Felder je s; Seed 24: 1,94) */
const CRAWL: Readonly<Record<number, number>> = { 24: 1.8 };

/** Felder je s längs des Bogens, leer gefahren (undefined ohne Strecke) */
function speedOf(s: Parameters<typeof emptyTicks>[0], r: RideRoute | undefined): number | undefined {
  if (!r) return undefined;
  const len = bendFor(r)?.arcs.at(-1) ?? r.path.length - 1;
  return len / (emptyTicks(s, r) / 10);
}

describe('Schnirkel im Tempo von Zug und Schlitten (#352 F1)', () => {
  // im tiefen Lauf Seeds 1–30 wie die Messung, sonst die langsamsten (8, 24) und die Regressions-Seeds (darunter 2)
  it.each(seedsFor(seedRange(1, 30), [8, 24]))(
    'Seed %i: ihr Pendel fährt fast so schnell wie das langsamere von Zug und Schlitten, nie kriechend',
    (seed) => {
      const w = worldFor(seed);
      const zug = speedOf(spec('hoehle'), trainRoute(w, { packs: { ...BUILT }, openGates: ['hoehle', 'eis'] }));
      const schlitten = speedOf(spec('schlitten'), sledRoute(w));
      const schnirkel = speedOf(SCHNIRKEL_SPEC, schnirkelRoute(w));
      expect(zug && schlitten && schnirkel, `Seed ${seed}: alle drei fahren`).toBeTruthy();
      const slower = Math.min(zug!, schlitten!);
      const crawl = CRAWL[seed];
      if (crawl !== undefined) expect(schnirkel).toBeGreaterThan(crawl);
      else {
        expect(
          schnirkel! / slower,
          `Seed ${seed}: ${schnirkel!.toFixed(2)} gegen ${slower.toFixed(2)}`,
        ).toBeGreaterThan(RATIO);
        expect(schnirkel).toBeGreaterThan(LEAST);
      }
      // auf geraden Stücken nie schneller als sie: dasselbe Tempo (`pace`)
      expect(SCHNIRKEL_SPEC.pace).toBe(spec('hoehle').pace);
      forgetWorlds(1);
    },
  );
});
