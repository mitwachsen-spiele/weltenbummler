// Aussehen der Dinge der Wolkenwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“): Wolkentrog und
// Wolkenschale in Lack (leer oder voll), das Gieß-Wölkchen mit Gesicht über seiner Pfütze, das Regenbogendach am
// Wolkenbett (Rückwand aus Wolkenbausch, Pfosten aus Holz, Dach als Bogen in den sechs Bändern von `RAINBOW_SOFT`), der
// Wolkenklee auf der Wiese und die Regenbogenbüsche der Blütenwolke (Beeren in den sechs Bändern, dazwischen Glitzer),
// seit U5 (#49) die Füllung: Wolkenblumen, Sternstaub, Sternlaternen; seit U7 (#51) die Wolkentürmchen.
// Fein: Lack, Holz, Blatt, Wolken mit dem Muster `schnee`; Leuchten (`halo`) nur am kompakten Glitzer der Beeren, in
// Vanille, und kein Aktionsgold (Plan, Teil B). Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wolkenwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import type { Fine } from '../../../../lib/games/front';
import { WOLKEN_COLORS as C } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { Realms } from '../../mitwachsen-home';
import type { Box } from '../../mitwachsen-view';

const LACK: Fine = { skin: 'lack' },
  HOLZ: Fine = { skin: 'holz' },
  BLATT: Fine = { skin: 'blatt' },
  WOLKE: Fine = { skin: 'schnee' };
/** Dicke der Plättchen vorn auf einer Fläche (Glanz, Augen) */
const PLATE = 0.005;
/** Höhe des Regenbogendachs über der Wiese und der Rückwand aus Wolkenbausch */
export const ROOF_H = 1.9;
const WALL_H = 0.9;
/** Gesicht des Gieß-Wölkchens */
const EYE = '#2b3a52';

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

/**
 * Wolkentrog (rosa Lack) und Wolkenschale (hellblauer Lack) am Wolkenbett, leer oder voll (`full`: gerade gefüllt, die
 * Tiere fressen und trinken, bis sie nach `REGROW` Takten wieder leer sind, mitwachsen-chores.ts): voll liegen Beeren im
 * Trog bzw. steht Wasser in der Schale, leer sieht man den hellen Boden; seitlich ein kleiner Wolkenbausch
 */
export function bowlBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const h = c.h;
  if (c.deco === 'cloudtrough') {
    const out: Box[] = [
      q(x + 0.1, y + 0.22, h, 0.8, 0.56, 0.3, C.trough, LACK),
      q(x + 0.1, y + 0.78, h + 0.24, 0.8, PLATE, 0.04, [C.shine, C.shine]), // Glanz am Rand vorn
      q(x - 0.02, y + 0.5, h, 0.12, 0.3, 0.18, C.cloud, WOLKE), // Wolkenbausch links
    ];
    if (!full) return [...out, q(x + 0.18, y + 0.3, h + 0.3, 0.64, 0.4, 0.01, [C.shade, C.shade])];
    return [
      ...out,
      q(x + 0.2, y + 0.32, h + 0.3, 0.16, 0.14, 0.12, C.berries, LACK),
      q(x + 0.42, y + 0.38, h + 0.3, 0.16, 0.14, 0.16, C.berries, LACK),
      q(x + 0.62, y + 0.32, h + 0.3, 0.16, 0.14, 0.12, C.berries, LACK),
      q(x + 0.32, y + 0.5, h + 0.3, 0.14, 0.12, 0.1, C.berries, LACK),
    ];
  }
  const out: Box[] = [
    q(x + 0.3, y + 0.36, h, 0.4, 0.3, 0.08, C.bowl, LACK), // Fuß
    q(x + 0.14, y + 0.24, h + 0.08, 0.72, 0.52, 0.24, C.bowl, LACK),
    q(x + 0.14, y + 0.76, h + 0.26, 0.72, PLATE, 0.04, [C.shine, C.shine]),
    q(x + 0.86, y + 0.5, h, 0.14, 0.28, 0.16, C.cloud, WOLKE), // Wolkenbausch rechts
  ];
  if (!full) return [...out, q(x + 0.2, y + 0.3, h + 0.32, 0.6, 0.4, 0.01, [C.shade, C.shade])];
  return [
    ...out,
    q(x + 0.2, y + 0.3, h + 0.32, 0.6, 0.4, 0.015, C.water),
    q(x + 0.3, y + 0.38, h + 0.335, 0.2, 0.04, PLATE, [C.shine, C.shine]), // Glanz auf dem Wasser
  ];
}

