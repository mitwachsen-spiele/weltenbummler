// Nur für Tests: alle Welt-Pakete und Welten mit ihnen, je Seed einmal gebaut (eine Welt ändert sich nie, die Tests
// teilen sie sich, so steigt die Laufzeit nicht). Das Spiel lädt die Pakete per import() (larmic-mitwachsen.ts).
// Dazu die Seeds der Eigenschafts-Tests: im normalen Lauf (npm test, pre-commit, Job coverage) nur wenige, die vollen
// Bereiche im tiefen Lauf (`npm run test:deep`, im Job static der Pipeline und in gates:ci). So bleibt der Hook vor
// jedem Commit schnell, und doch prüft jeder Pull Request und jeder Deploy alle Seeds.
// Achtung, Seiteneffekt beim Import: Er trägt die Modelle der Eis-, Höhlen- und Wolken-Tiere und von Tok in `SPECIES` ein (`addModels`, wie im
// Spiel beim Ankommen des Pakets). Ein Test, der diese Tiere zeichnet oder vermisst, importiert diesen Helfer, sonst sind ihre
// Modelle leer (geprüft in mitwachsen-packs.test.ts).

import { pack as eis } from './worlds/eis';
import { pack as hoehle } from './worlds/hoehle';
import { pack as bahn } from './worlds/bahn';
import { pack as fahrt } from './worlds/fahrt';
import { pack as grube } from './worlds/grube';
import { pack as wolken } from './worlds/wolken';
import { pack as lava } from './worlds/lava';
import { pack as wald } from './worlds/wald';
import { pack as sand } from './worlds/sand';
import { pack as wasser } from './worlds/wasser';
import { pack as pilze } from './worlds/pilze';
import { pack as pyramide } from './worlds/pyramide';
import { pack as garten } from './worlds/garten';
import { pack as eisgrotte } from './worlds/eisgrotte';
import { pack as glutkueche } from './worlds/glutkueche';
import { pack as wolkenschloss } from './worlds/wolkenschloss';
import { pack as biberbau } from './worlds/biberbau';
import { pack as lichternetz } from './worlds/lichternetz';
import { pack as riff } from './worlds/riff';
import { DIRS } from '../../lib/games/front';
import type { GateId, Point, Room } from '../../data/games/mitwachsen';
import { FAR_CLEAR, ferneGap } from '../../data/games/mitwachsen-geheimorte';
import { canStep, createWorld, gatePlaces, kesselPlace, settleLive, stegPlace, type World } from './mitwachsen-world';
import { addModels } from './mitwachsen-packs';
import { addThings } from '../../data/games/mitwachsen-dinge';
import type { Beyond, Gang, PackId, WorldPack } from './mitwachsen-pack-types';
import { straightCentre } from './mitwachsen-behind';

addModels(eis.models, {}, {}, eis.outlines); // wie im Spiel, wenn das Paket ankommt: Modelle der Eis-Tiere samt Grundform
addModels(hoehle.models, hoehle.roosts, {}, hoehle.outlines); // und der Höhlen-Tiere samt der Fledermaus kopfüber und Grundform
addModels(bahn.models, {}, bahn.solos); // und Tok, der Gleisbauer (nach Bau 2 ohne den Maulwurf)
addModels(wolken.models, {}, {}, wolken.outlines); // und der Tiere der Wolkenwelt samt Grundform
addThings(glutkueche.things); // und die Zutaten der Glutküche in der Hand (#255 X4d)
addThings(wolkenschloss.things); // und die Federn des Wolkenschlosses (#255 X5d)
addThings(biberbau.things); // und Moos und Stöckchen des Biberbaus (#255 X6d)
addThings(wald.things); // und das Bündel Stöcke der Damm-Aufgabe am Biberteich (#255 X6e)
/** Die Pakete mit eigener Welt und die Fahr-Engine (die Bahn nicht, unten): Eis-Welt, Grotte und die Fahr-Engine */
export const PACKS = [eis, hoehle, fahrt] as const;
export const EIS_PACK = eis;
export const HOEHLE_PACK = hoehle;
/**
 * Das Paket der Fahrzeuge (die Fahr-Engine, `rules.ride`): ohne eigene Welt, es baut nichts; Tests der Fahrzeuge reichen
 * es mit dem Paket ihres Fahrzeugs an `step` (`[EIS_PACK, FAHRT_PACK]`), für `worldOf` brauchen sie es nicht
 */
