// Haken der Ansicht für Fahrzeuge aus einem Welt-Paket (Eis-Welt: Schlitten mit Schlittenrentier und Laternenpfahl,
// worlds/eis/mitwachsen-sled-look.ts) – rein, ohne DOM und Three.js. Das Paket liefert Körper (Modelle mit Lage), flache
// Marken am Boden (Spur, Fleck am Halt) und zu jedem Ereignis Ton, Hüpfer, Herz und Funken; der Kern zeichnet sie in 2D
// und 3D gleich, lässt die Figur dem Sitz folgen und trifft sie beim Antippen. Die Figur sitzt im Modell des Fahrzeugs
// (der Körper mit `seat`); solange sie fährt, zeichnen beide Ansichten sie nicht selbst. Ein Mitfahrer (Glitzi im Zug,
// #74) kommt als Körper mit `pillion` aus seinem Paket und sitzt im Körper, der Platz für ihn hat (`spare`, `withPillion`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Schlitten“)

import { LEVEL_H, TILE_D, drawModel, type Dir, type Fine, type Part, type Projection } from '../../lib/games/front';
import type { Ribbon } from '../../lib/games/ribbon';
import type { RideId } from '../../data/games/mitwachsen-rides';
import { dirTo } from './mitwachsen-free';
import type { MoveCmd } from './mitwachsen-rider';
import type { Scored } from './sfx';

/**
 * Ein Körper eines Fahrzeugs: `id` fest je Teil (beginnt mit `ride:`, so trifft ihn das Antippen), `key` je Variante
 * seines Modells (wenige, feste: die 3D-Ansicht hält jede Form, einmal gebaut), Lage in Feldern (Mitte bei x + 0,5),
 * Blickrichtung, Teile wie bei den Tieren; `seat`: Hier sitzt die Figur (die Kamera folgt ihm)
 */
