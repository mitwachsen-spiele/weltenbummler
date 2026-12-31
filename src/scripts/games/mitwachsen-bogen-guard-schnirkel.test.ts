// Guard „Alle Fahrzeuge so natürlich wie der Traktor“ für Schnecke Schnirkel des Pilzwalds (#298 PZ10, Review): ihr
// Pendel zwischen Vorplatz und Lichtung fährt in den Seeds, in denen es hinter dem Pilztor am engsten biegt, auf dem
// Bogen und natürlich, nach denselben Regeln wie alle Fahrten (Maschinerie in test-bogen-guard.ts, Beschreibung in
// mitwachsen-bogen-guard.test.ts; dort fährt das Pendel über dieselben Seeds wie alle). Die Seeds sind die der Mess- und
// Nachbesserungsrunde über Seeds 1–100 (docs/games/pilzwelt.md, „PZ10“) mit dem engsten Halbmesser unter 1,5 Feldern:
// Wird eine Ecke dort schärfer oder ruckt sie, fällt es hier auf.
// Seit PZ11 (Review) auch ihre Fahrt der Öffnung von allen acht Betten mit Halt vor dem blauen Pilzhut
// (`schnirkel-tor`, wie `muschelboot-tor` in mitwachsen-bogen-guard-muschelboot.test.ts): über dieselben Seeds wie der
// Guard (Stichprobe, im tiefen Lauf Seeds 1–20) und die engen Seeds des Pendels (ihre Spur hinter dem Pilztor ist
// dieselbe), auf dem Bogen und im Bild. Eigene Datei, damit die längste Datei des Guards nicht weiter wächst (die
// Wegsuche von acht Betten je Welt). Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich (`tryLive('pilze')`)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { JOURNEYS, PICTURE_SEEDS, SEEDS, picturesOf, problemsOf, worldFor } from './test-bogen-guard';

beforeAll(() => (tryLive('sand'), tryLive('wasser'), tryLive('pilze')));
afterAll(() => (tryLive('sand', false), tryLive('wasser', false), tryLive('pilze', false)));

/** Seeds, in denen ihr Pendel am engsten biegt (Halbmesser unter 1,5 Feldern, gemessen in PZ10) */
const NARROW_SEEDS = [8, 24, 29, 51, 83, 89];

/** Ihre Fahrten im Guard: das Pendel (`RideId` `schnirkel`) und die Fahrt der Öffnung (`schnirkel-tor`) */
const snail = JOURNEYS.filter((j) => j.vehicle.spec.id === 'schnirkel');
const pendel = snail.filter((j) => j.id === 'schnirkel');
const tor = snail.filter((j) => j.id === 'schnirkel-tor');

describe('Guard: Schnirkel auf dem gemeinsamen Bogen-Modul', () => {
  it('Pendel und Fahrt der Öffnung sind Fahrten des Guards', () => {
    expect(snail.map((j) => j.id)).toEqual(['schnirkel', 'schnirkel-tor']);
  });

  it.each(NARROW_SEEDS)('Seed %i: ihr Pendel fährt auch in den engsten Bögen auf dem Bogen und natürlich', (seed) => {
    expect(problemsOf(pendel, worldFor(seed), seed)).toEqual([]);
  });

  it.each([...new Set([...SEEDS, ...NARROW_SEEDS])])(
    'Seed %i: ihre Fahrt der Öffnung von jedem Bett fährt auf dem Bogen und natürlich',
    (seed) => {
      expect(problemsOf(tor, worldFor(seed), seed)).toEqual([]);
    },
  );

  // Im Bild (#210 J1, wie alle Fahrten): nach den Tests oben, Welt und Strecken der Seeds sind dann schon gebaut
  it.each(PICTURE_SEEDS)(
    'Seed %i: ihre Fahrt der Öffnung im Bild ohne Stillstand und Ruck, auch mit Tieren auf der Strecke (#210 J1)',
    (seed) => {
      expect(picturesOf(tor, worldFor(seed), seed)).toEqual([]);
    },
  );
});
