// Leiste unten: die Tiere der Gegend, in der die Figur steht. Ist das Eistor offen (es gibt dann zwei Gegenden), steht
// links ihr Zeichen, und beim Wechsel an der Gangmitte klappt die Leiste um; beides kommt mit dem Bild der Weltgrenze
// (worlds/eis/mitwachsen-border-view.ts) aus dem Welt-Paket der Eis-Welt. Führt der verlaufene Pinguin die Figur zum Eistor,
// hat er auf der Lichtung einen Gast-Platz mit Schneeflocke; ebenso Tok, der Bote der Höhlenwelt, solange er auf der
// Lichtung wartet (mit Helm, mitwachsen-herald.ts). Gleich für 2D und die Ebene über 3D.
// Spezifikation: docs/specs/mitwachsen.md („Was angezeigt wird“, Leiste unten)

import { TILE_W, drawModel, projection, type Part } from '../../lib/games/front';
import {
  GAME_COLORS,
  GATES,
  REGIONS,
  SPECIES,
  realmOfAnimal,
  speciesOf,
  type RegionId,
  type SpeciesId,
} from '../../data/games/mitwachsen';
import { ICON_PAINTER, Sprites, modelExtent } from './mitwachsen-fine-2d';
import { ASK, HEART, sprite } from './mitwachsen-glyphs';
import { guideGate, leader } from './mitwachsen-guide';
import { heraldOf } from './mitwachsen-herald';
import type { State } from './mitwachsen-state';
import type { AlbumFind, Sky, Turn } from './mitwachsen-view';

/** Was die Leiste vom Bild wissen muss */
export type Bar = { width: number; height: number; zoom: number; now: number; reduced: boolean; bottomInset: number };
/** Bild der Weltgrenze (aus dem Welt-Paket nachgeladen): Zeichen der Gegend und Umklappen */
export type Signs = Pick<Sky, 'turnAlbum' | 'realmSign'>;
/** `guest`: Platz eines Gasts mit dem Zeichen der Gegend, in die er gehört */
type Slot = { species: SpeciesId; met: boolean; home: boolean; follows: boolean; guest?: RegionId };

/** So groß ist ein Platz für einen Fund (`View2D.finds`) gegenüber dem einer Art */
export const FIND_SIZE = 0.72;

const GAP = 6,
  GROUP_GAP = 18;

/**
 * Lage der Leiste: Größe der Plätze, Anfang links und oben der untersten Reihe (`x`, `y`), Breite der breitesten Reihe
 * (`total`), Lage jedes Platzes der Reihe nach (`at`, Zeichen der Gegend zuerst), oberste Reihe der Arten (`top`, ohne
 * Umbruch gleich `y`) und Zahl der Reihen (`rows`); `findsAt` steht, wenn die Funde eine eigene Reihe haben
 */
export type AlbumLayout = {
  size: number;
  small: number;
  x: number;
  y: number;
  total: number;
  at: readonly (readonly [number, number])[];
  top: number;
  rows: number;
  /** hier fangen die Funde an, wenn sie in der untersten Reihe stehen (ohne `findsAt`) */
  findsX: number;
  findsAt?: { x: number; y: number; total: number };
};

/** So klein wird ein Platz der Leiste höchstens (auch auf dem schmalen Handy, 320 px): darunter bricht sie um */
export const SLOT_MIN = 26;
/** In höchstens so viele Reihen bricht die Leiste um (die Lichtung mit Zeichen, Tieren der Landschaft und Gast) */
const ROWS_MAX = 4;

