// Tiere von Mitwachsen als Bauplan: Ton, Gangart und Modell einer Art. Die Arten selbst stehen in mitwachsen.ts
// (Lichtung), mitwachsen-eis.ts (Eis-Welt), mitwachsen-hoehle.ts (Höhlenwelt), mitwachsen-wolken.ts, mitwachsen-lava.ts,
// mitwachsen-wald.ts und mitwachsen-sand.ts; hier nur ihre Form, damit alle sie ohne Kreis nutzen.
// Konzept: docs/games/mitwachsen.md · Spec: docs/specs/mitwachsen.md

import type { Part } from '../../lib/games/front';

/** Ton eines Tiers: Folge von Tönen (Hz) mit Wellenform; alle aus der Pentatonik C–D–E–G–A, klingen also zusammen */
export type Tone = {
  notes: readonly number[];
  wave: OscillatorType;
  len: number;
  gap: number;
  slide?: number;
  gain?: number;
};

/** Gangart beim Gleiten (nur Zierde, nicht bei reduzierter Bewegung); ohne Angabe ein kleiner Hüpfer je Schritt */
export type Gait = 'watscheln' | 'robben' | 'huepfen' | 'huschen' | 'flattern';

/**
 * Kleiner Trick beim ersten Treffen (Lava-Welt, Entwurf Teil C, seit #137 Aufgabe 5 mit den Feuerwesen; Haltung je Zeit:
 * `greetPose` in mitwachsen-greet.ts): Flügel (der Phönix breitet die Flügel aus und hebt kurz ab), strecken (der
 * Feuersalamander wacht auf und streckt sich), auflodern (das Flämmchen duckt sich, springt hoch und wird kurz groß wie
 * ein Lagerfeuer, das lacht), schweben (die Glutqualle zieht den Schirm zusammen und steigt ein Stück), aufrollen (die
 * Glutraupe als glühender Ring rollt sich auf und streckt sich), hinsetzen (der Glutdino setzt sich auf den Po). Seit
 * #147 Aufgabe 4 die Tricks der Wald-Welt (Entwurf Abschnitt A, „Tut beim Treffen“): hochspringen (das Rehkitz hüpft
 * mit allen vier Beinen hoch und duckt sich danach ins Farn), klopfen (der Specht klopft einmal), wühlen (der Frischling
 * wühlt sich aus dem Laub), klatschen (der Biber klatscht einmal mit dem Schwanz), zeigen (der Eichelhäher hüpft und
 * zeigt sein blaues Flügelfeld), blinzeln (das Waldkauz-Küken öffnet langsam die Augen), waschen (der Waschbär wäscht
 * sich die Pfoten), kugeln (der Zapfling kugelt sich ein, rollt ein Stück und steht wieder auf). Seit #217 Aufgabe 4
 * die Tricks der Wüste (Entwurf Teil C, Spalte „Treffen“): trinken (das Kamel senkt den Kopf zum Trinken, hebt ihn und
 * klimpert mit den Wimpern), lauschen (der Fennek dreht die Ohren zum Kind und hopst ihm zweimal nach), hopsen (die
 * Springmaus macht drei Hopser zum Mitzählen), plustern (der Strauß plustert sich auf und tippelt einmal im Kreis),
 * tränken (das Sandflughuhn tunkt die Brust zweimal ein und schüttelt sich), verneigen (der Oryx senkt grüßend den
 * Kopf), sonnen (der Klippschliefer legt sich bäuchlings flach, blinzelt und rollt sich zur Seite), wiegen (das
 * Chamäleon wiegt sich langsam vor und zurück wie ein Blatt im Wind). Seit #235 W5 die Tricks der Wasserwelt (Konzept
 * „Tiere: 8 Arten zu je 4“, Spalte „Macht“): Bein wechseln (der Reiher steht auf einem Bein und wechselt langsam das
 * Bein), Tasche (der Pelikan öffnet den Schnabel wie eine Tasche), seitwärts (die Krabbe läuft seitwärts und winkt mit
 * einer Schere), Arm drehen (der Seestern dreht langsam einen Arm), blubbern (das Zwergflusspferd bläst Blasen durch die
 * Nase), Schleife (die Möwe fliegt eine kurze Schleife); die Schwimmer (Seekuh, Delfin) zeichnet ihr Paket. Seit #298
 * PZ6 die Tricks des Pilzwalds (Konzept „Tiere: 8 Arten zu je 4“, Spalte „Begrüßung“): Fühler (die Kristallschnecke
 * zieht die Fühler ein und streckt sie wieder aus), schnuppern (die Spitzmaus schnuppert in die Luft), brummen (der
 * Marienkäfer hebt die Flügeldecken und brummt kurz), Kopf schief (das Rotkehlchen legt den Kopf schief), Backen (die
 * Kröte bläst die Backen auf), Geweih (der Hirschkäfer hebt das Geweih wie zum Winken), Hut (das Hütchen verbeugt sich,
 * der Hut wippt), pusten (der Pustling pustet ein Wölkchen und kichert)
 */
