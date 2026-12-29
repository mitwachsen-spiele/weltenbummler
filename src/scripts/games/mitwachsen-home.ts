// Zuhause je Gegend – rein und ohne DOM: Bett, Wiese, Tröge und Unterstand jeder Gegend, an ihr Bett gelegt.
// Die Lagen relativ zum Bett stehen in HOMES (src/data/games/mitwachsen-homes.ts); wo das Bett steht, weiß die Welt.
// Spezifikation: docs/specs/mitwachsen.md (Begriffe „Gegend“ und „Zuhause“)

import {
  REGIONS,
  REGION_IDS,
  gateOfRegion,
  type GateId,
  type Point,
  type Rect,
  type Region,
  type RegionId,
} from '../../data/games/mitwachsen';
import { HOMES, type HomePlan } from '../../data/games/mitwachsen-homes';
import { STAGE_PLACES, stageAllows, type Age } from '../../data/games/mitwachsen-stage';
import type { InsideBuilt, InsideDoor, InsideWay, Kessel } from './mitwachsen-pack-types';

/** Zuhause einer Gegend in Feldern: Bett, Plätze zum Aufwachen, Wiese, Tröge und Unterstand (`HOMES`, ans Bett gelegt) */
export type Homestead = Omit<HomePlan, 'wake' | 'food' | 'water' | 'shelter' | 'shelterStem' | 'lee'> & {
  realm: RegionId;
  bed: Point;
  wake: readonly Point[];
  food: Point;
  water: Point;
  shelter: Rect;
  shelterStem: Point;
  lee?: Point;
};

/** Was eine Welt über ihre Gegenden weiß (Teil von `World`) */
export type Realms = {
  /** Gegend, zu der ein Feld gehört (Lichtung oder eine Welt hinter einem Tor); die Landschaft draußen gehört zur Lichtung */
  realm(x: number, y: number): RegionId;
  /** Zuhause je Gegend: jede hat ihr eigenes Bett, ihre Wiese, Tröge und ihren Unterstand */
  readonly homes: Readonly<Record<RegionId, Homestead>>;
  /**
   * Gegenden hinter einem Tor, hinter deren Gang die Welt etwas gebaut hat (ihre Welt aus dem Paket oder eine Klippe):
   * Nur dort gibt es eine Weltgrenze (mitwachsen-border.ts)
   */
  readonly worlds: readonly RegionId[];
  /** Weg durch die Tür jeder gebauten Gegend in einer Gegend (#234 P5, `InsideWay`); ohne Schalter und Paket keiner */
  readonly insides?: ReadonlyMap<RegionId, InsideWay>;
  /**
   * Jede Tür zu einem Geheimort, die eine gebaute Welt draußen meldet (`Kessel.doors`, #255), je Gegend des Orts; auch
   * ohne seinen Schalter (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen,
   * #327). Gebaut ist der Ort dahinter nur mit Schalter und Paket (dann auch in `insides`)
   */
  readonly doors?: ReadonlyMap<RegionId, InsideDoor>;
};

/** Zuhause einer Gegend an ihr Bett legen: alle Lagen aus `HOMES` sind relativ zum Bett */
export function placeHome(realm: RegionId, bed: Point): Homestead {
  const plan = HOMES[realm];
  const at = ([x, y]: Point): Point => [bed[0] + x, bed[1] + y];
  const { x0, y0, x1, y1 } = plan.shelter;
  return {
    ...plan,
    realm,
    bed,
    wake: plan.wake.map(at),
    food: at(plan.food),
    water: at(plan.water),
    shelter: { x0: bed[0] + x0, y0: bed[1] + y0, x1: bed[0] + x1, y1: bed[1] + y1 },
    shelterStem: at(plan.shelterStem),
    ...(plan.lee && { lee: at(plan.lee) }),
  };
}

/** Zuhause der Lichtung: Ihr Bett steht in ihrer Mitte */
export const LICHTUNG_HOME = placeHome('lichtung', [0, 0]);

