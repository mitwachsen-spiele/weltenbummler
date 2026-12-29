// Ruhehaltung – rein, ohne DOM: Tiere einer Art mit Ruhehaltung (`Species.roost`) hängen kopfüber an einem Sitzplatz
// (`Cell.perch`, die Fledermaus in der Grotte unter dem Kristallbogen) oder liegen darauf (seit #137 Aufgabe 5 der
// Feuersalamander eingerollt auf dem Glutstern der Lava-Welt; bis dahin saßen Tiere im warmen Becken). Beim Verteilen bekommen sie zuerst die freien
// Sitzplätze ihrer Gegend (mitwachsen-scatter.ts), dort bleiben sie, solange sie frei umherlaufen (mitwachsen-state.ts),
// bis man sie findet; die Ansichten zeigen sie dann mit dem Modell der Ruhehaltung an der Höhe des Sitzplatzes.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Höhlen-Tiere“)

import type { Dir, Part } from '../../lib/games/front';
import { hash } from '../../lib/games/rng';
import { SPECIES, type Point, type SpeciesId } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';
import { perRealm } from './mitwachsen-home';
import type { World } from './mitwachsen-world';

/** Hat diese Art eine Ruhehaltung (hängt sie kopfüber)? */
export const roosts = (species: SpeciesId) => SPECIES[species].roost !== undefined;

/**
 * Hängt dieses Tier gerade an seinem Sitzplatz? Ein frei umherlaufendes Tier einer Art mit Ruhehaltung auf einem Feld
 * mit Sitzplatz (`c`: sein Feld). Liefert die Höhe, an der es hängt, über dem Boden des Felds, sonst undefined
 */
export const roostAt = (a: { species: SpeciesId; mode: string }, c: Cell): number | undefined =>
  a.mode === 'wander' && roosts(a.species) ? c.perch : undefined;

/**
 * Höhe, an der die Ansichten dieses Tier kopfüber zeichnen: wie `roostAt`, aber nur, wenn das Modell der Ruhehaltung
 * schon da ist (es kommt mit dem Welt-Paket, `addModels`). Fehlt es, zeigen die Ansichten das Tier mit seinem
 * gewöhnlichen Modell am Boden statt unsichtbar
 */
export const hangAt = (a: { species: SpeciesId; mode: string }, c: Cell): number | undefined =>
  SPECIES[a.species].roost?.length ? roostAt(a, c) : undefined;

/**
 * Blickrichtung, in der die Ansichten ein Tier an seinem Sitzplatz zeichnen: die des Sitzplatzes (`Cell.perchDir`, der
 * junge Specht schaut aus seinem Loch im Riesenbaum, #147 Aufgabe 4), sonst seine eigene. Nur die Ansichten; der Zustand
 * behält, wohin es schaut
 */
export const roostDir = (a: { species: SpeciesId; mode: string; dir: Dir }, c: Cell): Dir =>
  (hangAt(a, c) !== undefined && c.perchDir) || a.dir;

/**
 * Liegt dieses Tier für die Regeln still? Eine Art, die sich am Abend hinlegt (`Species.lies`, das Rehkitz der Wald-Welt,
 * #147 Aufgabe 8), läuft am Abend für die Regeln (`State.late`) nicht mehr umher: Es bleibt im Farn liegen (mitwachsen-
 * state.ts, `tick`)
 */
export const liesStill = (a: { species: SpeciesId }, late: boolean): boolean => late && !!SPECIES[a.species].lies;

/**
 * Bleibt dieses frei umherlaufende Tier in diesem Takt, wo es ist (mitwachsen-state.ts, `tick`)? Es hängt an seinem
 * Sitzplatz (`roostAt`, `c`: sein Feld), bis man es findet, oder es liegt am Abend still (`liesStill`), außer es ist
 * gerade auf dem Weg zu seinem Platz auf der Wiese (`arriving`)
 */
