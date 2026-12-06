// Die beiden Lavaschwimmer der Lava-Welt (#137 Aufgabe 5 „Acht Feuerwesen“) – rein, ohne DOM: Lavawal und
// Glutseepferdchen leben in der Lava, kommen nie an Land und folgen nicht. Es gibt kein Tier von ihnen, das umherläuft
// (`herd` 0 in `REGIONS`); ihr Paket zeichnet sie (mitwachsen-lava-schwimmer-look.ts) und meldet, wann das Kind sie
// trifft. Getroffen gilt die Kennung des ersten Tiers ihrer Art (`animalId`), wie bei den Tieren an Land: So zeigen
// Leiste und Album sie farbig.
// - Glutseepferdchen: wippt in der Glutpfütze am Kachelofen-Bett. Kommt die Figur an die Pfütze (ein Feld daneben, auch
//   schräg, oder sie läuft gegen die Lava), ist es getroffen (`wesen`, gleich gespeichert): Es hüpft aus der Lava und
//   plumpst zurück, ein Kranz aus Glutfunken, sein „plipp-plipp“. Die Regel kennt die Felder der Pfütze (`puddleIn`, aus
//   dem Bett); bis zur Prüfung erkannte sie sie an ihrer Größe, das traf auch kleine Zipfel Lava fern vom Bett.
// - Lavawal: schwimmt im Glutsee um die Insel des Kochtopfbergs (`WAL_LOOP`, innen an der Runde des Topfboots; wo er
//   ohne Fahrt ist, folgt aus dem Takt, `walAngle`, gleich in Regeln und Bild). Getroffen vom Topfboot aus: Am ersten
//   Höhepunkt an der Tierinsel taucht er neben dem Boot auf und pustet (`pass` in mitwachsen-topf.ts). Oder vom Ufer:
//   Steht das Kind auf dem Krustensaum am See und ist er nah (`WAL_SHORE`), ist er getroffen (`walShore`, Ereignis
//   `wesen`). Glitzi führt zum Topfboot (`WAL_SIGHT` in mitwachsen-topf.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { animalId, type Point } from '../../../../data/games/mitwachsen';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { HeraldEvents } from '../../mitwachsen-herald';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { yardOf } from './mitwachsen-lava';
import { lavaField } from './mitwachsen-lava-wetter';

/** Kennung, unter der der Lavawal getroffen ist */
export const WAL = animalId('lava', 'lavawal');
/** Kennung, unter der das Glutseepferdchen getroffen ist */
export const SEEPFERDCHEN = animalId('lava', 'glutseepferdchen');

// ---------- Glutseepferdchen ----------

/** So viele Takte (zu 0,1 s) dauert sein Hüpfer aus der Lava beim Treffen */
export const HOP_TICKS = 14;
/** Takt, zu dem es zuletzt gegrüßt hat (nur Bild, nicht gespeichert) */
let hopped: number | undefined;
/** Vergessen, wann es gegrüßt hat (für Tests) */
export const forgetHop = () => {
  hopped = undefined;
};
/** Wie weit (0 … 1) sein Hüpfer zur Zeit `tick` (plus `frac` eines Takts) ist; null: gerade keiner */
export function hopOf(tick: number, frac = 0): number | null {
  if (hopped === undefined || tick < hopped) return null;
  const p = (tick - hopped + frac) / HOP_TICKS;
  return p >= 0 && p < 1 ? p : null;
}

/**
 * Nach einem Schritt (auch gegen die Lava, dann steht die Figur schon daneben): Steht sie an der Glutpfütze ihres Betts
 * (ein Feld daneben, auch schräg) und ist das Glutseepferdchen noch nicht getroffen, ist es das jetzt (Ereignis `wesen`,
 * x und y das Feld der Pfütze daneben). Nur die Felder der Pfütze zählen (`puddleIn`), keine andere Lava
 */
