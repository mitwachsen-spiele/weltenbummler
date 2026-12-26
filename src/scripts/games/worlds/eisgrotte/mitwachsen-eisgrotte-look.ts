// Die Eisgrotte von innen – Aussehen (#255 X3, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen des Gartens oben. Hub-Seite „Die Eisgrotte“, Licht und Stimmung: „Etwas gedämpfter als das helle Tal, aber
// die Eiswände leuchten von innen blau, mit türkisen Adern. Keine Dunkelheit, keine Laterne: Hier gibt es nichts zu
// erhellen, hier gibt es etwas zu sehen. Nie die Lila- und Rosatöne der Höhle.“ Darum kein Dunkel von oben (`top` fehlt)
// und statt Laternen kleine Eiskristalle an den Wänden, die von selbst leuchten (dieselben neutralen Lichtinseln).
// Zone 1, der Eisgang: Wände aus blauem Eis (Muster `eisblock`), am Fuß ein Band aus türkisen Adern mit hellen
// Lichtpunkten (das Band ohne Fries), Boden aus festem Schnee (Muster `schnee`, Töne je Feld), Schneewehen in den Ecken.
// Eine eigene Note je Raum: der Raum am Spalt hell, der Eisgang (2) kühler, die Krümel-Kammer (3) tiefer blau (so sieht
// man die weißen Eiskrümel), die Iglu-Bettkammer weißer und weich, die Spiegel-Nische ein helles Blau. Dinge: der Spalt von innen (Tageslicht
// zwischen zwei Eissäulen), die Eistreppe hinab in die Klingende Halle (bis Schritt c zu: ein gefrorener Vorhang aus
// Eiszapfen vor Stufen aus Eis), das Schneebett unter einer halben Kuppel aus Schneeblöcken (das Iglu, oben offen), die
// beschlagenen Fenster in der Wand (Milchglas mit Eisrahmen, freigepustet werden sie mit der Geschichte, Schritt d), die
// Spiegelwand (glattes, helles Eis; das Spiegelbild der Figur kommt später), das Bild der Schmelzwand in der Bettkammer
// (Milchglas, dort kommt der Geheimweg an, Schritt e). Kein Gold, kein Rot, kein Lila.
// Seit Schritt c (#255 X3c) die Zonen 2 und 3, jede in ihrem eigenen Blau: die Klingende Halle hell und türkis (die
// Eisröhre kühler, die Halle fast weiß mit einem Mosaik aus Reif, die Schal-Nische und das Silberfisch-Becken), der
// Stille Eissee tiefer und ruhiger blau (der Eisgang am See, das Ufer aus Schnee, der See selbst aus klarem, blauem Eis
// mit feinen weißen Rissen und Glanzpunkten, der Gang hinab am tiefsten, die Schlitten-Höhle, das Kinderzimmer weich und
// weiß). Dinge: die offenen Eistreppen (Stufen aus Eis mit türkisen Kanten, an den Seiten Eissäulchen), die sieben
// Eiszapfen der Halle (hängen von oben, eine Spitze knapp über Jonas' Kopf, darunter ein Kranz aus Reif am Boden, so
// sieht man, wo es klingt), das Becken des Silberfischs vor seinem Fenster (ein niedriger Rand aus Eis um dunkles
// Wasser, leer: der Fisch schläft hinter dem Glas), das Schneenest
// der kleinsten Krümel im Kinderzimmer; die Eistreppe `W` hinab in den Flockensaal war bis Schritt d zu.
// Seit Schritt d (#255 X3d) der Flockensaal, der große Schlussraum: das hellste, klarste Blau mit silbrigem Boden und
// einem türkisen Band; die große Flocke, die Schmelzwand und was hinter den freien Fenstern steckt, sind Körper der
// Geschichte (mitwachsen-eisgrotte-geschichte-look.ts), weil sie sich mit dem Spielstand ändern.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Eisgrotte: Tür und Zone 1 (#255 X3b)“, „Eisgrotte: Zonen 2
// und 3 (#255 X3c)“ und „Eisgrotte: Zone 4 und die Geschichte (#255 X3d)“)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import {
  STEP,
  cellHash,
  faceBox,
  wallSpots,
  type InsideLook3D,
  type InsideNote,
  type LookGrid,
  type NoteAt,
  type WallSpot,
} from '../../mitwachsen-inside-look';
import { placeCells, placeMap, placeRooms, placeUp, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import {
  EISGROTTE_DOOR,
  EISGROTTE_PLACE,
  EISGROTTE_STAIRS,
  EISSEE,
  FENSTER,
  FLOCKE,
  SCHMELZ,
  SPIEGEL,
  ZAPFEN,
} from './mitwachsen-eisgrotte';
import { EISGROTTE_BUILT, ON_ICE } from './mitwachsen-eisgrotte-bau';
import { EISGROTTE_COLORS } from './mitwachsen-eisgrotte-farben';
import { EISGROTTE_BOUNCE, EISGROTTE_FOG, EISGROTTE_SKY, eisgrotteLift } from './mitwachsen-eisgrotte-licht';
import { ZAPFEN_TIP } from './mitwachsen-eisgrotte-wesen-look';

// die Farben drinnen liegen seit Schritt d in einer eigenen Datei (die Ansicht der Eisgrotte wuchs über 400 Zeilen)
export { EISGROTTE_COLORS } from './mitwachsen-eisgrotte-farben';
const C = EISGROTTE_COLORS;
const SHINE: Fine = { halo: true, noShadow: true };

/**
 * Note je Raum des Eisgangs: der Raum am Spalt (1) hell, der Eisgang (2) kühler, die Krümel-Kammer (3) tiefer blau (die
 * weißen Eiskrümel heben sich ab), die Iglu-Bettkammer weiß und weich, die Spiegel-Nische hellblau. Jede Zone hat ihr eigenes Blau (Hub-Seite);
 * die übrigen Zonen kommen mit ihren Schritten
 */
export const EISGROTTE_NOTES = {
  spalt: { band: '#5fd0d4', floor: ['#c4d8e8', '#bed4e6', '#c9dcea'] },
  gang: { band: '#45bcc8', floor: ['#b4cce2', '#aec8e0', '#b9d0e4'] },
  kammer: { band: '#7fe0e2', floor: ['#a8c4de', '#a2c0dc', '#adc8e0'] },
  iglu: { band: '#9fd4ec', floor: ['#d4e2ee', '#d0dfec', '#d8e5f0'] },
  nische: { band: '#7cc4f0', floor: ['#b8d2ea', '#b2cee8', '#bdd6ec'] },
  // Zone 2, die Klingende Halle (#255 X3c): hell und türkis
  roehre: { band: '#3fb4d8', floor: ['#b0cce4', '#aac8e2', '#b6d0e6'] },
  halle: { band: '#8ef0f0', floor: ['#cde4f2', '#c7e0f0', '#d3e8f4'], mosaic: '#e6f6fc' },
  schal: { band: '#5fc4e8', floor: ['#bcd4ea', '#b6d0e8', '#c1d8ec'] },
  becken: { band: '#4aa8d8', floor: ['#a6c2de', '#a0bedc', '#abc6e0'] },
  // Zone 3, der Stille Eissee (#255 X3c): tiefer und ruhiger blau, der See aus klarem Eis
  seegang: { band: '#3a9ccc', floor: ['#a4bed8', '#9ebad6', '#a9c2dc'] },
  ufer: { band: '#58b8dc', floor: ['#c6d8e8', '#c0d4e6', '#cbdcea'] },
  see: { band: '#58b8dc', floor: ['#8cc0e4', '#86bce2', '#93c5e7'], side: '#6aa2cc' },
  hinab: { band: '#2f8cc0', floor: ['#9cb6d2', '#96b2d0', '#a1bad6'] },
  schlitten: { band: '#4fb0d4', floor: ['#b2cae2', '#acc6e0', '#b7cee4'] },
  kinder: { band: '#9fdcf0', floor: ['#d0e0ee', '#cbddec', '#d5e4f0'] },
  // Zone 4, der Flockensaal (#255 X3d): das hellste, klarste Blau, der Boden silbrig, das Band türkis
  saal: { band: '#7ff0e8', floor: ['#d6e6f2', '#d0e2f0', '#dbeaf4'] },
} as const satisfies Record<string, InsideNote>;
export type EisgrotteOrt = keyof typeof EISGROTTE_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan der Klingenden Halle (#255 X3c)? Oben bis Zeile 18 die runde Halle, unten links die
 * Schal-Nische (Zeilen 25 und 26, bis Spalte 18), unten rechts das Silberfisch-Becken (Zeilen 26 und 27, ab Spalte 23),
 * sonst die Eisröhre
 */
function hallOrt(c: number, r: number): EisgrotteOrt {
  if (r <= 18) return 'halle';
  if (r >= 25 && r <= 26 && c <= 18) return 'schal';
  if (r >= 26 && r <= 27 && c >= 23) return 'becken';
  return 'roehre';
}

/**
 * Welcher Raum ist ein Feld im Plan des Stillen Eissees (#255 X3c)? Oben bis Zeile 4 der Gang hinab, bis Zeile 20 der
 * See (sein Eis) und das Ufer ringsum, darunter in den Zeilen 24 und 25 links die Schlitten-Höhle (bis Spalte 17) und
 * rechts das Kinderzimmer (ab Spalte 21), sonst der Eisgang am See
 */
function seeOrt(c: number, r: number): EisgrotteOrt {
  if (r <= 4) return 'hinab';
  if (r <= 20) return ON_ICE.has(EISSEE.rows[r]?.[c] ?? '#') ? 'see' : 'ufer';
  if (r >= 24 && r <= 25 && c <= 17) return 'schlitten';
  if (r >= 24 && r <= 25 && c >= 21) return 'kinder';
  return 'seegang';
}

/**
 * Welcher Raum ist ein Feld im Plan (Spalte, Zeile wie im Text, Zone)? Im Eisgang oben die Krümel-Kammer (bis Zeile 11),
 * darunter der Eisgang (bis Zeile 18), unten rechts hinter der Eiswand die Iglu-Bettkammer (ab Spalte 19), links die
 * Spiegel-Nische (bis Spalte 6), sonst der Raum am Spalt; seit Schritt c die Räume von Halle und See, seit Schritt d
 * der Flockensaal (ein einziger runder Raum)
 */
export function ortOf(c: number, r: number, floor = 'eisgang'): EisgrotteOrt {
  if (floor === 'flockensaal') return 'saal';
  if (floor === 'klanghalle') return hallOrt(c, r);
  if (floor === 'eissee') return seeOrt(c, r);
  if (r <= 11) return 'kammer';
  if (r <= 18) return 'gang';
  if (c >= 19) return 'iglu';
  if (c <= 6) return 'nische';
  return 'spalt';
}

/** Raum je Boden-Feld der Karte (neutral `placeRooms`), je Welt einmal */
export const eisgrotteOrte = (world: World, grid: LookGrid): ReadonlyMap<string, EisgrotteOrt> =>
  placeRooms(world, 'eisgrotte', EISGROTTE_PLACE, EISGROTTE_BUILT, (x, y) => grid.cell(x, y).wall, ortOf);

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function eisgrotteNotes(world: World, grid: LookGrid): NoteAt {
  const orte = eisgrotteOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && EISGROTTE_NOTES[o];
  };
}

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'eisgrotte', EISGROTTE_PLACE, EISGROTTE_BUILT, ch, floor);

