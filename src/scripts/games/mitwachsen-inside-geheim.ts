// Geheimwände drinnen – rein, nur für Welt-Pakete (#255 K1 „Baukasten für alle“; gebaut für die Pyramide in #234 P11,
// dort bis K1 als Käferwand im Paket, Architektur-Regel `inside-is-for-packs`). Jeder Geheimort hat genau einen
// Geheimweg vom Schlussraum zurück Richtung Eingang (Entscheidung vom 24.12.2026, Frage 18); die Pyramide hat die
// Käferwand im Irrgarten. Für alle gleich:
// - Ein Geheimweg hat zwei Seiten: die Wand auf der tiefen Seite (Felder im Mauerwerk neben dem Raum, aus dem er führt)
//   und ein Bild auf der anderen Seite, in einem Raum, den Jonas schon kennt. Keiner führt tiefer hinein, nötig ist keiner.
// - Läuft Jonas von der tiefen Seite in die Wand, gleitet sie zur Seite (einmal, sie bleibt offen; gespeichert in
//   `packs[pack].geheim`, Ereignis `innenwesen` mit dem Namen der Wand). Läuft er danach hinein, schlüpft er mit kurzem
//   Abblenden wie auf einer Treppe hindurch (`insideSlip`) und steht auf der anderen Seite. Das Mauerwerk dazwischen
//   bleibt Mauerwerk: Kein Feld der Welt ändert sich, keine Wegsuche (Glitzi, Wesen) läuft je hindurch.
// - Bis die Wand ganz offen ist (`SLIDE`), schlüpft niemand hindurch: Ein gehaltener Pfeil öffnet, und erst danach geht
//   es durch, so ist das Gleiten zu sehen.
// Was je Ort bleibt: wo die Wand steht (`GeheimPlan`), ihr Name (Käferwand, Milchglas-Wand …) und ihr Bild und Ton.
// Seit #255 K3 steht an jedem Geheimweg derselbe Wegweiser wie auf der Lichtung, mit dem Bild des Betts, als Zeichen für
// den Weg zurück (`wayBackSign`, Bild in mitwachsen-wegweiser-look.ts), hinter dem Schalter `WEGWEISER_LIVE`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Geheimgänge und die Geschichte des Pharaos (#234 P11)“ und
// „Baukasten für alle (#255 K1)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import { wegweiserOn } from '../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../lib/games/front';
import { insideSlip } from './mitwachsen-inside-rules';
import { CLOCK } from './mitwachsen-inside-turn';
import { dirOf } from './mitwachsen-inside-look';
import { placeMap, type InsidePlace } from './mitwachsen-inside-zonen';
import type { MoveCmd } from './mitwachsen-rider';
import type { GameEvent, State } from './mitwachsen-state';
import { dir8 } from './mitwachsen-wegweiser';
import type { World } from './mitwachsen-world';

/** Ein Feld im Plan: Spalte, Zeile wie im Text */
export type PlanCell = readonly [number, number];

/**
 * Ein Geheimweg im Plan: die Felder der Wand (`wall`, im Mauerwerk) und die Felder davor, von denen Jonas hineinläuft
 * (`from`, je eins zu einem Feld der Wand); auf der anderen Seite die Felder, auf denen er herauskommt (`to`, in
 * derselben Reihenfolge), die Wand mit dem Bild dort (`back`) und wohin er dann schaut (`look`, ein Schritt im Plan,
 * Zeile nach unten heißt nach Süden im Text). Die andere Seite liegt in derselben Zone (`floor`), seit #255 X3a
 * wahlweise in einer anderen (`toFloor`, die Schmelzwand der Eisgrotte: vom Flockensaal zurück in die Bettkammer)
 */
export type GeheimPlan = {
  readonly id: string;
  readonly floor: string;
  readonly wall: readonly PlanCell[];
  readonly from: readonly PlanCell[];
  /** Zone der anderen Seite (`to`, `back`, `look`); fehlt sie, dieselbe wie `floor` */
  readonly toFloor?: string;
  readonly to: readonly PlanCell[];
  readonly back: readonly PlanCell[];
  readonly look: PlanCell;
};

/**
 * So viele Takte (100 ms) gleitet eine Geheimwand zur Seite; vorher schlüpft niemand hindurch (so ist das Gleiten zu
 * sehen, auch mit gehaltenem Pfeil)
 */
export const SLIDE = 12;

/**
 * Der Takt, der im Spielstand „längst ganz offen“ heißt: Nach dem Gleiten (und für einen Takt aus einem früheren Laden)
 * steht er statt des Takts des Öffnens dort. Sonst holte der neue Takt (nach dem Laden wieder bei 0) den alten Wert
 * irgendwann ein, und die Wand ginge vor Jonas' Augen zu und glitte neu auf
 */
export const OPENED = -SLIDE;

