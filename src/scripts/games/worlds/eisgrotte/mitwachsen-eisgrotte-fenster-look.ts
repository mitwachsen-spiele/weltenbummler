// Die Eisgrotte von innen – Bild der freien Fenster (#255 X3d), gleich für 2D und 3D – rein, ohne DOM und Three.js; aus
// mitwachsen-eisgrotte-geschichte-look.ts, die daraus je freies Fenster einen Körper macht. Pustet Jonas ein Fenster
// frei, legt sich klares Glas von der Mitte nach außen darüber, ein paar Reifkörnchen wirbeln zu ihm hin davon, und
// dahinter steckt sein Stück Geschichte: Eisblumen (in jedem Fenster anders), der Schal des Pinguins oder der alte
// Schlitten (Hub-Seite: „Hinter jedem steckt ein Stück Geschichte: der Schal des Pinguins, ein alter Schlitten, ein
// schlafender Silberfisch, Eisblumen“; der Silberfisch ist ein Wesen, -wesen-look.ts). Teile im Körper vor dem Fenster:
// vorn (zum Fenster), rechts, unten. Kein Gold, kein Rot, kein Lila.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Zone 4 und die Geschichte (#255 X3d)“)

import type { Fine, Part } from '../../../../lib/games/front';
import type { FensterBild } from './mitwachsen-eisgrotte-geschichte';

/** Farben hinter dem Glas: klares Glas, Reif, Eisblumen, der Schal, Holz und Seil des Schlittens */
export const FENSTER_COLORS = {
  clear: '#bfe4f6',
  clearTop: '#e4f4fc',
  frost: '#f4faff',
  fern: '#ffffff',
  fernBlue: '#d6f2ff',
  scarf: '#3fb4c8',
  scarfDeep: '#2f7fa8',
  scarfLight: '#f4fbff',
  hook: '#a8d8f0',
  wood: '#8a6040',
  woodTop: '#a8784e',
  woodDark: '#6e4a2c',
  rope: '#d8c8a8',
} as const;
const C = FENSTER_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };

/** Ein Quader im Körper (Blick nach vorn): vorn, rechts, unten, tief, breit, hoch (nicht um die Mitte) */
const q = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f, r, z, d, w, h, color, top ?? color, undefined, fine];

/**
 * Wo das klare Glas liegt (vorn, Felder von der Mitte des Felds davor): gerade vor dem beschlagenen Glas des Aussehens
 * (das liegt 0,08 tief an der Wand, also ab 0,42), das Bild dahinter noch einen Hauch davor; Unter- und Oberkante wie
 * das beschlagene Glas (0,4 bis 1,6 über dem Boden)
 */
export const GLAS = { f: 0.405, d: 0.012, z0: 0.4, z1: 1.6 } as const;

/**
 * Eisblumen hinter dem Glas: je Hälfte des Fensters eine Ranke, die von unten aufsteigt und sich verzweigt (weiße,
 * schmale Striche), dazu ein paar helle Kristalle; `seed` macht jedes Fenster anders
 */
export function eisblumenParts(seed: number): Part[] {
  const f = GLAS.f - 0.008;
  const out: Part[] = [];
  for (const side of [-1, 1]) {
    const r0 = side * 0.5 + ((seed * 7 + (side > 0 ? 3 : 0)) % 5) * 0.03 - 0.06;
    const tall = 0.75 + ((seed * 3 + side + 2) % 4) * 0.06;
    out.push(q(f, r0 - 0.015, GLAS.z0 + 0.05, 0.006, 0.03, tall, C.fern)); // Stiel
    for (let k = 0; k < 4; k++) {
      const z = GLAS.z0 + 0.2 + k * (tall / 4.6);
      const len = 0.12 + ((seed + k) % 3) * 0.04;
      // Zweige nach links und rechts, schräg aufsteigend in zwei Stufen
      for (const s of [-1, 1]) {
        out.push(q(f, s > 0 ? r0 : r0 - len, z, 0.006, len, 0.025, C.fern));
        out.push(q(f, s > 0 ? r0 + len - 0.025 : r0 - len, z + 0.025, 0.006, 0.025, 0.06, C.fernBlue));
      }
    }
    out.push(q(f, r0 - 0.04, GLAS.z0 + 0.05 + tall, 0.006, 0.08, 0.08, C.fern, C.fern, GLOW)); // Kristall oben
  }
  return out;
}

