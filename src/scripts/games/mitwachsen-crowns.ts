// Kronen über Figur, Tieren und Fahrzeugen durchsichtig (#147 Aufgabe 3, Wald-Welt „Der Baumwald“, Entwurf D: „Über
// Figur und Tieren wird jede Krone durchsichtig, in 2D und in 3D; das gilt für die Spechte im Riesenbaum genauso wie für
// die Gondel“). Rein, ohne DOM und Three.js: welche Körper eine Krone in 2D verdeckt (Rechtecke im Bild, Reihe der
// Zeichenfolge) und auf welche Körper die 3D-Ansicht außer der Figur durch das Laub blickt (Durchblick des Shaders in
// mitwachsen-fine-3d.ts; die Maße hier sind seine, `seeCut` rechnet ihn nach). Nur in Welten, deren Paket es will
// (`View2D.crowns`, `View3D.crowns`); sonst bleibt alles, wie es war: die Figur wie überall, Tiere ohne Durchblick.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import { LEVEL_H, TILE_D, TILE_W, type Projection } from '../../lib/games/front';
import { SPECIES, type SpeciesId } from '../../data/games/mitwachsen';
import { ROOF_LEFT, type OpenRoof } from './mitwachsen-home';
import { TREE_HULL } from './mitwachsen-tree-look';
import { before } from './mitwachsen-row';
import type { Box, Deck, View2D } from './mitwachsen-view';
import { surfaceOf, type World } from './mitwachsen-world';

/** So deckend zeichnet 2D Laub (`see`), das einen Körper verdeckt: Er scheint deutlich durch */
export const CROWN_SEE = 0.4;
/**
 * So deckend zeichnet 2D einen Körper unter Laub am Ende noch einmal obenauf (sonst die Figur mit 0,35): Mehrere Lagen
 * durchscheinendes Laub (Stamm, Krone) ließen sonst zu wenig von ihm übrig
 */
export const CROWN_GHOST = 0.6;

/** Rechteck im Bild bei Maßstab 1, ohne Kamera (links, oben, rechts, unten); die Kamera verschiebt nur, alle gleich */
export type Rect = readonly [number, number, number, number];
/** Ein Körper in 2D: Reihe, in der er gezeichnet wird, und sein Rechteck */
export type Seen = { readonly row: number; readonly rect: Rect };

/** Rechteck eines Quaders [x0, x1] × [y0, y1] × [z0, z1] im Bild (Projektion von src/lib/games/front.ts) */
export const rectOf = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Rect => [
  x0 * TILE_W,
  y0 * TILE_D - z1 * LEVEL_H,
  x1 * TILE_W,
  y1 * TILE_D - z0 * LEVEL_H,
];

/** Rechteck eines Quaders (`Box`) */
export const boxRect = ([x, y, z, w, d, h]: Box): Rect => rectOf(x, y, z, x + w, y + d, z + h);

/** Rechteck um alle Quader */
export function boxesRect(boxes: readonly Box[]): Rect {
  const r = boxes.map(boxRect);
  return [
    Math.min(...r.map((q) => q[0])),
    Math.min(...r.map((q) => q[1])),
    Math.max(...r.map((q) => q[2])),
    Math.max(...r.map((q) => q[3])),
  ];
}

/** Maße eines Körpers (Figur, Tier, Gondel) in Feldern und Blöcken, großzügig: Halbbreite um die Mitte, Höhe */
export const BODY = { r: 0.4, h: 1.5 } as const;

/**
 * Ein Körper in 2D: Lage wie in `Scene.bodies` (Ecke seines Felds, Höhe), Größe; gezeichnet in der Reihe
 * `ceil(y)` (wie mitwachsen-render.ts die Wesen und Fahrzeuge reiht)
 */
export function bodySeen(x: number, y: number, z: number, scale = 1): Seen {
  const r = BODY.r * Math.max(1, scale),
    h = BODY.h * Math.max(1, scale);
  return { row: Math.ceil(y - 1e-6), rect: rectOf(x + 0.5 - r, y + 0.5 - r, z, x + 0.5 + r, y + 0.5 + r, z + h) };
}

/**
 * Ein Körper in 2D mit seiner Kennung (Figur `player`, Tier, Körper eines Fahrzeugs) und seiner Lage (Ecke seines Felds,
 * Höhe des Fußes, wie in `Scene.bodies`) für den Höhencheck (`levelSeen`, #168 Aufgabe C1)
 */
/**
 * Ein Körper, unter dem Laub durchscheint; `roofed`: Er steht unter der Ebene, auf der die Figur oben ist (`ghostless`,
 * #168 Aufgabe C1), und kommt deshalb nicht als Geist obenauf
 */
