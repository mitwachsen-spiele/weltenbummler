// Pilzwald hinter dem Pilztor (Gegend 'pilze') – rein und deterministisch: Derselbe Seed ergibt dieselbe Welt.
// Grundriss (PZ1 des Plans docs/games/pilzwelt.md, #298): Vom Ende des Gangs führt ein heller Erdpfad zwischen den
// Stielen des Pilzwalls auf den Vorplatz. Links des Hauptwegs das Pilzbett (seit PZ3 unter dem Schirmpilz, mit Trögen
// aus hohlen Pilzhüten), rechts
// Schnirkels Halt (PZ10). Der Hauptweg führt über den Vorplatz und den Ringweg bis an den Fuß des Weltenpilzes in der
// Mitte (seit PZ5 mit der Rampe aus Erdpfad außen um den Stiel und dem begehbaren Hut, `weltenpilzAt`); der Ringweg aus
// hellem Erdpfad führt rund um die Mitte. Rechts gleich
// außen am Ringweg der Tauteich, eine Stufe tiefer und nie begehbar. Alles andere ist lila Moos, mit den Plätzen der
// späteren Lieferungen (Zonen: Hüpfhutwiese, Pustepilzhain, Tanzkreis, Moospolster mit der Hutrutsche seit PZ8) und seit PZ3 die Erdbeerbüsche
// (zwei am Vorplatz, je drei in den Plätzen der Walderdbeeren), seit PZ4 Riesenpilze auf freiem Moos und kleine Pilze
// (mitwachsen-pilze-riesen.ts). Ringsum der Pilzwall
// (`pilzwall`, fest; seit PZ2 Riesenpilze mit Moosbank, Höhe und Hutfarbe im Bild aus mitwachsen-pilzwall.ts), auch in den hinteren Ecken, die abgeschnitten sind, damit kein Feld
// weiter als 80 Schritte vom Bett liegt. Lage wie Wüste und Wasserwelt: gerade hinter dem Gang oder daneben
// (`Gang.aside`). Der Grundriss hängt nicht vom Seed ab (`pilzPlan`). Alle Lagen [quer, nach Norden] relativ zur Mitte
// des Raums (`PILZE_ROOM`), wie in src/data/games/worlds/pilze/mitwachsen-pilze.ts.
// Muster: der Grundriss der Wasserwelt (worlds/wasser/mitwachsen-wasser.ts, #235 W1), mit den gemeinsamen Bausteinen
// für den Weg vom Gang (`arrivalOf`) und das Erreichbare (`reachOf`). Teil des Welt-Pakets (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import { REGIONS, roomOf, type Point } from '../../../../data/games/mitwachsen';
import {
  PILZE,
  PILZE_COLORS,
  PILZE_ROOM,
  inPilzwald,
  type HutFarbe,
  type PilzPlace,
  type Round,
  type Spot,
} from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell, Ground } from '../../mitwachsen-cell';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { straightCentre } from '../../mitwachsen-behind';
import { arrivalOf } from '../../mitwachsen-arrival';
import { hutAt, pilzwallHeights } from './mitwachsen-pilzwall';
import { kleinOf, riesenOf, type Klein } from './mitwachsen-pilze-riesen';
import { reachOf, standable } from '../../mitwachsen-reach';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';
import { spawnsOf } from './mitwachsen-pilze-tiere';
import { placeOrte } from './mitwachsen-pilze-orte-place';
import { placeHutrutsche, rutscheBand } from './mitwachsen-hutrutsche-place';
import { placeKarussell } from './mitwachsen-karussell-place';
import { placeSchirmchen } from './mitwachsen-schirmchen-place';
import { hutklappeDoors } from './mitwachsen-lichternetz-tuer';
import { SCHNECKENBAHN, bahnBand, bahnGap, placeSchneckenbahn } from './mitwachsen-schneckenbahn-place';

const [CX, CY] = PILZE.centre;
const { rx, ry } = PILZE.shape;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const key = (x: number, y: number) => `${x},${y}`;

