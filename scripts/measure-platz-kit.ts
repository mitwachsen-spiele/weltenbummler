// Werkzeug der Platz-Messungen (kein Gate): was eine neue Welt mit Schalter verschiebt, gemessen über viele Seeds in
// eigenen Prozessen. Geteilt von scripts/measure-wasser-platz.ts (#235 W0) und scripts/measure-pilze-platz.ts (#298 PZ0):
// Zahlen auf Deutsch, Median, Felder um eine Stelle, die sich ändern, das Ende des Höhlengangs und ein Teil der Seeds in
// einem frischen Prozess. Ein Lauf über alle 900 Seeds in einem Prozess wächst zu weit im Speicher, und der Kern merkt
// sich die Lage neben dem Gang je Lage der Tore und Stand der Schalter (`asides` in mitwachsen-world.ts), nicht je Größe
// des Raums: Varianten mit anderer Größe rechnen darum je in einem eigenen Prozess.
import { spawn } from 'node:child_process';

/** Median einer Liste von Zahlen */
export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
/** Schritte, ohne Weg „kein Weg“ (`undefined` kommt aus dem JSON als `null`) */
export const steps = (n: number | null | undefined) => (n == null ? 'kein Weg' : String(n));
/** Zahl auf Deutsch (Komma) */
export const de = (n: number) => String(n).replace('.', ',');

/** Was die Messungen von einer Welt brauchen: ihre Felder und ihre Tore */
type Cells = { cell(x: number, y: number): unknown };
type Gates = {
  gates: { get(id: 'hoehle'): { mid: readonly number[]; out: readonly number[]; deep: number } | undefined };
};

/** Felder um `c` (± `r`, sonst 70), die in `b` anders sind als in `a` */
export function changed(a: Cells, b: Cells, c: readonly [number, number], r = 70) {
  let n = 0;
  for (let x = c[0] - r; x <= c[0] + r; x++)
    for (let y = c[1] - r; y <= c[1] + r; y++) n += +(JSON.stringify(a.cell(x, y)) !== JSON.stringify(b.cell(x, y)));
  return n;
}

/** Das Ende des Höhlengangs (Mitte des Höhlentors plus `deep` nach außen) */
export function gangEnd(w: Gates): [number, number] {
  const g = w.gates.get('hoehle')!;
  return [g.mid[0]! + g.out[0]! * g.deep, g.mid[1]! + g.out[1]! * g.deep];
}

/** Dieses Skript (`script`) noch einmal in einem eigenen Prozess mit `env`; seine Ausgabe als JSON */
export const child = <T>(script: string, env: Record<string, string>, what: string) =>
  new Promise<T>((done, fail) => {
    const p = spawn(process.execPath, [script], {
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let out = '';
    p.stdout.on('data', (d: Buffer) => (out += d.toString()));
    p.on('exit', (code, signal) =>
      code === 0 ? done(JSON.parse(out) as T) : fail(new Error(`${what}: ${code ?? signal}`)),
    );
  });

/** Die Seeds `from` … `to` in Teilen zu je `size` (je Teil ein frischer Prozess) */
export const chunksOf = (from: number, to: number, size = 150) =>
  Array.from({ length: Math.ceil((to - from + 1) / size) }, (_, i) => {
    const a = from + i * size;
    return [a, Math.min(to, a + size - 1)] as const;
  });
