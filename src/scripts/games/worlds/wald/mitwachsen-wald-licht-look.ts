// Bunte Lichterketten am Riesenbaum (#161 Aufgabe B2, Wunsch des Sohnes vom 12.12.2026: „schöne bunte Lichterketten“),
// gleich für 2D und 3D (Quader `Box`, Teil des großen Dings der Krone, `waldWide`): Eine Kette läuft rund um den Rand
// des Blätterdachs, oben an seiner Kante (ein dunkles Kabel ganz außen, daneben je Kante eines Randfelds eine Birne),
// je eine kurze Kette hängt unter den drei Ästen. Die Birnen reihum in Rot, Gelb, Grün, Blau, Rosa und Violett
// (`WALD_COLORS.lights`; Rot ist für Lichter und Äpfel seit #161 erlaubt). Sie leuchten aus sich selbst (Art `'glow'`:
// in 3D im Leuchtmaterial, das nicht dunkler wird, wenn es Abend wird; in 2D scharf), jede zweite am Rand mit weichem
// Schein (`halo`), der am Abend und in der Nacht kräftiger wird (`haloAlpha` in mitwachsen-halo.ts). Die Birnen unter
// den Ästen leuchten ohne Schein: Sie hängen unter dem Dach, und der Durchgang der Leuchten malt über das fertige Bild
// und weiß nichts vom Dach (`standing` in mitwachsen-halo.ts), ihr Schein läge sonst als Fleck auf dem Laub. Nichts blinkt: Die Quader hängen von keiner Zeit ab und werden einmal gebaut (2D: ein Bild im
// Cache, 3D: im Stück des Felds), es gibt keinen Takt und kein Schimmern, also auch nichts, was bei reduzierter
// Bewegung anhalten müsste. Alles liegt in den Feldern unter der Krone (Nebel und Hülle wie das Dach), stößt an das
// Laub, statt hineinzustecken, und bleibt unter 0,2 Blöcken über der Oberseite (Aufgabe B3 läuft dort). Rein (ohne DOM
// und Three.js), Teil des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Zeile „Lichterketten am Riesenbaum“)

import type { Fine } from '../../../../lib/games/front';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Box } from '../../mitwachsen-view';

/** Birne mit weichem Schein bzw. ohne (zwischen zwei leuchtenden: sonst nähmen die Ketten die Leuchten der Welt ein) */
const LIT: Fine = { halo: true };
const BARE: Fine = {};

/** Maße der Birne (quer, quer, hoch) und des Kabels (Dicke) */
export const BULB = { w: 0.16, h: 0.18 } as const;
export const CORD = 0.03;
/** Abstand des Kabels von der Kante (außen) und Breite des Streifens, in dem Kabel und Birnen oben liegen */
const EDGE = 0.01;
/** Bis hierhin von der Kante reicht der Streifen der Kette oben (0,2): Dort beginnen die Büschel auf den Kacheln */
export const BAND = EDGE + CORD + BULB.w;

/** Kante eines Randfelds: Richtung nach außen (Feld-Koordinaten) */
type Side = 'n' | 's' | 'w' | 'e';
const OUT: Record<Side, readonly [number, number]> = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };

/**
 * Die Kanten am Rand des Dachs: je Feld unter der Krone jede Seite, hinter der kein Feld der Krone liegt, reihum um die
 * Mitte (Winkel ihrer Mitte), damit benachbarte Birnen verschiedene Farben haben
 */
export function rimEdges(cells: readonly (readonly [number, number])[]): { x: number; y: number; side: Side }[] {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  const out: { x: number; y: number; side: Side; a: number }[] = [];
  for (const [x, y] of cells)
    for (const side of ['n', 's', 'w', 'e'] as const) {
      const [dx, dy] = OUT[side];
      if (has.has(`${x + dx},${y + dy}`)) continue;
      out.push({ x, y, side, a: Math.atan2(y + 0.5 + dy / 2, x + 0.5 + dx / 2) });
    }
  return out.sort((p, q) => p.a - q.a || p.x - q.x || p.y - q.y).map(({ x, y, side }) => ({ x, y, side }));
}

/**
 * Kette rund um den Rand: je Kante ein Stück Kabel ganz außen (an Ecken gekürzt, so stoßen die Stücke aneinander) und
 * innen daneben in der Mitte der Kante eine Birne; Lage relativ zur Mitte des Stamms (cx, cy), Oberseite auf `top`
 */