/**
 * Gieß-Wölkchen: eine kleine Wolke mit zwei Augen und rosa Bäckchen schwebt über ihrer Pfütze und tröpfelt hinein. Man
 * läuft hinein und füllt den Eimer (mitwachsen-chores.ts). Die Pfütze liegt flach, die Wolke schwebt (kein Fuß)
 */
export function rainBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const top = h + 1.0;
  const face = y + 0.7; // Vorderseite der Wolke
  return [
    q(x + 0.08, y + 0.16, h, 0.84, 0.68, 0.02, C.water),
    q(x + 0.2, y + 0.3, h + 0.02, 0.24, 0.06, PLATE, [C.shine, C.shine]),
    q(x + 0.32, y + 0.5, h + 0.62, 0.04, 0.04, 0.12, C.water), // Tropfen
    q(x + 0.56, y + 0.44, h + 0.32, 0.04, 0.04, 0.12, C.water),
    q(x + 0.44, y + 0.56, h + 0.12, 0.04, 0.04, 0.1, C.water),
    q(x + 0.1, y + 0.3, top, 0.8, 0.4, 0.26, C.cloud, WOLKE),
    q(x + 0.24, y + 0.34, top + 0.26, 0.34, 0.32, 0.16, C.cloud, WOLKE),
    q(x + 0.54, y + 0.38, top + 0.26, 0.26, 0.26, 0.1, C.cloud, WOLKE),
    q(x + 0.36, face, top + 0.12, 0.05, PLATE, 0.06, [EYE, EYE]),
    q(x + 0.58, face, top + 0.12, 0.05, PLATE, 0.06, [EYE, EYE]),
    q(x + 0.27, face, top + 0.06, 0.07, PLATE, 0.04, [C.berries[1], C.berries[1]]), // Bäckchen
    q(x + 0.65, face, top + 0.06, 0.07, PLATE, 0.04, [C.berries[1], C.berries[1]]),
  ];
}

/**
 * Regenbogendach am Wolkenbett: Jedes Feld der Rückwand ist ein Wolkenbausch; ihre Mitte (`shelterStem`) trägt dazu das
 * Dach über dem ganzen Unterstand, sechs Bänder von hinten nach vorn in den Farben von `RAINBOW_SOFT`, zur Mitte hin
 * gewölbt (durchsichtig, solange die Figur zu Hause ist: `see`), und vorn zwei Pfosten aus Holz
 */
export function roofBoxes(world: Realms, c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x, y + 0.5, h, 1, 0.5, WALL_H, C.cloud, WOLKE),
    q(x + 0.2, y + 0.55, h + WALL_H, 0.6, 0.4, 0.14, C.cloud, WOLKE),
  ];
  const home = world.homes.wolken;
  if (x !== home.shelterStem[0] || y !== home.shelterStem[1]) return out;
  const { x0, x1, y1 } = home.shelter;
  const [left, wide] = [x0 - 0.1, x1 - x0 + 1.2];
  const depth = (y1 + 1 - (y + 0.5)) / C.rainbow.length;
  const lift = [0, 0.1, 0.16, 0.16, 0.1, 0]; // Bogen: in der Mitte höher
  C.rainbow.forEach((color, i) =>
    out.push(q(left, y + 0.5 + i * depth, h + ROOF_H + lift[i]!, wide, depth, 0.16, [color, color], LACK, 'see')),
  );
  for (const px of [x0 + 0.05, x1 + 0.75])
    out.push(
      q(px, y1 + 0.7, h, 0.2, 0.2, ROOF_H, C.wood, HOLZ),
      q(px - 0.04, y1 + 0.66, h, 0.28, 0.28, 0.1, C.cloud, WOLKE),
    );
  return out;
}

