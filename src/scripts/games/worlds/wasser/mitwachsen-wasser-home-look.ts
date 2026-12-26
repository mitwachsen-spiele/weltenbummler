// Aussehen des Zuhauses der Wasserwelt ums Bett im Pfahlhaus (#235 W4; Plan docs/games/wasserwelt.md, Konzept
// „Zuhause: das Pfahlhaus“ und „Futter und Wasser“), gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“):
// - Pfahlhaus, zur Kamera und zu den Seiten offen wie das Zelt der Wüste: hinten in der Mitte die geflochtene Rückwand mit
//   rundem Fenster (`shelterStem`, das einzige feste Feld); sie trägt das Schilfdach nur über der hinteren Hälfte (dem
//   Unterstand), in Stufen zum First, vorn mit Fransen, damit man das Bett von oben sieht. An den Ecken Pfähle, unten
//   dunkel und nass, vor dem Haus drei flache Stufen. Das Dach ist `see` (durchscheinend, solange die Figur zu Hause ist,
//   wie Riesenpilz und Zeltdach, `openRoof`).
// - Dielen (`diele`): der Boden des Hauses aus drei Brettern je Feld, quer zur Kamera; in der Reihe des Betts vorn die
//   Kante mit dem Kopf eines Pfahls darunter.
// - Kokospalme: schlanker Stamm in Ringen, der sich zur Seite neigt, Wedel im Kreuz (`see`, ohne Schatten in 3D wie die
//   Dattelpalme), darunter Kokosnüsse, solange sie hängen (`packs.wasser.fruechte`, mitwachsen-apfel-zeit.ts).
// - Seegras im Wasser am Ufer: ein Büschel langer Halme über dem Wasser, solange es nicht gepflückt ist; gepflückt nur
//   zwei kurze Spitzen.
// - Futtertrog aus Treibholz (leer oder mit Seegras bzw. Kokosnüssen, `shoreFedOf`) und Wassertrog aus Treibholz (leer
//   oder voll).
// Gold nirgends (Gold nur für Aktion), kein Rot. Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wasserwelt.
// Muster: die Oase der Wüste (worlds/sand/mitwachsen-sand-oase-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Zuhause)

import type { Fine } from '../../../../lib/games/front';
import { WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { STRAND_FRUIT as F, type ShoreFruit } from '../../../../data/games/mitwachsen-strand';
import { isShorePicked } from '../../mitwachsen-apfel-zeit';
import { shoreFedOf } from '../../mitwachsen-chores';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Realms } from '../../mitwachsen-home';
import { sketch } from '../../mitwachsen-tree-look';
import type { Box, DecoAt, Spot } from '../../mitwachsen-view';
import { WATER_TOP } from '../../mitwachsen-world';

const HOLZ: Fine = { skin: 'holz' },
  LACK: Fine = { skin: 'lack' },
  BLATT: Fine = { skin: 'blatt' },
  STOFF: Fine = { skin: 'stoff' };
/** Wedel der Kokospalme: Laub ohne echten Schattenwurf in 3D, wie die Dattelpalme (man pflückt direkt darunter) */
const WEDEL: Fine = { skin: 'blatt', noShadow: true };
/** Dicke der Plättchen vorn auf einer Fläche (Glanz, Fuge) */
const PLATE = 0.005;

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

/* ---------- Pfahlhaus ---------- */

/**
 * Maße des Pfahlhauses (Blöcke, Felder): Unterkante des Dachs, Stufen zum First, Dicke einer Lage Schilf, wie weit das
 * Dach über das Kopfende des Betts reicht, Höhe der Dielen, Höhe der Stufen vor dem Haus
 */
export const HOUSE = { eave: 1.5, rise: 0.22, layer: 0.2, over: 0.15, deck: 0.06, stairs: [0.06, 0.04, 0.02] } as const;
/** Halbe Breite der Dachstufen vom Rand zum First (Felder), um die Mitte des Hauses */
const STEPS = [3.8, 2.9, 2.0, 1.1] as const;
/** Lage i des Schilfs im Wechsel: hell und etwas dunkler, so liest man die Bündel */
const reed = (i: number) => (i % 2 ? C.schilf : ([C.schilfDunkel[1], C.schilf[1]] as const));

/** Ein Pfahl von der Höhe `z0` bis `top` über dem Boden: unten dunkel und nass, darüber Holz */
const pile = (x: number, y: number, h: number, top: number, s = 0.18): Box[] => [
  q(x, y, h, s, s, 0.4, C.pfahl, HOLZ),
  q(x, y, h + 0.4, s, s, top - 0.4, C.holz, HOLZ),
];

