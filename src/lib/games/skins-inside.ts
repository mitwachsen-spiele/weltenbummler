// Feine Muster für drinnen (#234 P7, Spieltest vom 24.12.2026: „mehr Abwechslung“, „Hieroglyphen auf jeden Fall“):
// Sandsteinziegel für Wände, Bodenplatten und ein gemaltes Band mit eigenen Bildzeichen. Teil der Muster in skins.ts
// (eigene Datei nur der Länge wegen); gezeichnet mit demselben Stift in Einheiten der Kachel (0 … 64), neutral in Grau
// mit Deckkraft, rein und deterministisch. Keine echten Hieroglyphen, nichts aus fremden Spielen: eigene, einfache Bilder.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Feine Muster drinnen (#234 P7)“)

import { bezier } from './raster';

type Pt = readonly [number, number];

/** Der Stift der Muster (`Pen` in skins.ts): Linie, Ellipse, Rechteck, Verlauf in Einheiten der Kachel */
export type SkinPen = {
  line(pts: readonly Pt[], w: number, g: number, a: number): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, g: number, a: number): void;
  rect(x: number, y: number, w: number, h: number, g: number, a: number): void;
  fill(x: number, y: number, w: number, h: number, f: (x: number, y: number) => readonly [number, number]): void;
};

const DARK = 0;
const LIGHT = 1;

/** Feine Körnung: kleine helle und dunkle Pünktchen (Sandstein, Platten) */
function grains(p: SkinPen, R: () => number, n: number, dark: number, light: number) {
  for (let i = 0; i < n; i++) {
    const dk = R() < 0.55;
    p.ellipse(
      R() * 64,
      R() * 64,
      0.4 + R() * 0.4,
      0.3 + R() * 0.3,
      R() * Math.PI,
      dk ? DARK : LIGHT,
      dk ? dark : light,
    );
  }
}

/**
 * Sandsteinziegel (#234 P7): vier Lagen zu 16 Einheiten, Ziegel 32 breit im Läuferverband (je Lage um 16 versetzt).
 * Alle Fugen liegen im Inneren der Kachel (nie auf ihrem Rand), jeder Ziegel hat einen eigenen, leisen Ton, darunter eine
 * helle Lippe, dazu feine Schichtlinien und Körnung. Wenig Kontrast (Plan „Ruhige Wände“: nichts flimmert beim Drehen)
 */
export function sandstein(p: SkinPen, R: () => number) {
  for (let r = 0; r < 4; r++) {
    const y = 4 + r * 16; // Lagerfuge über der Lage
    const off = 8 + (r % 2) * 16; // Stoßfugen dieser Lage
    for (let k = 0; k < 2; k++) {
      const x = off + k * 32;
      const lt = R() < 0.5;
      p.rect(x + 0.6, y + 0.6, 30.8, 14.8, lt ? LIGHT : DARK, 0.03 + R() * 0.06);
      // Schichtlinie quer durch den Ziegel, leicht gewellt
      const sy = y + 5 + R() * 7;
      p.line(
        bezier([x + 3, sy], [x + 11, sy + (R() - 0.5) * 2], [x + 21, sy + (R() - 0.5) * 2], [x + 29, sy]),
        0.6,
        LIGHT,
        0.07,
      );
      p.line(
        [
          [x, y],
          [x, y + 16],
        ],
        1.2,
        DARK,
        0.26,
      );
    }
    p.line(
      [
        [0, y],
        [64, y],
      ],
      1.3,
      DARK,
      0.26,
    );
    p.line(
      [
        [0, y + 1.3],
        [64, y + 1.3],
      ],
      0.7,
      LIGHT,
      0.1,
    );
  }
  grains(p, R, 110, 0.13, 0.11);
  // ein paar kleine Abplatzer an den Ecken
  for (let i = 0; i < 4; i++) p.ellipse(R() * 64, 4 + Math.floor(R() * 4) * 16 + 1.5, 1.4, 0.8, 0, DARK, 0.12);
}

/** Spielarten der Bodenplatte (Review P7: nicht auf jeder Platte derselbe Riss an derselben Stelle) */
export const PLATTE_ARTEN = 3;

/**
 * Bodenplatte (#234 P7): eine große Platte je Feld, die Fuge genau auf dem Rand der Kachel (so liegen Platten Feld an
 * Feld), innen leicht ausgetreten (Mitte heller) und Körnung. Drei Spielarten (`art`), je Feld fest gewählt
 * (mitwachsen-inside-look.ts): 0 ein Haarriss mit Abzweig oben rechts und eine abgeschlagene Ecke unten links, 1 ein
 * kürzerer Riss unten und die Ecke oben rechts, 2 ganz ohne Riss, nur zwei kleine Abplatzer. Fuge und Lippe liegen in
 * allen gleich (links und oben), damit die Platten Feld an Feld weiterlaufen; darum Spielarten statt gedrehter Kacheln
 */
