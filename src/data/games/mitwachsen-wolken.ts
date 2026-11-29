// Wolkenwelt, was der Kern braucht (Plan docs/games/wolkenwelt.md, Teil B „Material, Farben, Licht, Wetter“): die eine
// Pastell-Palette für Regenbögen `RAINBOW_SOFT` (Boden der Regenbogenbrücken im Atlas, später Riesenwolke, Drache,
// Glitzerblase, Regenbogendach), der Rahmen des Wolkenbetts, die Funken beim Einziehen und die Tiere (Name, Ton,
// Gangart, ohne Modell). Alles andere der Wolkenwelt
// (Inseln, Brücken, Zuhause, Farben der Dinge) kommt mit ihrem Welt-Paket (src/data/games/worlds/wolken/).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import type { SpeciesOf } from './mitwachsen-species';

/** Sechs Pastellbänder ohne Rot, außen beginnend: die einzige Quelle für jeden Regenbogen der Wolkenwelt */
export const RAINBOW_SOFT = ['#f7b3c2', '#ffcf9e', '#fff0a8', '#bfe8b0', '#a9d8f5', '#cdb8f0'] as const;

/** Wolke als Gelände: Oberseite, Seite, Unterseite (8 × 8-Blöcke ohne Muster) */
export const CLOUD_GROUND = { top: '#ffffff', side: '#eef4fb', under: '#d6e2ef' } as const;

/**
 * Rahmen des Wolkenbetts (Kopfteil und Rahmen als Wolkenbausch, weicher Stoff statt Holz), wie `WOOD_BED` in
 * mitwachsen-yard-look.ts: Seite, oben, Muster
 */
export const CLOUD_BED = ['#e4edf8', '#ffffff', 'stoff'] as const;

/** Funken, wenn ein Tier auf der Wiese der Kuschelwolke einzieht: Weiß und Pastell, kein Aktionsgold */
export const WOLKEN_SPARKS = ['#ffffff', RAINBOW_SOFT[4], RAINBOW_SOFT[0]] as const;

/**
 * Die Arten der Wolkenwelt, in der Reihenfolge der Leiste: erster Teil (Lieferung 2), dahinter die vier des zweiten Teils
 * (Lieferung 5, #25), damit die bekannten vier in der Leiste an ihrem Platz bleiben
 */
export type WolkenSpeciesId =
  | 'wolkenalpaka'
  | 'flamingo'
  | 'ara'
  | 'einhornfohlen'
  | 'pfau'
  | 'regenbogenfalter'
  | 'wolkenkaetzchen'
  | 'sternkaefer';

/** Die vier Arten des zweiten Teils (Lieferung 5): Pfau, Regenbogenfalter, Wolkenkätzchen, Sternkäfer („Neue Freunde“) */
export const WOLKEN_NEW: readonly WolkenSpeciesId[] = ['pfau', 'regenbogenfalter', 'wolkenkaetzchen', 'sternkaefer'];

/**
 * Name, Ton und Gangart der Tiere der Wolkenwelt wie im Plan (Teil C); ihre Modelle (`parts`, Grundform als `outline`)
 * bringt das Welt-Paket der Wolkenwelt mit (`WOLKEN_MODELS` in worlds/wolken/mitwachsen-wolken-models.ts, eingetragen mit
 * `addModels`), denn ein Wolken-Tier zeigt sich erst mit ihm. Alle Töne in der Pentatonik, keiner tiefer als 220 Hz und
 * keiner leiser als das leiseste Tier der anderen Welten
 */
