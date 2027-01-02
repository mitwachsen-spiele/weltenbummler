// Freischaltung der Lava-Welt (`LAVA_LIVE` an seit Aufgabe 12 von #96, src/data/games/mitwachsen-live.ts) und ihr
// Auslöser (Entscheidung 0: alle Wolken-Arten getroffen, dann in irgendeinem Bett schlafen; `lavaWanted`, `OPENING.lava`).
// Damit ändert sich die Welt des Kindes bewusst: Hinter dem Lavator liegt jetzt ihr Platz (ohne Paket eine Klippe), die
// Grotte rückt in manchen Seeds (sie kommt nach der Lava-Welt), ebenso die Wolkenwelt, wo sie neben ihren Gang rückt.
// Der Abdruck je Seed ist derselbe wie in mitwachsen-wolken-live.test.ts; bis Aufgabe 11 hielt er die Welt ohne den
// Schalter fest (Seed 1: 926f2695, 42: 20ee5a17, 7: ab27a77d). Ändert er sich, dann nur mit Absicht und Begründung.
// Bewusst neu gesetzt mit der Freischaltung der Wald-Welt (Aufgabe 12 von #147, mitwachsen-wald-live.test.ts): vorher
// Seed 1: 2e381fc0, 42: 13fdbe93, 7 ohne Pakete: 7eec5614, mit Lava-Welt 1: 776d65da.
// Plan: docs/games/lavawelt.md (Aufgaben 0 und 12)
import { afterEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, REGION_IDS, animalId, roomOf, type GateId, type SpeciesId } from '../../data/games/mitwachsen';
import { LAVA_LIVE, LIVE_IDS, WOLKEN_LIVE, liveOn, tryLive, wolkenOn } from '../../data/games/mitwachsen-live';
import { OPENING, allMet, unmet } from './mitwachsen-guide';
import { lavaWanted, wolkenWanted } from './mitwachsen-pack';
import { initialState } from './mitwachsen-state';
import { createWorld, standHeight } from './mitwachsen-world';
import { blaseRoute } from './worlds/wolken/mitwachsen-blase';
import { LAVA_PACK, PACKS, WOLKEN_PACK, bareOf, printOf, worldOf } from './test-worlds';

afterEach(() => tryLive('lava', false));

/** Jede Art von Lichtung, Eis-Welt, Wolkenwelt und Höhlenwelt getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
const WOLKEN_MET = REGIONS.filter((r) => r.id === 'wolken').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
/** Eistor, Höhlentor und Wolkentor offen: der Stand, in dem die Lava-Welt kommen kann */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken'];

describe('Schalter LAVA_LIVE (Freischaltung, Aufgabe 12)', () => {
  it('ist an, wie der Schalter der Wolkenwelt; der Blick hinein ändert daran nichts', () => {
    // seit #147 Aufgabe 0 die Wald-Welt, seit #217 Aufgabe 0 die Wüste, seit #235 W0 die Wasserwelt (aus)
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(LAVA_LIVE).toBe(true);
    expect(liveOn('lava')).toBe(true);
    tryLive('lava', false);
    expect(liveOn('lava')).toBe(true);
    expect(liveOn('wolken')).toBe(WOLKEN_LIVE);
    expect(wolkenOn()).toBe(true);
  });

  it('das Lavator öffnet Pünktchen nach der Wolkenwelt; die Gegend `lava` hat ihren Platz, vor der Höhlenwelt', () => {
    const lava = REGIONS.find((r) => r.id === 'lava');
    expect(lava?.live).toBe('lava');
    expect(GATES.find((g) => g.id === 'lava')?.opens).toEqual({ key: 'salamander', after: 'wolken' });
    expect(roomOf(lava)).toEqual(lava?.room);
    // vor der Höhlenwelt: Die Gegend, deren Gang biegen darf, bleibt die letzte
    expect(REGIONS.map((r) => r.id)).toEqual([
      'lichtung',
      'eis',
      'wolken',
      'lava',
      'wald',
      'sand',
      'pyramide',
      'garten', // #255 X1b: der Garten oben, eine Gegend in der Grotte an der Stelle weit weg
      'eisgrotte', // #255 X3b: die Eisgrotte, eine Gegend in der Eis-Welt an der Stelle weit weg
      'glutkueche', // #255 X4b: die Glutküche, eine Gegend in der Lava-Welt an der Stelle weit weg
      'wolkenschloss', // #255 X5b: das Wolkenschloss, eine Gegend in der Wolkenwelt an der Stelle weit weg
      'biberbau', // #255 X6b: der Biberbau, eine Gegend in der Wald-Welt an der Stelle weit weg
      'lichternetz', // #255 X7b: das Lichternetz, eine Gegend im Pilzwald an der Stelle weit weg
      'riff', // #255 X2b: das Riff, eine Gegend in der Wasserwelt an der Stelle weit weg
      'wasser', // seit #235 W0
      'pilze', // seit #298 PZ0
      'hoehle',
    ]); // seit #217 Aufgabe 0 mit der Wüste, seit #234 P3 mit der Pyramide von innen
  });
});