const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/** Die Nachbarn eines Felds, die im Gitter Boden sind, je mit der Richtung von dort zurück zum Feld */
function floorsBeside(grid: LookGrid, x: number, y: number): { x: number; y: number; to: Dir }[] {
  const out: { x: number; y: number; to: Dir }[] = [];
  for (const d of ['n', 'e', 's', 'w'] as const) {
    const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
    if (!grid.cell(nx, ny).wall) out.push({ x: nx, y: ny, to: BACK[d] });
  }
  return out;
}

/**
 * Der Spalt von innen (die Tür `T`): hinter den zwei Feldern der Tür Tageslicht zwischen zwei Säulen aus Eis, oben ein
 * Sturz aus Eis; das Licht leuchtet weich (das neutrale Tageslicht an der Tür liegt darüber)
 */
function spaltInside(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, EISGROTTE_DOOR.ch, EISGROTTE_DOOR.floor);
  const out: Part[] = [];
  const down = BACK[placeUp(world, 'eisgrotte', EISGROTTE_PLACE)];
  for (const [x, y] of cells) {
    const h = grid.cell(x, y).h;
    const [px, py, w, d] = faceBox(x, y, down, 0.05, 0.8);
    out.push([px, py, h, w, d, 1.8, C.day, C.day, undefined, SHINE]);
  }
  if (cells.length) {
    // die Säulen links und rechts und der Sturz, quer über beide Felder
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
    const h = grid.cell(cells[0]![0], cells[0]![1]).h;
    const [dx] = STEP[down];
    const across = !dx; // die Tür liegt quer zu x (Norden oder Süden hinaus)
    const edge = (lo: boolean): Part =>
      across
        ? [lo ? x0 : x1 - 0.18, down === 's' ? y1 - 0.3 : y0, h, 0.18, 0.3, 2, C.ice, C.iceTop]
        : [down === 'e' ? x1 - 0.3 : x0, lo ? y0 : y1 - 0.18, h, 0.3, 0.18, 2, C.ice, C.iceTop];
    out.push(edge(true), edge(false));
    out.push(
      across
        ? [x0, down === 's' ? y1 - 0.3 : y0, h + 1.8, x1 - x0, 0.3, 0.2, C.ice, C.iceTop]
        : [down === 'e' ? x1 - 0.3 : x0, y0, h + 1.8, 0.3, y1 - y0, 0.2, C.ice, C.iceTop],
    );
  }
  return out;
}