export type RideBody = {
  id: string;
  key: string;
  x: number;
  y: number;
  z: number;
  dir: Dir;
  parts: readonly Part[];
  seat?: true;
  glow?: true; // eine Lampe vorn leuchtet, ohne dass die Figur darin sitzt (die Dunkelmaske der Grotte öffnet dort ein kleines Loch)
  sheer?: true; // durchscheinend gezeichnet (Dachplatte eines Bahnhofs, solange die Figur darunter steht)
  veil?: true; // mit `sheer`: etwas deckender (`VEIL` statt `SHEER`), ein Schleier, den man auch vor hellem Grund sieht (Sandfahnen der Wüste, #217)
  shine?: true; // leuchtet selbst (#234 P11: helle Spiegel, Sonne, Lichtschacht): drinnen in 3D ohne Schatten gezeichnet
  shadowless?: true; // wirft draußen in 3D keinen Schatten, weder echt noch gemalt (#298 PZ12: Leuchtflecken, Tau, Dunst, Tropfen und Sporen des Pilzwalds; sonst lag neben jedem Leuchtfleck ein dunkles Quadrat)
  flat?: true; // liegt flach am Boden (#234 P11: Lichtband, Lichtschacht): drinnen von oben nicht noch einmal halb durchsichtig obenauf (`seeInside`), sonst läge es über der Figur
  beacon?: true; // der Körper selbst glimmt, wie weit die Figur auch weg ist (kleines Loch der Dunkelmaske mitten auf ihm: der Erdhügel)
  foot?: number; // Halbbreite des weichen Flecks am Boden (sonst `RIDE_FOOT`); 0: kein Fleck (schwebt, liegt flach, steht nicht in der Mitte)
  landmark?: true; // hohes Wegzeichen (Lava-Welt, #125): auch über dem Nebel gezeichnet, so sieht man es von weitem
  aloft?: true; // hoch in der Luft (Glitzi im Flug): 2D zeichnet ihn nach allen Reihen, sonst verdeckten ihn Bäume weiter vorn
  rise?: true; // mit `seat`: Die Kamera in 2D hebt sich mit dem Sitz über den Boden (der Seilzug auf die Krone, #161 Aufgabe B3)
  /**
   * #352 F6 Review: mit `rise` der Boden (Blöcke), von dem aus die Kamera in 2D den Hub misst (`riseCamera`), statt des
   * Felds darunter: Ein Flug über Stufen (Rampe, Moos, Hut) hebt die Kamera sonst in Sprüngen. Der Schirmchenflug gleitet
   * ihn stetig vom Boden am Start auf den am Ziel
   */
  base?: number;
  /**
   * #352 F6 Review: in der Luft die Höhe (Blöcke) des Bodens darunter: Dort liegt ein weicher Fleck, kleiner, je höher
   * der Körper schwebt (2D `contactShadow` so kräftig wie unter einem stehenden Körper, 3D gemalt senkrecht darunter,
   * groß und blass wie `airSpot`). So liest man auch von vorn in 2D, dass er fliegt
   */
  shade?: number;
  /**
   * #352 F6 Review: bei reduzierter Bewegung springt der Körper hier, statt zu fliegen (der Schirmchenflug kurz vor dem
   * Ziel, das Schirmchen am Ende des leeren Flugs): Kommt ein neuer `key`, blendet die Spielseite `ms` lang warm ab
   * (`fadeWarm`), genau in dem Bild, in dem er springt
   */
  fade?: { readonly key: string; readonly ms: number };
  deck?: true; // liegt oben auf einer begehbaren Ebene (die Apfelnester auf der Krone, #161 Aufgabe B4): 2D zeichnet es wie die Figur dort (`deckOrder`), kein Durchblick
  fixed?: true; // gehört zu einem festen Ding (Köpfe der Pharaonenkatzen, Sonne auf der Tür der Pyramide, #217 Aufgabe 11c): macht Laub (`see`) nicht durchsichtig, weder in 2D noch in 3D
  row?: number; // 2D zeichnet ihn in dieser Reihe statt in der seines Felds: oben auf einem großen Ding (`View2D.wide`), das erst in der Reihe seiner Vorderkante kommt (#298 PZ14: Leuchtflecken und Tau auf den Hüten der Riesenpilze, sonst malte der Hut darüber)
  yaw?: number; // stufenloser Kurs (`Math.atan2(dy, dx)` in Feldern, nur 3D; sonst `dir`), #65
  bank?: number; // Neigung in die Kurve (Bogenmaß, positiv nach rechts, nur 3D)
  /**
   * Platz für einen Mitfahrer in diesem Körper (#74: im Wagen der Figur hinter ihr), in seinen eigenen Maßen (vorn,
   * rechts, unten wie die Teile) und wie groß er darin ist (`scale`); `withPillion` setzt ihn hinein
   */
  spare?: Spare;
  /** Ein Mitfahrer (Glitzi im Zug, #74): nur sein Modell zählt, er sitzt im Körper mit `spare`, ohne ihn fällt er weg */
  pillion?: true;
  /**
   * Der Begleiter in der Luft und was zu ihm gehört (Glitzi voraus und seine Glitzerspur, #234 P10): Drinnen zeichnet
   * ihn die Szene in 3D selbst, in Größe und Höhe des Begleiters (mitwachsen-inside-begleiter-3d.ts);
   * sie lässt diesen Körper weg. 2D und draußen zeichnen ihn wie bisher
   */
  pal?: true;
  /**
   * #255 X5b: mit `seat` trägt dieser Körper die Figur ohne Fahrt (`State.ride` fehlt): der Sprung über eine Lücke und
   * das Pendel-Wölkchen im Wolkenschloss. Die Regeln halten die Figur so lange fest, das Bild führt sie auf dem Bogen;
   * so ein Sitz bleibt nur ohne Fahrt (`ownSeat`), nie neben einer
   */
  carry?: true;
  /**
   * #336 R3a: mit `carry` sitzt die Figur in diesem Körper, sein Modell zeigt sie schon (das Tretboot der Wasserwelt, das
   * Kind darin dreht sich stufenlos mit dem Bug): Kern zeichnet sie nicht noch einmal stehend, wie in einer Fahrt
   */
  sits?: true;
  /**
   * #336 R3a: nur 2D, Quader der Welt, die über diesem Körper liegen (der Bogen der Brücke über dem Tretboot): Der Kern
   * zeichnet sie gleich nach dem Körper noch einmal (in 2D zählt die Reihe, das Boot unter dem Bogen läge sonst obenauf;
   * 3D verdeckt von selbst)
   */
  cover?: readonly CoverBox[];
  /**
   * #255 X5b: mit `carry` ein Hinweis für die Kamera drinnen über der Schulter (`CamHint`, mitwachsen-inside-camera.ts):
   * von welchem Boden aus sie rechnet (nicht vom Bogen), wie weit sie sich hebt und zurückzieht. Danach gleitet sie zurück
   */
  cam?: { readonly floor: number; readonly lift: number; readonly back: number };
};

