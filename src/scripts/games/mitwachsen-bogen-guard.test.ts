// Guard „Alle Fahrzeuge so natürlich wie der Traktor“ (#175 Aufgabe D1, Entscheidung des Vaters vom 13.12.2026): Jedes
// Fahrzeug, Flugzeug und Reittier, mit dem die Figur reist (jede `RideId` aus data/games/mitwachsen-rides.ts und jede
// weitere Fahrt oder jeder Flug, `JOURNEYS`), fährt auf dem gemeinsamen Bogen-Modul (src/lib/games/bend.ts: Die Strecke
// ist dort mit ihrem Bogen aus `roundPath` eingetragen, `bendFor`) und fährt natürlich: Bild für Bild abgetastet, wie
// die Fahr-Engine fährt (`speedOf`, `stepAt`, sanft an und ab, langsam in Kurven), kein Knick (kein 90°-Haken), der
// Bogen nirgends enger als `MIN_RADIUS`, je Bild höchstens `MAX_TURN` Drehung und kein Sprung; hat es eine sichtbare
// Spur (Seil, Gleis, Rinne), liegt sie auf dem gefahrenen Bogen (`TRACKS`). Seit D7 ohne Ausnahmen: Jede Fahrt muss
// den Nachweis bringen, eine neue `RideId` (sie kommt aus `RIDES` von selbst dazu) oder Fahrt ohne ihn lässt den Guard
// scheitern (geprüft mit einer erfundenen `RideId`), ebenso jede Datei, die eine Strecke baut, ohne sie einzutragen.
// Runde Spuren (#188 F3, Wunsch des Vaters vom 14.12.2026): Jede sichtbare Spur (`TRACKED`) hält ihren Mindesthalbmesser
// (`ROUND`, begründet `ROUND_NARROW`; die Liste der noch nicht runden Spuren aus #197 gibt es seit #197 H3 nicht mehr,
// keine Spur liegt unter `ROUND_NARROW`), und ihre gezeichneten
// Feinteile (`PARTS`) liegen in Bögen nicht im Raster; jede Quelldatei unter src/scripts/games, src/data/games und
// src/lib/games, die Feinteile baut oder auf einem Bogen zeichnet, nennt ihre Spur (`TRACK_FILES`) und setzt nichts ins
// Raster. Geprüft mit erfundenen Spuren (eng, im Raster, ohne Feinteile) und erfundenen Quellen.
// Ganze Welten mit allen Paketen: Stichprobe und Regressions-Seeds, im tiefen Lauf Seeds 1–20; dazu der Traktor in den
// Welten aus `TRAKTOR_SEEDS` (seine Ausweichwege aus #199 I1).
// Im Bild (#210 J1, Beobachtung des Vaters vom 19.12.2026: der Zug fuhr Stück für Stück in Bahnhof Fledermaus, obwohl
// die Einfahrt hier grün war): Jede Fahrt fährt zusätzlich mit der echten Fahr-Engine, mit und ohne Tier auf der Strecke,
// und wird gelesen, wie die Spielseite sie zeichnet (glatte Uhr, `ridePos`, 60 Bilder je s, späte Takte): kein Halt vor
// einem Tier, das beiseite kann, kein Stillstand mitten in der Fahrt, kein Ruck im Tempo, die Einfahrt kurz (`PICTURE_SEEDS`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Fahren auf dem Bogen“)

