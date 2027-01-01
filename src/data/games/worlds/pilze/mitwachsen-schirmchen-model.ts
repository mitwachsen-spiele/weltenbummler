// Modell des Schirmchenflugs im Pilzwald (#352 F6, Entscheidung des Vaters vom 31.12.2026: „Jonas schwebt an einem
// Schirmchen von einem großen Pustepilz über die Hüte zum Weltenpilz und zurück“), nur im Paket des Pilzwalds (Teile wie
// in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein). Ein Schirmchen wie
// von einer Pusteblume, nur groß: unten das Samenkorn, quer wie ein Griff, darüber ein dünner heller Stiel und oben der
// runde Schirm aus feinen weißen Fasern (Muster `haar`) mit einem helleren Knopf in der Mitte. Das Kind hängt mit beiden
// Armen nach oben am Griff (`RIDER`); ohne Kind schwebt das Schirmchen so, dass sein Griff in der Höhe der Hände bleibt:
// Beim Einsteigen springt nichts, das Kind kommt einfach darunter. Bis zum ersten Flug liegt am Halt unten ein goldener
// Ring auf dem Moos (Gold nur, wo das Kind etwas tun kann: einsteigen). Der große Pustepilz selbst steht als Quader im
// Gelände (mitwachsen-schirmchen-look.ts), nicht hier.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schirmchenflug)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { PILZE_COLORS } from './mitwachsen-pilze';

const C = PILZE_COLORS.schirmchen;

/**
 * Maße (Blöcke über den Füßen des Kinds, Felder quer): der Griff des Samenkorns (`grip`, so hoch, `gripH` dick, `gripW`
 * breit, gerade über dem Kopf, 1,18), der Stiel bis `knob`, der Knopf (`knobW` breit, `knobH` hoch), der Schirm (`r`
 * Halbmesser, `lift` so hoch liegt sein Rand über dem Knopf, `fiber` so dick sind die Fasern), der Ring am Halt (`ring`
 * Halbmesser außen, `ringW` breit)
 */
export const SCHIRM = {
  grip: 1.26,
  gripH: 0.06,
  gripW: 0.62,
  knob: 2.02,
  knobW: 0.14,
  knobH: 0.07,
  r: 0.62,
  lift: 0.1,
  fiber: 0.03,
  ring: 0.42,
  ringW: 0.07,
} as const;

/** So hoch reicht das Modell über die Füße des Kinds (Oberkante des Schirms) */
export const SCHIRM_TOP = SCHIRM.knob + SCHIRM.knobH + SCHIRM.lift + SCHIRM.fiber;

/** Feinheit: Fasern des Schirms wie Haar, Stiel und Korn matt */
const SCHIRM_DRESS: Dress = {
  [C.schirm[0]]: { skin: 'haar' },
  [C.knopf[0]]: {},
  [C.stiel[0]]: {},
  [C.korn[0]]: {},
};

/** Ein Quader um die Mitte (f, r) */
const mid = (f: number, r: number, z: number, l: number, w: number, h: number, t: readonly [string, string]): Part => [
  f - l / 2,
  r - w / 2,
  z,
  l,
  w,
  h,
  t[0],
  t[1],
];

/** Eine runde Scheibe mit Halbmesser `r` um die Mitte in `n` Streifen quer (rund in jeder Drehung des Körpers) */
function disc(r: number, z: number, h: number, t: readonly [string, string], n = 5): Part[] {
  const out: Part[] = [];
  for (let k = 0; k < n; k++) {
    const [y0, y1] = [-r + (2 * r * k) / n, -r + (2 * r * (k + 1)) / n];
    const m = (y0 + y1) / 2;
    const half = Math.sqrt(Math.max(0, r * r - m * m));
    if (half > 0) out.push([-half, y0, z, 2 * half, y1 - y0, h, ...t]);
  }
  return out;
}

/**
 * Das Schirmchen ohne Kind: Griff (das Samenkorn quer), Stiel, Knopf und der runde Schirm aus Fasern. Die Fasern laufen
 * vom Knopf nach außen und steigen zum Rand hin an (innen eine tiefere Scheibe, außen ein Kranz höher), dazu acht
 * Strahlen, die man von unten sieht
 */
