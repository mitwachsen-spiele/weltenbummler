// Messung (kein Gate): Was verschiebt die Wasserwelt mit Schalter, mit und ohne die freie Fläche für unter Wasser?
// (#235 W0, Plan docs/games/wasserwelt.md, „Gemessen: was die Wasserwelt mit Schalter verschiebt“). Je Seed die ganze
// Welt des Kindes (Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava-, Wald- und Wüstenwelt samt Paketen, wie
// `CHILD` in mitwachsen-wasser-live.test.ts) einmal ohne und einmal mit dem Blick hinein (`tryLive('wasser')`, seit W1
// samt dem Paket der Wasserwelt, das ihren Grundriss baut; im Raum ohne Fläche um `liftOf` gerückt), mit dem
// Raum samt freier Fläche (`WASSER_ROOM`, gebaut) und ohne sie (`WASSER.plain`). Verglichen: die Betten aller Gegenden,
// die Felder um die Mitte der Lichtung (± 70), der Weg zu Fuß vom Ende des Höhlengangs bis neben das Höhlenbett
// (`stepsNear` in test-worlds.ts), Felder früherer Welten im Land der Wasserwelt (wie `clashes` im Test) und die Lage
// (gerade hinter dem Gang oder daneben, Länge des Stegs vom Ende des Gangs bis zum Südrand des Riffs, wie `stegOf` in
// mitwachsen-behind.ts ihn legt: geradeaus, quer, wieder geradeaus).
// Aufruf: `node scripts/measure-wasser-platz.ts` (Seeds 1 bis 900, etwa 40 Minuten); `FROM=1 TO=50` für einen Teil.
// Ergebnis als Tabelle in Markdown für den Plan. Die Quellen lädt Vite (`runnerImport`), wie Vitest sie lädt. Jede
// Variante rechnet in einem eigenen Prozess (beide zugleich): Der Kern merkt sich die Lage neben dem Gang je Lage der
// Tore und Stand der Schalter (`asides` in mitwachsen-world.ts), nicht je Größe des Raums; in einem Prozess bekäme die
// zweite Variante die Lage der ersten.
import { spawn } from 'node:child_process';
import { runnerImport } from 'vite';

type Variant = 'fläche' | 'ohne';
type Row = {
  seed: number;
  moved: string[]; // Gegenden, deren Bett sich verschiebt (ohne `wasser`)
  grotte: number; // so weit rückt das Höhlenbett (Felder quer plus längs)
  walk: [number | undefined, number | undefined]; // Schritte vom Gang zum Höhlenbett ohne und mit Schalter
  lichtung: number; // Felder um die Mitte der Lichtung, die anders sind
  clashes: number; // Felder früherer Welten im Land der Wasserwelt (jedes zweite gezählt)
  touches: boolean; // keine Lage fern der früheren Welten (`Aside.touches`)
  side: boolean; // neben dem Gang statt gerade dahinter
  steg: number; // Felder vom Ende des Gangs bis zum Südrand des Riffs (geradeaus, quer, geradeaus wie `stegOf`)
};

