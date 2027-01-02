// Freigabe der späten Welten: je Welt ein Schalter und der Blick hinein des Entwickler-Schalters. Die Wolkenwelt (Plan
// docs/games/wolkenwelt.md, Lieferungen 1 bis 4): `WOLKEN_LIVE`, seit Lieferung 4 („Freischaltung“, 28.11.2026) an; er
// bleibt, bis eine spätere Aufräumarbeit ihn entfernt (wie `BAHN_LIVE` mit acf81f0). Die Lava-Welt (Plan
// docs/games/lavawelt.md, Tracking #96): `LAVA_LIVE`, seit Aufgabe 12 („Freischalten“, 04.12.2026) an; er bleibt wie
// `WOLKEN_LIVE`, bis eine spätere Aufräumarbeit ihn entfernt. Die Wald-Welt „Der Baumwald“ (Plan docs/games/waldwelt.md,
// Tracking #147): `WALD_LIVE`, seit Aufgabe 12 („Freischalten“, 12.12.2026) an; er bleibt wie die anderen, bis eine
// spätere Aufräumarbeit ihn entfernt. Die Wüstenwelt „Sandwelt“ (Plan docs/games/wuestenwelt.md, Tracking #217):
// `SAND_LIVE`, seit Aufgabe 14 („Messung und Freischalten“, 25.12.2026) an; er bleibt wie die anderen. Die Wasserwelt
// (Plan docs/games/wasserwelt.md, Tracking #235): `WASSER_LIVE`, seit W12 („Messen und Schalter an“, 28.12.2026) an; er
// bleibt wie die anderen. Der Pilzwald (Plan docs/games/pilzwelt.md, Tracking #298): `PILZ_LIVE`, seit PZ15
// („Messen und Schalter an“, 31.12.2026) an; er bleibt wie die anderen. In einer Welt ohne Platz für ihn bleibt das Pilztor zu
// (`shutLive`). Die Pyramide von innen (#234): `PYRAMIDE_LIVE`, seit
// P11 („Freischalten“, 26.12.2026) an, ein Innenraum, keine Welt (`INSIDE_IDS`, nicht in `LIVE_IDS`). Die Geheimorte (#255, K1): je Ort ein eigener
// Schalter (`GARTEN_LIVE` bis `LICHTERNETZ_LIVE`), alle aus, bis der Vater entscheidet; die Wegweiser zu ihnen (#255 K3)
// hinter `WEGWEISER_LIVE`, aus. Seit #327 (Entscheidung des Vaters vom 28.12.2026: „Ich würde gerne alle Tore sehen. Die
// sollten für jeden von Anfang an sichtbar sein. Aber die sind halt noch verschlossen. Also mit Feld davor und die
// Kamera schwenkt entsprechend um.“) gilt die Regel „mit allen Schaltern aus ändert sich an Jonas' Welt nichts“ für die
// Türen nicht mehr: `TUEREN_LIVE` (an) stellt jede gebaute Tür eines Geheimorts in ihre Welt, auch wenn der Schalter des
// Orts aus ist, verschlossen und mit dem Vorfeld davor (mitwachsen-vorfeld.ts); das Innere, sein Paket, der Platz weit
// weg, Andenken und Geheimweg bleiben hinter dem Schalter des Orts. Eigene Datei ohne
// Importe, weil die Daten der Gegenden (mitwachsen.ts, `roomOf`) und die Regeln der Pakete sie brauchen. Muster des
// früheren `BAHN_LIVE` (entfernt mit acf81f0).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Freigabe; Abschnitte „Die Lava-Welt“, „Die
// Wald-Welt“, „Die Wüstenwelt“, „Die Wasserwelt“ und „Der Pilzwald“)