export const staysPut = (a: { species: SpeciesId; mode: string }, c: Cell, late: boolean, arriving: boolean): boolean =>
  roostAt(a, c) !== undefined || (!arriving && liesStill(a, late));

/**
 * Ruheplatz (#336 R2, `World.rests`): Ein Tier mit Ruheplatz ruht dort ab und zu eine Weile. Der Tag ist in Abschnitte
 * von `block` Takten (2 Minuten) geteilt; in etwa `rests` von `of` Abschnitten (fest aus Seed, Tag, Abschnitt und Tier,
 * nie im Takt) geht es hin und bleibt dort, sonst läuft es umher
 */
export const REST = { block: 1200, of: 5, rests: 2 } as const;

/** Eine Zahl aus der Kennung eines Tiers (für `hash`) */
const idNumber = (id: string) => [...id].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), 7);

/**
 * Wo dieses Tier gerade ruhen will (`t`: Takte seit Tagesanfang): sein Ruheplatz, wenn es einen hat und der Abschnitt
 * des Tages sein Ruheabschnitt ist, sonst undefined
 */
export function restSpot(world: Pick<World, 'seed' | 'rests'>, id: string, day: number, t: number): Point | undefined {
  const p = world.rests?.get(id);
  if (!p) return undefined;
  return hash(world.seed, day, Math.floor(t / REST.block), idNumber(id), 931) % REST.of < REST.rests ? p : undefined;
}

/**
 * Wohin dieses Tier gerade zum Ruhen will (`s`: Tag und Takt des Spiels): nur frei umherlaufend und nicht gerade unter
 * einem Dach (`wet`), sonst `restSpot`
 */
export const restGoal = (
  world: Pick<World, 'seed' | 'rests'>,
  a: { id: string; mode: string },
  s: { day: number; tick: number; dayStart: number },
  wet: boolean,
): Point | undefined => (a.mode === 'wander' && !wet ? restSpot(world, a.id, s.day, s.tick - s.dayStart) : undefined);

/** Ruht der Körper eines Tiers im Bild auf seinem Feld (kein Hüpfer, kein Gleiten zum nächsten Feld)? Ohne Körper: ja */
export const atRest = (a: { x: number; y: number }, b?: { x: number; y: number; hop: number }): boolean =>
  !b || (b.hop === 0 && b.x === a.x && b.y === a.y);

/**
 * Modell eines Tiers, das eingerollt schläft (`Species.curled`, Lava-Welt): Die Figur schläft in derselben Gegend, das
 * Tier folgt ihr nicht und fliegt nicht. Ein Tier, das sich am Abend hinlegt (`Species.lies`, das Rehkitz der Wald-Welt,
 * #147 Aufgabe 8), zeigt dieses Modell auch ab dem goldenen Abend (`evening` > 0, wie in der Szene), wenn es nicht folgt
 * und sein Körper im Bild ruht (`body`, `atRest`): Hüpft oder gleitet es zum nächsten Feld oder zeigt es seinen Trick, steht es.
 * Sonst undefined (die Ansichten zeigen es wie immer)
 */
export const curledOf = (
  state: { sleeping: boolean; player: { x: number; y: number } },
  world: Pick<World, 'realm'>,
  a: { species: SpeciesId; mode: string; x: number; y: number; aloft?: boolean },
  evening = 0,
  body?: { x: number; y: number; hop: number },
): readonly Part[] | undefined => {
  if (a.mode === 'follow' || a.aloft) return undefined;
  const sp = SPECIES[a.species];
  if (evening > 0 && sp.lies && atRest(a, body)) return sp.curled;
  return state.sleeping && world.realm(a.x, a.y) === world.realm(state.player.x, state.player.y)
    ? sp.curled
    : undefined;
};

/** Abstand des Zeichens über einem hängenden Tier (Fragezeichen) über seinem Sitzplatz */
export const HANG_LABEL = 0.3;

