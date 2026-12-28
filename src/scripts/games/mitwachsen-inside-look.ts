// Aussehen drinnen – rein, ohne DOM und Three.js, nur für Welt-Pakete und den Test-Gang (#234 P6, Architektur-Regel
// `inside-is-for-packs`): Boden, Wände, gemaltes Band, Laternen und Lichtflecken als Teile (`Part`, wie die Modelle der
// Wesen); daraus baut die Ansicht ihre Geometrie mit dem Zeichner des Spiels (`modelGeometry`, mitwachsen-3d.ts). Aus dem
// Test-Gang (P0, gang/gang-look.ts nutzt es von hier) gezogen, damit die Pyramide und später der Unterwasser-Teil der
// Wasserwelt (#235) dieselben Teile haben. Wände und Böden sind Dinge mit feinen Mustern (Skins aus
// src/lib/games/skins.ts, wie Jonas, Glitzi und die Tiere), keine Geländekacheln: Das Gelände draußen bleibt aus Blöcken.
// Farben und Muster bringt das Paket (`InsideLook`); in den Typen kommt kein bestimmter Ort vor. Eine Decke gibt es hier
// nicht (Spieltest vom 24.12.2026: nach oben ein Übergang ins Dunkle). Seit P7 (Spieltest: „mehr Abwechslung am Boden“,
// „eine eigene Note je Kammer“): das Band als Fries mit Bildzeichen (feines Muster `band`), Platten mit leisen Tönen je
// Feld, Sandverwehungen in den Ecken und eine Note je Ort (`InsideNote`: Farbe des Bands, Töne des Bodens), die das Paket
// aus seinen Daten wählt.
// Koordinaten der Teile: vorn = x des Feldes (Osten), rechts = y (Süden), unten = Höhe; ein Feld reicht von x bis x + 1.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Pyramiden-Ansicht (#234 P6)“ und „Feine Muster drinnen (#234 P7)“)

import type { Dir, Fine, Part } from '../../lib/games/front';
import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { Skin } from '../../lib/games/skins';
import { CLOCK } from './mitwachsen-inside-turn';
import type { InsideWay } from './mitwachsen-pack-types';
import type { World } from './mitwachsen-world';

/** Schritt je Richtung (x, y) */
export const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

/** Richtung auf der Karte von `a` nach `b` (Nachbarn; nur das Vorzeichen zählt), für jeden Ort gleich */
export const dirOf = (a: Point, b: Point): Dir | undefined =>
  CLOCK.find((d) => STEP[d][0] === Math.sign(b[0] - a[0]) && STEP[d][1] === Math.sign(b[1] - a[1]));

/**
 * Ein Feld für das Aussehen: Wand (mit Oberkante `h`) oder Boden (Höhe `h`; eine Rampe hat ihre Mitte bei `h` und steigt
 * um 1 in Richtung `ramp`)
 */
export type LookCell = { readonly wall: boolean; readonly h: number; readonly ramp?: Dir | null };
/** Felder des Innenraums: Boden-Felder (in der Reihenfolge des Bauens) und das Feld an jeder Stelle (außerhalb Wand) */
export type LookGrid = {
  readonly floors: readonly (readonly [number, number])[];
  readonly cell: (x: number, y: number) => LookCell;
};

/** Eine Laterne an der Wand: Feld davor (Boden) und Richtung zur Wand */
export type Lantern = { readonly x: number; readonly y: number; readonly to: Dir };

/** Farben und Muster eines Innenraums (aus seinem Paket); `bottom`: Unterkante von Boden und Wänden */
export type InsideLook = {
  readonly colors: {
    readonly wall: string;
    readonly wallTop: string;
    readonly floor: string;
    readonly floorTop: string;
    readonly band: string;
    readonly bandDot: string;
    readonly lamp: string;
    readonly bracket: string;
  };
  /**
   * Muster der Wände, des Bodens und (seit P7) des Bands als Fries; ohne `band` bleibt es der Streifen mit Punkten.
   * `floorMore`: weitere Spielarten des Bodens (Riss an anderer Stelle, ohne Riss), je Feld fest gewählt (`floorSkinAt`)
   */
  readonly skins: {
    readonly wall: Skin;
    readonly floor: Skin;
    readonly floorMore?: readonly Skin[];
    readonly band?: Skin;
  };
  readonly bottom: number;
  /** Töne der Bodenplatten (Oberseite), je Feld fest gewählt (P7: nicht alle Platten gleich); ohne nur `floorTop` */
  readonly floorTones?: readonly string[];
  /**
   * #255 X5b: kein Band an den Wänden (das Wolkenschloss: Sein Wulst am Rand ist niedriger als das Band, es schwebte
   * sonst über ihm); ohne gibt es das Band wie bisher
   */
  readonly noBand?: true;
};