/**
 * Die Rückwand hinten in der Mitte (`shelterStem`, das einzige feste Feld des Pfahlhauses): geflochtenes Schilf mit
 * Bändern und einem runden Fenster in Holzrahmen; sie trägt das ganze Haus (`roofBoxes`, `pileBoxes`, `stairBoxes`)
 */
export function houseBoxes(world: Realms, c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const top = HOUSE.eave + STEPS.length * HOUSE.rise;
  return [
    q(x + 0.04, y + 0.5, h, 0.92, 0.22, top - 0.1, C.schilf, STOFF), // geflochtene Wand bis unter den First
    ...[0.32, 0.64, 1.26].map((z) => q(x + 0.04, y + 0.72, h + z, 0.92, PLATE, 0.05, flat(C.schilfDunkel[0]))), // Bänder
    q(x + 0.3, y + 0.72, h + 0.76, 0.4, 0.02, 0.4, C.holz, HOLZ), // Fensterrahmen
    q(x + 0.36, y + 0.74, h + 0.82, 0.28, 0.01, 0.28, C.fenster), // rundes Fenster: hell, man sieht das Wasser
    q(x + 0.4, y + 0.751, h + 0.98, 0.2, PLATE, 0.02, flat(C.holz[0])), // Sprosse quer
    q(x + 0.08, y + 0.73, h + 0.3, 0.14, 0.1, 0.14, C.schwimmer, LACK), // zwei Schwimmer am Netz
    q(x + 0.78, y + 0.73, h + 0.42, 0.14, 0.1, 0.14, [C.schwimmer[1], C.schwimmer[0]], LACK),
    q(x + 0.1, y + 0.735, h + 0.44, 0.8, PLATE, 0.03, flat(C.netz)), // Seil des Netzes
    ...roofBoxes(world, c, y),
    ...pileBoxes(world, c, y),
    ...stairBoxes(world, c),
  ];
}

/**
 * Das Schilfdach über der hinteren Hälfte (von der Rückwand bis `HOUSE.over` über das Kopfende des Betts; die Felder des
 * Unterstands, `roof`, liegen darunter): Stufen zum First, längs in Bündeln, von vorn ein gestufter Giebel; vorn hängen
 * Fransen, auf dem First liegt ein Wulst. Von oben liegt keine Fläche über einer anderen (Füllrate in 3D)
 */
function roofBoxes(world: Realms, c: Cell, y: number): Box[] {
  const h = c.h;
  const { x0, x1 } = world.homes.wasser.shelter;
  const bedY = world.homes.wasser.bed[1];
  const mid = (x0 + x1 + 1) / 2;
  const [back, front] = [y + 0.3, bedY + HOUSE.over];
  const deep = front - back;
  const out: Box[] = [];
  const grid = mid - STEPS[0];
  const span = (a0: number, b0: number, z: number) => {
    for (let i = 0; grid + i * 0.5 < b0; i++) {
      const a = Math.max(a0, grid + i * 0.5);
      const b = Math.min(b0, grid + (i + 1) * 0.5);
      if (b - a > 0.01) out.push(q(a, back, z, b - a, deep, HOUSE.layer, reed(i), BLATT, 'see'));
    }
  };
  STEPS.forEach((half, k) => {
    const z = h + HOUSE.eave + k * HOUSE.rise;
    const inner = STEPS[k + 1];
    if (inner === undefined) return span(mid - half, mid + half, z);
    span(mid - half, mid - inner, z);
    span(mid + inner, mid + half, z);
  });
  const top = h + HOUSE.eave + STEPS.length * HOUSE.rise;
  out.push(q(mid - 0.14, back, top, 0.28, deep, 0.1, C.schilfDunkel, BLATT, 'see')); // Wulst auf dem First
  // Fransen vorn: Büschel im Wechsel kurz und lang unter der Traufe
  for (let i = 0; grid + i * 0.5 < mid + STEPS[0] - 0.05; i++)
    out.push(
      q(
        grid + i * 0.5 + 0.05,
        front - 0.03,
        h + HOUSE.eave - (i % 2 ? 0.12 : 0.2),
        0.4,
        0.03,
        0.22,
        reed(i + 1),
        BLATT,
        'see',
      ),
    );
  return out;
}

/**
 * Die Pfähle des Hauses: hinten an den Ecken und vorn unter der Traufe bis unter das Dach, an den vorderen Ecken der
 * Dielen kurze Pfähle neben den Stufen
 */
