// Portal-Plattformen abbauen (#187 Aufgabe E2) – rein, ohne DOM: Ist eine Welt offen und mit ihrem Fahrzeug verbunden
// (es pendelt zwischen dem Halt an ihrem Bett und dem auf der Lichtung, `Vehicle.links`), braucht es ihre Portale nicht
// mehr: das Portal ihres Tors auf der Lichtung (Plattform neben dem Tor und Gegenstück im Kreis um das Bett) und ihr
// Gegenstück in der Welt selbst (`WAY_BACK`: Eis-Welt, Wolkenwelt). Jede dieser Plattformen bleibt stehen, bis die
// wache Figur zu Fuß in die Nähe kommt (`RAZE_NEAR`); dann wird sie vor ihren Augen abgebaut (Bild:
// mitwachsen-abbau-look.ts), immer nur eine zur Zeit. Gespeichert (`State.razed`): Abgebaut bleibt abgebaut. Ein Portal
// mit einer abgebauten Plattform reist nicht mehr und erwacht nicht mehr. Plattformen von Welten, die noch zu sind,
// bleiben als Vorfreude; Felsentore und Torplatten bleiben immer. Teil der Regeln (mitwachsen-state.ts).
// Spezifikation: docs/specs/mitwachsen.md (Regel 9a „Portal-Plattformen“, Abbau)

import { GATES, type GateId, type Point } from '../../data/games/mitwachsen';
import { WAY_BACK } from '../../data/games/mitwachsen-abbau';
import { PORTAL_IDS, type PortalId } from '../../data/games/mitwachsen-portals';
import type { Portal } from './mitwachsen-portal';
import type { World } from './mitwachsen-world';

/** Seite einer Plattform: neben dem Tor (`gate`) oder im Kreis um das Bett (`home`) */
export type PlatformSide = 'gate' | 'home';

/** So nah (in Feldern zur Mitte, auch schräg) muss die Figur einer Plattform kommen, damit sie abgebaut wird */
export const RAZE_NEAR = 6;
/** So viele Takte dauert ein Abbau (4 s, mitwachsen-abbau-look.ts): erst danach beginnt der nächste */
export const RAZE_TICKS = 40;

/** Kennung einer Plattform im Spielstand: Portal und Seite */
export const razeKey = (id: PortalId, side: PlatformSide): string => `${id}:${side}`;
/** Alle Kennungen, die es gibt (Spielstände behalten nur diese) */
export const RAZE_KEYS: readonly string[] = PORTAL_IDS.flatMap((id) => [razeKey(id, 'gate'), razeKey(id, 'home')]);

/** Ist diese Plattform abgebaut? */
export const isRazed = (razed: readonly string[], id: PortalId, side: PlatformSide): boolean =>
  razed.includes(razeKey(id, side));
/** Steht das Portal noch ganz (beide Plattformen)? Nur dann erwacht es und reist */
export const whole = (razed: readonly string[], id: PortalId): boolean =>
  !isRazed(razed, id, 'gate') && !isRazed(razed, id, 'home');
/**
 * Sieht das Portal wach aus (goldener Rahmen, leuchtendes Bild, Lauflicht, Funken, farbiger Punkt auf der Karte)? Nur,
 * wenn es wach ist und noch ganz steht: Ist eine Seite abgebaut, reist es nicht mehr, und die übrige Plattform schläft
 * (matt), denn Gold heißt „hier kannst du etwas tun“. `razing`: Plattformen, deren Abbau gerade läuft; sie behalten
 * ihr Aussehen, bis sie geschrumpft bzw. ausgeblendet sind
 */
export const awakeLook = (
  portals: readonly PortalId[],
  razed: readonly string[],
  id: PortalId,
  razing: { has(key: string): boolean } = new Set<string>(),
): boolean =>
  portals.includes(id) &&
  whole(
    razed.filter((k) => !razing.has(k)),
    id,
  );

/** Mittelfelder der Plattformen eines Portals, die noch stehen (die Karte zeigt nur sie) */
export const standing = (p: Pick<Portal, 'gate' | 'home'>, id: PortalId, razed: readonly string[]): Point[] =>
  (['gate', 'home'] as const).filter((side) => !isRazed(razed, id, side)).map((side) => p[side]);