/**
 * Lage der Leiste für Gruppen von Plätzen (`groups`: je Gruppe die Zahl ihrer Plätze, das Zeichen der Gegend als eigene
 * Gruppe zuerst; zwischen Gruppen eine größere Lücke) und `finds` Funde. Ein Platz ist mindestens `SLOT_MIN` groß.
 * Passt alles in eine Reihe, steht die Leiste wie bisher. Passen die Funde nicht mehr in dieselbe Reihe (schmales Handy,
 * z. B. 320 px mit acht Arten, Zeichen und sechs Funden), stehen sie als eigene kleinere Reihe mittig darüber. Passen
 * schon die Arten nicht in eine Reihe (die zwölf Arten der Lichtung, mit Zeichen dreizehn, auf 360 oder 390 px; Review
 * der Wüste, #217), bricht die Leiste in zwei (oder mehr) Reihen gleicher Länge um, die unterste bleibt, wo die eine
 * Reihe stand, die anderen darüber; die Funde dann über der obersten
 */
export function albumLayout(sc: Bar, groups: readonly number[], finds: number): AlbumLayout {
  const room = sc.width - 24;
  const cap = Math.min(52, 44 * sc.zoom);
  // eine Reihe aus `count` Plätzen mit `b` Lücken zwischen Gruppen und `k` Funden: die Größe, die passt
  const fit = (count: number, b: number, k: number) =>
    (room - (count + k - 1) * GAP - b * (GROUP_GAP - GAP)) / (count + FIND_SIZE * k);
  const width = (count: number, b: number, k: number, size: number, small: number) =>
    count * size + k * small + (count + k - 1) * GAP + b * (GROUP_GAP - GAP);
  const baseline = (size: number) => Math.round(sc.height - size - 14 - sc.bottomInset);
  const count = groups.reduce((n, g) => n + g, 0);
  const breaks = groups.length - 1;
  // Grenzen zwischen Gruppen (vor welchem Platz sie liegen), jede für sich: Eine leere Gruppe (eine Gegend ohne eigene
  // Tiere, z. B. die Pyramide) bringt wie bisher ihre eigene Lücke mit, auch am Anfang oder Ende der Leiste
  const bounds = groups.slice(0, -1).map((_, i) => groups.slice(0, i + 1).reduce((n, g) => n + g, 0));
  // die Grenzen in einer Reihe von `from` bis `to`: die an einem Umbruch zwischen zwei Reihen zählen nicht
  const inRow = (s: number, from: number, to: number) =>
    (s > from && s < to) || (s === from && from === 0) || (s === to && to === count);
  const gapsAt = (i: number, from: number) => bounds.filter((s) => s === i && (i > from || from === 0)).length;
  const line = (from: number, to: number, size: number, y: number) => {
    const b = bounds.filter((s) => inRow(s, from, to)).length;
    const total = width(to - from, b, 0, size, 0);
    const left = Math.round((sc.width - total) / 2);
    let x = left;
    const at: [number, number][] = [];
    for (let i = from; i < to; i++) {
      x += gapsAt(i, from) * (GROUP_GAP - GAP);
      at.push([x, y]);
      x += size + GAP;
    }
    // hinter dem letzten Platz: Lücken leerer Gruppen am Ende, dann die zu den Funden
    const end = x - GAP + (to === count ? gapsAt(count, from) * (GROUP_GAP - GAP) : 0) + GROUP_GAP;
    return { at, total, left, end };
  };
  const findsAbove = (small: number, top: number) => {
    const total = finds * small + (finds - 1) * GAP;
    return { x: Math.round((sc.width - total) / 2), y: top - small - 3 - 2 * GAP, total };
  };
  const done = (size: number, small: number, cuts: readonly number[], withFinds: boolean): AlbumLayout => {
    const y = baseline(size);
    const rows = cuts.length - 1;
    const step = size + 2 * GAP; // von Reihe zu Reihe: Rahmen nie aneinander
    const lines = cuts.slice(0, -1).map((c, r) => line(c, cuts[r + 1]!, size, y - (rows - 1 - r) * step));
    const at = lines.flatMap((l) => l.at);
    const total = Math.max(...lines.map((l) => l.total));
    const top = y - (rows - 1) * step;
    const bottom = lines.at(-1)!;
    if (withFinds) {
      // in derselben Reihe: die Funde nach den Arten
      const all = width(count, breaks + 1, finds, size, small);
      const x = Math.round((sc.width - all) / 2);
      const shift = x - bottom.left;
      const moved = at.map(([ax, ay]) => [ax + shift, ay] as const);
      return { size, small, x, y, total: all, at: moved, top, rows, findsX: bottom.end + shift };
    }
    const x = Math.min(...lines.map((l) => l.left));
    const findsX = bottom.end;
    return { size, small, x, y, total, at, top, rows, findsX, ...(finds && { findsAt: findsAbove(small, top) }) };
  };
  const sized = (raw: number) => Math.floor(Math.max(SLOT_MIN, Math.min(cap, raw)));
  // alles in einer Reihe, die Funde dabei
  if (finds) {
    const size = sized(fit(count, breaks + 1, finds));
    const small = Math.round(size * FIND_SIZE);
    if (width(count, breaks + 1, finds, size, small) <= room) return done(size, small, [0, count], true);
  }
  // die Arten in einer Reihe (die Funde darüber); passt das nicht, in zwei und mehr Reihen gleicher Länge
  for (let rows = 1; ; rows++) {
    const cuts = Array.from({ length: rows + 1 }, (_, r) => Math.round((r * count) / rows));
    const parts = cuts.slice(0, -1).map((c, r) => {
      const to = cuts[r + 1]!;
      return { n: to - c, b: bounds.filter((s) => inRow(s, c, to)).length };
    });
    const size = sized(Math.min(...parts.map((p) => fit(p.n, p.b, 0))));
    const fits = parts.every((p) => width(p.n, p.b, 0, size, 0) <= room);
    if (fits || rows >= Math.min(ROWS_MAX, count)) return done(size, Math.round(size * FIND_SIZE), cuts, false);
  }
}

