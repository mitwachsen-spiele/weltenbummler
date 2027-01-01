// Fahrzeuge von Mitwachsen („Reisewege“): je Welt eines, das zwischen einem Halt nahe ihrem Bett und einem Halt auf der
// Lichtung pendelt. Heute der Schlitten der Eis-Welt und die Höhlenbahn; jedes weitere Fahrzeug kommt als Eintrag in
// `RIDES` dazu. Ausnahme (Rückmeldung zur Höhle, 24.11.2026): ein zweites Fahrzeug innerhalb einer Welt, das eine
// Schleife fährt (`loop`, das Grubenbähnchen Funkel `'grube'` in der Grotte, Paket worlds/grube/): Start und Ziel sind
// derselbe Halt, es hält nie auf der Lichtung, hat keinen Wimpel und kein Fest. Die Fahrregeln aller Fahrzeuge bringt das Paket der Fahrzeuge mit (worlds/fahrt/), Strecke und Bild das
// Paket des Fahrzeugs (Schlitten: worlds/eis/mitwachsen-sled*.ts; Zug: worlds/bahn/mitwachsen-train*.ts; Funkel:
// worlds/grube/mitwachsen-funkel*.ts). Die Liste steht
// hier, weil die Pakete einander nicht importieren und jedes seinen Eintrag braucht; der Kern kennt nur die Typen
// (`RideId`). Die Höhlenbahn (`'hoehle'`, Paket worlds/bahn/) kommt mit Tok nach der ersten Heimfahrt mit dem
// Schlitten (Bau 1).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Der Schlitten“ und „Tok und die Bahn“)

import type { GateId } from './mitwachsen';

/**
 * Fahrzeuge: der Schlitten der Eis-Welt, die Höhlenbahn (`'hoehle'`, das Gleis von der Lichtung in die Grotte), die
 * Grubenbahn Funkel (`'grube'`, eine Schleife in der Grotte), der Rodelreifen (`'rodel'`, nur bergab am Rodelberg der
 * Eis-Welt), die Schneeraupe (`'raupe'`, die Rundfahrt der Eis-Welt), die Glitzerblase (`'blase'`, die Rundfahrt der
 * Wolkenwelt seit #27, Lieferung 7 des Plans docs/games/wolkenwelt.md: eine Schleife um die Himmelsmitte), Glitzi
 * der Glitzerdrache (`'wolken'`: seit Lieferung 3 sein Spielstand `packs.fahrt.wolken` als Bote, seit Lieferung 4 das
 * Fahrzeug der Wolkenwelt: erster Flug vom Bett zum Wolkentor, seit #33 als Begleiter vom Bett zur Ankunftswolke), die
 * zwei Trage-Wölkchen der Wolkenwelt (`'trage-berg'` vom Gipfel des Regenbogenbergs, `'trage-bluete'` vom Nordrand der
 * Blütenwolke, je auf die Sternwolke und zurück; Spielgeräte, seit Lieferung 5), die Regenbogenrutsche (`'rutsche'`, nur
 * bergab am Regenbogenberg der Wolkenwelt, seit #26)
 */
export type RideId =
  | 'schlitten'
  | 'hoehle'
  | 'grube'
  | 'rodel'
  | 'raupe'
  | 'blase'
  | 'wolken'
  | 'trage-berg'
  | 'trage-bluete'
  | 'rutsche'
  | 'topf' // Topfboot, die Rundfahrt der Lava-Welt (#125 Aufgabe 3, vorher der Stapftopf): ein Kupfertopf gleitet um die Insel im Glutsee
  | 'kran' // Hebekran der Lava-Welt (#125 Aufgabe 3, vorher der Drehkran): hebt den Topf am Arm auf den Terrassenberg und zurück
  | 'ballon' // Glutballon, das Pendel der Lava-Welt zur Lichtung (#96, Aufgabe 6)
  | 'obsidian' // Obsidianrutsche der Lava-Welt (#96, Aufgabe 10): nur bergab vom Terrassenberg ans Dampftal
  | 'krone' // Eichelgondel, die Rundfahrt der Wald-Welt (#147 Aufgabe 6): von der Station am Riesenbaum über die Wipfel
  | 'traktor' // Traktor mit Anhänger, das Pendel der Wald-Welt zur Lichtung (#147 Aufgabe 7)
  | 'seilzug' // Seilzug der Wald-Welt (#161 Aufgabe B3): ein Korb am Seil am Stamm hinauf auf die flache Krone und zurück
  | 'baumrutsche' // Baumrutsche der Wald-Welt (#168 Aufgabe C4): nur bergab vom Rand der Krone auf den Boden
  | 'duenenrutsche' // Dünenrutsche der Wüstenwelt (#217 Aufgabe 6): nur bergab vom Gipfel der großen Düne in den Sand
  | 'dattelbahn' // Dattelbahn, die Rundfahrt der Wüstenwelt (#217 Aufgabe 8): eine Schleife mit drei Halten auf dem Bohlengleis
  | 'segler' // Sandsegler, das Pendel der Wüstenwelt zur Lichtung (#217 Aufgabe 9)
  | 'muschelrutsche' // Muschelrutsche der Wasserwelt (#235 W7): nur bergab vom Rutschfelsen ins Planschbecken
  | 'glasboot' // Glasbodenboot der Wasserwelt (#235 W8): eine Schleife mit drei Halten an den Stegenden um den Möwenfelsen
  | 'muschelboot' // Muschelboot, das Pendel der Wasserwelt zur Lichtung (#235 W10b): rollt nur an Land
  | 'hutrutsche' // Hutrutsche des Pilzwalds (#298 PZ8): nur bergab vom Hut des Weltenpilzes ins Moospolster
  | 'schnirkel' // Schnecke Schnirkel mit dem Blattwägelchen, das Pendel des Pilzwalds zur Lichtung (#298 PZ10): gleitet nur an Land
  | 'karussell' // Pilzkarussell im Tanzkreis des Pilzwalds (#298 PZ9): dreht sich am Ort, eine Runde in etwa 20 s
  | 'schneckenbahn' // Schneckenbahn des Pilzwalds (#352 F5): Schnirkel zieht das Blattwägelchen, eine Schleife mit vier Halten
  | 'schirmchen'; // Schirmchenflug des Pilzwalds (#352 F6): vom großen Pustepilz über die Hüte auf den Weltenpilz und zurück

/**
 * Vorladen am Halt (`RIDE_PRELOAD`, Konzept „Reisewege“): Steht die Figur höchstens so viele Felder (Schachbrett) vor
 * einem Halt eines Fahrzeugs, holt das Spiel die Pakete, die es zum Fahren braucht (Fahr-Engine, Ziel-Gegend). Fehlt
 * eines noch, schläft das Fahrzeug freundlich (mitwachsen-preload.ts)
 */
