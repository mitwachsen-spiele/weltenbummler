// Das Muschelboot, das Pendel der Wasserwelt (#235 W10b, Konzept „Das Fahrzeug: das Muschelboot“) – rein, ohne DOM: seine
// Halte und seine Strecke. Eine rosa Muschelschale auf vier Schaufelrädern pendelt zwischen seinem Halt am Strand neben
// dem Pfahlhaus (`home`, `haltSpots`: im Kreis der Portale ums Bett, außerhalb der Wiese, auf Sand, nicht im Weg vom Gang
// zum Bett, nicht am Platz des Klangsteins, nicht neben Rutsche, Planschbecken, Stegen und Brücke) und dem Halt am
// Portalstein der Wasserwelt auf der Lichtung (`out`). Es fährt nur an Land (nie `air`; auf dem See fährt das
// Glasbodenboot): vom Strand durch den Gang und gerade durch das Muscheltor neben der Torplatte vorbei, den Weltpfad
// entlang; in weiten Bögen wie Traktor und Segler, sanft an- und abfahrend, gleichmäßig in den Halt bremsend, so schnell
// wie Schlitten und Zug (`pace` 0,8 in `RIDES`), in engen Kurven langsamer, hin wie zurück, ohne feste Dauer. Halt auf
// der Lichtung (meidet die Plätze von Traktor und Segler, `LICHTUNG_ORDER`), Spuren durchs Tor, Warteplätze und die Wahl
// der Strecke kommen aus dem gemeinsamen Pendel für Pakete mitwachsen-ride-pendel.ts (`pendelOf`, aus dem Segler
// gezogen); hier steht, was das Muschelboot unterscheidet. Vom ersten Besuch an steht es an beiden Halten
// (`RideSpec.always`), sobald das Muscheltor offen ist; Glitzi sitzt hinten oben auf der eingerollten Spitze
// (`RideSpec.perch`). Gelenkt wird es nie.
// Das Fahrzeug für die Fahr-Engine steht in mitwachsen-muschelboot-fahrt.ts, die Fahrt der Öffnung von jedem Bett in
// mitwachsen-muschelboot-tor.ts (eingebaut mit den Ottern in W11).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell } from '../../mitwachsen-cell';
import { padOf } from '../../mitwachsen-ride-ground';
import { pendelOf } from '../../mitwachsen-ride-pendel';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { GROUND } from './mitwachsen-muschelboot-weg';
import { wasserField } from './mitwachsen-wasser-schwimmer';

/** Seine Kennung */
export const MUSCHELBOOT: RideId = 'muschelboot';
/** Sein Eintrag in `RIDES` */
export const MUSCHELBOOT_SPEC = RIDES.find((r) => r.id === MUSCHELBOOT)!;
/** Über so viele Felder fährt es sanft an und hält sanft (`RideRoute.ease`; gleichmäßig gebremst, `RideRoute.even`) */
export const EASE = 8;
/** Über so viele Felder vor und nach einer engen Stelle wird es weich langsamer (wie der Segler, `SOFT_WIDTH`) */
export const SOFT_WIDTH = 8;
/** So weit (Halbmesser, Felder) sollen seine Kurven mindestens sein (wie der Segler, „in weiten Bögen“) */
export const WIDE_BEND = 3;
/**
 * Nachbesserung für enge Kurven (W10b, Messung über Seeds 1–100 in docs/games/wasserwelt.md): Ist seine Strecke zum
 * ersten Platz am Portalstein enger als so viele Felder, versucht es die weiteren Plätze und nimmt die weiteste
 */
export const WIDEN = 2;
/** Halt am Strand: so weit (Luftlinie) vom Bett im Pfahlhaus, im Kreis der Portale (`portalRing` 9) und außerhalb der Wiese */
export const HALT_RING = { from: 8.5, to: 11.5 } as const;
/**
 * Mündung des Sandwegs vom Gang in den Grundriss [quer, nach Norden] (die Reihe vor dem Riff im Süden, mitten im Gang):
 * Von dort läuft das Kind zum Bett. So weit (Schachbrett, Felder des Grundrisses) bleibt sein Halt von der Linie dorthin
 * (`WAY_GAP`), sonst stiege es beim Vorbeigehen ein; ebenso weit vom Platz des Klangsteins des Muscheltors
 * (`WASSER.gateStone`, W11)
 */
export const MOUTH: readonly [number, number] = [0, -70];
export const WAY_GAP = 3;
/**
 * Der Strand gleich hinter der Mündung, links vom Weg zum Bett (bis W11 der frei gehaltene Platz des Klangsteins des
 * Muscheltors): Auch von hier bleibt sein Halt `WAY_GAP` weg. Ein Halt dort führte die Strecke gleich am Strand in enge
 * Bögen, das Boot kroch dann gut die halbe Fahrt (Seed 1: Reisetempo 5,9 statt 6,7 Felder je s, W11); so hält es, wo es
 * seit W10b hielt
 */
export const LANDING: readonly [number, number] = [-5, -66];
/**
 * Neben dem Pfahlhaus (Konzept: „Sein Halt liegt am Strand neben dem Pfahlhaus“): Das Haus reicht vom Bett so viele
 * Reihen nach Norden (bis zur Rückwand, `shelterStem` in `HOMES.wasser`), der Halt liegt höchstens `HOUSE_GAP` Reihen
 * davor oder dahinter, also seitlich neben ihm (nicht vorn am Riff bei der Mündung)
 */
export const HOUSE_ROWS = 4;
export const HOUSE_GAP = 3;

