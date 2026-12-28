// Aussehen des Zuhauses am Pilzbett (#298 PZ3; Plan docs/games/pilzwelt.md, Konzept „Zuhause: das Pilzbett“ und Skizze 5
// Nr. 1 „Pilzbett unter dem Schirmpilz (cremeweißer Hut mit braunen Schuppen). Tröge, Erdbeerbüsche“), gleich für 2D und
// 3D (Quader `Box`, Entwurf „Feine Grafik“):
// - Schirmpilz: ein schlanker, hoher Stiel mit Knolle, hellbrauner Natterung und Ring in der Mitte des Unterstands
//   (`shelterStem`, das einzige feste Feld), darauf ein flacher, cremeweißer Hut über dem ganzen Unterstand und dem Bett
//   bis ein Feld vor sein Fußende, in drei gestuften Lagen (Konzept, Teil I: „jeder Hut nur drei gestufte Lagen“), oben der braune
//   Buckel, ringsum braune Schuppen, unten die Lamellen. Der Hut ist `see`: durchscheinend, solange die Figur zu Hause ist
//   (`openRoof`) und in 3D auch, wenn er zwischen Kamera und Figur steht, wie der Riesenpilz der Lichtung; sonst fest.
// - Erdbeerbusch: ein niedriger Busch aus dreizähligen Blättern mit kleinen weißen Blüten; solange Walderdbeeren daran
//   hängen (`packs.pilze.fruechte`, mitwachsen-apfel-zeit.ts) leuchten sie vorn rot heraus, gepflückt nur zwei kleine,
//   noch grüne Beeren.
// - Futtertrog aus einem hohlen, orangen Pilzhut (leer oder voll Walderdbeeren) und Wasserschale aus einem hohlen,
//   cremeweißen Hut (leer oder voll Wasser), je auf einem kurzen Stielstumpf.
// Gold nirgends (Gold nur für Aktion); Rot nur als Erdbeerrot der Beeren, nie Fliegenpilzrot (das bleibt den Hüten des
// Pilzwalls und dem Marienkäfer, Test). Rein (ohne DOM und Three.js), Teil des Welt-Pakets des Pilzwalds.
// Muster: das Zuhause der Wasserwelt (worlds/wasser/mitwachsen-wasser-home-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Zuhause)

import type { Fine } from '../../../../lib/games/front';
import { PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { ERDBEER_FRUIT as F } from '../../../../data/games/mitwachsen-erdbeere';
import { isBerryPicked } from '../../mitwachsen-apfel-zeit';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Realms } from '../../mitwachsen-home';
import type { Box, DecoAt, Spot } from '../../mitwachsen-view';
import { collar } from '../../mitwachsen-deco-look';

const S = PILZE_COLORS.schirm,
  T = PILZE_COLORS.trog;
const FASER: Fine = { skin: 'haar' },
  LACK: Fine = { skin: 'lack' },
  BLATT: Fine = { skin: 'blatt' };
/** Dicke der Plättchen auf einer Fläche (Natterung, Kante) */
const PLATE = 0.005;

type Tone = readonly [string, string];
/** Ein Quader mit Muster und Art */
const q = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [side, top]: Tone,
  fine?: Fine,
  kind?: 'see',
): Box => [x, y, z, w, d, h, side, top, kind, fine];

/* ---------- Schirmpilz ---------- */

/**
 * Maße des Schirmpilzes (Blöcke, Felder): so weit ragt der Hut über seine Felder (wie `PILZ_OVER` der Lichtung),
 * Unterkante des Huts über dem Boden (niedriger als der Riesenpilz der Lichtung, so liegt das Bett auch im Bild von schräg
 * oben unter dem Hut), so viele Felder reicht er vor das Fußende des Betts, je Lage Höhe, wie weit sie quer und nach
 * hinten einrückt und wie weit ihre Ecken abgeschnitten sind (so wirkt der Hut rund), Höhe des Rings am Stiel
 */
export const SCHIRM = {
  over: 0.2,
  base: 1.8,
  front: 1,
  layers: [
    { h: 0.3, inset: [0, 0], cut: [0.6, 0.5] },
    { h: 0.28, inset: [0.9, 0.5], cut: [0.5, 0.3] },
    { h: 0.24, inset: [2.4, 1.1], cut: [0.3, 0.2] },
  ],
  ring: 1.3,
} as const;

