import { describe, expect, it } from 'vitest';
import { GATES, REGIONS, REGION_IDS, gateOfKey, keyOf, realmOfAnimal, regionBehind, speciesOf } from './mitwachsen';
import { HOMES } from './mitwachsen-homes';
import { STORIES, openStory, told } from './mitwachsen-stories';

describe('Gegenden und Tore', () => {
  it('die Gegenden als Liste: Lichtung, Eis-Welt, Wolkenwelt, Lava-Welt, Wald-Welt, Wüstenwelt, Pyramide von innen, Garten oben, Wasserwelt, Pilzwald, Höhlenwelt (die Welt mit Biegung zuletzt), in dieser Reihe auch in REGIONS und HOMES', () => {
    expect(REGION_IDS).toEqual([
      'lichtung',
      'eis',
      'wolken',
      'lava',
      'wald',
      'sand',
      'pyramide',
      'garten',
      'eisgrotte',
      'glutkueche',
      'wolkenschloss',
      'biberbau',
      'lichternetz', // seit #255 X7b
      'riff', // seit #255 X2b
      'wasser',
      'pilze', // seit #298 PZ0
      'hoehle',
    ]);
    expect(REGIONS.map((r) => r.id)).toEqual([...REGION_IDS]);
    expect(Object.keys(HOMES)).toEqual([...REGION_IDS]);
  });

  it('jede Gegend außer der Lichtung liegt hinter ihrem eigenen Tor, und das Tor hat denselben Namen; eine Gegend in einer Gegend hat keins', () => {
    expect(REGIONS[0].behind).toBeUndefined();
    for (const r of REGIONS.slice(1).filter((g) => !g.within)) {
      expect(r.behind, r.id).toBe(r.id);
      expect(regionBehind(r.behind!)).toBe(r);
    }
    // die Pyramide von innen (#234 P3) liegt in der Wüste, hinter deren Tor
    expect(REGIONS.filter((g) => g.within).map((g) => [g.id, g.within, g.behind])).toEqual([
      ['pyramide', 'sand', undefined],
      ['garten', 'hoehle', undefined], // der Garten oben (#255 X1b): an der Stelle weit weg, hinter dem Tor der Grotte
      ['eisgrotte', 'eis', undefined], // die Eisgrotte (#255 X3b): an der Stelle weit weg, hinter dem Eistor
      ['glutkueche', 'lava', undefined], // die Glutküche (#255 X4b): an der Stelle weit weg, hinter dem Lavator
      ['wolkenschloss', 'wolken', undefined], // das Wolkenschloss (#255 X5b): an der Stelle weit weg, hinter dem Wolkentor
      ['biberbau', 'wald', undefined], // der Biberbau (#255 X6b): an der Stelle weit weg, hinter dem Waldtor
      ['lichternetz', 'pilze', undefined], // das Lichternetz (#255 X7b): an der Stelle weit weg, hinter dem Pilztor
      ['riff', 'wasser', undefined], // das Riff (#255 X2b): an der Stelle weit weg, hinter dem Tor der Wasserwelt
    ]);
    // seit #298 PZ0 liegt hinter jedem großen Tor eine Gegend (der Pilzwald zuletzt); hinter den Toren der Lichtung
    // stehen nur Welten (die Wüste seit #217 Aufgabe 0, die Wasserwelt seit #235 W0)
    expect(GATES.filter((g) => g.region === 'lichtung').every((g) => regionBehind(g.id)?.id === g.id)).toBe(true);
  });

  it('Kennungen mit der Höhlenwelt ergeben die Art und gehören zu ihr', () => {
    expect(speciesOf('hoehle:fledermaus:3')).toBe('fledermaus');
    expect(speciesOf('hoehle:hase')).toBe('hase'); // Art aus der Kennung (die Gegend gibt es)
    expect(realmOfAnimal('hoehle:hase')).toBe('hoehle');
  });

  it('Schlüssel je Tor (`opens`): das Eistor öffnet der Pinguin, das Höhlentor Tok, das Wolkentor Glitzi, das Lavator Pünktchen, das Tor im Spechtbaum der alte Specht, das Sandtor die Erdmännchen, das Muscheltor die Otter, das Pilztor Schnirkel: jedes Tor geht auf', () => {
    expect(keyOf('eis')).toBe('pinguin');
    expect(gateOfKey('pinguin')).toBe('eis');
    expect(keyOf('hoehle')).toBe('tok');
    expect(gateOfKey('tok')).toBe('hoehle');
    expect(gateOfKey('hase')).toBeUndefined();
    expect(keyOf('wolken')).toBe('drache'); // seit der Freischaltung der Wolkenwelt (Lieferung 4): Glitzi
    expect(keyOf('lava')).toBe('salamander'); // seit der Freischaltung der Lava-Welt (Aufgabe 12 von #96): Pünktchen
    expect(keyOf('wald')).toBe('specht'); // seit der Freischaltung der Wald-Welt (Aufgabe 12 von #147): der alte Specht
    expect(gateOfKey('specht')).toBe('wald');
    expect(keyOf('sand')).toBe('erdmaennchen'); // seit der Freischaltung der Wüste (Aufgabe 14 von #217): die Erdmännchen
    expect(gateOfKey('erdmaennchen')).toBe('sand');
    expect(keyOf('wasser')).toBe('otter'); // seit der Freischaltung der Wasserwelt (W12 von #235): die Otter
    expect(gateOfKey('otter')).toBe('wasser');
    expect(keyOf('pilze')).toBe('schnirkel'); // seit der Freischaltung des Pilzwalds (PZ15 von #298): Schnirkel
    expect(gateOfKey('schnirkel')).toBe('pilze');
    // seitdem hat jedes Tor seinen Boten (vorher gingen alle anderen nie auf, zuletzt das Pilztor)
    expect(GATES.filter((g) => !keyOf(g.id)).map((g) => g.id)).toEqual([]);
  });
});