export const WOLKEN_SPECIES: { [K in WolkenSpeciesId]: SpeciesOf<K> } = {
  wolkenalpaka: {
    id: 'wolkenalpaka',
    name: 'Wolkenalpaka',
    scale: 1.3,
    gait: 'huepfen',
    // weiches „hmm“: C4, gleitet leicht hinauf
    tone: { notes: [261.63], wave: 'sine', len: 0.3, gap: 0, slide: 1.12, gain: 0.16 },
    parts: [], // Modell aus dem Welt-Paket der Wolkenwelt (WOLKEN_MODELS)
  },
  flamingo: {
    id: 'flamingo',
    name: 'Flamingo',
    scale: 1.3,
    gait: 'watscheln',
    // „tröt“: G4 im Dreieck
    tone: { notes: [392], wave: 'triangle', len: 0.2, gap: 0, gain: 0.15 },
    parts: [],
  },
  ara: {
    id: 'ara',
    name: 'Ara',
    scale: 1.3,
    gait: 'huepfen',
    // kurzes „rah“: D5, fällt ein wenig
    tone: { notes: [587.33], wave: 'triangle', len: 0.12, gap: 0, slide: 0.88, gain: 0.13 },
    parts: [],
  },
  einhornfohlen: {
    id: 'einhornfohlen',
    name: 'Einhornfohlen',
    scale: 1.3,
    gait: 'huepfen',
    // Glöckchen-Wiehern G5–C6
    tone: { notes: [783.99, 1046.5], wave: 'sine', len: 0.08, gap: 0.03, gain: 0.08 },
    parts: [],
  },
  pfau: {
    id: 'pfau',
    name: 'Pfau',
    scale: 1.3,
    gait: 'watscheln',
    // leiser Akkord C–E–G, nacheinander angeschlagen
    tone: { notes: [523.25, 659.25, 783.99], wave: 'sine', len: 0.14, gap: 0.01, gain: 0.08 },
    parts: [],
  },
  regenbogenfalter: {
    id: 'regenbogenfalter',
    name: 'Regenbogenfalter',
    scale: 1.3,
    gait: 'flattern',
    // Glöckchen A5
    tone: { notes: [880], wave: 'sine', len: 0.12, gap: 0, gain: 0.08 },
    parts: [],
  },
  wolkenkaetzchen: {
    id: 'wolkenkaetzchen',
    name: 'Wolkenkätzchen',
    scale: 1.3,
    gait: 'huschen',
    // leises „mau“: E5, gleitet hinab
    tone: { notes: [659.25], wave: 'triangle', len: 0.22, gap: 0, slide: 0.85, gain: 0.1 },
    parts: [],
  },
  sternkaefer: {
    id: 'sternkaefer',
    name: 'Sternkäfer',
    scale: 1.3,
    gait: 'huschen',
    // Klick E5: ganz kurz, mit hellem Nachklick eine Oktave höher
    tone: { notes: [659.25, 1318.51], wave: 'square', len: 0.03, gap: 0.04, gain: 0.05 },
    parts: [],
  },
};

/** Glitzi, der Glitzerdrache: Bote der Wolkenwelt (kein Tier der Leiste, wie Tok in der Höhlenwelt) */
export type WolkenBeingId = WolkenSpeciesId | 'drache';

/**
 * Glitzi (Plan Teil E): Name, Ton (Flügel-Fwupp und Triller G5–A5–C6) und Gangart; sein Modell bringt das Welt-Paket mit
 * (`DRACHE_MODEL` in worlds/wolken/mitwachsen-drache-model.ts). Er ist Bote und Schlüssel des Wolkentors, kein Tier der
 * Leiste (`WOLKEN_SPECIES` bleibt ohne ihn)
 */
export const WOLKEN_BEINGS: { [K in WolkenBeingId]: SpeciesOf<K> } = {
  ...WOLKEN_SPECIES,
  drache: {
    id: 'drache',
    name: 'Glitzi',
    scale: 1, // das Modell hat schon seine Größe (etwa 1,3-mal die Figur)
    gait: 'flattern',
    tone: { notes: [783.99, 880, 1046.5], wave: 'sine', len: 0.09, gap: 0.03, gain: 0.08 },
    parts: [],
  },
};