/**
 * Note eines Orts drinnen (P7, „eine eigene Note je Kammer“): Farbe des Bands, Töne des Bodens und das Mosaik in seinen
 * Räumen (Spieltest: „Bodenmosaike in Kammern“)
 */
export type InsideNote = {
  readonly band?: string;
  readonly floor?: readonly string[];
  readonly mosaic?: string;
  /** #255 X1e: Farbe der Seiten des Bodens (Stufenkanten), sonst die des Aussehens */
  readonly side?: string;
  /**
   * #255 X5b: der Boden hier ohne feines Muster, auch mit feinen Wänden (weite Flächen wie der Dunst unter den
   * Wolkenwegen: das Muster kostete dort in 3D die meiste Zeit je Bild, man sieht es von weitem ohnehin nicht)
   */
  readonly plain?: true;
  /**
   * #255 X5c: Muster des Bodens hier statt `skins.floor` (das Wolkenschloss: Wolke auf den Wegen, Platten aus
   * Wolkenstein im Schloss); ohne das Muster des Aussehens
   */
  readonly skin?: Skin;
};
/** Note je Boden-Feld (keine: die Farben des Aussehens) */
export type NoteAt = (x: number, y: number) => InsideNote | undefined;

/**
 * #255 X5c: eine Wand mit eigener Farbe und eigenem Muster (das Wolkenschloss: der weiche Wulst aus Wolke an den Wegen,
 * Mauern aus Wolkenstein im Schloss, je Turm getönt); fehlt ein Wert, gilt der des Aussehens
 */
export type WallNote = { readonly color?: string; readonly top?: string; readonly skin?: Skin };
/** Note je Wand-Feld (keine: Farben und Muster des Aussehens) */
export type WallAt = (x: number, y: number) => WallNote | undefined;

/** #255 X5c Review: Teile einer Kulisse nur für 3D (`InsideLook3D.backdrop`) und an welchen Feldern der Figur sie steht */
export type Backdrop = { readonly parts: readonly Part[]; readonly seen: (x: number, y: number) => boolean };

/**
 * Was ein Paket für seine Ansicht drinnen bringt: Farben und Muster (`InsideLook`, dazu Treppe, Tür und das Dunkel),
 * Licht (Grundlicht, mit „hell“, Licht um die Figur, Laternen), Abstand der Laternen, und Dinge auf Feldern (Bett, Sarg)
 */
