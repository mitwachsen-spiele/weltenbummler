// Elternschalter, wie Welt-Pakete und ihre Ansichten sie lesen (#234 P8, Review: eine kleine, neutrale Stelle statt
// Schlüssel und Lesen in den Ansichten verstreut): die Schlüssel im Speicher und das Lesen an der Spielfläche, sonst
// einmal aus dem Speicher. Die Schlüssel stehen gleich auch im Menü (`CAVE_KEY`, `WALLS_KEY`), das die Pakete nicht
// mitladen sollen; ein Test hält beide gleich. Nur das gemeinsame Dunkel (mitwachsen-dark.ts), die Ansichten drinnen
// (mitwachsen-inside-2d.ts, mitwachsen-inside-3d.ts), Welt-Pakete und Tests importieren es (Architektur-Regel
// `switch-is-for-packs`), so hängt die 3D-Ansicht drinnen weder an der 2D-Ansicht noch am Zeichnen des Dunkels.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Ansicht von oben drinnen (#234 P8)“)

/**
 * Elternschalter „Dunkle Orte hell“ im Speicher (bis P8 „Höhle dunkel“, bis #255 K1 „Höhle und Pyramide dunkel“): wie
 * `CAVE_KEY` im Menü; '1' heißt hell
 */
export const DARK_STORE = 'larmic.games.cave';

/** Elternschalter „Feine Wände drinnen“ im Speicher (wie `WALLS_KEY` im Menü); '1' heißt einfache Wände */
export const WALLS_STORE = 'larmic.games.walls';

/**
 * Ein Elternschalter, wie die Ansichten drinnen ihn lesen: an der Spielfläche (`at`, vom Menü bei jedem Füllen gesetzt,
 * auch wenn der Speicher gesperrt ist), sonst einmal aus dem Speicher gelesen und in `memo` gemerkt ('1' heißt umgelegt);
 * geht das nicht: wie ohne Eintrag
 */
export function switchOf(memo: Record<string, boolean>, at: string | undefined, on: string, key: string): boolean {
  if (at !== undefined) return at === on;
  if (memo[key] === undefined)
    try {
      memo[key] = typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
    } catch {
      memo[key] = false;
    }
  return memo[key];
}