describe('mit LAVA_LIVE (Freischaltung, Aufgabe 12): die Welt des Kindes, bewusst neu gesetzt (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-wolken-live.test.ts (seit #124 mit dem Rand der Grotte, dort begründet)
  // seit #175 Aufgabe D3 trägt die Grotte den Platz neben dem offenen Gleis der Grubenbahn (`Lane.part` `room`, kein
  // Wohnplatz mehr; vorher c8ee5092, 9dce873a)
  it.each([
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 107292a9)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher ae033885)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 6fcaab89)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher c68743c9)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher a48f3519)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher e4a98402)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher bae4c94e)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher aba80184)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher a3cf57cb)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5d07e200)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 598611f1)
    [1, 'dcb1b6b0'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 76ff751d)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 36e24cc0)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 7705c023)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 0dd57b3c)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher f39ff37c)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher cb76fb7b)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 32b8f0e5)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher b1242a7f)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 69d38e0c)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher b4c8fa1e)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f2833ed9)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 878068a0)
    [42, '10117023'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 33bb323f)
  ])('Seed %i mit Eis-Welt und Grotte', (seed, print) => {
    expect(printOf(worldOf(seed, PACKS))).toBe(print);
  });

  // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher bc7d6284)
  // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher d27dd4a4)
  // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher bc5496b9)
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 69cfb8cb)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher dba50ee7)
  it.each([[7, '58c552e3']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });

  it('mit dem Paket der Lava-Welt: ihre Felder kommen dazu, die übrige Welt bleibt (Grotte, Gleis, Betten)', () => {
    const w = createWorld(1, [...PACKS, LAVA_PACK]);
    // Aufgabe 15 (größer, schmal und tief, das Bett gleich hinter der Mündung): neuer Grundriss (vorher a5140d00);
    // Aufgabe 18 (Krustensaum in eigener Farbe, Fülle am Boden, nur Felder der Lava-Welt): vorher 6796d88f; die flache
    // Fülle kommt nach Wohnplätzen und Wohnorten (Befund der Prüfung), so wohnen die Tiere wie ohne sie: vorher 307b23fa;
    // #124 (Rand der Grotte als Tiefstein, `Cell.rim`, nur Bild; ohne das Merkmal genau der Abdruck davor): vorher 8b261f6f;
    // #125 Aufgabe 1 (Basaltbrocken an den Orten, Dampftal ohne Moospolster mit gemischtem Rand, Säulenfeld und
    // Säulendach ohne Sand, nur Felder der Lava-Welt): vorher 25155a9d; #125 Aufgabe 2 (runder Krater mit See, Rand aus
    // Lava und Dampfbank, Rundweg, Wegzeichen, Lava-Damm, Glutpfütze, kein Fluss und keine Brücken): vorher 0163486e;
    // Nachtrag der Prüfung (kleinerer Krater, See vorn am Bett, breiter Rundweg): vorher ec26732e; Fülle passend zum
    // kleineren Krater (bis 76 feste Dinge, ums Bett 7-mal so dicht): vorher 7539473b; #125 Aufgabe 3 (Steg und Tierinsel
    // des Topfboots, Hebekran am Terrassenberg mit zwei Kreisen, nur Felder der Lava-Welt): vorher 02218e98; #125 Aufgabe 4
    // (Orte statt Streu: Dampfgarten, Säulenwald, Obsidianfeld, Glutriss-Platz, Farne, Glutblumen am Rundweg; die
    // gewürfelte Fülle fällt weg, nur Felder der Lava-Welt): vorher 62b797f3; #125 Aufgabe 5 (warmes Becken am See:
    // vier Sitzplätze, nur Felder der Lava-Welt): vorher 5858f71f; Becken vorn an der Bucht, nah genug, dass Glitzi von
    // der Glutpfütze hinlockt (nur Felder der Lava-Welt): vorher 7fa37344; #125 Aufgabe 6 (Klangstein des Lavators
    // `lava-offen` rechts der Mündung, ein Feld der Lava-Welt): vorher 3a772f0d; #137 Aufgabe 5 (acht Feuerwesen: neue
    // Wohnorte der Tiere der Lava-Welt, keine für die Lavaschwimmer; kein Feld ändert sich): vorher a0d7574d; Nachtrag
    // der Prüfung (das Becken `bath` statt Sitzplatz, der Glutstern ein Sitzplatz für den Feuersalamander; nur Felder der
    // Lava-Welt): vorher 7f1737bb; #147 Aufgabe 12 (Platz der Wald-Welt, ohne Paket eine Klippe, Waldbett im Abdruck):
    // vorher 776d65da
    // seit #175 Aufgabe D3 mit dem Platz neben dem offenen Gleis der Grubenbahn (`Lane.part` `room`; vorher 1ad34df2)
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher d4d834e1)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher ca2393ee)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 2f84af2c)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 37e14398)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 2d10a78c)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 211268cc)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher db0b6624)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 984a0ac3)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher fa6f02ff)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 61bfe28d)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher d22f3a3e)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 92514a11)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 444578d4)
    expect(printOf(w)).toBe('fbdf46c9'); // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 311ec769)
    expect(w.worlds).toContain('lava');
    const bare = worldOf(1, PACKS);
    // das Bett der Lava-Welt kennt erst ihr Paket (ohne steht dort ein Ersatz)
    for (const r of ['lichtung', 'eis', 'hoehle', 'wolken'] as const)
      expect(w.homes[r].bed, r).toEqual(bare.homes[r].bed);
  });
});

