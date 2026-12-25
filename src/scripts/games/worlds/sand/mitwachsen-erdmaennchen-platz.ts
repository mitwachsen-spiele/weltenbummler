// Wo das Ritual am Sandsteinbogen spielt (#217 Aufgabe 10; Bild in mitwachsen-erdmaennchen-look.ts) – rein, ohne DOM:
// seit dem Review nach Aufgabe 10 („Gieß-Ritual ins Bild“, Pflichtpunkt 1) alles gleich neben dem Halt des Seglers
// (zwei Reihen vor der Torplatte, das Kind sitzt darin, die Kamera folgt ihm): Vorher lagen Mulde und Kamel 3,3 und 4,6
// Felder seitlich am linken Pfeiler, im Fahrzeug dreht die Kamera nie, und so lagen sie unten aus dem Bild oder unter
// Tierleiste und Steuerkreuz. Jetzt: ein Feld neben dem Segler steht das Kind (es steigt zum Gießen aus,
// `ritualCells().stand`), daneben die trockene Mulde zwei Felder vom Halt, am liebsten seitlich eine Reihe dahinter
// (dort liegt sie im Bild über Leiste und Steuerkreuz, auch auf dem Handy quer), das Kamel gleich hinter ihr (zur Lichtung hin verdeckte es
// sie) oder weiter außen, und die drei Sandlöcher der Erdmännchen auf freien Feldern nahe dem Weg vom Halt zum Kamel.
// Nichts davon auf einem Ding, der Torplatte, dem Tor oder der Strecke des Seglers (das Kamel trottet ihm danach nach).
// Die Kamera bleibt, wie sie ist: Im Fahrzeug folgt sie nur (gleich für alle Fahrten, 2D und 3D, Tablet und Handy).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import type { Point } from '../../../../data/games/mitwachsen';
import type { RideRoute } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { GATE } from './mitwachsen-erdmaennchen';
import { holdOf } from './mitwachsen-segler-tor';

/**
 * Mögliche Lagen der Mulde vom Halt aus ([quer, nach Süden] in Feldern der Welt, Süden ist zur Kamera hin), in dieser
 * Reihenfolge, je beide Seiten: zwei Felder seitlich eine Reihe dahinter (Review C: Die Kamera folgt dem Kind, das neben
 * dem Halt auf dessen Reihe steht; auf dem Handy quer steht die Tierleiste über dem Steuerkreuz gleich unter der Mitte
 * des Bilds, auf der Reihe des Kinds lag die Mulde in 3D an ihrem Rand), dann auf der Höhe des Halts, eine Reihe davor,
 * dann zwei Reihen davor oder dahinter (liegt die Strecke quer im Bild, ist seitlich alles Strecke). Nie gleich neben
 * dem Wagen (dort stünde sie unter Segel und Rädern)
 */
export const MULDE_AT: readonly Point[] = [
  [2, -1],
  [-2, -1],
  [2, 0],
  [-2, 0],
  [2, 1],
  [-2, 1],
  [1, 2],
  [-1, 2],
  [1, -2],
  [-1, -2],
  [0, 2],
];
/**
 * Das Kamel zur Mulde ([quer, nach Süden], Felder): am liebsten gleich hinter ihr (es schaut zur Kamera hin hinein, sie
 * bleibt frei zu sehen), sonst außen daneben (weg vom Segler), nie davor. Schräg dahinter (`CAMEL_ASKEW`) nur, wenn es
 * an keiner Lage der Mulde gerade daneben Platz hat (seit dem Review C: In 2D schaut es nur in vier Richtungen, schräg
 * liegt sein Kopf dort knapp neben der Mulde; in 3D dreht es sich stufenlos zu ihr, `camelSpot`)
 */
const CAMEL_AT = (side: number): readonly Point[] => [
  [0, -1],
  [side, 0],
];
const CAMEL_ASKEW = (side: number): readonly Point[] => [[side, -1]];
/**
 * So weit (Felder) von der Mitte der Mulde steht das Kamel im Bild, zu seinem Feld hin (Review C, „das Kamel trinkt
 * sichtbar“: auf der Mitte seines Felds, ein ganzes Feld weit, trank es mit dem gesenkten Kopf neben die Mulde). Sein
 * Feld bleibt für die Prüfungen (frei, gleiche Höhe), gezeichnet wird es hier, der Kopf liegt dann über dem Wasser
 */