export const FAHRT_PACK = fahrt;
/**
 * Das Paket der Bahn (Tok, Gleis auf Lichtung und Grotte, Zug): nicht in `PACKS`, damit Tests ohne Bahn ihre Welten und
 * Regeln ohne Tok bauen (im Spiel kommt es, sobald das Eistor offen ist); Tests der Bahn reichen es herein, mit einem
 * Ausbau (`worldOf(seed, [HOEHLE_PACK, BAHN_PACK], BUILT)`; ohne Ausbau legt es nichts)
 */
export const BAHN_PACK = bahn;
/**
 * Das Paket der Grubenbahn (Gleis und Bähnchen Funkel in der Grotte): nicht in `PACKS`; Tests der Grubenbahn reichen es
 * mit der Grotte herein, mit gegrabenem Gang (`worldOf(seed, [HOEHLE_PACK, GRUBE_PACK], DUG)`; ohne legt es nichts)
 */
export const GRUBE_PACK = grube;
/**
 * Das Paket der Wolkenwelt (freigeschaltet seit Lieferung 4, `WOLKEN_LIVE`): nicht in `PACKS`, damit die übrigen Tests
 * ihre Welten ohne sie bauen (ohne Paket steht hinter dem Wolkentor eine Klippe); Tests der Wolkenwelt reichen es herein
 * (`worldOf(seed, [...PACKS, WOLKEN_PACK])`) oder bauen ihre Welten selbst
 */
export const WOLKEN_PACK = wolken;
/**
 * Das Paket der Lava-Welt (#96, freigeschaltet seit Aufgabe 12, `LAVA_LIVE`): nicht in `PACKS`, damit die übrigen Tests
 * ihre Welten ohne sie bauen (ohne Paket steht hinter dem Lavator eine Klippe); Tests der Lava-Welt reichen es herein
 * (`worldOf(seed, [EIS_PACK, LAVA_PACK])`)
 */
export const LAVA_PACK = lava;
/**
 * Das Paket der Wald-Welt (#147, freigeschaltet seit Aufgabe 12, `WALD_LIVE`): nicht in `PACKS`, damit die übrigen
 * Tests ihre Welten ohne sie bauen (ohne Paket steht hinter dem Tor im Spechtbaum eine Klippe); Tests der Wald-Welt
 * reichen es herein (`worldOf(seed, [WALD_PACK])`)
 */
export const WALD_PACK = wald;
/**
 * Das Paket der Wüstenwelt (#217, `SAND_LIVE` seit Aufgabe 14 an): nicht in `PACKS`; Tests reichen es herein
 * (`worldOf(seed, [SAND_PACK])`), zum Vergleich ohne die Wüste `withoutLive('sand', …)`
 */
export const SAND_PACK = sand;
/**
 * Das Paket der Wasserwelt (#235, `WASSER_LIVE` seit W12 an): nicht in `PACKS`; Tests reichen es herein
 * (`worldOf(seed, [WASSER_PACK])`), zum Vergleich ohne die Wasserwelt `withoutLive('wasser', …)`
 */
export const WASSER_PACK = wasser;
/**
 * Das Paket des Pilzwalds (#298, hinter `PILZ_LIVE`, seit PZ15 an): nicht in `PACKS`; zurückgehalten
 * (`withoutLive('pilze')`) baut es nichts. Tests des Pilzwalds schalten ihn an (`tryLive('pilze')`, seit PZ15 ohne Wirkung) und reichen es herein (`worldOf(seed, [PILZE_PACK])`)
 */
export const PILZE_PACK = pilze;
/**
 * Das Paket der Pyramide von innen (#234 P3b, eine Gegend in der Wüste): baut nur mit `tryLive('sand')`,
 * `tryInside('pyramide')` und dem Paket der Wüste (`worldOf(seed, [SAND_PACK, PYRAMIDE_PACK])`). Achtung: `worldOf` merkt
 * sich die Welt ohne die Schalter; wer sie umlegt, baut mit `createWorld`
 */