/**
 * Platz für einen Mitfahrer in einem Körper (`RideBody.spare`): Lage in dessen Maßen und Größe des Mitfahrers; `turn`:
 * so viele Vierteldrehungen nach rechts schaut er im Körper (Glitzi im Ausguck-Korb des Sandseglers zeigt bei der
 * Ankunft mit dem ganzen Körper zur Pyramide, #217 Aufgabe 9; ohne: nach vorn)
 */
export type Spare = { f: number; r: number; z: number; scale: number; turn?: number };

/** Halbbreite des weichen Flecks unter einem Körper, gleich in 2D und 3D */
export const RIDE_FOOT = 0.3;
export const footOf = (r: Pick<RideBody, 'foot'>) => r.foot ?? RIDE_FOOT;

/**
 * Was die Körper je Bild brauchen: Zeit, Bruchteil des laufenden Takts (0 … 1), reduzierte Bewegung, Abendlicht (`lit`:
 * Laterne und Lampen), warmes Licht (`warm`: ab 20 min Spielzeit und nachts, Fensterband des Zugs), welche Fahrzeuge
 * nach „Gute Nacht“ ihr Licht aus haben (`asleep`, nur im Schlaf), Elternschalter „Kamera bewegen: aus“ (`calm`: was nur
 * Bild ist, steht still wie bei reduzierter Bewegung, die treibenden Wölkchen der Wolkenwelt), Abend wie in der Szene
 * und Nacht ohne den Deckel der Gegend (`evening`, `night`, je 0 … 1; die Herdplatten-Nacht der Lava-Welt kühlt damit
 * auch Mulde und Lavafall, `coolOf` sättigt bei 0,75, dem Deckel der Lava-Welt, und gleicht so der Szene); `glide`: der
 * Bruchteil nach der glatten Uhr (−1 … 1, src/lib/games/glide-clock.ts, Aufgabe 17 „Kran ohne Ruckeln“), nach ihm
 * rollen die Fahrzeuge (`ridePos`, `shownPos`), ohne ihn nach `frac`
 */
export type RideAt = {
  now: number;
  frac: number;
  glide?: number;
  reduced: boolean;
  lit: boolean;
  warm?: boolean;
  asleep?: readonly RideId[];
  calm?: boolean;
  evening?: number;
  night?: number;
  /**
   * #255 X5c Review: gezeichnet wird von oben in 2D (keine 3D-Ansicht). Ein Paket darf ein Wesen dann so zeigen, dass
   * man es von oben liest (die Formen der Pusteln größer und zum Bild gedreht, das Sternbild auf dem Boden); ohne: 3D
   */
  plan?: boolean;
};

/**
 * Antwort der Ansicht auf ein Ereignis eines Fahrzeugs: Töne, wer hüpft (`who`: Tier, `player`, sonst niemand), ob er
 * ein Herz bekommt, Funken an der Stelle des Ereignisses (`burst`, nicht bei reduzierter Bewegung), ein Zzz steigt dort
 * auf (`zzz`: ein schlafendes Fahrzeug, nicht bei reduzierter Bewegung); `chorus`: Tiere, die kurz danach antworten und
 * hüpfen (`CHORUS_MS`; ihr Ton steht in `score`)
 */
export type RideFx = {
  score: readonly Scored[];
  who?: string;
  heart?: true;
  heartAt?: number; // ein Herz über dem Ort des Ereignisses, so hoch über seinem Boden (ein Wesen, das kein Tier ist)
  burst?: readonly string[];
  zzz?: true;
  chorus?: readonly string[];
  voice?: string; // eingesprochener Satz dazu (Adresse unter public/), nur wenn es die Aufnahme gibt
};

