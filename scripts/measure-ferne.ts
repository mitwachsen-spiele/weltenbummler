// Messung (kein Gate): Rückt eine Welt, wenn die Stelle weit weg (`FERNE`, src/data/games/mitwachsen-geheimorte.ts)
// wächst? (#255 X7a, Plan docs/games/lichternetz.md, „Der Platz weit weg“). Je Seed die Lage der Welt des Kindes, ohne
// sie zu bauen, wie die Abstands-Tests (mitwachsen-abstand-ferne.test.ts): jedes Feld der Tore (`gatePlaces`), jede Welt
// mit eigenem Paket (`kesselPlace`: Eis, Grotte, Wolken, Lava, Wald, Wüste, Wasserwelt, Pilzwald) und ihre Stege
// (`stegPlace`), dazu die Betten der Welten. Daraus je Seed ein Abdruck der Lage (`lage`, FNV-1a über die Felder in ihrer
// Reihe) und die Luft bis zur Stelle (`luft`, der kleinste Abstand eines dieser Felder, `ferneGap`). Ein Lauf vor und
// einer nach der Änderung, verglichen mit `COMPARE`: Gleiche Abdrücke heißen Verschiebung 0.
// Aufruf: `ROWS=<datei> node scripts/measure-ferne.ts` (Seeds 1 bis 900 in Teilen zu je 150, je Teil ein frischer Prozess;
// `FROM=1 TO=50` für einen Teil), dann `COMPARE=<vorher>,<nachher> node scripts/measure-ferne.ts` druckt die Tabelle in
// Markdown für den Plan. Die Quellen lädt Vite (`runnerImport`), wie Vitest; Muster scripts/measure-pilze-platz.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';
import { child, chunksOf } from './measure-platz-kit.ts';

type Row = { seed: number; lage: string; luft: number; welten: number };

/** FNV-1a über einen Text, als Hex (ein kurzer Abdruck) */
function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

async function scan(from: number, to: number): Promise<Row[]> {
  const { ferneGap } = await import('../src/data/games/mitwachsen-geheimorte');
  const { gatePlaces, kesselPlace, stegPlace } = await import('../src/scripts/games/mitwachsen-world');
  const tw = await import('../src/scripts/games/test-worlds');
  const packs = [
    tw.EIS_PACK,
    tw.HOEHLE_PACK,
    tw.WOLKEN_PACK,
    tw.LAVA_PACK,
    tw.WALD_PACK,
    tw.SAND_PACK,
    tw.WASSER_PACK,
    tw.PILZE_PACK,
  ];
  const rows: Row[] = [];
  for (let seed = from; seed <= to; seed++) {
    const parts: string[] = [];
    let luft = Infinity;
    const take = (what: string, cells: readonly (readonly number[])[]) => {
      parts.push(`${what}:${cells.map((k) => k.join(',')).join(';')}`);
      for (const [x, y] of cells) luft = Math.min(luft, ferneGap(x!, y!));
    };
    for (const g of gatePlaces(seed).values()) take(`tor ${g.id}`, g.cells);
    for (const p of packs) {
      const k = kesselPlace(seed, p);
      take(`welt ${p.id}`, k.cells);
      take(`bett ${p.id}`, [k.bed]);
      take(`steg ${p.id}`, stegPlace(seed, p.gate!));
    }
    rows.push({ seed, lage: fnv(parts.join('|')), luft, welten: packs.length });
  }
  return rows;
}

function table(before: readonly Row[], after: readonly Row[]) {
  const was = new Map(before.map((r) => [r.seed, r]));
  const moved = after.filter((r) => was.get(r.seed)?.lage !== r.lage);
  const least = (rows: readonly Row[]) => rows.reduce((a, b) => (b.luft < a.luft ? b : a));
  const [a, b] = [least(before), least(after)];
  return [
    `| Was | Seeds ${after[0]?.seed ?? 0} bis ${after.at(-1)?.seed ?? 0} |`,
    '| --- | --- |',
    `| Seeds verglichen | ${after.length} (je ${after[0]?.welten ?? 0} Welten samt Toren, Stegen und Betten) |`,
    `| **Seeds, in denen etwas rückt** (Abdruck der Lage anders) | ${moved.length}${moved.length ? ': ' + moved.map((r) => r.seed).join(', ') : ''} |`,
    `| Luft bis zur Stelle vorher | mindestens ${a.luft} (Seed ${a.seed}) |`,
    `| Luft bis zur Stelle nachher | mindestens ${b.luft} (Seed ${b.seed}) |`,
  ].join('\n');
}

const [FROM, TO] = [Number(process.env.FROM ?? 1), Number(process.env.TO ?? 900)];

if (process.env.FERNE_SCAN) {
  (globalThis as { ferne?: Row[] }).ferne = await scan(FROM, TO);
} else if (process.env.FERNE_CHILD) {
  process.env.FERNE_SCAN = '1';
  await runnerImport(import.meta.filename, { configFile: false, logLevel: 'error' });
  console.log(JSON.stringify((globalThis as { ferne?: Row[] }).ferne));
} else if (process.env.COMPARE) {
  const [before, after] = process.env.COMPARE.split(',').map((f) => JSON.parse(readFileSync(f, 'utf8')) as Row[]);
  console.log(table(before ?? [], after ?? []));
} else {
  const rows: Row[] = [];
  for (const [from, to] of chunksOf(FROM, TO))
    rows.push(
      ...(await child<Row[]>(
        import.meta.filename,
        { FERNE_CHILD: '1', FROM: String(from), TO: String(to) },
        `${from}–${to}`,
      )),
    );
  if (process.env.ROWS) writeFileSync(process.env.ROWS, JSON.stringify(rows));
  else console.log(rows.map((r) => `${r.seed} ${r.lage} ${r.luft}`).join('\n'));
}
