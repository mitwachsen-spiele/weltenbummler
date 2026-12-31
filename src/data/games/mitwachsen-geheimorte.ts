// Die Stelle weit weg für die Geheimorte (#255 K0, Plan docs/games/geheimorte.md): ein festes Rechteck fern aller
// Welten, in jedem Seed gleich, mit je einem Platz für die sechs Geheimorte nach der Pyramide. Gemessen in K0 über die
// Seeds 1–900: In der Welt des Kindes (ohne Wüste) reicht keine Welt weiter als 382 Felder von der Mitte, bis zur Stelle
// bleiben mindestens 703. Mit der Wüste rückt die Grotte in zwei Seeds weit hinaus (367 bis 852, 640 bis 837), bis zur
// Stelle bleiben dann noch 148 (Seed 367). Ein Geheimort ist eine Gegend in einer Gegend (`Region.within` mit `Region.far`) wie
// die Pyramide, nur liegt er hier statt in einer freien Stelle seiner Welt: Er hat kein Tor und keinen Platz (`room`),
// die Hüllenrechnung kennt ihn nicht, also rückt keine Welt und kein Tal wird kürzer. Die Tür bleibt in seiner Welt
// draußen (`Kessel.doors`). Seit #255 X7a wächst die Stelle um eine Spalte nach Osten (Hub-Seite „Pilzwelt öffnen“,
// Teil H): Dort liegt der siebte Platz, der des Lichternetzes unter dem Pilzwald, und ein achter bleibt frei; nach Westen
// rückt nichts, die sechs Plätze liegen, wo sie lagen. Eigene Datei ohne Importe wie mitwachsen-live.ts, weil die
// Gegenden (mitwachsen.ts) sie kennen.

/**
 * Die Geheimorte an der Stelle weit weg, in der Reihe der Tür-Kette nach der Pyramide (Entscheidung vom 24.12.2026):
 * Garten oben (Grotte), Riff (Wasserwelt), Eisgrotte (Eis), Glutküche (Lava), Wolkenschloss (Wolken), Biberbau (Wald),
 * seit #255 X7b als achter und letzter Ort das Lichternetz (Pilzwald; Hub-Seite „Pilzwelt öffnen“, Frage 15).
 * Im Code heißen sie wie im Plan, für Jonas und Eltern „Geheimorte“. Die Pyramide bleibt in der Wüste (gratis, P3)
 */
export const GEHEIMORT_IDS = [
  'garten',
  'riff',
  'eisgrotte',
  'glutkueche',
  'wolkenschloss',
  'biberbau',
  'lichternetz',
] as const;
export type GeheimortId = (typeof GEHEIMORT_IDS)[number];

/**
 * Alle Plätze an der Stelle weit weg, je Geheimort einer in der Reihe der Tür-Kette. Seit #255 X7a hat das Lichternetz
 * (Geheimort des Pilzwalds, X7, Pläne in worlds/lichternetz/) hier seinen Platz; seit X7b steht es mit seiner Tür und
 * seinem Schalter auch in der Tür-Kette (`GEHEIMORT_IDS`, `INSIDE_IDS`, `STAGE_PLACES`), als achter und letzter Ort, darum
 * sind es dieselben. Der achte Platz (`areaOf(7)`) bleibt frei
 */
export const FAR_IDS = GEHEIMORT_IDS;
export type FarId = (typeof FAR_IDS)[number];

/** Rechteck in Feldern der Karte, Grenzen eingeschlossen (wie `Rect` in mitwachsen.ts) */
export type FarRect = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };

/**
 * Die Stelle weit weg: x 1000 bis 1509, y −110 bis 109 (510 × 220 Felder), östlich der Lichtung, wie in K0 Teil 1
 * gemessen und in K0 Teil 2 nachgemessen. Nicht näher als x 1000: Mit der Wüste reicht die Grotte in Seed 367 bis
 * x 852 (in 640 bis 837), dann bleiben bis zur Stelle 148 Felder Luft; dazu kommt noch die Wasserwelt (#235). Bis
 * #255 X7a endete sie bei x 1379 (drei Spalten); die vierte Spalte x 1390 bis 1509 trägt das Lichternetz und einen
 * freien achten Platz. Nach Osten liegt keine Welt (gemessen über die Seeds 1–900: keine Welt rückt, Luft unverändert)
 */
