// Freischaltung der Wolkenwelt (`WOLKEN_LIVE` an seit Lieferung 4, src/data/games/mitwachsen-live.ts): Damit ändert sich
// die Welt des Kindes bewusst. Hinter dem Wolkentor liegt jetzt ihr Platz (ohne Paket eine Klippe), die Grotte rückt in
// manchen Seeds (sie kommt nach der Wolkenwelt, gemessen über Seeds 1 bis 900: 119 von 900 Grotten liegen anders, Seed 221
// nur um zwei Ecken, Plan docs/games/wolkenwelt.md, Lieferung 4). Ein Fingerabdruck je Seed hält ab jetzt fest, was die
// Welt baut (Felder der Lichtung, der Gänge, des Gletschertals, der Grotte und der Wolkenwelt, Wohnorte, Klangsteine,
// Portale, Wegsteine, Betten); bis Lieferung 3 hielt er die Welt ohne den Schalter fest (Seed 1: 6f3e3080, 42: cfbff2a5,
// 7: 6fa7ca53). Ändert er sich, dann nur mit Absicht und Begründung. Bewusst neu gesetzt mit der Freischaltung der
// Lava-Welt (Aufgabe 12 von #96: ihr Platz vor der Grotte, die Grotte rückt in 141 von 900 Seeds, rings um den Bahnsteig
// der Grubenbahn bleibt ein Feld frei, der Abdruck nimmt ihr Bett mit; mitwachsen-lava-live.test.ts); vorher Seed 1: 926f2695, 42: 20ee5a17, 48: d57d6421, 123: d230b8f8, mit
// Wolkenwelt 1: a0748c0b, 7: ab27a77d. Bewusst neu gesetzt mit der Freischaltung der Wald-Welt (Aufgabe 12 von #147: ihr
// Platz hinter dem Tor im Spechtbaum, ohne Paket eine Klippe, der Abdruck nimmt das Waldbett mit;
// mitwachsen-wald-live.test.ts); vorher Seed 1: 2e381fc0, 42: 13fdbe93, 48: 2b12b6c4, 123: f32cc31d, mit Wolkenwelt
// 1: 8530016b, 7: 7eec5614.
// Plan: docs/games/wolkenwelt.md (Teil F, Schritt 4; Tests „Welt“)
import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../../data/games/mitwachsen';
import { initialState } from './mitwachsen-state';
import { standHeight } from './mitwachsen-world';
import { PACKS, WOLKEN_PACK, bareOf, printOf, worldOf } from './test-worlds';

