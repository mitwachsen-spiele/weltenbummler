// Aussehen der Sandberge am Rand der Wüstenwelt (#217 Aufgabe 2b „Rand Sandberge“, Entwurf „Der Rand neu“, Variante 1;
// Nachbesserung „heller und runder“, vom Vater am 21.12.2026 freigegeben), gleich für 2D und 3D: hohe, runde Sandberge
// aus hellem, warmem Sand. Je Feld eine Säule bis knapp unter den Hang und darauf der Hang als glatte Fläche: vier
// geneigte Viertel (`Ribbon`, wie die glatten Feinteile auf dem Bogen) über einem Raster von 3 × 3 Punkten je Feld, deren
// Höhe aus den Sandbergen ringsum gemittelt ist (Mitte: das Feld, Kante: die zwei Felder an ihr, Ecke: die vier); so geht
// der Hang ohne Stufe von Feld zu Feld (`duneSurface`). Farbe oben je Viertel nach seiner Neigung zur Sonne (links oben
// vorn, wie in 3D) und etwas nach der Höhe (`bergHang`), auf den Kämmen eine flache, etwas hellere Kammlinie, die über die
// Felder durchläuft. Kein Sockel (zweite Nachbesserung „Sockel abschwächen“, 22.12.2026): Zur Kamera (ein Feld, auf dem
// man steht, liegt davor) läuft der Hang wie eine Düne in hellem Sand bis auf den Boden aus, daneben und dahinter bleibt
// die Kante. Den Kontrast 3 : 1 zum begehbaren Sand trägt nur ein dünner dunkler Saum am Fuß (`bergFuss`, am Weg noch
// dunkler `bergPfad`): an jeder Kante zu einem Feld, auf dem man steht, auf dem Hang. Was vor
// einem Feld liegt, auf dem man steht, ist Laub-artig durchscheinend (`see`): Steht die Figur hinter einer Düne, scheint
// sie durch (2D `View2D.crowns`, 3D der Durchblick des Shaders). Auf einigen Gipfeln und Buckeln vorn weht eine kleine
// Sandfahne (`plumeBodies`): ein weicher Schweif aus Bändern als Körper, je Stufe ein Modell im Speicher der Ansicht, bei
// reduzierter Bewegung und „Kamera bewegen: aus“ steht sie still. Rein (ohne DOM und Three.js), Teil des Welt-Pakets der
// Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Aufgabe 2b)