/**
 * Höhe des Zeichens über einem Tier (Herz, Fragezeichen) über dem Boden seines Felds: über dem Kopf, bei einem
 * hängenden Tier knapp über seinem Sitzplatz, damit es zu ihm gehört und nicht zum leeren Boden darunter. Wer im
 * Becken sitzt (Sitzplatz nicht über dem Boden), hat es über dem Kopf wie im Stehen
 */
export const labelHeight = (a: { species: SpeciesId; mode: string }, c: Cell, hop: number): number => {
  const perch = hangAt(a, c);
  return perch !== undefined && perch > 0 ? perch + HANG_LABEL : hop + 1.05 * SPECIES[a.species].scale * 0.75;
};

/** Die vier Nachbarn eines Felds */
const NEXT = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * Sitzplätze einer Gegend (je Welt und Gegend einmal gesucht): erreichbare Felder mit Sitzplatz (der Kristallbogen der
 * Grotte), danach feste Felder mit Sitzplatz gleich neben einem erreichbaren (der Glutstern der Lava-Welt, auf dem der
 * Feuersalamander liegt, #137 Aufgabe 5: Man läuft nicht hinauf, aber an ihn heran)
 */
export const perchesOf = perRealm((world: World, realm): Point[] => {
  const spots = world.spotsOf(realm);
  const open = spots.filter(([x, y]) => world.cell(x, y).perch !== undefined);
  const solid = new Map<string, Point>();
  for (const [x, y] of spots)
    for (const [dx, dy] of NEXT) {
      const [nx, ny] = [x + dx, y + dy];
      const c = world.cell(nx, ny);
      if (c.solid && c.perch !== undefined && world.realm(nx, ny) === realm) solid.set(`${nx},${ny}`, [nx, ny]);
    }
  return [...open, ...solid.values()];
});

/** So viele Takte (je 100 ms) bleibt ein Farbton, bevor der nächste kommt: langsam, kein Blinken */
export const TINT_TICKS = 20;

/** Festgehaltene Farbtöne je Tier: Nummer, von Takt `from` bis vor `until` (nur Bild, nicht gespeichert) */
const held = new Map<string, { i: number; from: number; until: number }>();

/**
 * Ein Tier mit Farbtönen zeigt eine Weile den Ton `i` (#217 Aufgabe 5: Tippt das Kind einen Klangkrug, nimmt das
 * Chamäleon in der Nähe dessen Farbe an), von Takt `from` für `ticks` Takte; danach wieder reihum. Ein neuer Ton ersetzt
 * den alten. Nur Bild: Beginnt eine Welt wieder bei Takt 0, gilt der alte Eintrag nicht (vor `from`)
 */
export function holdTint(id: string, i: number, from: number, ticks: number) {
  held.set(id, { i, from, until: from + ticks });
}

/**
 * Farbton, in dem die Ansichten ein Tier gerade zeigen (`Species.tints`, das Chamäleon der Wüste, #217 Aufgabe 4):
 * reihum ein Schritt alle `TINT_TICKS` Takte, je Tier versetzt (nach seiner Kennung), damit nicht alle zugleich
 * wechseln; festgehalten (`holdTint`) der festgehaltene Ton. Liefert die Nummer (für den Bild-Cache) und das Modell; ohne
 * Farbtöne undefined (die Ansichten zeigen `parts`)
 */
export const tintOf = (
  a: { id: string; species: SpeciesId },
  tick: number,
): { i: number; parts: readonly Part[] } | undefined => {
  const all = SPECIES[a.species].tints;
  if (!all?.length) return undefined;
  const hold = held.get(a.id);
  if (hold && tick >= hold.from && tick < hold.until && all[hold.i]) return { i: hold.i, parts: all[hold.i]! };
  const shift = [...a.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % all.length, 0);
  const i = (Math.floor(Math.max(0, tick) / TINT_TICKS) + shift) % all.length;
  return { i, parts: all[i]! };
};