function pileBoxes(world: Realms, c: Cell, y: number): Box[] {
  const h = c.h;
  const { x0, x1 } = world.homes.wasser.shelter;
  const bedY = world.homes.wasser.bed[1];
  const out: Box[] = [];
  for (const px of [x0 + 0.02, x1 + 0.8]) {
    out.push(...pile(px, y + 0.3, h, HOUSE.eave), ...pile(px, bedY - 0.2, h, HOUSE.eave)); // tragen das Dach
    out.push(...pile(px, bedY + 0.8, h, 0.55)); // vorn an den Ecken der Dielen
  }
  return out;
}

/** Drei flache Stufen vor dem Haus, so breit wie drei Felder um das Bett: jede eine Stufe tiefer als die davor */
function stairBoxes(world: Realms, c: Cell): Box[] {
  const [bx, by] = world.homes.wasser.bed;
  return HOUSE.stairs.map((hh, i) => q(bx - 0.9, by + 1 + i * 0.15, c.h, 2.8, 0.15, hh, C.planks, HOLZ));
}

/**
 * Ein Feld Dielen: Den Boden aus Brettern zeichnet der Boden des Felds (`deckFloor`, ohne einen Quader darüber, der in 3D
 * Füllrate kostete); in der Reihe des Betts kommt vorn die Kante aus Holz mit dem dunklen Kopf eines Pfahls darunter dazu
 */
export function dieleBoxes(world: Realms, c: Cell, x: number, y: number): Box[] {
  if (y !== world.homes.wasser.bed[1]) return [];
  return [
    q(x, y + 0.9, c.h, 1, 0.1, HOUSE.deck, C.holz, HOLZ), // Kante
    q(x + 0.42, y + 0.96, c.h, 0.16, 0.04, HOUSE.deck - 0.02, C.pfahl, HOLZ), // Kopf eines Pfahls
  ];
}

/** Felder mit dem Boden des Pfahlhauses: Dielen, Bett und Rückwand der Wasserwelt (es gibt dort nur dieses eine Bett) */
const FLOORED: ReadonlySet<Deco | null> = new Set<Deco | null>(['diele', 'bed', 'pfahlhaus']);
/** Liegt auf dem Feld der Boden des Pfahlhauses (Bretter)? In 3D eine Kachel aus Brettern (view-3d.ts) */
export const deckFloor = (c: Cell): boolean => c.biome === 'wasser' && FLOORED.has(c.deco);
/**
 * Der Boden des Pfahlhauses in 2D: ein flaches Brett mit Maserung auf Dielen und Rückwand (view-2d.ts; in 3D kostete ein
 * Quader über dem Boden Füllrate, dort ist er eine Kachel). Unter dem Bett liegt in 2D der Boden `path` des Felds: Ein
 * Brett darüber käme erst nach dem Bett dran und deckte es zu
 */
export const deckPlate = (c: Cell, x: number, y: number): Box => q(x, y, c.h, 1, 1, PLATE, C.planks, HOLZ);

/* ---------- Kokospalme ---------- */

/**
 * Kokospalme: schlanker Stamm in Ringen, der sich zur Seite neigt, oben ein Schopf und Wedel im Kreuz und schräg mit
 * hängenden Spitzen (`see`, ohne Schatten in 3D: `WEDEL`); solange Nüsse hängen (`full`), darunter vier Kokosnüsse vorn
 * am Kronenansatz; gepflückt zwei kleine grüne
 */
