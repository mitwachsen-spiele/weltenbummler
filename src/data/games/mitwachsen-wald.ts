// Die acht Tierarten der Wald-Welt „Der Baumwald“, was der Kern über sie wissen muss (Plan docs/games/waldwelt.md,
// Aufgabe 4 „Alle acht Tierarten“, #147; Entwurf Abschnitt A): Name, Ton, Gangart und Trick beim ersten Treffen, ohne
// Modell. Rehkitz, Specht (vier junge Spechte), Frischling, Biber, Eichelhäher, Waldkauz-Küken, Waschbär und Zapfling
// (ein Wesen aus dem Stoff der Welt). Ihre Modelle, Wohnorte und Lieblingsorte bringt das Welt-Paket der Wald-Welt mit
// (src/scripts/games/worlds/wald/, Modelle in src/data/games/worlds/wald/mitwachsen-wald-models.ts, eingetragen mit
// `addModels`), denn ein Tier des Waldes zeigt sich erst mit ihm. Alle acht kommen mit der Öffnung (alles ab dem ersten
// Besuch), keins doppelt mit einer anderen Welt (Test gegen alle Arten-Listen, auch die geplanten). Rund, große Augen,
// keine Zähne, keine Zangen; nichts beißt, nichts jagt. Rot trägt nur die kleine Kappe des Spechts (Entscheidung 6). Der
// alte Specht, der Bote (Aufgabe 9), ist keine Art der Leiste; die jungen Spechte heißen darum im Code `jungspecht`
// (der Schlüssel des Tors im Spechtbaum wird `specht`), im Spiel „Specht“.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Tiere)

import type { SpeciesOf } from './mitwachsen-species';

/** Die Arten der Wald-Welt, in der Reihenfolge der Leiste (Entwurf Abschnitt A, Tabelle „Die acht Arten“) */
export type WaldSpeciesId =
  'rehkitz' | 'jungspecht' | 'frischling' | 'biber' | 'eichelhaeher' | 'waldkauz' | 'waschbaer' | 'zapfling';

/**
 * Name, Ton, Gangart und Trick der acht Arten. Jedes Tier klingt mit einem Ton aus der Pentatonik C–D–E–G–A, kurz und
 * leise (Entwurf Abschnitt A und H): das Rehkitz „fiep“ (A4), der Specht ein tiefes „tock“ (G3; „tock“ gehört nur dem
 * Specht), der Frischling ein kleines „grunz“ (D4), der Biber „platsch“ (C4), der Eichelhäher zwei helle Töne (E5, G5),
 * das Waldkauz-Küken ein weiches „hu“ (E4), der Waschbär ein kurzes, helles „tschirr“ (D5), der Zapfling ein kleines
 * Holz-„klock“ (C5). Je höher, desto leiser. Gangarten verschieden verteilt
 */
export const WALD_SPECIES: { [K in WaldSpeciesId]: SpeciesOf<K> } = {
  rehkitz: {
    id: 'rehkitz',
    greet: 'leap',
    name: 'Rehkitz',
    scale: 1.3,
    gait: 'huepfen', // springt leicht auf langen Beinen
    lies: true, // legt sich am Abend ins Farn (Aufgabe 8; Modell `curled` aus dem Welt-Paket)
    // sanftes „fiep“: A4, kurz
    tone: { notes: [440], wave: 'sine', len: 0.16, gap: 0, gain: 0.1 },
    parts: [], // Modell aus dem Welt-Paket der Wald-Welt (WALD_MODELS)
  },
  jungspecht: {
    id: 'jungspecht',
    greet: 'knock',
    name: 'Specht',
    scale: 1,
    gait: 'flattern',
    // schaut aus seinem Loch im Riesenbaum (`Cell.perch`), bis man ihn trifft; Modell dazu aus dem Welt-Paket
    roost: [],
    // ein tiefes „tock“: G3, ganz kurz, wie Holz
    tone: { notes: [196], wave: 'triangle', len: 0.07, gap: 0, gain: 0.14 },
    parts: [],
  },
  frischling: {
    id: 'frischling',
    greet: 'root',
    name: 'Frischling',
    scale: 1.1,
    gait: 'huschen', // trippelt flink
    // kleines „grunz“: D4, tief und weich
    tone: { notes: [293.66], wave: 'triangle', len: 0.14, gap: 0, gain: 0.11 },
    parts: [],
  },
  biber: {
    id: 'biber',
    greet: 'slap',
    name: 'Biber',
    scale: 1.25,
    gait: 'watscheln', // gemächlich, rundlich
    // „platsch“: C4, kurz
    tone: { notes: [261.63], wave: 'sine', len: 0.12, gap: 0, gain: 0.12 },
    parts: [],
  },
  eichelhaeher: {
    id: 'eichelhaeher',
    greet: 'flash',
    name: 'Eichelhäher',
    scale: 1,
    gait: 'flattern',
    // zwei helle Töne: E5, G5, kurz und leise
    tone: { notes: [659.25, 783.99], wave: 'sine', len: 0.07, gap: 0.05, gain: 0.07 },
    parts: [],
  },
  waldkauz: {
    id: 'waldkauz',
    greet: 'blink',
    name: 'Waldkauz-Küken',
    scale: 1,
    gait: 'watscheln', // ein rundes Küken, das tapst
    // weiches „hu“: E4, lang und leise
    tone: { notes: [329.63], wave: 'sine', len: 0.36, gap: 0, gain: 0.1 },
    parts: [],
  },
  waschbaer: {
    id: 'waschbaer',
    greet: 'wash',
    name: 'Waschbär',
    scale: 1.15,
    gait: 'huschen',
    // kurzes, helles „tschirr“: D5, leise
    tone: { notes: [587.33], wave: 'triangle', len: 0.09, gap: 0, gain: 0.07 },
    parts: [],
  },
  zapfling: {
    id: 'zapfling',
    greet: 'roll',
    name: 'Zapfling',
    scale: 1,
    // ohne Gangart: ein kleiner Hüpfer je Schritt
    // kleines Holz-„klock“: C5, ganz kurz
    tone: { notes: [523.25], wave: 'triangle', len: 0.06, gap: 0, gain: 0.08 },
    parts: [],
  },
};

/** Die Arten der Wald-Welt und der alte Specht, ihr Bote (Aufgabe 9; kein Tier der Leiste, Schlüssel des Tors im Spechtbaum) */
export type WaldBeingId = WaldSpeciesId | 'specht';

/**
 * Der alte Specht (Aufgabe 9, Entwurf A „Der Bote“): Er fährt morgens auf dem Kabinendach des Traktors mit, klopft am
 * Morgen einmal „tock-tock-tock“ und im Ritual das Tor im Spechtbaum auf. Er zählt nie in der Leiste (keine Art in
 * `REGIONS`), sein Umriss steht in „Noch nicht“ an der Baumscheibe. Ton wie die jungen Spechte, nur ein Holz-„tock“ (G3);
 * Modell aus dem Welt-Paket (die jungen Spechte, etwas größer, wie auf dem Dach des Traktors)
 */
export const WALD_BEINGS: { [K in WaldBeingId]: SpeciesOf<K> } = {
  ...WALD_SPECIES,
  specht: {
    id: 'specht',
    name: 'Specht',
    scale: 1.2,
    gait: 'flattern',
    tone: { notes: [196], wave: 'triangle', len: 0.07, gap: 0, gain: 0.14 },
    parts: [], // Modell aus dem Welt-Paket der Wald-Welt (`SPECHT_MODEL`)
  },
};