async function scan(v: Variant, from: number, to: number) {
  const { REGIONS } = await import('../src/data/games/mitwachsen');
  const { tryLive } = await import('../src/data/games/mitwachsen-live');
  const { WASSER, WASSER_ROOM } = await import('../src/data/games/worlds/wasser/mitwachsen-wasser');
  const { createWorld } = await import('../src/scripts/games/mitwachsen-world');
  const tw = await import('../src/scripts/games/test-worlds');
  type World = ReturnType<typeof createWorld>;
  const CHILD = [...tw.PACKS, tw.BAHN_PACK, tw.WOLKEN_PACK, tw.LAVA_PACK, tw.WALD_PACK, tw.SAND_PACK];
  const OPEN = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'] as const;
  const region = REGIONS.find((r) => r.id === 'wasser') as { room: { rx: number; ry: number; gap: number } };
  const rooms: Record<Variant, { room: { rx: number; ry: number; gap: number }; south: number }> = {
    fläche: { room: WASSER_ROOM, south: WASSER.centre[1] - WASSER.shape.ry - WASSER.rim.south },
    ohne: {
      room: { rx: WASSER.plain.rx, ry: WASSER.plain.ry, gap: WASSER.gap },
      south: WASSER.plain.centre[1] - WASSER.shape.ry - WASSER.rim.south,
    },
  };
  const gangEnd = (w: World): [number, number] => {
    const g = w.gates.get('hoehle')!;
    return [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
  };
  /** Felder um `c` (± 70), die in `b` anders sind als in `a` */
  const changed = (a: World, b: World, c: readonly [number, number]) => {
    let n = 0;
    for (let x = c[0] - 70; x <= c[0] + 70; x++)
      for (let y = c[1] - 70; y <= c[1] + 70; y++)
        n += +(JSON.stringify(a.cell(x, y)) !== JSON.stringify(b.cell(x, y)));
    return n;
  };
  const walk = (w: World) => tw.stepsNear(w, [...OPEN], gangEnd(w), w.homes.hoehle.bed, 60_000);

  const rows: Row[] = [];
  const started = Date.now();
  for (let seed = from; seed <= to; seed++) {
    const off = createWorld(seed, CHILD, tw.BUILT);
    const offWalk = walk(off);
    const centre = off.homes.lichtung.bed;
    {
      const { room, south } = rooms[v];
      region.room = room;
      tryLive('wasser');
      const on = createWorld(seed, [...CHILD, tw.WASSER_PACK], tw.BUILT);
      const frame = tw.roomFrame(seed, 'wasser', room);
      const fields = tw.roomFields(on, 'wasser', room);
      tryLive('wasser', false);
      const moved = Object.keys(off.homes).filter(
        (r) => r !== 'wasser' && String(on.homes[r as 'hoehle'].bed) !== String(off.homes[r as 'hoehle'].bed),
      );
      const [a, b] = [off.homes.hoehle.bed, on.homes.hoehle.bed];
      rows.push({
        seed,
        moved,
        grotte: Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]),
        walk: [offWalk, moved.includes('hoehle') ? walk(on) : offWalk],
        lichtung: changed(off, on, centre),
        clashes: fields.filter(([x, y]) => on.realm(x, y) !== 'lichtung' && on.realm(x, y) !== 'wasser').length,
        touches: !!frame.gang.aside?.touches,
        side: (frame.gang.aside?.side ?? 0) !== 0,
        steg: frame.centre + south - frame.gang.end + Math.abs(frame.side),
      });
    }
    region.room = WASSER_ROOM;
    if (seed % 50 === 0) console.error(`${v}: Seed ${seed}, ${Math.round((Date.now() - started) / 1000)} s`);
  }
  return rows;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
/** Schritte, ohne Weg „kein Weg“ (`undefined` kommt aus dem JSON als `null`) */
const steps = (n: number | null | undefined) => (n == null ? 'kein Weg' : String(n));
/** Zahl auf Deutsch (Komma) */
const de = (n: number) => String(n).replace('.', ',');