describe('Auslöser der Lava-Welt (Entscheidung 0)', () => {
  it('Wolkentor offen, Lavator zu, jede Art getroffen, die Wolken-Arten eingeschlossen', () => {
    expect(lavaWanted({ openGates: OPEN, met: ALL_MET })).toBe(true);
    expect(lavaWanted({ openGates: ['eis', 'hoehle'], met: ALL_MET })).toBe(false); // Wolkentor zu
    expect(lavaWanted({ openGates: [...OPEN, 'lava'], met: ALL_MET })).toBe(false); // schon offen
    const first = WOLKEN_MET[0]!;
    const withoutCloud = ALL_MET.filter((id) => id !== first);
    expect(lavaWanted({ openGates: OPEN, met: withoutCloud })).toBe(false);
    const species = first.split(':')[1] as SpeciesId;
    expect(unmet({ openGates: OPEN, met: withoutCloud }, OPENING.lava)).toBe(species);
    // getroffen wie die Leiste: ein Tier zu Hause zählt auch
    expect(lavaWanted({ openGates: OPEN, met: withoutCloud, garden: [{ id: first, species }] })).toBe(true);
  });

  it('für Glitzi zählen die Wolken-Arten weiter nicht: dieselbe Bedingung wie vor #96', () => {
    const noClouds = ALL_MET.filter((id) => !WOLKEN_MET.includes(id));
    expect(allMet({ openGates: OPEN, met: noClouds }, OPENING.wolken)).toBe(true);
    expect(allMet({ openGates: OPEN, met: noClouds }, OPENING.lava)).toBe(false);
    expect(wolkenWanted({ openGates: OPEN, met: noClouds })).toBe(true);
  });

  it('die Wolkenwelt rückt neben ihren Gang, fern der Lava-Welt, und hat ihre Glitzerblase (Seed 5)', () => {
    // Die Lage (`asideFor`) ist je Lage der Tore gemerkt; was nach ihr kommt, hängt am Schalter der Lava-Welt
    expect(blaseRoute(createWorld(5, [...PACKS, WOLKEN_PACK, LAVA_PACK]))).toBeDefined();
  });
});

describe('alte Spielstände nach der Freischaltung der Lava-Welt (keine Migration, kein neues Format)', () => {
  // Betten vor der Freischaltung, gemessen auf dem Stand von Aufgabe 11: In Seed 3 und 186 rückt die Grotte (186 am
  // weitesten, um 241 Felder), in Seed 5 die Wolkenwelt neben ihrem Gang
  it.each([
    [3, 'hoehle', [-47, -113]],
    [186, 'hoehle', [99, 91]],
    [5, 'wolken', [-30, -104]],
  ] as const)(
    'Seed %i: Wer im alten Bett (%s) gespeichert war, wacht in einem Bett auf und kann aufstehen',
    (seed, realm, old) => {
      const w = worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK]);
      expect(w.homes[realm].bed).not.toEqual(old);
      const s = initialState(w, { openGates: ['eis', 'hoehle', 'wolken'], position: [old[0], old[1]] });
      const { x, y } = s.player;
      const beds = REGION_IDS.map((r) => w.homes[r].bed.join());
      const wake = w.homes[w.realm(x, y)].wake.some(([a, b]) => standHeight(w, s.openGates, a, b) !== null);
      expect(beds).toContain(`${x},${y}`);
      expect(s.sleeping).toBe(true);
      expect(wake).toBe(true);
    },
  );
});
