// Spielstufe einer Welt (#234 P2, entschieden am 23.12.2026: „alles wie empfohlen“) – reine Daten. Die Eltern stellen
// je Welt, also je Kind, eine Stufe ein, kein Geburtsdatum: große Felder „ab 3“, „ab 4“, „ab 5 (später)“ im Menü für
// Eltern. Hochstellen nur mit Sperre (3 s halten, rechnen, bestätigen; src/scripts/games/mitwachsen-stage-lock.ts),
// herunterstellen frei. Das Spiel stellt die Stufe nie selbst um. Unter der Stufe schläft die Tür eines Orts (kein Rot,
// kein Schloss); nach dem Hochstellen wacht sie erst über Schlaf auf (src/scripts/games/mitwachsen-stage-door.ts).
// Stufe 4 öffnet die Geheimorte (#255, entschieden am 24.12.2026: alle Stufe 4): zuerst die Pyramide von innen, danach
// Garten oben, Riff, Eisgrotte, Glutküche, Wolkenschloss, Biberbau und (seit #255 X7b) Lichternetz, jeder hinter seinem eigenen Schalter (aus). Seit
// #255 K1 stehen alle in der Liste des Menüs, mit „(noch im Bau)“, solange ihr Schalter aus ist; ein Ort braucht keinen
// Welt-Schalter mehr (Grotte und Eis haben keinen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Spielstufe (#234 P2)“ und „Baukasten für alle (#255 K1)“)

import type { GateId, RegionId } from './mitwachsen';
import type { InsideId, LiveId } from './mitwachsen-live';

/** Spielstufen, die es gibt (gespeichert je Welt als `age`); ältere Stände und Unbekanntes gelten als 3 */
export const AGES = [3, 4] as const;
export type Age = (typeof AGES)[number];

/** Ist `x` eine Spielstufe, die es gibt? */
export const isAge = (x: unknown): x is Age => (AGES as readonly unknown[]).includes(x);

/** Erlaubt die Stufe `age` einen Ort, der `need` braucht? */
export const stageAllows = (age: Age, need: Age): boolean => age >= need;

/** Ein Feld im Menü für Eltern: Stufe, Aufschrift, in einem Satz, was sie öffnet; `later`: gibt es noch nicht */
export type StageField = { age: number; label: string; opens: string; later?: true };

/** Die Felder im Menü, in dieser Reihe (große Felder statt eines Schiebers, den ein Kind verschiebt) */
export const STAGE_FIELDS: readonly StageField[] = [
  { age: 3, label: 'ab 3', opens: 'laufen, treffen, fahren' },
  { age: 4, label: 'ab 4', opens: 'Geheimorte' },
  { age: 5, label: 'ab 5', opens: 'später', later: true },
];

/**
 * Was eine Welt draußen vor der Tür eines Orts erst geschafft haben muss, bevor die Tür über Schlaf aufwachen kann
 * (#217 Aufgabe 11): Im Spielstand der Pakete liegt unter `packs[pack][key]` eine Liste, die jeden Eintrag aus `ids`
 * enthält (die Pyramide: die Nummern 0 … 5 der sechs Feuerschalen der Wüste, alle brennen, der Sturm ist fort). Nur
 * diese Einträge zählen, andere nicht: So sagt `placeReady` dasselbe wie die Regel der Welt. Neutral, ohne einen
 * bestimmten Ort: auch für den späteren Unterwasser-Teil der Wasserwelt (#235)
 */
export type StageReady = { pack: string; key: string; ids: readonly (number | string)[] };

/**
 * Ein Ort, der eine Stufe braucht: Innenraum `id` mit eigenem Schalter (`insideOn`) hinter dem Tor `gate` seiner Welt;
 * `world`: der Schalter dieser Welt (`liveOn`), ohne ihn ist die Welt immer da (Grotte und Eis, #255 K1); `ready`: was
 * draußen vorher geschafft sein muss (ohne: nichts); `full`: die Leiste dieser Gegend muss voll sein, von jeder ihrer
 * Arten wohnt ein Tier zu Hause (#255 X1e, der Garten oben: „Ist die Höhlen-Leiste voll und Jonas hat geschlafen“; #255
 * X3e die Eisgrotte: „Bedingung: Eis-Leiste voll, dann schlafen“; #255 X4e die Glutküche: „Ist die Lava-Leiste voll und
 * Jonas hat geschlafen“; #255 X5e das Wolkenschloss: „Wolken-Leiste voll“); `seen`: Jonas muss draußen schon einmal dort
 * gewesen sein, gezählt an einem dieser gefundenen Dinge (gespeicherte Sehenswürdigkeiten `found`; #255 X5e das
 * Wolkenschloss: „einmal auf der Sternwolke gewesen“, Glitzerbrunnen oder Sternenteich, die nur dort stehen);
 * `name` und `text` für die Liste im Menü, `wakes` der Satz beim Hochstellen, solange die Stufe nur diesen einen Ort öffnet
 */