export function platte(p: SkinPen, R: () => number, art = 0) {
  const mx = art === 1 ? 34 : 30,
    my = art === 1 ? 29 : 33;
  p.fill(0, 0, 64, 64, (x, y) => {
    const t = Math.min(1, Math.hypot(x - mx, y - my) / 30);
    return [LIGHT, 0.07 * (1 - t * t)];
  });
  p.rect(-0.8, 0, 1.6, 64, DARK, 0.3);
  p.rect(0, -0.8, 64, 1.6, DARK, 0.3);
  p.rect(1.2, 1.2, 61.6, 0.8, LIGHT, 0.1);
  p.rect(1.2, 1.2, 0.8, 61.6, LIGHT, 0.1);
  if (art === 0) {
    p.line(bezier([44, 6], [40, 16], [47, 22], [41, 33], 10), 0.7, DARK, 0.2);
    p.line(bezier([43, 20], [48, 23], [51, 22], [55, 25], 6), 0.6, DARK, 0.14);
    p.ellipse(3, 60, 3.2, 2, 0.6, DARK, 0.12);
  } else if (art === 1) {
    p.line(bezier([8, 58], [15, 52], [19, 56], [28, 48], 10), 0.7, DARK, 0.2);
    p.line(bezier([18, 54], [19, 49], [17, 45], [20, 41], 6), 0.6, DARK, 0.14);
    p.ellipse(61, 4, 2.8, 1.8, -0.5, DARK, 0.12);
  } else {
    p.ellipse(60, 59, 2.2, 1.5, 0.4, DARK, 0.11);
    p.ellipse(22, 14, 1.6, 1.1, 0.2, DARK, 0.08);
  }
  grains(p, R, 70, 0.11, 0.09);
}