export type InsideLook3D = InsideLook & {
  readonly realm: RegionId;
  readonly dark: string;
  readonly stair: string;
  readonly light: {
    readonly sky: string;
    readonly ground: string;
    readonly hemi: number;
    readonly bright: number;
    readonly near: number;
    readonly lantern: number;
    /**
     * #255 X1e: Licht von unten, wo es ganz hell ist (vom hellen Boden zurückgeworfen): Mit der Helligkeit (`lift`)
     * gleitet die untere Farbe des Grundlichts von `ground` hierhin, so bleiben Seiten (Wesen, Kanten) in hellen Zonen
     * lesbar. Ohne bleibt `ground`
     */
    readonly bounce?: string;
    /**
     * #255 X3b: Farbe des Lichts um die Figur (sonst warmes Laternenlicht, wie in Pyramide und Garten); die Eisgrotte
     * leuchtet kühl, ohne warmen Fleck um Jonas
     */
    readonly nearColor?: string;
  };
  /** Abstand der Laternen (Felder); 0: keine (#255 X5b, das Wolkenschloss: hier gibt es nichts zu erhellen) */
  readonly lanternGap: number;
  /** so viele Felder Mauerwerk neben den Gängen werden gezeichnet (steil von oben kein Blick ins Leere) */
  readonly wallReach: number;
  things?(world: World, grid: LookGrid): Part[];
  /** P7: die Note je Ort (Etage, Flügel), aus den Daten des Pakets; ohne überall die Farben des Aussehens */
  notes?(world: World, grid: LookGrid): NoteAt;
  /** #255 X5c: die Note je Wand-Feld (Farbe, Muster), aus den Daten des Pakets; ohne überall die des Aussehens */
  walls?(world: World, grid: LookGrid): WallAt;
  /**
   * #255 X5c Review: Kulissen weit hinter den Wänden (das Wolkenschloss: das Schloss über den Wolkenwegen, seine Türme
   * über dem Hof), nur in 3D, denn von oben braucht es keinen Horizont, und sie deckten dort Boden und Wände. Je Kulisse
   * `seen`: an welchen Feldern der Figur sie zu sehen ist (nicht in dem, was sie zeigt, sonst stünde dort ein falsches
   * Abbild). Ohne keine
   */
  backdrop?(world: World, grid: LookGrid): readonly Backdrop[];
  /**
   * #255 X5c Review: Dinge oben auf Wand-Feldern (Zinnen) zählen für die Kamera zur Wand (`crownsOf`,
   * mitwachsen-inside-camera.ts): Das Auge über der Schulter bleibt über ihnen, und zwischen Auge und Figur fallen sie
   * mit der Wand weg. Ohne: wie bisher (die Kamera kennt nur die Wände)
   */
  readonly crowned?: true;
  /**
   * #255 X5c Review: Auch das Mauerwerk hinter den Wänden am Gang fällt mit feinen Wänden weg, wenn es zwischen Auge und
   * Figur steht (wie mit einfachen Wänden). Das Wolkenschloss: hinter seiner zwei Felder dicken Mauer liegt tiefer Himmel,
   * dort steht das Auge knapp über der Mauer, und die zweite Reihe verdeckte sonst die Figur. Ohne: wie bisher (fein bleibt
   * es stehen)
   */
  readonly cutBehind?: true;
  /** P7: Farbe der Sandverwehungen in den Ecken; ohne keine */
  readonly drift?: string;
  /** P8: das Dunkel der Ansicht von oben (2D), als Werte (`InsideDark`); ohne kein Dunkel */
  readonly top?: InsideDark;
  /**
   * #255 X1c: wie hell es an einem Feld schon ist (0 … 1; ein Ort, der Zone für Zone heller wird, wie der Garten oben).
   * 0: Dunkel (`top.mask`) und Grundlicht (`light.hemi`) des Aussehens; 1: kein Dunkel und das Grundlicht von „Dunkle Orte
   * hell“ (`light.bright`). Mit dem Elternschalter gilt das Hellere von beiden. Beide Ansichten gleiten über etwa 1 bis
   * 2 s dorthin (bei reduzierter Bewegung sofort), damit nichts blendet. Ohne: überall 0
   */
  lift?(world: World, x: number, y: number): number;
  /**
   * #255 X1d: die Farbe des offenen Himmels über einem Ort, der oben offen ist (der Garten oben). In 3D gleiten Hintergrund
   * und Nebel mit der Helligkeit (`lift`, im Quadrat) vom Dunkel (`dark`) zu ihr: Im Dunkeln bleibt es dunkel, ganz
   * hell sieht man über den Wänden den Himmel. Ohne: immer `dark`
   */
  readonly open?: string;
  /**
   * #255 X5e: die Farbe des offenen Himmels an einem Feld, wo sie je Stelle anders ist (das Wolkenschloss: je Zone ein
   * Himmel, morgens rosa unten, klares Blau oben im Glockensaal); undefined: `open`. Zwischen den Zonen liegt eine Treppe
   * mit Abblenden, darum springt die Farbe dort, ohne zu gleiten. Nur 3D; von oben (2D) bleibt der Grund `dark`
   */
  openAt?(world: World, x: number, y: number): string | undefined;
  /**
   * #255 X3e: wie weit hinter der Figur der Dunst beginnt und wo er alles deckt (Felder; ohne `INSIDE_FOG` der Ansicht, 5
   * bis 13). Die Eisgrotte mit ihren großen Hallen sieht weiter, damit die ferne Wand und die große Flocke lesbar bleiben
   */
  readonly fog?: { readonly from: number; readonly far: number };
};

/**
 * Das Dunkel eines Innenraums von oben (#234 P8, mit dem gemeinsamen Dunkel aus der Höhle, mitwachsen-dark.ts): Farbe
 * (`color`, selbst nie dunkler als die Untergrenze der Helligkeit, so wird nichts darunter schwarz), Stärke abseits der
 * Lichtinseln (`mask`) und mit „Dunkle Orte hell“ (`bright`), Lichtkreis um die Figur (`hole`), Lichtinsel an jeder
 * Laterne (`lantern`) und an der Tür drinnen (`door`, Tageslicht), höchstens `most` Löcher je Bild, Gleiten nach dem
 * Umlegen in `fade` ms, ein warmer Schein über den Inseln (`glow`). Die Nacht nimmt das Dunkel drinnen nicht weg (Review
 * P8): drinnen gibt es keine Nachtschicht darüber, und in 3D ändert die Nacht drinnen nichts; ein Dimmen zur Bettzeit
 * käme in 2D und 3D gleich
 */
export type InsideDark = {
  readonly color: string;
  readonly mask: number;
  readonly bright: number;
  readonly hole: number;
  readonly lantern: number;
  readonly door: number;
  readonly most: number;
  readonly fade: number;
  /** warmer Schein über jeder Lichtinsel (Farbe, Deckkraft in der Mitte), damit sie warm wirken, nicht nur weniger dunkel */
  readonly glow?: { readonly color: string; readonly alpha: number };
  /** P9: kleine Lichtinsel um jedes Wesen, das leise glimmt (`RideBody.beacon`); ohne keine */
  readonly beacon?: number;
  /** P10: Lichtinsel um den Begleiter (Glitzi als Licht, mitwachsen-inside-begleiter.ts); ohne keine */
  readonly companion?: number;
  /** P10: Lichtinsel je Feld des Sonnenstrahls am Morgen (`beamCells`, so stark wie der Morgen); ohne keine */
  readonly morning?: number;
};

