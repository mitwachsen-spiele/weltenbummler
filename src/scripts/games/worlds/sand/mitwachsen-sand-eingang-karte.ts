// Postkarte des Eingangs der Pyramide in 2D (#217 Aufgabe 11c): Steht die Figur eine Sekunde auf der goldenen Platte und
// dreht die Kamera nicht (2D ohne WebGL, reduzierte Bewegung, „Kamera bewegen: aus“), zeigt die Postkarte oben den
// Eingang von vorn, gleich wo die Pyramide liegt (`View2D.frontCard`, gezeichnet von mitwachsen-card.ts): die unteren
// Stufen der Pyramide, Treppe, Vorhalle, Fassade mit den Bildstreifen, die drei Katzen mit offenen Augen (glühend, wenn
// alle Feuerschalen brennen), die beiden großen Feuerschalen an der Tür (brennend oder kalt) und die Tür mit Sonne und
// Skarabäus. Dieselben Quader wie im Spiel (mitwachsen-sand-eingang-look.ts), in einer gedachten Lage mit der Tür nach
// Süden (`FRONT_FRAME`). Neu gezeichnet nur, wenn sich ihr Bild ändert (`key`: brennende Schalen, Tür wach). Teil des
// Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramidenplatte und Eingang)

import { TILE_W, box, drawModel, paintWith, projection } from '../../../../lib/games/front';
import { Fine2D } from '../../mitwachsen-fine-2d';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import {
  FEUERSCHALEN as F,
  PYRAMIDE as P,
  PYRAMIDE_COLORS as PC,
  SAND_FIRE,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import { sortBoxes } from '../../mitwachsen-row';
import type { State } from '../../mitwachsen-state';
import type { Box, FrontCard } from '../../mitwachsen-view';
import { FRONT_FRAME, boxOf, byRows, toMap, type Local } from './mitwachsen-sand-eingang-rahmen';
import { LANDING, PYRAMID_FRONT, lay } from './mitwachsen-sand-eingang-look';
import { KATZE_IDS, katzeAnchor, katzeParts } from './mitwachsen-sand-katzen-look';
import { doorStage, litOf, stormGone } from './mitwachsen-sand-fackeln';
import { doorParts } from './mitwachsen-sand-pyramide-look';

/** So viele Felder breit ist die Postkarte: die Fassade (12) und ein wenig Rand */
const CARD_CELLS = 12.6;
/** Die Mitte der Treppe liegt so weit unten (Anteil der Höhe): unten die Treppe, oben gerade noch Bastet und Pyramide */
const CARD_BASE = 0.86;
/** Himmel über der Wüste, hinter der Pyramide */
const SKY = '#d6ecf4';
const SAND_TONE = ['#e2c48e', '#efd6a4'] as const;

/** Die Pyramide hinter dem Eingang, vereinfacht: je Stufe eine Platte, vorn in der Mitte Platz für Fassade und Tür */
function pyramid(): Local[] {
  const out: Local[] = [];
  for (let k = 0; k < P.steps; k++) {
    const [s, t] = PC.steps[k]!;
    const a = 12 - k * P.wide;
    const f0 = -2 + k * P.wide;
    const z = k * P.tall;
    if (k === 0) {
      out.push([-a, f0, z, a - 6, 2 * a, P.tall, s, t], [6, f0, z, a - 6, 2 * a, P.tall, s, t]);
      out.push([-6, 0, z, 12, 2 * a - 2, P.tall, s, t]);
    } else out.push([-a, Math.max(f0, 1), z, 2 * a, 2 * a - Math.max(0, 1 - f0), P.tall, s, t]);
  }
  return out;
}

/**
 * Die beiden großen Feuerschalen an der Tür, brennend oder kalt: Säule mit Kapitell, Schale, die sich nach oben weitet
 * (Fuß, Bauch, Rand mit heller Lippe), brennend Flammen aus schmalen Fingern, verschieden hoch, wie im
 * Spiel (mitwachsen-sand-feuer-look.ts, #217 Aufgabe 11d)
 */
function bowls(lit: ReadonlySet<number>): Local[] {
  const out: Local[] = [];
  SAND.bowls.door.forEach(([u], n) => {
    const c = u + 0.5; // Mitte der Schale quer (Feld `u` des Grundrisses reicht von u bis u + 1)
    const f = -2.5;
    const { pillar, bowl, flame, wide } = F.door;
    const [bs, bt] = PC.bronze;
    const ring = (k: number, z: number, h: number, side: string, top: string): Local => [
      c - (bowl * k) / 2,
      f - (bowl * k) / 2,
      z,
      bowl * k,
      bowl * k,
      h,
      side,
      top,
    ];
    out.push([c - 0.2, f - 0.2, 0, 0.4, 0.4, pillar - 0.08, PC.pillar[0], PC.pillar[1]]);
    out.push([c - 0.29, f - 0.29, pillar - 0.08, 0.58, 0.58, 0.08, PC.pillar[0], PC.pillar[1]]);
    out.push(ring(0.34, pillar, 0.05, bs, bt), ring(0.62, pillar + 0.05, 0.06, bs, bt));
    out.push(ring(0.86, pillar + 0.11, 0.07, bs, bt), ring(1, pillar + 0.18, 0.06, bt, PC.lip));
    if (!lit.has(n)) return;
    const z0 = pillar + 0.2;
    // schmale Finger verschieden hoch, unten Orange, oben die helle Spitze
    for (const [dx, kt] of [
      [0, 1],
      [-0.13, 0.78],
      [0.12, 0.86],
      [-0.24, 0.45],
      [0.23, 0.5],
    ] as const) {
      const [t, w, x] = [flame * kt, wide * 0.24, c + dx * bowl];
      out.push([x - w / 2, f - w / 2, z0, w, w, t * 0.48, SAND_FIRE.foot, SAND_FIRE.ember]);
      out.push([
        x - w * 0.43,
        f - w * 0.43,
        z0 + t * 0.46,
        w * 0.86,
        w * 0.86,
        t * 0.34,
        SAND_FIRE.ember,
        SAND_FIRE.honey,
      ]);
      out.push([x - w * 0.3, f - w * 0.3, z0 + t * 0.78, w * 0.6, w * 0.6, t * 0.22, SAND_FIRE.honey, SAND_FIRE.tip]);
    }
  });
  return out;
}

/** Postkarte des Eingangs (`View2D.frontCard`): nur für die Pyramidenplatte */
export function eingangCard(id: string, state: State): FrontCard | undefined {
  if (id !== PYRAMID_FRONT) return undefined;
  const lit = litOf(state.packs);
  const glow = stormGone(state.packs);
  const awake = doorStage(state.packs, state.age) === 'wach';
  return { key: `${[...lit].join()}|${awake}`, draw: (ctx, w, h) => drawEingang(ctx, w, h, lit, glow, awake) };
}

/** Den Eingang von vorn zeichnen (Breite `w`, Höhe `h` in Bildpunkten) */
export function drawEingang(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lit: ReadonlySet<number>,
  glow: boolean,
  awake: boolean,
) {
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, w, h);
  const Pj = projection(0, 3, w / 2, h * CARD_BASE, w / (CARD_CELLS * TILE_W));
  const fr = FRONT_FRAME;
  box(ctx, Pj, -CARD_CELLS, -14, -1, 2 * CARD_CELLS, 30, 1, SAND_TONE[0], SAND_TONE[1]); // Sand
  // die Platte bleibt außen vor (sie liegt weit vorn); alles andere wie im Spiel
  const near = lay(fr).pieces.filter((b) => b[1] < 6);
  // wie die 2D-Ansicht: Reihe für Reihe von hinten nach vorn, in der Reihe sortiert (`sortBoxes`)
  const rows = new Map<number, Box[]>();
  for (const b of [...[...pyramid(), ...bowls(lit)].flatMap((q) => byRows(boxOf(fr, q))), ...near]) {
    const row = Math.floor(b[1] + 1e-6);
    rows.set(row, [...(rows.get(row) ?? []), b]);
  }
  // fein wie im Spiel (Verlauf, helle Oberkante), sonst verschwimmen helle Statuen vor hellem Stein
  paintWith(ctx, new Fine2D());
  for (const row of [...rows.keys()].sort((a, b) => a - b))
    for (const b of sortBoxes(rows.get(row)!)) box(ctx, Pj, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[9] ?? {});
  // Sonne und Skarabäus auf der Tür, die drei Köpfe: wach, sie schauen her
  const [dx, dy] = toMap(fr, 0, 0);
  drawModel(ctx, Pj, doorParts([0, 1], awake, 1), dx, dy, LANDING + 0.42, 'n');
  for (const k of KATZE_IDS) {
    const [r, f, z] = katzeAnchor(k);
    const [x, y] = toMap(fr, r, f);
    const pose = { look: 0, down: 0.5, eyes: glow ? 'glut' : 'offen', yawn: 0 } as const;
    drawModel(ctx, Pj, katzeParts(fr, k, pose), x, y, z, 'n'); // Bastet als ganze Statue, die anderen der Kopf
  }
  paintWith(ctx, null);
}
