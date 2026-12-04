// Aussehen des Zuhauses im Dampftal der Lava-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“; Aufgabe 2
// des Plans docs/games/lavawelt.md, #96): Kürbisse im Kürbisbeet auf warmer Vulkanerde (voll oder gepflückt),
// Futterkrippe aus Basalt (leer oder mit Kürbissen), Warmquelle mit lauwarmem Wasser und einem kleinen weißen
// Dampfwölkchen, runde Steinschale (leer oder voll), das Säulendach (Rückwand aus Basaltsäulen, ihre Mitte trägt das
// schräge Steinvordach auf zwei Säulen vorn) und Pünktchens warmer Stein. Alles rund und freundlich, nichts Rotes, nichts
// glüht offen (kein `halo`): Orange sind nur die Kürbisse, der warme Stein ist oben nur gedämpft warm. Fein: Stein ohne
// Muster wie der Klangstein, Kürbisse in Lack, Blätter als Blatt. Rein (ohne DOM und Three.js), Teil des Welt-Pakets der
// Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { Fine } from '../../../../lib/games/front';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { Realms } from '../../mitwachsen-home';
import type { Box } from '../../mitwachsen-view';

const STEIN: Fine = {},
  LACK: Fine = { skin: 'lack' },
  BLATT: Fine = { skin: 'blatt' };
/** Dicke der Plättchen vorn auf einer Fläche (Glanz, Fuge) */
const PLATE = 0.005;
/** Höhe des Steinvordachs über dem Boden des Säulendachs (hinten; nach vorn sinkt es um `ROOF_TILT`) */
export const ROOF_H = 1.9;
const ROOF_TILT = 0.2;
/** Höhe der Basaltsäulen der Rückwand (je Feld wechselnd, wie Orgelpfeifen) */
const WALL_H = [1.05, 1.25, 1.15] as const;

/** Ein Quader mit Muster und Art */
const q = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [side, top]: readonly [string, string],
  fine?: Fine,
  kind?: 'see',
): Box => [x, y, z, w, d, h, side, top, kind, fine];
const flat = (c: string) => [c, c] as const;
/** Dampf der Warmquelle: dasselbe Weiß wie der Dampf von Wetter und Licht (Aufgabe 9) */
const STEAM = [C.steam.shade, C.steam.white] as const;

/**
 * Kürbis im Kürbisbeet: warme Vulkanerde, zwei Blätter, und solange er nicht gepflückt ist (`full`) ein runder oranger
 * Kürbis (Bauch mit zwei Backen, Stiel, Glanz); gepflückt nur eine kleine grüne Knospe, bis er nachwächst
 */
export function pumpkinBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.06, y + 0.06, h, 0.88, 0.88, 0.04, C.soil),
    q(x + 0.08, y + 0.66, h + 0.04, 0.24, 0.2, 0.03, C.stalk, BLATT),
    q(x + 0.66, y + 0.12, h + 0.04, 0.24, 0.2, 0.03, C.stalk, BLATT),
  ];
  if (!full) return [...out, q(x + 0.44, y + 0.44, h + 0.04, 0.12, 0.12, 0.06, C.stalk, BLATT)];
  return [
    ...out,
    q(x + 0.28, y + 0.28, h + 0.04, 0.44, 0.42, 0.3, C.pumpkin, LACK), // Bauch
    q(x + 0.2, y + 0.33, h + 0.06, 0.08, 0.32, 0.22, C.pumpkin, LACK), // Backe links
    q(x + 0.72, y + 0.33, h + 0.06, 0.08, 0.32, 0.22, C.pumpkin, LACK), // Backe rechts
    q(x + 0.47, y + 0.46, h + 0.34, 0.06, 0.06, 0.08, C.stalk), // Stiel
    q(x + 0.36, y + 0.7, h + 0.2, 0.1, PLATE, 0.06, flat(C.shine)), // Glanz vorn
  ];
}

/** Futterkrippe aus Basalt auf zwei Füßen: leer sieht man ihren dunklen Boden, gefüllt (`full`) liegen drei Kürbisse darin */
export function cribBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.14, y + 0.3, h, 0.12, 0.4, 0.1, C.basalt, STEIN),
    q(x + 0.74, y + 0.3, h, 0.12, 0.4, 0.1, C.basalt, STEIN),
    q(x + 0.08, y + 0.22, h + 0.1, 0.84, 0.56, 0.26, C.basalt, STEIN),
    q(x + 0.08, y + 0.78, h + 0.24, 0.84, PLATE, 0.02, flat(C.seam)), // Fuge vorn
  ];
  if (!full) return [...out, q(x + 0.16, y + 0.3, h + 0.36, 0.68, 0.4, 0.01, flat(C.seam))];
  return [
    ...out,
    q(x + 0.16, y + 0.32, h + 0.36, 0.2, 0.18, 0.14, C.pumpkin, LACK),
    q(x + 0.4, y + 0.36, h + 0.36, 0.2, 0.2, 0.17, C.pumpkin, LACK),
    q(x + 0.64, y + 0.32, h + 0.36, 0.2, 0.18, 0.14, C.pumpkin, LACK),
  ];
}

/**
 * Warmquelle: ein kleiner runder Brunnen aus Basalt mit lauwarmem Wasser, hinten ein Speistein, darüber zwei kleine weiße
 * Dampfwölkchen (nur Bild, nie über das ganze Bild). Man läuft hinein und füllt den Eimer (mitwachsen-chores.ts)
 */
