// See-Probe der Wasserwelt (#235 W0, Plan docs/games/wasserwelt.md, „Bildrate“): Läuft ein großer See flüssig, bevor
// W1 ihn baut und W3 ihn schimmern lässt (Konzept: „Läuft ein großer See flüssig auf Jonas' Tablet? Das wurde nie
// gemessen“, #189)? Platzhalter in der geplanten Größe, gezeichnet als Körper (`View2D.bodies`, wie die Probe der
// Sturmglocke der Wüste, #217 Aufgabe 0) rund um die Figur: der See als Ellipse 26 × 20 Felder (Halbachsen, 1 623 Felder,
// ein Drittel der Fläche 36 × 42, Konzept „Größe und Lage“), je Reihe ein flacher Streifen Wasser (so liegt jede Reihe
// in 2D an ihrem Platz, in 3D wie ein Stück Gelände). Die Figur steht darin wie auf einem Steg weit im See: Das ganze
// Bild ist Wasser, unten das Südufer (der schwerste Fall: über dem See, vom Steg, aus dem Glasbodenboot). Mit `glanz` dazu, was W3 plant: Glanzlichter, die auf dem Wasser
// aufblitzen und verlöschen (je eines auf etwa 27 Feldern See), und Schaum am Ufer (ein Fleck auf jedem dritten Feld des
// Ufers), beides in festen Stufen mit eigener Phase je Stelle (nichts im Gleichschritt, keine Töne). Bei reduzierter
// Bewegung und „Kamera bewegen: aus“ steht es still. Nur mit dem Entwickler-Schalter `?entwickler=wasser&probe=see|glanz`
// (`probeOf`): Das Paket der Wasserwelt holt das Spiel für das Kind nie (`WASSER_LIVE` aus, das Muscheltor hat keinen
// Schlüssel), und ohne `probe` liefert es nichts. Gemessen mit `node scripts/measure-wasser.ts` (nach dem Build). Farben
// aus dem Kern (`GAME_COLORS.water`, `waterLight`), Schaum und Glanz weiß; W1 und W3 ersetzen die Probe durch den echten
// See.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { Part } from '../../../../lib/games/front';
import { GAME_COLORS } from '../../../../data/games/mitwachsen';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';

/** Was die Probe zeichnet: nur den See, oder den See mit Glanz und Schaum (W3) */
export type WasserProbe = { glanz: boolean };
/** Name des Parameters neben `?entwickler=wasser` */
export const PROBE_PARAM = 'probe';

/** Was `&probe=` verlangt (`see` oder `glanz`); ohne Wasserwelt im Entwickler-Schalter oder ohne Wert nichts */
export function probeOf(search: string): WasserProbe | null {
  const q = new URLSearchParams(search);
  if (!(q.get('entwickler') ?? '').split(',').includes('wasser')) return null;
  const v = q.get(PROBE_PARAM);
  if (v === 'see') return { glanz: false };
  if (v === 'glanz') return { glanz: true };
  return null;
}

/**
 * Maße des Sees: Halbachsen `rx` × `ry`, seine Mitte `ahead` Felder vor (nördlich) der Figur: Sie steht im See, das Bild
 * ist voll Wasser, das Südufer liegt unten im Bild (die Ansicht zeigt nach Norden nur etwa 7 Reihen; mit der Mitte weiter
 * vorn sähe man vom See nur einen Streifen).
 * Glanz: ein Licht auf `per` Feldern See, `stages` Stufen zu `stepMs`; Schaum auf jedem `foamEvery`-ten Feld des Ufers
 */
export const SEE = { rx: 26, ry: 20, ahead: 8, per: 27, stages: 8, stepMs: 240, foamEvery: 3, foamStages: 6 } as const;

/** Farben der Probe: Wasser und helles Wasser aus dem Kern, Glanz und Schaum weiß */
const C = { tief: GAME_COLORS.water, hell: GAME_COLORS.waterLight, weiss: '#ffffff' } as const;

/** Halbe Breite der Reihe `dy` (−`ry` … `ry`) des Sees, in Feldern (0: die Reihe gehört nicht dazu) */
export const halfRow = (dy: number) =>
  Math.abs(dy) >= SEE.ry ? 0 : Math.floor(SEE.rx * Math.sqrt(1 - (dy / SEE.ry) ** 2));

