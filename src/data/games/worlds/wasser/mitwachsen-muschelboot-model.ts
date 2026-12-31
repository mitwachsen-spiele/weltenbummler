// Modell des Muschelboots, des Pendels der Wasserwelt (#235 W10b, Konzept „Das Fahrzeug: das Muschelboot“), nur im
// Paket der Wasserwelt (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene
// Voxel-Grafik, fein): eine rosa Muschelschale mit hellen Rippen auf vier Schaufelrädern in Blau und Holz, die Schale
// hinten zu einer hohen, eingerollten Spitze gedreht (dort sitzt Glitzi oben drauf, `MUSCHELBOOT_SPARE`, hoch wie im
// Ausguck-Korb des Seglers: so sieht man sie aus der Spielhöhe), vorn am Bug ein türkiser Wimpel mit kleiner Muschel. Die
// Schaufeln der Räder stehen in `WHEEL_STEPS` Stellungen (`turn`): Rollt das Boot, drehen sie sich wie zum Paddeln.
// Abends hängt eine kleine Laterne am Bug (`lit`). Bis zur ersten Fahrt hat der Tritt vorn einen goldenen Rand (nur dort
// kann das Kind etwas tun: einsteigen); sonst kein Gold, nichts Rotes. Dazu der Halteplatz aus Treibholz-Bohlen an beiden
// Halten. Das Rosa und die Rippen sind die der Muschelrutsche (`MUSCHEL_COLORS`): dieselbe Muschel der Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { MUSCHEL_COLORS } from './mitwachsen-muschelrutsche-model';
import { OTTER_IN_BOAT } from './mitwachsen-otter-model';

/** Farben des Muschelboots, je Seite und Oberseite, wo es zwei gibt */
export const MUSCHELBOOT_COLORS = {
  shell: MUSCHEL_COLORS.shell, // Muschelschale: Rosa wie die Muschelrutsche
  shellDeep: ['#d98aa1', '#eeb0c1'], // Innenseite und Unterkante der Schale: dunkleres Rosa
  rib: MUSCHEL_COLORS.rib, // helle Rippen
  pearl: ['#eec6cf', '#f7d7de'], // Sitz aus Perlmutt in der Schale (dort sitzt das Kind): blasses Rosa, kein Weiß
  wheel: ['#3f8fc0', '#5aa8d6'], // Scheiben der Schaufelräder: Blau
  paddle: ['#a88a6a', '#c2a37f'], // Schaufeln und Naben: Holz wie das Pfahlhaus
  hub: ['#e8d9b4', '#f2e6c6'],
  pennant: ['#3fb8b0', '#5fd0c8'], // Wimpel: Türkis
  pole: ['#8a6c50', '#9c7c5e'], // Stab des Wimpels
  lit: '#fff3c4', // Laterne an
  pad: ['#b89a74', '#cdb28c'], // Halteplatz aus Treibholz-Bohlen
  padSeam: '#9c7f5c',
} as const;
const C = MUSCHELBOOT_COLORS;

const HOLZ: Fine = { skin: 'holz' };
const LACK: Fine = { skin: 'lack' };
/** Feinheit: glatte, glänzende Schale (Lack), der Sitz matt, Holz an Schaufeln, Naben und Stab; Räder und Wimpel glatt */
const BOOT_DRESS: Dress = {
  [C.shell[0]]: LACK,
  [C.shellDeep[0]]: LACK,
  [C.pearl[0]]: {}, // matt: mit Lack glänzte der Sitz in 3D weiß wie eine Wanne
  [C.paddle[0]]: HOLZ,
  [C.pole[0]]: HOLZ,
  [C.pad[0]]: HOLZ,
  [C.lit]: { halo: true },
  [C.wheel[0]]: {},
  [C.pennant[0]]: {},
  [C.hub[0]]: {},
  [C.padSeam]: {},
  [GOLD.side]: {},
};

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Unterkante der Schale und der Boden innen, auf dem das Kind sitzt */
const KEEL = 0.16;
export const FLOOR = 0.3;
/** Oberkante der Bordwand */
export const RIM = 0.58;
/** Halbe Länge und halbe Breite der Schale */
const HL = 0.56;
export const HW = 0.36;
/** Mitte der Schaufelräder: vorn und hinten, quer außen an der Schale; Halbmesser */
const WHEEL_F = 0.34;
export const WHEEL_R = 0.22;
const WHEEL_W = 0.07;
/** So viele Stellungen haben die Schaufeln je Teilung (sechs Schaufeln: Teilung 60°, Stellungen je 20°) */
export const WHEEL_STEPS = 3;
const PADDLES = 6;
/** Oberkante der eingerollten Spitze hinten: Dort sitzt Glitzi */
export const TIP_Z = 1.4;
const TIP_F = -0.6;