export const FERNE: FarRect = { x0: 1000, y0: -110, x1: 1509, y1: 109 };

/** Ein Platz je Ort: 120 × 100 Felder samt Mauern (bis 12 000 Felder, das 4- bis 6-Fache der geplanten 2 000 bis 3 000 begehbaren) */
export const FAR_SIZE = { w: 120, h: 100 } as const;
/** Abstand zwischen zwei Plätzen (Landschaft dazwischen, nie betreten) */
export const FAR_GAP = 10;
/**
 * So viele Felder bleibt jede Welt samt Steg und Tor mindestens von der Stelle weg (Tests über die Seeds 1–900:
 * mitwachsen-welten-ferne.test.ts ohne Wüste, mitwachsen-abstand-ferne.test.ts mit ihr); gemessen sind mindestens 703
 * ohne Wüste und 148 mit ihr (Seed 367)
 */
export const FAR_CLEAR = 100;

/**
 * Die Farben des bunten Rings der Glutküche (#255 X4d): der große Ring am Ende der Geschichte drinnen und das Andenken
 * draußen um den Kochtopfberg sind derselbe Ring (Honig, Rosa, Lila, Himmelblau, Mint, Pfirsich; kein Rot, kein Gold).
 * Hier, weil beide Pakete (Glutküche und Lava-Welt) ihn zeichnen und keins das andere importiert (Review X4d: vorher zwei
 * gleiche Listen)
 */
export const GLUTKUECHE_RING = ['#ffd27a', '#f7a6c8', '#c4b0f4', '#9fd4ff', '#a8ecc8', '#ffc0a0'] as const;

/**
 * Die Bänder des Regenbogens des Wolkenschlosses (#255 X5d), von außen nach innen: der Regenbogen über dem Glockensaal am
 * Ende der Geschichte drinnen und das Andenken draußen an der Kuschelwolke sind derselbe (Rosa, Pfirsich, Hellgelb, Mint,
 * Himmelblau, Lila; Pastell wie die Regenbogenbrücke, kein Rot, kein Gold). Hier, weil beide Pakete (Wolkenschloss und
 * Wolkenwelt) ihn zeichnen und keins das andere importiert
 */
export const WOLKENSCHLOSS_REGENBOGEN = ['#f6b8c8', '#fcd0a8', '#fbe9a0', '#bfe8c4', '#a9d4f6', '#cbbdf2'] as const;

/**
 * Die Lichter der Lichterkette des Biberbaus (#255 X6d), der Reihe nach: die Lichterkette im Wohnkessel am Ende der
 * Geschichte drinnen und das Andenken draußen über dem runden Eingang an der Biberburg leuchten in denselben Farben
 * (Bernstein, warmes Weiß, Pfirsich, helles Honig; warm wie das Bernsteinlicht des Baus, kein Gold, kein Rot). Hier,
 * weil beide Pakete (Biberbau und Wald-Welt) sie zeichnen und keins das andere importiert
 */
export const BIBERBAU_LICHTER = ['#f6c27e', '#fff0d0', '#f8b48a', '#ffe2b0'] as const;

/**
 * Wie das Bild an Tür, Treppe und Raus eines Geheimorts abblendet, wo es nicht warm abblendet wie überall (#255 X5e, das
 * Wolkenschloss, Hub-Seite „Hinein“: „Es steigt sanft, so geschmeidig wie die anderen Fahrten, dann Abblenden in
 * Weiß-Rosa“): oben und unten `edge`, in der Mitte `mid`. `ride` (ms): so lange dauert das Abblenden hinein und zu Fuß
 * hinaus, wenn das Aufzug-Wölkchen Jonas trägt (so lang wie der Flug am Schluss der Pyramide, `INSIDE_FADE.flug`); dabei
 * ziehen die Farben langsam am Bild vorbei, nach unten beim Steigen, nach oben beim Sinken. Ohne Eintrag: warm wie bisher
 */