/** Der Schal des Pinguins hinter dem Glas: an einem Haken aus Eis, türkis und weiß gestreift, beide Enden mit Fransen */
export function schalParts(): Part[] {
  const f = GLAS.f - 0.01;
  const out: Part[] = [q(f, -0.06, 1.4, 0.008, 0.12, 0.08, C.hook, C.hook)];
  // über den Haken gelegt: zwei Enden hängen herab, eins länger, beide in Streifen
  const end = (r: number, from: number, n: number) => {
    for (let i = 0; i < n; i++)
      out.push(q(f, r, from - (i + 1) * 0.14, 0.008, 0.2, 0.14, i % 2 ? C.scarfLight : C.scarf));
    for (let k = 0; k < 4; k++)
      out.push(q(f, r + 0.02 + k * 0.05, from - n * 0.14 - 0.08, 0.008, 0.02, 0.08, C.scarfDeep));
  };
  out.push(q(f, -0.22, 1.36, 0.008, 0.44, 0.1, C.scarf)); // über dem Haken
  end(-0.24, 1.38, 5);
  end(0.06, 1.38, 3);
  return out;
}

/** Der alte Schlitten hinter dem Glas, von der Seite: zwei Kufen (vorn hochgebogen), drei Latten, ein Seil */
export function schlittenParts(): Part[] {
  const f = GLAS.f - 0.01;
  const z = GLAS.z0 + 0.12;
  const out: Part[] = [
    q(f, -0.7, z, 0.008, 1.2, 0.05, C.woodDark), // Kufe
    q(f, 0.5, z + 0.05, 0.008, 0.06, 0.08, C.woodDark), // hochgebogen in zwei Stufen
    q(f, 0.55, z + 0.13, 0.008, 0.06, 0.1, C.woodDark),
    q(f, -0.6, z + 0.25, 0.008, 1.12, 0.07, C.wood, C.woodTop), // Sitz
  ];
  for (const r of [-0.5, -0.05, 0.38]) out.push(q(f, r, z + 0.05, 0.008, 0.06, 0.2, C.wood, C.woodTop)); // Streben
  // das Seil vorn: in zwei Bögen
  out.push(q(f, 0.6, z + 0.22, 0.008, 0.18, 0.025, C.rope), q(f, 0.76, z + 0.05, 0.008, 0.025, 0.19, C.rope));
  return out;
}

/** Das Bild hinter einem freien Fenster (der Silberfisch ist ein Wesen und braucht keins) */
export function bildParts(bild: FensterBild, seed: number): Part[] {
  if (bild === 'eisblumen') return eisblumenParts(seed);
  if (bild === 'schal') return schalParts();
  if (bild === 'schlitten') return schlittenParts();
  return [];
}

/**
 * Das klare Glas eines Fensters (`p` 0 … 1: so weit ist der Beschlag gewichen, von der Mitte jeder Hälfte nach außen);
 * je Hälfte (ein Feld) eine Scheibe 0,8 breit
 */
export function glasParts(p: number): Part[] {
  if (p <= 0) return [];
  const w = 0.8 * p;
  const h = (GLAS.z1 - GLAS.z0) * p;
  const z = GLAS.z0 + (GLAS.z1 - GLAS.z0 - h) / 2;
  return [-0.5, 0.5].map((m) => q(GLAS.f, m - w / 2, z, GLAS.d, w, h, C.clear, C.clearTop));
}

/** Ab so viel gewichenem Beschlag (0 … 1) ist das Stück Geschichte hinter dem Glas zu sehen */
export const BILD_AB = 0.6;

/** So viele Reifkörnchen wirbeln beim Freipusten davon */
export const REIF = 6;

/** Reifkörnchen, die beim Freipusten (`p` 0 … 1) vom Glas zur Figur hin davon wirbeln und vergehen */
export function reifParts(p: number): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < REIF; i++) {
    const r = (i - (REIF - 1) / 2) * 0.3;
    const out_ = p * (0.5 + (i % 3) * 0.15); // nach hinten, zur Figur
    const z = 0.7 + (i % 2) * 0.5 + p * 0.4;
    const s = 0.05 * (1 - p) + 0.015;
    out.push(q(GLAS.f - out_, r + Math.sin(p * 6 + i) * 0.08, z, s, s, s, C.frost, C.frost, GLOW));
  }
  return out;
}