export function springBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  return [
    q(x + 0.12, y + 0.14, h, 0.76, 0.74, 0.22, C.basalt, STEIN), // runder Rand
    q(x + 0.2, y + 0.22, h + 0.22, 0.6, 0.58, 0.012, C.water), // Wasser
    q(x + 0.28, y + 0.34, h + 0.232, 0.2, 0.04, PLATE, flat(C.shine)), // Glanz
    q(x + 0.38, y + 0.06, h, 0.24, 0.08, 0.38, C.basalt, STEIN), // Speistein hinten
    q(x + 0.36, y + 0.44, h + 0.4, 0.18, 0.14, 0.1, STEAM), // Dampfwölkchen
    q(x + 0.46, y + 0.48, h + 0.56, 0.12, 0.1, 0.08, STEAM),
  ];
}

/** Runde Steinschale auf kurzem Fuß: leer ihr dunkler Boden, gefüllt (`full`) lauwarmes Wasser mit Glanz */
export function bowlBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.3, y + 0.36, h, 0.4, 0.3, 0.08, C.basalt, STEIN), // Fuß
    q(x + 0.14, y + 0.24, h + 0.08, 0.72, 0.52, 0.22, C.basalt, STEIN),
    q(x + 0.14, y + 0.76, h + 0.24, 0.72, PLATE, 0.04, flat(C.shine)), // heller Rand vorn
  ];
  if (!full) return [...out, q(x + 0.2, y + 0.3, h + 0.3, 0.6, 0.4, 0.01, flat(C.seam))];
  return [
    ...out,
    q(x + 0.2, y + 0.3, h + 0.3, 0.6, 0.4, 0.015, C.water),
    q(x + 0.3, y + 0.38, h + 0.315, 0.2, 0.04, PLATE, flat(C.shine)), // Glanz auf dem Wasser
  ];
}

/**
 * Säulendach am Lava-Bett: Jedes Feld der Rückwand sind zwei Basaltsäulen wie Orgelpfeifen; ihre Mitte (`shelterStem`)
 * trägt dazu das Steinvordach über dem ganzen Unterstand, vier Platten von hinten nach vorn, die schräg nach vorn sinken
 * (durchsichtig, solange die Figur zu Hause ist: `see`), vorn auf zwei runden Säulen. Darunter liegt trockener Sand
 */
export function roofBoxes(world: Realms, c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const tall = WALL_H[((x % 3) + 3) % 3]!;
  const out: Box[] = [
    q(x + 0.04, y + 0.5, h, 0.44, 0.44, tall, C.basalt, STEIN),
    q(x + 0.52, y + 0.52, h, 0.44, 0.42, tall - 0.12, C.basalt, STEIN),
  ];
  const home = world.homes.lava;
  if (x !== home.shelterStem[0] || y !== home.shelterStem[1]) return out;
  const { x0, x1, y1 } = home.shelter;
  const [left, wide] = [x0 - 0.1, x1 - x0 + 1.2];
  const slabs = 4;
  const depth = (y1 + 1 - (y + 0.5)) / slabs;
  for (let i = 0; i < slabs; i++) {
    const shade = i % 2 ? C.basalt : ([C.basalt[1], C.basalt[1]] as const);
    out.push(
      q(left, y + 0.5 + i * depth, h + ROOF_H - (i * ROOF_TILT) / slabs, wide, depth, 0.16, shade, STEIN, 'see'),
    );
  }
  const front = ROOF_H - ROOF_TILT * ((slabs - 1) / slabs);
  for (const px of [x0 + 0.05, x1 + 0.7])
    out.push(
      q(px, y1 + 0.66, h, 0.26, 0.26, front, C.basalt, STEIN),
      q(px - 0.04, y1 + 0.62, h, 0.34, 0.34, 0.1, flat(C.seam), STEIN), // Fuß
    );
  return out;
}

/**
 * Pünktchens warmer Stein neben dem Bett (der Platz des Gasts): flach und rund wie ein Kissen aus Stein, oben ein
 * gedämpft warmer Fleck. Er glüht nie offen; Pünktchen selbst bringt Aufgabe 5
 */
export function warmStoneBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [dark, warm] = C.warm;
  return [
    q(x + 0.16, y + 0.2, h, 0.68, 0.6, 0.14, [dark, dark], STEIN),
    q(x + 0.24, y + 0.26, h + 0.14, 0.52, 0.48, 0.06, [dark, warm], STEIN),
  ];
}

/**
 * Ein Ding des Zuhauses der Lava-Welt als Quader (null: keins von hier); `marked`: das Feld steht in `picked` (Krippe oder
 * Schale gerade gefüllt, Kürbis gepflückt)
 */
export function homeBoxes(world: Realms, c: Cell, x: number, y: number, marked = false): readonly Box[] | null {
  switch (c.deco) {
    case 'pumpkin':
      return pumpkinBoxes(c, x, y, !marked);
    case 'basaltcrib':
      return cribBoxes(c, x, y, marked);
    case 'warmspring':
      return springBoxes(c, x, y);
    case 'stonebowl':
      return bowlBoxes(c, x, y, marked);
    case 'pillarroof':
      return roofBoxes(world, c, x, y);
    case 'warmstone':
      return warmStoneBoxes(c, x, y);
    default:
      return null;
  }
}
