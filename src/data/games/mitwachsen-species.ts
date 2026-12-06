// Tiere von Mitwachsen als Bauplan: Ton, Gangart und Modell einer Art. Die Arten selbst stehen in mitwachsen.ts
// (Lichtung), mitwachsen-eis.ts (Eis-Welt) und mitwachsen-hoehle.ts (Höhlenwelt); hier nur ihre Form, damit alle sie
// ohne Kreis nutzen.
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
 * Kleiner Trick beim ersten Treffen (Lava-Welt, Entwurf Teil C, seit #125 Aufgabe 5 mit den Lava-Wesen; Haltung je Zeit:
 * `greetPose` in mitwachsen-greet.ts): schütteln (Wasserschwein steigt aus dem warmen Becken), aufrollen (Gürteltier als
 * Steinkugel), leuchten (Haus der Glutschnecke), klatschen (Badeäffchen), plopp (der Glutklecks duckt sich und hüpft
 * hoch, als käme er aus der Glutpfütze), schweben (das Dampfpuffchen steigt wie aus dem Dampfloch und sinkt sanft),
 * Flügel (der Bernsteinkäfer klappt die Flügel auf und hebt kurz ab), plustern (das Bimsschäfchen hüpft zweimal und
 * plustert die Wolle)
 */
export type Greet = 'shake' | 'unroll' | 'glow' | 'clap' | 'plopp' | 'drift' | 'wings' | 'fluff';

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
   * in der Lava-Welt sitzen Wasserschwein und Badeäffchen im warmen Becken (#125 Aufgabe 5, Sitzplatz auf Höhe 0 oder
   * darunter). Steht ein frei umherlaufendes Tier dieser Art dort, bleibt es, bis man es findet, und zeigt dieses Modell
   * (die Fledermaus hängt von z = 0 nach unten, die Ansicht hängt es an die Höhe des Sitzplatzes; wer badet, sitzt ohne
   * Beine auf ihr). Schon die Angabe macht die Art zum Sitzer; das Modell bringt das Welt-Paket mit (`addModels`), bis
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
   * Eins der Tiere trägt etwas (das zweite Wasserschwein eine Orange auf dem Kopf): Modell des Tiers mit der Nummer `n`
   * (Kennung `<gegend>:<art>:<n>`); das Modell bringt das Welt-Paket mit (`WorldPack.dressed`). `roost`: dasselbe Tier
   * in der Ruhehaltung (das Wasserschwein badet mit der Orange auf dem Kopf, #125 Aufgabe 5)
   */
  dressed?: { n: number; parts: readonly Part[]; roost?: readonly Part[] };
  /**
   * Eingerollt im Schlaf (Lava-Welt: zur guten Nacht auf dem warmen Stein): Schläft die Figur in der Gegend, in der das
   * Tier ist, und folgt es ihr nicht, zeigen die Ansichten dieses Modell (`curledOf` in mitwachsen-roost.ts); das Modell
   * bringt das Welt-Paket mit (`WorldPack.curls`)
   */
  curled?: readonly Part[];
};

/** Modell eines Tiers, das etwas trägt (`Species.dressed`), sonst undefined */
export const dressedOf = (id: string, sp: Pick<SpeciesOf<string>, 'dressed'>): readonly Part[] | undefined =>
  sp.dressed && id.endsWith(`:${sp.dressed.n}`) ? sp.dressed.parts : undefined;

/**
 * Modell in der Ruhehaltung (`Species.roost`): für das Tier, das etwas trägt, seine eigene (`dressed.roost`), damit
 * man es schon im Becken erkennt; sonst das der Art
 */
export const roostOf = (id: string, sp: Pick<SpeciesOf<string>, 'dressed' | 'roost'>): readonly Part[] | undefined =>
  (sp.dressed && id.endsWith(`:${sp.dressed.n}`) && sp.dressed.roost) || sp.roost;