/** Ein Schaufelrad bei (vorn `f`, rechts `r`, außen auf der Seite `side`), Schaufeln in Stellung `turn` */
function wheel(f: number, r: number, turn: number): Part[] {
  const R = WHEEL_R;
  const zc = R + 0.01;
  const w = WHEEL_W;
  const out: Part[] = [
    // die Scheibe: rund gestuft aus zwei gekreuzten Quadern, Blau
    [f - R * 0.9, r, zc - R * 0.62, R * 1.8, w, R * 1.24, ...C.wheel],
    [f - R * 0.62, r, zc - R * 0.9, R * 1.24, w, R * 1.8, ...C.wheel],
    // die Nabe außen, Holz
    [f - 0.05, r + (r > 0 ? w : -0.03), zc - 0.05, 0.1, 0.03, 0.1, ...C.paddle],
  ];
  // die Schaufeln: je drei Holzstücke längs eines Strahls, bis über den Rand der Scheibe hinaus. Mit `turn` dreht das Rad
  // wie beim Vorwärtsrollen und -paddeln (#353): oben nach vorn, unten nach hinten, der Winkel in (vorn, oben) fällt also
  const a0 = -(turn / WHEEL_STEPS) * ((2 * Math.PI) / PADDLES);
  const s = 0.06;
  for (let i = 0; i < PADDLES; i++) {
    const a = a0 + (i * 2 * Math.PI) / PADDLES;
    for (const d of [R * 0.55, R * 0.85, R * 1.12]) {
      const [df, dz] = [Math.cos(a) * d, Math.sin(a) * d];
      out.push([f + df - s / 2, r - 0.015, zc + dz - s / 2, s, w + 0.03, s, ...C.paddle]);
    }
  }
  return out;
}

/** Ein runder Ring (acht Ecken) um die Mitte (vorn `cf`, quer 0), Halbmesser `r`, Höhe `z` bis `z + h` */
const round = (cf: number, r: number, z: number, h: number, col: readonly [string, string]): Part[] => [
  [cf - r, -r * 0.62, z, 2 * r, r * 1.24, h, ...col],
  [cf - r * 0.62, -r, z, r * 1.24, 2 * r, h, ...col],
];

/**
 * Die Schale: Kiel, Wände mit hellen Rippen und gewelltem Rand (wie eine Jakobsmuschel), runder Bug, innen dunkleres
 * Rosa mit einem Sitz aus Perlmutt; hinten die hohe, eingerollte Spitze: drei runde Windungen, nach oben schmaler, mit
 * hellen Ringen dazwischen, oben nach vorn eingerollt (dort sitzt Glitzi)
 */