/** Laufende Nummer je Modell (ein Welt-Paket kann das Modell einer Art später bringen): Teil des Bild-Schlüssels */
const models = new WeakMap<readonly Part[], number>();
let modelCount = 0;
function modelId(parts: readonly Part[]) {
  const id = models.get(parts) ?? ++modelCount;
  models.set(parts, id);
  return id;
}

export class Album {
  private turn: Turn = {}; // Umklappen beim Wechsel der Gegend
  private icons = new Sprites(96); // die Tiere der Plätze als Bild je Art, Modell, gefunden/verloren und Größe
  /**
   * Wo die Leiste zuletzt stand (CSS-px im Bild, mit Rahmen, samt Funden): Der Browser-Test „im Bildausschnitt“
   * der Öffnung der Wüste misst daran, ob Mulde und Kamel darüber liegen (Review C, #217: auf dem Handy hoch zwei Reihen)
   */
  drawn?: { top: number; bottom: number; left: number; right: number };

  /**
   * Ein Platz je Art der Gegend `realm` (eine Art gilt als gefunden, sobald eines ihrer Tiere gefunden ist), auf der
   * Lichtung dahinter Tiere der Landschaft, die im Garten wohnen. Umriss mit Fragezeichen = noch verloren, in Farbe =
   * gefunden, grüner Grund = zu Hause im Garten, Herz = folgt gerade. Ist das Eistor offen (`signs` geladen), steht
   * links das Zeichen der Gegend, und wechselt sie, klappt die Leiste um. Ein Gast (der führende Pinguin) hat ganz
   * rechts einen eigenen Platz mit dem Zeichen der Gegend, in die er gehört (`realmOfAnimal`: beim Pinguin die Schneeflocke).
   * Hat die Welt Funde (`finds`, die Buddelstellen der Wüste), kommen sie danach als eigene Gruppe kleinerer Plätze
   * (`FIND_SIZE`), noch nicht gefunden als Umriss mit Fragezeichen wie die Tiere; ist die Reihe zu schmal, darüber
   * (`albumLayout`).
   */
  draw(
    ctx: CanvasRenderingContext2D,
    state: State,
    sc: Bar,
    realm: RegionId,
    signs: Signs | null,
    finds?: readonly AlbumFind[],
  ) {
    // Zwei Gegenden gibt es erst, wenn das Eistor offen ist: erst dann steht das Zeichen der Gegend davor
    const signed = !!signs && REGIONS.some((r) => r.behind && state.openGates.includes(r.behind));
    const [shown, fold] = signed ? signs.turnAlbum(this.turn, realm, sc.now, sc.reduced) : [realm, 1];
    this.drawn = undefined;
    if (fold <= 0) return;
    this.icons.begin(ctx, null);
    const groups = slots(state, shown);
    const found = shown === realm ? (finds ?? []) : []; // Funde nur zur Gegend, in der die Figur steht
    const sizes = [...(signed ? [1] : []), ...groups.map((g) => g.length)];
    const layout = albumLayout(sc, sizes, found.length);
    const { size, small, at, y, top, findsAt, findsX } = layout;
    this.drawn = boxOf(layout, found.length);
    const mid = (top + y + size) / 2; // beim Umklappen um die Mitte aller Reihen (eine Reihe: ihre Mitte)
    ctx.save();
    ctx.translate(0, mid);
    ctx.scale(1, fold); // beim Umklappen flach, sonst ganz offen
    ctx.translate(0, -mid);
    let i = 0;
    if (signed) {
      const [sx, sy] = at[i++]!;
      signs.realmSign(ctx, shown, sx + size / 2, sy + size * 0.82, size * 0.7);
    }
    for (const group of groups)
      for (const a of group) {
        const [x, ay] = at[i++]!;
        slot(ctx, a, x, ay, size, this.icons);
        if (a.guest) signs?.realmSign(ctx, a.guest, x + size * 0.2, ay + size * 0.36, size * 0.3);
      }
    let fx = findsAt?.x ?? findsX;
    const fy = findsAt?.y ?? y + size - small;
    for (const f of found) {
      findSlot(ctx, f, fx, fy, small, this.icons);
      fx += small + GAP;
    }
    ctx.restore();
  }
}