export type SeenBody = Seen & {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly roofed?: true;
};

/** Was 2D von Figur, Tieren und Fahrzeugen eines Bilds braucht (Teil von `Scene` und `State`) */
type Bodies = {
  bodies: ReadonlyMap<string, { x: number; y: number; z: number; hop: number }>;
  rides: readonly {
    id: string;
    x: number;
    y: number;
    z: number;
    aloft?: true;
    sheer?: true;
    deck?: true;
    fixed?: true;
  }[];
  explored(x: number, y: number): boolean;
};

/**
 * Körper eines Bilds, unter denen Laub durchscheinen soll: die Figur (nicht im Bett, nicht im Fahrzeug, nicht oben auf
 * der Krone des Riesenbaums: `deck`, #161 Aufgabe B3), Tiere
 * außerhalb des Nebels (`animals`: Art je Kennung), Fahrzeuge am Boden (in der Luft kommen sie in 2D zuletzt); nicht,
 * was selbst durchscheint (`sheer`: Sonnenflecken am Boden der Wald-Welt, seit #161 Aufgabe B1: Unter dem breiten
 * Blätterdach des Riesenbaums machten sie sonst die ganze Krone durchscheinend), und nicht, was oben auf der Krone liegt
 * (`deck`: die Apfelnester, #161 Aufgabe B4). Mit der begehbaren Ebene der Welt (`deck`, `View2D.deck`) auch nicht, wer
 * oben auf ihr steht (`levelSeen`, #168 Aufgabe C1); steht die Figur oben, ist markiert (`roofed`), wer unter ihr steht
 */
export function seenOf(
  state: { sleeping?: boolean; ride?: unknown; deck?: unknown },
  sc: Bodies,
  animals: ReadonlyMap<string, { species: SpeciesId }>,
  deck: Deck | null = null,
): SeenBody[] {
  const out: SeenBody[] = [];
  for (const [id, b] of sc.bodies) {
    const a = animals.get(id);
    if (
      id === 'player'
        ? state.sleeping || !!state.ride || !!state.deck
        : !a || !sc.explored(Math.round(b.x), Math.round(b.y))
    )
      continue;
    const z = b.z + b.hop;
    out.push({ id, x: b.x, y: b.y, z, ...bodySeen(b.x, b.y, z, a ? SPECIES[a.species].scale : 1) });
  }
  for (const r of sc.rides)
    if (!r.aloft && !r.sheer && !r.deck && !r.fixed)
      out.push({ id: r.id, x: r.x, y: r.y, z: r.z, ...bodySeen(r.x, r.y, r.z) });
  const up = !!state.deck && !state.sleeping && !state.ride;
  return levelSeen(out, deck).map((s) => (ghostless(s, deck, up) ? { ...s, roofed: true as const } : s));
}

/** Ein großes Ding über mehrere Reihen in einem Bild (`View2D.wide`): Reihe, Quader, Schlüssel im Bild-Cache, Anker */
export type Wide = { row: number; boxes: readonly Box[]; key: string; at: readonly [number, number, number] };

/** Felder unter den Quadern (Grundriss, ganze Felder): links, hinten, rechts, vorn (je einschließlich) */
export function footprint(boxes: readonly Box[]): readonly [number, number, number, number] {
  return [
    Math.floor(Math.min(...boxes.map((b) => b[0])) + 1e-6),
    Math.floor(Math.min(...boxes.map((b) => b[1])) + 1e-6),
    Math.ceil(Math.max(...boxes.map((b) => b[0] + b[3])) - 1e-6) - 1,
    Math.ceil(Math.max(...boxes.map((b) => b[1] + b[4])) - 1e-6) - 1,
  ];
}

/**
 * Ist eines der Felder unter einem der Quader schon bekannt? Je Quader gefragt, nicht im Rechteck um alle (#161 Aufgabe
 * B1): Das runde Blätterdach des Riesenbaums füllt sein Rechteck nicht, und ein bekanntes Eckfeld daneben zeigte es in 2D,
 * während 3D (Nebel je Bildpunkt) dort noch nichts zeigt. Ganz aus dem Nebel kommt das Dach mit seinem ersten bekannten
 * Feld (`View2D.landmarks`, `revealWhole` in mitwachsen-fog.ts), in 2D und 3D zugleich
 */
export function known(boxes: readonly Box[], explored: (x: number, y: number) => boolean): boolean {
  return boxes.some((b) => {
    const [x0, y0, x1, y1] = footprint([b]);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (explored(x, y)) return true;
    return false;
  });
}

