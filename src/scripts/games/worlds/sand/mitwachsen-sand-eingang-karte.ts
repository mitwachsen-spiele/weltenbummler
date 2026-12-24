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
import { KATZE_IDS, SEATS, headParts } from './mitwachsen-sand-katzen-look';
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

/** Die beiden großen Feuerschalen an der Tür, brennend oder kalt */
function bowls(lit: ReadonlySet<number>): Local[] {
  const out: Local[] = [];
  SAND.bowls.door.forEach(([u], n) => {
    const c = u + 0.5; // Mitte der Schale quer (Feld `u` des Grundrisses reicht von u bis u + 1)
    const f = -2.5;
    const { pillar, bowl, flame, wide } = F.door;
    out.push([c - 0.2, f - 0.2, 0, 0.4, 0.4, pillar, PC.pillar[0], PC.pillar[1]]);
    out.push([c - bowl / 2, f - bowl / 2, pillar, bowl, bowl, 0.22, PC.bronze[0], PC.bronze[1]]);
    if (!lit.has(n)) return;
    out.push([
      c - wide / 2,
      f - wide / 4,
      pillar + 0.22,
      wide,
      wide / 2,
      flame * 0.7,
      SAND_FIRE.ember,
      SAND_FIRE.honey,
    ]);
    out.push([c - wide / 4, f - wide / 8, pillar + 0.22, wide / 2, wide / 4, flame, SAND_FIRE.honey, SAND_FIRE.tip]);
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
    const seat = SEATS[k];
    const [hr, hf, hz] = seat.head;
    const [x, y] = toMap(fr, seat.r + hr * seat.s, seat.f + hf * seat.s);
    const pose = { look: 0, down: 0.5, eyes: glow ? 'glut' : 'offen', yawn: 0 } as const;
    drawModel(ctx, Pj, headParts(fr, k, pose), x, y, seat.z + hz * seat.s, 'n');
  }
  paintWith(ctx, null);
}