/**
 * Was von der Antwort auf ein Ereignis eines Fahrzeugs zu hören ist (die Spielseite spielt nur das): Hüpft ein Tier früh
 * beiseite, ohne dass das Fahrzeug davor hielt (`RideEvent.early`, #210 J1), zeigt es nur das Bild, bei jedem Fahrzeug
 * ohne Ton; so klingt nichts je Tier am Gleis, auch wo das Hüpfen sonst tönt (Gondel, Topfboot, Kran, Spielorte)
 */
export const heard = (e: { readonly early?: true }, fx: RideFx | undefined): readonly Scored[] =>
  e.early ? [] : (fx?.score ?? []);

/** Deckkraft eines durchscheinenden Körpers (`RideBody.sheer`), gleich in 2D und 3D */
export const SHEER = 0.35;
/** Deckkraft eines Schleiers (`RideBody.veil`): durchscheinend, aber vor hellem Sand noch zu sehen; gleich in 2D und 3D */
export const VEIL = 0.6;

/** Deckkraft eines Körpers in 2D und 3D: ganz, durchscheinend (`sheer`) oder als Schleier (`veil`) */
export const opacityOf = (r: Pick<RideBody, 'sheer' | 'veil'>) => (r.sheer ? (r.veil ? VEIL : SHEER) : 1);

/**
 * Einen Körper in 2D zeichnen, durchscheinend mit `sheer` (als Schleier mit `veil`); `alpha` dazu (ein fester Körper
 * unter durchscheinendem Laub, `RideBody.fixed`)
 */
export function drawRide(ctx: CanvasRenderingContext2D, P: Projection, r: RideBody, alpha = 1) {
  ctx.globalAlpha = opacityOf(r) * alpha;
  drawModel(ctx, P, r.parts, r.x + 0.5, r.y + 0.5, r.z, r.dir);
  ctx.globalAlpha = 1;
}

/** So viel später (ms) hüpfen die Tiere, die antworten (`RideFx.chorus`: Murmeltiere pfeifen zurück, wenn der Zug tutet) */
export const CHORUS_MS = 400;

/**
 * „Gute Nacht“ eines Fahrzeugs (`View2D.goodNight`): seine Töne ab 0 s; die Spielseite reiht die Fahrzeuge in Sichtweite
 * nacheinander (mitwachsen-bedtime.ts), danach ist sein Licht aus (`RideAt.asleep`). Ohne `id` macht niemand ein Licht
 * aus (#234 P10: die Spieluhr am Bett der Bettkammer). `first`: kommt vor allen anderen dran (#298 PZ13: Der
 * Gute-Nacht-Stein erzählt einmal die Reise, die Fahrzeuge danach in der übrigen Zeit)
 */
export type GoodNight = { id?: RideId; score: readonly Scored[]; first?: true };

/** Ein Quader der Welt, derselbe Typ wie `Box` in mitwachsen-view.ts (die Ansicht kennt diese Datei schon) */
export type CoverBox = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  ('see' | 'sway' | 'glow')?,
  Fine?,
  Ribbon?,
];

/** Der Körper, in dem die Figur sitzt (nur während der Fahrt) */
export const seatOf = (rides: readonly RideBody[]) => rides.find((r) => r.seat);

/**
 * Mitte der Kamera in 2D, wenn sie sich mit der Figur hebt (`RideBody.rise`, `State.deck`): die Figur `b`, um ihren Hub
 * über dem Boden nach oben verschoben (so bleibt sie in der Mitte des Bilds wie in 3D, ohne Zoom). Der Boden ist `base`
 * des Sitzes, sonst das Feld darunter (`cellH`)
 */
export function riseCamera(
  b: { readonly x: number; readonly y: number; readonly z: number },
  seat: Pick<RideBody, 'base'> | undefined,
  cellH: number,
): { x: number; y: number } {
  const lift = Math.max(0, b.z - (seat?.base ?? cellH));
  return { x: b.x, y: b.y - (lift * LEVEL_H) / TILE_D };
}
/** Sitzt die Figur ohne Fahrt in einem Körper, dessen Modell sie zeigt (`RideBody.sits`, #336 R3a: das Tretboot)? */
export const sitsIn = (rides: readonly RideBody[]) => !!seatOf(rides)?.sits;