/**
 * Eine Eistreppe, die noch zu ist (bis Schritt c `U` hinab in die Klingende Halle): Stufen aus Eis gehen hinab, davor
 * hängt ein gefrorener Vorhang aus Eiszapfen, verschieden lang, dahinter Milchglas; fest, man stößt sanft dagegen
 */
function closedStair(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const up = placeUp(world, 'eisgrotte', EISGROTTE_PLACE);
  const [dx, dy] = STEP[up];
  for (const ch of stairsClosed(EISGROTTE_STAIRS, EISGROTTE_BUILT))
    for (const [x, y] of cellsOn(world, ch)) {
      const h = grid.cell(x, y).h;
      // Milchglas hinten im Feld (dort geht es später hinab)
      const [bx, by, bw, bd] = faceBox(x, y, up, 0.12);
      out.push([bx, by, h, bw, bd, 2, C.pane, C.paneTop]);
      // der Vorhang: Eiszapfen vorn am Feld, von oben herab, verschieden lang
      for (let i = 0; i < 6; i++) {
        const q = 0.06 + i * 0.16;
        const long = 1.1 + cellHash(x, y, 60 + i) * 0.7;
        const [px, py] = dx ? [dx > 0 ? x + 0.3 : x + 0.62, y + q] : [x + q, dy > 0 ? y + 0.3 : y + 0.62];
        out.push([px, py, h + 2 - long, 0.08, 0.08, long, C.ice, C.iceTop]);
        out.push([px + 0.02, py + 0.02, h + 2 - long - 0.12, 0.04, 0.04, 0.12, C.iceTop]);
      }
      // davor eine flache Stufe aus Eis, die hinab zeigt
      out.push([x + 0.05, y + 0.05, h, 0.9, 0.9, 0.06, C.ice, C.iceTop]);
    }
  return out;
}

