// Modelle der Öffnung der Wasserwelt (#235 W11, Konzept „So kommen wir hin: das Öffnen“, „Der Bote: die Otter-Familie“
// und „Fahrt und Ritual am Tor“), nur im Paket der Wasserwelt (Teile wie in `front.ts`: vorn, rechts, unten, Länge,
// Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): die drei Otter (ein großer, zwei kleine; braun mit heller Brust
// und Schnauze, kleine runde Ohren, langer runder Schwanz) aufrecht (`OTTER_UP`, auch ihr Umriss in „Noch nicht“), beim
// Klatschen mit den Pfoten vor der Brust zusammen (`clap`), sitzend im Muschelboot (`sit`), eingerollt im Schlaf (`curl`)
// und schwimmend, nur Kopf und Schultern über dem Wasser (`swim`); die große rosa Jakobsmuschel der Nacht auf der
// Bettdecke (`MUSCHEL_NACHT`, in der Mitte ein sanfter Glanz, sonst sähe man sie nachts nicht); die vier Wellensteine vor
// dem Muscheltor (flache, runde helle Steine mit einer Welle obenauf), dunkel, leuchtend (`lit`: Oberseite und Welle
// hell türkis, darüber ein weicher Schein) und, solange das Kind auf sie treten kann, mit goldenem Rand (Aktion); Spritzer, wenn die
// kleinen Otter ins Becken tauchen. Kein Rot, Gold nur am Rand der Wellensteine; alles rund, nichts Spitzes.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { MUSCHEL_COLORS } from './mitwachsen-muschelrutsche-model';

/** Farben der Öffnung der Wasserwelt (eine Quelle für Modelle und Tests) */
export const OTTER_COLORS = {
  fur: '#8a6248', // Otterbraun
  furTop: '#9c7458',
  deep: '#6c4a36', // Pfoten, Ohren, Schwanz
  light: '#e9d4b4', // helle Brust und Schnauze
  eye: '#2b2420',
  nose: '#3a2b26',
  whisker: '#f4ead8',
  shell: MUSCHEL_COLORS.shell[0], // die rosa Jakobsmuschel: das Rosa des Muscheltors und der Muschelrutsche …
  shellTop: MUSCHEL_COLORS.shell[1],
  shellDeep: '#d98aa1',
  rib: MUSCHEL_COLORS.rib[1], // … mit hellen Rippen
  shine: '#fff2f6', // ihr Glanz in der Mitte schimmert sanft (`halo`), so sieht man sie nachts
  stone: '#aab4b8', // Wellenstein: heller, glatter Stein, kühl wie das Riff …
  stoneTop: '#c9d3d6',
  stoneDeep: '#8d979c',
  wave: '#7cc4d8', // … obenauf eine Welle, dunkel, solange er schläft
  waveLit: '#9ff0f6', // leuchtet hell türkis, wenn das Kind auf ihn tritt (`halo`), nie Gold
  waveGlow: '#e6fdff',
  splash: '#b8e2ff', // Spritzer beim Tauchen
  splashTop: '#eef8ff',
} as const;
const C = OTTER_COLORS;
const FELL = { skin: 'fell' } as const;
/** Feinheit: Fell auf den Ottern; die Muschel lackglatt; die leuchtende Welle und der Glanz schimmern (`halo`) */
const OTTER_DRESS: Dress = {
  [C.fur]: FELL,
  [C.furTop]: FELL,
  [C.deep]: FELL,
  [C.shell]: { skin: 'lack' },
  [C.shine]: { halo: true },
  [C.waveGlow]: { halo: true },
};

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Kopf eines Otters, Unterkante `z`, Hinterkante `back`: rund, helle Schnauze mit Barthaaren, Nase, Augen, kleine Ohren */
function head(back: number, z: number): Part[] {
  const L = 0.13;
  const front = back + L;
  return [
    [back, -0.07, z, L, 0.14, 0.11, C.fur, C.furTop],
    [back + 0.02, -0.055, z + 0.11, L - 0.04, 0.11, 0.02, C.fur, C.furTop], // runder Scheitel
    [front, -0.045, z + 0.005, 0.045, 0.09, 0.055, C.light, C.light], // breite helle Schnauze
    [front + 0.045, -0.018, z + 0.04, 0.008, 0.036, 0.022, C.nose], // Nase
    ...both([front + 0.03, 0.045, z + 0.02, 0.006, 0.05, 0.006, C.whisker]), // Barthaare
    ...eyes(front + 0.004, 0.068, z + 0.062, 0.022, 0.024, 0.02, C.eye),
    ...both([back + 0.02, 0.06, z + 0.1, 0.03, 0.02, 0.025, C.deep]), // kleine runde Ohren
  ];
}