// Die Maschinerie liegt in test-bogen-guard.ts; der Sandsegler (#217 Aufgabe 9) fährt in mitwachsen-bogen-guard-segler.test.ts
// (eigene Datei, eigener Teil des tiefen Laufs: mit ihm brauchte diese Datei am Stück bis 453 s von 8 min), das
// Muschelboot (#235 W10b) samt seinem Bild in mitwachsen-bogen-guard-muschelboot.test.ts (#331)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ROUND, ROUND_NARROW, bendFor, liftBend, rememberBend, tightest } from '../../lib/games/bend';
import { roundPath, type Curve } from '../../lib/games/curve';
import { RIDES, type RideId } from '../../data/games/mitwachsen-rides';
import type { RideRoute, Vehicle } from './mitwachsen-rider';
import type { Box } from './mitwachsen-view';
import { TRAKTOR_SEEDS } from './test-worlds';
import { HALT_EASE, SEAT as FUNKEL_SEAT } from './worlds/grube/mitwachsen-funkel';
import { PLAN_LAY } from './worlds/hoehle/mitwachsen-lane';
import { GROTTE } from '../../data/games/worlds/hoehle/mitwachsen-grotte';
import { tryLive } from '../../data/games/mitwachsen-live';
import {
  boxPiece,
  BUILDS,
  cellProblems,
  gridOf,
  JOURNEYS,
  NARROW,
  NO_TRACK,
  PARTS,
  PICTURE_SEEDS,
  picturesOf,
  problemsOf,
  RADII,
  rideJourneys,
  roundOf,
  roundProblems,
  SEEDS,
  sourceProblems,
  sources,
  STATE,
  TRACK_DIRS,
  TRACK_FILES,
  TRACKED,
  TRACKS,
  vehicle,
  VEHICLES,
  worldFor,
  type Journey,
} from './test-bogen-guard';

/**
 * Die Fahrten des Sandseglers: auf dem Bogen in mitwachsen-bogen-guard-segler.test.ts, im Bild hier in eigenen Tests;
 * die des Muschelboots (#235 W10b): auf dem Bogen und im Bild in mitwachsen-bogen-guard-muschelboot.test.ts (#331)
 */
const SEGLER: ReadonlySet<string> = new Set(['segler', 'segler-tor']);
const BOOT: ReadonlySet<string> = new Set(['muschelboot', 'muschelboot-tor']);
/**
 * Schnirkels Fahrt der Öffnung von acht Betten (#298 PZ11): auf dem Bogen und im Bild in
 * mitwachsen-bogen-guard-schnirkel.test.ts (wie beim Muschelboot); ihr Pendel fährt hier mit allen
 */
const SCHNIRKEL_TOR: ReadonlySet<string> = new Set(['schnirkel-tor']);
/** Alle übrigen Fahrten: ihre Strecken baut je Seed der Test „jede Fahrt fährt auf dem Bogen“, das Bild nutzt sie mit */
const REST = JOURNEYS.filter((j) => !SEGLER.has(j.id) && !BOOT.has(j.id) && !SCHNIRKEL_TOR.has(j.id));

// die Wüste, die Wasserwelt (#235 W7: die Muschelrutsche braucht ihre Welt) und der Pilzwald (#298 PZ8: die
// Hutrutsche) mit Schalter
beforeAll(() => (tryLive('sand'), tryLive('wasser'), tryLive('pilze')));
afterAll(() => (tryLive('sand', false), tryLive('wasser', false), tryLive('pilze', false)));