function table(rows: Record<Variant, Row[]>, n: number) {
  const cell = (v: Variant) => {
    const r = rows[v];
    const grotte = r.filter((x) => x.moved.includes('hoehle'));
    const others = r.filter((x) => x.moved.some((m) => m !== 'hoehle'));
    const far = [...grotte].sort((a, b) => b.grotte - a.grotte).slice(0, 4);
    const lich = r.filter((x) => x.lichtung > 0);
    const any = r.filter((x) => x.moved.length > 0 || x.lichtung > 0);
    const noPlace = r.filter((x) => x.touches || x.clashes > 0);
    const side = r.filter((x) => x.side).length;
    const steg = r.map((x) => x.steg);
    return {
      others: `${others.length} von ${n}${others.length ? ': ' + others.map((x) => `${x.seed} (${x.moved.join(', ')})`).join(', ') : ''}`,
      grotte: `${grotte.length} von ${n}: ${grotte.map((x) => x.seed).join(', ')}; im Median um ${de(median(grotte.map((x) => x.grotte)))} Felder; am weitesten ${far.map((x) => `${x.seed} (${x.grotte})`).join(', ')}`,
      walk: grotte.map((x) => `${x.seed}: ${steps(x.walk[0])} → ${steps(x.walk[1])}`).join(', '),
      lichtung: `${lich.length} von ${n}${lich.length ? ': ' + lich.map((x) => `${x.seed} (${x.lichtung})`).join(', ') : ''}`,
      any: `${any.length} von ${n}`,
      noPlace: `${noPlace.length} von ${n}${noPlace.length ? ': ' + noPlace.map((x) => `${x.seed} (${x.clashes})`).join(', ') : ''}`,
      lage: `gerade hinter dem Gang in ${n - side}, daneben in ${side}`,
      steg: `im Median ${de(median(steg))} Felder, länger als 20 in ${steg.filter((s) => s > 20).length}, länger als 40 in ${steg.filter((s) => s > 40).length}, höchstens ${Math.max(...steg)}`,
    };
  };
  const [a, b] = [cell('fläche'), cell('ohne')];
  const line = (what: string, k: keyof typeof a) => `| ${what} | ${a[k]} | ${b[k] === a[k] ? 'gleich' : b[k]} |`;
  return [
    '| Was | mit freier Fläche (48 × 74, gebaut) | ohne freie Fläche (41 × 47) |',
    '| --- | --- | --- |',
    line('Betten anderer Gegenden als der Grotte', 'others'),
    line('Grotte (Höhlenbett, Felder quer plus längs)', 'grotte'),
    line('Weg vom Gang bis neben das Höhlenbett (Schritte, ohne → mit Schalter)', 'walk'),
    line('Felder um die Mitte der Lichtung (± 70), Zahl der Felder', 'lichtung'),
    line('Irgendetwas davon anders', 'any'),
    line('**Fälle ohne Platz** (`Aside.touches` oder Felder früherer Welten im Land, jedes zweite gezählt)', 'noPlace'),
    line('Lage', 'lage'),
    line('Steg vom Ende des Gangs bis zum Südrand des Riffs (Felder)', 'steg'),
  ].join('\n');
}

const [FROM, TO] = [Number(process.env.FROM ?? 1), Number(process.env.TO ?? 900)];
const VARIANT = process.env.WASSER_PLATZ_VARIANT as Variant | undefined;
const CHUNK = 150;

/**
 * Eine Variante für die Seeds `from` … `to` in einem eigenen Prozess messen: dieses Skript mit `WASSER_PLATZ_VARIANT`,
 * Zeilen als JSON
 */
const child = (v: Variant, from: number, to: number) =>
  new Promise<Row[]>((done, fail) => {
    const p = spawn(process.execPath, [import.meta.filename], {
      env: { ...process.env, WASSER_PLATZ_VARIANT: v, FROM: String(from), TO: String(to) },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let out = '';
    p.stdout.on('data', (d: Buffer) => (out += d.toString()));
    p.on('exit', (code, signal) =>
      code === 0 ? done(JSON.parse(out) as Row[]) : fail(new Error(`${v}: ${code ?? signal}`)),
    );
  });

if (process.env.WASSER_PLATZ_SCAN && VARIANT) {
  // im Lauf unter Vite: messen und das Ergebnis zurückgeben
  (globalThis as { wasserPlatz?: Row[] }).wasserPlatz = await scan(VARIANT, FROM, TO);
} else if (VARIANT) {
  process.env.WASSER_PLATZ_SCAN = '1';
  await runnerImport(import.meta.filename, { configFile: false, logLevel: 'error' });
  console.log(JSON.stringify((globalThis as { wasserPlatz?: Row[] }).wasserPlatz));
} else {
  // je 150 Seeds ein frischer Prozess je Variante: Der Speicher eines Laufs über alle 900 wächst zu weit
  const rows: Record<Variant, Row[]> = { fläche: [], ohne: [] };
  for (let from = FROM; from <= TO; from += CHUNK) {
    const to = Math.min(TO, from + CHUNK - 1);
    const [a, b] = await Promise.all([child('fläche', from, to), child('ohne', from, to)]);
    rows.fläche.push(...a);
    rows.ohne.push(...b);
  }
  console.log(table(rows, TO - FROM + 1));
}