export const PYRAMIDE_PACK = pyramide;
/**
 * Das Paket des Gartens oben (#255 X1b, der Geheimort der Grotte an der Stelle weit weg): baut nur mit
 * `tryInside('garten')` und dem Paket der Grotte (`createWorld(seed, [HOEHLE_PACK, GARTEN_PACK])`); ohne den Schalter
 * ändert es nichts
 */
export const GARTEN_PACK = garten;
/**
 * Das Paket der Eisgrotte (#255 X3b, der Geheimort der Eis-Welt an der Stelle weit weg): baut nur mit
 * `tryInside('eisgrotte')` und dem Paket der Eis-Welt (`createWorld(seed, [EIS_PACK, EISGROTTE_PACK])`); ohne den
 * Schalter ändert es nichts
 */
export const EISGROTTE_PACK = eisgrotte;
/**
 * Das Paket der Glutküche (#255 X4b, der Geheimort der Lava-Welt an der Stelle weit weg): baut nur mit
 * `tryInside('glutkueche')` und dem Paket der Lava-Welt (`createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK])`); ohne den
 * Schalter ändert es nichts
 */
export const GLUTKUECHE_PACK = glutkueche;
/**
 * Das Paket des Wolkenschlosses (#255 X5b, der Geheimort der Wolkenwelt an der Stelle weit weg): baut nur mit
 * `tryInside('wolkenschloss')` und dem Paket der Wolkenwelt (`createWorld(seed, [WOLKEN_PACK, WOLKENSCHLOSS_PACK])`);
 * ohne den Schalter ändert es nichts
 */
export const WOLKENSCHLOSS_PACK = wolkenschloss;
/**
 * Das Paket des Biberbaus (#255 X6b, der Geheimort der Wald-Welt an der Stelle weit weg): baut nur mit
 * `tryInside('biberbau')` und dem Paket der Wald-Welt (`createWorld(seed, [WALD_PACK, BIBERBAU_PACK])`); ohne den
 * Schalter ändert es nichts
 */
export const BIBERBAU_PACK = biberbau;
/**
 * Das Paket des Lichternetzes (#255 X7b, der Geheimort der Pilzwelt an der Stelle weit weg): baut nur mit
 * `tryInside('lichternetz')` und dem Paket der Pilzwelt (`createWorld(seed, [PILZE_PACK, LICHTERNETZ_PACK])`); ohne den
 * Schalter ändert es nichts
 */
export const LICHTERNETZ_PACK = lichternetz;
/**
 * Das Paket des Riffs (#255 X2b, der Geheimort der Wasserwelt an der Stelle weit weg): baut nur mit `tryInside('riff')`
 * und dem Paket der Wasserwelt (`createWorld(seed, [WASSER_PACK, RIFF_PACK])`); ohne den Schalter ändert es nichts
 */
export const RIFF_PACK = riff;
/** Spielstand der Pakete mit gegrabenem Gang der Grubenbahn (`packs.fahrt.grube`, Stufe `bereit`), für `worldOf` */
export const DUG: Readonly<Record<string, unknown>> = { fahrt: { grube: { stage: 'bereit' } } };
/** Spielstand der Pakete mit ganz gebautem Gleis (`packs.bahn.built` 2), für `worldOf` */
export const BUILT: Readonly<Record<string, unknown>> = { bahn: { built: 2 } };

const worlds = new Map<string, World>();

/**
 * Die Welt unter `key` aus `cache`, sonst gebaut; zuletzt gebraucht ans Ende gestellt (die Reihenfolge der Map), damit
 * `forgetWorlds` die am längsten nicht gebrauchten zuerst vergisst. Auch eine Welt aus dem Speicher setzt die Sperre der
 * Welten ohne Platz (`settleLive`, #298 PZ15) wie ein Bau: Sonst gälte nach einem Seed ohne Platz (592, 672, 700, 706)
 * dessen Sperre noch für die nächste Welt aus dem Speicher, und Tests hingen von ihrer Reihenfolge ab
 */