export function seepferdchenStep(
  s: { tick: number; met: string[]; sleeping?: boolean; ride?: unknown; player: { x: number; y: number } },
  world: World,
  events: HeraldEvents,
): void {
  if (s.ride || s.sleeping || s.met.includes(SEEPFERDCHEN)) return;
  const { x, y } = s.player;
  if (world.realm(x, y) !== 'lava') return;
  const p = puddleIn(world).find(([u, v]) => Math.max(Math.abs(u - x), Math.abs(v - y)) <= 1);
  if (!p) return;
  s.met = [...s.met, SEEPFERDCHEN].sort();
  hopped = s.tick;
  events.push({ type: 'wesen', x: p[0], y: p[1], who: SEEPFERDCHEN });
}

/** Die Felder der Glutpfütze dieser Welt (Lava am Bett); leer ohne Lava-Welt */
export function puddleIn(world: World): Point[] {
  const bed = world.homes.lava?.bed;
  if (!bed || world.realm(...bed) !== 'lava') return [];
  return yardOf(bed).puddle.filter((p) => world.cell(...p).ground === 'lava');
}

// ---------- Lavawal ----------

/**
 * Die Runde des Lavawals um die Insel des Kochtopfbergs [quer, vom Tor weg]: eine Ellipse um die Mitte des Sees, so
 * viel kleiner als die Runde des Topfboots (`inner`), dass er neben dem Boot schwimmt, ohne es zu berühren, und weit
 * genug vom Fuß des Bergs. Ohne Fahrt eine Runde in `lap` ms; fährt das Topfboot, schwimmt er `lead` (Bogenmaß) vor ihm
 * her. In Ruhe (reduzierte Bewegung, „Kamera bewegen: aus“) liegt er an der Stelle `rest`
 */
export const WAL_LOOP = { inner: 0.84, lap: 90_000, lead: 0.5, rest: 0.5 } as const;

/** Punkt der Runde des Wals beim Winkel `a` [quer, vom Tor weg] (0: zur Tierinsel hin, wachsend wie das Boot) */
export function walSpot(a: number): Point {
  const [cu, co] = LAVA.lake.at;
  const { rx, ry } = LAVA.topf.loop;
  return [cu + WAL_LOOP.inner * rx * Math.cos(a), co + WAL_LOOP.inner * ry * Math.sin(a)];
}

/** Winkel auf der Runde (wie `walSpot`) einer Stelle [quer, vom Tor weg] */
export function loopAngle([u, o]: Point): number {
  const [cu, co] = LAVA.lake.at;
  const { rx, ry } = LAVA.topf.loop;
  return Math.atan2((o - co) / ry, (u - cu) / rx);
}

/** Stelle [quer, vom Tor weg] eines Felds der Welt (Umkehrung von `lavaField`); undefined ohne Lava-Welt */
export function fieldOf(world: World): ((x: number, y: number) => Point) | undefined {
  const at = lavaField(world);
  if (!at) return undefined;
  const [o0, e0] = [at(0, 0), at(1, 0)];
  const n0 = at(0, 1);
  const across: Point = [e0[0] - o0[0], e0[1] - o0[1]];
  const out: Point = [n0[0] - o0[0], n0[1] - o0[1]];
  return (x, y) => [across[0] * (x - o0[0]) + across[1] * (y - o0[1]), out[0] * (x - o0[0]) + out[1] * (y - o0[1])];
}

/**
 * Das Feld, über dem am ersten Höhepunkt der Fahrt der Lavawal auftaucht (neben dem Boot, `lead` voraus): dort steigt
 * das Herz auf. Undefined ohne Lava-Welt
 */
export function walCheerCell(world: World): Point | undefined {
  const at = lavaField(world);
  const mark = LAVA.topf.marks[0];
  if (!at || !mark) return undefined;
  const [x, y] = at(...walSpot(loopAngle(mark) + WAL_LOOP.lead));
  return [Math.round(x), Math.round(y)];
}

/** So lange (ms) dauert ein Takt der Regeln */
const TICK_MS = 100;

