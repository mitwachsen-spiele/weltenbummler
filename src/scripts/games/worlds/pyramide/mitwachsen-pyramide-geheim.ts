// Pyramide von innen – Geheimgänge (#234 P11; Konzeptseite, Abschnitt „Geheimgänge“: „Eine Wand mit Käferbild gleitet
// zur Seite, wenn Jonas hineinläuft. Geheimgänge sind immer Abkürzungen in einen Raum, den Jonas schon kennt, meist
// Richtung Halle. Keiner führt tiefer hinein. Nötig ist keiner. Sie sind die Freude ‚Da geht's ja durch!‘“; Skizze 5,
// Punkt 7: „Geheimgang mit Käferbild: Abkürzung zurück Richtung Halle“).
// - Ein Geheimgang hat zwei Seiten: die Käferwand auf der tiefen Seite (zwei Wandfelder neben dem Raum, aus dem er
//   führt) und das Käferbild auf der anderen Seite, im Raum näher an der Treppe Richtung Halle, den Jonas schon kennt.
// - Läuft Jonas von der tiefen Seite in die Käferwand, gleitet sie zur Seite (einmal, sie bleibt offen; gespeichert in
//   `packs.pyramide.geheim`). Läuft er danach hinein, schlüpft er mit kurzem Abblenden wie auf einer Treppe hindurch
//   (`insideSlip`) und steht auf der anderen Seite, den Blick Richtung Halle. Das Mauerwerk dazwischen bleibt Mauerwerk:
//   Kein Feld der Welt ändert sich, keine Wegsuche (Glitzi, Wesen) läuft je hindurch.
// - Von der anderen Seite ist das Käferbild nur ein Bild an der Wand: Keiner führt tiefer hinein.
// - Bis die Wand ganz offen ist (`SLIDE`), schlüpft niemand hindurch: Ein gehaltener Pfeil öffnet, und erst danach geht
//   es durch, so ist das Gleiten zu sehen.
// Die Geheimwand bleibt hier bei der Pyramide; verallgemeinert wird sie für alle Geheimorte mit #255 (K1).
// Bild und Ton: mitwachsen-pyramide-sonne-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Geheimgänge und die Geschichte des Pharaos (#234 P11)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { insideSlip } from '../../mitwachsen-inside-rules';
import { CLOCK } from '../../mitwachsen-inside-turn';
import { STEP } from '../../mitwachsen-inside-look';
import type { MoveCmd } from '../../mitwachsen-rider';
import type { GameEvent, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { planToMap } from './mitwachsen-pyramide-wegweiser';

/** Ein Feld im Plan: Spalte, Zeile wie im Text */
export type PlanCell = readonly [number, number];

/**
 * Ein Geheimgang im Plan: die beiden Felder der Käferwand (`wall`, im Mauerwerk) und die Felder davor, von denen Jonas
 * hineinläuft (`from`, je eins zu einem Feld der Wand); auf der anderen Seite die Felder, auf denen er herauskommt
 * (`to`, in derselben Reihenfolge), die Wand mit dem Käferbild dort (`back`) und wohin er dann schaut (`look`, ein
 * Schritt im Plan, Zeile nach unten heißt nach Süden im Text)
 */
export type GeheimPlan = {
  readonly id: string;
  readonly floor: string;
  readonly wall: readonly PlanCell[];
  readonly from: readonly PlanCell[];
  readonly to: readonly PlanCell[];
  readonly back: readonly PlanCell[];
  readonly look: PlanCell;
};

/**
 * Die Geheimgänge der Pyramide: einer im Irrgarten (Skizze 5, Punkt 7), vom blauen Flügel durch das Mauerwerk in den
 * Mittelgang, den Jonas von der Treppe aus der Halle schon kennt, dort mit Blick hinab zur Treppe Richtung Halle. Er
 * spart gut zehn Schritte; nötig ist er nicht (beide Seiten sind auch zu Fuß verbunden)
 */
export const GEHEIMGAENGE: readonly GeheimPlan[] = [
  {
    id: 'kaefer',
    floor: 'irrgarten',
    wall: [
      [10, 13],
      [10, 14],
    ],
    from: [
      [9, 13],
      [9, 14],
    ],
    to: [
      [16, 13],
      [16, 14],
    ],
    back: [
      [15, 13],
      [15, 14],
    ],
    look: [0, 1],
  },
];

/**
 * So viele Takte (100 ms) gleitet die Käferwand zur Seite; vorher schlüpft niemand hindurch (so ist das Gleiten zu
 * sehen, auch mit gehaltenem Pfeil)
 */
export const SLIDE = 12;

/** Ein Geheimgang auf der Karte: Felder der Wand, davor, Ausgang, Bild drüben; Richtung in die Wand und hinaus */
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
  /** von `to` in die Wand mit dem Käferbild */
  readonly backTo: Dir;
};

/** Richtung auf der Karte von `a` nach `b` (Nachbarn) */
export const dirOf = (a: Point, b: Point): Dir | undefined =>
  CLOCK.find((d) => STEP[d][0] === Math.sign(b[0] - a[0]) && STEP[d][1] === Math.sign(b[1] - a[1]));