import type { Fine, Part } from '../../../../lib/games/front';
import { DAY_LIGHT } from '../../../../lib/games/light';
import type { Ribbon } from '../../../../lib/games/ribbon';
import { hash } from '../../../../lib/games/rng';
import { SAND, SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { RegionId } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { Box } from '../../mitwachsen-view';
import { bergHeight, isBerg, needAt, standOn } from './mitwachsen-sand-berg';

/** Gelände: ohne helle Oberkante (sonst zeichnete jede Säule ein Gitter auf den Hang) und in 3D ohne Schattenwurf */
const HANG: Fine = { plain: true };
const key = (x: number, y: number) => `${x},${y}`;

/** Was die Sandberge von der Welt brauchen: ihre Felder und die Welt, zu der ein Feld gehört */
export type BergWorld = { cell(x: number, y: number): Cell; realm(x: number, y: number): RegionId };

/** Oberkante eines Sandbergs (Boden plus Höhe; ohne Höhe wie die innerste Reihe), sonst undefined */
function topOf(c: Cell): number | undefined {
  return isBerg(c) ? c.h + (bergHeight(c) || SAND.berg.foot) : undefined;
}

/** So hoch muss der Sandberg bei (x, y) mindestens sein (`needAt`, nur nach Feldern der Wüste) */
export const needOf = (world: BergWorld, c: Cell, x: number, y: number) =>
  needAt(c, x, y, (px, py) => (world.realm(px, py) === 'sand' ? world.cell(px, py) : undefined));

/** So viele Reihen vor einem Feld, auf dem man steht, kann ein Sandberg die Figur verdecken (Kamera aus Süden) */
export const FRONT = 6;

/**
 * Maße des Hangs: so tief liegt die Säule unter dem tiefsten Punkt des Hangs (die Viertel reichen mit ihren Seiten bis
 * auf sie, nichts flimmert), so viel der Höhe hat der Hang ein halbes Feld hinter dem Fuß (`vertexAt`), mindestens so
 * hell (Stelle in `bergHang`) ist er auf einem Feld, das bis auf den Boden ausläuft, und auf dem Feld dahinter, so breit ist der Saum am Fuß (eine dünne dunkle Linie, wo der Hang auf den Boden trifft)
 * und die Kammlinie (Felder), so hoch liegt der Saum über dem Hang und so dick ist er; die Kammlinie liegt flach auf dem
 * Hang (`crestLift` über ihm, `crestThin` dick); ab welcher Höhe über dem Boden und welchem Abfall zu den Seiten ein Kamm
 * eine Kammlinie trägt
 */
export const HANG_MASS = {
  sink: 0.05,
  toe: 0.5,
  toeTone: [5, 4],
  lip: 0.08,
  ridge: 0.1,
  lift: 0.05,
  thin: 0.04,
  crestLift: 0.01,
  crestThin: 0.025,
  ridgeFrom: 2.5,
  ridgeDrop: 0.2,
} as const;

/** Sonne wie in 3D (`DAY_LIGHT.sun`: links, oben, vorn), als Richtung (x, Höhe, y nach vorn) */
const SUN = (() => {
  const [x, up, y] = DAY_LIGHT.sun;
  const l = Math.hypot(x, up, y);
  return [x / l, up / l, y / l] as const;
})();

/**
 * Liegt der Sandberg bei (x, y) vor einem Feld der Wüste, auf dem man steht (bis `FRONT` Reihen nach Norden in seiner
 * Spalte; die Landschaft draußen hinter dem Wall zählt nicht)?
 * Nur dort kann er die Figur verdecken (die Kamera schaut in der Wüste immer aus Süden): Seine Quader sind Laub-artig
 * durchscheinend (`see`)
 */
export function inFront(world: BergWorld, x: number, y: number): boolean {
  for (let s = 1; s <= FRONT; s++) if (standOn(world.cell(x, y - s)) && world.realm(x, y - s) === 'sand') return true;
  return false;
}

/**
 * Liegt der Sandberg bei (x, y) auf einem Kamm, ohne Rücksicht auf die Nachbarn: höher als der Nachbar vorn oder hinten,
 * mindestens so hoch wie der andere, nach vorn und hinten stärker abfallend als zu den Seiten und um mindestens
 * `ridgeDrop`, ab `ridgeFrom` Blöcken, nicht am Fuß. Die Kammlinie läuft dann von links nach rechts: So zeichnet sie den
 * Umriss der Kämme, den die Kamera aus Süden sieht (eine Linie längs nach Norden stünde im Bild wie ein Pfahl)
 */
function onCrest(world: BergWorld, x: number, y: number): boolean {
  const c = world.cell(x, y);
  const top = topOf(c);
  if (top === undefined || world.realm(x, y) !== 'sand' || top - c.h < HANG_MASS.ridgeFrom || atFoot(world, x, y))
    return false;
  const near = (dx: number, dy: number) =>
    world.realm(x + dx, y + dy) === 'sand' ? (topOf(world.cell(x + dx, y + dy)) ?? -Infinity) : -Infinity;
  /** So weit fällt der Hang zur tieferen Seite ab (0: kein Kamm) */
  const drop = (a: number, b: number) => (top >= a && top >= b && (top > a || top > b) ? top - Math.min(a, b) : 0);
  const across = drop(near(0, -1), near(0, 1));
  return across >= HANG_MASS.ridgeDrop && across >= drop(near(-1, 0), near(1, 0));
}

/**
 * Trägt der Sandberg bei (x, y) eine Kammlinie: auf einem Kamm (`onCrest`), wo der Kamm weiterläuft (ein Nachbar links
 * oder rechts, auch schräg, liegt auch auf ihm)? Einzelne kurze Striche zeichnet sie nicht
 */
export function ridgeOf(world: BergWorld, x: number, y: number): boolean {
  if (!onCrest(world, x, y)) return false;
  return [-1, 1].some((dx) => [-1, 0, 1].some((dy) => onCrest(world, x + dx, y + dy)));
}

/** Steht man auf dem Feld (x, y) neben dem Wall: in der Wüste oder auf einem Weg (die Sandspur liegt in der Lichtung)? */
const walkable = (world: BergWorld, x: number, y: number) => {
  const n = world.cell(x, y);
  return standOn(n) && (world.realm(x, y) === 'sand' || n.ground === 'path');
};

/**
 * Grenzt der Sandberg bei (x, y) an einen Weg (ringsum, auch schräg, ein Feld Boden `path`, auf dem man steht: Sandspur,
 * Ringweg)? Dann sind seine Schattenseiten am Fuß noch dunkler (`bergPfad`): Der Weg ist dunkler als der Sand
 */
export function byPath(world: BergWorld, x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const n = world.cell(x + dx, y + dy);
      if ((dx || dy) && n.ground === 'path' && standOn(n)) return true;
    }
  return false;
}

/** Grenzt der Sandberg bei (x, y) an ein Feld, auf dem man steht (ringsum, auch schräg)? Dann ist er ein Fuß */
export function atFoot(world: BergWorld, x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && walkable(world, x + dx, y + dy)) return true;
  return false;
}

const vertexCache = new WeakMap<BergWorld, Map<string, number>>();