export type GeheimortFade = { readonly edge: string; readonly mid: string; readonly ride: number };

/** Die Geheimorte, die anders abblenden; Weiß und ein helles Rosa, kein Gold */
export const GEHEIMORT_FADE: Readonly<Partial<Record<GeheimortId, GeheimortFade>>> = {
  wolkenschloss: { edge: '#ffffff', mid: '#f8d6e4', ride: 1400 },
};

/** Tor der Welt, hinter der ein Geheimort seine Tür hat (eine `GateId`, Test; ohne Import, siehe oben) */
export type FarHost = 'hoehle' | 'wasser' | 'eis' | 'lava' | 'wolken' | 'wald' | 'pilze';

/** Ein Platz an der Stelle weit weg: Welt mit der Tür (`host`), Name für Eltern und das Rechteck (`area`) */
export type FarSlot = { readonly host: FarHost; readonly name: string; readonly area: FarRect };

/**
 * Platz Nummer `i` (0 bis 7): die ersten sechs drei nebeneinander in zwei Reihen (seit K0), ab dem siebten (#255 X7a) die
 * vierte Spalte östlich davon, oben und unten; mit `FAR_GAP` dazwischen, quer in der Mitte der Stelle. So bleiben die
 * sechs Plätze von K0, wo sie sind
 */
export function areaOf(i: number): FarRect {
  const [col, row] = i < 6 ? [i % 3, Math.floor(i / 3)] : [3, i - 6];
  const top = FERNE.y0 + Math.floor((FERNE.y1 - FERNE.y0 + 1 - 2 * FAR_SIZE.h - FAR_GAP) / 2);
  const x0 = FERNE.x0 + col * (FAR_SIZE.w + FAR_GAP);
  const y0 = top + row * (FAR_SIZE.h + FAR_GAP);
  return { x0, y0, x1: x0 + FAR_SIZE.w - 1, y1: y0 + FAR_SIZE.h - 1 };
}

const HOSTS: Readonly<Record<FarId, readonly [FarHost, string]>> = {
  garten: ['hoehle', 'Garten oben'],
  riff: ['wasser', 'Riff'],
  eisgrotte: ['eis', 'Eisgrotte'],
  glutkueche: ['lava', 'Glutküche'],
  wolkenschloss: ['wolken', 'Wolkenschloss'],
  biberbau: ['wald', 'Biberbau'],
  lichternetz: ['pilze', 'Lichternetz'],
};

/**
 * Der Platz je Geheimort, reserviert (#255 K0): Solange kein Ort gebaut ist, liegt dort nur die Landschaft, die
 * niemand betritt; gebaut wird ein Ort erst mit seiner Gegend, seinem Schalter und seinem Paket (X1 bis X7). Der achte
 * Platz (`areaOf(7)`) bleibt frei
 */
export const FAR_SLOTS: Readonly<Record<FarId, FarSlot>> = Object.fromEntries(
  FAR_IDS.map((id, i) => [id, { host: HOSTS[id][0], name: HOSTS[id][1], area: areaOf(i) }]),
) as Record<FarId, FarSlot>;

/** Liegt das Feld in der Stelle weit weg? */
export const inFerne = (x: number, y: number): boolean =>
  x >= FERNE.x0 && x <= FERNE.x1 && y >= FERNE.y0 && y <= FERNE.y1;

/** Abstand eines Felds zur Stelle weit weg (der größere der beiden Achsenwerte; 0 darin) */
export function ferneGap(x: number, y: number): number {
  const dx = x < FERNE.x0 ? FERNE.x0 - x : x > FERNE.x1 ? x - FERNE.x1 : 0;
  const dy = y < FERNE.y0 ? FERNE.y0 - y : y > FERNE.y1 ? y - FERNE.y1 : 0;
  return Math.max(dx, dy);
}