const MEMO = new WeakMap<World, readonly Geheim[]>();

/** Die Geheimgänge der gebauten Pyramide auf der Karte (ohne Innenraum keine; je Welt einmal gerechnet) */
export function geheimOf(world: World): readonly Geheim[] {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const way = world.insides?.get('pyramide');
  const map = way && planToMap(way);
  const out: Geheim[] = [];
  if (map)
    for (const g of GEHEIMGAENGE) {
      const at = (cells: readonly PlanCell[]) => cells.map(([c, r]) => map(g.floor, c, r));
      const [f0, w0, t0, b0] = [g.from[0]!, g.wall[0]!, g.to[0]!, g.back[0]!];
      const into = dirOf(map(g.floor, ...f0), map(g.floor, ...w0));
      const out2 = dirOf(map(g.floor, ...t0), map(g.floor, t0[0] + g.look[0], t0[1] + g.look[1]));
      const backTo = dirOf(map(g.floor, ...t0), map(g.floor, ...b0));
      if (into && out2 && backTo)
        out.push({
          id: g.id,
          wall: at(g.wall),
          from: at(g.from),
          to: at(g.to),
          back: at(g.back),
          into,
          out: out2,
          backTo,
        });
    }
  MEMO.set(world, out);
  return out;
}

/** Offene Geheimgänge aus dem Spielstand: Kennung und Takt des Öffnens (fehlt oder kaputt: keine) */
export function geheimOpen(packs: Readonly<Record<string, unknown>>): Readonly<Record<string, number>> {
  const own = packs.pyramide;
  const g = own && typeof own === 'object' ? (own as { geheim?: unknown }).geheim : undefined;
  if (!g || typeof g !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [id, t] of Object.entries(g)) if (typeof t === 'number') out[id] = t;
  return out;
}

/**
 * Ist die Wand von `id` ganz offen (zum Takt `tick`)? Ein Takt aus einem früheren Laden (später als jetzt) gilt als lange
 * her: Nach dem Laden beginnt der Takt bei 0
 */
export function slidOpen(packs: Readonly<Record<string, unknown>>, id: string, tick: number): boolean {
  const at = geheimOpen(packs)[id];
  return at !== undefined && (at > tick || tick - at >= SLIDE);
}

/**
 * Der Takt, der im Spielstand „längst ganz offen“ heißt: Nach dem Gleiten (und für einen Takt aus einem früheren Laden)
 * steht er statt des Takts des Öffnens dort. Sonst holte der neue Takt (nach dem Laden wieder bei 0) den alten Wert
 * irgendwann ein, und die Wand ginge vor Jonas' Augen zu und glitte neu auf
 */
export const OPENED = -SLIDE;

/**
 * Je Takt: Was ganz offen ist oder aus einem früheren Laden stammt (später als jetzt), auf `OPENED` setzen (wie
 * `freshened` bei den Wesen). Ändert nichts, wenn alles schon so steht
 */
export function geheimSettle(s: State) {
  const open = geheimOpen(s.packs);
  const stale = Object.entries(open).filter(([, at]) => at !== OPENED && (at > s.tick || s.tick - at >= SLIDE));
  if (!stale.length) return;
  const own = s.packs.pyramide;
  const base = own && typeof own === 'object' ? own : {};
  const geheim = { ...open, ...Object.fromEntries(stale.map(([id]) => [id, OPENED])) };
  s.packs = { ...s.packs, pyramide: { ...base, geheim } };
}

const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];

/**
 * Vor dem Schritt der Figur: Läuft sie von der tiefen Seite in eine Käferwand, gleitet die zur Seite (Ereignis
 * `kaeferwand`, gespeichert); ist sie schon ganz offen, schlüpft die Figur hindurch und steht auf der anderen Seite.
 * Während die Wand noch gleitet, bleibt sie stehen. Nicht im Fahrzeug, nie per Antippen. true: Der Zug ist erledigt
 */
export function geheimMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap) return false;
  const [dx, dy] = DIRS[cmd.dir];
  const me: Point = [s.player.x, s.player.y];
  const target: Point = [me[0] + dx, me[1] + dy];
  for (const g of geheimOf(world)) {
    if (cmd.dir !== g.into) continue;
    const i = g.from.findIndex((p, k) => same(p, me) && same(g.wall[k]!, target));
    if (i < 0) continue;
    s.player.dir = cmd.dir;
    const open = geheimOpen(s.packs);
    if (open[g.id] === undefined) {
      const own = s.packs.pyramide;
      const base = own && typeof own === 'object' ? own : {};
      s.packs = { ...s.packs, pyramide: { ...base, geheim: { ...open, [g.id]: s.tick } } };
      events.push({ type: 'innenwesen', x: target[0], y: target[1], who: 'kaeferwand', act: 'antwort' });
      return true;
    }
    if (!slidOpen(s.packs, g.id, s.tick)) return true; // gleitet noch: still stehen
    return insideSlip(s, world, g.to[i]!, g.out, events);
  }
  return false;
}
