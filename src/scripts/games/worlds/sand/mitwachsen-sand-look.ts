// Aussehen der Dinge der Wüstenwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). Seit
// Aufgabe 2b (#217) die Sandberge am Rand als runde Dünen (mitwachsen-sand-berg-look.ts). Seit Aufgabe 11 die große
// Pyramide und die Feuerschalen (mitwachsen-sand-pyramide-look.ts, mitwachsen-sand-feuer-look.ts); dazu der Sandsteinfelsen
// (seit Review B rund und geschichtet). Sand, Wege, Pflaster und
// Wasser zeichnet der Kern wie überall (Atlas). Jedes Ding bleibt in seinem Feld; nichts ist rot, nichts golden (Gold
// nur für Aktion). Seit Aufgabe 11c der Eingang der Pyramide mit Treppe, Statuen und goldener Platte
// (mitwachsen-sand-eingang-look.ts). Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { Fine } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { duneBoxes, type BergWorld, type DuneView } from './mitwachsen-sand-berg-look';
import { pyramidBoxes3d } from './mitwachsen-sand-pyramide-look';
import { bowlBoxes } from './mitwachsen-sand-feuer-look';
import { roundQuads } from './mitwachsen-sand-rund';
import { hash } from '../../../../lib/games/rng';

const STEIN: Fine = {};
const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * Maße des Sandsteinfelsens (#217 Review B, „Felsen ohne Kisten“): Halbmesser der untersten Schicht (Felder), so viel
 * schmaler je Schicht darüber, Höhen der Schichten von unten (Blöcke; ein Feld mit höchstens einem Nachbarn im Felsen
 * trägt nur die unteren zwei), so weit (Felder) weicht die Mitte einer Schicht höchstens von der Mitte des Felds ab
 */
export const ROCK = { r: 0.47, narrow: 0.09, layers: [0.5, 0.42, 0.36], wobble: 0.04 } as const;

/** So viele Schichten trägt der Felsen auf dem Feld (x, y): drei, wo er dicht ist (zwei Nachbarn im Felsen oder mehr) */
const layersOf = (world: BergWorld, x: number, y: number) =>
  FOUR.filter(([dx, dy]) => world.cell(x + dx, y + dy).deco === 'sandfels').length >= 2 ? 3 : 2;

/**
 * Sandsteinfelsen (seit #217 Review B rund und geschichtet statt aus Kisten): je Feld zwei oder drei runde Schichten
 * übereinander (je drei Quader über Kreuz, ein Zwölfeck, `roundQuads`), jede etwas schmaler und leicht versetzt, die
 * Seiten im Wechsel dunkler Sandstein und helles Band; wo der Felsen dichter ist, höher. Zu einem Nachbarn im Felsen
 * reicht eine Schicht, die auch er trägt, bis an die Kante des Felds: So ist der Felsen ein Stück, außen rund
 */
function rockBoxes(c: Cell, x: number, y: number, world: BergWorld): Box[] {
  const layers = ROCK.layers.slice(0, layersOf(world, x, y));
  let z = c.h;
  return layers.flatMap((h, k) => {
    const n = hash(217, x, y, 31 + k);
    const [ox, oy] = [(((n % 9) - 4) / 4) * ROCK.wobble, ((((n >>> 4) % 9) - 4) / 4) * ROCK.wobble];
    const [side, top] = k % 2 ? C.rockBand : C.rock;
    const [cx, cy, z0] = [x + 0.5 + ox, y + 0.5 + oy, z];
    z += h;
    const quads = roundQuads(ROCK.r - k * ROCK.narrow);
    const a = Math.max(...quads.map(([p]) => p)); // halbe Breite der breitesten Quader
    const round = quads.map(([p, q]): Box => [cx - p, cy - q, z0, 2 * p, 2 * q, h, side, top, undefined, STEIN]);
    const bridges = FOUR.filter(
      ([dx, dy]) => world.cell(x + dx, y + dy).deco === 'sandfels' && layersOf(world, x + dx, y + dy) > k,
    ).map(([dx, dy]): Box => {
      const [x0, x1] = dx ? (dx > 0 ? [cx, x + 1] : [x, cx]) : [cx - a, cx + a];
      const [y0, y1] = dy ? (dy > 0 ? [cy, y + 1] : [y, cy]) : [cy - a, cy + a];
      return [x0, y0, z0, x1 - x0, y1 - y0, h, side, top, undefined, STEIN];
    });
    return [...round, ...bridges];
  });
}

const LOOKS: Partial<
  Record<Deco, (c: Cell, x: number, y: number, world: BergWorld, view: DuneView) => readonly Box[]>
> = {
  sandberg: (c, x, y, world, view) => duneBoxes(world, c, x, y, view),
  // die große Pyramide (Aufgabe 11): in 3D in wenigen großen Platten; 2D zeichnet sie je Reihe als großes Ding (`View2D.wide`)
  pyramide: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
  feuerschale: (c, x, y) => bowlBoxes(c, x, y), // Säule und Bronzeschale (Aufgabe 11); Feuer und Rand als Körper
  // Pyramidenplatte und Eingang (Aufgabe 11c): Treppe, Absatz, Sockel und Statuen, Platte; in 3D je Feld ihrer Mitte, 2D
  // zeichnet sie mit der Pyramide je Reihe (mitwachsen-sand-eingang-look.ts)
  pyramidentreppe: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
  pyramidenplatte: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
  katzensockel: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
  sandfels: (c, x, y, world) => rockBoxes(c, x, y, world),
};

/** Die Deko-Arten, die nur die Wüste zeichnet */
export const SAND_DECOS = Object.keys(LOOKS) as Deco[];

/**
 * Dinge der Wüste je Deko-Art in der Welt `world` (die Sandberge fragen ihre Nachbarn; in 3D ohne die Säulen innen im
 * Wall, `DuneView`), sonst null
 */
export function sandBoxes(
  world: BergWorld,
  c: Cell,
  x: number,
  y: number,
  view: DuneView = '2d',
): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y, world, view)) || null;
}