/**
 * Die offenen Eistreppen (seit Schritt c `U` und `V`): auf jedem Feld zwei türkise Kanten über den Stufen der neutralen
 * Treppe und, wo neben dem Feld Eiswand ist, ein Eissäulchen mit hellem Kopf an der Seite (wie ein Geländer aus Eis)
 */
function openStairs(world: World, grid: LookGrid): Part[] {
  const way = world.insides?.get('eisgrotte');
  if (!way) return [];
  const out: Part[] = [];
  for (const k of way.stairs.keys()) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    const h = grid.cell(x, y).h;
    for (const q of [0.3, 0.65]) out.push([x + 0.1, y + q - 0.01, h + 0.05, 0.8, 0.08, 0.02, C.vein, C.vein]);
    for (const d of ['n', 'e', 's', 'w'] as const) {
      if (!grid.cell(x + STEP[d][0], y + STEP[d][1]).wall) continue;
      const [px, py] = d === 'n' ? [0.43, 0.04] : d === 's' ? [0.43, 0.82] : d === 'w' ? [0.04, 0.43] : [0.82, 0.43];
      out.push([x + px, y + py, h, 0.14, 0.14, 0.75, C.ice, C.iceTop]);
      out.push([x + px + 0.03, y + py + 0.03, h + 0.75, 0.08, 0.08, 0.08, C.lamp, C.lamp, undefined, SHINE]);
    }
  }
  return out;
}