/** Aufrecht: auf den Hinterbeinen, die Vorderpfoten vor dem Bauch, der lange Schwanz liegt hinten am Boden */
const UP: readonly Part[] = [
  ...both([-0.02, 0.01, 0, 0.1, 0.05, 0.03, C.deep]), // Füße
  [-0.11, -0.11, 0.02, 0.2, 0.22, 0.14, C.fur, C.furTop], // runder, kräftiger Hinterleib
  [-0.085, -0.09, 0.16, 0.16, 0.18, 0.2, C.fur, C.furTop], // Körper
  [0.07, -0.055, 0.08, 0.006, 0.11, 0.26, C.light], // helle Brust
  ...both([0.07, 0.0, 0.22, 0.045, 0.035, 0.05, C.deep]), // Vorderpfoten vor dem Bauch
  ...head(-0.07, 0.36),
  [-0.27, -0.04, 0, 0.17, 0.08, 0.05, C.fur, C.furTop], // kräftiger, runder Schwanz, zur Spitze schmaler
  [-0.33, -0.03, 0, 0.06, 0.06, 0.04, C.deep],
];

/** Klatschen: aufrecht, die Vorderpfoten vor der Brust zusammen (die Kleinen klatschen, im Bild im Wechsel mit `UP`) */
const CLAP: readonly Part[] = [
  ...UP.filter((_, i) => i < 5 || i > 6),
  [0.08, -0.03, 0.3, 0.06, 0.06, 0.05, C.deep], // die Pfoten zusammen vor der Brust
];

/** Sitzend (im Muschelboot): auf dem Hinterleib, der Schwanz um die Füße gelegt */
const SIT: readonly Part[] = [
  [-0.1, -0.09, 0, 0.19, 0.18, 0.12, C.fur, C.furTop],
  [-0.075, -0.07, 0.12, 0.14, 0.14, 0.14, C.fur, C.furTop],
  [0.065, -0.05, 0.06, 0.006, 0.1, 0.18, C.light],
  ...both([0.065, 0.0, 0.14, 0.04, 0.035, 0.045, C.deep]),
  ...head(-0.07, 0.26),
  [0.04, -0.12, 0, 0.08, 0.24, 0.04, C.fur, C.furTop], // Schwanz vorn um die Füße
];

/** Eingerollt im Schlaf: ein runder Ball, der Kopf auf dem Schwanz */
const CURL: readonly Part[] = [
  [-0.13, -0.12, 0, 0.26, 0.24, 0.12, C.fur, C.furTop],
  [-0.09, -0.09, 0.12, 0.18, 0.18, 0.03, C.fur, C.furTop],
  [0.1, -0.06, 0.0, 0.09, 0.12, 0.08, C.fur, C.furTop], // Kopf vorn
  [0.19, -0.04, 0.01, 0.03, 0.08, 0.04, C.light, C.light],
  ...both([0.19, 0.012, 0.05, 0.004, 0.035, 0.008, C.eye]), // geschlossene Augen: Striche
  [-0.16, -0.14, 0, 0.3, 0.04, 0.04, C.fur, C.furTop], // Schwanz um den Körper
];

/** Schwimmend: nur Kopf und Schultern über dem Wasser (`z` 0 ist die Wasserlinie) */
const SWIM: readonly Part[] = [[-0.08, -0.08, -0.06, 0.16, 0.16, 0.1, C.fur, C.furTop], ...head(-0.07, 0.02)];

/** Ein Modell um `k` vergrößert oder verkleinert, von der Mitte und vom Boden aus */
export const scaled = (parts: readonly Part[], k: number): Part[] =>
  parts.map(([f, r, z, l, w, h, ...rest]): Part => [f * k, r * k, z * k, l * k, w * k, h * k, ...rest]);