/**
 * Art eines Felds im Grundriss: Moos (`floor`), Erdpfad (`path`: Hauptweg und Ringweg), Wasser (der Tauteich), der Hut
 * des Weltenpilzes (`hut`, seit PZ5: begehbar oben auf dem Hut, darunter der Stiel), seine Rampe (`rampe`, seit PZ5:
 * Erdpfad, eine Stufe je Stück), ein Erdbeerbusch (`beere`, fest, seit PZ3), der Stiel eines Riesenpilzes (`riese`,
 * fest, seit PZ4) oder Pilzwall am Rand (`rim`, fest)
 */
export type PlanKind = 'floor' | 'path' | 'water' | 'hut' | 'rampe' | 'beere' | 'riese' | 'rim';
/**
 * Zone eines Felds: der Vorplatz zwischen Mündung und Ringweg, der Ringweg, der Hauptweg, die Mitte um den Weltenpilz,
 * innen zwischen Mitte und Ringweg, außen zwischen Ringweg und Pilzwall
 */
export type Zone = 'vorplatz' | 'ring' | 'weg' | 'mitte' | 'innen' | 'aussen';
/**
 * Ein Feld des Grundrisses [quer, nach Norden]: Art, Höhe, Zone; `place` der Platz einer späteren Lieferung, in dem es
 * liegt; `keep`: bleibt frei (Zuhause, Klangstein); `riese`: Größe und Hutfarbe des Riesenpilzes auf dem Feld seines
 * Stiels; `klein`: kleine Pilze auf dem Moos (PZ4; gesetzt erst zuletzt beim Bau, `adornPilze`)
 */
export type PlanCell = {
  u: number;
  v: number;
  kind: PlanKind;
  h: number;
  zone?: Zone;
  place?: PilzPlace;
  keep?: true;
  /** auf der Runde der Schneckenbahn (#352 F5, `bahnBand`): kein kleiner Pilz, kein Stiel näher als `PILZE.riesen.bahn` an ihr */
  bahn?: true;
  riese?: { size: number; hut: HutFarbe };
  klein?: Pick<Klein, 'count' | 'hut'>;
  /** auf einem Feld des Huts des Weltenpilzes: der Fleck darauf (Stelle in `FLECKEN`, PZ5) */
  fleck?: number;
};

const inOval = (at: Spot, a: number, b: number, u: number, v: number) =>
  ((u - at[0]) / a) ** 2 + ((v - at[1]) / b) ** 2 < 1;
const inRound = ({ at, r }: Round, u: number, v: number) => Math.hypot(u - at[0], v - at[1]) < r;

/**
 * Liegt [quer, nach Norden] in der Fläche des Pilzwalds (ohne Pilzwall)? Ellipse, hinten die Ecken abgeschnitten
 * (`PILZE.corner`)
 */
export const inShape = (u: number, v: number) =>
  inOval([CX, CY], rx, ry, u, v) && Math.abs(u - PILZE.corner.at) + v - CY <= PILZE.corner.k;

/** Ist [quer, nach Norden] Wasser des Tauteichs? */
export const pondAt = (u: number, v: number) => inOval(PILZE.pond.at, PILZE.pond.rx, PILZE.pond.ry, u, v);

/** Liegt [quer, nach Norden] innerhalb des Ringwegs (Ellipse um seine Mitte, ohne den Weg selbst)? */
export const insideRing = (u: number, v: number) => inOval(PILZE.ring.at, PILZE.ring.rx - 1, PILZE.ring.ry - 1, u, v);

/** Liegt [quer, nach Norden] auf dem Ringweg (zwei Felder breit zwischen den Ellipsen `rx ± 1`, `ry ± 1`)? */
export const ringAt = (u: number, v: number) =>
  inOval(PILZE.ring.at, PILZE.ring.rx + 1, PILZE.ring.ry + 1, u, v) && !insideRing(u, v);