/**
 * Ein gespeicherter Takt `at` (Beginn von etwas, das `span` Takte dauert) nach dem Aufräumen: Ist es fertig oder stammt
 * der Takt aus einem früheren Laden (später als `tick`; nach dem Laden beginnt der Takt bei 0), steht dafür `done`, sonst
 * bleibt er. Ohne das holte der neue Takt den alten Wert irgendwann ein, und es liefe vor Jonas' Augen noch einmal ab
 * (Geheimwände hier, die Geschichte des Gartens oben)
 */
export const settledTick = (at: number, tick: number, span: number, done: number): number =>
  at !== done && (at > tick || tick - at >= span) ? done : at;

/** Ein Geheimweg auf der Karte: Felder der Wand, davor, Ausgang, Bild drüben; Richtung in die Wand und hinaus */
export type Geheim = {
  readonly id: string;
  readonly wall: readonly Point[];
  readonly from: readonly Point[];
  readonly to: readonly Point[];
  readonly back: readonly Point[];
  /** von `from` in die Wand */
  readonly into: Dir;
  /** wohin Jonas nach dem Hindurchschlüpfen schaut */
  readonly out: Dir;
  /** von `to` in die Wand mit dem Bild */
  readonly backTo: Dir;
};

/**
 * Ein Ort mit Geheimwand: seine Gegend, sein Schlüssel im Spielstand der Pakete (`pack`), seine Zonen (`place`), wo die
 * Wände stehen (`plans`) und der Name, mit dem eine Wand beim Aufgleiten antwortet (`who`, für Bild und Ton im Paket)
 */
export type GeheimOrt = {
  readonly region: RegionId;
  readonly pack: string;
  readonly place: InsidePlace;
  readonly plans: readonly GeheimPlan[];
  readonly who: string;
};

/** Packs-Eintrag eines Pakets als Objekt (fehlt oder kaputt: leer) */
const ownOf = (packs: Readonly<Record<string, unknown>>, pack: string): Record<string, unknown> => {
  const own = packs[pack];
  return own && typeof own === 'object' ? (own as Record<string, unknown>) : {};
};

const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];

/** Die Geheimwände eines Orts: auf der Karte, offen, ganz offen, aufräumen, und vor dem Schritt der Figur */
export type GeheimWalls = {
  /** Die Geheimwege der gebauten Gegend auf der Karte (ohne Innenraum keine; je Welt einmal gerechnet) */
  of: (world: World) => readonly Geheim[];
  /** Offene Geheimwände aus dem Spielstand: Kennung und Takt des Öffnens (fehlt oder kaputt: keine) */
  open: (packs: Readonly<Record<string, unknown>>) => Readonly<Record<string, number>>;
  /**
   * Ist die Wand `id` ganz offen (zum Takt `tick`)? Ein Takt aus einem früheren Laden (später als jetzt) gilt als lange
   * her: Nach dem Laden beginnt der Takt bei 0
   */
  slid: (packs: Readonly<Record<string, unknown>>, id: string, tick: number) => boolean;
  /**
   * Je Takt: Was ganz offen ist oder aus einem früheren Laden stammt (später als jetzt), auf `OPENED` setzen. Ändert
   * nichts, wenn alles schon so steht
   */
  settle: (s: State) => void;
  /**
   * Vor dem Schritt der Figur: Läuft sie von der tiefen Seite in eine Wand, gleitet die zur Seite (Ereignis
   * `innenwesen` mit `who`, gespeichert); ist sie schon ganz offen, schlüpft die Figur hindurch und steht auf der
   * anderen Seite. Während die Wand noch gleitet, bleibt sie stehen. Nicht im Fahrzeug, nie per Antippen. true: Der Zug
   * ist erledigt
   */
  meet: (s: State, world: World, cmd: MoveCmd, events: GameEvent[]) => boolean;
};