describe('Was ein Klangstein erzählt (told)', () => {
  it('die zweite Fassung je Tor, wenn es eine gibt und das Tor offen ist: Eis-, Höhlen-, Wolken-, Lava-, Wald-, Sand-, Wasser- und Pilz-Geschichte', () => {
    expect(openStory('eis')).toBe('eis-offen');
    expect(openStory('hoehle')).toBe('hoehle-offen');
    expect(openStory('wolken')).toBe('wolken-offen');
    expect(told('wolken', ['wolken'])).toBe('wolken-offen');
    expect(openStory('lava')).toBe('lava-offen'); // seit #125 Aufgabe 6
    expect(told('lava', [])).toBe('lava');
    expect(told('lava', ['lava'])).toBe('lava-offen');
    expect(openStory('wald')).toBe('wald-offen'); // seit #147 Aufgabe 10
    expect(told('wald', [])).toBe('wald');
    expect(told('wald', ['lava'])).toBe('wald');
    expect(told('wald', ['wald'])).toBe('wald-offen');
    expect(
      GATES.filter((g) => openStory(g.id))
        .map((g) => g.id)
        .sort(),
    ).toEqual(['eis', 'hoehle', 'lava', 'pilze', 'sand', 'wald', 'wasser', 'wolken']);
    expect(told('sand', [])).toBe('sand'); // seit #217 Aufgabe 10
    expect(told('sand', ['sand'])).toBe('sand-offen');
    expect(told('wasser', ['sand'])).toBe('wasser'); // seit #235 W11
    expect(told('wasser', ['wasser'])).toBe('wasser-offen');
    expect(told('pilze', ['wasser'])).toBe('pilze'); // seit #298 PZ11
    expect(told('pilze', ['pilze'])).toBe('pilze-offen');
    expect(told('eis', [])).toBe('eis');
    expect(told('eis', ['eis'])).toBe('eis-offen');
    expect(told('hoehle', ['eis'])).toBe('hoehle'); // Höhlentor zu: die erste Fassung
    expect(told('hoehle', ['hoehle', 'eis'])).toBe('hoehle-offen');
    expect(told('bett', ['eis', 'hoehle'])).toBe('bett');
    // die Steine der Bahn erzählen immer ihre eigene Geschichte
    expect(told('bahnhof', ['eis', 'hoehle'])).toBe('bahnhof');
    expect(told('lokschuppen', ['eis', 'hoehle'])).toBe('lokschuppen');
    expect(Object.hasOwn(STORIES, 'hoehle')).toBe(true);
  });

  it('das Höhlentor hat seinen Schlüssel Tok: zu erzählt sein Stein die erste Fassung, offen die zweite', () => {
    expect(keyOf('hoehle')).toBe('tok'); // Tok öffnet es mit dem Hau-ruck (nach Bau 1 und der ersten Fahrt)
    expect(told('hoehle', ['eis'])).toBe('hoehle');
    expect(told('hoehle', ['eis', 'hoehle'])).toBe('hoehle-offen');
  });
});