/**
 * Bett und Plätze zum Aufwachen je Gegend, die ein Zuhause hat: die Lichtung und jede Welt aus einem Paket (`inner`: je
 * Gegend hinter einem Tor ihr Bett und ihre Felder; ohne Felder keine Welt). Für Pakete, die in die Welten etwas legen
 * (`WorldPack.lay`)
 */
export const bedsOf = (inner: ReadonlyMap<RegionId, { bed: Point; realm: ReadonlySet<string>; homeIn?: RegionId }>) =>
  new Map<RegionId, { bed: Point; wake: readonly Point[] }>([
    ['lichtung', LICHTUNG_HOME],
    // eine Gegend ohne eigenes Bett (#255 K1, `homeIn`) hat keins: Ihr Bett ist das ihrer Welt, schon in der Liste
    ...[...inner].flatMap(([id, b]) => (b.realm.size && !b.homeIn ? [[id, placeHome(id, b.bed)] as const] : [])),
  ]);

/**
 * Gegenden einer Welt: die Lichtung (dazu die Landschaft draußen) und je Tor die Gegend dahinter (`inner`: Felder als
 * "x,y" und Bett, wie sie die Welt gebaut hat; bei der Eis-Welt Gletscherkessel und Gang ab seiner Mitte,
 * worlds/eis/mitwachsen-kessel.ts). Eine Gegend, die fehlt, hat ihr Bett vorerst am Bett der Lichtung. Eine Gegend in
 * einer Gegend ohne Bett drinnen (`homeIn`, #255 K1) hat das Zuhause ihrer Welt.
 */
export function realmsOf(
  inner: ReadonlyMap<
    RegionId,
    {
      bed: Point;
      realm: ReadonlySet<string>;
      built?: boolean;
      way?: InsideBuilt['way'];
      homeIn?: RegionId;
      doors?: Kessel['doors'];
    }
  >,
): Realms {
  const homes = { lichtung: LICHTUNG_HOME } as Record<RegionId, Homestead>;
  for (const id of REGION_IDS)
    if (id !== 'lichtung') homes[id] = placeHome(id, inner.get(id)?.bed ?? LICHTUNG_HOME.bed);
  // ohne Bett drinnen (#255 K1): dasselbe Zuhause wie die Welt mit der Tür, so führen Schlaf, Mond-Knopf, Aufwachen und
  // Neustart in ihr Bett draußen
  for (const [id, b] of inner) if (b.homeIn) homes[id] = homes[b.homeIn];
  const fields = [...inner].filter(([, r]) => r.realm.size); // nur Gegenden mit Feldern fragen
  return {
    realm: (x, y) => {
      const k = `${x},${y}`;
      for (const [id, r] of fields) if (r.realm.has(k)) return id;
      return 'lichtung';
    },
    homes,
    worlds: [...inner].filter(([, r]) => r.built ?? true).map(([id]) => id),
    insides: new Map([...inner].flatMap(([region, b]) => (b.way ? [[region, { ...b.way, region }] as const] : []))),
    doors: doorsOf(inner.values()),
  };
}

/**
 * Die Türen zu den Geheimorten, die die gebauten Welten melden (`Kessel.doors`), je Gegend des Orts (`Region.far`): mit
 * und ohne Schalter des Orts (#327). Eine Welt, die nicht gebaut ist, meldet keine
 */
function doorsOf(hosts: Iterable<{ built?: boolean; doors?: Kessel['doors'] }>): Map<RegionId, InsideDoor> {
  const out = new Map<RegionId, InsideDoor>();
  for (const h of hosts)
    for (const [far, door] of Object.entries(h.built === false ? {} : (h.doors ?? {}))) {
      const region = REGIONS.find((r) => r.far === far)?.id;
      if (region && door) out.set(region, door);
    }
  return out;
}

/** Zuhause der Gegend, in der ein Feld liegt (Bett, Wiese, Unterstand dort, wo die Figur gerade ist) */
export const homeAt = (world: Realms, x: number, y: number): Homestead => world.homes[world.realm(x, y)];