/** Felder, die der Punkt (X / 2, Y / 2) berührt (halbe Felder: die Mitte eines Felds, eine Kante, eine Ecke) */
const touching = (X: number, Y: number) => {
  const xs = X % 2 ? [(X - 1) / 2] : [X / 2 - 1, X / 2];
  const ys = Y % 2 ? [(Y - 1) / 2] : [Y / 2 - 1, Y / 2];
  return ys.flatMap((fy) => xs.map((fx) => [fx, fy] as const));
};

/**
 * Boden des höchsten Felds, auf dem man steht, das der Punkt (X / 2, Y / 2) berührt, direkt vor (südlich) einem
 * Sandberg der Wüste, den er auch berührt; sonst −∞. Dort zeigt der Fuß zur Kamera (in der Wüste immer aus Süden), dort
 * las sich die zwei Blöcke hohe Kante als Sockel: Der Hang läuft bis auf diesen Boden aus. Daneben (Osten, Westen) und
 * dahinter (Norden) sieht die Kamera den Fuß nur streifend oder gar nicht: Dort bleibt die Kante mit dem Saum oben (Regel
 * am Rand); ein Fuß nach Osten läge als Schräge im Schatten der Sonne von links und wäre ein großes dunkles Feld
 */
function groundAt(world: BergWorld, X: number, Y: number): number {
  const fields = touching(X, Y);
  const bergs = fields.filter(([fx, fy]) => isBerg(world.cell(fx, fy)) && world.realm(fx, fy) === 'sand');
  let ground = -Infinity;
  for (const [fx, fy] of fields)
    if (
      walkable(world, fx, fy) &&
      bergs.some(([bx, by]) => bx === fx && fy === by + 1) &&
      !bergs.some(([bx, by]) => fx === bx + 1 && fy === by)
    )
      ground = Math.max(ground, world.cell(fx, fy).h);
  return ground;
}

/**
 * Höhe des Hangs am Punkt (X / 2, Y / 2) (halbe Felder): Mittel der Oberkanten der Sandberge, die ihn berühren (die
 * Mitte eines Felds nur das Feld, eine Kante die zwei Felder an ihr, eine Ecke die vier), nie unter der Regel am Rand
 * eines von ihnen (`needOf`); undefined, wo ihn kein Sandberg berührt. Am Fuß läuft der Hang wie eine Düne bis auf den
 * begehbaren Sand aus („Sockel abschwächen“, 22.12.2026): Berührt der Punkt ein Feld, auf dem man steht (neben oder vor
 * dem Sandberg, `groundAt`), liegt er auf dessen Boden, ein halbes Feld weiter (ein Nachbarpunkt berührt eins) bei
 * `HANG_MASS.toe` der Höhe darüber. Je Welt einmal gerechnet
 */
function vertexAt(world: BergWorld, X: number, Y: number): number | undefined {
  let byPoint = vertexCache.get(world);
  if (!byPoint) vertexCache.set(world, (byPoint = new Map<string, number>()));
  const k = key(X, Y);
  if (byPoint.has(k)) return byPoint.get(k);
  let [sum, n, floor] = [0, 0, -Infinity];
  for (const [fx, fy] of touching(X, Y)) {
    const c = world.cell(fx, fy);
    const top = topOf(c);
    if (top === undefined || world.realm(fx, fy) !== 'sand') continue;
    sum += top;
    n++;
    floor = Math.max(floor, c.h + needOf(world, c, fx, fy));
  }
  if (!n) return undefined;
  const v = Math.max(sum / n, floor);
  const ground = groundAt(world, X, Y);
  const near = ground > -Infinity ? ground : groundNear(world, X, Y);
  const out = ground > -Infinity ? ground : near > -Infinity ? near + (v - near) * HANG_MASS.toe : v;
  byPoint.set(k, out);
  return out;
}

/** Höchster Boden (`groundAt`) an den acht Punkten ein halbes Feld um (X / 2, Y / 2); sonst −∞ */
function groundNear(world: BergWorld, X: number, Y: number): number {
  let near = -Infinity;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if (dx || dy) near = Math.max(near, groundAt(world, X + dx, Y + dy));
  return near;
}

/**
 * Der Hang eines Felds Sandberg bei (x, y): Höhen der 3 × 3 Punkte (je halbes Feld, Reihe für Reihe von hinten nach
 * vorn, in jeder Reihe von links nach rechts), stetig zu den Nachbarn (`vertexAt`)
 */
export function duneSurface(world: BergWorld, x: number, y: number): number[] {
  const top = topOf(world.cell(x, y)) ?? 0;
  return [0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => vertexAt(world, 2 * x + i, 2 * y + j) ?? top));
}

