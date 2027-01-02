// Zuhause je Gegend von Mitwachsen: Bett, Plätze zum Aufwachen, Wiese mit Trögen, Unterstand und Kreis der Portale.
// Jede Gegend bekommt hier ihren Eintrag (TypeScript verlangt ihn); die Welt legt ihn an das Bett der Gegend.
// Konzept: docs/games/mitwachsen.md · Spec: docs/specs/mitwachsen.md

import type { Point, Rect, RegionId } from './mitwachsen';

/**
 * Zuhause einer Gegend, alle Lagen relativ zu ihrem Bett (wo das Bett liegt, weiß die Welt; das der Lichtung in ihrer
 * Mitte bei 0, 0). Jede Gegend hat ein eigenes Zuhause mit Bett, Wiese, Trögen und Unterstand.
 */
export type HomePlan = {
  /** freie Plätze am Bett zum Aufwachen */
  wake: readonly Point[];
  /** so weit um das Bett bleibt es flach und frei */
  clear: number;
  /**
   * Gegenstücke der Portal-Plattformen stehen im Kreis um das Bett, jedes in Richtung seines Tors; schlafend sind sie
   * leere graue Sockel.
   */
  portalRing: number;
  /**
   * Zuhause der gefundenen Tiere: eine offene Wiese rund um das Bett (ohne Zaun), mit Futter und Wasser.
   * Folgende Tiere, die sie betreten, bleiben dort und verteilen sich.
   */
  meadow: number; // Radius der Wiese um das Bett
  food: Point; // Futtertrog
  water: Point; // Wassertrog
  shelter: Rect; // Unterstand: Bei Regen gehen die Tiere der Wiese hierher
  shelterStem: Point; // fester Teil des Unterstands: Pilzstiel in der Mitte, beim Iglu die Mitte der Rückwand
  /** Pustewind (Eis-Welt): Wer im Iglu keinen Platz findet, steht dicht an dieser windgeschützten Stelle daneben */
  lee?: Point;
  /** Im Unterstand stehen die Tiere einer Art beieinander (Pinguine kuscheln, Moschusochsen stehen dicht) */
  huddle?: boolean;
};

/** Plätze zum Aufwachen: rechts, vorn und links neben dem Bett */
const WAKE: readonly Point[] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [-1, 0],
  [-1, 1],
];