/** Höhe der Laternen und des gemalten Bands über dem Boden */
export const LAMP_Z = 1.25;
export const BAND_Z = 1.2;
/**
 * Das Band als Fries (P7): Unterkante über dem Boden und Höhe (genau eine Kachel des Musters, zwei Reihen Bildzeichen),
 * unter den Laternen, damit keine ein Zeichen verdeckt; tief genug, dass die Kamera über der Schulter es sieht
 */
export const FRIEZE = { z: 0.5, h: 0.5 } as const;

/** Fester Wert 0 … 1 je Feld (kleiner Hash): gleiche Wahl in jeder Welt und in jedem Bild */
export const cellHash = (x: number, y: number, salt = 0): number => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Liegt (x, y) mitten in einem Raum (alle acht Nachbarn Boden, keine Rampe)? Gänge von 2 Feldern haben keine solchen */
export function inRoom(grid: LookGrid, x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = grid.cell(x + dx, y + dy);
      if (c.wall || c.ramp) return false;
    }
  return true;
}

/** Mosaik: ein Gitter aus Rauten (Diagonalen alle 4 Felder in beide Richtungen) */
export const onMosaic = (x: number, y: number): boolean =>
  (((x + y) % 4) + 4) % 4 === 0 || (((x - y) % 4) + 4) % 4 === 0;

/**
 * Ton der Platte auf (x, y): mitten in einem Raum auf dem Rautengitter das Mosaik der Note, sonst einer der Töne aus der
 * Note des Orts oder dem Aussehen, sonst die Oberseite
 */
function toneAt(look: InsideLook, note: InsideNote | undefined, x: number, y: number, room: boolean): string {
  if (note?.mosaic && room && onMosaic(x, y)) return note.mosaic;
  const tones = note?.floor ?? look.floorTones;
  if (!tones?.length) return look.colors.floorTop;
  return tones[Math.floor(cellHash(x, y) * tones.length)] ?? look.colors.floorTop;
}

/**
 * Muster des Bodens auf (x, y): `skins.floor` oder eine der Spielarten `skins.floorMore`, fest je Feld (Review P7: nicht
 * auf jeder Platte derselbe Riss an derselben Stelle, wie gestempelt)
 */
export function floorSkinAt(look: InsideLook, x: number, y: number): Skin {
  const all = [look.skins.floor, ...(look.skins.floorMore ?? [])];
  return all[Math.floor(cellHash(x, y, 11) * all.length)] ?? look.skins.floor;
}

const fineOf = (fine: boolean, skin: Skin): Fine | undefined => (fine ? { skin } : undefined);

/** Rampe als glattes, geneigtes Band (`Ribbon`) von ihrem tiefen Rand (0) zum hohen (1), ab Höhe `z` */
function rampPart(x: number, y: number, z: number, up: Dir, color: string, fine: Fine | undefined): Part {
  const [dx, dy] = STEP[up];
  // Anfang und Ende entlang der Steigung, je links und rechts quer dazu (in Feld-Koordinaten relativ zu x, y)
  const at = (s: number, side: number): [number, number, number] => {
    const cx = 0.5 + dx * (s - 0.5) + -dy * (side - 0.5);
    const cy = 0.5 + dy * (s - 0.5) + dx * (side - 0.5);
    return [cx, cy, s];
  };
  const pts = [...at(0, 0), ...at(0, 1), ...at(1, 0), ...at(1, 1)];
  return [x, y, z, 1, 1, 1, color, null, undefined, fine, { pts, h: 0.02 }];
}

/**
 * Boden: ein Block je Boden-Feld von der Unterkante bis zu seiner Höhe, die Rampe als Schräge. Ohne die helle Oberkante
 * der feinen Dinge (`plain`), sonst läge ein helles Gitter über dem ganzen Boden. Seit P7 hat jede Platte einen der Töne
 * ihres Orts (`note`, `floorTones`) und eine der Spielarten des Musters (`floorSkinAt`), beides fest je Feld
 */
export function floorParts(grid: LookGrid, look: InsideLook, fine: boolean, note?: NoteAt): Part[] {
  const out: Part[] = [];
  const { floor } = look.colors;
  for (const [x, y] of grid.floors) {
    const c = grid.cell(x, y);
    const here = note?.(x, y);
    const f: Fine | undefined =
      fine && !here?.plain ? { skin: here?.skin ?? floorSkinAt(look, x, y), plain: true } : undefined;
    const top = toneAt(look, here, x, y, !c.ramp && inRoom(grid, x, y));
    const side = here?.side ?? floor;
    if (c.ramp) {
      const low = c.h - 0.5;
      out.push([x, y, look.bottom, 1, 1, low - look.bottom, side, top, undefined, f]);
      out.push(rampPart(x, y, low, c.ramp, top, f));
    } else out.push([x, y, look.bottom, 1, 1, c.h - look.bottom, side, top, undefined, f]);
  }
  return out;
}