export const RIDE_PRELOAD = 6;
/**
 * Zeichen auf dem Wimpel nach der Festfahrt (Schlitten: Schneeflocke; Zug: Kristall, kommt mit der Laternenfahrt;
 * Glitzi: Stern, seine Festfahrt kommt mit Lieferung 6 der Wolkenwelt; Glutballon: Glut, drei runde Kugeln wie ein
 * Häufchen Glut, ohne Zungen, seine Festfahrt kommt mit Aufgabe 10 der Lava-Welt; Traktor: Blatt, er trägt es von Anfang an
 * auf der Kabine, #147 Aufgabe 7; Sandsegler: Pyramide, von Anfang an am Mast, #217 Aufgabe 9; Muschelboot: Muschel,
 * von Anfang an am Bug, #235 W10b; Schnirkel: Pilz, von Anfang an am Blattwägelchen, #298 PZ10)
 */
export type Pennant = 'flocke' | 'kristall' | 'stern' | 'glut' | 'blatt' | 'pyramide' | 'muschel' | 'pilz';

/** Was jedes Fahrzeug hat */
type RideBase = {
  id: RideId;
  gate: GateId; // Tor der Welt, zu der das Fahrzeug gehört
  ticks: readonly [min: number, max: number]; // Dauer einer Fahrt in Takten zu 100 ms (15–20 s; der Rodelreifen 4–6 s)
  /**
   * Höchsttempo in Feldern je Takt (Zug: 0,8 = 8 Felder je Sekunde, Konzept; die Messung in 3D entscheidet, Rückfall 6):
   * Die Fahrt dauert dann Länge / Tempo Takte, in `ticks` gehalten (eine kurze Strecke, etwa bis zum Prellbock in der
   * Bucht, fährt langsamer, damit auch sie 15 s dauert). Ohne Tempo dauert sie Länge × 1,5 Takte, ebenso gehalten
   * (Schlitten)
   */
  pace?: number;
  signal: readonly number[]; // eigenes Signal aus 2 bis 3 Tönen der C-Pentatonik (Hz)
  color: string; // Grundfarbe des Fahrzeugs (auch die Tür nach der ersten Fahrt)
  /**
   * Fährt durch einen Tunnel (Höhlenbahn, Grubenbähnchen Funkel): Glitzi, der Begleiter, fliegt dann nicht nebenher,
   * sondern wartet am Halt (Plan docs/games/wolkenwelt.md, #33)
   */
  tunnel?: true;
  /**
   * Immer da, vom ersten Besuch der Welt an, ohne Stufe im Spielstand (#96, Aufgabe 11: „Alles auf einmal“): die
   * Rundfahrten Schneeraupe und Glitzerblase. Bis Dezember 2026 erschienen sie erst ab dem zweiten Besuch. Ein Fahrzeug
   * nur bergab (`slide`) und ein Spielgerät (`ferry`) sind es ohnehin (`alwaysThere`); Funkel nicht: Ihn gräbt das Kind
   * aus
   */
  always?: true;
  /**
   * Glitzi, der Begleiter, hat darin einen sichtbaren Platz und fährt mit (`aboard`, wie im Tunnel; das Fahrzeug gibt
   * ihm im Bild den Platz, `RideBody.spare`): der Glutballon (auf dem Korbrand neben der Figur, #96 Aufgabe 6), der
   * Topfboot (auf dem Deckelknauf, #96 Aufgabe 7, #125 Aufgabe 3), der Hebekran (auf der Kugel an der Spitze des Arms), die
   * Obsidianrutsche (auf der Moosmatte neben der Figur, #96 Aufgabe 10), die Eichelgondel (oben auf dem Eichelhut, #147
   * Aufgabe 6), der Traktor (vorn auf der Bordwand des Anhängers neben der Figur, #147 Aufgabe 7). Ohne fliegt er nebenher, nur durch einen Tunnel (`tunnel`) sitzt er
   * auch mit darin
   */
  perch?: true;
  /**
   * So viele Takte nach dem Aussteigen aus ihm steigt Antippen nicht ein, es stupst nur an (`nudge`); ein neuer Pfeil
   * hinein steigt sofort ein. Glitzi (#73): Er liegt nach der Landung gleich wieder mit Sattel da, ein Antippen während
   * oder kurz nach der Landung flöge sonst gleich zurück
   */
  tapCalm?: number;
};

/** Ein Fahrzeug, das zwischen dem Halt in seiner Welt und dem Halt auf der Lichtung pendelt (Schlitten, Zug) */
export type ShuttleSpec = RideBase & {
  loop?: undefined;
  slide?: undefined;
  ferry?: undefined;
  pennant: Pennant;
  /**
   * Ab welcher Stufe das Fahrzeug am Halt auf der Lichtung steht: der Schlitten erst nach der ersten Heimfahrt (`fest`,
   * sie ist sein Fest), der Zug gleich nach Bau 1 (`bereit`: Bahnhof Bär liegt auf der Lichtung); ein Pendel mit
   * `always` (der Glutballon) steht ohne Stufe schon wie bei `bereit` an beiden Halten
   */
  out: 'bereit' | 'fest';
};

/**
 * Ein Fahrzeug, das in seiner Welt eine Schleife fährt (`loop`, die Grubenbahn): Start und Ziel sind derselbe Halt, es
 * fährt immer vorwärts. Es hält nie auf der Lichtung (kein `out`), hat keinen Wimpel (kein `pennant`), keine Festfahrt
 * und kein „Gute Nacht“ (es steht nie in Sichtweite des Lichtungsbetts); seine Strecke trägt `RideRoute.loop`
 */
export type LoopSpec = RideBase & {
  loop: true;
  slide?: undefined;
  ferry?: undefined;
  pennant?: undefined;
  out?: undefined;
};

/**
 * Ein Fahrzeug, das nur bergab fährt (`slide`, der Rodelreifen am Rodelberg, Issue 50): Es steht immer oben an seinem
 * Halt `home`, fährt hinab zum Ende seiner Strecke und steht danach wieder oben (im Bild wird es hochgezogen). Es ist
 * immer da, ohne Eintrag im Spielstand, verlässt seine Welt nie, hat keinen Wimpel und kein Fest
 */
export type SlideSpec = RideBase & {
  slide: true;
  loop?: undefined;
  ferry?: undefined;
  pennant?: undefined;
  out?: undefined;
};