export function palmBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const [side, top] = C.wedel;
  const { out, add } = sketch(x + 0.5, y + 0.55, c.h, 1, 0.83);
  const lean = (i: number) => -0.12 + i * i * 0.018; // der Stamm neigt sich nach rechts
  for (let i = 0; i < 7; i++) add(lean(i), i * 0.42, -0.12, 0.24, 0.42, 0.24, C.stamm[i % 2]!, C.stamm[2], HOLZ);
  const [cx, cz] = [lean(6) + 0.12, 2.94];
  add(cx - 0.24, cz, -0.24, 0.48, 0.14, 0.48, side, top, WEDEL, true); // Schopf
  for (const [dx, dz] of [
    [-1.25, 0],
    [1.25, 0],
    [0, -0.7], // nach vorn kürzer: Darunter sieht man die Nüsse
    [0, 1.05],
    [-0.9, -0.7],
    [0.9, 0.75],
    [0.85, -0.65],
    [-0.85, 0.7],
  ] as const)
    add(
      cx + Math.min(0, dx) - 0.1,
      cz - 0.1,
      Math.min(0, dz) - 0.1,
      Math.abs(dx) + 0.2,
      0.12,
      Math.abs(dz) + 0.2,
      side,
      top,
      WEDEL,
      true,
    );
  for (const [tx, tz, w, d] of [
    [-1.35, -0.1, 0.25, 0.2],
    [1.1, -0.1, 0.25, 0.2],
    [-0.1, -0.8, 0.2, 0.22],
    [-0.1, 0.95, 0.2, 0.22],
  ] as const)
    add(cx + tx, cz - 0.4, tz, w, 0.3, d, side, top, WEDEL, true); // Wedelspitzen hängen
  if (!full) {
    add(cx - 0.12, cz - 0.3, -0.3, 0.1, 0.1, 0.1, F.seegras[0], F.seegras[1], LACK); // zwei kleine grüne Nüsse
    add(cx + 0.02, cz - 0.26, -0.3, 0.1, 0.1, 0.1, F.seegras[0], F.seegras[1], LACK);
    return out;
  }
  // vier Kokosnüsse vorn am Kronenansatz, rund, braun und faserig: so weit vorn, dass sie unter den Wedeln
  // hervorschauen (auch schräg von oben, 2D wie 3D)
  for (const [nx, up, back] of [
    [-0.42, -0.5, -0.98],
    [-0.12, -0.44, -1.02],
    [0.18, -0.5, -0.98],
    [-0.27, -0.76, -1.0],
  ] as const) {
    const [s, t] = up < -0.7 ? F.kokosHell : F.kokos;
    add(cx + nx, cz + up, back, 0.28, 0.28, 0.26, s, t, LACK);
  }
  add(cx - 0.16, cz - 0.2, -0.78, 0.12, 0.2, 0.1, C.stamm[0], C.stamm[1], HOLZ); // Stiel unter der Krone
  return out;
}

/* ---------- Seegras ---------- */

/** Halme des Seegrases: quer, nach vorn, Höhe über dem Wasser, Breite (Felder); `bend` die Spitze kippt so weit nach rechts */
const BLADES = [
  [0.12, 0.44, 0.5, 0.1, -0.08],
  [0.26, 0.62, 0.72, 0.11, 0.06],
  [0.4, 0.36, 0.62, 0.1, -0.06],
  [0.52, 0.56, 0.8, 0.11, 0.08],
  [0.66, 0.4, 0.58, 0.1, 0.07],
  [0.78, 0.6, 0.48, 0.1, -0.05],
  [0.36, 0.72, 0.42, 0.1, 0.05],
] as const;

/**
 * Seegras im Wasser am Ufer: ein dichtes Büschel langer Halme in Meergrün, das gut aus dem Wasser ragt (die Spitzen
 * kippen zur Seite), unten ein Teppich knapp unter der Oberfläche; gepflückt (`full` falsch) nur zwei kurze Spitzen, bis
 * es nachwächst
 */
export function seegrasBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const z = c.h + WATER_TOP;
  const tone = (i: number) => (i % 2 ? F.seegrasHell : F.seegras);
  if (!full) return [0.36, 0.62].map((u, i) => q(x + u, y + 0.5, z - 0.2, 0.08, 0.08, 0.3, tone(i), BLATT));
  return [
    q(x + 0.08, y + 0.2, z - 0.03, 0.84, 0.64, 0.02, F.seegras, BLATT), // Teppich knapp unter der Oberfläche
    ...BLADES.flatMap(([u, v, hh, w, bend], i) => [
      q(x + u, y + v, z - 0.2, w, w * 0.8, hh * 0.7 + 0.2, tone(i), BLATT),
      q(x + u + bend, y + v, z + hh * 0.7, w * 0.9, w * 0.7, hh * 0.3, tone(i + 1), BLATT), // Spitze, zur Seite gekippt
    ]),
  ];
}

/* ---------- Tröge aus Treibholz ---------- */

/** Ein Trog aus Treibholz: zwei Klötze als Füße, ein ausgehöhlter Stamm mit runden Enden, oben die helle Kante */
const driftwood = (x: number, y: number, h: number): Box[] => [
  q(x + 0.12, y + 0.32, h, 0.16, 0.36, 0.1, C.pfahl, HOLZ),
  q(x + 0.72, y + 0.32, h, 0.16, 0.36, 0.1, C.pfahl, HOLZ),
  q(x + 0.1, y + 0.24, h + 0.1, 0.8, 0.52, 0.24, C.treibholz, HOLZ),
  q(x + 0.04, y + 0.3, h + 0.12, 0.06, 0.4, 0.18, C.treibholz, HOLZ), // runde Enden
  q(x + 0.9, y + 0.3, h + 0.12, 0.06, 0.4, 0.18, C.treibholz, HOLZ),
  q(x + 0.1, y + 0.76, h + 0.26, 0.8, PLATE, 0.03, flat(C.treibholz[1])), // helle Kante vorn
];