const SHELL: readonly Part[] = dress(
  [
    // Kiel und Boden: rund gestuft
    [-HL + 0.08, -HW + 0.08, KEEL, 2 * HL - 0.16, 2 * HW - 0.16, FLOOR - KEEL, ...C.shellDeep],
    [-HL + 0.02, -HW + 0.14, KEEL + 0.04, 2 * HL - 0.04, 2 * HW - 0.28, FLOOR - KEEL - 0.04, ...C.shellDeep],
    [-0.3, -0.2, FLOOR, 0.34, 0.4, 0.06, ...C.pearl], // Sitz aus Perlmutt über dem Boden, in 2D wie in 3D zu sehen
    // Bordwände links und rechts, zum Bug hin schmaler (drei Stufen)
    ...both([-HL, -HW, KEEL + 0.06, 1.3 * HL, 0.08, RIM - KEEL - 0.06, ...C.shell]),
    ...both([0.3 * HL, -HW + 0.05, KEEL + 0.08, 0.4 * HL, 0.08, RIM - KEEL - 0.1, ...C.shell]),
    ...both([0.7 * HL, -HW + 0.12, KEEL + 0.1, 0.26 * HL, 0.08, RIM - KEEL - 0.16, ...C.shell]),
    // Bug: rund zusammenlaufend
    [0.96 * HL, -HW + 0.18, KEEL + 0.1, 0.12, 2 * HW - 0.36, RIM - KEEL - 0.2, ...C.shell],
    [1.08 * HL, -HW + 0.24, KEEL + 0.12, 0.06, 2 * HW - 0.48, RIM - KEEL - 0.3, ...C.shell],
    // gewellter Rand oben: runde Buckel in hellem Rosa, je über einer Rippe
    ...[-0.46, -0.28, -0.1, 0.08].flatMap((f) => both([f - 0.02, -HW - 0.01, RIM - 0.02, 0.1, 0.1, 0.06, ...C.rib])),
    ...both([0.26, -HW + 0.04, RIM - 0.06, 0.1, 0.1, 0.05, ...C.rib]),
    [0.56, -0.1, RIM - 0.16, 0.08, 0.2, 0.06, ...C.rib],
    // Rippen außen auf den Wänden: helle, senkrechte Streifen, zum Bug kürzer
    ...[-0.42, -0.24, -0.06, 0.12].flatMap((f) =>
      both([f, -HW - 0.012, KEEL + 0.1, 0.035, 0.014, RIM - KEEL - 0.12, ...C.rib]),
    ),
    ...both([0.3, -HW + 0.038, KEEL + 0.12, 0.035, 0.014, RIM - KEEL - 0.18, ...C.rib]),
    // Rückwand, dann die eingerollte Spitze: drei runde Windungen, nach oben schmaler
    [-HL - 0.06, -HW + 0.06, KEEL + 0.04, 0.14, 2 * HW - 0.12, RIM + 0.06 - KEEL, ...C.shell],
    ...round(TIP_F, 0.24, RIM - 0.02, 0.3, C.shell),
    ...round(TIP_F, 0.25, RIM + 0.26, 0.04, C.rib),
    ...round(TIP_F - 0.01, 0.2, RIM + 0.3, 0.26, C.shell),
    ...round(TIP_F - 0.01, 0.21, RIM + 0.54, 0.04, C.rib),
    ...round(TIP_F, 0.16, RIM + 0.58, TIP_Z - RIM - 0.58, C.shell),
    // oben nach vorn eingerollt und ein Stück hinab: die Spitze der Muschel
    [TIP_F + 0.1, -0.11, TIP_Z - 0.16, 0.16, 0.22, 0.14, ...C.shell],
    [TIP_F + 0.22, -0.08, TIP_Z - 0.3, 0.1, 0.16, 0.18, ...C.shellDeep],
    [TIP_F + 0.25, -0.05, TIP_Z - 0.38, 0.06, 0.1, 0.1, ...C.shellDeep],
  ],
  BOOT_DRESS,
);

/** Wimpel vorn am Bug an einem dünnen Stab, weht nach hinten: Türkis, darauf eine kleine rosa Muschel */
const PENNANT: readonly Part[] = dress(
  [
    [0.86 * HL, -0.015, RIM - 0.1, 0.03, 0.03, 0.62, ...C.pole],
    [0.86 * HL - 0.3, -0.01, RIM + 0.3, 0.3, 0.02, 0.2, ...C.pennant],
    [0.86 * HL - 0.42, -0.01, RIM + 0.34, 0.12, 0.02, 0.12, ...C.pennant],
    [0.86 * HL - 0.5, -0.01, RIM + 0.37, 0.08, 0.02, 0.05, ...C.pennant],
    [0.86 * HL - 0.2, -0.016, RIM + 0.34, 0.1, 0.032, 0.1, ...C.shell],
    [0.86 * HL - 0.18, -0.016, RIM + 0.44, 0.06, 0.032, 0.03, ...C.shell],
  ],
  BOOT_DRESS,
);

/** Die Figur sitzt im Perlmutt der Schale, ohne Beine; die Bordwand reicht ihr bis zur Hüfte */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f + 0.02, r, z - 0.12 + FLOOR, ...rest]);

/** Tritt vorn unter dem Bug, bis zur ersten Fahrt mit goldenem Rand: Hier steigt man ein */
const STEP: readonly Part[] = dress(
  [
    [HL + 0.02, -0.2, 0.1, 0.16, 0.4, 0.05, ...C.paddle],
    [HL + 0.01, -0.21, 0.14, 0.18, 0.42, 0.035, GOLD.side, GOLD.top],
  ],
  BOOT_DRESS,
);
/** Der Tritt ohne Gold (nach der ersten Fahrt) */
const PLAIN_STEP: readonly Part[] = dress([[HL + 0.02, -0.2, 0.1, 0.16, 0.4, 0.07, ...C.paddle]], BOOT_DRESS);