/** Die Geheimwände des Orts `ort` (bis K1 nur die Käferwand der Pyramide) */
export function geheimWalls(ort: GeheimOrt): GeheimWalls {
  const memo = new WeakMap<World, readonly Geheim[]>();
  const of = (world: World): readonly Geheim[] => {
    const known = memo.get(world);
    if (known) return known;
    const map = placeMap(world, ort.region, ort.place);
    const out: Geheim[] = [];
    if (map)
      for (const g of ort.plans) {
        const there = g.toFloor ?? g.floor;
        const at = (floor: string, cells: readonly PlanCell[]) => cells.map(([c, r]) => map(floor, c, r));
        const [f0, w0, t0, b0] = [g.from[0]!, g.wall[0]!, g.to[0]!, g.back[0]!];
        const into = dirOf(map(g.floor, ...f0), map(g.floor, ...w0));
        const look = dirOf(map(there, ...t0), map(there, t0[0] + g.look[0], t0[1] + g.look[1]));
        const backTo = dirOf(map(there, ...t0), map(there, ...b0));
        if (into && look && backTo)
          out.push({
            id: g.id,
            wall: at(g.floor, g.wall),
            from: at(g.floor, g.from),
            to: at(there, g.to),
            back: at(there, g.back),
            into,
            out: look,
            backTo,
          });
      }
    memo.set(world, out);
    return out;
  };
  const open = (packs: Readonly<Record<string, unknown>>): Readonly<Record<string, number>> => {
    const g = ownOf(packs, ort.pack).geheim;
    if (!g || typeof g !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [id, t] of Object.entries(g)) if (typeof t === 'number') out[id] = t;
    return out;
  };
  const slid = (packs: Readonly<Record<string, unknown>>, id: string, tick: number): boolean => {
    const at = open(packs)[id];
    return at !== undefined && (at > tick || tick - at >= SLIDE);
  };
  const withOpen = (s: State, geheim: Readonly<Record<string, number>>) =>
    (s.packs = { ...s.packs, [ort.pack]: { ...ownOf(s.packs, ort.pack), geheim } });
  const settle = (s: State) => {
    const now = open(s.packs);
    const stale = Object.entries(now).filter(([, at]) => settledTick(at, s.tick, SLIDE, OPENED) !== at);
    if (stale.length) withOpen(s, { ...now, ...Object.fromEntries(stale.map(([id]) => [id, OPENED])) });
  };
  const meet = (s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean => {
    if (s.ride || s.deck || cmd.tap) return false;
    const [dx, dy] = DIRS[cmd.dir];
    const me: Point = [s.player.x, s.player.y];
    const target: Point = [me[0] + dx, me[1] + dy];
    for (const g of of(world)) {
      if (cmd.dir !== g.into) continue;
      const i = g.from.findIndex((p, k) => same(p, me) && same(g.wall[k]!, target));
      if (i < 0) continue;
      s.player.dir = cmd.dir;
      const now = open(s.packs);
      if (now[g.id] === undefined) {
        withOpen(s, { ...now, [g.id]: s.tick });
        events.push({ type: 'innenwesen', x: target[0], y: target[1], who: ort.who, act: 'antwort' });
        return true;
      }
      if (!slid(s.packs, g.id, s.tick)) return true; // gleitet noch: still stehen
      return insideSlip(s, world, g.to[i]!, g.out, events);
    }
    return false;
  };
  return { of, open, slid, settle, meet };
}

/** So weit steht der Pfosten des Wegweisers am Geheimweg von der Mitte seines Felds zur Wand hin (Felder) */
export const SIGN_TO_WALL = 0.34;

/**
 * Der Wegweiser am Geheimweg `g` (#255 K3, Frage 18: „Am Geheimweg steht drinnen derselbe Wegweiser wie auf der
 * Lichtung, als Zeichen für den Weg zurück“): auf dem Feld gleich neben der Reihe vor der Wand (`from`, zuerst vor ihrem
 * ersten, sonst hinter ihrem letzten Feld), wenn es Boden derselben Gegend ist; der Pfosten an dessen Rand zur Wand hin,
 * so steht er niemandem im Weg. Sein Arm zeigt an der Wand entlang zur Geheimwand (dort geht es zurück Richtung Eingang,
 * `to` als Index in `DIR8`), die Tafel schaut gegen `into` zu Jonas, wenn er vor der Wand steht. Ohne Schalter `WEGWEISER_LIVE` und ohne
 * freies Feld daneben keiner
 */
export function wayBackSign(
  world: Pick<World, 'cell' | 'realm'>,
  g: Pick<Geheim, 'from' | 'into'>,
): { at: Point; to: number; facing: Dir } | undefined {
  const [a, b] = [g.from[0], g.from.at(-1)];
  if (!wegweiserOn() || !a || !b) return undefined;
  const [ix, iy] = DIRS[g.into];
  // entlang der Reihe vor der Wand (bei nur einem Feld quer zu `into`)
  const along: Point = g.from.length > 1 ? [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])] : [-iy, ix];
  const realm = world.realm(a[0], a[1]);
  const free = (p: Point) => !world.cell(p[0], p[1]).solid && world.realm(p[0], p[1]) === realm;
  const spot = (
    [
      [a[0] - along[0], a[1] - along[1]],
      [b[0] + along[0], b[1] + along[1]],
    ] as Point[]
  ).find(free);
  if (!spot) return undefined;
  const at: Point = [spot[0] + 0.5 + ix * SIGN_TO_WALL, spot[1] + 0.5 + iy * SIGN_TO_WALL];
  const toWall = spot[0] === a[0] - along[0] && spot[1] === a[1] - along[1] ? 1 : -1;
  return { at, to: dir8(along[0] * toWall, along[1] * toWall), facing: CLOCK[(CLOCK.indexOf(g.into) + 2) % 4]! };
}