/** Die Welten hinter einem Schalter, in der Reihe, in der sie aufgehen */
export const LIVE_IDS = ['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
export type LiveId = (typeof LIVE_IDS)[number];

/**
 * Freigabe der Wolkenwelt, seit Lieferung 4 an: Ihre Gegend hat ihren Platz (`roomOf` in mitwachsen.ts), Glitzi öffnet
 * das Wolkentor, ihr Paket kommt, sobald ihr Tor eine Rolle spielt. Aus (bis Lieferung 3) hatte ihre Gegend keinen
 * Platz, hinter dem Wolkentor stand nichts, und nur der Entwickler-Schalter (`?entwickler=wolken`) zeigte sie
 */
export const WOLKEN_LIVE: boolean = true;
/**
 * Freigabe der Lava-Welt, seit Aufgabe 12 (#96) an: Ihre Gegend hat ihren Platz (`roomOf` in mitwachsen.ts), Pünktchen
 * öffnet das Lavator nach der Wolkenwelt, ihr Paket kommt, sobald Pünktchen kommen kann oder ihr Tor eine Rolle spielt.
 * Aus (bis Aufgabe 11) hatte ihre Gegend keinen Platz, das Lavator ging nie auf, und nur der Entwickler-Schalter
 * (`?entwickler=lava`) zeigte sie (Abdruck-Test `mitwachsen-lava-live.test.ts`, seitdem mit neuem Abdruck)
 */
export const LAVA_LIVE: boolean = true;
/**
 * Freigabe der Wald-Welt „Der Baumwald“, seit Aufgabe 12 (#147) an: Ihre Gegend hat ihren Platz (`roomOf`), der alte
 * Specht klopft das Tor im Spechtbaum nach der Lava-Welt auf, ihr Paket kommt, sobald der Specht kommen kann
 * (`waldWanted`) oder ihr Tor eine Rolle spielt. Aus (bis Aufgabe 11) hatte ihre Gegend keinen Platz, das Tor ging nie
 * auf, und nur der Entwickler-Schalter (`?entwickler=wald`) zeigte sie (Abdruck-Test `mitwachsen-wald-live.test.ts`,
 * seitdem mit neuem Abdruck)
 */
export const WALD_LIVE: boolean = true;
/**
 * Freigabe der Wüstenwelt „Sandwelt“ (#217), seit Aufgabe 14 („Messung und Freischalten“, 25.12.2026) an: Ihre Gegend
 * hat ihren Platz (`roomOf`), die Erdmännchen öffnen das Sandtor nach der Wald-Welt, ihr Paket kommt, sobald sie kommen
 * können (`sandWanted`) oder ihr Tor eine Rolle spielt. Aus (bis Aufgabe 13) hatte ihre Gegend keinen Platz, das
 * Sandtor ging nie auf, und nur der Entwickler-Schalter (`?entwickler=sand`) zeigte sie (Abdruck-Test
 * `mitwachsen-sand-live.test.ts`, seitdem mit neuem Abdruck)
 */
export const SAND_LIVE: boolean = true;
/**
 * Freigabe der Wasserwelt (#235), seit W12 („Messen und Schalter an“, 28.12.2026, Entscheidung des Vaters vom
 * 27.12.2026) an: Ihre Gegend hat ihren Platz (`roomOf`), die Otter öffnen das Muscheltor nach der Wüste, ihr Paket
 * kommt, sobald sie kommen können (`wasserWanted`) oder ihr Tor eine Rolle spielt. Aus (bis W11) hatte ihre Gegend keinen
 * Platz, das Muscheltor ging nie auf, und nur der Entwickler-Schalter (`?entwickler=wasser`) zeigte sie (Abdruck-Test
 * `mitwachsen-wasser-live.test.ts`, seitdem mit neuem Abdruck)
 */
export const WASSER_LIVE: boolean = true;
/**
 * Freigabe des Pilzwalds (#298, die achte und letzte Welt), seit PZ15 an („Messen und Schalter an“, live seit 31.12.2026,
 * Wort des Vaters vom 29.12.2026: „bau die pilzwelt bitte fertig. wenn diese fertig ist, dann öffnen“): Der Pilzwald
 * findet seinen Platz hinter dem Pilztor, Schnirkel kommt nach der Wasserwelt über Schlaf ans Bett (Abdruck-Test
 * `mitwachsen-pilz-live.test.ts`). Aus (oder zurückgehalten, `withoutLive`) hat seine Gegend keinen Platz (`roomOf`),
 * das Pilztor geht nie auf; ebenso in den Welten ohne Platz für ihn (`shutLive`, 4 von 900 Seeds)
 */
export const PILZ_LIVE: boolean = true;
const LIVE: Readonly<Record<LiveId, boolean>> = {
  wolken: WOLKEN_LIVE,
  lava: LAVA_LIVE,
  wald: WALD_LIVE,
  sand: SAND_LIVE,
  wasser: WASSER_LIVE,
  pilze: PILZ_LIVE,
};
const tried = new Set<LiveId>(); // Blick hinein: diese Welten nur für diese Seite an (Entwickler-Schalter)
const held = new Set<LiveId>(); // nur Tests: diese Welten zum Vergleich aus, auch wenn freigeschaltet (`withoutLive`)
let shut: readonly LiveId[] = []; // Welten ohne Platz in der Welt, die zuletzt gebaut oder geöffnet wurde (`shutLive`)

/**
 * Ist die Welt `id` an? Freigeschaltet (`WOLKEN_LIVE`, `LAVA_LIVE`, `WALD_LIVE`, `SAND_LIVE`, `WASSER_LIVE`, `PILZ_LIVE`) oder im Blick hinein (`tryLive`, nur der
 * Entwickler-Schalter `?entwickler=<welt>`, nichts wird gespeichert); nie, während ein Test sie zurückhält (`withoutLive`),
 * und nie in einer Welt, in der sie keinen Platz findet (`shutLive`)
 */
export const liveOn = (id: LiveId): boolean => !held.has(id) && !shut.includes(id) && (LIVE[id] || tried.has(id));
/** Welt `id` für diese Seite an- oder ausschalten (Entwickler-Schalter, Tests); nur im Arbeitsspeicher */
export const tryLive = (id: LiveId, on = true) => void (on ? tried.add(id) : tried.delete(id));
/**
 * Nur Tests: `run` so ausführen, als wäre die Welt `id` nicht freigeschaltet (Vergleich der Welt des Kindes mit und ohne
 * sie, z. B. mitwachsen-wald-lage.test.ts); danach gilt wieder, was vorher galt, auch wenn `run` wirft. Nötig, seit die
 * Wald-Welt an ist (#147 Aufgabe 12): `tryLive(id, false)` nimmt nur den Blick hinein zurück
 */
export function withoutLive<T>(id: LiveId, run: () => T): T {
  held.add(id);
  try {
    return run();
  } finally {
    held.delete(id);
  }
}

/**
 * Welten, die in der Welt, die gerade gebaut oder geöffnet wird, keinen Platz finden (#298 PZ15, Möglichkeit 1 aus PZ1:
 * der Pilzwald in 4 von 900 Seeds, `Region.staysShut`): Für sie gilt der Schalter dort als aus. Ihr Tor geht nie auf,
 * ihr Bote kommt nie, ihr Paket wird nie geholt, und die Welt ist Feld für Feld die ohne sie; so bleibt jede frühere
 * Welt, wie das Kind sie kennt. Gesetzt vor dem Bau jeder Welt und beim Öffnen einer Welt im Spiel (`settleLive` in
 * mitwachsen-world.ts); nur im Arbeitsspeicher, gespeichert wird nichts
 */
export const shutLive = (ids: readonly LiveId[]) => void (shut = ids);
/** Nur für `shutIn` (mitwachsen-world.ts): `run` so ausführen, als fände jede Welt Platz; danach gilt wieder das Alte */
export function withoutShut<T>(run: () => T): T {
  const was = shut;
  shut = [];
  try {
    return run();
  } finally {
    shut = was;
  }
}

/** Ist die Wolkenwelt an? (`liveOn('wolken')`) */
export const wolkenOn = (): boolean => liveOn('wolken');
/** Wolkenwelt für diese Seite an- oder ausschalten (`tryLive('wolken', on)`) */
export const tryWolken = (on = true) => tryLive('wolken', on);

/**
 * Innenräume hinter einer Tür einer Welt (#234 „Pyramide innen“): je Innenraum ein eigener Schalter. Seit #255 K1 dazu
 * die Geheimorte an der Stelle weit weg, in der Reihe der Tür-Kette (wie `GEHEIMORT_IDS` in mitwachsen-geheimorte.ts,
 * ein Test hält beide gleich; ohne Import wie oben)
 */
export const INSIDE_IDS = [
  'pyramide',
  'garten',
  'riff',
  'eisgrotte',
  'glutkueche',
  'wolkenschloss',
  'biberbau',
  'lichternetz',
] as const;
export type InsideId = (typeof INSIDE_IDS)[number];
/**
 * Freigabe der Pyramide von innen (#234), seit P11 („Freischalten“, 26.12.2026, Entscheidung des Vaters) an. Dazu braucht
 * es die Spielstufe 4 der Welt (src/data/games/mitwachsen-stage.ts, die Eltern stellen sie von Hand) und die Wüste selbst
 * (`SAND_LIVE`): Mit Stufe 3 schläft die Tür immer, und das Paket der Pyramide wird nie geholt (`insideWanted` in
 * mitwachsen-pack.ts), die Welt des Kindes bleibt Feld für Feld, wie sie ist (Abdruck-Test
 * `mitwachsen-pyramide-live.test.ts`). Aus (bis P11) schlief die Tür immer, auch mit Stufe 4
 */
export const PYRAMIDE_LIVE: boolean = true;
/**
 * Freigabe der Geheimorte (#255, je Ort eine Lieferung X1 bis X7), alle aus, bis der Vater entscheidet: Aus baut die Welt
 * den Ort nicht (`buildWithin` in mitwachsen-ferne.ts), seine Tür schläft immer, und an der Welt des Kindes ändert sich
 * kein Feld. Im Menü für Eltern steht der Ort bis dahin mit „(noch im Bau)“
 */
export const GARTEN_LIVE: boolean = false;
/**
 * Freigabe des Riffs (#255 X2, nach der Wasserwelt #235), aus. Seine Tür, der Tauchsteg am Südufer der Bucht vor dem
 * Pfahlhaus, steht seit X2b wie jede Tür von Anfang an verschlossen in der Wasserwelt (`tuerShown`); das Innere, sein
 * Paket und der Platz weit weg nur mit diesem Schalter
 */
export const RIFF_LIVE: boolean = false;
/** Freigabe der Eisgrotte (#255 X3), aus */
export const EISGROTTE_LIVE: boolean = false;
/** Freigabe der Glutküche (#255 X4), aus */
export const GLUTKUECHE_LIVE: boolean = false;
/** Freigabe des Wolkenschlosses (#255 X5), aus */
export const WOLKENSCHLOSS_LIVE: boolean = false;
/** Freigabe des Biberbaus (#255 X6), aus */
export const BIBERBAU_LIVE: boolean = false;
/**
 * Freigabe des Lichternetzes (#255 X7, der Geheimort des Pilzwalds), aus. Seine Tür, die Hutklappe am Fuß des
 * Weltenpilzes, steht seit X7b wie jede Tür von Anfang an verschlossen in ihrer Welt (`tuerShown`, Regel des Vaters vom
 * 31.12.2026: „alle Geheimorte sollen von außen sichtbar sein, noch nicht betretbar, aber sichtbar“); das Innere, sein
 * Paket und der Platz weit weg nur mit diesem Schalter
 */
export const LICHTERNETZ_LIVE: boolean = false;
const INSIDE: Readonly<Record<InsideId, boolean>> = {
  pyramide: PYRAMIDE_LIVE,
  garten: GARTEN_LIVE,
  riff: RIFF_LIVE,
  eisgrotte: EISGROTTE_LIVE,
  glutkueche: GLUTKUECHE_LIVE,
  wolkenschloss: WOLKENSCHLOSS_LIVE,
  biberbau: BIBERBAU_LIVE,
  lichternetz: LICHTERNETZ_LIVE,
};
const triedInside = new Set<InsideId>(); // Blick hinein und Tests: Innenraum für diese Seite an
const heldInside = new Set<InsideId>(); // nur Tests: Innenraum zum Vergleich aus, auch wenn freigeschaltet (`withoutInside`)
/**
 * Ist der Innenraum `id` freigeschaltet (`PYRAMIDE_LIVE`, `GARTEN_LIVE` …; im Blick hinein und in Tests auch
 * `tryInside`)? Nie, während ein Test ihn zurückhält (`withoutInside`)
 */
export const insideOn = (id: InsideId): boolean => !heldInside.has(id) && (INSIDE[id] || triedInside.has(id));
/**
 * Innenraum `id` an- oder ausschalten, nur im Arbeitsspeicher: Tests und der Entwickler-Schalter
 * `?entwickler=sand&innen=1` (`insidesIn` in mitwachsen-dev.ts, #234 P3b); gespeichert wird nichts
 */
export const tryInside = (id: InsideId, on = true) => void (on ? triedInside.add(id) : triedInside.delete(id));
/**
 * Nur Tests: `run` so ausführen, als wäre der Innenraum `id` nicht freigeschaltet (wie `withoutLive`; nötig, seit die
 * Pyramide an ist, #234 P11): Die Prüfungen „Schalter aus“ bleiben so für jeden Ort gültig. Danach gilt wieder, was
 * vorher galt, auch wenn `run` wirft
 */
export function withoutInside<T>(id: InsideId, run: () => T): T {
  heldInside.add(id);
  try {
    return run();
  } finally {
    heldInside.delete(id);
  }
}

/**
 * Freigabe der Wegweiser zu den Geheimorten (#255 K3), aus, bis der Vater entscheidet: Aus steht auf der Lichtung kein
 * Wegweiser und drinnen am Geheimweg keiner, die Welt des Kindes bleibt Feld für Feld, wie sie ist. An steht er nur,
 * wenn mindestens ein Ort freigeschaltet ist (`signpostOn` in mitwachsen-wegweiser.ts), mit einem Schild je Ort
 */
export const WEGWEISER_LIVE: boolean = false;
let triedWegweiser = false; // Blick hinein und Tests: Wegweiser für diese Seite an
/** Sind die Wegweiser an (`WEGWEISER_LIVE`; im Blick hinein und in Tests auch `tryWegweiser`)? */
export const wegweiserOn = (): boolean => WEGWEISER_LIVE || triedWegweiser;
/** Wegweiser an- oder ausschalten, nur im Arbeitsspeicher: Tests und der Entwickler-Schalter `&wegweiser=1` */
export const tryWegweiser = (on = true) => void (triedWegweiser = on);

/**
 * Türen der Geheimorte von Anfang an sichtbar (#327, Entscheidung des Vaters vom 28.12.2026), an: Jede Welt legt die Tür
 * zu ihrem Geheimort (`Kessel.doors`), auch wenn der Schalter des Orts aus ist; sie bleibt dann verschlossen (schläft,
 * `doorAwake`), davor liegt das Vorfeld, und auf ihm dreht die Kamera zur Tür (mitwachsen-vorfeld.ts). Das Innere, sein
 * Paket, der Platz weit weg, Andenken und Geheimweg bleiben hinter dem Schalter des Orts (`insideOn`). Aus (bis #327)
 * stand eine Tür nur mit dem Schalter ihres Orts (Abdruck-Tests: mit `withoutTueren` dieselben Abdrücke wie vorher)
 */
export const TUEREN_LIVE: boolean = true;
let heldTueren = false; // nur Tests: Türen wie vor #327 nur mit dem Schalter ihres Orts (`withoutTueren`)
/** Steht die Tür des Orts `id` in ihrer Welt? Seit #327 immer (`TUEREN_LIVE`), sonst nur mit seinem Schalter */
export const tuerShown = (id: InsideId): boolean => (TUEREN_LIVE && !heldTueren) || insideOn(id);
/**
 * Nur Tests: `run` so ausführen, als stünden die Türen wie vor #327 nur mit dem Schalter ihres Orts (Vergleich der Welt
 * des Kindes mit und ohne die verschlossenen Türen); danach gilt wieder, was vorher galt, auch wenn `run` wirft
 */
export function withoutTueren<T>(run: () => T): T {
  const was = heldTueren;
  heldTueren = true;
  try {
    return run();
  } finally {
    heldTueren = was;
  }
}