/**
 * Große Dinge der Welt-Pakete über mehrere Reihen (`View2D.wide`: Krone des Riesenbaums, Baumhaus), die in das Bild
 * (`width` × `height`, Projektion `P`) ragen und unter denen schon ein Feld bekannt ist (irgendeins, nicht nur ihr
 * Anker: Kommt das Kind von hinten, steht die Krone schon über ihm, wie in 3D): je Ding die Reihe seiner Vorderkante,
 * seine Quader (sortiert), ein Schlüssel für den Bild-Cache und sein Anker
 */
export function wideIn(
  views: Iterable<Pick<View2D, 'wide'>>,
  world: World,
  sc: { width: number; height: number; explored(x: number, y: number): boolean },
  P: Projection,
): Wide[] {
  const out: Wide[] = [];
  for (const v of views)
    for (const [x, y] of v.wide?.at(world) ?? []) {
      const boxes = v.wide!.draw(world, x, y);
      if (!boxes?.length || !known(boxes, (ex, ey) => sc.explored(ex, ey))) continue;
      const r = boxesRect(boxes);
      const [l, t] = P(r[0] / TILE_W, r[1] / TILE_D, 0); // Rechteck ohne Kamera ins Bild
      const [rr, bb] = P(r[2] / TILE_W, r[3] / TILE_D, 0);
      if (rr < 0 || l > sc.width || bb < 0 || t > sc.height) continue; // ganz außerhalb des Bilds
      out.push({ row: wideRow(y, boxes), boxes, key: `wide|${x},${y}`, at: [x + 0.5, y + 0.5, world.cell(x, y).h] });
    }
  return out;
}

/** Reihe, in der 2D ein großes Ding mit Anker in Reihe `y` zeichnet: die seiner Vorderkante */
export const wideRow = (y: number, boxes: readonly Box[]) =>
  Math.max(y, ...boxes.map((b) => Math.ceil(b[1] + b[4] - 1e-6) - 1));

const EPS = 1e-6;

/**
 * Die Figur oben auf einer begehbaren Ebene in 2D (`State.deck`, die Krone des Riesenbaums, #161 Aufgabe B3), so wie 3D
 * sie zeigt: gezeichnet nach dem großen Ding, dessen Oberseite die Ebene ist (auf Höhe `z`; in der Reihe seiner
 * Vorderkante, nach allem darunter, aber vor allem, was weiter vorn steht und höher ragt), und vor den Quadern, die oben
 * auf der Ebene vor ihr stehen (Galgen, Birnen am Rand: `after`, 2D malt sie danach noch einmal; nicht Laub, `see`: Das
 * wird in 3D vor der Figur durchsichtig). Ohne solches Ding in ihrer eigenen Reihe. `x`, `y`: Ecke ihres Felds wie in `Scene.bodies`
 */
export function deckOrder(
  wides: readonly Pick<Wide, 'row' | 'boxes'>[],
  b: { x: number; y: number; z: number },
): { row: number; after: Box[] } {
  const r = BODY.r / 2; // die Figur selbst, schmaler als der großzügige `BODY`
  const me: Box = [b.x + 0.5 - r, b.y + 0.5 - r, b.z, 2 * r, 2 * r, BODY.h, '', ''];
  const under = decksUnder(wides, b.z);
  return {
    row: Math.max(Math.ceil(b.y - EPS), ...under.map((w) => w.row)),
    after: under.flatMap((w) => w.boxes.filter((q) => q[8] !== 'see' && q[2] >= b.z - EPS && before(me, q))),
  };
}

/** Die großen Dinge, deren Oberseite auf Höhe `z` liegt (die Krone des Riesenbaums für die Ebene darauf) */
const decksUnder = <W extends Pick<Wide, 'boxes'>>(wides: readonly W[], z: number) =>
  wides.filter((w) => w.boxes.some((q) => Math.abs(q[2] + q[5] - z) < EPS));

/**
 * Reihe, in der 2D etwas zeichnet, das oben auf einer begehbaren Ebene liegt (`RideBody.deck`, die Apfelnester auf der
 * Krone, #161 Aufgabe B4): wie die Figur dort (`deckOrder`), nach dem großen Ding darunter
 */
export const deckRow = (wides: readonly Pick<Wide, 'row' | 'boxes'>[], b: { y: number; z: number }) =>
  Math.max(Math.ceil(b.y - EPS), ...decksUnder(wides, b.z).map((w) => w.row));