/**
 * Winkel des Wals auf seiner Runde (wie `walSpot`) ohne Fahrt zum Takt `tick` (plus `frac` eines Takts): eine Runde in
 * `WAL_LOOP.lap` ms ab `WAL_LOOP.rest`. Aus dem Takt, nicht aus der Uhr der Ansicht: So wissen die Regeln (Treffen vom
 * Ufer) und das Bild dieselbe Stelle
 */
export const walAngle = (tick: number, frac = 0) =>
  WAL_LOOP.rest + (2 * Math.PI * (tick + frac) * TICK_MS) / WAL_LOOP.lap;

/**
 * So nah (Felder) muss der Wal dem Kind am Ufer sein, damit er getroffen ist: Seine Runde liegt 2 bis 4 Felder vor dem
 * Krustensaum des Sees (gemessen, Seeds 1, 7, 42), so trifft das Kind ihn von jedem Stück des Ufers, wenn er vorbeischwimmt
 */
export const WAL_SHORE = 4.5;

/**
 * Wo der Wal zum Takt `tick` ist, und, bei reduzierter Bewegung, wo er ruht (`WAL_LOOP.rest`; die Regeln kennen die
 * Einstellung nicht, darum gilt das Ufer an beiden Stellen). Undefined ohne Lava-Welt
 */
export function walSpots(world: World, tick: number): Point[] | undefined {
  const at = lavaField(world);
  return at && [at(...walSpot(walAngle(tick))), at(...walSpot(WAL_LOOP.rest))];
}

/**
 * Treffen vom Ufer (#137 Aufgabe 5, Auswahl: „wenn das Topfboot an ihm vorbeifährt oder das Kind am Ufer bei ihm
 * steht“): Steht die Figur zu Fuß auf dem Krustensaum der Lava-Welt und ist der Wal höchstens `WAL_SHORE` Felder weit,
 * ist er getroffen (Ereignis `wesen` über ihm, gleich gespeichert), auch wenn sie stillsteht und er vorbeischwimmt. Nur
 * der Saum am Glutsee liegt so nah an seiner Runde. Einmal; danach nichts mehr
 */
export function walShore(
  s: { tick: number; met: string[]; sleeping?: boolean; ride?: unknown; player: { x: number; y: number } },
  world: World,
  events: HeraldEvents,
): void {
  if (s.ride || s.sleeping || s.met.includes(WAL)) return;
  const { x, y } = s.player;
  if (!world.cell(x, y).crust || world.realm(x, y) !== 'lava') return;
  const near = walSpots(world, s.tick)?.find(([u, v]) => Math.hypot(u - x, v - y) <= WAL_SHORE);
  if (!near) return;
  s.met = [...s.met, WAL].sort();
  events.push({ type: 'wesen', x: Math.round(near[0]), y: Math.round(near[1]), who: WAL });
}

// ---------- Hinführen ----------

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer) */
export const SWIM_MARK = '#ffe9a8';

/**
 * Glitzi führt zu den Lavaschwimmern, bis sie getroffen sind, wie zu den Wesen an Land (`MEET_SIGHTS`): zum
 * Glutseepferdchen an den Krustenrand seiner Pfütze; zum Lavawal ans Topfboot, denn dort trifft man ihn sicher (vom Ufer nur, wenn er vorbeischwimmt)
 * (`WAL_SIGHT` in mitwachsen-topf.ts, dort kennt man das Boot). Sie zeigen sich, statt zu rufen: höchstens ein leiser
 * Ruf je Spieltag mit ihrer eigenen Stimme
 */
export const SWIM_SIGHTS: readonly Sight[] = [
  {
    id: 'lava:glutseepferdchen',
    cells: (world) => {
      const bed = world.homes.lava?.bed;
      if (!bed || !puddleIn(world).length) return [];
      return yardOf(bed).rim.filter((p) => world.cell(...p).crust && world.realm(...p) === 'lava');
    },
    once: true,
    done: (s) => s.met.includes(SEEPFERDCHEN),
    call: (_, [x, y]) => ({ type: 'meet', x, y, voice: 'glutseepferdchen' }),
    color: SWIM_MARK,
    marks: () => [],
  },
];