/** Die drei der Familie: ein großer, zwei kleine (das Modell ist für einen kleinen gebaut; der große reicht dem Kind bis zur Schulter) */
export const OTTER_SIZES = [2.5, 1.85, 1.8] as const;
/** Im Muschelboot sitzen sie kleiner (die Schale ist gut ein Feld lang) */
export const OTTER_BOAT_SIZES = [1.35, 1.0, 0.98] as const;
/** Haltungen eines Otters */
export type OtterPose = 'up' | 'clap' | 'sit' | 'curl' | 'swim';
const POSES: Readonly<Record<OtterPose, readonly Part[]>> = { up: UP, clap: CLAP, sit: SIT, curl: CURL, swim: SWIM };
const fine = (p: readonly Part[]) => dress(p, OTTER_DRESS);

/** Aufrecht (Grundform): ihr Umriss in „Noch nicht“ und ihr Modell unter den Wesen (`SPECIES.otter`) */
export const OTTER_UP: readonly Part[] = UP;
/** Fein, für die Arten des Kerns (`WorldPack.models`) */
export const OTTER_FINE: readonly Part[] = fine(UP);
/** Je Haltung und Otter (groß, klein, klein) das feine Modell */
export const OTTER_MODELS: Readonly<Record<OtterPose, readonly (readonly Part[])[]>> = Object.fromEntries(
  (Object.keys(POSES) as OtterPose[]).map((p) => [p, OTTER_SIZES.map((k) => fine(scaled(POSES[p], k)))]),
) as unknown as Record<OtterPose, readonly (readonly Part[])[]>;
/** Je Haltung im Muschelboot (sitzend oder eingerollt) und Otter das kleinere Modell */
export const OTTER_IN_BOAT: Readonly<Record<'sit' | 'curl', readonly (readonly Part[])[]>> = {
  sit: OTTER_BOAT_SIZES.map((k) => fine(scaled(SIT, k))),
  curl: OTTER_BOAT_SIZES.map((k) => fine(scaled(CURL, k))),
};

/** Mitten (quer) der fünf Rippen und Bögen am Rand der Muschel der Nacht */
const RIBS = [-0.16, -0.08, 0, 0.08, 0.16] as const;

/**
 * Die rosa Jakobsmuschel der Nacht auf der Bettdecke (Konzept: „Sie passt zum Muschelbogen des Tores“; Review W11:
 * größer und deutlich als Muschel zu lesen, wie die große Sandrose der Wüste): hinten das Schloss mit zwei eckigen
 * Ohren, davor ein gewölbter Fächer, nach vorn breiter, vorn fünf runde Bögen am Rand; fünf helle, erhabene Rippen laufen
 * vom Schloss in die Bögen, dazwischen dunklere Rillen. In der Mitte ein heller Glanz, der sanft schimmert (`halo`).
 * Rosa, nicht rot; 0,44 Felder breit, liegt flach
 */
export const MUSCHEL_NACHT: readonly Part[] = dress(
  [
    [-0.22, -0.05, 0, 0.06, 0.1, 0.04, C.shellDeep, C.shell], // Schloss …
    ...both([-0.23, 0.05, 0, 0.07, 0.07, 0.03, C.shellDeep, C.shell]), // … mit zwei Ohren
    [-0.16, -0.1, 0, 0.08, 0.2, 0.06, C.shellDeep, C.shellDeep], // Fächer, nach vorn breiter und gewölbt …
    [-0.08, -0.15, 0, 0.08, 0.3, 0.08, C.shellDeep, C.shellDeep],
    [0.0, -0.19, 0, 0.08, 0.38, 0.09, C.shellDeep, C.shellDeep],
    [0.08, -0.21, 0, 0.07, 0.42, 0.08, C.shellDeep, C.shellDeep],
    // … vorn fünf runde Bögen am Rand
    ...RIBS.map((r): Part => [0.15, r - 0.035, 0, 0.05, 0.07, 0.065, C.shellDeep, C.shell]),
    // die Rippen: hell und erhaben, außen kürzer (der Fächer ist hinten schmal)
    ...RIBS.map((r): Part => {
      const from = Math.abs(r) > 0.1 ? 0.0 : Math.abs(r) > 0.04 ? -0.08 : -0.16;
      const top = Math.abs(r) > 0.1 ? 0.08 : 0.09;
      return [from, r - 0.022, 0, 0.2 - from, 0.044, top + 0.012, C.shell, C.shellTop];
    }),
    [0.0, -0.03, 0.1, 0.06, 0.06, 0.02, C.shine, C.shine], // der Glanz in der Mitte
  ],
  OTTER_DRESS,
);

