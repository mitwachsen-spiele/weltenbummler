// Freischaltung der Wald-Welt „Der Baumwald“ (`WALD_LIVE` an seit Aufgabe 12 von #147, src/data/games/mitwachsen-live.ts)
// und ihr Auslöser (Entscheidung 4: alle Arten samt Wolken- und Lava-Welt getroffen, dann in irgendeinem Bett schlafen;
// `OPENING.wald`). Damit ändert sich die Welt des Kindes bewusst: Hinter dem Tor im Spechtbaum liegt jetzt ihr Platz
// (ohne Paket eine Klippe), die Grotte rückt in den 11 Seeds aus `GROTTE_MOVES` (mitwachsen-wald-lage.test.ts, vom Vater
// angenommen), Wolken- und Lava-Welt bleiben, wo sie sind (`Region.yields`). Der Abdruck nimmt seitdem das Waldbett mit.
// Bis Aufgabe 11 hielt dieser Test die Welt ohne den Schalter fest (Seed 1: 2e381fc0, 42: 13fdbe93, 48: 2b12b6c4,
// 123: f32cc31d, 7 ohne Pakete: 7eec5614, 1 mit Lava-Welt: 776d65da, ganze Welt des Kindes 7: dc164e3e, 16: 07146c7c,
// 339: 8749267d, 588: 29fa11a7). Ändert er sich, dann nur mit Absicht und Begründung.
// Plan: docs/games/waldwelt.md (Aufgaben 0 und 12)
import { afterEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, REGION_IDS, animalId, roomOf, type GateId, type Region } from '../../data/games/mitwachsen';
import {
  LAVA_LIVE,
  LIVE_IDS,
  WALD_LIVE,
  WOLKEN_LIVE,
  liveOn,
  tryLive,
  withoutLive,
} from '../../data/games/mitwachsen-live';
import { OPENING, allMet, unmet } from './mitwachsen-guide';
import { BAHN_PACK, BUILT, LAVA_PACK, PACKS, WALD_PACK, WOLKEN_PACK, bareOf, printOf, worldOf } from './test-worlds';
import { initialState } from './mitwachsen-state';
import { createWorld, standHeight } from './mitwachsen-world';

afterEach(() => tryLive('wald', false));