/** Höhe des Hangs an der Stelle (u, v) des Felds (0 … 1, bilinear zwischen den Punkten von `duneSurface`) */
export function heightIn(s: readonly number[], u: number, v: number): number {
  const [i, j] = [Math.min(1, Math.floor(u * 2)), Math.min(1, Math.floor(v * 2))];
  const [fu, fv] = [u * 2 - i, v * 2 - j];
  const at = (a: number, b: number) => s[(j + b) * 3 + i + a]!;
  return (at(0, 0) * (1 - fu) + at(1, 0) * fu) * (1 - fv) + (at(0, 1) * (1 - fu) + at(1, 1) * fu) * fv;
}

/**
 * Ton oben (Stelle in `bergHang`) eines Viertels mit den Höhen a (hinten links), b (hinten rechts), c (vorn rechts),
 * d (vorn links), `h` Blöcke über dem Boden: hell, wo der Hang zur Sonne zeigt, dunkler auf der Schattenseite, oben am
 * Kamm etwas heller
 */
export function hangTone(a: number, b: number, c: number, d: number, h: number): number {
  const dx = (b - a + (c - d)) / 2 / 0.5; // Anstieg nach rechts je Feld
  const dy = (d - a + (c - b)) / 2 / 0.5; // Anstieg nach vorn je Feld
  const l = Math.hypot(dx, 1, dy);
  const k = (-dx * SUN[0] + SUN[1] - dy * SUN[2]) / l;
  const t = 0.62 + (k - SUN[1]) * 2.3 + 0.14 * (h - 3.5);
  return Math.round(Math.max(0, Math.min(1, t)) * (C.bergHang.length - 1));
}

/** Ein glattes Stück aus Paaren von Ecken (je links x, y, z, rechts x, y, z), Dicke `h`, echtes Ende vorn (`front`) */
const band = (pts: number[], h: number, front = false): Ribbon =>
  front ? { pts, h, caps: [false, true] } : { pts, h };

/** Ein Feld Sandberg beim Bauen seiner Quader: Lage, Hang, Farben der Seiten und des Saums, durchscheinend vorn */
type Field = {
  world: BergWorld;
  c: Cell;
  x: number;
  y: number;
  /** Hang (`duneSurface`) */
  s: number[];
  see: 'see' | undefined;
  /** Saum am Fuß (`bergFuss`, am Weg `bergPfad`) */
  dark: readonly [string, string];
  /** Ist der Nachbar (dx, dy) ein Sandberg der Wüste? */
  berg: (dx: number, dy: number) => boolean;
  /** Läuft der Hang hier bis auf den Boden aus (0, ein Fuß zur Kamera) oder auf dem Feld davor (1)? Sonst undefined */
  toe: 0 | 1 | undefined;
};

/**
 * Die vier Viertel des Hangs als glatte Stücke, oben je Viertel ein Ton nach Neigung und Höhe (`hangTone`); am Rand des
 * Hangs (kein Sandberg daneben) reichen die Seiten bis auf die Säule (`low`), innen und zum begehbaren Sand davor nur die
 * Fläche (Seiten ohne Höhe: der Hang läuft dort bis auf den Boden aus, kein Sockel)
 */
function quarterBoxes(f: Field, low: number): Box[] {
  const { s, x, y, c, berg, world } = f;
  const P = (i: number, j: number) => s[j * 3 + i]!;
  // zum begehbaren Sand davor läuft der Hang bis auf den Boden aus (daneben und dahinter bleibt die Kante, `groundAt`)
  const outside = (dx: number, dy: number) => !berg(dx, dy) && !(dy > 0 && walkable(world, x + dx, y + dy));
  return [0, 1].flatMap((j) =>
    [0, 1].map((i): Box => {
      const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
      const [z0, z1] = [Math.min(...q), Math.max(...q)];
      const open = outside(i ? 1 : -1, 0) || outside(0, j ? 1 : -1);
      const h = open ? Math.max(0, z1 - low) : 0;
      // Paare längs nach vorn (hinten, vorn), je links und rechts; relativ zur Ecke des Quaders (x, y, unten)
      const pts = [0, 0, q[0]! - z0, 0.5, 0, q[1]! - z0, 0, 0.5, q[3]! - z0, 0.5, 0.5, q[2]! - z0];
      // am Fuß, wo der Hang bis auf den Boden ausläuft, und gleich dahinter heller Sand, nur wenig schattiert (steil und
      // in 3D im Licht der Szene sonst ein dunkles Band, wieder ein Sockel)
      const t = hangTone(q[0]!, q[1]!, q[2]!, q[3]!, (z0 + z1) / 2 - c.h);
      const tone = C.bergHang[f.toe === undefined ? t : Math.max(t, HANG_MASS.toeTone[f.toe])]!;
      const r = band(pts, h, !!j && !berg(0, 1));
      return [x + i / 2, y + j / 2, z0 - h, 0.5, 0.5, z1 - z0 + h, C.berg[0], tone, f.see, HANG, r];
    }),
  );
}

