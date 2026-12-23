// Guard „Alle Fahrzeuge so natürlich wie der Traktor“ für den Sandsegler (#217 Aufgabe 9): sein Pendel zwischen Lichtung
// und Oase und die Fahrt der Öffnung von jedem Bett mit Halt vor dem Sandtor fahren auf dem Bogen und natürlich, nach
// denselben Regeln wie alle Fahrten (Maschinerie in test-bogen-guard.ts, Beschreibung in mitwachsen-bogen-guard.test.ts).
// Eigene Datei, weil die Wegsuche seiner sieben Strecken je Welt den Guard am Stück über die 8 min eines Teils des tiefen
// Laufs trieb (bis 453 s); so liegt er in einem eigenen Teil (`DEEP_CUTS` in vitest.config.ts). Ganze Welten mit allen
// Paketen über dieselben Seeds wie der Guard (Stichprobe und Regressions-Seeds, im tiefen Lauf Seeds 1–20), dazu die
// geerbten Seeds
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { JOURNEYS, SEEDS, problemsOf, worldFor } from './test-bogen-guard';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/** Seine Fahrten im Guard: das Pendel (`RideId` `segler`) und die Fahrt der Öffnung (`segler-tor`) */
const segler = JOURNEYS.filter((j) => j.vehicle.spec.id === 'segler');

describe('Guard: der Sandsegler auf dem gemeinsamen Bogen-Modul', () => {
  it('Pendel und Fahrt der Öffnung sind Fahrten des Guards', () => {
    expect(segler.map((j) => j.id)).toEqual(['segler', 'segler-tor']);
  });

  it.each(SEEDS)('Seed %i: der Sandsegler fährt auf dem Bogen und natürlich, Pendel und Öffnung', (seed) => {
    expect(problemsOf(segler, worldFor(seed), seed)).toEqual([]);
  });

  // Der Sandsegler (#217 Aufgabe 9) in den geerbten Seeds: 37 und 48 (Kurven des Traktors enger als 1 Feld, in 48
  // dicht vor dem Tor), 233 (langer Weg aus der Grotte) und 3714646503 (keine Fahrt der Öffnung des Traktors vom
  // Höhlenbett), dazu 56 (Schilf vor dem Sandtor, das Pendel fährt zur Not darüber) und 87 (Felsen vor der Torplatte, die
  // Fahrt der Öffnung hält eine Reihe näher): Pendel und Fahrt der Öffnung von
  // jedem Bett fahren natürlich
  it.each([37, 48, 233, 3714646503, 56, 87])(
    'Seed %i: der Sandsegler fährt natürlich, Pendel und Öffnung (#217 Aufgabe 9)',
    (seed) => {
      expect(problemsOf(segler, worldFor(seed), seed)).toEqual([]);
    },
  );
});