/**
 * Eine Lage des Huts mit abgeschnittenen Ecken aus drei Quadern, die einander nicht überlappen (in 3D kein Flackern, in
 * 2D keine doppelte Deckkraft): die Mitte über die ganze Tiefe, links und rechts je ein Streifen, `cut` kürzer. Alles
 * `see` (mit Feinheit `fine`); auch die Hüte der Riesenpilze (PZ4, mitwachsen-pilze-riesen-look.ts) sind so gebaut
 */
export function rounded(
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [cx, cy]: readonly [number, number],
  tone: Tone,
  fine?: Fine,
): Box[] {
  return [
    q(x + cx, y, z, w - 2 * cx, d, h, tone, fine, 'see'),
    q(x, y + cy, z, cx, d - 2 * cy, h, tone, fine, 'see'),
    q(x + w - cx, y + cy, z, cx, d - 2 * cy, h, tone, fine, 'see'),
  ];
}

/**
 * Lage der Schuppen auf dem Hut: welche Lage (0 Rand, 1 Mitte), quer und nach vorn ab der hinteren linken Ecke des Huts
 * (Felder; der Hut ist 7,4 × 5,4 groß: `HOMES.pilze.shelter`, das Bett und `SCHIRM.front` mit `SCHIRM.over`). Jede liegt auf ihrer Lage im Streifen,
 * den die nächste nicht deckt (Test)
 */
export const SCALES = [
  [0, 0.9, 0.12],
  [0, 2.3, 0.1],
  [0, 3.7, 0.14],
  [0, 5.1, 0.1],
  [0, 6.3, 0.12],
  [0, 0.8, 5.02],
  [0, 2.0, 5.04],
  [0, 3.5, 5.0],
  [0, 4.9, 5.04],
  [0, 6.2, 5.02],
  [0, 0.2, 2.3],
  [0, 6.9, 2.8],
  [1, 1.6, 0.7],
  [1, 3.2, 0.66],
  [1, 4.8, 0.72],
  [1, 1.9, 4.45],
  [1, 3.5, 4.5],
  [1, 5.3, 4.44],
  [1, 1.0, 2.5],
  [1, 6.1, 2.6],
] as const;

/**
 * Der Schirmpilz am Pilzbett, gezeichnet vom Feld seines Stiels (`shelterStem`): Knolle, schlanker Stiel mit Natterung
 * und Ring, darüber der Hut über dem ganzen Unterstand (`world.homes.pilze.shelter`) und dem Bett davor (vorn
 * `SCHIRM.front` Felder vor das Fußende, ringsum `SCHIRM.over` darüber hinaus; nur das Bild, die Felder des Unterstands
 * bleiben dieselben): unten
 * die Lamellen, zwei gestufte Lagen in Cremeweiß mit abgeschnittenen Ecken, oben als dritte der braune Buckel, darauf
 * braune Schuppen, vorn am Rand drei Schuppen auf der Kante. Alles am Hut ist `see` (durchscheinend, solange die Figur zu
 * Hause ist), der Stiel nicht
 */