/**
 * Wand-Felder bis `reach` Felder (auch schräg) neben einem Boden, je einmal, in der Reihenfolge der Böden: Mit 1 nur die
 * Wände am Gang; mehr füllt das Mauerwerk dahinter, damit eine Kamera steil von oben nicht ins Leere schaut
 */
export function wallsNear(grid: LookGrid, reach = 1): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const [x, y] of grid.floors)
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++) {
        const [wx, wy] = [x + dx, y + dy];
        const k = `${wx},${wy}`;
        if (seen.has(k) || !grid.cell(wx, wy).wall) continue;
        seen.add(k);
        out.push([wx, wy]);
      }
  return out;
}

/**
 * Wände: ein Block je Wand-Feld neben dem Gang (bis `reach`, `wallsNear`), von der Unterkante bis zu seiner Oberkante;
 * seit #255 X5c mit der Note des Pakets je Wand-Feld (`wallAt`: Farbe, Muster), sonst der des Aussehens
 */
export function wallParts(grid: LookGrid, look: InsideLook, fine: boolean, reach = 1, wallAt?: WallAt): Part[] {
  const { wall, wallTop } = look.colors;
  return wallsNear(grid, reach).map(([x, y]): Part => {
    const h = grid.cell(x, y).h;
    const n = wallAt?.(x, y);
    const f = fineOf(fine, n?.skin ?? look.skins.wall);
    return [x, y, look.bottom, 1, 1, h - look.bottom, n?.color ?? wall, n?.top ?? n?.color ?? wallTop, undefined, f];
  });
}

/** Die Gegenrichtung je Richtung */
export const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/**
 * Die Nachbarn eines Felds, die im Gitter Boden sind, je mit der Richtung von dort zurück zum Feld (#255 X5c aus der
 * Glutküche hierher, für Dinge in der Wand, die man vom Gang aus sieht)
 */
export function floorsBeside(grid: LookGrid, x: number, y: number): { x: number; y: number; to: Dir }[] {
  const out: { x: number; y: number; to: Dir }[] = [];
  for (const d of CLOCK) {
    const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
    if (!grid.cell(nx, ny).wall) out.push({ x: nx, y: ny, to: BACK[d] });
  }
  return out;
}

/**
 * Ein Quader quer über die Felder `cells` an ihrer Seite `to` (Richtung von den Feldern in die Wand): Rand und ob er
 * quer zu x liegt (`flat`); #255 X5c aus der Glutküche hierher
 */
export function across(cells: readonly (readonly [number, number])[], to: Dir) {
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  return {
    x0: Math.min(...xs),
    x1: Math.max(...xs) + 1,
    y0: Math.min(...ys),
    y1: Math.max(...ys) + 1,
    flat: !STEP[to][0],
  };
}

/**
 * Quader flach an der Wand in Richtung `d` vom Feld (x, y) aus: `depth` tief in den Gang, über die ganze Breite des
 * Feldes oder (mit `width`) nur so breit in der Mitte. Liefert vorn, rechts, Länge, Breite
 */
export function faceBox(x: number, y: number, d: Dir, depth: number, width = 1): [number, number, number, number] {
  const m = (1 - width) / 2;
  if (d === 'n') return [x + m, y, width, depth];
  if (d === 's') return [x + m, y + 1 - depth, width, depth];
  if (d === 'w') return [x, y + m, depth, width];
  return [x + 1 - depth, y + m, depth, width];
}

/**
 * Gemaltes Band an den Wänden zum Gang. Fein und mit Muster `skins.band` (P7, Spieltest: „Hieroglyphen auf jeden Fall“):
 * ein Fries (`FRIEZE`) mit zwei Reihen eigener Bildzeichen, aufrecht in 2D und 3D, in der Farbe der Note des Orts.
 * Sonst (einfache Wände, oder ein Paket ohne Muster) ein warmer Streifen mit hellen Punkten
 */
export function bandParts(grid: LookGrid, look: InsideLook, fine = false, note?: NoteAt): Part[] {
  const out: Part[] = [];
  if (look.noBand) return out;
  const frieze = fine && look.skins.band ? ({ skin: look.skins.band, plain: true } as const) : null;
  for (const [x, y] of grid.floors) {
    const h = grid.cell(x, y).h;
    const color = note?.(x, y)?.band ?? look.colors.band;
    for (const d of CLOCK) {
      if (!grid.cell(x + STEP[d][0], y + STEP[d][1]).wall) continue;
      const [bx, by, bw, bd] = faceBox(x, y, d, 0.03);
      if (frieze) {
        out.push([bx, by, h + FRIEZE.z, bw, bd, FRIEZE.h, color, null, undefined, frieze]);
        continue;
      }
      out.push([bx, by, h + BAND_Z, bw, bd, 0.14, color]);
      const [px, py, pw, pd] = faceBox(x, y, d, 0.045, 0.1);
      out.push([px, py, h + BAND_Z + 0.045, pw, pd, 0.05, look.colors.bandDot]);
    }
  }
  return out;
}