/**
 * Körper der Fahrzeuge je Reihe, in der 2D sie zeichnet: hoch in der Luft (`aloft`) nach allen Reihen (`last`), oben auf
 * der Krone (`deck`, die Apfelnester) in der Reihe wie die Figur dort (`deckRow`), mit eigener Reihe (`row`, oben auf
 * einem großen Ding wie den Hüten der Riesenpilze, #298 PZ14) in dieser, sonst in der ihres Felds. `late`: was
 * oben auf der Krone in derselben Reihe vor der Figur dort (`top`) liegt; 2D zeichnet es erst nach ihr
 */
export function ridesByRow<R extends { x: number; y: number; z: number; aloft?: true; deck?: true; row?: number }>(
  rides: readonly R[],
  last: number,
  wides: readonly Pick<Wide, 'row' | 'boxes'>[],
  top?: { y: number; z: number },
): { rows: Map<number, R[]>; late: Set<R> } {
  const rows = new Map<number, R[]>();
  const late = new Set<R>();
  const at = top && deckRow(wides, top);
  for (const r of rides) {
    const row = r.aloft ? last : r.deck ? deckRow(wides, r) : (r.row ?? Math.ceil(r.y - EPS));
    rows.set(row, [...(rows.get(row) ?? []), r]);
    if (r.deck && top && row === at && r.y > top.y) late.add(r);
  }
  return { rows, late };
}

/**
 * Höhencheck (#168 Aufgabe C1): Mit einer begehbaren Ebene (`Deck`, die Krone des Riesenbaums) gibt es zwei Ebenen.
 * `below`: so weit unter ihrer Höhe steht ein Körper noch auf ihr (Hüpfer, Korb des Seilzugs oben); `above`: so hoch
 * darüber gehört Laub noch zu ihr (Büschel und Lichtflecken obenauf); `beside`: so weit (Felder, Schachbrett) neben ihren
 * Feldern zählt ein Körper noch zu ihr (der Korb steht im Loch des Dachs); `reach`: so weit neben ihren Feldern kann der
 * Durchblick in 3D noch an ihren Rand reichen (Halbmesser `SEE.outer`)
 */
export const DECK_LEVEL = { below: 0.3, above: 0.3, beside: 1, reach: 2 } as const;

/**
 * Felder der Ebene als Raster (#168 Aufgabe C1): je Abstand `n` (Felder, Schachbrett) ein Byte je Feld des um `n`
 * erweiterten Rahmens, 1, wenn ein Feld der Ebene höchstens `n` daneben liegt. Je Ebene und Abstand einmal gebaut, dann
 * ohne Zeichenketten nachgeschlagen: `deckCovers` fragt je Bild für jeden Körper viele Punkte seiner Sichtlinie
 */
type Grid = { x0: number; y0: number; w: number; h: number; on: Uint8Array };
type DeckIndex = { box: readonly [number, number, number, number]; grids: Map<number, Grid> };
const deckIndex = new WeakMap<Deck, DeckIndex>();
function indexOf(deck: Deck): DeckIndex {
  let i = deckIndex.get(deck);
  if (!i) {
    const xs = deck.cells.map((c) => c[0]),
      ys = deck.cells.map((c) => c[1]);
    i = { box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], grids: new Map() };
    deckIndex.set(deck, i);
  }
  return i;
}
function gridOf(deck: Deck, n: number): Grid {
  const i = indexOf(deck);
  let g = i.grids.get(n);
  if (!g) {
    const [x0, y0] = [i.box[0] - n, i.box[1] - n];
    const [w, h] = [i.box[2] - i.box[0] + 1 + 2 * n, i.box[3] - i.box[1] + 1 + 2 * n];
    const on = new Uint8Array(w * h);
    for (const [cx, cy] of deck.cells)
      for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) on[(cy + dy - y0) * w + (cx + dx - x0)] = 1;
    i.grids.set(n, (g = { x0, y0, w, h, on }));
  }
  return g;
}

/** Liegt ein Feld der Ebene höchstens `n` Felder (Schachbrett) neben dem Feld (x, y; ganze Zahlen)? */
export function nearDeck(deck: Deck, x: number, y: number, n: number): boolean {
  const g = gridOf(deck, n);
  const [u, v] = [x - g.x0, y - g.y0];
  return u >= 0 && v >= 0 && u < g.w && v < g.h && g.on[v * g.w + u] === 1;
}

/** Liegt das Feld (x, y; ganze Zahlen) unter der Ebene? */
export const deckHas = (deck: Deck, x: number, y: number): boolean => nearDeck(deck, x, y, 0);