const cheb = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Abstand (Schachbrett) des Punkts `p` von der Strecke `a`–`b` (in Schritten von einem Zehntel abgetastet) */
function nearLine(p: readonly [number, number], a: readonly [number, number], b: readonly [number, number]): number {
  let best = Infinity;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    best = Math.min(best, cheb(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
  }
  return best;
}

/**
 * Liegt auf dem Feld etwas eines anderen Fahrzeugs oder Spielgeräts der Wasserwelt (Rinne der Muschelrutsche,
 * Planschbecken, Stege, Brücke)? Daneben hält es nicht, dort warten keine Tiere
 */
const busy = (c: Cell) =>
  !!c.ride || !!c.bath || c.deco === 'steg' || c.deco === 'planke' || c.deco === 'rutschfels' || c.deco === 'felsstufe';

/**
 * Ist [u, v] (Grundriss) ein Platz für seinen Halt am Strand, ohne die Felder der Karte: im Kreis `HALT_RING` ums Bett,
 * seitlich neben dem Pfahlhaus (`HOUSE_ROWS`, `HOUSE_GAP`), fern vom Weg von der Mündung zum Bett, vom Platz des
 * Klangsteins und vom Strand gleich hinter der Mündung (`LANDING`)
 */
export const strandOk = (u: number, v: number): boolean => {
  const d = Math.hypot(u - WASSER.bed[0], v - WASSER.bed[1]);
  return (
    d >= HALT_RING.from &&
    d <= HALT_RING.to &&
    v >= WASSER.bed[1] - HOUSE_GAP &&
    v <= WASSER.bed[1] + HOUSE_ROWS + HOUSE_GAP &&
    nearLine([u, v], MOUTH, WASSER.bed) > WAY_GAP &&
    cheb([u, v], WASSER.gateStone) > WAY_GAP &&
    cheb([u, v], LANDING) > WAY_GAP
  );
};

const spots = new WeakMap<World, Point[]>();
/**
 * Plätze für den Halt am Strand (je Welt einmal), die nächsten am Bett zuerst: im Kreis der Portale ums Bett im
 * Pfahlhaus (`HALT_RING`, `strandOk`), ein Platz 3 × 3 in der Wasserwelt auf Sand, eben und befahrbar, kein Wasser
 * daneben (`padFree`: auch keine Wiese, kein Pfahlhaus, keine Palme), nicht neben Rutsche, Becken, Stegen und Brücke;
 * bei Gleichstand nach quer, dann nach Norden im Grundriss (so in jeder Lage des Tors gleich)
 */
export function haltSpots(world: World): Point[] {
  let out = spots.get(world);
  if (out) return out;
  const at = wasserField(world);
  const found: { p: Point; d: number; u: number; v: number }[] = [];
  const r = Math.ceil(HALT_RING.to);
  for (let dv = -r; dv <= r; dv++)
    for (let du = -r; du <= r; du++) {
      const [u, v] = [WASSER.bed[0] + du, WASSER.bed[1] + dv];
      if (!at || !strandOk(u, v)) continue;
      const p = at(u, v);
      const pad = padOf(p);
      if (!pad.every((q) => world.realm(...q) === 'wasser' && world.cell(...q).ground === 'sand')) continue;
      if (!PENDEL.padFree(world, p)) continue;
      if (pad.some(([x, y]) => padOf([x, y]).some((q) => busy(world.cell(...q))))) continue;
      found.push({ p, d: Math.hypot(du, dv), u, v });
    }
  found.sort((a, b) => a.d - b.d || a.u - b.u || a.v - b.v);
  spots.set(world, (out = found.map((f) => f.p)));
  return out;
}

/** Sein Pendel (`pendelOf`, je Welt gemerkt): Halte, Spuren durchs Tor, Warteplätze und Strecke */
const PENDEL = pendelOf({
  ground: GROUND,
  spec: MUSCHELBOOT_SPEC,
  ease: EASE,
  soft: SOFT_WIDTH,
  wide: WIDE_BEND,
  ring: HALT_RING.to,
  homes: haltSpots,
  busy,
  widen: WIDEN,
  open: true,
});

/**
 * Die Strecke des Muschelboots in dieser Welt (je Welt einmal): vom Halt am Strand (`home`) durch Gang und Muscheltor
 * neben der Torplatte vorbei und den Weltpfad entlang zum Halt am Portalstein auf der Lichtung (`out`). Undefined ohne
 * gebaute Wasserwelt, Tor, Halt oder Weg
 */
export const muschelbootRoute = (world: World): RideRoute | undefined => PENDEL.route(world);
/** Sein Halt auf der Lichtung (der seiner Strecke, sonst der erste Versuch); undefined ohne Tor, Portal oder Platz */
export const muschelbootStop = (world: World): Point | undefined => PENDEL.stop(world);
/**
 * Die Plätze, die das Fahrzeug des Tors `gate` vor ihm auf der Lichtung für seinen Halt versucht (`LICHTUNG_ORDER`: der
 * Traktor `wald`, der Segler `sand`; welcher es wird, weiß nur dessen Paket): Das Muschelboot meidet sie alle
 */
export const triesOf = PENDEL.triesOf;
/** Gehört p einem anderen Fahrzeug auf der Lichtung? Dort stehen Halt und Warteplätze des Muschelboots nicht */
export const otherStands = PENDEL.otherStands;
/** Seine Spuren durch das Muscheltor (`lanesOf` im Pendel) */
export const lanesOf = PENDEL.lanesOf;