/**
 * Treppen heller: je Feld einer Treppe (`InsideWay.stairs`) eine Platte in `color` mit zwei Stufenkanten in der Oberseite
 * des Bodens (in 3D und von oben gleich, #234 P8)
 */
export function stairParts(grid: LookGrid, way: Pick<InsideWay, 'stairs'>, look: InsideLook, color: string): Part[] {
  const out: Part[] = [];
  for (const k of way.stairs.keys()) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    const h = grid.cell(x, y).h;
    out.push([x, y, h, 1, 1, 0.03, color]);
    for (const s of [0.3, 0.65]) out.push([x + 0.06, y + s, h + 0.03, 0.88, 0.06, 0.02, look.colors.floorTop]);
  }
  return out;
}

/** Eine Ecke drinnen: Boden-Feld (x, y) mit Wand in beiden Richtungen `a` und `b` (quer zueinander) und schräg dazwischen */
export type Corner = { readonly x: number; readonly y: number; readonly a: Dir; readonly b: Dir };

/** Alle Ecken der Böden (nicht auf Rampen), in der Reihenfolge der Böden, je Feld im Uhrzeigersinn ab Norden */
export function cornersOf(grid: LookGrid): Corner[] {
  const out: Corner[] = [];
  const wall = (x: number, y: number) => grid.cell(x, y).wall;
  for (const [x, y] of grid.floors) {
    if (grid.cell(x, y).ramp) continue;
    CLOCK.forEach((a, i) => {
      const b = CLOCK[(i + 1) % 4]!;
      const [ax, ay] = STEP[a];
      const [bx, by] = STEP[b];
      if (wall(x + ax, y + ay) && wall(x + bx, y + by) && wall(x + ax + bx, y + ay + by)) out.push({ x, y, a, b });
    });
  }
  return out;
}

/** Dicke einer Lage Sand in den Ecken */
const DRIFT_LAYER = 0.016;

/**
 * Sandverwehung in einer Ecke (P7, Spieltest: „Sandverwehungen in den Ecken“): drei flache, kleiner werdende Lagen Sand,
 * an beide Wände geschmiegt, zusammen kaum höher als die Fuge einer Platte (nah an der Kamera sähen dickere Lagen aus wie
 * Stufen; die Figur läuft darüber hinweg, es ist nur Bild)
 */
export function driftParts(grid: LookGrid, c: Corner, color: string): Part[] {
  const h = grid.cell(c.x, c.y).h;
  const k = cellHash(c.x, c.y, 7);
  const out: Part[] = [];
  [0.42 + k * 0.12, 0.3 + k * 0.08, 0.17].forEach((s, i) => {
    // Lage `s` groß in der Ecke zwischen den Wänden `a` und `b`
    const east = c.a === 'e' || c.b === 'e';
    const south = c.a === 's' || c.b === 's';
    out.push([east ? c.x + 1 - s : c.x, south ? c.y + 1 - s : c.y, h + i * DRIFT_LAYER, s, s, DRIFT_LAYER, color]);
  });
  return out;
}

/** Laterne an der Wand: Arm und Dach (dunkel), Leuchtkörper darunter (leuchtet aus sich selbst) */
export function lanternParts(grid: LookGrid, look: InsideLook, l: Lantern): { bracket: Part[]; lamp: Part[] } {
  const z = grid.cell(l.x, l.y).h + LAMP_Z;
  const [ax, ay, aw, ad] = faceBox(l.x, l.y, l.to, 0.36, 0.08);
  const [cx, cy, cw, cd] = faceBox(l.x, l.y, l.to, 0.3, 0.28);
  const [lx, ly, lw, ld] = faceBox(l.x, l.y, l.to, 0.26, 0.22);
  const { bracket, lamp } = look.colors;
  return {
    bracket: [
      [ax, ay, z + 0.27, aw, ad, 0.05, bracket],
      [cx, cy, z + 0.2, cw, cd, 0.07, bracket],
    ],
    lamp: [[lx, ly, z - 0.1, lw, ld, 0.3, lamp]],
  };
}

/** Lichtfleck vor einer Laterne auf dem Boden (Mitte x, y in Feldern, Höhe, Radius) */
export type Pool = { x: number; y: number; z: number; r: number };