/**
 * Steht ein Körper (Ecke seines Felds x, y wie in `Scene.bodies`, Fuß auf Höhe z) oben auf der Ebene oder darüber
 * (Korb des Seilzugs oben, Glitzi über der Figur dort)? Auf ihrer Höhe (bis `DECK_LEVEL.below` darunter) über einem
 * ihrer Felder oder höchstens `DECK_LEVEL.beside` daneben
 */
export const onDeck = (deck: Deck, x: number, y: number, z: number): boolean =>
  z >= deck.z - DECK_LEVEL.below && nearDeck(deck, Math.round(x), Math.round(y), DECK_LEVEL.beside);

/**
 * Steht ein Körper wirklich auf der Ebene (`onDeck`, aber nicht höher als `standTop`)? Was höher fliegt (die Gondel auf
 * ihrer Runde neben der Krone, Glitzi in der Luft, wenn er vorausfliegt), erreicht mit dem Durchblick in 3D ihr Laub
 * nicht mehr: Der Shader lässt Laub erst ab `SEE.below` unter seinem Ziel (`SEE_LIFT` über dem Fuß) weg, und das Laub
 * der Ebene reicht nur `DECK_LEVEL.above` über sie
 */
export const standsOn = (deck: Deck, x: number, y: number, z: number): boolean =>
  z <= standTop(deck) && onDeck(deck, x, y, z);

/** Höhe, bis zu der ein Körper noch auf der Ebene steht (`standsOn`): darüber reicht sein Durchblick nicht an ihr Laub */
export const standTop = (deck: Deck): number => deck.z + DECK_LEVEL.above + SEE.below - SEE_LIFT;

/**
 * Höhencheck in 2D (#168 Aufgabe C1): Wer oben auf der Ebene steht (`onDeck`), macht kein Laub durchscheinend; nichts
 * darunter oder davor verdeckt ihn, und die Krone, auf der er steht, bleibt ganz (2D zeichnet ihn ohnehin nach ihr,
 * `deckOrder`). Wer unten steht, bleibt für kleine Bäume und alles andere wie bisher; steht die Figur oben, scheint nur
 * die Krone unter ihr nicht durch (`wideSeen`), und wer unter ihr steht, kommt nicht als Geist obenauf (`ghostless`).
 * Ohne Ebene alle
 */
export const levelSeen = <S extends Pick<SeenBody, 'x' | 'y' | 'z'>>(seen: readonly S[], deck: Deck | null): S[] =>
  deck ? seen.filter((s) => !onDeck(deck, s.x, s.y, s.z)) : [...seen];

/**
 * Darf 2D einen Körper unter Laub am Ende noch einmal obenauf zeichnen (`CROWN_GHOST`)? Nicht, wenn die Figur oben auf
 * der Ebene steht (`up`) und er darunter steht, unter ihren Feldern oder höchstens `DECK_LEVEL.reach` daneben: Er liegt
 * unter dem Dach, das ganz bleibt, und käme sonst über der Krone zum Vorschein (auch wenn ein kleiner Baum vor ihm
 * durchscheint)
 */
export const ghostless = (s: Pick<SeenBody, 'x' | 'y'>, deck: Deck | null, up: boolean): boolean =>
  !!deck && up && nearDeck(deck, Math.round(s.x), Math.round(s.y), DECK_LEVEL.reach);

/**
 * Körper, unter denen das große Ding `w` in 2D durchscheinen darf (#168 Aufgabe C1): Steht die Figur oben auf der Ebene,
 * deren Oberseite das Ding ist (`up`: ihre Höhe, `State.deck`), keine; die Krone unter ihren Füßen bleibt ganz, was
 * darunter auf der niedrigeren Ebene steht, liegt unter dem Dach. Sonst alle
 */
export const wideSeen = <S>(w: Pick<Wide, 'boxes'>, seen: readonly S[], up?: number): readonly S[] =>
  up !== undefined && decksUnder([w], up).length ? [] : seen;

/** Überdecken sich zwei Rechtecke? */
export const overlap = (a: Rect, b: Rect) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Verdeckt Laub, das in Reihe `row` gezeichnet wird, mit dem Rechteck `rect` einen Körper? Nur wer vorher gezeichnet ist
 * (eine Reihe weiter hinten), liegt darunter; dann zeichnet 2D dieses Laub durchscheinend (`CROWN_SEE`)
 */
export const covers = (rect: Rect, row: number, seen: readonly Seen[]) =>
  seen.some((s) => s.row < row && overlap(rect, s.rect));

