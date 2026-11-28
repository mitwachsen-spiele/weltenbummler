// Wolkenwelt, was der Kern braucht (Plan docs/games/wolkenwelt.md, Teil B „Material, Farben, Licht, Wetter“): die eine
// Pastell-Palette für Regenbögen `RAINBOW_SOFT` (Boden der Regenbogenbrücken im Atlas, später Riesenwolke, Drache,
// Glitzerblase, Regenbogendach), der Rahmen des Wolkenbetts und die Funken beim Einziehen. Alles andere der Wolkenwelt
// (Inseln, Brücken, Zuhause, Farben der Dinge) kommt mit ihrem Welt-Paket (src/data/games/worlds/wolken/).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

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
