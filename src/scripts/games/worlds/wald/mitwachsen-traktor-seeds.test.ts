// Traktor in Welten mit großen Seeds (#199, wackeliger Browser-Test „Traktor fährt vom Bett über die Baumscheibe ins
// Waldbett“): Der Browser-Test öffnet eine Welt mit zufälligem Seed aus dem ganzen Bereich (32 Bit). In 15 von 600
// solchen Welten (2,5 %) fehlte auf main die Fahrt der Öffnung von mindestens einem Bett, in 12 davon auch das Pendel:
// Die Wald-Welt ging dort nicht auf (der Test scheiterte, wiederholt mit neuem Seed bestand er). Die Strecken-Tests sahen nur kleine Seeds
// (1–20, im tiefen Lauf die Strecke von jedem Bett 1–100). Hier je Ursache eine Welt, in der es scheiterte:
// - 1401181143: Teich in Reihe 3 vor dem Tor neben der Platte, keine Spur durchs Tor (Hofplatz, `clearTraktorLane`)
// - 3428989595: Teich vor der Bucht, der Platz vor dem Tor war eine Insel (Hofplatz)
// - 2275400533: Teich gleich hinter der Spur, Haken im Bogen (Hofplatz)
// - 895800839: Fels des Rands im Platz vor dem Tor, der Weg zur Baumscheibe nur durch den Gang (Hofplatz)
// - 204429183: Halt auf der Lichtung zwischen Portal, Teich und See, er hätte vor ihm wenden müssen (nächster Platz,
//   `stopTries` in mitwachsen-traktor.ts)
// - 3698163125: hinaus nur durchs Schilf (zur Not über Schilf, `reedRoad` in mitwachsen-traktor-weg.ts)
// - 691371656: Platz am Höhlenbett mit dem geraden Stück in eine Sackgasse (andere Richtung, `stubsOf` in
//   mitwachsen-traktor-tor.ts)
// Gemessen über 1200 gestreute Seeds (`wideSeeds`) nach der Behebung: docs/games/waldwelt.md, Aufgabe I1 (#199).
// Die Seeds stehen als `TRAKTOR_SEEDS` in test-worlds.ts: mitwachsen-bogen-guard.test.ts fährt dort jede dieser Strecken
// (Pendel hin und zurück, Fahrt der Öffnung von jedem Bett mit dem Halt auf der Baumscheibe) Bild für Bild ab.
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA_PACK, PACKS, TRAKTOR_SEEDS, WALD_PACK, WOLKEN_PACK, forgetWorlds, worldOf } from '../../test-worlds';
import { traktorRoute } from './mitwachsen-traktor';
import { BEDS, seatAt, torRoute } from './mitwachsen-traktor-tor';

afterEach(() => {
  tryLive('wald', false);
  tryLive('lava', false);
});
afterAll(() => forgetWorlds());

describe('Traktor in Welten mit großen Seeds (#199)', () => {
  it.each(TRAKTOR_SEEDS)('Seed %i: Pendel und Fahrt der Öffnung von jedem Bett', (seed) => {
    tryLive('lava');
    tryLive('wald');
    const w = worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK, WALD_PACK]);
    const r = traktorRoute(w);
    expect(r, 'Strecke des Pendels').toBeDefined();
    const missing = BEDS.filter((bett) => !seatAt(w, bett) || !torRoute(w, bett, r?.stops.home));
    expect(missing, 'Betten ohne Fahrt der Öffnung').toEqual([]);
    forgetWorlds(1);
  });
});