export const CAMEL_REACH = 0.55;
/**
 * Wo das Kamel im Bild steht: `CAMEL_REACH` Felder von der Mulde zu seinem Feld `camel` hin, und sein Kurs zur Mulde
 * (`yaw`, in 3D; nur schräg nötig, gerade daneben ist er die Richtung, in die es in 2D schaut)
 */
export const camelSpot = (mulde: Point, camel: Point): { at: Point; yaw: number } => {
  const [dx, dy] = [camel[0] - mulde[0], camel[1] - mulde[1]];
  const len = Math.hypot(dx, dy) || 1;
  return {
    at: [mulde[0] + (dx / len) * CAMEL_REACH, mulde[1] + (dy / len) * CAMEL_REACH],
    yaw: Math.atan2(-dy, -dx),
  };
};
/** Die Sandlöcher liegen auf dem Weg vom Segler zum Kamel, so weit (Anteil); jedes auf dem nächsten freien Feld */
const HOLES = [0.35, 0.55, 0.75] as const;
/** So weit (Felder, Schachbrett) sucht ein Sandloch um seinen Punkt auf dem Weg ein freies Feld */
const HOLE_REACH = 2;
const lerp = (a: Point, b: Point, q: number): Point => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
const at = ([x, y]: Point, [dx, dy]: Point): Point => [x + dx, y + dy];
const key = ([x, y]: Point) => `${Math.round(x)},${Math.round(y)}`;

/** Wo der Segler auf der Fahrt der Öffnung `r` vor dem Sandtor hält (Feld des Halts), mit Strecke */
const holdAt = (r: RideRoute): { r: RideRoute; at: Point; hold: number } | undefined => {
  const hold = holdOf(r);
  return hold === undefined ? undefined : { r, at: r.path[Math.round(hold)] as Point, hold };
};

/**
 * Der Platz des Kinds zur Lage `d` der Mulde: ein Feld vom Halt zu ihr hin; liegt sie zwei Felder seitlich, auf der
 * Reihe des Halts (die Mulde liegt dann gleich neben ihm oder schräg davor, nie hinter dem Kind)
 */
const standOf = (hold: Point, [dx, dy]: Point): Point =>
  at(hold, [Math.sign(dx), Math.abs(dx) === 2 ? 0 : Math.sign(dy)]);

/** Mulde, Kamel und der Platz des Kinds neben dem Halt `hold` (je Strecke einmal); undefined, wenn nichts frei ist */
export type Beside = { mulde: Point; camel: Point; stand: Point };
const besideOf = new WeakMap<RideRoute, Beside | null>();

/**
 * Mulde, Kamel und der Platz des Kinds zum Halt `hold` der Fahrt der Öffnung `r`: die erste Lage aus `MULDE_AT`, deren
 * Mulde frei ist (`holeFree`), mit einem Platz für das Kind dazwischen (`standFree`) und einem freien Feld für das Kamel
 * (`CAMEL_AT`) auf der Höhe der Mulde (es trinkt aus ihr); am liebsten alles auf der Höhe des Halts, sonst höchstens
 * eine Stufe daneben. Null, wenn keine passt
 */
export function besideHold(world: World, r: RideRoute, hold: Point): Beside | null {
  const known = besideOf.get(r);
  if (known !== undefined) return known;
  const h = ([x, y]: Point) => standHeight(world, [], x, y);
  const level = h(hold);
  /** Die erste Lage, deren Mulde und Platz des Kinds höchstens `step` Stufen vom Halt liegen, das Kamel aus `camels` */
  const pick = (step: number, camels: (side: number) => readonly Point[]): Beside | null => {
    for (const d of MULDE_AT) {
      const mulde = at(hold, d);
      const stand = standOf(hold, d);
      if (level === null || !holeFree(world, r, mulde) || !standFree(world, stand)) continue;
      const [hm, hs] = [h(mulde), h(stand)];
      if (hm === null || hs === null || Math.abs(hm - level) > step || Math.abs(hs - level) > step) continue;
      const side = Math.sign(d[0]) || 1;
      const camel = camels(side)
        .map((c) => at(mulde, c))
        .find((c) => key(c) !== key(stand) && key(c) !== key(hold) && holeFree(world, r, c) && h(c) === hm);
      if (camel) return { mulde, camel, stand };
    }
    return null;
  };
  const found = pick(0, CAMEL_AT) ?? pick(1, CAMEL_AT) ?? pick(0, CAMEL_ASKEW) ?? pick(1, CAMEL_ASKEW);
  besideOf.set(r, found);
  return found;
}

