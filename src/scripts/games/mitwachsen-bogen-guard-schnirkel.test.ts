// Guard „Alle Fahrzeuge so natürlich wie der Traktor“ für Schnecke Schnirkel des Pilzwalds (#298 PZ10, Review): ihr
// Pendel zwischen Vorplatz und Lichtung fährt in den Seeds, in denen es hinter dem Pilztor am engsten biegt, auf dem
// Bogen und natürlich, nach denselben Regeln wie alle Fahrten (Maschinerie in test-bogen-guard.ts, Beschreibung in
// mitwachsen-bogen-guard.test.ts; dort fährt sie über dieselben Seeds wie alle). Die Seeds sind die der Mess- und
// Nachbesserungsrunde über Seeds 1–100 (docs/games/pilzwelt.md, „PZ10“) mit dem engsten Halbmesser unter 1,5 Feldern:
// Wird eine Ecke dort schärfer oder ruckt sie, fällt es hier auf. Eigene Datei wie beim Muschelboot
// (mitwachsen-bogen-guard-muschelboot.test.ts), damit die längste Datei des Guards nicht weiter wächst. Bis PZ15 nur mit
// Schalter (`tryLive('pilze')`)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { JOURNEYS, problemsOf, worldFor } from './test-bogen-guard';

beforeAll(() => (tryLive('sand'), tryLive('wasser'), tryLive('pilze')));
afterAll(() => (tryLive('sand', false), tryLive('wasser', false), tryLive('pilze', false)));

/** Seeds, in denen ihr Pendel am engsten biegt (Halbmesser unter 1,5 Feldern, gemessen in PZ10) */
const NARROW_SEEDS = [8, 24, 29, 51, 83, 89];

/** Ihre Fahrt im Guard: das Pendel (`RideId` `schnirkel`) */
const snail = JOURNEYS.filter((j) => j.vehicle.spec.id === 'schnirkel');

describe('Guard: Schnirkel in ihren engsten Bögen', () => {
  it('ihr Pendel ist eine Fahrt des Guards', () => {
    expect(snail.map((j) => j.id)).toEqual(['schnirkel']);
  });

  it.each(NARROW_SEEDS)('Seed %i: Schnirkel fährt auch in den engsten Bögen auf dem Bogen und natürlich', (seed) => {
    expect(problemsOf(snail, worldFor(seed), seed)).toEqual([]);
  });
});