/** Wo eine Leiste mit `finds` Funden steht (CSS-px, mit Rahmen, samt Funden): für `Album.drawn` */
function boxOf(l: AlbumLayout, finds: number): NonNullable<Album['drawn']> {
  const xs = l.at.map(([ax]) => ax);
  const fx = l.findsAt?.x ?? l.findsX;
  const fw = finds ? finds * (l.small + GAP) - GAP : 0;
  return {
    top: Math.min(l.top, l.findsAt?.y ?? l.top) - 3,
    bottom: l.y + l.size + 3,
    left: Math.min(...xs, ...(fw ? [fx] : [])) - 3,
    right: Math.max(...xs.map((ax) => ax + l.size), ...(fw ? [fx + fw] : [])) + 3,
  };
}

/** Ein Platz für einen Fund: wie der einer Art, kleiner; gefunden in Farbe, sonst Umriss mit Fragezeichen */
function findSlot(ctx: CanvasRenderingContext2D, f: AlbumFind, x: number, y: number, size: number, icons: Sprites) {
  frame(ctx, f.found ? GAME_COLORS.slotMet : GAME_COLORS.slotEmpty, x, y, size);
  const s = (size * 1.15) / (0.9 * TILE_W * f.scale) / 0.5; // die Funde sind klein: ein Fund füllt den Platz wie ein Tier
  const P = projection(0.5, 0.5, x + size / 2, y + size * 0.74, s);
  const mono = f.found ? undefined : GAME_COLORS.silhouette;
  const at = [0.5, 0.5, 0] as const;
  icons.draw(
    ctx,
    P,
    `album-fund|${f.id}|${mono ?? 'met'}`,
    at,
    modelExtent(f.parts, f.scale),
    (c, Q) => drawModel(c, Q, f.parts, ...at, 'e', f.scale, mono, ICON_PAINTER),
    null,
  );
  if (!f.found) sprite(ctx, ASK, GAME_COLORS.lost, x + size - 6, y + 11, Math.max(1.2, size / 26));
}