/**
 * Ein Spielgerät zwischen zwei Halten derselben Welt (`ferry`, die Trage-Wölkchen der Wolkenwelt, Plan
 * docs/games/wolkenwelt.md, Spike „Entwurf ferry“): Es ist immer da (ohne Stufe; nach der ersten Fahrt merkt der
 * Spielstand `offen`, dann lockt sein Halt nicht mehr), fährt in beide Richtungen, steht an dem Halt, an dem es zuletzt
 * ankam (`Rider.docked`, sonst `home`), und schwebt leer herbei, wenn die Figur am anderen Halt steht. Kein Wimpel, kein
 * Fest, es verlässt seine Welt nie
 */
export type FerrySpec = RideBase & {
  ferry: true;
  loop?: undefined;
  slide?: undefined;
  pennant?: undefined;
  out?: undefined;
};

export type RideSpec = ShuttleSpec | LoopSpec | SlideSpec | FerrySpec;

/**
 * Steht das Fahrzeug immer an seinem Halt, ohne Stufe im Spielstand? Ein Fahrzeug nur bergab, ein Spielgerät zwischen
 * zwei Halten und jedes mit `always` (Schneeraupe, Glitzerblase: vom ersten Besuch an)
 */
export const alwaysThere = (spec: Pick<RideSpec, 'slide' | 'ferry' | 'always'>): boolean =>
  !!spec.slide || !!spec.ferry || !!spec.always;