/** Wie ein Eiszapfen der Halle hängt: Oberkante des Eisbrockens oben und Absätze des Zapfens (über dem Boden) */
export const ZAPFEN_FORM = { top: 2.95, steps: [2.7, 2.42, 2.14, 1.94, ZAPFEN_TIP] } as const;

/**
 * Ein Eiszapfen der Klingenden Halle über (x, y) auf Boden der Höhe `h`: oben ein Brocken Eis (er hängt am Dunkel über
 * der Halle), darunter der Zapfen in Absätzen bis zu seiner Spitze knapp über Jonas' Kopf, zwei kleine Nebenzapfen; am
 * Boden ein Kranz aus Reif (acht Flocken), so sieht man, wo es klingt
 */
export function zapfenParts(x: number, y: number, h: number): Part[] {
  const [mx, my] = [x + 0.5, y + 0.5];
  const sq = (w: number, z0: number, z1: number, color: string, top: string = color): Part => [
    mx - w / 2,
    my - w / 2,
    h + z0,
    w,
    w,
    z1 - z0,
    color,
    top,
  ];
  const { top, steps } = ZAPFEN_FORM;
  const widths = [0.26, 0.19, 0.12, 0.06];
  const out: Part[] = [sq(0.56, steps[0], top, C.zapfen, C.iceTop)];
  for (let i = 0; i < widths.length; i++) out.push(sq(widths[i]!, steps[i + 1]!, steps[i]!, C.zapfen, C.iceTop));
  out.push([mx - 0.03, my - 0.03, h + steps[2], 0.06, 0.06, steps[0] - steps[2], C.vein, C.vein]); // türkiser Kern
  // zwei Nebenzapfen am Brocken, kürzer, fest je Feld versetzt
  for (const [i, side] of [
    [0, -1],
    [1, 1],
  ] as const) {
    const long = 0.25 + cellHash(x, y, 80 + i) * 0.2;
    const off = side * 0.2;
    out.push([mx + off - 0.04, my - off - 0.04, h + steps[0] - long, 0.08, 0.08, long, C.zapfen, C.iceTop]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    out.push([mx + Math.cos(a) * 0.32 - 0.04, my + Math.sin(a) * 0.32 - 0.04, h, 0.08, 0.08, 0.008, C.frost, C.frost]);
  }
  return out;
}

/** Die sieben Eiszapfen der Halle */
function zapfen(world: World, grid: LookGrid): Part[] {
  return cellsOn(world, ZAPFEN, 'klanghalle').flatMap(([x, y]) => zapfenParts(x, y, grid.cell(x, y).h));
}

/** Anteil der Felder des Sees mit einem feinen Riss und mit einem Glanzpunkt im Eis (fest je Feld) */
export const SEE_LOOK = { crack: 0.22, glint: 0.14 } as const;

/**
 * Das Eis des Sees: Auf manchen Feldern liegt ein feiner, weißer Riss (zwei schmale Striche über Eck), auf anderen ein
 * Glanzpunkt; flach auf der Oberfläche, fest je Feld (nichts bricht: die Risse sind tief im dicken Eis)
 */
function seeEis(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const ch of ON_ICE)
    for (const [x, y] of cellsOn(world, ch, 'eissee')) {
      const h = grid.cell(x, y).h;
      const a = cellHash(x, y, 90);
      if (a < SEE_LOOK.crack) {
        const o = 0.15 + cellHash(x, y, 91) * 0.4;
        out.push([x + o, y + 0.2, h, 0.5, 0.025, 0.004, C.crack, C.crack]);
        out.push([x + o + 0.45, y + 0.2, h, 0.025, 0.4, 0.004, C.crack, C.crack]);
      } else if (a < SEE_LOOK.crack + SEE_LOOK.glint) {
        const [gx, gy] = [x + 0.2 + cellHash(x, y, 92) * 0.5, y + 0.2 + cellHash(x, y, 93) * 0.5];
        out.push([gx, gy, h, 0.08, 0.08, 0.005, C.mirrorGlint, C.mirrorGlint, undefined, SHINE]);
      }
    }
  return out;
}