export function schirmBoxes(world: Realms, c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const { shelter, bed } = world.homes.pilze;
  const { over, base, front, layers, ring } = SCHIRM;
  // vorn ein Feld über das Fußende des Betts hinaus: Das Bett liegt auch im Bild (von schräg oben) unter dem Hut
  const [cx0, cy0, cx1, cy1] = [shelter.x0 - over, shelter.y0 - over, shelter.x1 + 1 + over, bed[1] + 1 + front + over];
  const [w, d] = [cx1 - cx0, cy1 - cy0];
  const out: Box[] = [
    q(x + 0.27, y + 0.27, h, 0.46, 0.46, 0.22, S.stiel, FASER), // Knolle am Fuß
    q(x + 0.36, y + 0.36, h + 0.22, 0.28, 0.28, base - 0.22, S.stiel, FASER), // schlanker Stiel
    // Natterung: hellbraune Bänder vorn und an den Seiten, im Wechsel versetzt
    ...[0.3, 0.55, 0.8, 1.05, 1.5].flatMap((z, i) => [
      q(x + 0.36 + (i % 2) * 0.08, y + 0.64, h + z, 0.2, PLATE, 0.07, S.natter),
      q(x + 0.355, y + 0.4 + (i % 2) * 0.1, h + z + 0.08, PLATE, 0.14, 0.06, S.natter),
      q(x + 0.64, y + 0.46 - (i % 2) * 0.06, h + z + 0.04, PLATE, 0.14, 0.06, S.natter),
    ]),
    ...collar(q(x + 0.29, y + 0.29, h + ring, 0.42, 0.42, 0.1, S.ring, FASER), 0.07), // Ring am Stiel (wie der Kragen
    ...collar(q(x + 0.31, y + 0.31, h + ring - 0.1, 0.38, 0.38, 0.1, S.ring, FASER), 0.05), // der Lichtung), hängt herab
    ...rounded(cx0 + 0.15, cy0 + 0.15, h + base - 0.05, w - 0.3, d - 0.3, 0.05, [0.6, 0.5], S.lamellen), // Lamellen
  ];
  let z = h + base;
  layers.forEach(({ h: lh, inset: [ix, iy], cut }, i) => {
    const tone = i === layers.length - 1 ? S.buckel : S.hut;
    out.push(...rounded(cx0 + ix, cy0 + iy, z, w - 2 * ix, d - 2 * iy, lh, cut, tone));
    z += lh;
  });
  // Schuppen auf den Oberseiten der unteren zwei Lagen, je im Streifen, den die nächste nicht deckt
  for (const [layer, u, v] of SCALES) {
    const top = h + base + layers.slice(0, layer + 1).reduce((a, b) => a + b.h, 0);
    out.push(q(cx0 + u, cy0 + v, top, 0.3, 0.24, 0.04, S.schuppe, undefined, 'see'));
  }
  for (const fu of [0.2, 0.5, 0.8])
    out.push(q(cx0 + fu * (w - 0.3), cy1, h + base + 0.06, 0.3, PLATE, 0.16, S.schuppe, undefined, 'see')); // vorn auf dem Rand
  return out;
}

/* ---------- Erdbeerbusch ---------- */

/** Walderdbeeren vorn am Busch: quer, nach vorn, Höhe (Felder) */
const BERRIES = [
  [0.16, 0.78, 0.12],
  [0.34, 0.84, 0.2],
  [0.52, 0.8, 0.1],
  [0.7, 0.82, 0.18],
  [0.84, 0.6, 0.14],
  [0.08, 0.52, 0.2],
] as const;

/**
 * Erdbeerbusch: ein niedriger Busch aus Blättern in zwei Grüntönen, oben zwei kleine weiße Blüten; solange Walderdbeeren
 * daran hängen (`full`), sechs kleine rote Beeren vorn und an der Seite, gepflückt zwei kleine grüne
 */
export function erdbeerBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.12, y + 0.2, h, 0.76, 0.62, 0.24, F.blatt, BLATT), // Busch
    q(x + 0.22, y + 0.28, h + 0.24, 0.56, 0.44, 0.12, F.blattHell, BLATT),
    q(x + 0.04, y + 0.42, h + 0.06, 0.16, 0.26, 0.12, F.blattHell, BLATT), // Blätter, die herausragen
    q(x + 0.8, y + 0.3, h + 0.08, 0.16, 0.26, 0.12, F.blattHell, BLATT),
    q(x + 0.4, y + 0.76, h + 0.02, 0.24, 0.16, 0.12, F.blattHell, BLATT),
    q(x + 0.3, y + 0.36, h + 0.36, 0.1, 0.1, 0.05, F.bluete), // Blüten
    q(x + 0.6, y + 0.5, h + 0.36, 0.1, 0.1, 0.05, F.bluete),
  ];
  if (!full) return [...out, ...[0.3, 0.62].map((u) => q(x + u, y + 0.8, h + 0.12, 0.08, 0.06, 0.08, F.unreif, LACK))];
  return [
    ...out,
    ...BERRIES.map(([u, v, z], i) => q(x + u, y + v, h + z, 0.12, 0.12, 0.13, i % 2 ? F.beereHell : F.beere, LACK)),
  ];
}

/* ---------- Tröge aus hohlen Pilzhüten ---------- */

/**
 * Ein hohler Pilzhut als Schale auf einem kurzen Stielstumpf: unten gerundet (schmaler als oben), vier Wände mit einer
 * Lippe nach außen, vorn außen die feinen Rippen der Lamellen; die helle Kante oben vorn
 */