/** Erstes Feld mit Kammlinie in der Spalte daneben (`dx` −1 links, 1 rechts): gleiche Reihe, sonst schräg dahinter, vorn */
const nextRidge = (world: BergWorld, x: number, y: number, dx: number) =>
  [0, -1, 1].find((dy) => ridgeOf(world, x + dx, y + dy));

/**
 * Wohin die Kammlinie bei (x, y) zur Seite `dx` weiterläuft: die Reihe (−1, 0, 1) des Nachbarn, wenn beide einander
 * wählen (`nextRidge`), sonst undefined (dann endet sie an der Kante in der Mitte des Felds)
 */
export function ridgeLink(world: BergWorld, x: number, y: number, dx: -1 | 1): number | undefined {
  const dy = nextRidge(world, x, y, dx);
  return dy !== undefined && nextRidge(world, x + dx, y + dy, -dx) === -dy ? dy : undefined;
}

/**
 * Mittellinie der Kammlinie im Feld (u, v je 0 … 1, von links nach rechts): von der Kante links durch die Mitte zur
 * Kante rechts; läuft sie schräg weiter, endet sie in der Ecke, die sie mit dem Nachbarn teilt (dort trifft sie seine)
 */
export function ridgePath(world: BergWorld, x: number, y: number): [number, number][] {
  const [l, r] = [ridgeLink(world, x, y, -1) ?? 0, ridgeLink(world, x, y, 1) ?? 0];
  return [0, 0.25, 0.5, 0.75, 1].map((u) => [u, u < 0.5 ? 0.5 + (l / 2) * (1 - 2 * u) : 0.5 + (r / 2) * (2 * u - 1)]);
}

/**
 * Höhe des Hangs an der Stelle (u, v) des Felds (x, y); v darf ein wenig in die Reihe davor oder dahinter reichen (dann
 * der Hang dort, wenn dort ein Sandberg ist, sonst der Rand des Felds)
 */
export function hangAt(world: BergWorld, x: number, y: number, u: number, v: number): number {
  const dy = Math.floor(v);
  const own = dy === 0 || !isBerg(world.cell(x, y + dy)) || world.realm(x, y + dy) !== 'sand';
  return own
    ? heightIn(duneSurface(world, x, y), u, Math.max(0, Math.min(1, v)))
    : heightIn(duneSurface(world, x, y + dy), u, v - dy);
}

/** Kammlinie längs `ridgePath`, flach auf dem Hang (die Ecken links und rechts je auf ihm) */
function ridgeBox(f: Field): Box {
  const { ridge, crestLift, crestThin } = HANG_MASS;
  const path = ridgePath(f.world, f.x, f.y);
  const vs = path.map(([, v]) => v);
  const [v0, v1] = [Math.min(...vs) - ridge / 2, Math.max(...vs) + ridge / 2];
  const pts = path.flatMap(([u, v]) =>
    [v - ridge / 2, v + ridge / 2].flatMap((w) => [u, w - v0, hangAt(f.world, f.x, f.y, u, w) + crestLift]),
  );
  const z0 = Math.min(...pts.filter((_, n) => n % 3 === 2));
  const rel = pts.map((v, n) => (n % 3 === 2 ? v - z0 : v));
  const z1 = Math.max(...rel.filter((_, n) => n % 3 === 2));
  return [f.x, f.y + v0, z0, 1, v1 - v0, z1 + crestThin, C.kamm, C.kamm, f.see, HANG, band(rel, crestThin)];
}

/** Ein Streifen des Saums von (u0, v0) bis (u1, v1) im Feld (0 … 1), längs in x oder y, knapp über dem Hang */
function lipStrip(f: Field, u0: number, v0: number, u1: number, v1: number, alongX: boolean): Box {
  const { lift, thin } = HANG_MASS;
  const z = (u: number, v: number) => heightIn(f.s, u, v) + lift - thin;
  const pts = [0, 0.5, 1].flatMap((t) => {
    const [u, v] = [u0 + (u1 - u0) * t, v0 + (v1 - v0) * t];
    return alongX ? [u, v0, z(u, v0), u, v1, z(u, v1)] : [u0, v, z(u0, v), u1, v, z(u1, v)];
  });
  const zs = pts.filter((_, k) => k % 3 === 2);
  const z0 = Math.min(...zs);
  const rel = pts.map((v, k) => (k % 3 === 2 ? v - z0 : v - (k % 3 ? v0 : u0)));
  const [w, d, h] = [u1 - u0, v1 - v0, Math.max(...zs) - z0 + thin];
  return [f.x + u0, f.y + v0, z0, w, d, h, f.dark[0], f.dark[1], f.see, HANG, band(rel, thin)];
}

/**
 * Saum am Fuß: oben an jeder Kante zu einem Feld, auf dem man steht, ein schmaler dunkler Streifen auf dem Hang; an einer
 * Ecke, die nur schräg an ein solches Feld grenzt, ein kleines Quadrat
 */
