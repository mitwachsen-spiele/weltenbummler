// Der Pilzwald (#298, `PILZ_LIVE` aus) im Abstands-Test der Welt des Kindes (Regel „Neue Welten“ in
// docs/games/geheimorte.md): mit seinem Schalter nur im Test an, kommt weder sein ganzer Raum samt Weg vom Gang noch die
// Grotte, die er rücken kann, der Stelle weit weg (`FERNE`) näher als `FAR_CLEAR`, über die Seeds 1–900. Bis PZ1 hat sein
// Paket keine Welt, darum zählt der ganze Raum; die früheren Welten rücken seinetwegen nicht (`Region.yields`, gemessen
// in PZ0), sie prüft mitwachsen-abstand-ferne.test.ts. Eigene Datei seit PZ0: beide Durchgänge am Stück brauchten im
// tiefen Lauf auf dem Runner 462 s und rissen die 8 min des Teils; der Schnitt vor `mitwachsen-abstand-ferne.test` in
// `DEEP_CUTS` (vitest.config.ts) legt diese Datei ans Ende von Teil 1, die andere an den Anfang von Teil 2.
// Plan: docs/games/pilzwelt.md
import { afterEach, describe, expect, it } from 'vitest';
import { FAR_CLEAR } from '../../data/games/mitwachsen-geheimorte';
import { tryLive } from '../../data/games/mitwachsen-live';
import { PILZE_ROOM } from '../../data/games/worlds/pilze/mitwachsen-pilze';
import { HOEHLE_PACK, farTooNear, seedChunks, seedRange, seedsFor } from './test-worlds';

/** Seeds: im tiefen Lauf 1–900 in Abschnitten, sonst die Regressions-Seeds und 367 (die Grotte am weitesten draußen) */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [367]), 100);

describe(`mit dem Pilzwald (#298 PZ0, nur im Test an) kommt keine Welt der Stelle weit weg näher als ${FAR_CLEAR} Felder`, () => {
  afterEach(() => tryLive('pilze', false));

  it.each(CHUNKS)('Seeds $label: Platz des Pilzwalds samt Weg und die Grotte', ({ seeds }) => {
    tryLive('pilze');
    expect(farTooNear(seeds, [HOEHLE_PACK], [['pilze', PILZE_ROOM]])).toEqual([]);
  });
});