/** Jede Art aller Gegenden getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
const LAVA_MET = REGIONS.filter((r) => r.id === 'lava').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
/** Eis-, Höhlen-, Wolken- und Lavator offen: der Stand, in dem die Wald-Welt kommen kann (Aufgabe 9) */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava'];
/** Die ganze Welt des Kindes: alle Pakete mit eigener Welt, die Bahn mit ganz gebautem Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK] as const;

describe('Schalter WALD_LIVE (Freischaltung, Aufgabe 12)', () => {
  it('ist an, wie die Schalter von Wolken- und Lava-Welt; der Blick hinein ändert daran nichts', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']); // seit #217 Aufgabe 0 die Wüste, seit #235 W0 die Wasserwelt
    expect(WALD_LIVE).toBe(true);
    expect(liveOn('wald')).toBe(true);
    tryLive('wald', false);
    expect(liveOn('wald')).toBe(true);
    expect(liveOn('wolken')).toBe(WOLKEN_LIVE);
    expect(liveOn('lava')).toBe(LAVA_LIVE);
  });

  it('nur zum Vergleich in Tests (`withoutLive`): während `run` ist sie aus, auch mit Blick hinein, danach wieder an', () => {
    tryLive('wald');
    const off = withoutLive('wald', () => ({
      wald: liveOn('wald'),
      lava: liveOn('lava'),
      room: roomOf(REGIONS.find((r) => r.id === 'wald')),
      opens: GATES.find((g) => g.id === 'wald')?.opens,
    }));
    expect(off).toEqual({ wald: false, lava: true, room: undefined, opens: 'never' });
    expect(GATES.find((g) => g.id === 'wald')?.opens).toEqual({ key: 'specht', after: 'lava' });
    expect(() =>
      withoutLive('wald', () => {
        throw new Error('weg');
      }),
    ).toThrow('weg');
    expect(liveOn('wald')).toBe(true);
    tryLive('wald', false);
  });

  it('das Tor im Spechtbaum öffnet der alte Specht nach der Lava-Welt; die Gegend `wald` hat ihren Platz, vor der Grotte', () => {
    const wald = REGIONS.find((r) => r.id === 'wald') as Region;
    expect(GATES.find((g) => g.id === 'wald')?.opens).toEqual({ key: 'specht', after: 'lava' });
    expect(wald.live).toBe('wald');
    expect(roomOf(wald)).toEqual({ rx: 38, ry: 39, gap: 2 });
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

describe('Auslöser der späten Welten mit der Wald-Welt (`OPENING`, Entscheidung 4)', () => {
  it('für den alten Specht zählen Wolken- und Lava-Arten mit, nur die Wald-Welt nicht', () => {
    expect(OPENING.wald).toEqual(['wald', 'sand', 'wasser', 'pilze']); // die Wüste (#217) zählt nie mit
    expect(allMet({ openGates: OPEN, met: ALL_MET }, OPENING.wald)).toBe(true);
    const first = LAVA_MET[0]!;
    const without = ALL_MET.filter((id) => id !== first);
    expect(unmet({ openGates: OPEN, met: without }, OPENING.wald)).toBe(first.split(':')[1]);
    // getroffen wie die Leiste: ein Tier zu Hause zählt auch
    expect(allMet({ openGates: OPEN, met: without, garden: [{ id: first }] }, OPENING.wald)).toBe(true);
  });

  it('Glitzi und Pünktchen fragen nie nach Wald-Arten: dieselbe Bedingung wie vor #147', () => {
    expect(OPENING.wolken).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.lava).toEqual(['lava', 'wald', 'sand', 'wasser', 'pilze']);
    const noLava = ALL_MET.filter((id) => !LAVA_MET.includes(id));
    expect(allMet({ openGates: ['eis', 'hoehle', 'wolken'], met: noLava }, OPENING.lava)).toBe(true);
    expect(allMet({ openGates: OPEN, met: noLava }, OPENING.wald)).toBe(false);
  });
});

describe('mit WALD_LIVE (Freischaltung, Aufgabe 12): die Welt des Kindes, bewusst neu gesetzt (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-wolken-live.test.ts und mitwachsen-lava-live.test.ts
  // seit #175 Aufgabe D3 trägt die Grotte den Platz neben dem offenen Gleis der Grubenbahn (`Lane.part` `room`, kein
  // Wohnplatz mehr; vorher c8ee5092, 9dce873a, c5d34875, d50e5d77)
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
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 99692abc)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher f03025cf)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher e762b4e5)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 10f97a68)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 068b1f4c)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher da6212e2)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher d2f03dce)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 2d5bb6e3)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu, die Grotte rückt (vorher 1e92a242)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 7619a48d)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 247d4aa7)
    [48, 'f4a3f285'], // seit #175 Aufgabe D4 kein Wohnplatz neben der Schneespur und Runde der Schneeraupe (vorher b48a5167)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 810d2cca)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 8e8f90b8)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher fa57bc06)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher ae220c59)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 1c29715d)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 10e36518)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 4826b346)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher a82d5615)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher fd578614)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher b0becff5)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 3ccd0cf5)
    [123, 'dbb43e1e'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher a6ad0830)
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

  // seit #175 Aufgabe D3 trägt die Grotte den Platz neben dem offenen Gleis der Grubenbahn (`Lane.part` `room`, kein
  // Wohnplatz mehr; vorher 1ad34df2)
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
  it.each([[1, 'fbdf46c9']])('Seed %i mit Eis-Welt, Grotte und Lava-Welt', (seed, print) => {
    // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 311ec769)
    expect(printOf(worldOf(seed, [...PACKS, LAVA_PACK]))).toBe(print);
  });

  // die ganze Welt des Kindes, Gleis der Höhlenbahn eingeschlossen: In 7, 16, 339 und 588 rückten in Aufgabe 0 Grotte,
  // Wolken- oder Lava-Welt; seit `Region.yields` (Aufgabe 1) bleiben sie dort, wo sie ohne den Wald liegen (gemessen);
  // in 861 rückt die Grotte (`GROTTE_MOVES`, am weitesten: Höhlenbett von 103,-87 nach 8,-248). Seit #175 Aufgabe D2
  // liegt das Gleis auf dem Bogen (Felder unter ihm, Punkte der Mittellinie, feine Quader, Schwellen über den Rand,
  // Bahnhof Bär wo nötig an einem anderen Platz; Betten bleiben): vorher 69629636, b3e058ae, 3749fba1, b1a27a12, 7371b94e;
  // seit Aufgabe D3 mit dem Platz neben dem offenen Gleis der Grubenbahn (`Lane.part` `room`): vorher 63122fee, 39d4447e,
  // 56b8cf9a, 638bc4d4, 82f4463f
  it.each([
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher b78e6c75)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher 45aeee1e)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 50f051b1)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 50954e04)
    // #188 F2: Schienen und Schwellen als glatte Stücke (`Rail.fine`, `Lane.fine`); ohne `fine` genau wie vorher (vorher 66a15ebb)
    // #188 F2 Nacharbeit: echte Enden der Stücke (`Sheet.caps`), Schwellen der Höhlenbahn enden an festen Feldern; ohne `fine` gleich (vorher 0fdf0774)
    // #188 F2: feine Stücke im Abdruck auf ein Millionstel Feld gerundet, gleich auf x86 und ARM (vorher d295ce76)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 625727c4)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher b2fd8c4c)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 75cc9fb6)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher acaf1f5a)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 8a0e96eb)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 95c91df3)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 0e39c083)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 60861b96)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher b9f6277b)
    [7, 'c9eb3d86'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher a491a152)
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher 37e21149)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher 8e5bd1af)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 72cd6b60)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 23e660de)
    // #188 F2: Schienen und Schwellen als glatte Stücke (`Rail.fine`, `Lane.fine`); ohne `fine` genau wie vorher (vorher fbca7ecd)
    // #188 F2 Nacharbeit: echte Enden der Stücke (`Sheet.caps`), Schwellen der Höhlenbahn enden an festen Feldern; ohne `fine` gleich (vorher 1dd8ae91)
    // #188 F2: feine Stücke im Abdruck auf ein Millionstel Feld gerundet, gleich auf x86 und ARM (vorher acea9655)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher ee4d9095)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 4f6d6d07)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 6b4c4e35)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher e6b7c081)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 06702fe0)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 15fbf32e)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f261f82f)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher da24c432)
    [16, '1d975348'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher e3310bd7)
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher f32d7f0b)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher 23feedfe)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 078a92e9)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher cb652913)
    // #188 F2: Schienen und Schwellen als glatte Stücke (`Rail.fine`, `Lane.fine`); ohne `fine` genau wie vorher (vorher 607cdbeb)
    // #188 F2 Nacharbeit: echte Enden der Stücke (`Sheet.caps`), Schwellen der Höhlenbahn enden an festen Feldern; ohne `fine` gleich (vorher 2e512cbd)
    // #188 F2: feine Stücke im Abdruck auf ein Millionstel Feld gerundet, gleich auf x86 und ARM (vorher 57040a0f)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher b629799e)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 878afa2e)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher dea4f200)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher ad7ce543)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 3032692b)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher ab607e5b)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 5aecf452)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher c86abb58)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 0f5f220a)
    [339, 'cc77120e'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 50fc3bc6)
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher f0fa4219)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher cc0fc9c6)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 165e3084)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher fc0eb761)
    // #188 F2: Schienen und Schwellen als glatte Stücke (`Rail.fine`, `Lane.fine`); ohne `fine` genau wie vorher (vorher 829a0170)
    // #188 F2 Nacharbeit: echte Enden der Stücke (`Sheet.caps`), Schwellen der Höhlenbahn enden an festen Feldern; ohne `fine` gleich (vorher 6ade6968)
    // #188 F2: feine Stücke im Abdruck auf ein Millionstel Feld gerundet, gleich auf x86 und ARM (vorher 3d19d555)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher aa06dd49)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher b088d711)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher b1653eb2)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher b5efc869)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 093ae74f)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 2af3e17a)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2c92d54b)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher fe9ab1ff)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 330cb6ea)
    [588, '330e66c1'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 552ba245)
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher 4ee51828)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher b704bdba)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher ef0265d1)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher abe03c34)
    // #188 F2: Schienen und Schwellen als glatte Stücke (`Rail.fine`, `Lane.fine`); ohne `fine` genau wie vorher (vorher 9f9b4f3c)
    // #188 F2 Nacharbeit: echte Enden der Stücke (`Sheet.caps`), Schwellen der Höhlenbahn enden an festen Feldern; ohne `fine` gleich (vorher 5bbb2fed)
    // #188 F2: feine Stücke im Abdruck auf ein Millionstel Feld gerundet, gleich auf x86 und ARM (vorher 74bda1df)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 678da709)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 50197609)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 3ed2d2d6)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher b417ab71)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 3988f0b6)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher d3e3927b)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher d0537f77)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 912552c8)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 107ff858)
    [861, '066f8ac0'], // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 7560ffab)
  ])('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(worldOf(seed, CHILD, BUILT))).toBe(print);
  });

  it('mit dem Paket der Wald-Welt: der Wald hinter dem Tor im Spechtbaum, mit Waldbett im hohlen Baumfuß', () => {
    // ungespeichert gebaut: Der Speicher der Welten kennt das Paket nicht
    const w = createWorld(7, [...CHILD, WALD_PACK], BUILT);
    expect(w.worlds).toContain('wald');
    expect(w.cell(...w.homes.wald.bed).deco).toBe('bed');
    // seit #168 Aufgabe C2 mit den sieben Masten des Seils der Gondel (fest, neben ihrer Runde; vorher f14511e2,
    // 9d311413, ea6a8187), seit Aufgabe C4 mit der Baumrutsche (Startbrett und Rinne fest, das Laubkissen begehbar,
    // rechts des Riesenbaums zwischen Hügel und Ringweg; vorher 71bf916f, 8dff69dd, 689d1c45), seit #175 Aufgabe D2 mit
    // dem Gleis auf dem Bogen (vorher 15525f70, 7d54a2b2), seit Aufgabe D3 mit dem Platz neben dem offenen Gleis der
    // Grubenbahn (`Lane.part` `room`; vorher 969e3ae8, 3f3b483d, 25430ef1)
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher 60cb1822)
    // #175 Aufgabe D5: Baumrutsche im weiten Bogen auf den Feldern unter ihm (vorher 3267c4e7)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher 6512be79)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher f9937f5c)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 76d81687)
    // #188 F2: Schienen und Schwellen als glatte Stücke (`Rail.fine`, `Lane.fine`); ohne `fine` genau wie vorher (vorher cd3412f2)
    // #188 F2 Nacharbeit: echte Enden der Stücke (`Sheet.caps`), Schwellen der Höhlenbahn enden an festen Feldern; ohne `fine` gleich (vorher fd6d216b)
    // #188 F2: feine Stücke im Abdruck auf ein Millionstel Feld gerundet, gleich auf x86 und ARM (vorher c2905cd1)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher fa1aa5f3)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher bbdd1ed7)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 4bdb9619)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher a1c2ffbd)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 4a8105f5)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 44cad025)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher febd4bc7)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 2062beea)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher e234719e)
    expect(printOf(w)).toBe('7303c499'); // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher fc22a9e5)
    // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher 2f9a38b6)
    // #175 Aufgabe D5: Baumrutsche im weiten Bogen auf den Feldern unter ihm (vorher b6d37292)
    // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher ad3ff0cd)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 5e5cb8d2)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 3145c31b)
    // #188 F2: Schienen und Schwellen als glatte Stücke (`Rail.fine`, `Lane.fine`); ohne `fine` genau wie vorher (vorher ebb33e0a)
    // #188 F2 Nacharbeit: echte Enden der Stücke (`Sheet.caps`), Schwellen der Höhlenbahn enden an festen Feldern; ohne `fine` gleich (vorher f6eae7af)
    // #188 F2: feine Stücke im Abdruck auf ein Millionstel Feld gerundet, gleich auf x86 und ARM (vorher d1783fbe)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 5412da57)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher d5e8e9c5)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 9c264161)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher e4d4bbd3)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 6db0740c)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher f9ede629)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher ae8dc099)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher ad926912)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 1ff31777)
    expect(printOf(createWorld(861, [...CHILD, WALD_PACK], BUILT))).toBe('e4aa395b'); // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher 2f836fd9)
    // #175 Aufgabe D5: Baumrutsche im weiten Bogen auf den Feldern unter ihm (vorher e51d9305)
    // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 34099abf)
    // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 4945bd41)
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher e3d44e80)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 5fffbee4)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher c11b5d93)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 64f33fb8)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher b8920a64)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher e77a0b5e)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 478cb49b)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 12211e96)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher dfd13f37)
    expect(printOf(createWorld(1, [...PACKS, WALD_PACK]))).toBe('b0c58b1e'); // #175 Aufgabe D4: Wohnplätze und Bahn am Rodelberg (vorher dfc2c8e8)
    // Lichtung, Eis-, Wolken- und Lava-Welt und die Grotte liegen mit dem Paket wie ohne es
    const bare = worldOf(7, CHILD, BUILT);
    for (const r of ['lichtung', 'eis', 'hoehle', 'wolken', 'lava'] as const)
      expect(w.homes[r].bed, r).toEqual(bare.homes[r].bed);
  });
});

describe('#188 F2: glatte Stücke der Gleise in der Welt des Kindes', () => {
  /** Die ganze Welt des Kindes in den Seeds der Abdrücke, die letzte mit dem Paket der Wald-Welt */
  const worlds = [
    ...[7, 16, 339, 588, 861].map((seed) => [`${seed}`, () => worldOf(seed, CHILD, BUILT)] as const),
    ['861 mit Wald', () => worldOf(861, [...CHILD, WALD_PACK], BUILT)] as const,
  ];

  // Abdrücke ohne die feinen Stücke (`printOf` mit `fine: false`), gemessen auf dem Stand vor F2 (a69aaf4, Stücke im
  // Raster eines Achtels): Mit den glatten Stücken ist die Welt selbst (Felder, Höhen, Dinge, Betten) genau dieselbe, nur
  // `Rail.fine` und `Lane.fine` sind neu (die Abdrücke oben ändern sich nur deshalb)
  it.each([
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 5d7f9334)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher fae9e61c)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 356435a6)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 140be5b3)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 43e275d2)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher ddada22d)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 31290139)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 00afdb50)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 50d553d6)
    ['7', '454e5777'],
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher 486c1da5)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher b5e094f7)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 6f283945)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 2e6a47f9)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 547cbd84)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 3487f7b4)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f0ce87f7)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher b42b6346)
    ['16', '23d37854'],
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher c33f0dd2)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 8afcf3de)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 25d7dcbc)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 3cdd28ed)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 96e62d55)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 6d54a4b5)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 9490cebc)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher fa1ba3d6)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher ec912df4)
    ['339', 'f98a00dc'],
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher f7568751)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 5bf15a49)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 3ebb3a2a)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 19cd7d54)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher e8a04586)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher cd07605f)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 535aae5e)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4dd8b0e0)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher b7376449)
    ['588', '99d26046'],
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher ac99a880)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 8fd84356)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher e0c31fd7)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 1ab23368)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher d56157fb)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 1af11e6e)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2b1e983c)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher b1d5f8fd)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 19d28c75)
    ['861', '438be395'],
    // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher cf4d6bc0)
    // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher e94a91c6)
    // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 3967fe59)
    // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher efd6c526)
    // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 0bad9325)
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 5add1ae8)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 8feed2fa)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher bf19750b)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 2f10781f)
    ['861 mit Wald', '746ec833'],
  ])('Seed %s: ohne die feinen Stücke dieselbe Welt wie vor F2', (name, print) => {
    const [, make] = worlds.find(([n]) => n === name)!;
    expect(printOf(make(), { fine: false })).toBe(print);
  });

  /**
   * Felder, in denen die Ecke (x, y) mehr als einen Hauch innen liegt (genau auf der Kante zweier Felder liegt sie über
   * keinem von beiden)
   */
  const under = (x: number, y: number): [number, number][] =>
    [Math.floor(x + 0.5 - 1e-6), Math.floor(x + 0.5 + 1e-6)].flatMap((ox) =>
      [Math.floor(y + 0.5 - 1e-6), Math.floor(y + 0.5 + 1e-6)]
        .filter((oy) => Math.abs(x - ox) <= 0.5 - 1e-6 && Math.abs(y - oy) <= 0.5 - 1e-6)
        .map((oy): [number, number] => [ox, oy]),
    );

  /** Jede Ecke der Stücke des Felds (x, y) über einem Feld neben der Linie: Was liegt darunter, wie hoch liegt die Ecke? */
  function overhangs(w: ReturnType<typeof worldOf>, x: number, y: number) {
    const c = w.cell(x, y);
    // Felder derselben Linie (Höhlenbahn: `rail`, Grubenbahn: `lane` derselben Bahn) tragen das Gleis ohnehin
    const line = (o: typeof c) => (c.rail ? !!o.rail : o.lane?.ride === c.lane?.ride);
    return (c.rail?.fine ?? c.lane?.fine ?? []).flatMap(({ pts, kind }) =>
      Array.from({ length: pts.length / 3 }, (_, v) => {
        const [px, py, pz] = [x - 0.5 + pts[v * 3]!, y - 0.5 + pts[v * 3 + 1]!, pts[v * 3 + 2]!];
        return under(px, py)
          .filter(([ox, oy]) => (ox !== x || oy !== y) && !line(w.cell(ox, oy)))
          .map(([ox, oy]) => ({
            at: `${kind ? 'Schiene' : 'Schwelle'} von ${x},${y} über ${ox},${oy}`,
            o: w.cell(ox, oy),
            z: c.h + pz,
          }));
      }).flat(),
    );
  }

  it.each(worlds.map(([name, make]) => [name, make] as const))(
    'Seed %s: keine Ecke einer Schiene oder Schwelle über einem festen oder anders hohen Feld neben der Linie',
    (_, make) => {
      const w = make();
      let sheets = 0;
      for (let y = -320; y <= 320; y++)
        for (let x = -320; x <= 320; x++) {
          const c = w.cell(x, y);
          sheets += (c.rail?.fine ?? c.lane?.fine ?? []).length;
          for (const { at, o, z } of overhangs(w, x, y)) {
            expect(o.solid, at).toBe(false);
            expect(o.h, at).toBeCloseTo(z, 6);
          }
        }
      expect(sheets).toBeGreaterThan(100);
    },
  );
});