function lipBoxes(f: Field): Box[] {
  const { world, x, y } = f;
  const { lip } = HANG_MASS;
  const at = (dx: number, dy: number) => walkable(world, x + dx, y + dy);
  const [n, so, w, e] = [at(0, -1), at(0, 1), at(-1, 0), at(1, 0)];
  const out: Box[] = [];
  if (n) out.push(lipStrip(f, 0, 0, 1, lip, true));
  if (w) out.push(lipStrip(f, 0, 0, lip, 1, false));
  if (e) out.push(lipStrip(f, 1 - lip, 0, 1, 1, false));
  if (so) out.push(lipStrip(f, 0, 1 - lip, 1, 1, true));
  for (const [dx, dy] of CORNERS) {
    if (!at(dx, dy) || (dy < 0 ? n : so) || (dx < 0 ? w : e)) continue;
    const [u0, v0] = [dx < 0 ? 0 : 1 - lip, dy < 0 ? 0 : 1 - lip];
    out.push(lipStrip(f, u0, v0, u0 + lip, v0 + lip, true));
  }
  return out;
}

const CORNERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

/**
 * Quader eines Felds Sandberg bei (x, y) (ohne Zwischenspeicher): die Säule bis knapp unter den tiefsten Punkt des Hangs
 * (in 3D nur am Rand des Walls; am Fuß keine, dort läuft der Hang bis auf den Boden aus), darauf die vier Viertel des
 * Hangs (`quarterBoxes`), Kammlinie auf einem Kamm (`ridgeOf`), dunkler Saum am Fuß (`lipBoxes`)
 */
function build(world: BergWorld, c: Cell, x: number, y: number, view: DuneView): Box[] {
  const s = duneSurface(world, x, y);
  const low = Math.min(...s) - HANG_MASS.sink;
  const foot = atFoot(world, x, y);
  const dark = byPath(world, x, y) ? C.bergPfad : C.bergFuss;
  const berg = (dx: number, dy: number) => isBerg(world.cell(x + dx, y + dy)) && world.realm(x + dx, y + dy) === 'sand';
  const see = inFront(world, x, y) ? ('see' as const) : undefined;
  const f: Field = { world, c, x, y, s, see, dark, berg, toe: toeOf(world, x, y) };
  // die Säule: in 2D überall (sie deckt den Boden ihres Felds; 2D zeichnet die Reihen nur bis zum Rand des Erkundeten,
  // der Hang davor fehlt dort), in 3D nur am Rand des Walls (ein Nachbar ist kein Sandberg): innen deckt der Hang der
  // Nachbarn alles, und jede Fläche unter dem Hang kostete in 3D Füllrate (gemessen am Rand im Norden). Am Fuß reicht
  // der Hang bis auf den Boden, die Säule hätte keine Höhe
  const rim = !berg(-1, 0) || !berg(1, 0) || !berg(0, -1) || !berg(0, 1);
  const column: Box = [x, y, c.h, 1, 1, low - c.h, C.berg[0], C.berg[1], see, HANG];
  return [
    ...((rim || view === '2d') && low - c.h > HANG_MASS.sink ? [column] : []),
    ...quarterBoxes(f, low),
    ...(ridgeOf(world, x, y) ? [ridgeBox(f)] : []),
    ...(foot ? lipBoxes(f) : []),
  ];
}

/** Läuft der Hang des Sandbergs bei (x, y) bis auf den Boden aus (dann ein Fuß zur Kamera)? */
const runsOut = (world: BergWorld, x: number, y: number) => {
  const c = world.cell(x, y);
  return isBerg(c) && world.realm(x, y) === 'sand' && Math.min(...duneSurface(world, x, y)) < c.h + HANG_MASS.sink;
};

/** 0: der Hang des Sandbergs bei (x, y) läuft bis auf den Boden aus, 1: der des Felds davor (südlich), sonst undefined */
export function toeOf(world: BergWorld, x: number, y: number): 0 | 1 | undefined {
  return runsOut(world, x, y) ? 0 : runsOut(world, x, y + 1) ? 1 : undefined;
}

/** Für welche Ansicht: 2D mit einer Säule unter jedem Feld, 3D nur am Rand des Walls */
export type DuneView = '2d' | '3d';

const cache = new WeakMap<BergWorld, Map<string, readonly Box[]>>();

/**
 * Quader eines Felds Sandberg bei (x, y) für 2D und 3D (`view`; die Säulen innen nur in 2D, sonst gleich): Säule, die
 * vier Viertel des Hangs, Kammlinie, Saum; je Welt, Feld und Ansicht einmal gerechnet
 */
export function duneBoxes(world: BergWorld, c: Cell, x: number, y: number, view: DuneView = '2d'): readonly Box[] {
  let byField = cache.get(world);
  if (!byField) cache.set(world, (byField = new Map<string, readonly Box[]>()));
  const k = `${key(x, y)},${c.h},${c.note ?? ''},${view}`;
  let got = byField.get(k);
  if (!got) byField.set(k, (got = build(world, c, x, y, view)));
  return got;
}