export function poolOf(grid: LookGrid, l: Lantern, r = 1.5): Pool {
  const [ox, oy] = STEP[l.to];
  return { x: l.x + 0.5 + ox * 0.25, y: l.y + 0.5 + oy * 0.25, z: grid.cell(l.x, l.y).h + 0.015, r };
}

/**
 * Wo Laternen hängen (warme Lichtinseln, Spieltest vom 24.12.2026: dunkler, Licht in Inseln, dazwischen dämmrig): zuerst
 * an den Feldern `first` (Ankunft hinter der Tür, Absätze der Treppen), dann an Boden-Feldern mit einer Wand daneben, je
 * mindestens `gap` Felder (Schachbrett) von jeder anderen. Jede hängt an der ersten Wand im Uhrzeigersinn ab Norden.
 * Bestimmt nur durch die Felder, in jeder Welt gleich
 */
export function lanternSpots(
  grid: LookGrid,
  gap: number,
  first: readonly (readonly [number, number])[] = [],
): Lantern[] {
  const out: Lantern[] = [];
  if (gap <= 0) return out; // #255 X5b: keine Laternen
  const free = (x: number, y: number) => out.every((l) => Math.max(Math.abs(l.x - x), Math.abs(l.y - y)) >= gap);
  const wallOf = (x: number, y: number) => CLOCK.find((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
  for (const [x, y] of [...first, ...grid.floors]) {
    const c = grid.cell(x, y);
    if (c.wall || c.ramp) continue;
    const to = wallOf(x, y);
    if (to && free(x, y)) out.push({ x, y, to });
  }
  return out;
}

/** Ein Platz für ein kleines Ding an der Wand: Feld und die Wand dahinter */
export type WallSpot = { readonly x: number; readonly y: number; readonly to: Dir };

/**
 * Regel für kleine Dinge an der Wand: Anteil der Felder (`share`, je Feld fest über `cellHash` mit `salt`), Abstand
 * voneinander (`gap`, schräg gezählt), Felder, an die nichts kommt (`keep`, samt allen Feldern höchstens `near` weit), und
 * was das Paket sonst ausnimmt (`skip`, etwa die Platte eines Wegweisers)
 */
export type WallSpotRule = {
  readonly share: number;
  readonly salt: number;
  readonly gap: number;
  readonly keep: readonly (readonly [number, number])[];
  readonly near: number;
  readonly skip?: (x: number, y: number) => boolean;
};

/**
 * Wo kleine Dinge an der Wand stehen (Pyramide #234 P7/P8, Garten #255 X1b): nur auf ebenem, freiem Boden ohne Weg (nie
 * auf einem Pfad, auch nicht auf dem geheimen Weg zurück), an genau einer Wand (gerade Wand, keine Ecke), fern von `keep`
 * und mit Abstand voneinander, in der Reihenfolge der Boden-Felder. Was dort steht, bringt das Paket
 */
export function wallSpots(grid: LookGrid, world: Pick<World, 'cell'>, rule: WallSpotRule): WallSpot[] {
  const out: WallSpot[] = [];
  /** Abstand zweier Felder, schräg gezählt */
  const dist = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
  for (const [x, y] of grid.floors) {
    const c = grid.cell(x, y);
    const w = world.cell(x, y);
    if (c.ramp || w.solid || w.ground === 'path' || cellHash(x, y, rule.salt) >= rule.share) continue;
    if (rule.skip?.(x, y)) continue;
    const walls = CLOCK.filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
    if (walls.length !== 1) continue;
    if (rule.keep.some(([a, b]) => dist(a, b, x, y) <= rule.near)) continue;
    if (out.some((o) => dist(o.x, o.y, x, y) < rule.gap)) continue;
    out.push({ x, y, to: walls[0]! });
  }
  return out;
}

const GRIDS = new WeakMap<object, Map<string, LookGrid>>();

/**
 * Ein gebauter Innenraum als Gitter für Aussehen und Kamera: Boden ist jedes Feld seiner Gegend (`InsideWay.region`;
 * auch Bett und feste Dinge, über denen das Paket zeichnet), erreicht von der Ankunft hinter der Tür und den Absätzen der
 * Treppen aus (so jede Etage), in der Reihenfolge des Suchens; Wand ist alles andere mit seiner Oberkante (das Mauerwerk
 * der freien Stelle). Je Welt und Gegend einmal gebaut
 */
export function insideGrid(world: Pick<World, 'cell'>, way: InsideWay): LookGrid {
  let byRegion = GRIDS.get(world);
  if (!byRegion) GRIDS.set(world, (byRegion = new Map<string, LookGrid>()));
  const known = byRegion.get(way.region);
  if (known) return known;
  const own = (x: number, y: number) => world.cell(x, y).region === way.region;
  const seen = new Set<string>();
  const floors: [number, number][] = [];
  const queue = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)].filter(([x, y]) => own(x, y));
  for (const [x, y] of queue) seen.add(`${x},${y}`);
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    floors.push([x, y]);
    for (const d of CLOCK) {
      const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
      const k = `${nx},${ny}`;
      if (seen.has(k) || !own(nx, ny)) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  const cells = new Map<string, LookCell>();
  const grid: LookGrid = {
    floors,
    cell: (x, y) => {
      const k = `${x},${y}`;
      let c = cells.get(k);
      if (!c) {
        const w = world.cell(x, y);
        c = { wall: !seen.has(k), h: w.h };
        cells.set(k, c);
      }
      return c;
    },
  };
  byRegion.set(way.region, grid);
  return grid;
}

/** #255 X1e: Wie stark der Himmel mit der Helligkeit in Hintergrund und Nebel kommt (Hochzahl; in X1d 2) */
export const SKY_CURVE = 1.5;

/**
 * #255 X1d: Farbe von Hintergrund und Nebel bei der Helligkeit `lift` (0 … 1): vom Dunkel `dark` zum offenen Himmel
 * `open` mit der Helligkeit hoch `SKY_CURVE` (die Zonen unten bleiben dunkler, ganz hell ist es der Himmel; seit #255
 * X1e 1,5 statt 2: auf den Moosstufen lag sonst ein grauer Dunst über allem); ohne `open` das Dunkel. Als Zahl 0xRRGGBB
 */
export function liftedSky(dark: string, open: string | undefined, lift: number, curve: number = SKY_CURVE): number {
  const d = parseInt(dark.slice(1), 16);
  if (!open) return d;
  const o = parseInt(open.slice(1), 16);
  const k = Math.max(0, Math.min(1, lift)) ** curve;
  const ch = (v: number, s: number) => Math.round(((v >> s) & 255) + (((o >> s) & 255) - ((v >> s) & 255)) * k);
  return (ch(d, 16) << 16) | (ch(d, 8) << 8) | ch(d, 0);
}

/**
 * #255 X1c: So schnell gleitet das Grundlicht zur Helligkeit an der Figur (`InsideLook3D.lift`, Zeitkonstante in s):
 * nach gut 1,5 s fast ganz dort (Hub-Seite: „über 1 bis 2 Sekunden, damit nichts blendet“)
 */
export const LIFT_GLIDE = 0.5;

/**
 * #255 X1c: ein Schritt des gleitenden Grundlichts (rein, getestet): von `was` zum Ziel `target` in `dtSec` echten
 * Sekunden, Zeitkonstante `LIFT_GLIDE`. `jump` (erstes Bild drinnen, nach einer Lücke, reduzierte Bewegung) oder noch
 * kein Wert: gleich am Ziel. Nicht an `InsideEye.frame` und seinem `fresh` gekoppelt: Jede Wurzeltreppe trägt die Figur
 * weit in eine andere Zone, dort gilt sie als gesprungen, das Licht soll aber gleiten (Hub-Seite: „über 1 bis 2
 * Sekunden, damit nichts blendet“), wie in 2D
 */
export const glideLiftStep = (was: number | undefined, target: number, dtSec: number, jump: boolean): number => {
  if (jump || was === undefined) return target;
  return was + (target - was) * (1 - Math.exp(-Math.max(0, dtSec) / LIFT_GLIDE));
};

/**
 * #255 X1c: Grundlicht in 3D bei der Helligkeit `lift` (0 … 1) und dem Elternschalter (`bright`): vom Grundlicht des
 * Aussehens bis zu dem von „Dunkle Orte hell“, mit dem Schalter mindestens dieses
 */
export const liftedHemi = (l: Pick<InsideLook3D['light'], 'hemi' | 'bright'>, lift: number, bright: boolean): number =>
  Math.max(bright ? l.bright : l.hemi, l.hemi + (l.bright - l.hemi) * Math.max(0, Math.min(1, lift)));

/**
 * #255 X1e: Das warme Licht um die Figur wird in hellen Zonen schwächer: ab halber Helligkeit (`lift` 0,5) bis ganz hell
 * auf `NEAR_KEEP` seiner Stärke (Review X1e: unter dem Lichtschacht kamen Grundlicht und Licht um die Figur zusammen,
 * der Boden um sie wurde Weiß). Ohne `lift` (die Pyramide) bleibt es, wie es ist
 */
export const NEAR_KEEP = 0.4;

/** #255 X1e: untere Farbe des Grundlichts bei der Helligkeit `lift`: von `ground` gerade hin zu `bounce` (ohne: `ground`) */
export const liftedGround = (l: Pick<InsideLook3D['light'], 'ground' | 'bounce'>, lift: number): number =>
  liftedSky(l.ground, l.bounce, lift, 1);
export const liftedNear = (near: number, lift: number): number =>
  near * (1 - (1 - NEAR_KEEP) * Math.max(0, Math.min(1, (lift - 0.5) / 0.5)));