describe('alte Spielstände nach der Freischaltung der Wald-Welt (keine Migration, kein neues Format)', () => {
  // Höhlenbetten vor der Freischaltung, gemessen auf dem Stand von Aufgabe 11 (Schalter aus): In diesen Seeds aus
  // `GROTTE_MOVES` rückt die Grotte am weitesten (861 nach 8,-248, 94 nach -10,-262) oder neben ihren Gang (777)
  it.each([
    [861, [103, -87]],
    [94, [-66, -127]],
    [777, [61, -107]],
  ] as const)(
    'Seed %i: Wer im alten Höhlenbett gespeichert war, wacht in einem Bett auf und kann aufstehen',
    (seed, old) => {
      const w = worldOf(seed, CHILD, BUILT);
      expect(w.homes.hoehle.bed).not.toEqual(old);
      const s = initialState(w, { openGates: OPEN, position: [old[0], old[1]] });
      const { x, y } = s.player;
      const beds = REGION_IDS.map((r) => w.homes[r].bed.join());
      const wake = w.homes[w.realm(x, y)].wake.some(([a, b]) => standHeight(w, s.openGates, a, b) !== null);
      expect(beds).toContain(`${x},${y}`);
      expect(s.sleeping).toBe(true);
      expect(wake).toBe(true);
    },
  );
});