/**
 * Sandfahnen: so viele Schweife je Fahne, Stufen der Bewegung und Takt, ab welcher Höhe ein Gipfel tief im Wall eine
 * trägt (Blöcke), ab welcher Höhe ein Buckel vorn am Wall, höchstens so viele Reihen hinter einem Feld der Wüste, auf dem
 * man steht (sonst läge sie im Querformat über dem Bildrand), so weit quer höher als jeder andere Buckel, wie weit um die
 * Figur gezeichnet, Größe der Blöcke beim Suchen der Gipfel; Maße eines Schweifs: Paare längs, Dicke
 */
export const PLUME = {
  bands: 3,
  stages: 16,
  stepMs: 200,
  min: 4,
  front: 2.4,
  rows: 3,
  apart: 2,
  near: 14,
  block: 16,
  pairs: 7,
  thin: 0.04,
} as const;

/**
 * Teile einer Sandfahne in Stufe `stage` (0 … `PLUME.stages` − 1): drei weiche Schweife, die einander überlappen und vom
 * Gipfel flach steigend mit dem Wind wehen, je ein glattes Stück (`Ribbon`), vorn breit und zur Spitze spitz zulaufend
 * und zur Kamera geneigt (unten Ocker, darüber heller Sand). Eine sanfte Welle läuft in kleinen Stufen an ihnen entlang (kein Sprung); höchstens
 * knapp zwei Felder lang und anderthalb Blöcke hoch. Gezeichnet als Schleier (`RideBody.sheer` mit `veil`, 2D und 3D
 * gleich): durchscheinend, kein fester Körper
 */
export function plumeParts(stage: number): Part[] {
  const phase = (2 * Math.PI * stage) / PLUME.stages;
  return Array.from({ length: PLUME.bands }, (_, j): Part => {
    const [len, wide, z0] = [1.5 - j * 0.2, 0.44 - j * 0.08, 0.15 + j * 0.1];
    const pts = Array.from({ length: PLUME.pairs }, (_, n) => {
      const t = n / (PLUME.pairs - 1);
      const wave = Math.sin(phase + t * 3 + j * 2) * t;
      const [f, r, z] = [-0.2 + t * len, (j - 1) * 0.1 + 0.12 * wave, z0 + t * 0.7 + 0.05 * wave];
      const half = (wide / 2) * (1 - t) ** 0.8;
      // zur Kamera (rechts, Süden) geneigt: so sieht man die Fläche des Schweifs, nicht nur seine Kante
      return [f, r - half, z + half * 0.6, f, r + half, z - half * 0.6];
    }).flat();
    const lo = [0, 1, 2].map((k) => Math.min(...pts.filter((_, i) => i % 3 === k)));
    const hi = [0, 1, 2].map((k) => Math.max(...pts.filter((_, i) => i % 3 === k)));
    const rel = pts.map((v, i) => v - lo[i % 3]!);
    const tone = C.fahne[j ? 1 : 0];
    return [
      lo[0]!,
      lo[1]!,
      lo[2]!,
      hi[0]! - lo[0]!,
      hi[1]! - lo[1]!,
      hi[2]! - lo[2]! + PLUME.thin,
      tone,
      tone,
      undefined,
      undefined,
      { pts: rel, h: PLUME.thin },
    ];
  });
}

/**
 * Liegt der Sandberg bei (x, y) vorn am Wall: höchstens `PLUME.rows` Reihen hinter einem Feld der Wüste, auf dem man
 * steht (in seiner Spalte nach Süden, zur Kamera hin)? Nur dort sieht man eine Fahne im Querformat vor den Sandbergen;
 * die Kämme weiter hinten liegen dort über dem Bildrand
 */
export function plumeFront(world: BergWorld, x: number, y: number): boolean {
  for (let s = 1; s <= PLUME.rows; s++)
    if (standOn(world.cell(x, y + s)) && world.realm(x, y + s) === 'sand') return true;
  return false;
}

/** Kann der Sandberg bei (x, y) als Buckel vorn am Wall eine Fahne tragen (`plumeFront`, ab `PLUME.front` hoch)? */
function bumpCandidate(world: BergWorld, x: number, y: number): boolean {
  const c = world.cell(x, y);
  return isBerg(c) && bergHeight(c) >= PLUME.front && plumeFront(world, x, y);
}

const peakCache = new WeakMap<BergWorld, Map<string, readonly (readonly [number, number])[]>>();

/** Ist der Sandberg bei (x, y) ein Gipfel tief im Wall: ab `PLUME.min` hoch und höher als alles in 3 Feldern? */
function deepPeak(world: BergWorld, x: number, y: number): boolean {
  const c = world.cell(x, y);
  if (!isBerg(c) || bergHeight(c) < PLUME.min) return false;
  const top = topOf(c)!;
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      if (!dx && !dy) continue;
      const t = topOf(world.cell(x + dx, y + dy));
      if (t !== undefined && (t > top || (t === top && (dy < 0 || (!dy && dx < 0))))) return false;
    }
  return true;
}

