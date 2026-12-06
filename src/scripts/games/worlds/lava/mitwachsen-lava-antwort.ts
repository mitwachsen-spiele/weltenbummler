// Kein stummer Platz in der Lava-Welt (#137 Aufgabe 2, Spieltest des Vaters: „es gibt einen Platz, der scheint etwas tun
// zu sollen, aber es passiert nichts“) – rein, ohne DOM. Orte, die nach Spielen aussehen, antworten jetzt klein und
// freundlich, einmal je Mal, nie im Takt:
// - Glutstern mitten auf dem Glutriss-Platz (fest): Läuft die Figur hinein, glühen die Risse vom Herz nach außen auf,
//   aus dem Herz steigt eine kleine Feuerfontäne mit Funken und sinkt zurück (`stern`). Liegt der Feuersalamander darauf
//   (#137 Aufgabe 5, `Cell.perch`), wacht er auf, sobald die Figur den Platz betritt: Die Risse leuchten unter ihm einmal
//   hell auf und klingen ab, ohne Feuer und stumm bis auf seinen Ruf beim Treffen (`wach`, `wakeBump`).
// - Dampfgarten: Tritt die Figur in den freien Platz mitten im Kreis, pusten alle sechs Dampflöcher schnell
//   nacheinander rund um sie herum (`garten`); läuft sie in ein Dampfloch, pustet es gleich (`loch`).
// - Warmes Becken: Tritt die Figur hinein, spritzt es (`becken`).
// - Blubberschlamm (fest): Läuft die Figur hinein, steigt eine große Blase und macht „blobb“ (`schlamm`).
// Solange ein Ort antwortet, antwortet er nicht noch einmal (kein Dauerfeuer beim Gegenlaufen). Nur Bild und Ton,
// nichts wird gespeichert, keiner ist eine Sehenswürdigkeit (Glitzi führt nicht hin). Bild und Ton:
// mitwachsen-lava-antwort-look.ts; die Plattenreihe vor dem Lavator antwortet dort ebenfalls (sie braucht die Welt).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Kein stummer Platz“)

import type { Cell } from '../../mitwachsen-cell';
import type { LavaOrt, WorldRules } from '../../mitwachsen-pack-types';
import { key } from '../../mitwachsen-ride-kit';

/** So lange (Takte zu 0,1 s) antwortet ein Ort; so lange antwortet er nicht noch einmal */
export const ANSWER_TICKS: Readonly<Record<LavaOrt, number>> = {
  stern: 30,
  wach: 30,
  garten: 20,
  loch: 14,
  becken: 8,
  schlamm: 16,
};

/** Welcher Ort zuletzt wann geantwortet hat, je Feld "x,y" (nur Bild und Ton, nicht gespeichert) */
const told = new Map<string, { what: LavaOrt; tick: number }>();
/** Vergessen, welche Orte geantwortet haben (für Tests) */
export const forgetAnswers = () => told.clear();

/** Ein Ort, der gerade antwortet: Feld, Art und wie weit (0 … 1) */
export type Answer = { x: number; y: number; what: LavaOrt; p: number };

/**
 * Antworten aus einem früheren Spiel vergessen: Eine neue oder gewechselte Welt beginnt wieder bei Takt 0, alte Einträge
 * lägen dann in der Zukunft und spielten von selbst, sobald der Takt sie erreicht (die Lava-Welt liegt in jedem Seed
 * gleich, die Felder passen also auch dort), und verschluckten echtes Hineinlaufen als „antwortet noch“
 */
function forgetLater(tick: number) {
  for (const [k, a] of told) if (a.tick > tick) told.delete(k);
}

/** Die Orte, die zur Zeit `tick` (plus `frac` eines Takts) gerade antworten */
export function answering(tick: number, frac = 0): Answer[] {
  forgetLater(tick);
  const out: Answer[] = [];
  for (const [k, a] of told) {
    const p = (tick - a.tick + frac) / ANSWER_TICKS[a.what];
    if (p < 0 || p >= 1) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    out.push({ x, y, what: a.what, p });
  }
  return out;
}