export type StagePlace = {
  id: InsideId;
  minAge: Age;
  world?: LiveId;
  gate: GateId;
  ready?: StageReady;
  full?: RegionId;
  seen?: readonly string[];
  name: string;
  text: string;
  wakes: string;
};

/**
 * Orte je Stufe (Liste im Menü für Eltern), in der Reihe der Tür-Kette (#255: Pyramide, Garten oben, Riff, Eisgrotte,
 * Glutküche, Wolkenschloss, Biberbau, Lichternetz); im Bild des Kindes ist nichts davon als Stufe zu erkennen. Was draußen vor der Tür
 * eines Geheimorts geschafft sein muss (`ready`), bringt seine Lieferung mit (X1 bis X6); das Riff hat den Schalter
 * seiner Welt (`world: 'wasser'`, `WASSER_LIVE`) seit #235 W0 (Test „ohne `world` …“)
 */
export const STAGE_PLACES: readonly StagePlace[] = [
  {
    id: 'pyramide',
    minAge: 4,
    world: 'sand',
    gate: 'sand',
    // die Tür liegt erst frei, wenn alle sechs Feuerschalen brennen und der Sturm fort ist (#217 Aufgabe 11)
    ready: { pack: 'sand', key: 'fackeln', ids: [0, 1, 2, 3, 4, 5] },
    name: 'Die Pyramide von innen',
    text: 'Ihr Kind läuft selbst durch Gänge, trifft dösende Mumien und Skarabäen. Ein wenig gruselig, jederzeit „raus“.',
    wakes: 'Ab Stufe 4 kann Ihr Kind die Pyramide betreten. Die Tür wacht nach dem nächsten Schlafen auf.',
  },
  {
    id: 'garten',
    minAge: 4,
    gate: 'hoehle',
    // die Wurzeltreppe am Höhlenbett wacht erst, wenn die Höhlen-Leiste voll ist (#255 X1e, Hub-Seite „Hinein“)
    full: 'hoehle',
    name: 'Der Garten oben',
    text: 'Über der Grotte, wo die Sonne durch den Lichtschacht fällt: gießen und wachsen lassen. Die Tür wacht, wenn in der Grotte von jeder Art ein Tier zu Hause wohnt.',
    wakes:
      'Ab Stufe 4 kann Ihr Kind den Garten oben betreten. Die Tür wacht nach dem nächsten Schlafen auf, wenn in der Grotte von jeder Art ein Tier zu Hause wohnt.',
  },
  {
    id: 'riff',
    minAge: 4,
    world: 'wasser',
    gate: 'wasser',
    name: 'Das Riff',
    text: 'Unter dem See schwebt Ihr Kind mit einer Luftblase zwischen Korallen und staunt. Kein Bett unter Wasser.',
    wakes: 'Ab Stufe 4 kann Ihr Kind das Riff betreten. Der Tauchsteg wacht nach dem nächsten Schlafen auf.',
  },
  {
    id: 'eisgrotte',
    minAge: 4,
    gate: 'eis',
    // der Spalt im Eisfall wacht erst, wenn die Eis-Leiste voll ist (#255 X3e, Hub-Seite „Hinein“: „Bedingung: Eis-Leiste
    // voll, dann schlafen“)
    full: 'eis',
    name: 'Die Eisgrotte',
    text: 'Im Berg hinter dem Eisfall leuchten die Wände von selbst; Ihr Kind pustet Fenster frei. Der Spalt wacht, wenn im Eis von jeder Art ein Tier zu Hause wohnt.',
    wakes:
      'Ab Stufe 4 kann Ihr Kind die Eisgrotte betreten. Der Spalt wacht nach dem nächsten Schlafen auf, wenn im Eis von jeder Art ein Tier zu Hause wohnt.',
  },
  {
    id: 'glutkueche',
    minAge: 4,
    world: 'lava',
    gate: 'lava',
    // die Ofenklappe wacht erst, wenn die Lava-Leiste voll ist (#255 X4e, Hub-Seite „Hinein“: „Ist die Lava-Leiste voll
    // und Jonas hat geschlafen“)
    full: 'lava',
    name: 'Die Glutküche',
    text: 'Eine warme, helle Küche im Kochtopfberg: kochen und mischen, nichts ist heiß. Die Ofenklappe wacht, wenn in der Lava-Welt von jeder Art ein Tier zu Hause wohnt.',
    wakes:
      'Ab Stufe 4 kann Ihr Kind die Glutküche betreten. Die Ofenklappe wacht nach dem nächsten Schlafen auf, wenn in der Lava-Welt von jeder Art ein Tier zu Hause wohnt.',
  },
  {
    id: 'wolkenschloss',
    minAge: 4,
    world: 'wolken',
    gate: 'wolken',
    // das Aufzug-Wölkchen wacht erst, wenn die Wolken-Leiste voll ist und Jonas einmal auf der Sternwolke war (#255 X5e,
    // Hub-Seite „Hinein“: „Bedingung: Wolken-Leiste voll und einmal auf der Sternwolke gewesen“); dort stehen der
    // Glitzerbrunnen und der Sternenteich, sie zählen, sobald er einen gefunden hat (mitwachsen-spielorte.ts)
    full: 'wolken',
    seen: ['wolken:brunnen', 'wolken:teich'],
    name: 'Das Wolkenschloss',
    text: 'Hoch über den Wolken: springen und Glocken läuten, der hellste Ort im Spiel. Das Wölkchen wacht, wenn in der Wolkenwelt von jeder Art ein Tier zu Hause wohnt und Ihr Kind einmal auf der Sternwolke war.',
    wakes:
      'Ab Stufe 4 kann Ihr Kind das Wolkenschloss betreten. Das Wölkchen wacht nach dem nächsten Schlafen auf, wenn in der Wolkenwelt von jeder Art ein Tier zu Hause wohnt und Ihr Kind einmal auf der Sternwolke war.',
  },
  {
    id: 'biberbau',
    minAge: 4,
    world: 'wald',
    gate: 'wald',
    // der runde Eingang an der Biberburg wacht erst, wenn draußen der Damm zu ist (#255 X6e, Hub-Seite „Draußen“: „Ist der
    // Damm zu und Jonas hat geschlafen, ist am Morgen der Eingang der Burg wach“): alle vier Lücken in `packs.wald.damm`
    ready: { pack: 'wald', key: 'damm', ids: [0, 1, 2, 3] },
    name: 'Der Biberbau',
    text: 'Das Zuhause der Biberfamilie im Wald, warm und dämmrig: tragen und stopfen. Der Eingang wacht, wenn Ihr Kind draußen am Biberteich den Damm mit Stöcken geschlossen hat.',
    wakes:
      'Ab Stufe 4 kann Ihr Kind den Biberbau betreten. Der Eingang an der Biberburg wacht nach dem nächsten Schlafen auf, wenn der Damm am Biberteich zu ist.',
  },
  {
    // das Lichternetz (#255 X7b), der Geheimort des Pilzwalds und der achte und letzte Ort der Kette (Hub-Seite „Pilzwelt
    // öffnen“, Frage 15); seit dem Feinschliff (#255 X7e) entschieden: keine Bedingung draußen, die Hub-Seite nennt keine
    // („wacht die Hutklappe sowieso erst, wenn die Pilzwelt offen ist und Jonas den vorigen Ort einmal betreten hat“)
    id: 'lichternetz',
    minAge: 4,
    world: 'pilze',
    gate: 'pilze',
    name: 'Das Lichternetz',
    text: 'Unter dem Pilzwald folgt Ihr Kind einem kleinen Licht durch Gänge voller feiner Fäden und weckt das Netz, durch das sich die Pilze Gute Nacht sagen. Dämmrig, nie dunkel.',
    wakes: 'Ab Stufe 4 kann Ihr Kind das Lichternetz betreten. Die Hutklappe wacht nach dem nächsten Schlafen auf.',
  },
];

/** Die Orte, die genau die Stufe `age` öffnet */
export const placesOf = (age: Age): StagePlace[] => STAGE_PLACES.filter((p) => p.minAge === age);

/**
 * Der Satz beim Hochstellen auf `age` (Schritt 3 der Sperre): öffnet die Stufe einen Ort, sein eigener (`wakes`); öffnet
 * sie mehrere, einer für alle (#255 K1: die Geheimorte, die Pyramide zuerst). Ohne Ort leer
 */
export function wakesOf(age: Age): string {
  const places = placesOf(age);
  if (places.length < 2) return places[0]?.wakes ?? '';
  return `Ab Stufe ${age} kann Ihr Kind die Geheimorte betreten, zuerst die Pyramide. Die Tür wacht nach dem nächsten Schlafen auf.`;
}