/** So weit ragt der Hut des Riesenpilzes über seinen Unterstand (Felder; bis Issue 38 waren es 0,6 und 0,8) */
export const PILZ_OVER = 0.2;
/** So weit über die Wiese hinaus wird das Dach des Unterstands wieder dicht (Felder) */
export const ROOF_FADE = 2;
/**
 * So viel vom Dach bleibt, wenn es offen ist: in 3D jeder zweite Bildpunkt im Schachbrett (beim Ein- und Ausblenden drei
 * von vier), in 2D diese Deckkraft
 */
export const ROOF_LEFT = 0.5;
/** Offenes Dach: Mitte des Unterstands (Felder, Mitte bei +0,5), Radius um ihn und wie weit es offen ist (0 dicht … 1) */
export type OpenRoof = { x: number; y: number; r: number; open: number };
/**
 * Das Dach des Unterstands wird durchscheinend, solange die Figur zu Hause ist (Issue 38, Review vom 25.11.2026,
 * Punkt 1: Unter dem Dach sah man die Tiere nicht): ganz offen bis zum Rand der Wiese ihrer Gegend (`meadow` Felder vom
 * Bett), darüber hinaus in `ROOF_FADE` Feldern wieder dicht. Gilt für Riesenpilz, Iglu und das Dach am Höhlenbett; nur
 * Bild, keine Regel ändert sich
 */
export function openRoof(world: Realms, px: number, py: number): OpenRoof {
  const home = homeAt(world, px, py);
  const far = Math.hypot(px - home.bed[0], py - home.bed[1]);
  const { x0, y0, x1, y1 } = home.shelter;
  return {
    x: (x0 + x1 + 1) / 2,
    y: (y0 + y1 + 1) / 2,
    r: Math.hypot(x1 - x0 + 1, y1 - y0 + 1) / 2 + 1.5,
    open: Math.min(1, Math.max(0, (home.meadow + ROOF_FADE - far) / ROOF_FADE)),
  };
}

/**
 * Gegend, in deren Bett die Figur aufwacht: die der gespeicherten Position. Fehlt sie, ist sie kaputt oder liegt sie
 * hinter einem Tor, das zu ist, ist es die Lichtung. Eine Gegend in einer Gegend (#234 P5, die Pyramide von innen) nur,
 * wenn die Spielstufe `age` ihren Ort erlaubt (`STAGE_PLACES`): Wer drinnen war, wacht bei Stufe 4 in ihrem Bett auf
 * (der Bettkammer), bei Stufe 3 im Bett der äußeren Gegend (dem Zeltbett der Wüste), wie hinter einem geschlossenen Tor
 */
export function startRealm(
  world: Realms,
  open: readonly GateId[],
  position?: readonly [number, number],
  regions: readonly [Region, ...Region[]] = REGIONS, // für Tests mit eigenen Gegenden
  age: Age = 3,
): RegionId {
  const lichtung = regions[0].id;
  if (!position || !position.every(Number.isInteger)) return lichtung;
  const realm = world.realm(position[0], position[1]);
  // eine Gegend in einer Gegend (#234 P3) liegt hinter dem Tor ihrer äußeren: Ist es zu, ist es die Lichtung
  const behind = gateOfRegion(realm, regions);
  if (behind && !open.includes(behind)) return lichtung;
  const r = regions.find((g) => g.id === realm);
  const place = r?.inside && STAGE_PLACES.find((p) => p.id === r.inside);
  return r?.within && place && !stageAllows(age, place.minAge) ? r.within : realm;
}

/** Ergebnis je Welt und Gegend nur einmal berechnen (Plätze auf der Wiese, unter dem Unterstand) */
export function perRealm<W extends object, T>(f: (world: W, realm: RegionId) => T): (world: W, realm: RegionId) => T {
  const cache = new WeakMap<W, Map<RegionId, T>>();
  return (world, realm) => {
    let byRealm = cache.get(world);
    if (!byRealm) cache.set(world, (byRealm = new Map<RegionId, T>()));
    let out = byRealm.get(realm);
    if (out === undefined) byRealm.set(realm, (out = f(world, realm)));
    return out;
  };
}