/** Das Fahrzeug, dem ein Körper gehört, aus seiner Kennung `ride:<Fahrzeug>…`; undefined, wenn er keinem gehört */
export const rideOfBody = (id: string): RideId | undefined =>
  id.startsWith('ride:') ? (id.split(':')[1] as RideId | undefined) : undefined;

/**
 * Nur das Fahrzeug, in dem die Figur sitzt (`ride`, die Kennung von `State.ride`), trägt ihren Sitz: Meldet ein anderes
 * (ein Paket, das jede Fahrt für seine hielte) einen Sitz, fällt er weg; ohne Fahrt sitzt sie nirgends, außer auf einem
 * Körper, der sie ohne Fahrt trägt (`carry`, #255 X5b: der Sprung im Wolkenschloss). Ohne solchen Körper dieselbe Liste
 */
export function ownSeat(rides: readonly RideBody[], ride: RideId | undefined): readonly RideBody[] {
  const stray = (r: RideBody) => !!r.seat && (ride ? rideOfBody(r.id) !== ride : !r.carry);
  if (!rides.some(stray)) return rides;
  return rides.map((r) =>
    stray(r) ? { id: r.id, key: r.key, x: r.x, y: r.y, z: r.z, dir: r.dir, parts: r.parts } : r,
  );
}

/** Modelle mit Mitfahrer, je Körper und Mitfahrer einmal gebaut (wenige, feste: wie die Modelle der Pakete) */
const sat = new Map<string, readonly Part[]>();

/**
 * Ein Mitfahrer sitzt im Körper, der Platz für ihn hat (#74, Glitzi im Zug): Seine Teile kommen, verkleinert und an den
 * Platz (`spare`) gerückt, in dessen Modell (eigene Variante `<Körper>+<Mitfahrer>`); so dreht und neigt er sich mit
 * dem Wagen, und 2D reiht seine Teile mit denen des Wagens (er schaut oben heraus, die Wand vor ihm verdeckt ihn).
 * Ohne einen solchen Körper fällt er weg; ohne Mitfahrer dieselbe Liste
 */
export function withPillion(rides: readonly RideBody[]): readonly RideBody[] {
  const rider = rides.find((r) => r.pillion);
  if (!rider) return rides;
  const host = rides.find((r) => r.spare);
  const rest = rides.filter((r) => r !== rider);
  if (!host?.spare) return rest;
  const turn = quarter(host.spare.turn);
  const key = `${host.key}+${rider.key}${turn ? `@${turn}` : ''}`;
  let parts = sat.get(key);
  if (!parts) {
    parts = [...host.parts, ...seated(rider.parts, host.spare)];
    sat.set(key, parts);
  }
  return rest.map((r) => (r === host ? { ...r, key, parts } : r));
}

/** Vierteldrehungen in 0 … 3 (ganz) */
const quarter = (turn: number | undefined) => (((Math.round(turn ?? 0) % 4) + 4) % 4) as 0 | 1 | 2 | 3;

/** Welche Fläche nach einer Vierteldrehung nach rechts das Gesicht trägt (nach hinten gibt es keine: dann keine) */
const FACE_TURN: Readonly<Record<'f' | 'r' | 'l', 'f' | 'r' | 'l' | undefined>> = { f: 'r', l: 'f', r: undefined };

/** Ein Teil um eine Vierteldrehung nach rechts um die Mitte des Mitfahrers gedreht (vorn wird rechts) */
const turned = ([f, r, z, l, w, h, color, top, face, ...rest]: Part): Part => [
  -(r + w),
  f,
  z,
  w,
  l,
  h,
  color,
  top,
  face && FACE_TURN[face],
  ...rest,
];