/**
 * Die Lagen des Rituals zur Fahrt der Öffnung `r` in Feldern der Welt: die Mulde und das Kamel neben dem Halt, der
 * Platz des Kinds, der Halt und die drei Sandlöcher (`holeCells`); undefined ohne Sandtor, Halt oder freien Platz
 */
export function ritualCells(world: World, r: RideRoute) {
  const g = world.gates.get(GATE);
  const hs = holdAt(r);
  const b = hs && besideHold(world, r, hs.at);
  if (!g || !hs || !b) return undefined;
  return { g, ...b, holes: holeCells(world, r, hs.at, b), ...hs };
}

const holesOf = new WeakMap<RideRoute, readonly Point[]>();

/**
 * Die drei Sandlöcher der Fahrt der Öffnung `r` (je Strecke einmal): je Punkt auf dem Weg vom Halt zum Kamel (`HOLES`)
 * das nächste freie Feld bis `HOLE_REACH` daneben (`holeFree`), jedes ein anderes, nie auf Mulde, Kamel oder dem Platz
 * des Kinds; ohne freies Feld der Punkt selbst
 */
export function holeCells(world: World, r: RideRoute, hold: Point, b: Beside): readonly Point[] {
  let out = holesOf.get(r);
  if (out) return out;
  const taken = new Set<string>([b.camel, b.mulde, b.stand, hold].map(key));
  out = HOLES.map((k) => {
    const [px, py] = lerp(hold, b.camel, k);
    const [cx, cy] = [Math.round(px), Math.round(py)];
    let best: Point | undefined;
    let bestD = Infinity;
    for (let dy = -HOLE_REACH; dy <= HOLE_REACH; dy++)
      for (let dx = -HOLE_REACH; dx <= HOLE_REACH; dx++) {
        const c: Point = [cx + dx, cy + dy];
        const d = Math.hypot(c[0] - px, c[1] - py);
        if (d < bestD && !taken.has(key(c)) && holeFree(world, r, c)) [best, bestD] = [c, d];
      }
    const spot = best ?? ([px, py] as Point);
    taken.add(key(spot));
    return spot;
  });
  holesOf.set(r, out);
  return out;
}

/**
 * Ein Feld für ein Sandloch, die Mulde oder das Kamel: auf der Lichtung, begehbar, Sand oder Gras ohne Ding darauf
 * (keine Zierde, Frucht, Busch, kein Klangstein, Wegstein, Halt), keine Torplatte, kein Tor, keine Wiese, kein Wasser,
 * kein Gleis, keine fremde Strecke, keine Plattform, nicht auf der Strecke des Seglers
 */
export function holeFree(world: World, r: Pick<RideRoute, 'on'>, [x, y]: Point): boolean {
  const c = world.cell(x, y);
  if (world.realm(x, y) !== 'lichtung' || r.on.has(`${x},${y}`)) return false;
  if (c.deco || c.solid || c.plate || c.gate || c.sign || c.garden || c.portal || c.ground === 'water') return false;
  if (c.rail || c.ride || c.lane || c.stop || c.waystone || c.stone || c.story) return false;
  return standHeight(world, [], x, y) !== null;
}

/**
 * Ein Platz für das Kind beim Gießen gleich neben dem Segler: auf der Lichtung, begehbar, keine Torplatte, kein Tor,
 * kein Ding, kein Wasser (die Strecke darf es sein: Es steigt vor der Weiterfahrt wieder ein)
 */
export function standFree(world: World, [x, y]: Point): boolean {
  const c = world.cell(x, y);
  if (world.realm(x, y) !== 'lichtung') return false;
  if (c.deco || c.solid || c.plate || c.gate || c.portal || c.ground === 'water' || c.stone || c.story) return false;
  return standHeight(world, [], x, y) !== null;
}
