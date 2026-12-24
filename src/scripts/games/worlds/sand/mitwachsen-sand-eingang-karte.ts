// Postkarte des Eingangs der Pyramide in 2D (#217 Aufgabe 11c): Steht die Figur eine Sekunde auf der goldenen Platte und
// dreht die Kamera nicht (2D ohne WebGL, reduzierte Bewegung, „Kamera bewegen: aus“), zeigt die Postkarte oben den
// Eingang von vorn, gleich wo die Pyramide liegt (`View2D.frontCard`, gezeichnet von mitwachsen-card.ts): die unteren
// Stufen der Pyramide, Treppe, Vorhalle, Fassade mit den Bildstreifen, die drei Katzen mit offenen Augen (glühend, wenn
// alle Feuerschalen brennen), die beiden großen Feuerschalen an der Tür (brennend oder kalt) und die Tür mit Sonne und
// Skarabäus. Dieselben Quader wie im Spiel (mitwachsen-sand-eingang-look.ts), in einer gedachten Lage mit der Tür nach
// Süden (`FRONT_FRAME`). Neu gezeichnet nur, wenn sich ihr Bild ändert (`key`: brennende Schalen, Tür wach). Teil des
// Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramidenplatte und Eingang)

import { TILE_W, box, drawModel, paintWith, projection, type Part } from '../../../../lib/games/front';
import { Fine2D } from '../../mitwachsen-fine-2d';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { PYRAMIDE as P, PYRAMIDE_COLORS as PC } from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import type { Cell } from '../../mitwachsen-cell';
import { sortBoxes } from '../../mitwachsen-row';
import type { State } from '../../mitwachsen-state';
import type { Box, FrontCard } from '../../mitwachsen-view';
import { FRONT_FRAME, boxOf, byRows, toMap, type Local } from './mitwachsen-sand-eingang-rahmen';
import { LANDING, PYRAMID_FRONT, lay } from './mitwachsen-sand-eingang-look';
import { KATZE_IDS, katzeAnchor, katzeParts } from './mitwachsen-sand-katzen-look';
import { doorStage, litOf, stormGone } from './mitwachsen-sand-fackeln';
import { bowlTop, bowlBoxes, flameParts } from './mitwachsen-sand-feuer-look';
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

/** Eine Flamme der Postkarte: ihre Teile (wie ein Körper) und wo sie steht (Mitte in Feldern, Höhe) */
export type CardFlame = { parts: readonly Part[]; x: number; y: number; z: number };

/**
 * Die beiden großen Feuerschalen an der Tür, brennend oder kalt: dieselben Quader und dieselbe Flamme wie im Spiel
 * (`bowlBoxes`, `flameParts` in mitwachsen-sand-feuer-look.ts; #217 Aufgabe 11d, Review: vorher hier ein zweites Mal
 * gebaut und schon anders), an ihrer Stelle der gedachten Lage (`FRONT_FRAME`); die Flamme still in der Mitte
 */
export function cardBowls(lit: ReadonlySet<number>): { boxes: Box[]; flames: CardFlame[] } {
  const fr = FRONT_FRAME;
  const boxes: Box[] = [];
  const flames: CardFlame[] = [];
  SAND.bowls.door.forEach(([u], n) => {
    // Mitte der Schale: quer in der Mitte ihres Felds `u` (von u bis u + 1), vorn wie im Grundriss
    const [x, y] = toMap(fr, u + 0.5, BOWL_F);
    boxes.push(...bowlBoxes({ h: fr.h, note: n } as Cell, x - 0.5, y - 0.5));
    if (lit.has(n)) flames.push({ parts: flameParts(true, 1, 1), x, y, z: fr.h + bowlTop(true) - 0.04 });
  });
  return { boxes, flames };
}
/** `f` des Eingangs der Mitte der Schalen an der Tür */
const BOWL_F = -2.5;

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
  const fire = cardBowls(lit);
  for (const b of [...pyramid().flatMap((q) => byRows(boxOf(fr, q))), ...fire.boxes, ...near]) {
    const row = Math.floor(b[1] + 1e-6);
    rows.set(row, [...(rows.get(row) ?? []), b]);
  }
  // fein wie im Spiel (Verlauf, helle Oberkante), sonst verschwimmen helle Statuen vor hellem Stein
  paintWith(ctx, new Fine2D());
  for (const row of [...rows.keys()].sort((a, b) => a - b))
    for (const b of sortBoxes(rows.get(row)!)) box(ctx, Pj, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[9] ?? {});
  for (const f of fire.flames) drawModel(ctx, Pj, f.parts, f.x, f.y, f.z, 'n');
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