/**
 * Deckkraft je Quader eines großen Dings (`View2D.wide`: Krone des Riesenbaums, Baumhaus) in Reihe `row`: Laub (`see`)
 * scheint nur dort durch, wo es selbst einen Körper verdeckt (je Büschel, wie 3D je Bildpunkt; seit #147 Aufgabe 5: Läuft
 * das Kind über den Hügel, bleibt der Rest der Krone ganz zu sehen), dazu höchstens `roof` (Kreis des offenen Dachs);
 * Festes ganz. null: Nichts verdeckt etwas, und das Ding ist ganz aus Laub: als Ganzes mit `roof` (ein Bild aus dem Cache).
 * `up`: Höhe der Ebene, auf der die Figur oben steht (`State.deck`); ist das Ding diese Ebene, scheint nichts durch
 * (`wideSeen`, #168 Aufgabe C1)
 */
export function wideAlphas(
  boxes: readonly Box[],
  row: number,
  all: readonly Seen[],
  roof: number,
  up?: number,
): number[] | null {
  const seen = wideSeen({ boxes }, all, up);
  const hides = boxes.map((b) => b[8] === 'see' && covers(boxRect(b), row, seen));
  if (!hides.some(Boolean) && (roof >= 1 || boxes.every((b) => b[8] === 'see'))) return null;
  return boxes.map((b, i) => (b[8] === 'see' ? Math.min(roof, hides[i] ? CROWN_SEE : 1) : 1));
}

/**
 * Durchblick des Shaders (mitwachsen-fine-3d.ts): Maße in Blöcken, Anteil der weggelassenen Bildpunkte. Erst `near`
 * vor dem Ziel (der Figur) fängt er an; bei Tieren und Fahrzeugen schon `nearMore` davor: Sie stehen auch dicht hinter
 * einem Baum, dessen untere Zweige über ihr Feld reichen (Tanne)
 */
export const SEE = { near: 0.8, nearMore: 0.35, below: 0.7, inner: 0.9, outer: 1.7, cut: 0.75 } as const;
/** So viele Körper außer der Figur bekommen in 3D einen Durchblick (Größe des Felds im Shader) */
export const SEE_MORE = 4;
/** … höchstens so weit (Felder) von der Figur: weiter weg liegt der Nebel */
export const SEE_REACH = 14;
/** Höhe über dem Fuß eines Körpers, auf die der Durchblick zielt (die Figur: 0,9) */
export const SEE_LIFT = 0.6;

type V3 = readonly [number, number, number];

/**
 * Ziele des Durchblicks in 3D (x, Höhe, z wie in der 3D-Ansicht) außer der Figur: Körper (Lage wie in `Scene.bodies`) im
 * Umkreis `SEE_REACH` um `at`, die zu sehen sind (`shown`), höchstens `SEE_MORE`. Zuerst die, vor denen Laub liegt
 * (`hides`: Sichtlinie der Kamera durch eine Krone, `crossesCrown`), je die nächsten; freie Plätze bekommen die nächsten
 * übrigen. So bleibt ein Tier unter einer Krone sichtbar, auch wenn näher mehr als `SEE_MORE` Körper frei stehen
 */
export function seeTargets(
  bodies: Iterable<{ x: number; y: number; z: number }>,
  at: readonly [number, number],
  shown: (x: number, y: number) => boolean = () => true,
  hides: (target: V3) => boolean = () => false,
): V3[] {
  const near: [number, V3][] = [];
  for (const b of bodies) {
    const d = Math.hypot(b.x - at[0], b.y - at[1]);
    if (d > SEE_REACH || !shown(Math.round(b.x), Math.round(b.y))) continue;
    near.push([d, [b.x + 0.5, b.z + SEE_LIFT, b.y + 0.5]]);
  }
  // Nur wenn es mehr Körper als Plätze gibt, zählt, ob Laub vor ihnen liegt: verdeckte vor allen freien
  if (near.length > SEE_MORE) for (const n of near) if (!hides(n[1])) n[0] += 2 * SEE_REACH;
  return near
    .sort((a, b) => a[0] - b[0])
    .slice(0, SEE_MORE)
    .map(([, t]) => t);
}

/** Schrittweite (Blöcke), mit der `crossesCrown` die Sichtlinie abtastet: schmaler als jedes Büschel */
export const SEE_STEP = 0.4;

/**
 * Liegt zwischen Kamera (`eye`) und Ziel (`target`, beide wie in der 3D-Ansicht: x, Höhe, z) Laub? `inCrown(x, y, h)`
 * sagt, ob der Punkt (Feld-Koordinaten x, y, Höhe h in Blöcken) in der Hülle einer Krone liegt. Abgetastet bis
 * `SEE.nearMore` vor dem Ziel (dort fängt auch der Durchblick an)
 */