/** Liegt [quer, nach Norden] auf dem Hauptweg von der Mündung bis an den Fuß des Weltenpilzes? */
export const wayAt = (u: number, v: number) => u >= PILZE.way.x0 && u <= PILZE.way.x1 && v <= PILZE.way.y1;

/** Liegt [quer, nach Norden] auf dem Antritt, dem Erdpfad vom Hauptweg um die Hutklappe an die Rampe (#352 F3)? */
export const antrittAt = (u: number, v: number) => PILZE.weltenpilz.antritt.some(([au, av]) => au === u && av === v);

/** Winkel von [quer, nach Norden] um die Mitte des Weltenpilzes in Grad gegen den Uhrzeiger (Osten 0°, Norden 90°), ab `from` */
function angleAt(u: number, v: number, from: number): number {
  const [cu, cv] = PILZE.stem.at;
  const a = (Math.atan2(v - cv, u - cu) * 180) / Math.PI;
  return a < from ? a + 360 : a;
}

/**
 * Der Weltenpilz an [quer, nach Norden] (PZ5, `PILZE.weltenpilz`): ein Feld des Huts samt Höhe (oben, die Kuppe eine
 * Stufe höher) und Fleck, ein Feld der Rampe samt Höhe (das Stück nach dem Winkel um die Mitte), sonst undefined
 */
export function weltenpilzAt(u: number, v: number): { kind: 'hut' | 'rampe'; h: number; fleck?: number } | undefined {
  const { hut, rampe, flecken } = PILZE.weltenpilz;
  const d = Math.hypot(u - PILZE.stem.at[0], v - PILZE.stem.at[1]);
  if (d < hut.r) {
    const fleck = flecken.findIndex(([fu, fv]) => fu === u && fv === v);
    return { kind: 'hut', h: d < hut.kuppe ? hut.top + 1 : hut.top, ...(fleck >= 0 && { fleck }) };
  }
  const a = angleAt(u, v, rampe.from);
  if (d >= rampe.outer || a > rampe.to) return undefined;
  const piece = Math.floor(((a - rampe.from) / (rampe.to - rampe.from)) * rampe.levels.length);
  return { kind: 'rampe', h: rampe.levels[Math.min(piece, rampe.levels.length - 1)]! };
}