function recent<K>(cache: Map<K, World>, key: K, make: () => World): World {
  const kept = cache.get(key);
  const w = kept ?? make();
  if (kept) settleLive(w.seed);
  cache.delete(key);
  cache.set(key, w);
  return w;
}
/**
 * Die Welt eines Seeds mit den Paketen `packs`, je Seed und Paketen einmal gebaut. Ohne `packs` mit allen, wie im
 * Spiel (für Tests, die das Zusammenspiel prüfen); Tests einer Welt reichen nur ihr Paket herein, dann baut ein neues
 * Paket ihre Welten nicht mit; `saved`: Spielstand der Pakete, nach dem ein Paket ohne eigene Welt legt (`BUILT`)
 */
export function worldOf(
  seed: number,
  packs: readonly WorldPack[] = PACKS,
  saved: Readonly<Record<string, unknown>> = {},
): World {
  const key = `${seed}:${packs.map((p) => p.id).join(',')}:${JSON.stringify(saved)}`;
  return recent(worlds, key, () => createWorld(seed, packs, saved));
}

/**
 * #327: Ist hier ein Feld einer Tür zu einem Geheimort (`World.doors`)? Seit der Entscheidung des Vaters vom 28.12.2026
 * stehen die Türen von Anfang an in ihrer Welt, verschlossen; Tests des Grundrisses einer Welt nehmen diese Felder aus
 */
export const doorAt = (w: World, x: number, y: number): boolean =>
  [...(w.doors?.values() ?? [])].some((d) => d.gate.some(([u, v]) => u === x && v === y));

/** Tiefer Lauf (`MITWACHSEN_DEEP=1`, `npm run test:deep`): Eigenschafts-Tests über ihre vollen Seed-Bereiche */
export const DEEP = process.env.MITWACHSEN_DEEP === '1';
/** Wenige Seeds, die zeigen, wie die Welten meist sind: Über sie (und REGRESSION_SEEDS) laufen Eigenschafts-Tests sonst */
export const SAMPLE_SEEDS: readonly number[] = [1, 7, 42, 2026, 123456];
/**
 * Seeds, an denen ein Eigenschafts-Test im tiefen Lauf einmal scheiterte (die Meldung nennt den Seed): Nur anhängen, nie
 * streichen, auch wenn der Fehler behoben ist. Sie laufen in jedem Lauf mit, in jedem Eigenschafts-Test
 */
export const REGRESSION_SEEDS: readonly number[] = [11, 2, 18, 287, 221, 233, 12];

/**
 * Welten mit großen Seeds, in denen der Traktor vor #199 I1 keine Strecke fand (je Ursache eine, Kopf von
 * worlds/wald/mitwachsen-traktor-seeds.test.ts): Dort prüft der Test, dass Pendel und Fahrt der Öffnung von jedem Bett
 * da sind, und mitwachsen-bogen-guard.test.ts fährt sie Bild für Bild ab (die Strecken der Ausweichwege)
 */
export const TRAKTOR_SEEDS: readonly number[] = [
  1401181143, 3428989595, 2275400533, 895800839, 204429183, 3698163125, 691371656,
];

/** Die Seeds `from` bis `to` (beide eingeschlossen) */
export const seedRange = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * `n` feste Seeds aus dem ganzen Bereich, den das Spiel vergibt (`randomSeed`: 32 Bit, gespeichert als `seed >>> 0`),
 * gleichmäßig gestreut (Vielfache des goldenen Schnitts von 2^32): für Eigenschafts-Tests, die nicht nur kleine Seeds
 * sehen sollen
 */
export const wideSeeds = (n: number) => Array.from({ length: n }, (_, i) => Math.imul(i + 1, 0x9e3779b1) >>> 0);

/**
 * Seeds eines Eigenschafts-Tests: im tiefen Lauf alle aus `full`, sonst nur `quick` (sonst SAMPLE_SEEDS); immer dazu
 * REGRESSION_SEEDS, jeder Seed einmal
 */
export function seedsFor(full: readonly number[], quick: readonly number[] = SAMPLE_SEEDS): number[] {
  return [...new Set([...(DEEP ? full : quick), ...REGRESSION_SEEDS])];
}