export function crossesCrown(eye: V3, target: V3, inCrown: (x: number, y: number, h: number) => boolean): boolean {
  const len = Math.hypot(target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]);
  const n = Math.ceil((len - SEE.nearMore) / SEE_STEP);
  for (let i = 1; i <= n; i++) {
    const s = Math.min(len - SEE.nearMore, i * SEE_STEP) / len;
    const p = [0, 1, 2].map((k) => eye[k]! + (target[k]! - eye[k]!) * s);
    if (inCrown(p[0]!, p[2]!, p[1]!)) return true;
  }
  return false;
}

/**
 * Reicht der Durchblick in 3D von der Kamera (`eye`) auf ein Ziel (`target`, beide wie in der 3D-Ansicht: x, Höhe, z)
 * an die Ebene (#168 Aufgabe C1)? Abgetastet wie `crossesCrown` bis `SEE.nearMore` vor dem Ziel: ein Punkt der
 * Sichtlinie nicht höher als die Ebene (samt Büscheln obenauf, `DECK_LEVEL.above`), über einem ihrer Felder oder höchstens
 * `DECK_LEVEL.reach` daneben (so weit lässt der Shader um die Sichtlinie weg). Steht die Figur oben, läge dort sonst ein
 * Loch in der Krone unter ihr
 */
export function deckCovers(eye: V3, target: V3, deck: Deck): boolean {
  const top = deck.z + DECK_LEVEL.above;
  const { box } = indexOf(deck);
  const n = DECK_LEVEL.reach;
  const len = Math.hypot(target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]);
  const end = len - SEE.nearMore;
  const k = end / len; // Anteil der Sichtlinie bis zum letzten Punkt
  // Schneller Ausschluss: Die abgetastete Strecke liegt ganz über der Ebene oder neben ihrem Rahmen
  const [x1, h1, y1] = [0, 1, 2].map((i) => eye[i]! + (target[i]! - eye[i]!) * k) as [number, number, number];
  if (Math.min(eye[1], h1) > top) return false;
  if (Math.max(eye[0], x1) < box[0] - n || Math.min(eye[0], x1) >= box[2] + n + 1) return false;
  if (Math.max(eye[2], y1) < box[1] - n || Math.min(eye[2], y1) >= box[3] + n + 1) return false;
  // abgetastet wie `crossesCrown`, ohne Arrays je Punkt
  const steps = Math.ceil(end / SEE_STEP);
  for (let i = 1; i <= steps; i++) {
    const s = Math.min(end, i * SEE_STEP) / len;
    const h = eye[1] + (target[1] - eye[1]) * s;
    if (h > top) continue;
    const x = eye[0] + (target[0] - eye[0]) * s,
      y = eye[2] + (target[2] - eye[2]) * s;
    if (nearDeck(deck, Math.floor(x), Math.floor(y), n)) return true;
  }
  return false;
}

/**
 * Höhencheck in 3D (#168 Aufgabe C1): Körper (Lage wie in `Scene.bodies`), die der Durchblick außer der Figur sehen darf.
 * Wer auf der Ebene steht (`standsOn`: Korb des Seilzugs oben), nie: Er macht die Krone unter sich sonst durchsichtig;
 * was höher fliegt (die Gondel auf ihrer Runde, Glitzi in der Luft), behält den Durchblick, solange die Figur unten ist.
 * Steht die Figur oben (`up`), auch nicht, wer über der Ebene ist (`onDeck`: Glitzi über ihr), und nicht, wessen
 * Durchblick an die Ebene reichte (`deckCovers`): Tiere und Fahrzeuge unter dem Dach, dahinter oder gleich daneben.
 * Ohne Ebene alle
 */
export function levelTargets<B extends { x: number; y: number; z: number }>(
  bodies: Iterable<B>,
  eye: V3,
  deck: Deck | null,
  up: boolean,
): B[] {
  const out = [...bodies];
  if (!deck) return out;
  return out.filter(
    (b) =>
      !(up ? onDeck : standsOn)(deck, b.x, b.y, b.z) &&
      !(up && deckCovers(eye, [b.x + 0.5, b.z + SEE_LIFT, b.y + 0.5], deck)),
  );
}

/** Laub der feinen Bäume beginnt so hoch über ihrem Feld (darunter der Stamm) */
const LEAF_FROM = 1;

/**
 * Liegt der Punkt (Feld-Koordinaten x, y, Höhe h) in der Hülle der Krone eines Baums (`TREE_HULL`, Bäume des Kerns, in
 * jeder Welt gleich)? Die Hüllen reichen höchstens ein halbes Feld über ihr Feld hinaus: die Nachbarn genügen
 */