/** Bildzeichen des Bands, je in ein Kästchen um (cx, cy) mit halber Größe 9 (eigene, einfache Bilder) */
const GLYPHS: Readonly<Record<string, (p: SkinPen, cx: number, cy: number) => void>> = {
  // Sonne: Scheibe mit Rand und acht kurzen Strahlen
  sonne: (p, cx, cy) => {
    p.ellipse(cx, cy, 4.6, 4.6, 0, LIGHT, 0.32);
    p.ellipse(cx, cy, 4.6, 4.6, 0, DARK, 0.18);
    p.ellipse(cx, cy, 3.4, 3.4, 0, LIGHT, 0.4);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      p.line(
        [
          [cx + Math.cos(a) * 6.2, cy + Math.sin(a) * 6.2],
          [cx + Math.cos(a) * 8.4, cy + Math.sin(a) * 8.4],
        ],
        1.3,
        DARK,
        0.42,
      );
    }
  },
  // Katzenauge: Mandel aus zwei Lidern, Pupille als schmaler Schlitz
  auge: (p, cx, cy) => {
    p.ellipse(cx, cy, 8, 3.6, 0, LIGHT, 0.3);
    p.line(bezier([cx - 8.5, cy], [cx - 4, cy - 5.5], [cx + 4, cy - 5.5], [cx + 8.5, cy]), 1.3, DARK, 0.45);
    p.line(bezier([cx - 8.5, cy], [cx - 4, cy + 5.5], [cx + 4, cy + 5.5], [cx + 8.5, cy]), 1.3, DARK, 0.45);
    p.ellipse(cx, cy, 1.1, 3.4, 0, DARK, 0.5);
  },
  // Vogel von der Seite, schaut nach rechts: Bauch, Kopf, Schnabel, Schwanz, zwei Beine
  vogel: (p, cx, cy) => {
    p.ellipse(cx - 1, cy + 1, 5.6, 3.6, -0.25, DARK, 0.38);
    p.ellipse(cx + 4.2, cy - 3.6, 2.4, 2.4, 0, DARK, 0.38);
    p.line(
      [
        [cx + 6.2, cy - 3.8],
        [cx + 8.8, cy - 3.2],
      ],
      1.2,
      DARK,
      0.42,
    );
    p.line(
      [
        [cx - 5.6, cy + 1.4],
        [cx - 8.6, cy - 1.2],
      ],
      1.6,
      DARK,
      0.38,
    );
    p.line(
      [
        [cx - 2, cy + 4.2],
        [cx - 2.4, cy + 8.4],
      ],
      1,
      DARK,
      0.4,
    );
    p.line(
      [
        [cx + 1, cy + 4.2],
        [cx + 1.4, cy + 8.4],
      ],
      1,
      DARK,
      0.4,
    );
    p.ellipse(cx + 4.8, cy - 4, 0.6, 0.6, 0, LIGHT, 0.6);
  },
  // Wasserwellen: drei Zickzacklinien übereinander
  wellen: (p, cx, cy) => {
    for (let r = -1; r <= 1; r++) {
      const pts: [number, number][] = [];
      for (let i = 0; i <= 6; i++) pts.push([cx - 8.4 + i * 2.8, cy + r * 5 + (i % 2 ? -1.4 : 1.4)]);
      p.line(pts, 1.2, DARK, 0.42);
    }
  },
  // Skarabäus von oben mit seiner Sonnenkugel: Körper mit Mittelnaht, Kopf, sechs kurze Beine
  kaefer: (p, cx, cy) => {
    p.ellipse(cx, cy - 7.2, 1.9, 1.9, 0, LIGHT, 0.4);
    p.ellipse(cx, cy - 7.2, 1.9, 1.9, 0, DARK, 0.16);
    p.ellipse(cx, cy + 1.6, 4.4, 5.6, 0, DARK, 0.36);
    p.ellipse(cx, cy - 4.4, 2.4, 1.6, 0, DARK, 0.42);
    p.line(
      [
        [cx, cy - 3.2],
        [cx, cy + 6.8],
      ],
      0.7,
      LIGHT,
      0.35,
    );
    for (const s of [-1, 1])
      for (const k of [-1.5, 1.5, 4.5])
        p.line(
          [
            [cx + s * 4, cy + k],
            [cx + s * 7.2, cy + k + (k < 0 ? -1.6 : 1.6)],
          ],
          0.9,
          DARK,
          0.4,
        );
  },
  // sitzende Katze von der Seite, schaut nach rechts: Körper, Kopf mit zwei Ohren, Schwanz um die Pfoten
  katze: (p, cx, cy) => {
    p.ellipse(cx - 1, cy + 3, 3.8, 5.6, 0.1, DARK, 0.38);
    p.ellipse(cx + 1.4, cy - 4.4, 2.9, 2.6, 0, DARK, 0.4);
    p.line(
      [
        [cx - 0.4, cy - 6],
        [cx - 0.2, cy - 8.8],
        [cx + 1.4, cy - 6.8],
      ],
      1,
      DARK,
      0.42,
    );
    p.line(
      [
        [cx + 2.2, cy - 6.8],
        [cx + 3.6, cy - 8.8],
        [cx + 3.8, cy - 5.8],
      ],
      1,
      DARK,
      0.42,
    );
    p.line(
      bezier([cx - 4.2, cy + 7.6], [cx - 8, cy + 8.4], [cx - 8.6, cy + 3], [cx - 6.4, cy - 0.4], 8),
      1.2,
      DARK,
      0.38,
    );
    p.ellipse(cx + 2.4, cy - 4.8, 0.55, 0.7, 0, LIGHT, 0.6);
  },
};

/**
 * Gemaltes Band (#234 P7, Spieltest vom 24.12.2026: „Hieroglyphen auf jeden Fall“, eigene einfache Bildzeichen): oben
 * und unten je ein Rand aus zwei Linien, in der Mitte eine Trennlinie, darin zwei Reihen mit je drei Zeichen: Sonne,
 * Katzenauge, Vogel und Wellen, Skarabäus, Katze. Zeile 0 ist oben (`SKIN_UPRIGHT`). Eine Fläche so hoch wie eine
 * Kachel zeigt beide Reihen ganz; die Ränder liegen gewollt am Rand der Kachel
 */
export function band(p: SkinPen) {
  for (const [y, w, a] of [
    [1.4, 1.4, 0.4],
    [4, 0.7, 0.3],
    [32, 0.9, 0.3],
    [60, 0.7, 0.3],
    [62.6, 1.4, 0.4],
  ] as const)
    p.rect(0, y - w / 2, 64, w, DARK, a);
  const rows = [
    ['sonne', 'auge', 'vogel'],
    ['wellen', 'kaefer', 'katze'],
  ] as const;
  rows.forEach((row, r) =>
    row.forEach((g, c) => {
      GLYPHS[g]!(p, ((c + 0.5) * 64) / 3, 18.5 + r * 27.5);
      // kleine Trennpunkte zwischen den Zeichen
      p.ellipse((c * 64) / 3, 18.5 + r * 27.5, 0.9, 0.9, 0, DARK, 0.3);
    }),
  );
}