/**
 * Ist der Sandberg bei (x, y) ein Buckel vorn am Wall mit Fahne: ein Kandidat (`bumpCandidate`), höher als jeder andere
 * bis `PLUME.apart` Felder quer und zwei Reihen nach vorn und hinten? Ein Gipfel tief im Wall in 3 Feldern lässt ihm die
 * Fahne (`plumeAt`): Dessen Fahne läge im Querformat über dem Bildrand
 */
function frontBump(world: BergWorld, x: number, y: number): boolean {
  if (!bumpCandidate(world, x, y)) return false;
  const top = topOf(world.cell(x, y))!;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -PLUME.apart; dx <= PLUME.apart; dx++) {
      if ((!dx && !dy) || !bumpCandidate(world, x + dx, y + dy)) continue;
      const t = topOf(world.cell(x + dx, y + dy))!;
      if (t > top || (t === top && (dy < 0 || (!dy && dx < 0)))) return false;
    }
  return true;
}

/** Liegt höchstens 3 Felder um (x, y) ein Buckel vorn am Wall mit Fahne (`frontBump`)? */
function bumpNear(world: BergWorld, x: number, y: number): boolean {
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) <= 3 && frontBump(world, x + dx, y + dy)) return true;
  return false;
}

/**
 * Trägt der Sandberg bei (x, y) eine Fahne: ein Buckel vorn am Wall (zu sehen im Querformat vor den Sandbergen) oder
 * ein Gipfel tief im Wall ohne solchen Buckel in 3 Feldern (zu sehen an den Seitenwänden und im Hochformat)?
 */
const plumeAt = (world: BergWorld, x: number, y: number) =>
  frontBump(world, x, y) || (deepPeak(world, x, y) && !bumpNear(world, x, y));

/** Gipfel mit Fahne im Block (bx, by) (je `PLUME.block` Felder), je Welt einmal gesucht */
export function plumePeaks(world: BergWorld, bx: number, by: number): readonly (readonly [number, number])[] {
  let byBlock = peakCache.get(world);
  if (!byBlock) peakCache.set(world, (byBlock = new Map<string, readonly (readonly [number, number])[]>()));
  const k = key(bx, by);
  let got = byBlock.get(k);
  if (!got) {
    const out: [number, number][] = [];
    for (let y = by * PLUME.block; y < (by + 1) * PLUME.block; y++)
      for (let x = bx * PLUME.block; x < (bx + 1) * PLUME.block; x++) if (plumeAt(world, x, y)) out.push([x, y]);
    byBlock.set(k, (got = out));
  }
  return got;
}

/**
 * Sandfahnen auf den Gipfeln um die Figur bei (px, py) (höchstens `PLUME.near` Felder weit) als Körper: je Gipfel eine,
 * oben auf ihm; jede in ihrer eigenen Stufe (nie alle im Gleichschritt), bei reduzierter Bewegung und „Kamera bewegen:
 * aus“ still
 */
export function plumeBodies(world: BergWorld, px: number, py: number, at: RideAt): RideBody[] {
  const still = at.reduced || !!at.calm;
  const tick = Math.floor(at.now / PLUME.stepMs);
  return peaksNear(world, px, py).map(([x, y]): RideBody => {
    const off = hash(217, x, y, 13) % PLUME.stages;
    const s = still ? off : (tick + off) % PLUME.stages;
    return {
      id: `sand:fahne:${x},${y}`,
      key: `sand:fahne:${s}`,
      x,
      y,
      z: topOf(world.cell(x, y))! - 0.1, // ein Gipfel ist ein Sandberg
      dir: 'e',
      parts: plumeParts(s),
      foot: 0,
      sheer: true, // durchscheinend, ein Schleier …
      veil: true, // … etwas deckender, so sieht man ihn auch vor dem hellen Hang
    };
  });
}

/** Gipfel mit Fahne höchstens `PLUME.near` Felder um (px, py) */
function peaksNear(world: BergWorld, px: number, py: number): (readonly [number, number])[] {
  const [b0, b1] = [Math.floor((px - PLUME.near) / PLUME.block), Math.floor((px + PLUME.near) / PLUME.block)];
  const [c0, c1] = [Math.floor((py - PLUME.near) / PLUME.block), Math.floor((py + PLUME.near) / PLUME.block)];
  const out: (readonly [number, number])[] = [];
  for (let by = c0; by <= c1; by++)
    for (let bx = b0; bx <= b1; bx++)
      out.push(...plumePeaks(world, bx, by).filter(([x, y]) => Math.hypot(x - px, y - py) <= PLUME.near));
  return out;
}