/** Wo an der Stelle einer Plattform die Blumen stehen, kommt aus ihrer Lage (jede blüht anders, aber immer gleich) */
export const meadowSeed = ([x, y]: Point): number => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;

const GATE_IDS = new Set<string>(GATES.map((g) => g.id));
/**
 * Zu welcher Welt (ihrem Tor) gehört ein Portal? Die Portale der Tore auf der Lichtung heißen wie ihr Tor, die
 * Gegenstücke in den Welten stehen in `WAY_BACK`; das Portal am stillen See der Grotte gehört zu keiner (es bleibt)
 */
export function worldOfPortal(id: PortalId): GateId | undefined {
  if (GATE_IDS.has(id)) return id as GateId;
  return (Object.keys(WAY_BACK) as GateId[]).find((g) => WAY_BACK[g] === id);
}

const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

/**
 * Plattformen, die jetzt abgebaut werden dürften, die nächste zuerst: noch nicht abgebaut, ihre Welt offen (`open`) und
 * mit ihrem Fahrzeug verbunden (`linked`), die Figur bei (x, y) höchstens `RAZE_NEAR` Felder von der Mitte (auch
 * schräg) und die Mitte schon erkundet (vor den Augen des Kindes, nie im Nebel)
 */
export function platformsToRaze(
  portals: ReadonlyMap<PortalId, Portal>,
  razed: readonly string[],
  open: readonly GateId[],
  linked: (gate: GateId) => boolean,
  x: number,
  y: number,
  explored: (x: number, y: number) => boolean,
): { id: PortalId; side: PlatformSide; at: Point }[] {
  const out: { id: PortalId; side: PlatformSide; at: Point; d: number }[] = [];
  for (const [id, p] of portals) {
    const gate = worldOfPortal(id);
    if (!gate || !open.includes(gate) || !linked(gate)) continue;
    for (const side of ['gate', 'home'] as const) {
      const at = p[side];
      const d = cheb(x, y, at[0], at[1]);
      if (d <= RAZE_NEAR && !isRazed(razed, id, side) && explored(at[0], at[1])) out.push({ id, side, at, d });
    }
  }
  return out.sort((a, b) => a.d - b.d).map(({ id, side, at }) => ({ id, side, at }));
}

export type RazeEvent = { type: 'raze'; id: PortalId; side: PlatformSide }; // eine Plattform wird abgebaut

/** Was der Abbau vom Zustand braucht (Teil des Zustands der Regeln) */
export type Razer = {
  tick: number;
  sleeping: boolean;
  player: { x: number; y: number };
  openGates: readonly GateId[];
  razed: string[];
  razing?: { id: PortalId; side: PlatformSide; at: number };
  ride?: unknown;
  deck?: unknown;
};

/**
 * Nach jedem Befehl: Steht die wache Figur zu Fuß (nicht im Fahrzeug, nicht oben auf der Krone) nah an einer Plattform,
 * die abgebaut werden darf, beginnt ihr Abbau (die nächste zuerst), aber erst, wenn der vorige vorbei ist
 * (`RAZE_TICKS`): eine ruhige Szene nach der anderen. Sofort gespeichert; ab jetzt reist das Portal nicht mehr
 */
export function razePortals(
  s: Razer,
  world: Pick<World, 'portals'>,
  linked: (gate: GateId) => boolean,
  explored: (x: number, y: number) => boolean,
  events: { push(e: RazeEvent): unknown },
) {
  if (s.sleeping || s.ride || s.deck) return;
  if (s.razing && s.tick - s.razing.at < RAZE_TICKS) return;
  const [next] = platformsToRaze(world.portals, s.razed, s.openGates, linked, s.player.x, s.player.y, explored);
  if (!next) return;
  s.razed = [...s.razed, razeKey(next.id, next.side)].sort();
  s.razing = { id: next.id, side: next.side, at: s.tick };
  events.push({ type: 'raze', id: next.id, side: next.side });
}