/**
 * Das Silberfisch-Becken (`D`): ein niedriger Rand aus Eis um dunkles, stilles Wasser, vor dem Fenster des Silberfischs.
 * Es bleibt leer, solange er hinter dem beschlagenen Fenster schläft (ein Wesen, mitwachsen-eisgrotte-wesen-look.ts);
 * ob er mit dem freien Fenster (Schritt d) herüberkommt, bestimmt die Geschichte
 */
export function beckenParts(x: number, y: number, h: number): Part[] {
  const [o, w, t, z] = [0.08, 0.84, 0.09, 0.22];
  return [
    [x + o + t, y + o + t, h, w - 2 * t, w - 2 * t, 0.1, C.water, C.waterTop],
    [x + o, y + o, h, w, t, z, C.ice, C.iceTop],
    [x + o, y + o + w - t, h, w, t, z, C.ice, C.iceTop],
    [x + o, y + o + t, h, t, w - 2 * t, z, C.ice, C.iceTop],
    [x + o + w - t, y + o + t, h, t, w - 2 * t, z, C.ice, C.iceTop],
  ];
}

/**
 * Das Schneenest der kleinsten Krümel im Kinderzimmer: auf dem Fund `K` und den Feldern daneben am Ende der Nische ein
 * weiches Polster aus Schnee mit einem Rand (die Krümel liegen darauf)
 */
export function nestParts(x: number, y: number, h: number): Part[] {
  return [
    [x + 0.06, y + 0.06, h, 0.88, 0.88, 0.05, C.snowShade, C.snow],
    [x + 0.02, y + 0.02, h, 0.96, 0.1, 0.12, C.snowShade, C.snow],
    [x + 0.02, y + 0.88, h, 0.96, 0.1, 0.12, C.snowShade, C.snow],
  ];
}

/** Das Nest im Plan des Sees: der Fund `K` am Ende des Kinderzimmers und die zwei Felder darüber und daneben */
export const NEST: readonly (readonly [number, number])[] = [
  [26, 25],
  [26, 24],
  [25, 24],
];

/** Becken und Nest auf ihren Feldern */
function funde(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'D', 'klanghalle')) out.push(...beckenParts(x, y, grid.cell(x, y).h));
  const at = placeMap(world, 'eisgrotte', EISGROTTE_PLACE);
  if (at)
    for (const [c, r] of NEST) {
      const [x, y] = at('eissee', c, r);
      const cell = grid.cell(x, y);
      if (!cell.wall) out.push(...nestParts(x, y, cell.h));
    }
  return out;
}

/** Höhe des Schneebetts (Oberkante der Decke über dem Boden) und der halben Kuppel des Iglus darüber */
export const IGLU = { bed: 0.44, dome: 1.3 } as const;

/**
 * Das Schneebett der Iglu-Bettkammer: ein Bett aus Schneeblöcken mit Laken, Kissen und einer hellblauen Decke (das
 * Kopfende im Norden wie jedes Bett, dort liegt der Kopf des Schläfers), dahinter eine halbe Kuppel aus Schneeblöcken
 * in drei Lagen (das Iglu, nach vorn und oben offen: von oben sieht man den Schläfer). Kein Gold, kein Rot
 */