export const RIDES: readonly [RideSpec, ...RideSpec[]] = [
  // Himmelblauer Holzschlitten mit Schlittenrentier; Schellen D6–A5. Seit #175 Aufgabe D4 auf dem gemeinsamen
  // Bogen-Modul wie der Traktor: ohne feste Dauer (vorher 15–20 s, gemessen jetzt 15–34 s über Seeds 1 bis 20), mit
  // `pace` (8 Felder je s wie der Zug, auf geraden Stücken etwas schneller als bisher) und sanftem An- und Abfahren,
  // in engen Bögen langsamer; `ticks` halten nur Ausreißer
  {
    id: 'schlitten',
    gate: 'eis',
    ticks: [20, 450],
    pace: 0.8,
    signal: [1174.66, 880],
    color: '#78b8e8',
    pennant: 'flocke',
    out: 'fest',
  },
  // Höhlenbahn: kleine Lok mit zwei Wagen in Lila und Silber; Pfiff A5 → C6 (Ding-Dong E5–C5 an den Türen). Seit #175
  // Aufgabe D2 auf dem gemeinsamen Bogen-Modul wie der Traktor: ohne feste Dauer (vorher 15–20 s, das zwang die kurze
  // Strecke bis zum Prellbock auf halbes Tempo), mit `pace` und sanftem An- und Abfahren, langsamer in engen Kurven;
  // `ticks` halten nur Ausreißer
  {
    id: 'hoehle',
    gate: 'hoehle',
    ticks: [20, 450],
    pace: 0.8,
    signal: [880, 1046.5],
    color: '#a07cff',
    tunnel: true,
    pennant: 'kristall',
    out: 'bereit',
  },
  // Grubenbähnchen Funkel: kastenförmige Lok in Petrol mit großer runder Lampe, zwei geschlossene Bankwagen mit Cremedach;
  // eine Schleife in der Grotte (gut 160 Felder, mit 8 Feldern je s höchstens 20 s); Signal D5 → A5 (über 500 Hz, nicht
  // G4 wie „Uh-uh“, Toks Zzz und die Torplatte der Höhle)
  {
    id: 'grube',
    gate: 'hoehle',
    ticks: [20, 450],
    pace: 0.8,
    signal: [587.33, 880],
    color: '#2f8f83',
    tunnel: true,
    loop: true,
  },
  // Rodelreifen am Rodelberg der Eis-Welt: ein runder, roter Reifen; rund 28 Felder bergab (6 Felder je s); seit #175
  // Aufgabe D4 auf dem gemeinsamen Bogen-Modul im Schwung der Bahn, in engen Bögen langsamer, ohne feste Dauer (vorher 4–6 s);
  // Signal E6 → C6 → A5 (hell und abwärts, wie die Abfahrt)
  {
    id: 'rodel',
    gate: 'eis',
    ticks: [20, 450],
    pace: 0.6,
    signal: [1318.51, 1046.5, 880],
    color: '#e8504a',
    slide: true,
  },
  // Schneeraupe der Eis-Welt: eine kleine Pistenraupe in Mint mit dunklen Ketten; eine große Runde durch das Tal (260
  // bis 340 Felder, mit 9 Feldern je s etwa 30 bis 37 s: die Rundfahrt der Eis-Welt, länger als die Fahrten, die
  // irgendwohin bringen); seit #175 Aufgabe D4 auf dem gemeinsamen Bogen-Modul mit 8 Feldern je s längs des Bogens (so
  // schnell wie bisher im Bild: Die Treppe zählte schräge Felder doppelt), in engen Bögen
  // langsamer, ohne feste Dauer (vorher 25–38 s, gemessen jetzt 29–52 s über Seeds 1 bis 20); Signal C5 → E5
  {
    id: 'raupe',
    gate: 'eis',
    ticks: [20, 600],
    pace: 0.8,
    signal: [523.25, 659.25],
    color: '#3fbfa8',
    loop: true,
    always: true,
  },
  // Glitzerblase, die Rundfahrt der Wolkenwelt (#27): eine große schillernde Seifenblase mit rundem Sitz; vom Blasenring
  // am Rand der Bettwolke einmal um die Himmelsmitte und zurück (69 Felder, mit 3 Feldern je s gut 23 s; Plan: 25–38 s:
  // Rundfahrten sind länger als Fahrten, die irgendwohin bringen). Seit #76 ein Drittel kürzer als zuvor (2 Felder je s,
  // knapp 35 s: dem Kind zu langsam): Mit 3 Feldern je s bleibt sie das langsamste Fahrzeug (Rutsche 4, Zug 8, Raupe 9,
  // Glitzi 12) und langsamer als die Figur zu Fuß (knapp 4 je s, `STEP_MS`): Das Auge kommt mit, drei Runden dauern gut
  // 70 s. Fliegt (`RideRoute.air`). Signal G5 → C6 → E6, weich
  {
    id: 'blase',
    gate: 'wolken',
    ticks: [200, 300],
    pace: 0.3,
    signal: [783.99, 1046.5, 1318.51],
    color: '#cdb8f0',
    loop: true,
    always: true,
  },
  // Topfboot, die Rundfahrt der Lava-Welt (#125 Aufgabe 3; bis dahin der Stapftopf aus #96 Aufgabe 7, der auf vier
  // Beinen mit 2 Feldern je s um den See stapfte): ein Kupfertopf ohne Beine schwimmt vor dem Steg am Vorderufer des
  // Glutsees und gleitet einmal um die Insel des Kochtopfbergs (gut 30 Felder je Runde, Zahlensteine: bis 3 Runden).
  // Mit der gemeinsamen Glättung wie der Glutballon: `pace` 0,8 wie Schlitten und Zug, gemessen längs der Runde, die man
  // sieht (`RideRoute.seen`), sanft an- und anlegen (`RideRoute.ease`), an jedem der drei Höhepunkte weich langsamer
  // (`RideRoute.slow`); keine feste Dauer (`ticks` 20 bis 450 halten nur Ausreißer). Schwimmt (`RideRoute.air`), vom
  // ersten Besuch an da (`always`), Glitzi sitzt auf dem Deckelknauf (`perch`). Signal: die Kesselpfeife G5 → C6,
  // darüber ihr „pfff“ auf G6 (G5 → C6 allein ist der Ruf eines Wolken-Tiers)
  {
    id: 'topf',
    gate: 'lava',
    ticks: [20, 450],
    pace: 0.8,
    signal: [783.99, 1046.5, 1567.98],
    color: '#c87a3e',
    loop: true,
    always: true,
    perch: true,
  },
  // Hebekran der Lava-Welt (#125 Aufgabe 3; bis dahin der Drehkran aus #96 Aufgabe 8, ein Karussell am See): ein
  // geschlossener Kupfertopf (der Topf des Topfboots, mit Bügel) hängt am Arm eines Masts am Fuß des Terrassenbergs. Ein
  // Spielgerät zwischen zwei Halten (`ferry`, wie die Trage-Wölkchen): unten am Rundweg und oben auf dem Gipfel, eine
  // Viertelrunde um den Mast (gut 10 Felder Bogen, dazu vier Stufen hinauf). Gemeinsame Glättung: `pace` 0,8 wie
  // Schlitten und Zug längs dessen, was man sieht (Bogen samt Heben, `RideRoute.seen`), sanft heben und aufsetzen
  // (`RideRoute.ease`); keine feste Dauer (`ticks` 10 bis 200 halten nur Ausreißer). Schwebt (`RideRoute.air`), Glitzi
  // sitzt auf der Kugel an der Spitze des Arms (`perch`). Signal: eine kleine Spieluhr C5 → G5 → A5 (C5 E5 G5 ist der
  // Ruf eines Tiers)
  {
    id: 'kran',
    gate: 'lava',
    ticks: [10, 200],
    pace: 0.8,
    signal: [523.25, 783.99, 880],
    color: '#6d8a9c',
    ferry: true,
    perch: true,
  },
  // Glitzi, der Glitzerdrache (Paket der Wolkenwelt, Plan docs/games/wolkenwelt.md, Teil A): Die Figur sitzt im Sattel;
  // der erste Flug vom Bett zur Bucht des Wolkentors (nur hin, `RideRoute.oneway`), nach dem Glitzerfeuer als Begleiter
  // (#33) von Bett zu Bett (#47): vom Lichtungsbett bis neben das Wolkenbett und zurück; fliegt (`RideRoute.air`), Höhe
  // nur im Bild. Seit #175 Aufgabe D6 auf dem gemeinsamen Bogen-Modul: gemessen längs des Bogens, den man sieht
  // (`RideRoute.seen`), höchstens gut 10 Felder je s (`pace` 1,01, mit `LONG` gut 11; bis dahin 1,2 Schritte im Raster,
  // gerade bis 13,2 Felder je s im Bild, schräg gut 9), in engen Kurven langsamer, sanft an und ab. 1,01 ist gemessen
  // das größte Tempo mit Rand unter dem Guard (0,6 Felder je Bild; er fliegt je Bild bis 0,586 × `pace`). Kurze Flüge
  // dauern weiter mindestens 15 s (`ticks`), die längsten aus der Grotte bis 37,4 s (docs/todo.md, Frage in #175). Signal: A5 → E6 → G6,
  // hell wie Glitzer (sein Triller G5–A5–C6 ist sein Ruf als Wesen)
  {
    id: 'wolken',
    gate: 'wolken',
    ticks: [150, 200],
    pace: 1.01,
    signal: [880, 1318.51, 1567.98],
    color: '#8fe0c4',
    pennant: 'stern',
    out: 'bereit',
    tapCalm: 30,
  },
  // Glutballon, das Pendel der Lava-Welt (#96, Aufgabe 6, Plan docs/games/lavawelt.md): türkis-weiß gestreifte Hülle,
  // Weidenkorb, ein glimmender Glutstein statt einer Flamme. Vom ersten Besuch an da (`always`, Entscheidung 1 „Alles
  // auf einmal“), pendelt zwischen dem Basaltkreis in der Bucht der Lava-Welt und dem Basaltkreis am Portalstein der
  // Lichtung, niedrig (fliegt, `RideRoute.air`). Die Strecke ist je nach Lage der Lava-Welt knapp 90 bis knapp 300
  // Felder lang (gemessen über Seeds 1–100, höchstens 302; die langen hinter weiten Gängen, etwa Seeds 20, 27, 56).
  // Seit Aufgabe 19 („Ballon geschmeidig“) so schnell wie Schlitten und Zug, gemessen längs des Bogens, den man sieht
  // (`RideRoute.seen`): `pace` 0,8 (8 Felder je s; gemessen fuhren der Schlitten 6,6 bis 9, im Mittel 7,1, der Zug bis
  // 8, der Ballon vorher mit `pace` 1,5 und festen 15 bis 20 s 6,5 bis 15, im Mittel 8,8). Keine feste Dauer mehr
  // (`ticks` 90 bis 450), dazu sanftes Abheben und Landen (`RideRoute.ease`, je Ende knapp 2 s länger): über Seeds
  // 1–100 13,9 bis 37,7 s, im Median 16,7 s; von Halt zu Halt 5,9 bis 7,3 Felder je s.
  // Glitzi sitzt auf dem Korbrand neben der Figur (`perch`). Signal „Puff“ A2 → E3: tief und weich wie Luft in der Hülle
  {
    id: 'ballon',
    gate: 'lava',
    ticks: [90, 450],
    pace: 0.8,
    signal: [110, 164.81],
    color: '#5fd0c4',
    pennant: 'glut',
    out: 'bereit',
    always: true,
    perch: true,
  },
  // Trage-Wölkchen der Wolkenwelt: kleine runde Wölkchen mit Gesicht, je 16 bis 20 Felder in 4 bis 5 s hinüber (seit
  // #175 Aufgabe D6 auf dem Bogen, samt sanftem An- und Abschweben 5 bis 5,5 s);
  // Signal ein weiches Hinauf (T1 E5 → A5, T2 D5 → G5), leiser als die Fahrzeuge
  {
    id: 'trage-berg',
    gate: 'wolken',
    ticks: [40, 50],
    signal: [659.25, 880],
    color: '#eef4fb',
    ferry: true,
  },
  {
    id: 'trage-bluete',
    gate: 'wolken',
    ticks: [40, 50],
    signal: [587.33, 783.99],
    color: '#eef4fb',
    ferry: true,
  },
  // Regenbogenrutsche am Regenbogenberg der Wolkenwelt (#26): ein Wolkenpolster gleitet in einer Spirale um den Gipfel
  // hinab (4 Felder je s); seit #175 Aufgabe D5 auf dem gemeinsamen Bogen-Modul in einer geschwungenen Rinne, im engen
  // Bogen langsamer, ohne feste Dauer (vorher etwa 6,5 s; `ticks` 20 bis 450 halten nur Ausreißer); Signal G6 → E6 → C6
  // (hell und abwärts wie der Rodelreifen, aber eigene Töne)
  {
    id: 'rutsche',
    gate: 'wolken',
    ticks: [20, 450],
    pace: 0.4,
    signal: [1567.98, 1318.51, 1046.5],
    color: '#f7b3c2',
    slide: true,
  },
  // Obsidianrutsche der Lava-Welt (#96, Aufgabe 10): eine runde Moosmatte gleitet knapp 30 Felder vom obersten
  // Terrassenrand hinab bis an den Rand des Dampftals (gut 4 Felder je s); seit #175 Aufgabe D5 auf dem gemeinsamen
  // Bogen-Modul in einer geschwungenen Rinne, in Bögen langsamer, ohne feste Dauer (vorher etwa 7 s; `ticks` 20 bis 450
  // halten nur Ausreißer); Signal E6 → D6 → A5 (abwärts wie die anderen Rutschen, aber eigene Töne). Ein Spielgerät,
  // keine Rundfahrt; Glitzi sitzt neben der Figur auf der Matte (`perch`)
  {
    id: 'obsidian',
    gate: 'lava',
    ticks: [20, 450],
    pace: 0.45,
    signal: [1318.51, 1174.66, 880],
    color: '#3a3242',
    slide: true,
    perch: true,
  },
  // Eichelgondel, die Rundfahrt der Wald-Welt (#147 Aufgabe 6, Plan docs/games/waldwelt.md): eine große Eichel mit
  // dunklem Hut hängt an einem Seil, das nur als Bild über ihr läuft. Von der Station am Südfuß des Riesenbaums hebt sie
  // sanft ab und fährt niedrig über die Wipfel einmal rund: über den Biberdamm, im Bogen hinter der Krone des Riesenbaums
  // herum, über die Blätterlichtung und zurück (gut 130 Felder, Zahlensteine: bis 3 Runden). Wie Topfboot und Glutballon:
  // `pace` 0,8 wie Schlitten und Zug, gemessen längs der Runde, die man sieht (`RideRoute.seen`), sanft ab- und aufsetzen
  // (`RideRoute.ease`), an jedem der drei Höhepunkte weich langsamer (`RideRoute.slow`); keine feste Dauer (`ticks` 20 bis
  // 450 halten nur Ausreißer). Fliegt (`RideRoute.air`), vom ersten Besuch an da (`always`), Glitzi sitzt oben auf dem
  // Eichelhut (`perch`). Signal: ein Holzklang C4 → G4 → C5 (Entwurf H: „Holzklang C4 beim Losfahren“)
  {
    id: 'krone',
    gate: 'wald',
    ticks: [20, 450],
    pace: 0.8,
    signal: [261.63, 392, 523.25],
    color: '#c99a62',
    loop: true,
    always: true,
    perch: true,
  },
  // Traktor der Wald-Welt (#147 Aufgabe 7, Plan docs/games/waldwelt.md, Entwurf B): ein kleiner grasgrüner Traktor mit
  // großen dunklen Hinterrädern, Kabine und Blatt-Wimpel, dahinter ein Holzanhänger mit niedriger Bordwand; das Kind sitzt
  // im Anhänger, Glitzi vorn auf der Bordwand (`perch`), der alte Specht auf dem Kabinendach, hinten der Beerenkorb. Vom
  // ersten Besuch an da (`always`), pendelt auf dem Boden (nicht `air`) zwischen seinem Halt am Waldbett und dem Halt mit
  // Strohballen am Portalstein des Waldes auf der Lichtung: über den Waldweg, durch Gang und Tor im Spechtbaum neben der
  // Baumscheibe vorbei und den Weltpfad entlang. Wie Glutballon und Gondel: `pace` 0,8 wie Schlitten und Zug, gemessen
  // längs des Bogens, den man sieht (`RideRoute.seen`), sanft an- und abfahren (`RideRoute.ease`); keine feste Dauer
  // (`ticks` 20 bis 450 halten nur Ausreißer). Signal: ein weiches Brummen D3 → A3, nur beim Anfahren (Entwurf H: „nie im
  // Takt“), beim Ankommen zwei Töne
  {
    id: 'traktor',
    gate: 'wald',
    ticks: [20, 450],
    pace: 0.8,
    signal: [146.83, 220],
    color: '#5fae3a',
    pennant: 'blatt',
    out: 'bereit',
    always: true,
    perch: true,
  },
  // Seilzug der Wald-Welt (#161 Aufgabe B3, Wunsch des Sohnes: „auf den Baum gezogen werden und oben drauf herumlaufen“):
  // ein Weidenkorb hängt vor dem Stamm des Riesenbaums an einem Seil, das oben auf der Krone über eine Rolle am Galgen
  // läuft (nur ein Bild). Ein Spielgerät zwischen zwei Halten übereinander (`ferry`, wie der Hebekran): unten am Fuß des
  // Stamms und oben im Loch des Blätterdachs, 3,6 Blöcke höher; oben steigt das Kind auf die flache Krone aus
  // (`RideRoute.deck`). Gemeinsame Glättung wie Hebekran und Gondel: Tempo längs dessen, was man sieht (die Höhe,
  // `RideRoute.seen`), sanft anziehen und absetzen über die ganze kurze Strecke (`RideRoute.ease`); keine feste Dauer
  // (`ticks` 5 bis 60 halten nur Ausreißer). `pace` 0,5: so schnell, wie es auf 3,6 Blöcken ohne Ruck geht (dieselbe
  // Grenze wie Hebekran und Gondel, je Bild von 50 ms höchstens 0,08 Blöcke mehr oder weniger als im Bild davor); mit
  // 0,8 wie der Zug wäre er in 1,3 s oben und ruckte beim Anziehen (0,145). Gemessen 1,8 s hinauf, höchstens 5,1 Blöcke
  // je s (Schlitten 6,6 bis 9, Zug 8, Glitzerblase 3). Schwebt (`RideRoute.air`), immer da (`ferry`), Glitzi sitzt auf dem
  // Korbrand (`perch`). Signal: ein weiches Hinauf G4 → D5 → G5
  {
    id: 'seilzug',
    gate: 'wald',
    ticks: [5, 60],
    pace: 0.5,
    signal: [392, 587.33, 783.99],
    color: '#b5894f',
    ferry: true,
    perch: true,
  },
  // Baumrutsche der Wald-Welt (#168 Aufgabe C4, Rückmeldung des Vaters vom 13.12.2026: „es fehlt noch eine rutsche …
  // als zweite möglichkeit, runterzukommen“): eine hölzerne Rinne vom Rand der begehbaren Krone hinab auf den Waldboden
  // nah am Ringweg, geschwungen (oben fast eben, in der Mitte steil, unten flach auslaufend in ein Laubkissen). Wie
  // Rodelreifen und Obsidianrutsche nur bergab (`slide`): Eine Moosmatte liegt immer oben am Startbrett, das Kind setzt
  // sich darauf und gleitet hinab. Ihr Halt liegt oben auf der Ebene des Seilzugs (`RideRoute.atop`). Gemeinsame Glättung
  // wie Seilzug und Gondel: Tempo längs dessen, was man sieht (Rinne samt Höhe, `RideRoute.seen`), sanft an- und
  // auslaufen (`RideRoute.ease`), keine feste Dauer (`ticks` 5 bis 60 halten nur Ausreißer). `pace` 0,5 wie der Seilzug:
  // so schnell, wie es auf gut 8 Feldern Rinne ohne Ruck geht (dieselbe Grenze wie Seilzug und Gondel, je Bild von 50 ms
  // höchstens 0,08 Felder mehr oder weniger als im Bild davor). Glitzi sitzt neben dem Kind auf der Matte (`perch`).
  // Signal: ein weiches Hinab A5 → E5 → A4 (eigene Töne, nicht die des Seilzugs rückwärts), gespielt wird davon nur ein
  // einziger gleitender Ton beim Losrutschen, A5 hinab zu A4
  {
    id: 'baumrutsche',
    gate: 'wald',
    ticks: [5, 60],
    pace: 0.5,
    signal: [880, 659.25, 440],
    color: '#a77d4f',
    slide: true,
    perch: true,
  },
  // Dünenrutsche der Wüstenwelt (#217 Aufgabe 6, Plan docs/games/wuestenwelt.md, Entwurf Teil C „Rutsche“): eine runde
  // Palmblatt-Schale gleitet vom Gipfel der großen Düne in zwei weiten Bögen durch eine geriffelte Sandrinne ohne
  // Mittellinie hinab ins Sandkissen. Wie die Baumrutsche: `pace` 0,5, gemessen längs der Rinne samt Höhe
  // (`RideRoute.seen`), sanft an- und auslaufen, keine feste Dauer (`ticks` 5 bis 60 halten nur Ausreißer); Glitzi sitzt
  // neben dem Kind in der Schale (`perch`). Signal G5 → D5 → C5 (abwärts wie die anderen Rutschen, eigene Töne, kein Ruf
  // eines Tiers);
  // gespielt wird davon nur ein weiches Gleiten G5 hinab zu C5 beim Losrutschen
  {
    id: 'duenenrutsche',
    gate: 'sand',
    ticks: [5, 60],
    pace: 0.5,
    signal: [783.99, 587.33, 523.25],
    color: '#6aae4c',
    slide: true,
    perch: true,
  },
  // Dattelbahn, die Rundfahrt der Wüstenwelt (#217 Aufgabe 8, Plan docs/games/wuestenwelt.md, Entwurf „Rundfahrt: die
  // Dattelbahn“): eine kleine Lok mit rundem Kessel und gestreiftem Sonnendach, dahinter zwei Bankwagen mit Lehne und
  // Sonnendach, ringsum geschlossen wie Funkel (keine offenen Wagen). Eine Schleife mit drei Halten (`RideRoute.halts`,
  // Fahrart „Schleife mit Halten“ aus Aufgabe 7): Oase, Dünenrutsche, Pyramiden-Vorplatz, auf einem niedrigen Bohlengleis
  // einmal rund durch die Wüste. Wie Funkel und Schneeraupe: `pace` 0,8 wie Schlitten und Zug, gemessen längs des Bogens
  // (`RideRoute.seen`), in engen Bögen langsamer, sanft an jedem Halt; keine feste Dauer (`ticks` 20 bis 600 halten nur
  // Ausreißer). Vom ersten Besuch an da (`always`), Glitzi sitzt oben auf dem Sonnendach der Lok (`perch`). Signal: ein
  // weiches Hinauf G4 → C5 → E5 (eigene Töne, kein Ruf eines Tiers); die Glocke G4 am Halt sagt sie nur, wenn sie leer
  // an dem Halt ankommt, an dem das Kind wartet
  {
    id: 'dattelbahn',
    gate: 'sand',
    ticks: [20, 600],
    pace: 0.8,
    signal: [392, 523.25, 659.25],
    color: '#2f9bb0',
    loop: true,
    always: true,
    perch: true,
  },
  // Sandsegler, das Pendel der Wüstenwelt zur Lichtung (#217 Aufgabe 9, Plan docs/games/wuestenwelt.md, Entwurf „Das
  // Fahrzeug: der Sandsegler“): ein flacher Holzwagen auf drei dicken, runden Ballonrädern mit großem Segel, orange und
  // cremeweiß gestreift, ein Glöckchen am Mast, ein Wimpel mit Pyramide; Glitzi sitzt vorn am Mast im Ausguck-Korb
  // (`perch`). Vom ersten Besuch an da (`always`), sobald das Sandtor offen ist; pendelt auf dem Boden (nicht `air`)
  // zwischen seinem Halt in der Oase am Zeltbett und dem Halt am Portalstein der Wüste auf der Lichtung: durch Gang und
  // Sandsteinbogen neben der Torplatte vorbei. Wie der Traktor: `pace` 0,8 wie Schlitten und Zug, gemessen längs des
  // Bogens (`RideRoute.seen`), sanft an- und abfahren, dabei gleichmäßig in den Halt bremsen wie der Zug
  // (`RideRoute.even`); keine feste Dauer (`ticks` 20 bis 600 halten nur Ausreißer). Signal: ein Wind-„Huii“ E4 → A4 beim
  // Anfahren, das Glöckchen C5 einmal beim Ankommen (je Fahrt ein Glöckchen, nie im Takt)
  {
    id: 'segler',
    gate: 'sand',
    ticks: [20, 600],
    pace: 0.8,
    signal: [329.63, 440, 523.25],
    color: '#e07b39',
    pennant: 'pyramide',
    out: 'bereit',
    always: true,
    perch: true,
  },
  // Muschelrutsche der Wasserwelt (#235 W7, Plan docs/games/wasserwelt.md, Konzept Teil B „Die Muschelrutsche“): eine
  // rosa Muschelschale gleitet auf einer Spirale aus Muschelplatten einmal fast ganz um den Rutschfelsen am Weststrand
  // und gerade hinaus ins begehbare Planschbecken. Wie die Dünenrutsche (Konzept: „das Tempo ist dasselbe“): `pace` 0,5,
  // gemessen längs der Rinne samt Höhe (`RideRoute.seen`), sanft an- und auslaufen, keine feste Dauer (`ticks` 5 bis 180
  // halten nur Ausreißer: rund das Doppelte der gemessenen 88 Takte, wie bei der Düne); Glitzi sitzt auf dem Schoß des Kinds in der Schale
  // (`perch`). Signal C4 → E5 → G5 (eigene Töne, kein Ruf eines Tiers): der Platsch am Ende jeder Fahrt, der einzige Ton
  {
    id: 'muschelrutsche',
    gate: 'wasser',
    ticks: [5, 180],
    pace: 0.5,
    signal: [261.63, 659.25, 783.99],
    color: '#e9a0b4',
    slide: true,
    perch: true,
  },
  // Glasbodenboot der Wasserwelt (#235 W8, Plan docs/games/wasserwelt.md, Konzept Teil B „Boote: die Runde mit dem
  // Glasbodenboot“): ein weißes Boot mit gestreiftem Sonnendach und einer Scheibe aus Glas im Boden. Eine Schleife mit
  // drei Halten (`RideRoute.halts`, Fahrart „Schleife mit Halten“ wie die Dattelbahn) an den Enden von langem Steg,
  // Inselsteg und Buchtsteg, um den Möwenfelsen herum, nie über die Brücke. Wie Dattelbahn und Topfboot: `pace` 0,8 wie
  // Schlitten und Zug, gemessen längs des Bogens (`RideRoute.seen`), in engen Bögen langsamer, sanft an jedem Halt; keine
  // feste Dauer (`ticks` 20 bis 600 halten nur Ausreißer). Schwimmt (`RideRoute.air`), vom ersten Besuch an da
  // (`always`), Glitzi sitzt oben auf dem Sonnendach (`perch`). Signal: ein weiches, tiefes Tuten A3 → E4 → A4 (eigene
  // Töne, kein Ruf eines Tiers); die Glocke E5 am Halt sagt es nur, wenn es leer an dem Halt ankommt, an dem das Kind
  // wartet
  {
    id: 'glasboot',
    gate: 'wasser',
    ticks: [20, 600],
    pace: 0.8,
    signal: [220, 329.63, 440],
    color: '#4fb3c9',
    loop: true,
    always: true,
    perch: true,
  },
  // Muschelboot, das Pendel der Wasserwelt zur Lichtung (#235 W10b, Plan docs/games/wasserwelt.md, Konzept „Das Fahrzeug:
  // das Muschelboot“): eine rosa Muschelschale mit Rippen auf vier Schaufelrädern in Blau und Holz, vorn ein türkiser
  // Wimpel mit Muschel; Glitzi sitzt hinten oben auf der eingerollten Spitze der Muschel (`perch`). Es fährt nur an Land
  // (nicht `air`, wie Segler und Traktor; auf dem See fährt nur das Glasbodenboot): vom Halt am Strand neben dem
  // Pfahlhaus durch Gang und Muscheltor neben der Torplatte vorbei zum Halt am Portalstein der Wasserwelt auf der
  // Lichtung. Vom ersten Besuch an da (`always`), sobald das Muscheltor offen ist. Wie der Segler: `pace` 0,8 wie
  // Schlitten und Zug, gemessen längs des Bogens (`RideRoute.seen`), sanft an- und abfahren, gleichmäßig in den Halt
  // bremsen (`RideRoute.even`); keine feste Dauer (`ticks` 20 bis 600 halten nur Ausreißer). Signal (eigene Töne, kein
  // Ruf eines Tiers): ein weiches Plätschern D4 → G4 beim Anfahren, beim Ankommen ein einzelnes D5 (je Fahrt einmal)
  {
    id: 'muschelboot',
    gate: 'wasser',
    ticks: [20, 600],
    pace: 0.8,
    signal: [293.66, 392, 587.33],
    color: '#e98aa6',
    pennant: 'muschel',
    out: 'bereit',
    always: true,
    perch: true,
  },
  // Hutrutsche des Pilzwalds (#298 PZ8, Plan docs/games/pilzwelt.md, Konzept „Pilzwelt öffnen“, „Die Hutrutsche“): vom
  // Rand des Huts des Weltenpilzes geht eine breite, orange Rinne in einem weiten Bogen (Halbmesser 4,5) hinunter ins
  // weiche Moospolster; über die Rampe führt sie als Brücke. Das Kind sitzt in einem großen Blatt (wie die
  // Palmblatt-Schale der Wüste), Glitzi vorn im Blatt (`perch`). Wie Dünen- und Muschelrutsche (Konzept: „etwa 4 bis 5
  // Sekunden“): `pace` 0,5, gemessen längs der Rinne samt Höhe (`RideRoute.seen`), sanft an- und auslaufen, keine feste
  // Dauer (gemessen 41 Takte, 4,1 s; `ticks` 5 bis 90 halten nur Ausreißer: rund das Doppelte). Signal G3 → D4 → G4 (eigene
  // Töne, kein Ruf eines Tiers): das weiche „pluff“ ins Moos am Ende jeder Fahrt, der einzige Ton
  {
    id: 'hutrutsche',
    gate: 'pilze',
    ticks: [5, 90],
    pace: 0.5,
    signal: [196, 293.66, 392],
    color: '#e2702e',
    slide: true,
    perch: true,
  },
  // Schnecke Schnirkel mit dem Blattwägelchen, das Pendel des Pilzwalds zur Lichtung (#298 PZ10, Plan
  // docs/games/pilzwelt.md, Konzept „Das Fahrzeug: Schnecke Schnirkel mit dem Blattwägelchen“): eine große, freundliche
  // Kristallschnecke mit rosa glimmendem Haus zieht ein grünes Blatt mit Moospolster, in dem das Kind sitzt; Glitzi sitzt
  // oben auf ihrem Haus (`perch`). Sie gleitet nur an Land (nicht `air`, wie Segler und Muschelboot): vom Halt neben dem
  // Pilzbett durch Gang und Pilztor neben der Torplatte vorbei zum Halt am Portalstein des Pilzwalds auf der Lichtung. Vom
  // ersten Besuch an da (`always`), sobald das Pilztor offen ist. Tempo wie Zug und Schlitten (Konzept: „Tempo wie Zug
  // und Schlitten, ohne feste Dauer“; die 20 s aus „Reisewege“ gelten nicht mehr), gemessen längs des Bogens
  // (`RideRoute.seen`), sanft an- und abfahren, gleichmäßig in den Halt bremsen (`RideRoute.even`); keine feste Dauer
  // (`ticks` 20 bis 600 halten nur Ausreißer). `pace` 0,8 wie Zug und Schlitten, auf geraden Stücken höchstens 8 Felder
  // je s wie sie (#352 F1, Rückmeldung „Der Gang zur Pilzwelt ist sehr langsam“: schneller wurde sie, weil sie erst in
  // Bögen enger als 2,4 Felder bremst wie der Schlitten, `SHARP`; über Seeds 1–30 im Mittel 4,9 → 5,6 Felder je s, der
  // Zug 5,8). Signal C5 → D5 → E5 (eigene Töne, kein Ruf eines Tiers; Konzept:
  // „Blubb C5–E5“): beim Anfahren ein weiches „blubb“ C5 → E5, beim Ankommen ein einzelnes D5 (je Fahrt einmal)
  {
    id: 'schnirkel',
    gate: 'pilze',
    ticks: [20, 600],
    pace: 0.8,
    signal: [523.25, 587.33, 659.25],
    color: '#f4a6cc',
    pennant: 'pilz',
    out: 'bereit',
    always: true,
    perch: true,
  },
  // Pilzkarussell im Tanzkreis des Pilzwalds (#298 PZ9, Plan docs/games/pilzwelt.md, Konzept „Pilzwelt öffnen“, „Die
  // Rundfahrt: das Pilzkarussell“): ein großer, flacher Pilz mitten im Kreis der Glockenpilze, dessen Hut sich langsam
  // dreht, darauf kleine Pilzsitze. Neue Fahrart „drehen am Ort“ (`RideRoute.spin`, mitwachsen-ride-spin.ts): eine
  // Rundfahrt (`loop`) mit einem Halt, der Sitz läuft auf einem Kreis um den Stiel. Vom ersten Besuch an da (`always`),
  // Glitzi sitzt oben auf der Spitze (`perch`). Konzept „Mit einer Runde in etwa 20 Sekunden ist es sehr ruhig“; nach
  // der Rückmeldung vom 31.12.2026 („Das Karussell ist langsam“, #352 F2) schneller, aber ruhig: `pace` 0,075 (vorher
  // 0,044) längs des Kreises (Halbmesser 1,05, 6,6 Felder), mit dem sanften Anfahren und dem gleichmäßigen Bremsen in den
  // Halt gemessen gut 12 s je Runde (vorher 20 s), der Sitz gut einen halben Schritt je s; `ticks` 50 bis 400 halten nur
  // Ausreißer. Aussteigen per Antippen wie bei jeder Rundfahrt. Signal E5 → G5 → C6 (eigene Töne, kein Ruf
  // eines Tiers): eine ganz leise Spieluhr beim Anfahren, beim Ankommen ein leises G5; dazwischen still
  {
    id: 'karussell',
    gate: 'pilze',
    ticks: [50, 400],
    pace: 0.075,
    signal: [659.25, 783.99, 1046.5],
    color: '#f3a676',
    loop: true,
    always: true,
    perch: true,
  },
  // Schneckenbahn des Pilzwalds (#352 F5, Rückmeldung des Vaters vom 31.12.2026: ohne Bahn „eher lahm“): Schnirkel zieht
  // das Blattwägelchen mit einem zweiten Blatt dahinter auf einer festen Moosbahn einmal rund durch den Pilzwald, eine
  // Schleife mit Halten wie Dattelbahn und Glasbodenboot (`loop`, `RideRoute.halts`): Pilzbett (der erste), Weltenpilz,
  // Tauteich und Tanzkreis. Vom ersten Besuch an da (`always`), Glitzi oben auf ihrem Haus (`perch`). Tempo des Zugs
  // (`pace` 0,8 wie Zug, Schlitten und Dattelbahn, längs des Bogens, sanft an jedem Halt, in engen Bögen langsamer),
  // keine feste Dauer (`ticks` 20 bis 600 halten nur Ausreißer). Gelenkt wird nie. Signal A4 → C5 → D5 (eigene Töne,
  // nah an Schnirkels „blubb“): ein weiches „blubb“ beim Anfahren, ein Ton beim Ankommen, die Glocke am Halt nur, wenn
  // das Kind dort wartet
  {
    id: 'schneckenbahn',
    gate: 'pilze',
    ticks: [20, 600],
    pace: 0.8,
    signal: [440, 523.25, 587.33],
    color: '#64a35c',
    loop: true,
    always: true,
    perch: true,
  },
  // Schirmchenflug des Pilzwalds (#352 F6, Rückmeldung vom 31.12.2026, Entscheidung des Vaters: „Jonas schwebt an einem
  // Schirmchen von einem großen Pustepilz über die Hüte zum Weltenpilz und zurück. Er lenkt nicht. Ein- und Aussteigen
  // klar, Flug glatt, Kamera ruhig“): Am großen Pustepilz neben dem Ringweg steht ein Schirmchen wie von einer
  // Pusteblume, das Kind hängt sich an sein Samenkorn und schwebt in einem flachen Bogen über die Hüte auf den Hut des
  // Weltenpilzes; von dort wieder zurück. Ein Spielgerät zwischen zwei Halten (`ferry`, wie Trage-Wölkchen, Hebekran und
  // Seilzug): immer da, fliegt hin und zurück, steht an dem Halt, an dem es zuletzt ankam, und schwebt leer herbei, wenn
  // das Kind am anderen steht (`RideRoute.fetch`). Gemeinsame Glättung wie Glutballon und Gondel: `pace` 0,8 wie Schlitten
  // und Zug längs des Bogens, den man sieht (`RideRoute.seen`), sanft an und ab (`RideRoute.ease`), keine feste Dauer
  // (`ticks` 10 bis 300 halten nur Ausreißer). Schwebt (`RideRoute.air`), Glitzi fliegt nebenher (kein `perch`: Das
  // Schirmchen hat keinen Platz für ihn). Signal D5 → A5 → D6: leicht und hell wie Luft (eigene Töne, kein Ruf eines
  // Tiers), nur beim Abheben; sonst leise
  {
    id: 'schirmchen',
    gate: 'pilze',
    ticks: [10, 300],
    pace: 0.8,
    signal: [587.33, 880, 1174.66],
    color: '#f7f4ee',
    ferry: true,
  },
];
