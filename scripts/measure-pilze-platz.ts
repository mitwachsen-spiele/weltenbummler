// Messung (kein Gate): Was verschiebt der Pilzwald mit Schalter? (#298 PZ0, Plan docs/games/pilzwelt.md, „Gemessen: was
// der Pilzwald mit Schalter verschiebt“). Je Seed die ganze Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2,
// Wolken-, Lava-, Wald-, Wüsten- und Wasserwelt samt Paketen, wie `CHILD` in mitwachsen-pilz-live.test.ts) einmal ohne und
// einmal mit dem Blick hinein (`tryLive('pilze')`; das Paket des Pilzwalds hat bis PZ1 keine Welt, hinter dem Pilztor
// liegt dann nur sein Platz `PILZE_ROOM`). Verglichen: die Betten aller Gegenden, die Felder um die Mitte der Lichtung
// (± 70), der Weg zu Fuß vom Ende des Höhlengangs bis neben das Höhlenbett (`stepsNear` in test-worlds.ts), Felder
// anderer Welten im Land des Pilzwalds (wie `clashes` im Test), die Lage (gerade hinter dem Gang oder daneben) und die
// Länge des Wegs vom Ende des Gangs bis zum Südrand des Pilzwalls (geradeaus, quer, wieder geradeaus wie `stegOf` in
// mitwachsen-behind.ts). Muster: scripts/measure-wasser-platz.ts (#235 W0), mit demselben Werkzeug
// (scripts/measure-platz-kit.ts).
// Aufruf: `node scripts/measure-pilze-platz.ts` (Seeds 1 bis 900 in Teilen zu je 150, je Teil ein frischer Prozess);
// `FROM=1 TO=50` für einen Teil. Mit `ROWS=<datei>` schreibt ein Teil seine Zeilen als JSON in die Datei, statt die
// Tabelle zu drucken; `MERGE=<datei>,<datei>,…` druckt die Tabelle aus solchen Dateien (so lässt sich die Messung in
// Stücken laufen). Ergebnis als Tabelle in Markdown für den Plan. Die Quellen lädt Vite (`runnerImport`), wie Vitest.
import { readFileSync, writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';
import { chunksOf, changed, child, de, gangEnd, median, steps } from './measure-platz-kit.ts';

type Row = {
  seed: number;
  moved: string[]; // Gegenden, deren Bett sich verschiebt (ohne `pilze`)
  grotte: number; // so weit rückt das Höhlenbett (Felder quer plus längs)
  walk: [number | undefined, number | undefined]; // Schritte vom Gang zum Höhlenbett ohne und mit Schalter
  lichtung: number; // Felder um die Mitte der Lichtung, die anders sind
  clashes: number; // Felder anderer Welten im Land des Pilzwalds (jedes zweite gezählt)
  touches: boolean; // keine Lage fern der früheren Welten (`Aside.touches`)
  side: boolean; // neben dem Gang statt gerade dahinter
  weg: number; // Felder vom Ende des Gangs bis zum Südrand des Pilzwalls (geradeaus, quer, geradeaus wie `stegOf`)
};

async function scan(from: number, to: number) {
  const { tryLive } = await import('../src/data/games/mitwachsen-live');
  const { PILZE, PILZE_ROOM } = await import('../src/data/games/worlds/pilze/mitwachsen-pilze');
  const { createWorld } = await import('../src/scripts/games/mitwachsen-world');
  const tw = await import('../src/scripts/games/test-worlds');
  type World = ReturnType<typeof createWorld>;
  const CHILD = [...tw.PACKS, tw.BAHN_PACK, tw.WOLKEN_PACK, tw.LAVA_PACK, tw.WALD_PACK, tw.SAND_PACK, tw.WASSER_PACK];
  const OPEN = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'] as const;
  const south = PILZE.centre[1] - PILZE.shape.ry - PILZE.rim.south;
  const walk = (w: World) => tw.stepsNear(w, [...OPEN], gangEnd(w), w.homes.hoehle.bed, 60_000);

  const rows: Row[] = [];
  const started = Date.now();
  for (let seed = from; seed <= to; seed++) {
    const off = createWorld(seed, CHILD, tw.BUILT);
    const offWalk = walk(off);
    tryLive('pilze');
    const on = createWorld(seed, CHILD, tw.BUILT);
    const frame = tw.roomFrame(seed, 'pilze', PILZE_ROOM);
    const fields = tw.roomFields(on, 'pilze', PILZE_ROOM);
    const moved = Object.keys(off.homes).filter(
      (r) => r !== 'pilze' && String(on.homes[r as 'hoehle'].bed) !== String(off.homes[r as 'hoehle'].bed),
    );
    const [a, b] = [off.homes.hoehle.bed, on.homes.hoehle.bed];
    rows.push({
      seed,
      moved,
      grotte: Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]),
      walk: [offWalk, moved.includes('hoehle') ? walk(on) : offWalk],
      lichtung: changed(off, on, off.homes.lichtung.bed),
      clashes: fields.filter(([x, y]) => on.realm(x, y) !== 'lichtung' && on.realm(x, y) !== 'pilze').length,
      touches: !!frame.gang.aside?.touches,
      side: (frame.gang.aside?.side ?? 0) !== 0,
      weg: frame.centre + south - frame.gang.end + Math.abs(frame.side),
    });
    tryLive('pilze', false);
    if (seed % 50 === 0) console.error(`Seed ${seed}, ${Math.round((Date.now() - started) / 1000)} s`);
  }
  return rows;
}