/** Punkte entlang eines Wegs aus Ecken (`weg`) alle `step` Felder, dazu die letzte Ecke, je aufs nächste Feld gerundet */
function along(weg: readonly Spot[], step: number): Spot[] {
  const out: Spot[] = [];
  const put = (u: number, v: number) => {
    const p: Spot = [Math.round(u), Math.round(v)];
    if (!out.some(([a, b]) => a === p[0] && b === p[1])) out.push(p);
  };
  let rest = 0; // so weit vor dem Anfang des Stücks liegt der nächste Punkt
  for (let i = 1; i < weg.length; i++) {
    const [a, b] = [weg[i - 1]!, weg[i]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = rest;
    for (; d < len; d += step) put(a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len);
    rest = d - len;
  }
  const last = weg.at(-1);
  if (last) put(...last);
  return out;
}

/**
 * Die Glitzerpilze auf dem Moos je Weg der Spur hinauf [quer, nach Norden] (#352 F3, `PILZE.weltenpilz.glitzer.wege`):
 * vom Ringweg alle `schritt` Felder bis an den Antritt oder das unterste Stück der Rampe
 */
export const glitzerWege = (): Spot[][] =>
  PILZE.weltenpilz.glitzer.wege.map((weg) => along(weg, PILZE.weltenpilz.glitzer.schritt));

/**
 * Alle Glitzerpilze der Spur hinauf [quer, nach Norden] (#352 F3): zuerst die beiden am Antritt (`glitzer.an`), dann die
 * der Wege (`glitzerWege`), jedes Feld einmal
 */
export function glitzerSpots(): Spot[] {
  const out: Spot[] = [...PILZE.weltenpilz.glitzer.an];
  for (const p of glitzerWege().flat()) if (!out.some(([u, v]) => u === p[0] && v === p[1])) out.push(p);
  return out;
}

/** Die Felder, über die die Wege der Spur hinauf laufen ("u,v"): Sie bleiben freies Moos (`keep` in `pilzPlan`) */
export const glitzerBahn = (): Set<string> =>
  new Set(PILZE.weltenpilz.glitzer.wege.flatMap((weg) => along(weg, 0.5)).map(([u, v]) => key(u, v)));

/**
 * Die Glanzpunkte am Aufstieg auf den Weltenpilz [quer, nach Norden] (#352 F3, `PILZE.weltenpilz.glitzer`): auf dem
 * äußeren Rand der Rampe alle `every` Grad von unten nach oben, je auf dem Feld der Rampe am nächsten am Halbmesser `r`,
 * nicht unter der Hutrutsche (ihre Brücke über der Rampe). Flach: Man geht über sie hinweg
 */
export function aufstiegSpots(): Spot[] {
  const { rampe, glitzer } = PILZE.weltenpilz;
  const [cu, cv] = PILZE.stem.at;
  const band = rutscheBand();
  const out: Spot[] = [];
  for (let a = glitzer.from; a < rampe.to; a += glitzer.every) {
    const t = (a * Math.PI) / 180;
    const want = [cu + Math.cos(t) * glitzer.r, cv + Math.sin(t) * glitzer.r] as const;
    const near: Spot[] = [];
    for (let v = Math.floor(want[1]) - 1; v <= Math.ceil(want[1]) + 1; v++)
      for (let u = Math.floor(want[0]) - 1; u <= Math.ceil(want[0]) + 1; u++)
        if (weltenpilzAt(u, v)?.kind === 'rampe' && !band.has(key(u, v))) near.push([u, v]);
    const best = near.sort(
      (p, q) => Math.hypot(p[0] - want[0], p[1] - want[1]) - Math.hypot(q[0] - want[0], q[1] - want[1]),
    )[0];
    if (best && !out.some(([u, v]) => u === best[0] && v === best[1])) out.push(best);
  }
  return out;
}

/** Platz an [quer, nach Norden] (der erste, in dessen Kreis es liegt) */
export function placeAt(u: number, v: number): PilzPlace | undefined {
  return (Object.entries(PILZE.places) as [PilzPlace, Round][]).find(([, p]) => inRound(p, u, v))?.[0];
}

/** Zone an [quer, nach Norden] (ohne Wege: die setzt `baseCell`) */
function zoneAt(u: number, v: number): Zone {
  if (inRound(PILZE.places.mitte, u, v)) return 'mitte';
  if (insideRing(u, v)) return 'innen';
  return v < PILZE.ring.at[1] - PILZE.ring.ry ? 'vorplatz' : 'aussen';
}

/** Feld des Grundrisses: Pilzwall, Wasser, Stiel, Weg oder Moos, mit Zone und Platz */
function baseCell(u: number, v: number): PlanCell {
  const { floor } = PILZE;
  if (!inShape(u, v)) return { u, v, kind: 'rim', h: floor };
  const place = placeAt(u, v);
  const at = { u, v, ...(place && { place }) };
  if (pondAt(u, v)) return { ...at, kind: 'water', h: 0, zone: 'aussen' };
  const pilz = weltenpilzAt(u, v);
  if (pilz) return { ...at, ...pilz, zone: 'mitte' };
  if (ringAt(u, v)) return { ...at, kind: 'path', h: floor, zone: 'ring' };
  if (wayAt(u, v) || antrittAt(u, v)) return { ...at, kind: 'path', h: floor, zone: 'weg' };
  return { ...at, kind: 'floor', h: floor, zone: zoneAt(u, v) };
}

const WALK = new Set<PlanKind>(['floor', 'path', 'hut', 'rampe']);
/** Ist ein Feld des Grundrisses begehbar (Moos, Erdpfad, Hut und Rampe des Weltenpilzes)? */
export const walkable = (c: PlanCell | undefined): c is PlanCell => !!c && WALK.has(c.kind);

let plan: Map<string, PlanCell> | undefined;
/**
 * Der Grundriss des Pilzwalds [quer, nach Norden] als "u,v" (einmal gerechnet, hängt nicht vom Seed ab): Moos mit
 * Vorplatz und Zonen, Hauptweg und Ringweg aus Erdpfad, der Tauteich, der Weltenpilz mit Rampe und Hut, Pilzwall ringsum. Das
 * Zuhause und der Weg vom Gang kommen erst beim Bau dazu (ihr Platz bleibt hier frei: `keep`)
 */
/**
 * Was im Grundriss `out` frei bleibt: Zuhause und Klangstein (`keep`); ein Band um die Hutrutsche (PZ8): kein
 * Riesenpilz, keine kleinen Pilze im Weg der Rinne; ebenso die Wege der Glitzerspur hinauf auf den Weltenpilz (#352
 * F3): kein Hut, kein kleiner Pilz darauf; die Runde der Schneckenbahn (#352 F5, `bahn`): kein kleiner Pilz darauf,
 * kein Stiel näher als `PILZE.riesen.bahn` an ihrer Mittellinie (`riesenOf` mit `bahnGap`)
 */
function keepFree(out: Map<string, PlanCell>) {
  const keep = (p: Spot) => {
    const c = out.get(key(...p));
    if (walkable(c)) c.keep = true;
  };
  for (const c of out.values()) if (Math.hypot(c.u - PILZE.bed[0], c.v - PILZE.bed[1]) <= PILZE.home) keep([c.u, c.v]);
  keep(PILZE.gateStone);
  for (const k of [...rutscheBand(), ...glitzerBahn()]) if (out.get(k)?.kind === 'floor') out.get(k)!.keep = true;
  for (const k of bahnBand()) if (walkable(out.get(k))) out.get(k)!.bahn = true;
}

export function pilzPlan(): ReadonlyMap<string, PlanCell> {
  if (plan) return plan;
  const out = new Map<string, PlanCell>();
  const { rim, centre, shape } = PILZE;
  const [u0, u1] = [centre[0] - shape.rx - rim.side, centre[0] + shape.rx + rim.side];
  const [v0, v1] = [centre[1] - shape.ry - rim.south, centre[1] + shape.ry + rim.north];
  for (let v = v0; v <= v1; v++)
    for (let u = u0; u <= u1; u++) if (inPilzwald(u, v)) out.set(key(u, v), baseCell(u, v));
  // Erdbeerbüsche (PZ3) nur auf dem Moos
  for (const p of PILZE.berries) {
    const c = out.get(key(...p));
    if (c?.kind === 'floor') c.kind = 'beere';
  }
  keepFree(out);
  // schmale Spitzen zwischen Teich und Pilzwall werden Pilzwall: keine Sackgasse, in der man umkehren muss
  for (let more = true; more;) {
    more = false;
    for (const c of out.values())
      if (
        walkable(c) &&
        !c.keep &&
        NEIGHBOURS.filter(([du, dv]) => walkable(out.get(key(c.u + du, c.v + dv)))).length < 2
      ) {
        Object.assign(c, { kind: 'rim' });
        delete c.zone;
        more = true;
      }
  }
  // Riesenpilze auf freiem Moos, dann kleine Pilze (PZ4): ringsum bleibt Moos, so entsteht keine Sackgasse
  const riesen = riesenOf(out, bahnGap());
  for (const r of riesen)
    Object.assign(out.get(key(r.u, r.v))!, { kind: 'riese', riese: { size: r.size, hut: r.hut } });
  for (const k of kleinOf(out, riesen)) out.get(key(k.u, k.v))!.klein = { count: k.count, hut: k.hut };
  plan = out;
  return out;
}

/**
 * Lage des Pilzwalds: Mitte des Raums (t im Raster des Gangs), quer versetzt um `side` (sonst 0), Reihe der Ecke seines
 * Wegs vom Gang (`turn`) und die Abbildung [quer, nach Norden] → Feld
 */
type Place = KesselPlace & {
  centre: number;
  side: number;
  turn: number;
  at: (across: number, out: number) => Point;
};

/**
 * Wo der Pilzwald liegt: Bett und alle Felder samt Pilzwall (ohne sie zu bauen); hängt nicht vom Seed ab. Gerade hinter
 * dem Gang oder, wenn der Kern ihn gerückt hat (`Gang.aside`, wie Wüste und Wasserwelt), neben ihm
 */
export function placePilze(_seed: number, gang: Gang, beyond: Beyond): Place {
  const room = roomOf(REGIONS.find((r) => r.id === 'pilze')) ?? PILZE_ROOM;
  const { centre, side, turn } = gang.aside ?? { centre: straightCentre(gang, beyond, room), side: 0, turn: 0 };
  const at = (u: number, v: number) => gang.at(side + u, centre + v);
  const cells = [...pilzPlan().values()].map((c) => at(c.u, c.v));
  return { bed: at(...PILZE.bed), cells, centre, side, turn, at };
}

const base = (h: number, ground: Ground = 'moss'): Cell => ({
  h,
  ground,
  deco: null,
  region: 'pilze',
  solid: false,
  biome: 'pilze',
});
/**
 * Ein Feld des Pilzwalls am Rand: fest, hier endet die Welt (Höhe und Hutfarbe im Bild setzt der Bau,
 * mitwachsen-pilzwall.ts; Bild in mitwachsen-pilzwall-look.ts)
 */
export const PILZWALL: Cell = { ...base(PILZE.floor), deco: 'pilzwall', solid: true, region: 'border' };

/** Ein Feld des Pilzwalds aus dem Grundriss */
export function cellOf(c: PlanCell): Cell {
  switch (c.kind) {
    case 'rim':
      return PILZWALL;
    case 'water':
      return { ...base(0), ground: 'water' };
    case 'hut': // Hut des Weltenpilzes (PZ5): begehbar auf seiner Höhe; die Säule nur bis zum Moos, Hut und Stiel zeichnet
      // das Paket (`swell`, wie die Dünen der Wüste: Die Welt kennt je Feld eine Höhe, unter dem Rand des Huts ist Luft)
      return {
        ...base(c.h),
        deco: 'weltenpilz',
        swell: PILZE.floor,
        ...(c.fleck !== undefined && { note: c.fleck }),
      };
    case 'rampe': // Rampe des Weltenpilzes (PZ5): Erdpfad, eine Stufe je Stück
      return base(c.h, 'path');
    case 'beere': // Erdbeerbusch (PZ3): Hineinlaufen pflückt Walderdbeeren (mitwachsen-chores.ts)
      return { ...base(c.h), deco: 'erdbeerbusch', solid: true };
    case 'riese': // Stiel eines Riesenpilzes (PZ4): fest; der Hut über den Feldern ringsum ist nur Bild
      return {
        ...base(c.h),
        deco: 'riesenpilz',
        solid: true,
        note: c.riese!.size, // jedes Feld der Art `riese` trägt seinen Riesenpilz (`pilzPlan`)
        color: PILZE_COLORS.hut[c.riese!.hut].cap[0],
      };
    case 'path':
      return base(c.h, 'path');
    default:
      return base(c.h);
  }
}

/**
 * Den Pilzwald in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Grundriss, Erdpfad vom Gang auf
 * den Vorplatz, Zuhause am Pilzbett (seit PZ3 unter dem Schirmpilz), seit PZ7 die Orte, die antworten, seit PZ8 die Hutrutsche, seit #352 F6 der große Pustepilz des Schirmchenflugs. Liefert Bett, Felder (`realm`), Wohnplätze,
 * Wohnorte der acht Arten (PZ6, `spawnsOf`) und den Platz des Klangsteins des Tors; noch ohne Portal. Seit #352 F5 die Moosbahn der Schneckenbahn
 */
export function buildPilze(
  seed: number,
  gang: Gang,
  beyond: Beyond,
  passage: (x: number, y: number) => Cell,
  map: Map<string, Cell>,
): Kessel {
  const place = placePilze(seed, gang, beyond);
  const { at, bed } = place;
  const realm = new Set<string>();
  const put = (p: Point, c: Cell) => {
    map.set(key(...p), c);
    realm.add(key(...p));
  };
  const plans = new Map<string, readonly [number, number]>(); // Lage im Grundriss je Feld der Karte (Pilzwall)
  for (const c of pilzPlan().values()) {
    put(at(c.u, c.v), cellOf(c));
    plans.set(key(...at(c.u, c.v)), [c.u, c.v]);
  }
  // Erdpfad vom Ende des Gangs auf den Vorplatz, daneben Pilzwall (`arrivalOf`, wie Wald, Wüste und Wasserwelt)
  const mouth = place.centre + CY - ry; // Reihe vor der ersten Reihe der Fläche: Bis hierher reicht der Weg
  const onWay = arrivalOf(gang, place, mouth, passage, map, put, {
    region: 'pilze',
    way: { ground: 'path' },
    wall: PILZWALL,
  });
  // Gang ab seiner Mitte gehört zum Pilzwald (dort wechselt die Tieranzeige), wie bei Wald, Wüste und Wasserwelt
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  const home = placeHome('pilze', bed);
  homeGround(home, map, onWay, put);
  // Orte, die antworten (PZ7): Hüpfhüte, Pustepilze, Tanzkreis, Krötenstein in den Plätzen des Grundrisses
  placeOrte(map, at, onWay, put);
  // die Hutrutsche vom Hut des Weltenpilzes ins Moospolster (PZ8)
  placeHutrutsche(at, map, put);
  // das Pilzkarussell mitten im Tanzkreis (PZ9)
  placeKarussell(map, at, put);
  // die Moosbahn der Schneckenbahn einmal rund durch den Pilzwald (#352 F5)
  placeSchneckenbahn(at, map, put);
  // der große Pustepilz, von dem der Schirmchenflug abhebt (#352 F6)
  placeSchirmchen(map, at, put);
  const reach = reachOf(home.wake, map);
  // was man nicht erreicht, wird Pilzwall: keine Ecke, die man sieht, aber nie betritt
  for (const k of realm) {
    const c = map.get(k)!;
    if (c.region === 'pilze' && standable(c) && !reach.has(k)) map.set(k, PILZWALL);
  }
  // der Pilzwall bekommt Höhe und Hutfarbe im Bild (PZ2): die innerste Reihe zwei über dem Boden davor
  pilzwallHeights(map, realm, (x, y) => plans.get(key(x, y)));
  const spots = [...reach].flatMap((k) => {
    const c = map.get(k)!; // nur Felder der Karte sind erreichbar
    const [x, y] = k.split(',').map(Number) as [number, number];
    // auf der Moosbahn der Schneckenbahn wohnt niemand (#352 F5)
    return c.region === 'pilze' && !c.garden && !c.deco && c.ride !== SCHNECKENBAHN && !onWay.has(k)
      ? [[x, y] as Point]
      : [];
  });
  const spawns = spawnsOf(seed, at, bed, spots); // die acht Arten (PZ6): Lieblingsorte, die anderen verteilt
  adornPilze(map, at, put);
  // die Hutklappe zum Lichternetz am Fuß des Weltenpilzes (#255 X7b), seit der Regel des Vaters (#327) immer,
  // verschlossen ohne `LICHTERNETZ_LIVE`; ganz zuletzt, so ändert sich sonst kein Feld und nichts, was gewürfelt ist; nur
  // Klappe und die Felder davor sind dann keine Wohnplätze
  const door = hutklappeDoors(at, map, spots);
  return { bed, realm, spawns, stone: at(...PILZE.gateStone), ...door };
}

/**
 * Kleine Pilze auf das Moos legen (PZ4; wie die flache Fülle der Lava-Welt ganz zuletzt, nach den Wohnplätzen: Sie sind
 * begehbar und nehmen keinem Tier den Platz): auf jedes Feld des Grundrisses mit `klein`, das in der gebauten Welt noch
 * freies Moos ist (nicht die Wiese am Bett, nicht der Weg vom Gang, nicht die Moosbahn der Schneckenbahn: Die Runde
 * liegt in einer gedrehten Lage an einer Ecke auch ein Feld neben der im Grundriss, #352 F5). Das übrige freie Moos, wo kleine Pilze stehen
 * dürften (`kleinOf`: kein Platz, nicht der Vorplatz), bekommt die Hutfarbe seiner Gegend (`color`): Dort sprießen mit
 * den Tagen weitere (`grown` in mitwachsen-growth.ts, PZ7)
 */
function adornPilze(map: ReadonlyMap<string, Cell>, at: Place['at'], put: (p: Point, c: Cell) => void) {
  for (const c of pilzPlan().values()) {
    const p = at(c.u, c.v);
    const cell = map.get(key(...p));
    if (
      !cell ||
      cell.region !== 'pilze' ||
      cell.deco ||
      cell.solid ||
      cell.garden ||
      cell.ride ||
      cell.ground !== 'moss'
    )
      continue;
    if (c.klein)
      put(p, { ...cell, deco: 'pilzchen', note: c.klein.count, color: PILZE_COLORS.hut[c.klein.hut].cap[0] });
    else if (c.kind === 'floor' && !c.place && !c.keep && !c.bahn && c.zone !== PILZE.klein.bare)
      put(p, { ...cell, color: PILZE_COLORS.hut[hutAt([c.u, c.v], c.u, c.v)].cap[0] });
  }
}

/**
 * Zuhause am Pilzbett (PZ3, Konzept „Zuhause: das Pilzbett“; wie das Pfahlhaus der Wasserwelt): eine Wiese aus Moos um
 * das Bett, links der Futtertrog aus einem hohlen Pilzhut (`huttrog`: Walderdbeeren), rechts die Wasserschale aus einem
 * hohlen Hut (`hutschale`), hinter dem Bett der Unterstand (`roof`, dort stehen die Tiere bei Regen) und in seiner Mitte
 * der Stiel des Schirmpilzes (`schirmpilz`, fest, `shelterStem`; er trägt im Bild den Hut über dem ganzen Unterstand und
 * dem Bett, mitwachsen-pilze-home-look.ts). Alles im Raster der Karte ans Bett gelegt
 * (`HOMES.pilze`); die Erdbeerbüsche liegen im Grundriss außerhalb dieses Kreises (`PILZE.berries`). Das Moos liegt nur
 * auf dem Moos des Grundrisses: Pilzwall, Erdpfad und der Weg vom Gang bleiben, wie sie sind
 */
function homeGround(
  h: Homestead,
  map: ReadonlyMap<string, Cell>,
  way: ReadonlySet<string>,
  put: (p: Point, c: Cell) => void,
) {
  const [bx, by] = h.bed;
  const meadow = (): Cell => ({ ...base(PILZE.floor), garden: true });
  for (let dy = -h.meadow; dy <= h.meadow; dy++)
    for (let dx = -h.meadow; dx <= h.meadow; dx++) {
      const k = key(bx + dx, by + dy);
      const c = map.get(k);
      if (
        Math.hypot(dx, dy) <= h.meadow + 0.5 &&
        c?.region === 'pilze' &&
        c.deco === null &&
        c.ground === 'moss' &&
        !way.has(k)
      )
        put([bx + dx, by + dy], meadow());
    }
  const fixed = (deco: Cell['deco']): Cell => ({ ...meadow(), deco, solid: true });
  for (let y = h.shelter.y0; y <= h.shelter.y1; y++)
    for (let x = h.shelter.x0; x <= h.shelter.x1; x++) put([x, y], { ...meadow(), roof: true });
  put(h.bed, { ...base(PILZE.floor), deco: 'bed', solid: true });
  put(h.food, fixed('huttrog'));
  put(h.water, fixed('hutschale'));
  put(h.shelterStem, fixed('schirmpilz'));
}