/** So weit (Felder, von der Mitte) reicht ein Wellenstein höchstens: Sein goldener Rand liegt ganz außerhalb */
export const STONE_HALF = 0.3;

/**
 * Ein Wellenstein: flach und rund (zwei gekreuzte Quader), obenauf eine Welle. `lit`: Er leuchtet (Review W11, vorher
 * wechselte nur die Farbe der kleinen Welle): Seine Oberseite wird hell türkis, die Welle weiß-türkis, und über ihr
 * liegt ein weicher Schein (`halo`, wie die Mitte des Wach-Sterns), in 2D wie in 3D
 */
export function wellensteinParts(lit: boolean): Part[] {
  const [wave, crest] = lit ? [C.waveLit, C.waveGlow] : [C.wave, C.wave];
  const S = STONE_HALF;
  return dress(
    [
      [-S, -0.21, 0, 2 * S, 0.42, 0.09, C.stoneDeep, lit ? C.waveLit : C.stoneTop],
      [-0.21, -S, 0, 0.42, 2 * S, 0.09, C.stoneDeep, lit ? C.waveLit : C.stoneTop],
      [-0.16, -0.16, 0.09, 0.32, 0.32, 0.02, lit ? C.waveLit : C.stone, lit ? C.waveGlow : C.stoneTop],
      // die Welle: auf und ab, drei Bögen quer über den Stein
      [-0.16, -0.03, 0.11, 0.08, 0.06, 0.02, wave, crest],
      [-0.08, -0.06, 0.11, 0.08, 0.06, 0.03, wave, crest],
      [0.0, -0.03, 0.11, 0.08, 0.06, 0.02, wave, crest],
      [0.08, -0.06, 0.11, 0.08, 0.06, 0.03, wave, crest],
      // der Schein über dem leuchtenden Stein: schimmert weich (`halo`), wirft keinen Schatten
      ...(lit
        ? [
            [
              -0.1,
              -0.1,
              0.14,
              0.2,
              0.2,
              0.03,
              C.waveGlow,
              C.waveGlow,
              undefined,
              { halo: true, noShadow: true },
            ] as Part,
          ]
        : []),
    ],
    OTTER_DRESS,
  );
}
export const WELLENSTEIN: readonly Part[] = wellensteinParts(false);
export const WELLENSTEIN_LIT: readonly Part[] = wellensteinParts(true);

/**
 * Goldener Rand um einen Wellenstein, solange das Kind auf ihn treten kann (Aktion), flach auf dem Boden: ein schmaler
 * Ring aus vier Leisten ganz außerhalb des Steins (Review W11: vorher zwei Platten unter ihm, in 2D deckten sie ihn ganz
 * zu), wie der Rand der trockenen Mulde der Wüste (`MULDE_GOLD`)
 */
export const WELLE_GOLD: readonly Part[] = (() => {
  const [i, o] = [STONE_HALF + 0.04, STONE_HALF + 0.1]; // innen, außen
  return [
    [-o, -o, 0, 2 * o, o - i, 0.02, GOLD.side, GOLD.top],
    [-o, i, 0, 2 * o, o - i, 0.02, GOLD.side, GOLD.top],
    [-o, -i, 0, o - i, 2 * i, 0.02, GOLD.side, GOLD.top],
    [i, -i, 0, o - i, 2 * i, 0.02, GOLD.side, GOLD.top],
  ];
})();

/** Ein Spritzer, wenn ein kleiner Otter ins Becken taucht */
export const SPRITZER: readonly Part[] = [[-0.04, -0.04, 0, 0.08, 0.08, 0.08, C.splash, C.splashTop]];