/** Wolkenklee auf der Wiese: drei kleine Blättchen, flach, begehbar */
export const cloverBoxes = (c: Cell, x: number, y: number): Box[] => [
  q(x + 0.3, y + 0.42, c.h, 0.14, 0.14, 0.04, C.clover, BLATT),
  q(x + 0.46, y + 0.36, c.h, 0.14, 0.14, 0.05, C.clover, BLATT),
  q(x + 0.4, y + 0.54, c.h, 0.14, 0.14, 0.04, C.clover, BLATT),
];

/** Plätze der Blüten einer Wolkenblume im Feld (Mitte, von der Ecke) und ihre Höhe; die Mitte einer Gruppe hat alle drei */
const BLOOMS = [
  [0.32, 0.36, 0.22],
  [0.66, 0.56, 0.18],
  [0.38, 0.74, 0.14],
] as const;

/**
 * Füllung (U5 #49): Wolkenblume (begehbar): ein bis drei Blüten in der Farbe der Karte (`color`, Pastell), Mitte Vanille,
 * Stiel und Blatt; Sternstaub (flach): kleine Sternchen in Vanille; Sternlaterne (fest): Wolkenfuß, Pfosten aus Holz,
 * Laterne in Vanille und Hellgelb mit Sternchen obenauf, kein Leuchten, kein Aktionsgold; Wolkentürmchen (U7 #51, fest):
 * drei Wolkenbausche übereinander mit Zinnen, vorn ein Fensterchen, obenauf ein Fähnchen in Pastell (`color`)
 */
export function fillBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  if (c.deco === 'starlantern')
    return [
      q(x + 0.22, y + 0.3, h, 0.56, 0.44, 0.14, C.cloud, WOLKE),
      q(x + 0.44, y + 0.46, h + 0.14, 0.12, 0.12, 0.62, C.wood, HOLZ),
      q(x + 0.32, y + 0.36, h + 0.76, 0.36, 0.32, 0.32, C.lamp, LACK),
      q(x + 0.38, y + 0.68, h + 0.82, 0.24, PLATE, 0.2, [C.lamp[1], C.lamp[1]]), // helles Fenster vorn
      q(x + 0.44, y + 0.46, h + 1.08, 0.12, 0.12, 0.1, C.star, LACK),
    ];
  if (c.deco === 'cloudtower') {
    const flag = c.color ?? C.blooms[0];
    return [
      q(x + 0.12, y + 0.18, h, 0.76, 0.64, 0.5, C.cloud, WOLKE), // drei Bausche, nach oben schmaler
      q(x + 0.2, y + 0.26, h + 0.5, 0.6, 0.48, 0.46, C.cloud, WOLKE),
      q(x + 0.28, y + 0.34, h + 0.96, 0.44, 0.34, 0.4, C.cloud, WOLKE),
      ...[0.24, 0.66].map((dx) => q(x + dx, y + 0.6, h + 1.36, 0.1, 0.1, 0.1, C.cloud, WOLKE)), // Zinnen vorn
      q(x + 0.42, y + 0.68, h + 0.6, 0.16, PLATE, 0.2, [flag, flag]), // Fensterchen vorn
      q(x + 0.48, y + 0.48, h + 1.36, 0.04, 0.04, 0.4, C.wood, HOLZ), // Fähnchen in Pastell
      q(x + 0.52, y + 0.48, h + 1.6, 0.2, 0.04, 0.14, [flag, flag], LACK),
    ];
  }
  if (c.deco === 'stardust')
    return BLOOMS.slice(0, 2 + (c.note ?? 0)).map(([dx, dy]) =>
      q(x + dx - 0.06, y + dy - 0.06, h, 0.12, 0.12, 0.03, C.star, LACK),
    );
  const bloom = c.color ?? C.blooms[0];
  return BLOOMS.slice(0, (c.note ?? 0) >= 2 ? 3 : 1 + ((x + y) & 1)).flatMap(([dx, dy, up]) => [
    q(x + dx - 0.02, y + dy - 0.02, h, 0.04, 0.04, up, C.stem, BLATT),
    q(x + dx - 0.09, y + dy - 0.09, h + up, 0.18, 0.18, 0.06, [bloom, bloom], BLATT),
    q(x + dx - 0.03, y + dy - 0.03, h + up + 0.06, 0.06, 0.06, 0.02, [C.lamp[0], C.lamp[0]]),
  ]);
}