const cap = (x: number, y: number, h: number, tone: Tone): Box[] => [
  q(x + 0.4, y + 0.42, h, 0.2, 0.18, 0.12, T.fuss, FASER), // Stielstumpf
  q(x + 0.24, y + 0.3, h + 0.12, 0.52, 0.42, 0.08, tone), // gerundeter Boden, schmaler als oben
  q(x + 0.08, y + 0.2, h + 0.2, 0.84, 0.08, 0.26, tone), // Wand hinten
  q(x + 0.08, y + 0.72, h + 0.2, 0.84, 0.08, 0.24, tone), // Wand vorn, etwas tiefer
  q(x + 0.08, y + 0.28, h + 0.2, 0.08, 0.44, 0.25, tone), // links
  q(x + 0.84, y + 0.28, h + 0.2, 0.08, 0.44, 0.25, tone), // rechts
  q(x + 0.16, y + 0.28, h + 0.2, 0.68, 0.44, 0.02, tone), // Boden innen
  q(x + 0.04, y + 0.8, h + 0.38, 0.92, 0.06, 0.06, [tone[1], tone[1]]), // Lippe vorn
  ...[0.2, 0.36, 0.52, 0.68].map((u) => q(x + u, y + 0.8, h + 0.22, 0.04, PLATE, 0.14, T.innen)), // Rippen außen
];
/** Der dunkle Boden innen, wenn die Schale leer ist */
const empty = (x: number, y: number, h: number) => q(x + 0.16, y + 0.28, h + 0.22, 0.68, 0.44, 0.01, T.innen);

/** Futtertrog aus einem hohlen, orangen Pilzhut: leer sein dunkler Boden, voll (`full`) Walderdbeeren auf einem Blatt */
export function huttrogBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const out = cap(x, y, c.h, T.futter);
  if (!full) return [...out, empty(x, y, c.h)];
  return [
    ...out,
    q(x + 0.18, y + 0.3, c.h + 0.22, 0.64, 0.4, 0.04, F.blatt, BLATT),
    ...(
      [
        [0.2, 0.34],
        [0.36, 0.42],
        [0.52, 0.34],
        [0.66, 0.44],
        [0.28, 0.52],
        [0.48, 0.52],
      ] as const
    ).map(([u, v], i) => q(x + u, y + v, c.h + 0.26, 0.13, 0.13, 0.13, i % 2 ? F.beereHell : F.beere, LACK)),
  ];
}

/** Wasserschale aus einem hohlen, cremeweißen Pilzhut: leer sein dunkler Boden, voll (`full`) Wasser mit Glanz */
export function hutschaleBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const out = cap(x, y, c.h, T.schale);
  if (!full) return [...out, empty(x, y, c.h)];
  return [
    ...out,
    q(x + 0.16, y + 0.28, c.h + 0.38, 0.68, 0.44, 0.015, T.wasser),
    q(x + 0.26, y + 0.36, c.h + 0.395, 0.2, 0.04, PLATE, [T.wasser[1], T.wasser[1]]), // Glanz
  ];
}

/* ---------- alles zusammen ---------- */

/** Die Deko-Arten des Zuhauses am Pilzbett */
export const HOME_DECOS: readonly Deco[] = ['schirmpilz', 'erdbeerbusch', 'huttrog', 'hutschale'];

/**
 * Ein Ding des Zuhauses als Quader (null: keins von hier): Erdbeerbüsche voll, solange sie nicht in der Schlange der
 * Gepflückten stehen (`packs.pilze.fruechte`); Tröge voll, solange `picked` sie führt (gefüllt, bis die Tiere sie leeren)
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
    case 'schirmpilz':
      return schirmBoxes(world, c, x, y);
    case 'erdbeerbusch':
      return erdbeerBoxes(c, x, y, !isBerryPicked(at.packs, x, y));
    case 'huttrog':
      return huttrogBoxes(c, x, y, marked);
    case 'hutschale':
      return hutschaleBoxes(c, x, y, marked);
    default:
      return null;
  }
}

/** Dinge des Zuhauses mit weichem Fleck darunter in 2D (der Schirmpilz steht mit seiner Knolle selbst am Boden) */
const FOOTED: ReadonlySet<Deco | null> = new Set<Deco | null>(['erdbeerbusch', 'huttrog', 'hutschale']);
/** Weicher Fleck unter einem Ding des Zuhauses in 2D, sonst null */
export const homeFoot = (c: Cell, x: number, y: number): Spot | null =>
  FOOTED.has(c.deco) ? [x + 0.5, y + 0.5, c.h, 0.42, 0.32] : null;