function rimLights(cx: number, cy: number, top: number, cells: readonly (readonly [number, number])[]): Box[] {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  const open = (x: number, y: number, s: Side) => !has.has(`${x + OUT[s][0]},${y + OUT[s][1]}`);
  const res: Box[] = [];
  const cord = C.lightCord;
  rimEdges(cells).forEach(({ x, y, side }, i) => {
    const color = C.lights[i % C.lights.length]!;
    const glow = (bx: number, by: number): Box => [
      cx + x + bx,
      cy + y + by,
      top,
      BULB.w,
      BULB.w,
      BULB.h,
      color,
      color,
      'glow',
      (i + Math.floor(i / C.lights.length)) % 2 ? BARE : LIT, // jede Runde der Farben leuchten die anderen
    ];
    const mid = 0.5 - BULB.w / 2;
    const [near, far] = [EDGE, 1 - EDGE - CORD]; // Kabel an der Kante n/w bzw. s/e
    const [inNear, inFar] = [EDGE + CORD, 1 - EDGE - CORD - BULB.w]; // Birne innen daneben
    if (side === 'n' || side === 's') {
      // Kabel quer: an offenen Seiten links und rechts endet es am Kabel dort (das läuft über die Ecke)
      const x0 = open(x, y, 'w') ? EDGE + CORD : 0;
      const x1 = open(x, y, 'e') ? 1 - EDGE - CORD : 1;
      const by = side === 'n' ? near : far;
      res.push([cx + x + x0, cy + y + by, top, x1 - x0, CORD, CORD, cord, cord, 'see']);
      res.push(glow(mid, side === 'n' ? inNear : inFar));
    } else {
      const y0 = open(x, y, 'n') ? EDGE : 0;
      const y1 = open(x, y, 's') ? 1 - EDGE : 1;
      const bx = side === 'w' ? near : far;
      res.push([cx + x + bx, cy + y + y0, top, CORD, y1 - y0, CORD, cord, cord, 'see']);
      res.push(glow(side === 'w' ? inNear : inFar, mid));
    }
  });
  return res;
}

/** So viele Birnen hängen unter jedem Ast */
export const BRANCH_BULBS = 3;

/**
 * Kurze Kette unter einem Ast (ein Quader aus Rinde, längs quer oder nach vorn): das Kabel an seiner Unterseite entlang,
 * darunter `BRANCH_BULBS` Birnen ohne Schein (das Dach davor verdeckt ihn nicht, siehe oben), die Farben reihum ab `from`
 */
function branchLights([x, y, z, w, d]: Box, from: number): Box[] {
  const cord = C.lightCord;
  const along = w >= d;
  const len = along ? w : d;
  const [mx, my] = [x + w / 2, y + d / 2];
  const res: Box[] = [
    along
      ? [x, my - CORD / 2, z - CORD, w, CORD, CORD, cord, cord, 'see']
      : [mx - CORD / 2, y, z - CORD, CORD, d, CORD, cord, cord, 'see'],
  ];
  for (let k = 0; k < BRANCH_BULBS; k++) {
    const t = ((k + 0.5) / BRANCH_BULBS) * len - BULB.w / 2;
    const color = C.lights[(from + k) % C.lights.length]!;
    const [bx, by] = along ? [x + t, my - BULB.w / 2] : [mx - BULB.w / 2, y + t];
    res.push([bx, by, z - CORD - BULB.h, BULB.w, BULB.w, BULB.h, color, color, 'glow', BARE]);
  }
  return res;
}

/**
 * Alle Lichterketten des Riesenbaums um die Mitte des Stamms (cx, cy, Ecken der Felder): rund um den Rand der Felder
 * unter der Krone (`cells` relativ zur Mitte, aus `crownCells`) auf der Oberseite `top` (absolute Höhe) und unter den
 * Ästen `branches` (ihre Quader aus `branchBoxes`)
 */
export function lightBoxes(
  cx: number,
  cy: number,
  top: number,
  cells: readonly (readonly [number, number])[],
  branches: readonly Box[],
): Box[] {
  return [
    ...rimLights(cx, cy, top, cells),
    ...branches.flatMap((b, i) => branchLights(b, 2 * i + 1)), // jeder Ast fängt mit einer anderen Farbe an
  ];
}

/** Ist der Quader eine Birne der Lichterketten (eine ihrer Farben, leuchtet aus sich selbst)? */
export const isBulb = (b: Box): boolean => b[8] === 'glow' && (C.lights as readonly string[]).includes(b[6]);