/** Was im Futtertrog liegt: ein Bündel Seegras oder drei Kokosnüsse und eine aufgebrochene Hälfte */
const foodIn = (x: number, y: number, z: number, fruit: ShoreFruit): Box[] =>
  fruit === 'kokos'
    ? [
        q(x + 0.16, y + 0.32, z, 0.2, 0.2, 0.18, F.kokos, LACK),
        q(x + 0.4, y + 0.36, z, 0.2, 0.2, 0.18, F.kokosHell, LACK),
        q(x + 0.64, y + 0.32, z, 0.2, 0.2, 0.08, F.kokos, LACK),
        q(x + 0.67, y + 0.35, z + 0.08, 0.14, 0.14, 0.01, F.fleisch, LACK), // aufgebrochen: weißes Fruchtfleisch
      ]
    : [
        q(x + 0.16, y + 0.32, z, 0.68, 0.36, 0.06, F.seegras, BLATT),
        ...[0.22, 0.42, 0.62].map((u, i) =>
          q(x + u, y + 0.36 + (i % 2) * 0.08, z + 0.06, 0.16, 0.06, 0.04, F.seegrasHell, BLATT),
        ),
      ];

/** Futtertrog aus Treibholz: leer sein dunkler Boden, gefüllt (`full`) Seegras oder Kokosnüsse darin */
export function troughBoxes(c: Cell, x: number, y: number, full: boolean, fruit: ShoreFruit): Box[] {
  const out = driftwood(x, y, c.h);
  if (!full) return [...out, q(x + 0.16, y + 0.3, c.h + 0.34, 0.68, 0.4, 0.01, flat(C.pfahl[0]))];
  return [...out, ...foodIn(x, y, c.h + 0.34, fruit)];
}

/** Wassertrog aus Treibholz: leer sein dunkler Boden, gefüllt (`full`) Wasser mit Glanz */
export function tubBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const out = driftwood(x, y, c.h);
  if (!full) return [...out, q(x + 0.16, y + 0.3, c.h + 0.34, 0.68, 0.4, 0.01, flat(C.pfahl[0]))];
  return [
    ...out,
    q(x + 0.16, y + 0.3, c.h + 0.34, 0.68, 0.4, 0.015, C.wasser),
    q(x + 0.26, y + 0.38, c.h + 0.355, 0.2, 0.04, PLATE, flat(C.wasser[1])), // Glanz
  ];
}

/* ---------- alles zusammen ---------- */

/** Die Deko-Arten des Zuhauses der Wasserwelt */
export const HOME_DECOS: readonly Deco[] = [
  'pfahlhaus',
  'diele',
  'kokospalme',
  'seegras',
  'treibholztrog',
  'treibholzwanne',
];

/**
 * Ein Ding des Zuhauses als Quader (null: keins von hier): Palmen und Seegras voll, solange sie nicht in der Schlange der
 * Gepflückten stehen (`packs.wasser.fruechte`); Tröge voll, solange `picked` sie führt (gefüllt, bis die Tiere sie leeren)
 */
export function homeBoxes(
  world: Realms,
  c: Cell,
  x: number,
  y: number,
  at: Pick<DecoAt, 'picked' | 'packs'>,
): readonly Box[] | null {
  const marked = `${x},${y}` in at.picked;
  switch (c.deco) {
    case 'pfahlhaus':
      return houseBoxes(world, c, x, y);
    case 'diele':
      return dieleBoxes(world, c, x, y);
    case 'kokospalme':
      return palmBoxes(c, x, y, !isShorePicked(at.packs, x, y));
    case 'seegras':
      return seegrasBoxes(c, x, y, !isShorePicked(at.packs, x, y));
    case 'treibholztrog':
      return troughBoxes(c, x, y, marked, shoreFedOf(at.packs));
    case 'treibholzwanne':
      return tubBoxes(c, x, y, marked);
    default:
      return null;
  }
}

/** Dinge des Zuhauses mit weichem Fleck darunter in 2D (das Haus steht selbst am Boden, das Seegras im Wasser) */
const FOOTED: ReadonlySet<Deco | null> = new Set<Deco | null>(['kokospalme', 'treibholztrog', 'treibholzwanne']);
/** Weicher Fleck unter einem Ding des Zuhauses in 2D, sonst null */
export const homeFoot = (c: Cell, x: number, y: number): Spot | null =>
  FOOTED.has(c.deco) ? [x + 0.5, y + 0.5, c.h, c.deco === 'kokospalme' ? 0.3 : 0.42, 0.32] : null;