/** Alle Felder des Sees relativ zu seiner Mitte, Reihe für Reihe */
export function lakeCells(): [number, number][] {
  const out: [number, number][] = [];
  for (let dy = -SEE.ry; dy <= SEE.ry; dy++)
    for (let dx = -halfRow(dy); dx <= halfRow(dy); dx++) if (halfRow(dy)) out.push([dx, dy]);
  return out;
}

/** Felder am Ufer: im See, aber mit einem Nachbarn außerhalb */
export function shoreCells(): [number, number][] {
  const inLake = (dx: number, dy: number) => halfRow(dy) > 0 && Math.abs(dx) <= halfRow(dy);
  return lakeCells().filter(([dx, dy]) =>
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([a, b]) => !inLake(dx + a!, dy + b!)),
  );
}

/** Ein fester Wert 0 … 1 je Stelle (ohne `Math.random`: in jeder Welt und jedem Bild gleich) */
const hash = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Ein flacher Streifen Wasser, `half` Felder zu jeder Seite: eine Reihe des Sees */
export const rowParts = (half: number, dy: number): Part[] => [
  [-0.5, -half - 0.5, 0, 1, 2 * half + 1, 0.08, dy % 2 ? C.tief : C.hell],
];

/** Ein Glanzlicht in Stufe `stage`: wächst auf, blitzt, verlöscht (in der Hälfte der Stufen unsichtbar klein) */
export function glanzParts(stage: number): Part[] {
  const k = Math.max(0, Math.sin((stage / SEE.stages) * Math.PI * 2)); // 0 … 1 … 0, dann Pause
  const w = 0.15 + 0.6 * k;
  return [[-w / 2, -w * 1.5, 0.08, w, w * 3, 0.04, C.weiss]];
}

/** Ein Fleck Schaum in Stufe `stage`: läuft ein Stück auf und zieht sich zurück */
export function schaumParts(stage: number): Part[] {
  const k = (1 - Math.cos((stage / SEE.foamStages) * Math.PI * 2)) / 2;
  return [
    [-0.4 - 0.2 * k, -0.6, 0.08, 0.8 + 0.4 * k, 1.2, 0.05, C.weiss],
    [-0.2, -0.3 - 0.2 * k, 0.12, 0.4, 0.6 + 0.4 * k, 0.04, C.hell],
  ];
}

/** Stufe der Bewegung zur Zeit `now` (ms), mit eigener Phase `phase`; bei reduzierter Bewegung oder `calm` still */
const stageAt = (now: number, stepMs: number, stages: number, phase: number, still: boolean) =>
  still ? 0 : (Math.floor(now / stepMs) + phase) % stages;

/** Körper der Probe rund um die Figur (x, y): leer ohne `probe` */
export function probeBodies(probe: WasserProbe | null, x: number, y: number, at: RideAt): RideBody[] {
  if (!probe) return [];
  const [cx, cy] = [Math.round(x), Math.round(y) - SEE.ahead];
  const flat = (id: string, key: string, px: number, py: number, parts: Part[]): RideBody => ({
    id,
    key,
    x: px,
    y: py,
    z: 1,
    dir: 's',
    parts,
    foot: 0,
    flat: true,
  });
  const out: RideBody[] = [];
  for (let dy = -SEE.ry; dy <= SEE.ry; dy++) {
    const half = halfRow(dy);
    if (half)
      out.push(flat(`wasser:probe:see:${dy}`, `wasser:probe:see:${half}:${dy % 2}`, cx, cy + dy, rowParts(half, dy)));
  }
  if (!probe.glanz) return out;
  const still = at.reduced || !!at.calm;
  const cells = lakeCells();
  const count = Math.round(cells.length / SEE.per);
  for (let i = 0; i < count; i++) {
    const [dx, dy] = cells[Math.floor(hash(i) * cells.length)]!;
    const s = stageAt(at.now, SEE.stepMs, SEE.stages, Math.floor(hash(i + 101) * SEE.stages), still);
    out.push(flat(`wasser:probe:glanz:${i}`, `wasser:probe:glanz:${s}`, cx + dx, cy + dy, glanzParts(s)));
  }
  shoreCells()
    .filter((_, i) => i % SEE.foamEvery === 0)
    .forEach(([dx, dy], i) => {
      const s = stageAt(at.now, SEE.stepMs, SEE.foamStages, i % SEE.foamStages, still);
      out.push(flat(`wasser:probe:schaum:${i}`, `wasser:probe:schaum:${s}`, cx + dx, cy + dy, schaumParts(s)));
    });
  return out;
}