export function iglubettParts(x: number, y: number, h: number): Part[] {
  const out: Part[] = [
    [x + 0.06, y + 0.08, h, 0.88, 0.86, 0.3, C.snowShade, C.snow],
    [x + 0.09, y + 0.12, h + 0.3, 0.82, 0.8, 0.07, C.sheet],
    [x + 0.22, y + 0.15, h + 0.37, 0.56, 0.2, 0.07, C.sheet],
    [x + 0.1, y + 0.44, h + 0.36, 0.8, 0.48, 0.08, C.blanket],
  ];
  // die halbe Kuppel hinter dem Kopfende: drei Lagen Schneeblöcke, jede etwas weiter hinten und schmaler
  for (let k = 0; k < 3; k++) {
    const inset = k * 0.08;
    out.push([
      x - 0.02 + inset,
      y - 0.02 + inset * 0.5,
      h + k * 0.42,
      1.04 - 2 * inset,
      0.14,
      0.42,
      C.snowShade,
      C.snow,
    ]);
    out.push([x - 0.02 + inset, y + 0.1 + inset * 0.5, h + k * 0.42, 0.1, 0.4 - k * 0.1, 0.42, C.snowShade, C.snow]);
    out.push([x + 0.92 - inset, y + 0.1 + inset * 0.5, h + k * 0.42, 0.1, 0.4 - k * 0.1, 0.42, C.snowShade, C.snow]);
  }
  out.push([x + 0.3, y + 0.04, h + IGLU.dome - 0.04, 0.4, 0.14, 0.08, C.snow]); // Schlussstein oben
  return out;
}

/** Das Bett und die feste Flocke: Dinge auf Feldern der Gegend */
function bedParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco === 'bed') out.push(...iglubettParts(x, y, c.h));
  }
  return out;
}

/**
 * Was in der Wand steckt, auf die Seite zum Gang gemalt: die beschlagenen Fenster `F` (Milchglas in einem Rahmen aus
 * Eis, mit Eisblumen), die Spiegelwand `Y` (glattes, helles Eis mit Glanzlichtern) und das Bild der Schmelzwand `g`
 * (Milchglas ohne Rahmen, wie die Wand im Flockensaal). Nur auf Feldern einer Wand neben Boden
 */
function wallFaces(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const at = (ch: string) => cellsOn(world, ch);
  for (const [wx, wy] of at(FENSTER))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [fx, fy, fw, fd] = faceBox(f.x, f.y, f.to, 0.06);
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.08, 0.8);
      out.push([fx, fy, h + 0.3, fw, fd, 1.4, C.ice, C.iceTop]); // Rahmen
      out.push([px, py, h + 0.4, pw, pd, 1.2, C.pane, C.paneTop, undefined, SHINE]); // beschlagenes Glas
      const [sx, sy, sw, sd] = faceBox(f.x, f.y, f.to, 0.09, 0.18);
      out.push([sx, sy, h + 0.7 + cellHash(wx, wy, 70) * 0.5, sw, sd, 0.18, C.frost]); // Eisblume
    }
  for (const [wx, wy] of at(SPIEGEL))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.06);
      out.push([px, py, h, pw, pd, 1.9, C.mirror, C.mirrorGlint]);
      const [gx, gy, gw, gd] = faceBox(f.x, f.y, f.to, 0.07, 0.08);
      out.push([gx, gy, h + 0.5 + cellHash(wx, wy, 71) * 0.6, gw, gd, 0.5, C.mirrorGlint]); // Glanzlicht
    }
  for (const [wx, wy] of at(SCHMELZ.back))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.06, 0.92);
      out.push([px, py, h, pw, pd, 1.8, C.pane, C.paneTop]);
    }
  return out;
}

/** Kleine Dinge an den Wänden: Eiskristalle, die von selbst leuchten, und Schneebüschel, fest je Feld */
export const EISGROTTE_CLUTTER = { share: 0.14, gap: 3 } as const;