describe('mit WOLKEN_LIVE (Freischaltung, Lieferung 4): die Welt des Kindes, bewusst neu gesetzt', () => {
  // #124 (Rand der Grotte als Tiefstein, `Cell.rim`, nur Bild): bewusst neu gesetzt; ohne das Merkmal genau die
  // Abdrücke davor (1: 295604e6, 42: 4b37a9cd, 48: c6b6d590, 123: 3fe6c1ff, mit Wolkenwelt 1: 0d890d2d)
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
    expect(printOf(worldOf(seed))).toBe(print);
  });

  // Seit Umbau U4 (#48) rückt die Wolkenwelt in diesen Seeds neben ihren Gang (vorher bis 184 Felder Steg, Seed 48;
  // in Seed 123 liegt das Höhlentor gleich daneben): ohne ihr Paket bleibt die Welt gleich, die Grotte rückt nicht
  // (Abdrücke vor U4 auf 41b17cd gemessen, ebenso gleich für 5, 6, 16, 39, 87, 147, 193, 273, 350, 625); seit der
  // Lava-Welt (Aufgabe 12 von #96) mit ihrem Platz neu gesetzt
  // seit #175 Aufgabe D3 trägt die Grotte den Platz neben dem offenen Gleis der Grubenbahn (`Lane.part` `room`, kein
  // Wohnplatz mehr; vorher c5d34875, d50e5d77)
  it.each([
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
  ])('Seed %i mit Eis-Welt und Grotte, Wolkenwelt neben dem Gang: wie vor U4', (seed, print) => {
    expect(printOf(worldOf(seed))).toBe(print);
  });

  // mit der Wolkenwelt bewusst neu gesetzt mit #76 (nur noch Zahlensteine 1 bis 3: Das Feld von Stein 4 am Blasenring
  // wird frei, die Füllung rückt); vorher b67b72a7 mit #71 (Papierdrache am Pfahl auf der Blütenwolke, er nimmt der
  // flachen Füllung ein Feld); vorher 73138385 mit #27 (Glitzerblase: Blasenring und Zahlensteine am Rand der Bettwolke, der
  // Weg dorthin hält Türmchen und Lieblingsorte fern, die Laterne dort und die Füllung rücken); vorher be091313 mit U7 #51
  // (Höhe und Himmel: Wolkentürmchen, dafür weniger flache Füllung, Lieblingsorte der ersten Tiere); davor b2284fa8 mit U6 #50 (Plätze: Laternen an D und neben dem Portal am Tor; Seed 1 liegt
  // in Lage Süd, Ausbuchtung und Gieß-Wölkchen bleiben dort); 905dc578 mit U5 #49, Layout V2 und flache Füllung; 9b358805 mit #26,
  // Spielorte; 00b25e84 mit #35, 9fcebffc mit #34, 81b3f46f mit Lieferung 5, davor 41e9c811); ohne ihr Paket bleibt die Welt
  // des Kindes gleich (oben)
  // seit #175 Aufgabe D3 trägt die Grotte den Platz neben dem offenen Gleis der Grubenbahn (`Lane.part` `room`, kein
  // Wohnplatz mehr; vorher a5b87d37)
  // #175 Aufgabe D5: Obsidian- und Regenbogenrutsche auf den Feldern unter ihrem Bogen (vorher 39fb8dca)
  // #188 F1: Regenbogen- und Obsidianrutsche in weitem Bogen über die Ringe des Bergs (vorher 8d3cc2d6)
  // #188 F1: Rodelberg ohne Fülle, Auslauf so breit eingeschnitten wie er ist, Bogen der Bahn weiter (vorher 711c56c1)
  // #188 F1: Runde der Schneeraupe: Tannen weichen bis zwei Felder neben ihr, Fülle und Fähnchen bis drei, Piste auf den Feldern unter ihrem Bogen (vorher 2263f635)
  // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher e7abf4a1)
  // #197 H1 Prüfung: Runde der Schneeraupe rund um das Tal, Schnee neben ihr eben, Bogen des Schlittens nur über Ecken der Treppe (vorher 79ae35e1)
  // #197 H2: Gleis der Höhlenbahn rund, Bahnhof Fledermaus und Toks Platz ein Feld weiter außen und hinten (vorher 50470d19)
  // #197 H3: Gleis der Grubenbahn rund (Hinweg weiter innen, Gang ab dem geraden Hinweg, Platz um die Bögen, Glitzergang dort breiter) (vorher 87667b80)
  // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher 29e2ae34)
  // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 8516068e)
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 303f0be9)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 3545a5bc)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 7b2affcb)
  it.each([[1, '43a23260']])('Seed %i mit Eis-Welt, Grotte und Wolkenwelt', (seed, print) => {
    // #175 Aufgabe D4: kein Wohnplatz neben Schneespur und Runde, Bahn am Rodelberg in einem Schwung (vorher bb2f78aa)
    expect(printOf(worldOf(seed, [...PACKS, WOLKEN_PACK]))).toBe(print);
  });

  // #197 H1: Schneespur rund (gerader Anlauf auf den Halt im Kessel, frei neben ihr, freier Platz vor dem Eistor) (vorher bc7d6284)
  // #199 I1: Hofplatz vor dem Tor im Spechtbaum (8 Reihen tief, 4 Felder zu beiden Seiten frei, damit der Traktor in jeder Welt einen Weg findet) (vorher d27dd4a4)
  // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher bc5496b9)
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 69cfb8cb)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher dba50ee7)
  it.each([[7, '58c552e3']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });
});

describe('alte Spielstände nach der Freischaltung (keine Migration, kein neues Format)', () => {
  it.each([4, 7, 20])(
    'Seed %i (die Grotte liegt jetzt anders): Wo die Figur auch gespeichert war, sie wacht in einem Bett auf und kann aufstehen',
    (seed) => {
      const w = worldOf(seed, [...PACKS, WOLKEN_PACK]);
      const g = w.gates.get('hoehle')!;
      const old = [20, 40, 60, 80].map((t): [number, number] => [g.mid[0] + g.out[0] * t, g.mid[1] + g.out[1] * t]);
      const sky = w.homes.wolken.bed.map((v) => v + 9) as [number, number];
      const bad: string[] = [];
      for (const position of [...old, sky, [0, 300] as [number, number]]) {
        const s = initialState(w, { openGates: ['eis', 'hoehle', 'wolken'], position });
        const { x, y } = s.player;
        const beds = REGION_IDS.map((r) => w.homes[r].bed.join());
        // im Bett (das Bett selbst ist fest), mit einem Feld daneben zum Aufstehen
        const wake = w.homes[w.realm(x, y)].wake.some(([a, b]) => standHeight(w, s.openGates, a, b) !== null);
        if (!beds.includes(`${x},${y}`) || !s.sleeping || !wake) bad.push(position.join());
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});
