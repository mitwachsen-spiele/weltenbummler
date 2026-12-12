// Tiere von Mitwachsen als Bauplan: Ton, Gangart und Modell einer Art. Die Arten selbst stehen in mitwachsen.ts
// (Lichtung), mitwachsen-eis.ts (Eis-Welt), mitwachsen-hoehle.ts (Höhlenwelt), mitwachsen-wolken.ts, mitwachsen-lava.ts
// und mitwachsen-wald.ts; hier nur ihre Form, damit alle sie ohne Kreis nutzen.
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
 * sich die Pfoten), kugeln (der Zapfling kugelt sich ein, rollt ein Stück und steht wieder auf)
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
  | 'roll';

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
};
