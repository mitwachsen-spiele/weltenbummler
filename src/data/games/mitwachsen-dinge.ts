// Dinge eines Geheimorts in der Hand (#255 X4d, `State.thing`): Was die Figur drinnen aufhebt und trägt, gleich für 2D
// und 3D, in der linken Hand neben sich. Wie die Laterne bleibt ein Ding in seiner Gegend (`realm`): Wer sie verlässt,
// hat es nicht mehr, über Nacht ist es weg (der Kern, mitwachsen-state.ts). Welches Ding wann in die Hand kommt und wie
// es aussieht, bringt das Paket des Orts mit (`WorldPack.things`, Glutküche: worlds/glutkueche/
// mitwachsen-glutkueche-hand.ts); der Kern kennt nur den Mechanismus: Sobald ein Paket ankommt, trägt es seine Dinge hier
// ein (`addThings`, wie `addModels` die Modelle der Tiere), Zeichnen und Regeln fragen `thingOf`. So bleiben die Modelle
// im Paket und Jonas lädt sie nicht mit dem Kern, solange der Schalter des Orts aus ist (Review X4d).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { Part } from '../../lib/games/front';
import type { RegionId } from './mitwachsen';

/** Ein Ding in der Hand: in welcher Gegend es bleibt und wie es aussieht (Teile wie das, was die Figur sonst trägt) */
export type Thing = { readonly realm: RegionId; readonly parts: readonly Part[] };

/** Die eingetragenen Dinge je Kennung (`State.thing`); leer, bis ein Paket seine Dinge bringt */
const THINGS = new Map<string, Thing>();

/**
 * Die Dinge eines Pakets eintragen (`WorldPack.things`), sobald es ankommt (mitwachsen-packs.ts; in Tests
 * test-worlds.ts beim Import). Ändert die Dinge für die ganze Seite
 */
export function addThings(things: Readonly<Record<string, Thing>> = {}) {
  for (const [id, t] of Object.entries(things)) THINGS.set(id, t);
}

/** Ein eingetragenes Ding (ohne Paket undefined: dann trägt die Figur nichts Sichtbares und es bleibt nicht) */
export const thingOf = (id: string): Thing | undefined => THINGS.get(id);