/**
 * Seeds in Abschnitten zu je `size` (für `it.each`): Jeder Abschnitt ist ein eigener Test, so bleibt auch der tiefe Lauf
 * über tausende Seeds weit unter der Frist (vitest.config.ts). `label` für den Namen des Tests
 */
export function seedChunks(seeds: readonly number[], size: number) {
  return Array.from({ length: Math.ceil(seeds.length / size) }, (_, i) => {
    const part = seeds.slice(i * size, (i + 1) * size);
    const label = part.length > 6 ? `${part[0]} … ${part.at(-1)}` : part.join(', ');
    return { seeds: part, label };
  });
}

/**
 * Felder der Tore, der Welten der Pakete `packs` und ihrer Stege näher als `FAR_CLEAR` an der Stelle weit weg für die
 * Geheimorte (#255 K0, `FERNE`), je Seed eine Meldung; ohne die Welten zu bauen (`kesselPlace`, `stegPlace`). Für
 * mitwachsen-welten-ferne.test.ts (ohne Wüste) und mitwachsen-abstand-ferne.test.ts (mit Wüste). Eine Welt, deren Paket
 * noch keine eigene Welt hat (der Pilzwald bis PZ1 von #298), zählt mit ihrem ganzen Raum (`rooms`: Tor und Raum, die
 * Ellipse um seine Mitte, `roomFrame`) samt Steg
 */
export function farTooNear(
  seeds: readonly number[],
  packs: readonly WorldPack[],
  rooms: readonly (readonly [GateId & PackId, Room])[] = [],
): string[] {
  const out: string[] = [];
  for (const seed of seeds) {
    const cells = [
      ...[...gatePlaces(seed).values()].flatMap((g) => g.cells),
      ...packs.flatMap((p) => [...kesselPlace(seed, p).cells, ...stegPlace(seed, p.gate!)]),
      ...rooms.flatMap(([gate, room]) => [...roomCells(seed, gate, room), ...stegPlace(seed, gate)]),
    ];
    const near = cells.reduce((m, [x, y]) => Math.min(m, ferneGap(x, y)), Infinity);
    if (near < FAR_CLEAR) out.push(`Seed ${seed}: ein Feld nur ${near} von der Stelle weit weg`);
  }
  return out;
}

/**
 * Lage des Raums `room` der Welt hinter dem Tor `gate` im Raster ihres Gangs (`kesselPlace` mit einem Paket, das nur
 * fragt): der Gang samt Lage neben ihm (`Gang.aside`, bei einer Welt, die ausweicht, immer gesetzt) und die Mitte des
 * Raums (u = `side`, t = `centre`). Eine Lage [quer, nach Norden] des Raums liegt bei `at([quer, nach Norden])`. Für die
 * Abdruck-Tests der Welten mit freier Stelle (die Wüste, #217; die Wasserwelt, #235)
 */
export function roomFrame(seed: number, gate: GateId & PackId, room: Room) {
  let got: { gang: Gang; beyond: Beyond } | undefined;
  const probe: WorldPack = {
    id: gate,
    gate,
    place: (_s, gang, beyond) => ((got = { gang, beyond }), { bed: gang.at(0, gang.end), cells: [] }),
  };
  kesselPlace(seed, probe);
  const { gang, beyond } = got!;
  const centre = gang.aside?.centre ?? straightCentre(gang, beyond, room);
  const side = gang.aside?.side ?? 0;
  const at = ([q, n]: readonly [number, number]): Point => gang.at(side + q, centre + n);
  return { gang, centre, side, at };
}

/** Alle Felder des Raums `room` der Welt hinter `gate` (die Ellipse mit seinen Halbachsen um seine Mitte, `roomFrame`) */
export function roomCells(seed: number, gate: GateId & PackId, room: Room): Point[] {
  const { at } = roomFrame(seed, gate, room);
  const out: Point[] = [];
  for (let n = -room.ry; n <= room.ry; n++)
    for (let q = -room.rx; q <= room.rx; q++) if ((q / room.rx) ** 2 + (n / room.ry) ** 2 <= 1) out.push(at([q, n]));
  return out;
}