export const HOMES: Record<RegionId, HomePlan> = {
  lichtung: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // Die Plattformen (3 × 3) berühren einander nicht und ragen nicht in die Wiese
    meadow: 6,
    food: [-4, 3],
    water: [4, 3],
    shelter: { x0: -3, y0: -5, x1: 3, y1: -3 }, // unter dem Riesenpilz
    shelterStem: [0, -4], // Stiel des Riesenpilzes
  },
  // Gletscherkessel: Schneebett in der Mitte, Schneewiese, Eisschale und Wassertrog aus Eis, dahinter das Iglu
  eis: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // Platz für das Gegenstück des Eis-Portals bleibt frei
    meadow: 6, // Schneewiese
    food: [-4, 3], // Eisschale
    water: [4, 3], // Wassertrog aus Eisblöcken
    shelter: { x0: -3, y0: -5, x1: 3, y1: -3 }, // im Iglu, vorn ein weiter Bogen
    shelterStem: [0, -6], // feste Rückwand des Iglus (x −3 … 3), ihre Mitte zeichnet die Kuppel
    lee: [4, -4], // der Pustewind weht nach rechts (+x): rechts neben dem Iglu ist es windstill
    huddle: true,
  },
  // Kuschelwolke der Wolkenwelt: Wolkenbett, Wiese mit Wolkenklee, Wolkentrog und Wolkenschale, dahinter das
  // Regenbogendach (vorn offen wie das Iglu, die Rückwand trägt den Bogen), daneben das Gieß-Wölkchen (worlds/wolken/)
  wolken: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // Portal-Partner auf der Ausbuchtung der Kuschelwolke (`WOLKEN.nook`, Lieferung 4)
    meadow: 6,
    food: [-4, 3], // Wolkentrog
    water: [4, 3], // Wolkenschale
    shelter: { x0: -3, y0: -5, x1: 3, y1: -3 }, // unter dem Regenbogendach
    shelterStem: [0, -6], // Mitte der Rückwand (x −3 … 3), sie zeichnet Bogen und Pfosten
  },
  // Kristallgrotte: Höhlenbett unter dem ersten Lichtschacht, Mooswiese, Pilzschale und Steintrog, dahinter ein
  // Unterstand (vorn offen, wie das Iglu), dessen Rückwand die Kristallwand ist. Der Lokschuppen kommt mit dem Zug an
  // den Bahnhof (`GROTTE.shed`)
  // Dampftal der Lava-Welt (#96, Aufgabe 2): Kachelofen-Bett, Wiese aus Moos, Futterkrippe aus Basalt und Steinschale,
  // dahinter das Säulendach (vorn offen, die Rückwand aus Basaltsäulen trägt das Steinvordach), darunter Sand; Kürbisbeet,
  // Warmquelle und Pünktchens warmer Stein legt das Paket der Lava-Welt (`LAVA.yard`)
  lava: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // Portal-Partner kommt mit Aufgabe 6
    meadow: 6,
    food: [-4, 3], // Futterkrippe aus Basalt
    water: [4, 3], // Steinschale
    shelter: { x0: -3, y0: -5, x1: 3, y1: -3 }, // unter dem Säulendach
    shelterStem: [0, -6], // Mitte der Rückwand (x −3 … 3), sie zeichnet Vordach und Säulen
  },
  // Waldbett der Wald-Welt (#147, Aufgabe 1): Bett ebenerdig im hohlen Fuß eines dicken Baums, Wiese aus Waldgras,
  // Futtertrog und Wassertrog aus Holz; dahinter die Höhlung des Baums (Unterstand, vorn offen, Rückwand und Seiten aus
  // Rinde), so liegen Bett, Wiese, Tröge und Kreis der Portale auf einem Boden. Baumhaus und Laterne zeichnet ihr Paket
  wald: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // im Kreis steht der Halt des Traktors (Aufgabe 7, #147); einen Portal-Partner gibt es nicht
    meadow: 6,
    food: [-4, 3], // Futtertrog
    water: [4, 3], // Wassertrog
    shelter: { x0: -3, y0: -3, x1: 3, y1: -1 }, // in der Höhlung des Baumfußes, gleich hinter dem Bett
    shelterStem: [0, -4], // Mitte der Rückwand aus Rinde (x −4 … 4); die Seiten (x ±4) reichen bis an die Reihe vor dem Bett
  },
  // Zeltbett der Wüstenwelt (#217, seit Aufgabe 3): Oase mit Wiese, Futtertrog aus Palmholz und Wasserbecken aus Ton
  // links und rechts vom Bett wie bei Lava und Wald, dahinter das offene Zelt als Unterstand (worlds/sand/)
  sand: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // im Kreis steht später der Halt des Sandseglers (Aufgabe 9)
    meadow: 6,
    food: [-4, 3], // Futtertrog
    water: [4, 3], // Wassertrog
    shelter: { x0: -3, y0: -3, x1: 3, y1: -1 }, // im Zelt gleich hinter dem Bett
    shelterStem: [0, -4], // Zeltstange hinten in der Mitte (Aufgabe 3: das Zelt ist ringsum offen, keine Rückwand)
  },
  pyramide: {
    // Bettkammer der Pyramide von innen (#234 P3, Himmelbett mit P10): gleich neben der Tür der Eingangshalle. Keine
    // Tiere wohnen drinnen (sie warten an der Tür, P5): Wiese, Trog und Unterstand sind nur die Kammer selbst, das Paket
    // (worlds/pyramide/) legt dort weder Futter noch Wasser
    wake: WAKE,
    clear: 1,
    portalRing: 0, // kein Portal drinnen: Hinein und hinaus geht es durch die Tür (P5)
    meadow: 2, // der Boden der Kammer ums Bett
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 }, // der Baldachin über dem Bett (P10)
    shelterStem: [0, -2], // Rückwand der Kammer hinter dem Kopfende
  },
  garten: {
    // Der Garten oben (#255 X1b) hat kein Bett drinnen: Sein Zuhause ist das der Grotte (`homeIn`, mitwachsen-ferne.ts),
    // man schläft und wacht im Höhlenbett unten an der Wurzeltreppe. Dieser Eintrag wird darum nie gelegt; er steht hier,
    // weil jede Gegend einen hat (wie die Pyramide: nur der Platz ums Bett, keine Tiere)
    wake: WAKE,
    clear: 1,
    portalRing: 0,
    meadow: 2,
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 },
    shelterStem: [0, -2],
  },
  eisgrotte: {
    // Die Iglu-Bettkammer der Eisgrotte (#255 X3b): gleich hinter dem Spalt, mit dem Schneebett. Keine Tiere wohnen
    // drinnen (sie warten draußen vor dem Spalt): Wiese, Trog und Unterstand sind nur die Kammer selbst, das Paket
    // (worlds/eisgrotte/) legt dort weder Futter noch Wasser (wie die Bettkammer der Pyramide)
    wake: WAKE,
    clear: 1,
    portalRing: 0, // kein Portal drinnen: Hinein und hinaus geht es durch den Spalt
    meadow: 2, // der Boden der Kammer ums Bett
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 }, // die Kuppel des Iglus über dem Kopfende
    shelterStem: [0, -2],
  },
  glutkueche: {
    // Die Gästestube der Glutküche (#255 X4b): gleich hinter der Ofenklappe, mit Oma Glimms Ofenbett. Keine Tiere wohnen
    // drinnen (sie warten draußen, Pünktchen an der Ofenklappe): Wiese, Trog und Unterstand sind nur die Stube selbst,
    // das Paket (worlds/glutkueche/) legt dort weder Futter noch Wasser (wie die Bettkammer der Pyramide)
    wake: WAKE,
    clear: 1,
    portalRing: 0, // kein Portal drinnen: Hinein und hinaus geht es durch die Ofenklappe
    meadow: 2, // der Boden der Stube ums Bett
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 }, // der warme Ofen über dem Kopfende
    shelterStem: [0, -2],
  },
  wolkenschloss: {
    // Das Gästezimmer des Wolkenschlosses mit dem Himmelbett (#255 X5, Plan docs/games/wolkenschloss.md): gleich hinter
    // dem Tor im Schlosshof, gebaut seit Schritt c (in Schritt b war das Wolkenbett draußen das Zuhause, `homeIn`).
    // Keine Tiere wohnen drinnen: nur der Platz ums Bett (wie die Bettkammer der Pyramide)
    wake: WAKE,
    clear: 1,
    portalRing: 0, // kein Portal drinnen: Hinein und hinaus geht es mit dem Aufzug-Wölkchen
    meadow: 2,
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 }, // der Himmel des Himmelbetts über dem Kopfende
    shelterStem: [0, -2],
  },
  biberbau: {
    // Das Blätterbett des Biberbaus (#255 X6b): in der warmen Nische gleich rechts hinter dem runden Eingang aus Stöcken.
    // Keine Tiere der Leiste wohnen drinnen (die Biberfamilie ist ein Wesen des Pakets): Wiese, Trog und Unterstand sind
    // nur die Nische selbst, das Paket (worlds/biberbau/) legt dort weder Futter noch Wasser (wie die Bettkammer der
    // Pyramide)
    wake: WAKE,
    clear: 1,
    portalRing: 0, // kein Portal drinnen: Hinein und hinaus geht es durch den runden Eingang
    meadow: 2, // der Boden der Nische ums Bett
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 }, // das Blätterdach der Nische über dem Kopfende
    shelterStem: [0, -2],
  },
  lichternetz: {
    // Das Moosnest des Lichternetzes (#255 X7b, Hub-Seite „Bett und Rast“: „Gleich hinter dem Eingang ein Moosnest (A)“):
    // in der Nische gleich rechts hinter der Hutklappe. Keine Tiere der Leiste wohnen drinnen (sie warten draußen an der
    // Klappe): Wiese, Trog und Unterstand sind nur die Nische selbst, das Paket (worlds/lichternetz/) legt dort weder
    // Futter noch Wasser (wie die Bettkammer der Pyramide)
    wake: WAKE,
    clear: 1,
    portalRing: 0, // kein Portal drinnen: Hinein und hinaus geht es durch die Hutklappe
    meadow: 2, // der Boden der Nische ums Nest
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 }, // die Wurzeln über dem Kopfende
    shelterStem: [0, -2],
  },
  riff: {
    // Das Riff (#255 X2b) hat kein Bett drinnen (Entscheidung vom 24.12.2026): Sein Zuhause ist das der Wasserwelt
    // (`homeIn`, mitwachsen-ferne.ts), man schläft und wacht im Pfahlhaus. Dieser Eintrag wird darum nie gelegt; er steht
    // hier, weil jede Gegend einen hat (wie der Garten oben)
    wake: WAKE,
    clear: 1,
    portalRing: 0,
    meadow: 2,
    food: [-2, 1],
    water: [2, 1],
    shelter: { x0: -1, y0: -1, x1: 1, y1: -1 },
    shelterStem: [0, -2],
  },
  // Pfahlhaus der Wasserwelt (#235, Platz aus W0, gebaut mit W4): Bett im Pfahlhaus, zwei Tröge aus Treibholz links und
  // rechts (Seegras und Wasser), dahinter das Dach aus Schilf als Unterstand (Konzept, „Zuhause: das Pfahlhaus“); Dielen
  // von der Rückwand bis in die Reihe des Betts (worlds/wasser/)
  wasser: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // im Kreis steht später der Halt des Muschelboots (W10b)
    meadow: 6,
    food: [-4, 3], // Trog für Seegras
    water: [4, 3], // Trog für Wasser
    shelter: { x0: -3, y0: -3, x1: 3, y1: -1 }, // im Pfahlhaus gleich hinter dem Bett
    shelterStem: [0, -4], // Rückwand des Pfahlhauses
  },
  // Pilzbett des Pilzwalds (#298, Platz aus PZ0, gebaut mit PZ3): Bett unter dem großen Schirmpilz, links ein Futtertrog
  // aus einem hohlen Pilzhut (Walderdbeeren), rechts eine Wasserschale aus einem hohlen Hut; der Stiel des Schirmpilzes
  // steht in der Mitte des Unterstands wie der Riesenpilz der Lichtung, sein Hut reicht über das Bett bis vor sein Fußende
  // (Konzept „Pilzwelt öffnen“, „Zuhause: das Pilzbett“; worlds/pilze/)
  pilze: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // im Kreis steht später Schnirkels Halt (PZ10)
    meadow: 6,
    food: [-4, 3], // Futtertrog aus einem hohlen Pilzhut: Walderdbeeren
    water: [4, 3], // Wasserschale aus einem hohlen Pilzhut
    shelter: { x0: -3, y0: -3, x1: 3, y1: -1 }, // unter dem Hut des Schirmpilzes gleich hinter dem Bett
    shelterStem: [0, -2], // Stiel des Schirmpilzes in der Mitte des Unterstands (bis PZ3 hinter ihm, [0, −4])
  },
  hoehle: {
    wake: WAKE,
    clear: 2,
    portalRing: 9, // Platz für das Gegenstück des Portals am stillen See
    meadow: 6, // Mooswiese
    food: [-4, 3], // Pilzschale
    water: [4, 3], // Steintrog
    shelter: { x0: -3, y0: -5, x1: 3, y1: -3 }, // unter dem Dach an der Kristallwand
    shelterStem: [0, -6], // Mitte der Kristallwand (x −3 … 3), sie zeichnet Dach und Pfosten
  },
};