/** Glitzer an den Beeren: leuchtet weich (Vanille, kompakt) */
const GLITTER: Fine = { halo: true };

/**
 * Regenbogenbusch auf der Blütenwolke: ein runder Busch aus hellem Laub; voll (`berries`) hängen vorn und oben sechs
 * Beeren in den Bändern des Regenbogens, zwei davon glitzern. Gepflückt (bis zum Nachwachsen, mitwachsen-chores.ts)
 * bleibt nur das Laub
 */
export function rainbowBushBoxes(c: Cell, x: number, y: number, berries: boolean): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.1, y + 0.16, h, 0.8, 0.68, 0.46, C.leaf, BLATT),
    q(x + 0.2, y + 0.24, h + 0.46, 0.6, 0.52, 0.2, C.leaf, BLATT),
    q(x + 0.32, y + 0.34, h + 0.66, 0.36, 0.32, 0.1, C.leaf, BLATT),
  ];
  if (!berries) return out;
  const front = y + 0.84; // Vorderseite des Laubs: die Beeren hängen davor
  const spots = [
    [0.16, 0.1],
    [0.4, 0.26],
    [0.66, 0.1],
    [0.26, 0.32],
    [0.56, 0.32],
  ] as const;
  spots.forEach(([bx, up], i) =>
    out.push(q(x + bx, front, h + up, 0.1, 0.05, 0.1, [C.rainbow[i]!, C.rainbow[i]!], LACK)),
  );
  out.push(q(x + 0.45, y + 0.45, h + 0.76, 0.1, 0.1, 0.08, [C.rainbow[5], C.rainbow[5]], LACK)); // oben auf dem Busch
  out.push(q(x + 0.5, front + 0.05, h + 0.4, 0.04, 0.02, 0.04, [C.glitter, C.glitter], GLITTER));
  out.push(q(x + 0.47, y + 0.48, h + 0.84, 0.04, 0.04, 0.04, [C.glitter, C.glitter], GLITTER));
  return out;
}

/**
 * Ein Ding der Wolkenwelt als Quader (null: keins von hier); `marked`: das Feld steht in `picked` (Trog oder Schale
 * gerade gefüllt, Regenbogenbusch gepflückt)
 */
export function wolkenBoxes(world: Realms, c: Cell, x: number, y: number, marked = false): readonly Box[] | null {
  const full = marked;
  switch (c.deco) {
    case 'cloudtrough':
    case 'cloudbowl':
      return bowlBoxes(c, x, y, full);
    case 'raincloud':
      return rainBoxes(c, x, y);
    case 'rainbowroof':
      return roofBoxes(world, c, x, y);
    case 'cloudclover':
      return cloverBoxes(c, x, y);
    case 'rainbowbush':
      return rainbowBushBoxes(c, x, y, !marked);
    case 'cloudflower':
    case 'stardust':
    case 'starlantern':
    case 'cloudtower':
      return fillBoxes(c, x, y);
    default:
      return null;
  }
}