function table(r: Row[]) {
  const n = r.length;
  const grotte = r.filter((x) => x.moved.includes('hoehle'));
  const others = r.filter((x) => x.moved.some((m) => m !== 'hoehle'));
  const far = [...grotte].sort((a, b) => b.grotte - a.grotte).slice(0, 4);
  const lich = r.filter((x) => x.lichtung > 0);
  const any = r.filter((x) => x.moved.length > 0 || x.lichtung > 0);
  const noPlace = r.filter((x) => x.touches || x.clashes > 0);
  const noWalk = grotte.filter((x) => x.walk[1] == null);
  const side = r.filter((x) => x.side).length;
  const weg = r.map((x) => x.weg);
  const list = (xs: Row[], f: (x: Row) => string) => (xs.length ? ': ' + xs.map(f).join(', ') : '');
  return [
    `| Was | Seeds ${r[0]?.seed ?? 0} bis ${r.at(-1)?.seed ?? 0} |`,
    '| --- | --- |',
    `| Betten anderer Gegenden als der Grotte | ${others.length} von ${n}${list(others, (x) => `${x.seed} (${x.moved.join(', ')})`)} |`,
    `| Grotte (Höhlenbett, Felder quer plus längs) | ${grotte.length} von ${n}${list(grotte, (x) => String(x.seed))}${grotte.length ? `; im Median um ${de(median(grotte.map((x) => x.grotte)))} Felder; am weitesten ${far.map((x) => `${x.seed} (${x.grotte})`).join(', ')}` : ''} |`,
    `| Weg vom Gang bis neben das Höhlenbett (Schritte, ohne → mit Schalter) | ${grotte.map((x) => `${x.seed}: ${steps(x.walk[0])} → ${steps(x.walk[1])}`).join(', ') || '–'} |`,
    `| **Grotte ohne Weg zu Fuß** | ${noWalk.length} von ${n}${list(noWalk, (x) => String(x.seed))} |`,
    `| Felder um die Mitte der Lichtung (± 70), Zahl der Felder | ${lich.length} von ${n}${list(lich, (x) => `${x.seed} (${x.lichtung})`)} |`,
    `| Irgendetwas davon anders | ${any.length} von ${n} |`,
    `| **Fälle ohne Platz** (\`Aside.touches\` oder Felder anderer Welten im Land, jedes zweite gezählt) | ${noPlace.length} von ${n}${list(noPlace, (x) => `${x.seed} (${x.clashes}${x.touches ? ', touches' : ''})`)} |`,
    `| Lage | gerade hinter dem Gang in ${n - side}, daneben in ${side} |`,
    `| Weg vom Ende des Gangs bis zum Südrand des Pilzwalls (Felder) | im Median ${de(median(weg))}, länger als 20 in ${weg.filter((s) => s > 20).length}, länger als 40 in ${weg.filter((s) => s > 40).length}, höchstens ${Math.max(...weg)} |`,
  ].join('\n');
}

const [FROM, TO] = [Number(process.env.FROM ?? 1), Number(process.env.TO ?? 900)];

if (process.env.PILZE_PLATZ_SCAN) {
  // im Lauf unter Vite: messen und das Ergebnis zurückgeben
  (globalThis as { pilzePlatz?: Row[] }).pilzePlatz = await scan(FROM, TO);
} else if (process.env.PILZE_PLATZ_CHILD) {
  process.env.PILZE_PLATZ_SCAN = '1';
  await runnerImport(import.meta.filename, { configFile: false, logLevel: 'error' });
  console.log(JSON.stringify((globalThis as { pilzePlatz?: Row[] }).pilzePlatz));
} else if (process.env.MERGE) {
  const rows = process.env.MERGE.split(',').flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Row[]);
  console.log(table(rows.sort((a, b) => a.seed - b.seed)));
} else {
  // je 150 Seeds ein frischer Prozess: Der Speicher eines Laufs über alle 900 wächst zu weit
  const rows: Row[] = [];
  for (const [from, to] of chunksOf(FROM, TO))
    rows.push(
      ...(await child<Row[]>(
        import.meta.filename,
        { PILZE_PLATZ_CHILD: '1', FROM: String(from), TO: String(to) },
        `${from}–${to}`,
      )),
    );
  if (process.env.ROWS) writeFileSync(process.env.ROWS, JSON.stringify(rows));
  else console.log(table(rows));
}