/**
 * Felder im Land der Welt hinter `gate` (`GatePlace.land`, jedes zweite), gesucht im ganzen Raum `room` samt Steg: im
 * Raster ihres Gangs vom Ende des Gangs bis zum Nordrand des Raums samt Abstand, quer über den Gang und den Raum samt
 * Abstand. So liegt eine freie Stelle im Raum sicher im Suchfeld, auch wenn die Welt neben dem Gang weit draußen liegt
 */
export function roomFields(w: World, gate: GateId & PackId, room: Room): Point[] {
  const land = w.gates.get(gate)!.land!;
  const { gang, centre, side } = roomFrame(w.seed, gate, room);
  const { rx, ry, gap } = room;
  const [u0, u1] = [
    Math.min(-gang.half - gang.wall, side - rx) - gap,
    Math.max(gang.half + gang.wall, side + rx) + gap,
  ];
  const out: Point[] = [];
  for (let t = gang.end + 1; t <= centre + ry + gap; t += 2)
    for (let u = u0; u <= u1; u += 2) {
      const [x, y] = gang.at(u, t);
      if (land(x, y)) out.push([x, y]);
    }
  return out;
}

/**
 * Schritte zu Fuß von `start` zu jedem erreichbaren Feld (Breitensuche bis `limit` Felder), als „x,y“ → Schritte. Ein
 * Bett ist kein Feld zum Stehen: Wer zu einem Bett will, sucht ein Feld daneben (`stepsNear`)
 */
export function walkSteps(world: World, open: readonly GateId[], start: readonly [number, number], limit = 30000) {
  const steps = new Map<string, number>([[`${start[0]},${start[1]}`, 0]]);
  const queue: [number, number][] = [[start[0], start[1]]];
  for (let i = 0; i < queue.length && steps.size < limit; i++) {
    const [x, y] = queue[i]!; // Index statt shift(): shift kopiert die ganze Schlange, bei 30000 Feldern spürbar
    const n = steps.get(`${x},${y}`)! + 1;
    for (const [dx, dy] of Object.values(DIRS)) {
      const k = `${x + dx},${y + dy}`;
      if (steps.has(k) || !canStep(world, open, x, y, x + dx, y + dy)) continue;
      steps.set(k, n);
      queue.push([x + dx, y + dy]);
    }
  }
  return steps;
}

/** Alle Felder, die von `start` aus zu Fuß erreichbar sind (bis `limit` Felder) */
export function reachable(world: World, open: GateId[], start: readonly [number, number], limit = 30000) {
  return [...walkSteps(world, open, start, limit).keys()].map((k) => k.split(',').map(Number) as [number, number]);
}

/**
 * Wenigste Schritte von `start` bis gleich neben `goal` (oder auf es), `undefined` ohne Weg (bis `limit` Felder): etwa vom
 * Ende eines Gangs zum Bett seiner Welt
 */
export function stepsNear(
  world: World,
  open: readonly GateId[],
  start: readonly [number, number],
  goal: readonly [number, number],
  limit = 30000,
): number | undefined {
  let best: number | undefined;
  for (const [k, n] of walkSteps(world, open, start, limit)) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    if (Math.abs(x - goal[0]) + Math.abs(y - goal[1]) <= 1 && (best === undefined || n < best)) best = n;
  }
  return best;
}

const bare = new Map<number, World>();
/**
 * Die Welt eines Seeds ohne Pakete, wie im Spiel, solange kein Paket geladen ist; je Seed einmal gebaut. Nur für Tests,
 * die sie lesen (auch `attach` lässt sie, wie sie ist); wer sie für einen Vergleich frisch braucht, baut selbst
 */
export function bareOf(seed: number): World {
  return recent(bare, seed, () => createWorld(seed, []));
}

/**
 * Gebaute Welten vergessen (`worldOf`, `bareOf`) bis auf die `keep` zuletzt gebrauchten je Sorte: Der tiefe Lauf teilt
 * die Module eines Workers über alle seine Dateien (`isolate` in vitest.config.ts) und ruft dies nach jeder Datei
 * (test-deep-setup.ts). Ganz ohne Vergessen wüchse der Speicher; was bleibt, baut die nächste Datei derselben Welt nicht
 * noch einmal (die Dateien laufen nach Ordnern sortiert, also die einer Welt nacheinander)
 */
