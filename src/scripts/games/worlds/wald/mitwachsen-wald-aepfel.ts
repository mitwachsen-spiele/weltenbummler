// Äpfel oben auf der Krone des Riesenbaums (#161 Aufgabe B4, Wunsch des Sohnes vom 12.12.2026: „vielleicht kann man da
// äpfel sammeln für die tiere?“) – rein, ohne DOM: wo die Apfelnester liegen und was beim Darübergehen geschieht. Auf der
// flachen, begehbaren Krone (Aufgabe B3) liegen `NESTS` kleine Nester aus Blättern, in jedem rote und grüne Äpfel. Geht
// die Figur oben auf ein volles Nest, kommen die Äpfel in ihren Korb (`basket` mit `apples`: dasselbe Tragen wie Beeren,
// derselbe Pflück-Ton des Kerns, die Figur hüpft); unten bringt sie sie in den Futtertrog wie Beeren, die Tiere der
// Wiese freuen sich. Anders als am Busch bleibt sie dabei nicht stehen: Die Äpfel liegen flach im Laub, so bleibt jedes
// Feld der Krone begehbar. Das leere Nest stellt sich in die Schlange der leeren Nester (`packs.wald.aepfel`, #168
// Aufgabe C3, mitwachsen-apfel-zeit.ts im Kern): Erst nach 4 Minuten Spielzeit am Tag liegen wieder Äpfel darin, eins nach
// dem anderen, und der Stand übersteht das Neuladen. Vom ersten Besuch an da. Der Seilzug gibt seiner Ebene diesen
// Handgriff (`Vehicle.tread`, mitwachsen-seilzug.ts), die Fahr-Engine ruft ihn bei jedem Schritt oben. Ein Nest liegt nur
// über einem Feld ohne Ding (kein Busch oder Trog darunter). Bild: mitwachsen-wald-aepfel-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Äpfel auf der Krone)

import type { Point } from '../../../../data/games/mitwachsen';
import { emptied, isEmptied } from '../../mitwachsen-apfel-zeit';
import type { Rider, RideEvents } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { crownDeck, riesenCentre, shaftOf } from './mitwachsen-wald-baum-look';

/** So viele Apfelnester liegen auf der Krone */
export const NESTS = 10;
/** So viele Felder (Schachbrett-Abstand) liegen mindestens zwischen zwei Nestern: über die ganze Krone verteilt */
export const GAP = 3;
/** So viele Felder bleiben um das Loch des Seilzugs frei (dort steigt man aus und ein, dort steht der Galgen) */
export const CLEAR = 2;

/** Ein Apfelnest: sein Feld oben auf der Krone und ob darin mehr rote (sonst mehr grüne) Äpfel liegen */
export type Nest = { at: Point; red: boolean };

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Ganzzahliger Hash eines Felds relativ zur Mitte des Stamms: dieselbe Verteilung in jeder Welt */
const hashOf = (dx: number, dy: number) => ((dx * 73856093) ^ (dy * 19349663)) >>> 0;

const nests = new WeakMap<World, readonly Nest[]>();
/**
 * Die Apfelnester (je Welt einmal): auf Feldern der Krone, die mindestens `CLEAR` Felder vom Loch des Seilzugs entfernt
 * sind und über einem Feld ohne Ding liegen. Das erste liegt dem Feld zum Aussteigen am nächsten (in Schritten; vom
 * Stamm weg vor dem Loch): Wer oben aussteigt, steht gleich vor Äpfeln. Die übrigen nach einem festen Muster, je mindestens `GAP` Felder
 * auseinander, abwechselnd mehr rote und mehr grüne. Ohne Riesenbaum oder Seilzug keine
 */
export function appleNests(world: World): readonly Nest[] {
  const known = nests.get(world);
  if (known) return known;
  const deck = crownDeck(world);
  const shaft = shaftOf(world);
  const c = riesenCentre(world);
  const out: Nest[] = [];
  if (deck && shaft && c) {
    const exit: Point = [shaft.at[0], shaft.at[1] + 1];
    const free = deck.cells
      .map(([x, y]): Point => [x, y])
      .filter((p) => cheb(p, shaft.at) >= CLEAR && !world.cell(...p).deco);
    const steps = (p: Point) => Math.abs(p[0] - exit[0]) + Math.abs(p[1] - exit[1]); // Schritte vom Feld zum Aussteigen
    const first = [...free].sort((a, b) => steps(a) - steps(b) || a[0] - b[0] || a[1] - b[1])[0];
    const rest = free.sort(
      (a, b) =>
        hashOf(a[0] - Math.floor(c[0]), a[1] - Math.floor(c[1])) -
        hashOf(b[0] - Math.floor(c[0]), b[1] - Math.floor(c[1])),
    );
    for (const p of first ? [first, ...rest] : [])
      if (out.length < NESTS && out.every((n) => cheb(n.at, p) >= GAP)) out.push({ at: p, red: out.length % 2 === 0 });
  }
  nests.set(world, out);
  return out;
}

const keys = new WeakMap<World, ReadonlySet<string>>();
/** Felder der Apfelnester als "x,y" (je Welt einmal) */
function nestKeys(world: World): ReadonlySet<string> {
  let k = keys.get(world);
  if (!k) keys.set(world, (k = new Set(appleNests(world).map(({ at }) => `${at[0]},${at[1]}`))));
  return k;
}

/** Liegt auf dem Feld (x, y) ein Apfelnest? */
export const isNest = (world: World, x: number, y: number) => nestKeys(world).has(`${x},${y}`);

/** Liegen im Nest auf (x, y) gerade Äpfel (nicht gepflückt oder schon nachgewachsen)? */
export const hasApples = (s: Pick<Rider, 'packs'>, world: World, x: number, y: number) =>
  isNest(world, x, y) && !isEmptied(s.packs, x, y);

/**
 * Die Figur ist oben auf der Krone auf das Feld (x, y) gegangen (`Vehicle.tread` des Seilzugs): Liegen dort Äpfel, kommen
 * sie in den Korb (er trägt eine Sorte: Beeren oder Pilze darin machen ihnen Platz), das Nest stellt sich in die Schlange
 * der leeren Nester (`emptied`), Ereignis `pick` mit `apple`. true, wenn sie gesammelt hat
 */
export function pickApples(s: Rider, world: World, x: number, y: number, events: RideEvents): boolean {
  if (!hasApples(s, world, x, y)) return false;
  s.packs = emptied(s.packs, x, y);
  [s.basket, s.shrooms, s.apples] = [true, false, true];
  events.push({ type: 'pick', x, y, apple: true });
  return true;
}