export type Greet =
  | 'wings'
  | 'stretch'
  | 'blaze'
  | 'drift'
  | 'unroll'
  | 'sit'
  | 'leap'
  | 'knock'
  | 'root'
  | 'slap'
  | 'flash'
  | 'blink'
  | 'wash'
  | 'roll'
  | 'drink'
  | 'perk'
  | 'hops'
  | 'fluff'
  | 'soak'
  | 'bow'
  | 'bask'
  | 'sway'
  | 'stilt'
  | 'pouch'
  | 'sidle'
  | 'twirl'
  | 'bubble'
  | 'loop'
  | 'feel'
  | 'sniff'
  | 'buzz'
  | 'tilt'
  | 'cheeks'
  | 'antlers'
  | 'doff'
  | 'pust';

/** Eine Art: Name, Größe, Modell aus Quadern (`front.ts`), Ton und Gangart */
export type SpeciesOf<Id extends string> = {
  id: Id;
  name: string;
  scale: number;
  parts: readonly Part[];
  tone: Tone;
  gait?: Gait;
  /**
   * Ruhehaltung an einem Sitzplatz (`Cell.perch`): in der Grotte hängt die Fledermaus kopfüber unter dem Kristallbogen,
   * bis #137 Aufgabe 5 saßen so auch Tiere der Lava-Welt im warmen Becken (Sitzplatz auf Höhe 0 oder darunter). Steht ein frei umherlaufendes Tier dieser Art dort, bleibt es, bis man es findet, und zeigt dieses Modell
   * (die Fledermaus hängt von z = 0 nach unten, die Ansicht hängt es an die Höhe des Sitzplatzes; wer badet, sitzt ohne
   * Beine auf ihr; seit #147 Aufgabe 4 schauen die jungen Spechte so aus ihren Löchern im Riesenbaum, Blickrichtung
   * `Cell.perchDir`). Schon die Angabe macht die Art zum Sitzer; das Modell bringt das Welt-Paket mit (`addModels`), bis
   * dahin ist es leer
   */
  roost?: readonly Part[];
  /**
   * Modell ohne den, der auf ihr sitzt (Tok ohne den Maulwurf auf dem Helm, nachdem der eingezogen ist): Ein Tier mit
   * `solo` zeigt es; das Modell bringt das Welt-Paket mit (`WorldPack.solos`)
   */
  solo?: readonly Part[];
  /**
   * Grundform ohne die Feinteile (Schnurrhaare, Nasenlöcher, Krallen …, `fineSpecies` in mitwachsen-fine.ts): Aus ihr
   * rastert „Noch nicht“ den Umriss (`silhouette`), damit Feinteile ihn nicht verdicken oder ein Auge verdecken
   */
  outline?: readonly Part[];
  /** Trick beim ersten Treffen (ohne: nur der Hüpfer beim Singen, wie bisher) */
  greet?: Greet;
  /**
   * Eingerollt im Schlaf (Lava-Welt: zur guten Nacht auf dem warmen Stein): Schläft die Figur in der Gegend, in der das
   * Tier ist, und folgt es ihr nicht, zeigen die Ansichten dieses Modell (`curledOf` in mitwachsen-roost.ts); das Modell
   * bringt das Welt-Paket mit (`WorldPack.curls`)
   */
  curled?: readonly Part[];
  /**
   * Legt sich am Abend hin (Wald-Welt: das Rehkitz legt sich ins Farn, #147 Aufgabe 8): Ab dem goldenen Abend zeigen die
   * Ansichten es mit `curled`, solange es der Figur nicht folgt (`curledOf`); ohne `curled` wie immer
   */
  lies?: true;
  /**
   * Farbtöne nacheinander (Wüste: das Chamäleon wechselt langsam die Farbe, #217 Aufgabe 4): Die Ansichten zeigen das
   * Tier reihum in diesen Modellen, ein Schritt alle paar Sekunden, je Tier versetzt (`tintOf` in mitwachsen-roost.ts);
   * ohne Angabe immer `parts`. Das Modell bringt das Welt-Paket mit (`WorldPack.tints`)
   */
  tints?: readonly (readonly Part[])[];
  /**
   * Bilder des Flügelschlags im Flug, nacheinander (Glitzi, #234 P10): Drinnen fliegt der Begleiter mit ihnen vor der
   * Figur her (mitwachsen-inside-begleiter.ts). Das Welt-Paket bringt sie mit (`WorldPack.flaps`); ohne: `solo` still
   */
  flaps?: readonly (readonly Part[])[];
};