/** Laterne am Stab des Wimpels: abends an (`halo`), sonst nicht da */
const LANTERN: readonly Part[] = dress(
  [
    [0.86 * HL + 0.03, -0.05, RIM + 0.06, 0.1, 0.1, 0.12, C.lit, C.lit],
    [0.86 * HL + 0.02, -0.06, RIM + 0.18, 0.12, 0.12, 0.02, ...C.pole],
  ],
  BOOT_DRESS,
);

/**
 * Glitzi sitzt hinten oben auf der eingerollten Spitze der Muschel (`RideSpec.perch`, `RideBody.spare`): verkleinert,
 * hoch über dem Kopf des Kinds, von jeder Seite zu sehen
 */
export const MUSCHELBOOT_SPARE = { f: TIP_F, r: 0, z: TIP_Z, scale: 0.5 } as const;

/**
 * Wo die drei Otter im Muschelboot sitzen (#235 W11, Fahrt der Öffnung): wach (`wach`: der große mitten im Perlmutt, die
 * kleinen hinten an der Spitze), zur Seite gerückt, solange das Kind darin sitzt (`seite`: der große vorn am Bug), oder
 * eingerollt, wenn sie seit dem Abend schlafen (`schlaeft`)
 */
export type OtterSeat = 'wach' | 'seite' | 'schlaeft';
/** Lage der drei Otter je Sitz: [vorn, rechts] in der Schale */
const OTTER_AT: Readonly<Record<OtterSeat, readonly (readonly [number, number])[]>> = {
  wach: [
    [0.08, 0],
    [-0.28, 0.16],
    [-0.28, -0.16],
  ],
  seite: [
    [0.4, 0],
    [-0.3, 0.19],
    [-0.3, -0.19],
  ],
  schlaeft: [
    [0.12, 0],
    [-0.26, 0.15],
    [-0.26, -0.15],
  ],
};

/** Die drei Otter im Boot (`seat`): sitzend oder eingerollt, auf dem Boden der Schale */
const ottersIn = (seat: OtterSeat): Part[] =>
  OTTER_AT[seat].flatMap(([f, r], i) =>
    OTTER_IN_BOAT[seat === 'schlaeft' ? 'curl' : 'sit'][i]!.map(([pf, pr, pz, ...rest]): Part => [
      pf + f,
      pr + r,
      pz + FLOOR - 0.02,
      ...rest,
    ]),
  );

/**
 * Wie das Muschelboot gerade aussieht: Stellung der Schaufeln (`turn`, 0 … `WHEEL_STEPS` − 1), Laterne, Figur, goldener
 * Tritt, die Otter (W11)
 */
export type MuschelbootLook = { turn?: number; lit?: boolean; rider?: boolean; gold?: boolean; otter?: OtterSeat };

/** Schlüssel des Modells zu einem Aussehen (je Aussehen ein Modell): Stellung, dann die Schalter, zuletzt die Otter */
export const muschelbootKey = (k: MuschelbootLook): string =>
  `${k.turn ?? 0}:${+!!k.lit}${+!!k.rider}${+!!k.gold}${k.otter ? `:${k.otter}` : ''}`;

/** Das Muschelboot in diesem Aussehen */
export const muschelbootParts = (k: MuschelbootLook): Part[] => {
  const t = (((k.turn ?? 0) % WHEEL_STEPS) + WHEEL_STEPS) % WHEEL_STEPS;
  const side = HW + 0.02;
  return [
    ...SHELL,
    ...dress(
      [
        ...wheel(WHEEL_F, side, t),
        ...wheel(-WHEEL_F, side, t),
        ...wheel(WHEEL_F, -side - WHEEL_W, t),
        ...wheel(-WHEEL_F, -side - WHEEL_W, t),
      ],
      BOOT_DRESS,
    ),
    ...PENNANT,
    ...(k.gold ? STEP : PLAIN_STEP),
    ...(k.lit ? LANTERN : []),
    ...(k.rider ? FIGURE : []),
    ...(k.otter ? ottersIn(k.otter) : []),
  ];
};

/** Halteplatz aus Treibholz-Bohlen, flach unter dem Boot (an beiden Halten) */
export const MUSCHELBOOT_PAD: readonly Part[] = dress(
  [
    [-0.6, -0.5, 0, 1.2, 1.0, 0.02, ...C.pad],
    [-0.21, -0.5, 0.02, 0.02, 1.0, 0.002, C.padSeam, C.padSeam],
    [0.19, -0.5, 0.02, 0.02, 1.0, 0.002, C.padSeam, C.padSeam],
  ],
  BOOT_DRESS,
);