/** Grund und Pixel-Rahmen ohne Eckpixel eines Platzes der Leiste */
function frame(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, size: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = GAME_COLORS.ink;
  ctx.fillRect(x, y - 3, size, 3);
  ctx.fillRect(x, y + size, size, 3);
  ctx.fillRect(x - 3, y, 3, size);
  ctx.fillRect(x + size, y, 3, size);
}

/** Je Gegend ein Platz pro Art (mehrere Tiere je Art: eines gefunden heißt die Art gefunden), dahinter die Landschaft */
export function slots(state: State, realm: RegionId): Slot[][] {
  const of = (ids: readonly string[], region: string, species: string) =>
    ids.some((id) => id.startsWith(`${region}:`) && speciesOf(id) === species);
  const garden = state.garden.map((p) => p.id);
  const groups: Slot[][] = REGIONS.filter((r) => r.id === realm).map((r) =>
    r.animals.map(({ species }) => ({
      species,
      met: of(state.met, r.id, species) || of(garden, r.id, species),
      home: of(garden, r.id, species),
      follows: of(state.followers, r.id, species),
    })),
  );
  // Tiere der Landschaft gehören zur Lichtung
  const wild = realm === 'lichtung' ? state.garden.filter((p) => p.id.startsWith('wild:')).slice(0, 10) : [];
  if (wild.length)
    groups.push(
      wild.map((p) => ({ species: p.species, met: true, home: true, follows: state.followers.includes(p.id) })),
    );
  // Gast: der verlaufene Pinguin, solange er die Figur zum Eistor führt (er gehört in die Eis-Welt; nach dem Öffnen nicht),
  // in der Leiste der Gegend, in der sein Tor steht
  // Ebenso Tok, der Bote der Höhlenwelt, solange er da ist (Gast mit Helm), in der Leiste der Lichtung
  const gate = guideGate(state);
  const herald = realm === 'lichtung' ? heraldOf(state) : undefined;
  const guest = gate && GATES.some((g) => g.id === gate && g.region === realm) ? leader(state) : herald;
  if (guest)
    groups.push([
      {
        species: guest.species,
        met: state.met.includes(guest.id),
        home: false,
        follows: false,
        guest: realmOfAnimal(guest.id),
      },
    ]);
  return groups;
}

/** Ein Platz der Leiste: Grund, Pixel-Rahmen ohne Eckpixel wie auf der Seite, das Tier, Fragezeichen bzw. Herz */
function slot(ctx: CanvasRenderingContext2D, a: Slot, x: number, y: number, size: number, icons: Sprites) {
  frame(ctx, a.home ? GAME_COLORS.slotHome : a.met ? GAME_COLORS.slotMet : GAME_COLORS.slotEmpty, x, y, size);
  const sp = SPECIES[a.species];
  const s = (size * 1.15) / (0.9 * TILE_W * sp.scale); // Tier füllt den Platz gut zu drei Vierteln
  const P = projection(0.5, 0.5, x + size / 2, y + size * 0.86, s);
  // gefunden: Verlauf und Oberkante ohne Muster (Symbolgröße); verloren: scharfer Umriss. Einmal gezeichnet, dann als
  // Bild gesetzt: Die Leiste steht in jedem Bild, fein wären das je Bild rund tausend Zeichenbefehle
  const mono = a.met ? undefined : GAME_COLORS.silhouette;
  const key = `album|${a.species}|${modelId(sp.parts)}|${mono ?? 'met'}`;
  const at = [0.5, 0.5, 0] as const;
  icons.draw(
    ctx,
    P,
    key,
    at,
    modelExtent(sp.parts, sp.scale),
    (c, Q) => {
      drawModel(c, Q, sp.parts, ...at, 'e', sp.scale, mono, ICON_PAINTER);
    },
    null,
  );
  if (!a.met) sprite(ctx, ASK, GAME_COLORS.lost, x + size - 7, y + 13, Math.max(1.5, size / 26));
  if (a.follows) sprite(ctx, HEART, GAME_COLORS.heart, x + size - 6, y + 12, Math.max(1.5, size / 22));
}