export function forgetWorlds(keep = 0): void {
  for (const cache of [worlds, bare] as Map<unknown, World>[])
    for (const key of [...cache.keys()].slice(0, Math.max(0, cache.size - keep))) cache.delete(key);
}

/** FNV-1a über einen Text, als Hex */
function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** So weit reicht der Blick des Fingerabdrucks in jede Richtung (Felder): Lichtung, Felsring, Gänge und Welten dahinter */
const REACH = 320;

/**
 * Die feinen Stücke im Abdruck auf ein Millionstel Feld gerundet: Ihre Ecken kommen aus `Math.sin`, `Math.cos` und
 * Schnitten mit Feldkanten, deren letzte Stelle je nach Prozessor (x86 in der Pipeline, ARM im Container) abweicht;
 * ungerundet hinge der Abdruck an der Maschine (#188 F2)
 */
function finePrint(v: unknown): unknown {
  return JSON.parse(
    JSON.stringify(v, (_k: string, n: unknown) =>
      typeof n === 'number' && !Number.isInteger(n) ? Math.round(n * 1e6) / 1e6 || 0 : n,
    ),
  );
}

/**
 * Fingerabdruck einer Welt (Abdruck-Tests der Schalter: mitwachsen-wolken-live.test.ts, mitwachsen-lava-live.test.ts):
 * alle Felder im Quadrat `REACH` um die Mitte, dazu Wohnorte, Steine,
 * Portale und Betten (seit der Freischaltung der Lava-Welt, Aufgabe 12 von #96, auch ihr Bett; seit der Freischaltung der
 * Wald-Welt, Aufgabe 12 von #147, auch das Waldbett). `fine: false`: ohne die feinen Stücke der Gleise (`Rail.fine`,
 * `Lane.fine`): Bleibt dieser Abdruck, hat sich an der Welt selbst (Felder, Höhen, Dinge) nichts geändert, nur daran, wie
 * die Gleise gezeichnet werden (#188 F2)
 */
export function printOf(world: World, { fine = true }: { fine?: boolean } = {}): string {
  const rows: string[] = [];
  const drop = (k: string, v: unknown): unknown => (k === 'fine' ? (fine ? finePrint(v) : undefined) : v);
  for (let y = -REACH; y <= REACH; y++) {
    let row = '';
    for (let x = -REACH; x <= REACH; x++) row += JSON.stringify(world.cell(x, y), drop);
    rows.push(fnv(row));
  }
  const homes = (['lichtung', 'eis', 'hoehle', 'wolken', 'lava', 'wald'] as const).map((r) =>
    JSON.stringify(world.homes[r]),
  );
  const extra = [
    [...world.spawns].sort(),
    [...world.stones].sort(),
    [...world.portals].sort(),
    [...world.waystones].sort(),
    world.worlds,
    homes,
  ].map((x) => JSON.stringify(x));
  return fnv([...rows, ...extra].join('|'));
}

/**
 * Wie lange die Fahr-Engine eine Strecke fährt (für Tests der Welt-Pakete, die die Fahr-Engine nicht importieren dürfen,
 * #175 D6): `rideTicks` (Grunddauer aus der sichtbaren Länge `RideRoute.seen`) und `emptyTicks` (samt sanftem An- und
 * Abfahren und dem Langsamer in engen Kurven)
 */
export { emptyTicks, rideTicks } from './worlds/fahrt/mitwachsen-ride-pace';

/**
 * Felder, die sich zwischen zwei Welten im Umkreis `r` um `at` unterscheiden, sortiert (für die Tests der Türen: was die
 * Tür eines Geheimorts draußen ändert; #255 X2b Review, vorher in jedem *-live-Test eine Kopie)
 */
export function changedCells(a: World, b: World, at: readonly [number, number], r: number): string[] {
  const out: string[] = [];
  for (let y = at[1] - r; y <= at[1] + r; y++)
    for (let x = at[0] - r; x <= at[0] + r; x++)
      if (JSON.stringify(a.cell(x, y)) !== JSON.stringify(b.cell(x, y))) out.push(`${x},${y}`);
  return out.sort();
}