function schirmParts(): Part[] {
  const s = SCHIRM;
  const top = s.knob + s.knobH;
  const spokes: Part[] = [];
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const [c, n] = [Math.cos(a), Math.sin(a)];
    // je Strahl drei kleine Stücke vom Knopf zum Rand, jedes etwas höher (kein gedrehter Quader: stückweise)
    for (let j = 1; j <= 3; j++) {
      const d = (j / 3.4) * s.r;
      spokes.push(mid(c * d, n * d, top + (j / 3) * s.lift - s.fiber, 0.07, 0.07, s.fiber, C.schirm));
    }
  }
  return dress(
    [
      mid(0, 0, s.grip, 0.08, s.gripW, s.gripH, C.korn), // Samenkorn, quer wie ein Griff
      mid(0, 0, s.grip + s.gripH, 0.1, 0.1, 0.08, C.korn), // sein Kopf, aus dem der Stiel wächst
      mid(0, 0, s.grip + s.gripH + 0.08, 0.04, 0.04, s.knob - s.grip - s.gripH - 0.08, C.stiel),
      mid(0, 0, s.knob, s.knobW, s.knobW, s.knobH, C.knopf),
      ...spokes,
      ...disc(s.r * 0.55, top + s.lift * 0.4, s.fiber, C.schirm, 3), // innen tiefer
      // außen ein Kranz höher: vier Bögen aus der vollen Scheibe ohne ihre Mitte
      ...disc(s.r, top + s.lift, s.fiber, C.schirm).flatMap((p) => ring(p, s.r * 0.5)),
    ],
    SCHIRM_DRESS,
  );
}

/** Ein Streifen der Scheibe ohne das Stück in der Mitte (Halbmesser `inner`): der äußere Kranz des Schirms */
function ring(p: Part, inner: number): Part[] {
  const [f, r, z, l, w, h, side, top] = p;
  const m = r + w / 2;
  if (Math.abs(m) >= inner) return [p];
  const half = Math.sqrt(inner * inner - m * m);
  const out: Part[] = [];
  if (-half - f > 0.02) out.push([f, r, z, -half - f, w, h, side, top]);
  if (f + l - half > 0.02) out.push([half, r, z, f + l - half, w, h, side, top]);
  return out;
}

/** Die Figur hängt am Griff: beide Arme nach oben, die Hände am Samenkorn; Beine und alles andere wie immer */
function riderParts(): Part[] {
  const s = SCHIRM;
  // Ärmel, Bündchen und Hände stehen seitlich unter der Schulter (unter 0,72, ganz außen): nach oben über den Kopf
  const arm = ([, r, z, , , h]: Part) => z + h <= 0.72 && z >= 0.3 && (r <= -0.29 || r >= 0.21);
  return figureParts(LOOK).map((p): Part => {
    if (!arm(p)) return p;
    const [f, r, , l, w, h, ...rest] = p;
    const top = s.grip + s.gripH; // Oberkante der Hände: um den Griff
    if (h >= 0.25) return [f, r, 0.66, l, w, top - 0.08 - 0.66, ...rest]; // Ärmel von der Schulter bis an die Hand
    if (h <= 0.05) return [f, r, top - 0.08 - h, l, w, h, ...rest]; // Bündchen gleich unter der Hand
    return [f, r, top - h, l, w, h, ...rest]; // Hand am Griff
  });
}

/** Der goldene Ring am Halt bis zum ersten Flug: vier flache Stücke auf dem Moos um das Feld */
function ringParts(): Part[] {
  const { ring: r, ringW: w } = SCHIRM;
  const g: readonly [string, string] = [GOLD.side, GOLD.top];
  return [
    mid(r - w / 2, 0, 0, w, 2 * r, 0.02, g),
    mid(-r + w / 2, 0, 0, w, 2 * r, 0.02, g),
    mid(0, r - w / 2, 0, 2 * r - 2 * w, w, 0.02, g),
    mid(0, -r + w / 2, 0, 2 * r - 2 * w, w, 0.02, g),
  ];
}

const SCHIRM_PARTS = schirmParts();
const RIDER = riderParts();
const RING = ringParts();

/** Wie das Schirmchen aussieht: mit dem Kind daran (`rider`), mit goldenem Ring am Boden darunter (`gold`) */
export type SchirmLook = { rider: boolean; gold: boolean };

/** Schlüssel einer Variante (die 3D-Ansicht baut jede Form einmal) */
export const schirmKey = (l: SchirmLook) => `${+l.rider}${+l.gold}`;

/** Teile des Schirmchens in einer Variante (Ursprung: unter den Füßen des Kinds, auch ohne Kind) */
export const schirmchenParts = (l: SchirmLook): Part[] => [
  ...SCHIRM_PARTS,
  ...(l.rider ? RIDER : []),
  ...(l.gold ? RING : []),
];