/**
 * Felder, an die nichts an die Wand kommt: Tür, Treppen, Funde, Bett, Eiszapfen, Ankunft; seit Schritt d auch nicht vor
 * die Fenster (dort steckt die Geschichte), an die Schmelzwand (dort steht der Wegweiser) und an die Flocke
 */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('eisgrotte');
  return [
    ...['T', 'U', 'V', 'W', 'S', 'B', 'C', 'D', 'E', 'K', ZAPFEN, FENSTER, SCHMELZ.wall, FLOCKE].flatMap((ch) =>
      cellsOn(world, ch),
    ),
    ...(way?.landing ?? []),
  ];
}

/** Wo Eiskristalle und Schneebüschel stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Treppen, Funden */
export function eisgrotteClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  return wallSpots(grid, world, {
    share: EISGROTTE_CLUTTER.share,
    salt: 53,
    gap: EISGROTTE_CLUTTER.gap,
    keep: keptCells(world),
    near: 1,
  });
}

/** Eiskristalle (klar, mit hellem Kern) und Schneebüschel dicht an geraden Wänden */
export function eisgrotteClutter(world: World, grid: LookGrid): Part[] {
  return eisgrotteClutterSpots(world, grid).flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const [dx, dy] = STEP[to];
    const mx = x + 0.5 + dx * 0.4;
    const my = y + 0.5 + dy * 0.4;
    if (cellHash(x, y, 57) < 0.6) {
      const tall = 0.4 + cellHash(x, y, 58) * 0.5;
      return [
        [mx - 0.08, my - 0.08, h, 0.16, 0.16, tall, C.ice, C.iceTop],
        [mx - 0.04, my - 0.04, h + tall, 0.08, 0.08, 0.08, C.lamp, C.lamp, undefined, SHINE],
        [mx + 0.06, my - 0.14, h, 0.1, 0.1, tall * 0.5, C.vein, C.iceTop],
      ];
    }
    return [
      [mx - 0.14, my - 0.14, h, 0.28, 0.28, 0.08, C.snowShade, C.snow],
      [mx - 0.08, my - 0.08, h + 0.08, 0.16, 0.16, 0.06, C.snow],
    ];
  });
}

/** Alle Dinge der gebauten Eisgrotte */
export const eisgrotteThings = (world: World, grid: LookGrid): Part[] => [
  ...spaltInside(world, grid),
  ...closedStair(world, grid),
  ...openStairs(world, grid),
  ...zapfen(world, grid),
  ...seeEis(world, grid),
  ...funde(world, grid),
  ...bedParts(world, grid),
  ...wallFaces(world, grid),
  ...eisgrotteClutter(world, grid),
];

/** Aussehen der Eisgrotte drinnen für die neutrale Szene */
export const EISGROTTE_LOOK: InsideLook3D = {
  realm: 'eisgrotte',
  colors: C,
  skins: { wall: 'eisblock', floor: 'schnee' },
  floorTones: EISGROTTE_NOTES.spalt.floor,
  drift: C.drift,
  bottom: 0.6,
  dark: EISGROTTE_SKY.dark,
  stair: C.stair,
  // kühles, helles Licht von oben, von unten tiefes Blau (vom Eis zurückgeworfen), etwas gedämpfter als das Tal;
  // Eiskristalle an den Wänden statt Laternen (dieselben Lichtinseln), keine Dunkelheit von oben
  // #255 X3e: in hellen Zonen wirft das Eis Licht zurück (`bounce`, neutral wie im Garten oben): Flocke, Zapfen und
  // ferne Wände bleiben über der Schulter hell statt schiefergrau
  light: {
    ...{ sky: '#eaf8ff', ground: '#5a90bc', hemi: 1.15, bright: 1.35, near: 1.4, lantern: 0.9, nearColor: '#d8f4ff' },
    bounce: EISGROTTE_BOUNCE,
  },
  // #255 X3e: jede Zone in ihrem eigenen Blau, Hintergrund und Dunst hell wie leuchtendes Eis, der Dunst weiter weg
  lift: eisgrotteLift,
  open: EISGROTTE_SKY.open,
  fog: EISGROTTE_FOG,
  lanternGap: 6,
  wallReach: 2,
  things: eisgrotteThings,
  notes: eisgrotteNotes,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const eisgrotteCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const eisgrotteOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  eisgrotteOrte(world, grid).get(`${p[0]},${p[1]}`);