/** Teile eines Mitfahrers an seinem Platz: `turn` Vierteldrehungen nach rechts, um `scale` verkleinert, an (f, r, z) gerückt */
const seated = (parts: readonly Part[], { f, r, z, scale: k, turn }: Spare): Part[] =>
  parts.map((p) => {
    let q = p;
    for (let n = 0; n < quarter(turn); n++) q = turned(q);
    const [pf, pr, pz, l, w, h, ...rest] = q;
    return [f + pf * k, r + pr * k, z + pz * k, l * k, w * k, h * k, ...rest] as Part;
  });

/** Die Figur hüpft im Sitz (winkt): Der Körper mit ihr hüpft um `hop` Felder mit */
export const withHop = (rides: readonly RideBody[], hop: number): readonly RideBody[] =>
  hop ? rides.map((r) => (r.seat ? { ...r, z: r.z + hop } : r)) : rides;

/** Quader nach der Reihe, in der die 2D-Ansicht sie zeichnet (ihre Vorderkante, wie die Eis-Dinge) */
export function byRow<B extends readonly [number, number, number, number, number, ...unknown[]]>(
  boxes: readonly B[],
): Map<number, B[]> {
  const out = new Map<number, B[]>();
  for (const b of boxes) {
    const row = Math.ceil(b[1] + b[4] - 1e-6) - 1;
    out.set(row, [...(out.get(row) ?? []), b]);
  }
  return out;
}

/** So weit um seine Mitte (in Feldbreiten auf dem Bildschirm) trifft ein Finger einen Körper */
export const TAP_RADIUS = 0.8;
/** Ein Zentimeter in CSS-Pixeln (96 px je Zoll) */
export const CM = 96 / 2.54;
/** So weit trifft ein Finger höchstens, wie groß die Ansicht auch ist (Konzept: Treffer ≤ max(38 px, 1 cm)) */
export const TAP_MAX = Math.max(38, CM);

/**
 * Was sich antippen lässt: ein Körper eines Fahrzeugs (Kennung `ride:<Fahrzeug>…`) oder ein Bote unter den Wesen
 * (`being`, Tok; Kennung wie in `State.animals`), Lage in Feldern wie bei `RideBody`
 */
export type Tap = Pick<RideBody, 'id' | 'x' | 'y' | 'z'> & { being?: true };

/**
 * Antippen: das Antippbare unter dem Bildschirmpunkt (px, py), das nächste zuerst; `project` ist die Projektion der
 * Ansicht (2D von vorn oder die 3D-Kamera), so trifft es in beiden gleich. Getroffen ist, was höchstens `TAP_RADIUS`
 * Feldbreiten um seine Mitte liegt, höchstens aber `TAP_MAX` Pixel (nah oder groß gezoomt); andere Körper (Laterne,
 * Bahnhof, Figur) trifft es nie
 */
export function tapRide<T extends Tap>(
  rides: readonly T[],
  project: Projection,
  px: number,
  py: number,
): T | undefined {
  let best: T | undefined;
  let near = Infinity;
  for (const r of rides) {
    if (!r.being && !r.id.startsWith('ride:')) continue;
    const [cx, cy] = project(r.x + 0.5, r.y + 0.5, r.z + 0.4);
    const [ex, ey] = project(r.x + 1.5, r.y + 0.5, r.z + 0.4);
    const d = Math.hypot(px - cx, py - cy);
    if (d <= Math.min(Math.hypot(ex - cx, ey - cy) * TAP_RADIUS, TAP_MAX) && d < near) [best, near] = [r, d];
  }
  return best;
}

/**
 * Befehl zum Angetippten: ein neuer Druck in seine Richtung (`tap`: wirkt wie Hineinlaufen, nie laufen); `ride` das
 * Fahrzeug, dem der Körper gehört (aus seiner Kennung `ride:<Fahrzeug>…`), `who` der angetippte Bote
 */
export const tapCmd = (r: Pick<Tap, 'id' | 'x' | 'y' | 'being'>, player: { x: number; y: number }): MoveCmd => {
  const ride = r.being ? undefined : rideOfBody(r.id);
  return {
    type: 'move',
    dir: dirTo(Math.round(r.x) - player.x, Math.round(r.y) - player.y),
    fresh: true,
    tap: true,
    ...(ride ? { ride } : {}),
    ...(r.being ? { who: r.id } : {}),
  };
};