/** Antwortet der Ort auf (x, y) gerade? */
const busy = (x: number, y: number, tick: number) => {
  forgetLater(tick);
  const a = told.get(key(x, y));
  return !!a && tick >= a.tick && tick - a.tick < ANSWER_TICKS[a.what];
};

/** So weit (Schachbrett) liegen die Dampflöcher um die Mitte des Dampfgartens (`LAVA.orte.dampfgarten.r`) */
const GARDEN_R = 2;
/** Die Mitte des Dampfgartens: das einzige Feld, um das alle sechs Dampflöcher höchstens `GARDEN_R` weit liegen */
export function gardenMid(x: number, y: number, cell: (x: number, y: number) => Cell): boolean {
  let n = 0;
  for (let dy = -GARDEN_R; dy <= GARDEN_R; dy++)
    for (let dx = -GARDEN_R; dx <= GARDEN_R; dx++) if (cell(x + dx, y + dy).deco === 'dampfloch') n++;
  return n >= 6;
}

/** Welcher Ort antwortet, wenn die Figur in das Feld (x, y) läuft; null: keiner */
function placeOf(c: Cell, x: number, y: number, walks: boolean, cell: (x: number, y: number) => Cell): LavaOrt | null {
  if (c.region !== 'lava') return null;
  if (c.deco === 'glutstern') return 'stern';
  if (c.deco === 'dampfloch') return 'loch';
  if (c.deco === 'lavamud') return 'schlamm';
  if (!walks) return null;
  if (c.bath) return 'becken';
  return !c.deco && gardenMid(x, y, cell) ? 'garten' : null;
}

/**
 * Die Figur läuft in einen Ort, der antwortet: Ereignis `lavaort` (Bild und Ton aus dem Paket). In Glutstern, Dampfloch
 * und Blubberschlamm (fest) bleibt sie stehen, ohne das sanfte Anstoßen; ins Becken und in die Mitte des Dampfgartens
 * läuft sie weiter. Antwortet der Ort noch, geschieht nichts Neues
 */
export const answerBump: WorldRules['bump'] = (s, c, x, y, events, { walks, cell }) => {
  const what = placeOf(c, x, y, walks, cell);
  if (!what) return false;
  if (!busy(x, y, s.tick)) {
    told.set(key(x, y), { what, tick: s.tick });
    events.push({ type: 'lavaort', x, y, ort: what });
  }
  return c.solid;
};

/** Die acht Nachbarn eines Felds */
const AROUND = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].flatMap((dx) => (dx || dy ? [[dx, dy] as const] : [])));

/**
 * Der Feuersalamander wacht auf (#137 Aufgabe 5, Auswahl der Feuerwesen: „Betritt das Kind den Platz, wacht er auf … und
 * die Risse des Glutsterns leuchten unter ihm einmal hell auf“): Tritt die Figur auf ein Feld des Glutriss-Platzes (rings
 * um den Glutstern) und liegt ein Feuersalamander eingerollt auf dem Stern, leuchtet der Stern unter ihm auf (Ereignis
 * `lavaort` mit `wach` am Stern; einmal je Mal, nicht, solange der Stern noch antwortet). Danach läuft die Figur
 * weiter; das Treffen selbst ist das gewöhnliche Hineinlaufen in das Tier. Erledigt den Zug nie
 */
export const wakeBump: WorldRules['bump'] = (s, c, x, y, events, { walks, cell }) => {
  if (c.region !== 'lava' || !walks) return false;
  for (const [dx, dy] of AROUND) {
    const [sx, sy] = [x + dx, y + dy];
    if (cell(sx, sy).deco !== 'glutstern') continue;
    const lies = s.animals.some(
      (a) => a.x === sx && a.y === sy && a.mode === 'wander' && a.species === 'feuersalamander',
    );
    if (!lies || busy(sx, sy, s.tick)) return false;
    told.set(key(sx, sy), { what: 'wach', tick: s.tick });
    events.push({ type: 'lavaort', x: sx, y: sy, ort: 'wach' });
    return false;
  }
  return false;
};