export function treeCrownAt(world: Pick<World, 'cell'>, x: number, y: number, h: number): boolean {
  const fx = Math.floor(x),
    fy = Math.floor(y);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = world.cell(fx + dx, fy + dy);
      if (c.deco !== 'tree' || !c.tree) continue;
      const hull = TREE_HULL[c.tree];
      const [u, v] = [x - fx - dx, y - fy - dy];
      if (
        u >= hull.x[0] &&
        u <= hull.x[1] &&
        v >= hull.y[0] &&
        v <= hull.y[1] &&
        h > c.h + LEAF_FROM &&
        h < c.h + hull.z
      )
        return true;
    }
  return false;
}

/**
 * Deckkraft von Laub (`see`) am Zuhause in 2D wie in 3D (`mwRoof` in mitwachsen-fine-3d.ts): durchscheinend
 * (`ROOF_LEFT`, je nachdem wie offen) nur, was im Kreis des offenen Dachs liegt (`openRoof`: Mitte, Halbmesser); was
 * weiter weg steht (die Krone des Riesenbaums), bleibt ganz. Gemessen an der Mitte des Grundrisses der Quader
 */
export function roofAlpha(boxes: readonly Box[], roof: OpenRoof): number {
  if (!roof.open || !boxes.length) return 1;
  const cx = (Math.min(...boxes.map((b) => b[0])) + Math.max(...boxes.map((b) => b[0] + b[3]))) / 2;
  const cy = (Math.min(...boxes.map((b) => b[1])) + Math.max(...boxes.map((b) => b[1] + b[4]))) / 2;
  return Math.hypot(cx - roof.x, cy - roof.y) < roof.r ? 1 - (1 - ROOF_LEFT) * roof.open : 1;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Wie viel Laub (`see`) am Punkt `p` der Shader weglässt, wenn die Kamera bei `eye` auf `target` blickt (0 … `SEE.cut`,
 * im 2 × 2-Muster): nachgerechnet wie in mitwachsen-fine-3d.ts (`SEE_FRAGMENT`), für die Tests; `near`: für die
 * Figur `SEE.near`, für Tiere und Fahrzeuge `SEE.nearMore`
 */
export function seeCut(eye: V3, target: V3, p: V3, near: number = SEE.near): number {
  const len = Math.hypot(target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]);
  const dir = [0, 1, 2].map((i) => (target[i]! - eye[i]!) / len);
  const t = [0, 1, 2].reduce((s, i) => s + (p[i]! - eye[i]!) * dir[i]!, 0);
  const d = Math.hypot(...[0, 1, 2].map((i) => p[i]! - (eye[i]! + dir[i]! * t)));
  if (!(t < len - near && p[1] > target[1] - SEE.below)) return 0;
  return SEE.cut * smooth(SEE.outer, SEE.inner, d);
}

/**
 * Boden für den Schatten eines Dings in der Luft (#210 J2), dessen Fuß auf Höhe `top` ist: an einer Stelle (Feld-
 * Koordinaten wie in der 3D-Ansicht) die Oberfläche (`surfaceOf`, null über dem Himmel), darauf die Oberseite dessen, was
 * dort steht (`things`: Block, Stein, Busch, Beet, Bett, Trog, Stamm, Torhaus; nicht höher als `top`), darüber die
 * begehbare Ebene einer Welt (`deck`, Krone des Riesenbaums), wenn sie nicht höher als das Ding liegt
 */
export function groundUnder(
  world: Pick<World, 'cell'>,
  top: number,
  deck: Deck | null,
  things?: (x: number, y: number, below: number) => number | null,
): (x: number, y: number) => number | null {
  return (x, y) => {
    const [fx, fy] = [Math.floor(x), Math.floor(y)];
    const surface = surfaceOf(world.cell(fx, fy));
    if (surface === null) return null;
    const g = Math.max(surface, things?.(x, y, top) ?? surface);
    return deck && deck.z <= top && deckHas(deck, fx, fy) ? Math.max(g, deck.z) : g;
  };
}

/**
 * Laub in der Luft, auf das ein Schatten fällt (#210 J2): Kronen der Bäume des Kerns (`treeCrownAt`) und große Kronen
 * eines Pakets (`canopy`, Riesenbaum und hohler Baum der Wald-Welt)
 */
export const leavesAt =
  (world: Pick<World, 'cell'>, canopy?: (x: number, y: number, h: number) => boolean) =>
  (x: number, y: number, h: number): boolean =>
    treeCrownAt(world, x, y, h) || !!canopy?.(x, y, h);
