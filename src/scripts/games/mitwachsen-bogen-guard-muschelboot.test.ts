// Guard „Alle Fahrzeuge so natürlich wie der Traktor“ für das Muschelboot der Wasserwelt (#235 W10b): sein Pendel
// zwischen Strand und Lichtung und die Fahrt der Öffnung von allen sieben Betten mit Halt vor dem Muscheltor fahren auf
// dem Bogen und natürlich, nach denselben Regeln wie alle Fahrten (Maschinerie in test-bogen-guard.ts, Beschreibung in
// mitwachsen-bogen-guard.test.ts). Eigene Datei wie beim Sandsegler (mitwachsen-bogen-guard-segler.test.ts): Die
// Wegsuche seiner acht Strecken je Welt trüge sonst den Guard über die Frist eines Teils des tiefen Laufs; so liegt er
// in einem eigenen Teil (`DEEP_CUTS` in vitest.config.ts). Ganze Welten mit allen Paketen über dieselben Seeds wie der
// Guard (Stichprobe und Regressions-Seeds, im tiefen Lauf Seeds 1–20), dazu die Seeds der Mess- und Nachbesserungsrunde
// für enge Kurven (docs/games/wasserwelt.md, „W10b: Muschelboot“): Seed 29, in dem es vom Wolkenbett nach einem engen
// Bogen kurz vor dem Muscheltor 114 Bilder in den Halt kroch (`HOLD_CRAWL` in mitwachsen-ride-tor.ts). Dazu sein Bild
// über `PICTURE_SEEDS` (#210 J1, seit #331 hier). Bis W12 nur mit Schalter (`tryLive('wasser')`)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { JOURNEYS, PICTURE_SEEDS, SEEDS, picturesOf, problemsOf, worldFor } from './test-bogen-guard';

beforeAll(() => (tryLive('sand'), tryLive('wasser')));
afterAll(() => (tryLive('sand', false), tryLive('wasser', false)));

/** Seine Fahrten im Guard: das Pendel (`RideId` `muschelboot`) und die Fahrt der Öffnung (`muschelboot-tor`) */
const boot = JOURNEYS.filter((j) => j.vehicle.spec.id === 'muschelboot');

describe('Guard: das Muschelboot auf dem gemeinsamen Bogen-Modul', () => {
  it('Pendel und Fahrt der Öffnung sind Fahrten des Guards', () => {
    expect(boot.map((j) => j.id)).toEqual(['muschelboot', 'muschelboot-tor']);
  });

  // Pendel und Öffnung je Seed in zwei Tests: zusammen brauchte Seed 7 auf dem Runner mit Abdeckung bis 51 s und Seed 11
  // auf einem langsamen Runner 62 s, über die Frist eines Tests (#300); geprüft wird dasselbe
  it.each([...new Set([...SEEDS, 29])].flatMap((seed) => boot.map((j) => [seed, j.id] as const)))(
    'Seed %i: das Muschelboot fährt auf dem Bogen und natürlich (%s)',
    (seed, id) => {
      expect(
        problemsOf(
          boot.filter((j) => j.id === id),
          worldFor(seed),
          seed,
        ),
      ).toEqual([]);
    },
  );

  // Im Bild (#210 J1, wie alle Fahrten in mitwachsen-bogen-guard.test.ts): die echte Fahr-Engine samt Tieren auf der
  // Strecke, gelesen aus der glatten Uhr wie die Spielseite. Hier und nach den Tests oben (#331): Welt und Strecken der
  // Seeds aus `PICTURE_SEEDS` (alle auch in `SEEDS`) sind dann schon gebaut, das Bild kostet nur das Abfahren. Im Guard
  // baute das Bild die Wegsuche von jedem Bett noch einmal, Seed 7 riss so auf dem Runner mit Abdeckung die Frist
  it.each(PICTURE_SEEDS.flatMap((seed) => boot.map((j) => [seed, j.id] as const)))(
    'Seed %i: das Muschelboot im Bild ohne Stillstand und Ruck, auch mit Tieren auf der Strecke (%s, #210 J1)',
    (seed, id) => {
      expect(
        picturesOf(
          boot.filter((j) => j.id === id),
          worldFor(seed),
          seed,
        ),
      ).toEqual([]);
    },
  );
});
