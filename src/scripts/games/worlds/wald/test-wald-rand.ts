/**
 * Testhilfe: die Stellen, an denen der Browser-Test „Spiel: Rand der Wald-Welt sichtbar und freundlich, ohne Fehler“
 * (e2e/smoke.spec.ts) misst, und dieselbe Suche für seinen Regressionsfall in mitwachsen-wald-wetter.test.ts (#239).
 * Eine einzige Quelle: Der Browser-Test holt die Felder um die Figur aus der Seite (`gridOf`) und sucht hier, so können
 * die beiden nicht auseinanderlaufen. Nur Tests importieren sie (dependency-cruiser, `no-test-in-production`).
 */
import { fleckNear } from './mitwachsen-wald-wetter-look';

/** Was die Suche von einem Feld wissen muss */
export type RandCell = {
  ground: string;
  solid: boolean;
  deco: string | null;
  trail?: boolean;
  garden?: boolean;
  h: number;
};

/** Was die Suche von der Welt wissen muss (eine echte `World` oder ein Ausschnitt aus der Seite, `gridOf`) */
export type RandWorld = {
  seed: number;
  cell(x: number, y: number): RandCell;
  realm(x: number, y: number): string;
  /** das Waldbett (`homes.wald.bed`) */
  bed: readonly [number, number];
};

/** Ein Feld Waldboden mit Tannendickicht dahinter (Norden), freiem Waldboden davor */
export type Rim = { x: number; y: number; h: number };
/** Ein Feld Ringweg mitten im Weg und ein Feld Waldboden zwei bis vier Reihen dahinter */
export type Ring = { x: number; y: number; h: number; floor: { y: number; h: number } };

/** So weit (Felder quer und längs) sucht der Test um die Figur */
export const RAND_REACH = 90;
/** So weit über die Suche hinaus schaut eine Stelle auf ihre Nachbarn (Ringweg ± 4 Reihen, Flecken ± 2, Bett) */
export const RAND_MARGIN = 6;
/**
 * Halbe Kante der Messung (Felder quer und längs) für `fleckNear`: 0,2 quer; längs ist das Quadrat im Bild gleich hoch,
 * das sind in 2D und 3D höchstens 0,3 Felder; dazu je 0,05 für das Runden auf Bildpunkte
 */
export const RAND_HALF = [0.25, 0.35] as const;

/**
 * Die Messstellen im Fenster ± `RAND_REACH` um (cx, cy), in der Reihenfolge der Suche (Reihe für Reihe); der Test nimmt
 * je die erste. Ein Ringweg zählt nur, wenn
 * - er 3 × 3 Weg ohne Ding ist und die vier Reihen davor (dort steht die Figur) nichts Festes oder Hohes tragen,
 * - zwei bis vier Reihen dahinter Waldboden liegt (dort fällt dasselbe Licht) und nichts Hohes ihn verdeckt oder
 *   beschattet: In seiner Reihe, den Reihen bis zum Weg und den zwei Reihen hinter ihm, je ein Feld daneben, steht
 *   kein Ding und nichts Festes, und er liegt nicht bis zwei Reihen am Waldbett (#239: Seed 2979050358 wählte den Boden
 *   direkt hinter dem Klangholz-Tor, Schild und Schatten des Balkens lagen im gemessenen Quadrat),
 * - kein Sonnenfleck je auf ihn oder auf den Boden leuchten kann (`lit`, sonst `fleckNear`; #199: Seed 3705412249).
 * Ein Rand zählt nur, wenn auf seinen drei gemessenen Feldern davor kein Fleck leuchten kann. `lit` ersetzt nur der
 * Regressionsfall #239 (die alte Regel).
 */
export function randSpots(
  w: RandWorld,
  cx: number,
  cy: number,
  lit: (x: number, y: number) => boolean = (x, y) => fleckNear(w, x, y, RAND_HALF),
): { rims: Rim[]; rings: Ring[] } {
  const floor = (x: number, y: number) => {
    const c = w.cell(x, y);
    return !c.solid && !c.deco && !c.trail && !c.garden && c.ground === 'grass' && w.realm(x, y) === 'wald';
  };
  const free = (x: number, y: number) => {
    const c = w.cell(x, y);
    return !c.solid && !c.deco;
  };
  const dark = (x: number, y: number) => !lit(x, y);
  const [bx, by] = w.bed;
  const rims: Rim[] = [];
  const rings: Ring[] = [];
  for (let y = cy - RAND_REACH; y <= cy + RAND_REACH; y++)
    for (let x = cx - RAND_REACH; x <= cx + RAND_REACH; x++) {
      const c = w.cell(x, y);
      const around = [-1, 0, 1].flatMap((d) => [w.cell(x + d, y - 1), w.cell(x + d, y + 1)]);
      // ohne Ding darauf (auf dem Westbogen liegen seit Aufgabe 5 die Baumscheiben des Zahlenpfads) und ohne etwas
      // Festes oder Hohes zwischen ihm und der Kamera
      const open = [1, 2, 3, 4].every((k) => [-1, 0, 1].every((d) => free(x + d, y + k)));
      const side = [2, 3, 4].find((k) => {
        const fy = y - k;
        if (!floor(x, fy)) return false;
        if (Math.abs(fy - by) <= 2 && Math.abs(x - bx) <= 4) return false;
        for (let ry = fy - 2; ry <= y - 2; ry++) if (![-1, 0, 1].every((d) => free(x + d, ry))) return false;
        return true;
      });
      if (
        open &&
        side !== undefined &&
        c.trail &&
        !c.deco &&
        w.realm(x, y) === 'wald' &&
        around.every((n) => n.trail && !n.deco) &&
        dark(x, y) &&
        dark(x, y - side)
      )
        rings.push({ x, y, h: c.h, floor: { y: y - side, h: w.cell(x, y - side).h } });
      if (!floor(x, y) || w.cell(x, y - 1).deco !== 'dickicht') continue;
      if (
        [1, 2, 3].every((k) => floor(x, y + k)) &&
        floor(x - 1, y + 1) &&
        floor(x + 1, y + 1) &&
        [-1, 0, 1].every((dx) => dark(x + dx, y + 1))
      )
        rims.push({ x, y, h: c.h });
    }
  return { rims, rings };
}

/** Ein Ausschnitt der Welt als flache Liste (aus der Seite geholt), Reihe für Reihe ab (x0, y0) */
export type RandGrid = {
  seed: number;
  bed: [number, number];
  x0: number;
  y0: number;
  size: number;
  cells: [ground: string, solid: 0 | 1, deco: string | null, trail: 0 | 1, garden: 0 | 1, h: number, realm: string][];
};

/** Eine `RandWorld` aus einem Ausschnitt; außerhalb liegt Wasser (zählt nie) */
export function gridOf(g: RandGrid): RandWorld {
  const at = (x: number, y: number) => {
    const [i, j] = [x - g.x0, y - g.y0];
    return i < 0 || j < 0 || i >= g.size || j >= g.size ? undefined : g.cells[j * g.size + i];
  };
  return {
    seed: g.seed,
    bed: g.bed,
    cell: (x, y) => {
      const c = at(x, y);
      if (!c) return { ground: 'water', solid: true, deco: null, h: NaN };
      return { ground: c[0], solid: c[1] === 1, deco: c[2], trail: c[3] === 1, garden: c[4] === 1, h: c[5] };
    },
    realm: (x, y) => at(x, y)?.[6] ?? 'none',
  };
}