describe('Guard: alle Fahrten auf dem gemeinsamen Bogen-Modul', () => {
  it('jede RideId hat ein Fahrzeug in den Paketen, und jedes Fahrzeug eine RideId', () => {
    expect(VEHICLES.map((v) => v.spec.id).sort()).toEqual(RIDES.map((r) => r.id).sort());
  });

  it('jede RideId ist eine Fahrt des Guards, jede Fahrt mit sichtbarer Spur bringt den Nachweis für ihre Spur', () => {
    const known = new Set(JOURNEYS.map((j) => j.id));
    expect(RIDES.map((r) => r.id).filter((id) => !known.has(id))).toEqual([]);
    expect(new Set(JOURNEYS.map((j) => j.id)).size).toBe(JOURNEYS.length);
    expect([...TRACKED].filter((id) => !known.has(id) || !TRACKS[id])).toEqual([]);
    expect(Object.keys(TRACKS).filter((id) => !TRACKED.has(id))).toEqual([]);
    // Sandsegler, Muschelboot und Schnirkels Öffnung prüfen eigene Tests und Dateien (#331, #298 PZ11): genau ihre
    // Fahrten, keine fällt heraus
    const of = (id: RideId) => JOURNEYS.filter((j) => j.vehicle.spec.id === id).map((j) => j.id);
    expect([of('segler'), of('muschelboot'), of('schnirkel')]).toEqual([
      [...SEGLER],
      [...BOOT],
      ['schnirkel', ...SCHNIRKEL_TOR],
    ]);
  });

  it('jede Datei, die eine Strecke baut, trägt sie im Bogen-Modul ein (ohne Ausnahme)', () => {
    const root = join(process.cwd(), 'src/scripts/games');
    const builds = sources(join(root, 'worlds')).map((f) => `worlds/${f}`);
    const found = builds.filter((f) => BUILDS.test(readFileSync(join(root, f), 'utf8')));
    // die Suche findet die Strecken überhaupt (Zug, Grubenbahn, Schlitten, Traktor, Glutballon, …)
    expect(found.length).toBeGreaterThan(10);
    // eingetragen selbst oder über den gemeinsamen Bau einer Rundfahrt mit Halten (`haltLoop`, Dattelbahn und
    // Glasbodenboot, #235 W8) oder eines Karussells (`spinRoute`, Fahrart „drehen am Ort“, #298 PZ9), der sie selbst
    // einträgt
    for (const f of ['mitwachsen-ride-loop.ts', 'mitwachsen-ride-spin.ts'])
      expect(readFileSync(join(root, f), 'utf8')).toContain('rememberBend');
    const bends = (f: string) =>
      /\brememberBend\b|\bhaltLoop\(|\bspinRoute\(/.test(readFileSync(join(root, f), 'utf8'));
    expect(found.filter((f) => !bends(f))).toEqual([]);
  });

  it('jede sichtbare Spur ist rund eingetragen, auch jede künftige: Feinteile, Mindesthalbmesser, Quelldateien', () => {
    expect(Object.keys(PARTS).sort()).toEqual([...TRACKED].sort());
    // Ausnahmen nur für eingetragene Spuren, jede mit Begründung; keine darf enger als `ROUND_NARROW` (#197 H3)
    expect(Object.keys(NARROW).filter((id) => !TRACKED.has(id))).toEqual([]);
    expect(Object.entries(NARROW).filter(([, why]) => !why.trim())).toEqual([]);
    expect([...TRACKED].map(roundOf).filter((r) => r < ROUND_NARROW)).toEqual([]);
    // jede Quelle, die Feinteile baut oder auf einem Bogen zeichnet, nennt ihre Spur, setzt nichts ins Raster, und jede
    // genannte Spur ist eingetragen
    const src = join(process.cwd(), 'src');
    const files = new Map(
      TRACK_DIRS.flatMap((d) => sources(join(src, d)).map((f) => `${d}/${f}`)).map((f) => [
        f,
        readFileSync(join(src, f), 'utf8'),
      ]),
    );
    expect(files.size).toBeGreaterThan(Object.keys(TRACK_FILES).length);
    expect(sourceProblems(files)).toEqual([]);
    expect(
      Object.values(TRACK_FILES)
        .flat()
        .filter((id) => !TRACKED.has(id)),
    ).toEqual([]);
  });

  // ohne Sandsegler und Muschelboot: Pendel und Fahrt der Öffnung prüfen mitwachsen-bogen-guard-segler.test.ts und
  // mitwachsen-bogen-guard-muschelboot.test.ts über dieselben Seeds, Schnirkels Öffnung
  // mitwachsen-bogen-guard-schnirkel.test.ts
  it.each(SEEDS)('Seed %i: jede Fahrt fährt auf dem Bogen und natürlich', (seed) => {
    expect(problemsOf(REST, worldFor(seed), seed)).toEqual([]);
  });

  // Im Bild (#210 J1): die echte Fahr-Engine samt Tieren auf der Strecke, gelesen aus der glatten Uhr wie die Spielseite.
  // Welt und Strecken baut je Seed schon der Test oben (`worldFor` und jede Fahrt merken sie je Welt): Das Bild kostet nur
  // das Abfahren. Bis #331 baute dieser Test die Strecken von Sandsegler und Muschelboot (Wegsuche von jedem Bett) noch
  // einmal und riss mit Seed 7 auf dem Runner mit Abdeckung die Frist (65 s, davon das Bild selbst unter 3 %). Das
  // Muschelboot fährt darum im Bild in mitwachsen-bogen-guard-muschelboot.test.ts, wo seine Strecken schon gebaut sind,
  // der Sandsegler in eigenen Tests hier (in dieser Welt mit dem Schalter der Wasserwelt, wie bisher)
  it.each(PICTURE_SEEDS)(
    'Seed %i: jede Fahrt im Bild ohne Stillstand und Ruck, auch mit Tieren auf der Strecke (#210 J1)',
    (seed) => {
      expect(picturesOf(REST, worldFor(seed), seed)).toEqual([]);
    },
  );
  it.each(PICTURE_SEEDS)(
    'Seed %i: der Sandsegler im Bild ohne Stillstand und Ruck, auch mit Tieren auf der Strecke, Pendel und Öffnung (#210 J1)',
    (seed) => {
      expect(
        picturesOf(
          JOURNEYS.filter((j) => SEGLER.has(j.id)),
          worldFor(seed),
          seed,
        ),
      ).toEqual([]);
    },
  );

  // Die Ausweichwege des Traktors aus #199 I1 (anderer Halt auf der Lichtung, zur Not über Schilf, anderes gerades
  // Stück am Höhlenbett, Hofplatz vor dem Tor) gibt es in den Seeds oben kaum: je Ursache eine Welt, in der sie fahren.
  // Pendel und Öffnung je Seed in zwei Tests wie beim Muschelboot (#300), geprüft wird dasselbe: zusammen brauchte Seed
  // 3698163125 auf dem Runner mit Abdeckung 37 s, über der halben Frist eines Tests (#331; fast nur Welt und Wegsuche,
  // die Fahrt der Öffnung von jedem Bett nutzt das Pendel desselben Seeds aus dem Test davor mit)
  const traktor = JOURNEYS.filter((j) => j.vehicle.spec.id === 'traktor');
  it('der Traktor hat Pendel und Fahrt der Öffnung (#199 I1)', () => {
    expect(traktor.map((j) => j.id)).toEqual(['traktor', 'traktor-tor']);
  });
  it.each(TRAKTOR_SEEDS.flatMap((seed) => traktor.map((j) => [seed, j.id] as const)))(
    'Seed %i: der Traktor fährt auch auf den Ausweichwegen natürlich (%s, #199 I1)',
    (seed, id) => {
      expect(
        problemsOf(
          traktor.filter((j) => j.id === id),
          worldFor(seed),
        ),
      ).toEqual([]);
    },
  );

  it('eine erfundene neue RideId ohne Bogen lässt den Guard scheitern', () => {
    const w = worldFor(SEEDS[0]!);
    const base = vehicle('traktor');
    const real = base.route(w, STATE)!;
    // ein neues Fahrzeug, das Feld für Feld fährt: seine Strecke (eine Kopie, wie sie eine eigene Wegsuche bauen würde)
    // ist nicht im Bogen-Modul eingetragen
    const spec = { ...base.spec, id: 'dummy' as RideId };
    const dummy: Vehicle = { ...base, spec, route: () => ({ ...real }) };
    expect(problemsOf(rideJourneys([dummy]), w)).toEqual(['dummy#0: nicht im Bogen-Modul eingetragen']);
    // ohne Strecke in keiner Welt
    expect(problemsOf(rideJourneys([{ ...dummy, route: () => undefined }]), w)).toEqual(['dummy: keine Strecke']);
    // mit seinen Feldern daneben (nicht Strecke): auch die Felder melden
    const loose = rideJourneys([{ ...dummy, route: () => ({ ...real, on: new Set<string>() }) }]);
    expect(problemsOf(loose, w).some((m) => m.includes('nicht in `on`'))).toBe(true);
    // einen Bogen, der nicht aus roundPath kommt (eine Treppe mit Ecken), nimmt das Bogen-Modul gar nicht an
    const stair: Curve = {
      length: 2,
      at: (s) => ({ x: Math.min(s, 1), y: Math.max(0, s - 1), yaw: s < 1 ? 0 : Math.PI / 2 }),
    };
    expect(() => rememberBend({ ...real }, { curve: stair, arcs: [0, 1, 2] })).toThrow();
    // dieselbe RideId mit ihrer eingetragenen Strecke ist in Ordnung
    expect(problemsOf(rideJourneys([{ ...dummy, route: () => real }]), w)).toEqual([]);
  });

  it('der Guard schlägt an: ohne Eintrag, mit Haken, ruckiger Weg in die Höhe, Kriechen in den Halt, auch unterwegs', () => {
    const w = worldFor(SEEDS[0]!);
    const real = vehicle('traktor').route(w, STATE)!;
    // dieselbe Strecke als neues Objekt: nicht im Bogen-Modul eingetragen (eine neue Fahrt ohne Nachweis)
    const bare: Journey = { id: 'neu', vehicle: vehicle('traktor'), routes: () => [{ ...real }] };
    expect(problemsOf([bare], w)).toEqual(['neu#0: nicht im Bogen-Modul eingetragen']);
    expect(problemsOf([{ ...bare, routes: () => [] }], w)).toEqual(['neu: keine Strecke']);
    // Felder der Fahrt, die nicht Strecke sind, und ein Warteplatz auf der Fahrt (#175 D4)
    const [p0, p1] = [real.path[0]!, real.path[1]!];
    expect(cellProblems('neu', 0, { ...real, on: new Set(), seats: { home: [p1], out: [] } })).toEqual([
      `neu#0: ${real.path.length} Felder der Fahrt nicht in \`on\` (${p0[0]},${p0[1]})`,
      `neu#0: 1 Warteplätze auf der Fahrt (${p1[0]},${p1[1]})`,
    ]);
    expect(cellProblems('neu', 0, real)).toEqual([]);
    // ein rechter Winkel als Bogen eingetragen (aus roundPath mit Halbmesser 0): Haken und Drehung je Bild
    const hook = rememberBend<RideRoute>(
      { ...real, path: real.path.slice(0, 21), seen: undefined, slow: undefined },
      {
        curve: roundPath(
          [
            [0, 0],
            [10, 0],
            [10, 10],
          ],
          0,
        ),
        arcs: Array.from({ length: 21 }, (_, i) => i),
      },
    );
    const bad = problemsOf([{ ...bare, routes: () => [hook] }], w);
    expect(bad.some((m) => m.includes('Haken'))).toBe(true);
    expect(bad.some((m) => m.includes('Drehung'))).toBe(true);
    // ein Weg in die Höhe ohne sanftes Anziehen und zu schnell: zwei Felder, 40 Blöcke hoch, ohne `ease`
    const lift = rememberBend<RideRoute>(
      { ...real, path: [real.path[0]!, real.path[0]!, real.path[0]!], seen: undefined, slow: undefined, ease: 0 },
      liftBend(real.path[0]!, 2, 40),
    );
    // kriecht am Ende lange ohne Kurve in den Halt (#187 E1): eine langsame Stelle am Ziel, ohne sanftes Ankommen
    const n = real.path.length - 1;
    const crawl = rememberBend<RideRoute>(
      { ...real, ease: 0, both: undefined, slow: { at: [n], width: 30, low: [0.02] } },
      bendFor(real)!,
    );
    const crawled = problemsOf([{ ...bare, routes: () => [crawl] }], w);
    expect(crawled.some((m) => m.includes('out: Einfahrt'))).toBe(true);
    expect(crawled.some((m) => m.includes('out: ganze Einfahrt'))).toBe(true);
    expect(problemsOf([{ ...bare, routes: () => [real] }], w).some((m) => m.includes('Einfahrt'))).toBe(false);
    // Aussteigen per Antippen (`off`) kurz vor dem Ende, mit langem Kriechen dorthin (`holdRamp` über 24 statt `ease` 8
    // Felder): Die Fahrt der Figur endet dort, das zählt wie die Einfahrt am Ziel. Auf derselben Strecke ohne Langsamer
    // in den Kurven (`seen`, `slow`): So fährt es davor gleichmäßig, gewöhnlich ist das volle Tempo (Median)
    const at = n - 10;
    const even = rememberBend<RideRoute>({ ...real, seen: undefined, slow: undefined }, bendFor(real)!);
    const off: Journey = { ...bare, routes: () => [even], stops: () => [{ at, d: 24, off: true }] };
    expect(problemsOf([off], w).some((m) => m.includes(`Halt ${at}: Einfahrt `))).toBe(true);
    // sanft wie die Engine (über sein `ease`) an einen Halt unterwegs, danach weiter: in Ordnung, mit `off` ebenso
    const fine: Journey = { ...bare, routes: () => [even], stops: () => [{ at, d: real.ease }] };
    expect(problemsOf([fine], w).filter((m) => m.includes('Einfahrt') || m.includes('hält'))).toEqual([]);
    const fineOff: Journey = { ...fine, stops: () => [{ at, d: real.ease, off: true }] };
    expect(problemsOf([fineOff], w).filter((m) => m.includes('Einfahrt') || m.includes('hält'))).toEqual([]);
    // ein Halt hinter dem Ende wird nie erreicht; eine Fahrt mit Halten unterwegs ohne einen meldet das
    expect(problemsOf([{ ...fine, stops: () => [{ at: n + 5, d: real.ease }] }], w)).toContain(
      `neu#0 out Halt ${n + 5}: hält nicht`,
    );
    expect(problemsOf([{ ...fine, stops: () => [] }], w)).toContain('neu#0: kein Halt unterwegs');
    const jerky = problemsOf([{ ...bare, routes: () => [lift] }], w);
    expect(jerky.some((m) => m.includes('Höhe je Bild'))).toBe(true);
    expect(jerky.some((m) => m.includes('sanftes Anziehen'))).toBe(true);
  });

  it('eine erfundene Spur, eng oder mit Feinteilen im Raster, lässt den Guard scheitern (#188 F3)', () => {
    const w = worldFor(SEEDS[0]!);
    // die Regenbogenrutsche: rund (3,57) und glatt
    const real = vehicle('rutsche').route(w, STATE)!;
    const b = bendFor(real)!;
    const smooth = PARTS.rutsche!(w, real);
    expect(roundProblems('neu', 0, b, ROUND, smooth)).toEqual([]);
    expect(gridOf(b, smooth).curved).toBeGreaterThan(100);
    // dieselben Feinteile ins Raster von einem Achtel gesetzt
    const snap = (v: number) => Math.round(v * 8) / 8;
    const snapped = smooth.map((piece) => piece.map(([x, y]) => [snap(x), snap(y)] as const));
    expect(roundProblems('neu', 0, b, ROUND, snapped)).toEqual([
      expect.stringMatching(/^neu#0: Feinteile im Raster \(\d+ von \d+ Ecken\)$/),
    ]);
    // wie bis #188 F2: je Achtel Feld längs des Bogens ein Quader im Raster (`railTexels`), ohne Band
    const texels: Box[] = [];
    for (let s = 0; s <= b.curve.length; s += 1 / 8) {
      const { x, y } = b.curve.at(s);
      texels.push([snap(x + 0.5 - 1 / 16), snap(y + 0.5 - 1 / 16), 0, 1 / 8, 1 / 8, 0.05, '#000', '#000']);
    }
    expect(roundProblems('neu', 0, b, ROUND, texels.map(boxPiece))).toEqual([
      expect.stringMatching(/^neu#0: Feinteile im Raster/),
    ]);
    // ohne Feinteile
    expect(roundProblems('neu', 0, b, ROUND, [])).toEqual(['neu#0: Spur ohne Feinteile']);
    // eine neue Fahrt mit sichtbarer Spur und rechtem Winkel (aus roundPath mit Halbmesser 0): zu eng, auch im Lauf
    const base = vehicle('traktor').route(w, STATE)!;
    const corner = roundPath(
      [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
      0,
    );
    const hook = rememberBend<RideRoute>(
      { ...base, path: base.path.slice(0, 21), seen: undefined, slow: undefined },
      { curve: corner, arcs: Array.from({ length: 21 }, (_, i) => i) },
    );
    const spur = { parts: () => smooth };
    const bent: Journey = { id: 'neu', vehicle: vehicle('traktor'), routes: () => [hook], spur };
    expect(problemsOf([bent], w).filter((m) => m.includes('Spur mit Halbmesser'))).toEqual([
      expect.stringMatching(/^neu#0: Spur mit Halbmesser 0\.\d\d unter 3$/),
    ]);
    // dieselbe Spur auf dem runden Bogen der Rutsche ist in Ordnung; enger als ihr Mindesthalbmesser nicht
    const round: Journey = { ...bent, vehicle: vehicle('rutsche'), routes: () => [real] };
    expect(problemsOf([round], w).filter((m) => m.includes('Spur'))).toEqual([]);
    expect(problemsOf([{ ...round, spur: { ...spur, least: 4 } }], w)).toContain(
      `neu#0: Spur mit Halbmesser ${tightest(b.curve).toFixed(2)} unter 4`,
    );
  });

  it('eine Quelle, die eine Spur zeichnet, ohne sie einzutragen, oder sie ins Raster setzt, lässt den Guard scheitern', () => {
    // auf die alte Art: einzelne Quader je Achtel Feld längs des Bogens, ohne die Bausteine der Feinteile, unter src/data
    const zaun = 'data/games/worlds/neu/mitwachsen-zaun.ts';
    const old = [
      "import { bendFor } from '../../../../lib/games/bend';",
      '// railTexels gibt es nicht mehr (ein Kommentar zählt nicht)',
      'export function zaunBoxes(r: Route): Box[] {',
      '  const b = bendFor(r)!;',
      '  return steps(b).map(({ x, y }) => [Math.round(x * 8) / 8, Math.round(y * 8) / 8, 0, 1 / 8, 1 / 8, 0.1, C, C]);',
      '}',
    ].join('\n');
    const real = (f: string) => readFileSync(join(process.cwd(), 'src', f), 'utf8');
    const known = new Map([...Object.keys(TRACK_FILES), ...Object.keys(NO_TRACK)].map((f) => [f, real(f)]));
    expect(sourceProblems(known)).toEqual([]);
    expect(sourceProblems(new Map([...known, [zaun, old]]))).toEqual([
      `${zaun}: zeichnet auf einem Bogen, ohne Spur in TRACK_FILES`,
    ]);
    // eingetragen, aber im Raster
    expect(sourceProblems(new Map([...known, [zaun, old]]), { ...TRACK_FILES, [zaun]: ['neu'] })).toEqual([
      `${zaun}: setzt Feinteile ins Raster`,
    ]);
    // mit den Bausteinen der Feinteile, aber nicht eingetragen (unter src/lib)
    const band = "export const zaunSheets = (pts: number[]) => stripSheets(pts, 0.1, 'holz');";
    expect(sourceProblems(new Map([...known, ['lib/games/zaun.ts', band]]))).toEqual([
      'lib/games/zaun.ts: zeichnet auf einem Bogen, ohne Spur in TRACK_FILES',
    ]);
    // eine eingetragene Datei, die wieder `railTexels` ruft
    const rail = 'scripts/games/worlds/bahn/mitwachsen-rail-bend.ts';
    expect(sourceProblems(new Map([...known, [rail, `${real(rail)}\nconst t = railTexels(line);`]]))).toEqual([
      `${rail}: setzt Feinteile ins Raster`,
    ]);
  });

  it('eine Spur, die rund geworden ist, steht nicht mehr bei den Ausnahmen (nach den Seeds des Laufs)', () => {
    // nur, wenn der Lauf alle Seeds gemessen hat (nicht bei `-t` auf einen einzelnen Test)
    const all = (id: string) => SEEDS.every((seed) => RADII.get(id)?.seeds.has(seed));
    const round = (id: string, least: number) => all(id) && RADII.get(id)!.least >= least;
    expect(Object.keys(NARROW).filter((id) => round(id, ROUND))).toEqual([]);
  });

  it('die Grotte plant das Gleis der Grubenbahn, wie das Paket es legt (#197 H3): ab demselben Sitz, fest auf denselben Feldern des Halts', () => {
    const { seat, fixed } = PLAN_LAY;
    const halt = GROTTE.grube.stop.long;
    expect(seat).toBe(FUNKEL_SEAT);
    expect(fixed).toEqual([Math.min(FUNKEL_SEAT - 1, HALT_EASE), Math.max(FUNKEL_SEAT + 1, halt - 1 - HALT_EASE)]);
  });
});
