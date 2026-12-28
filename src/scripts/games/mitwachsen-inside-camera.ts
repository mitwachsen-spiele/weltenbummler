// Kamera drinnen – rein, ohne Three.js, nur für Welt-Pakete und den Test-Gang (#234 P6, Architektur-Regel
// `inside-is-for-packs`): wo das Auge ist und wohin es schaut, über die Schulter, in Ich-Sicht und von oben. Aus dem
// Test-Gang (P0, gang/gang-camera.ts nutzt sie von hier) in das neutrale Modul gezogen, damit die Pyramide und später der
// Unterwasser-Teil der Wasserwelt (#235) dieselbe Kamera haben. In den Typen kommt kein bestimmter Ort vor: Die Kamera
// sieht nur ein Gitter aus Feldern (`InsideGrid`, Oberkante je Feld).
//
// Über die Schulter (P1, Spieltest vom 24.12.2026, verbindlich): Die Kamera blickt immer in Blickrichtung der Figur, auch
// an Ecken, in Sackgassen und an Treppenabsätzen. Sie steht genau hinter der Figur und über ihr und weicht nie zur Seite
// aus (im Test-Gang schwenkte sie an Ecken schräg hinter die Figur; Jonas fand dann die Richtung nicht, und die Wand schnitt
// die Figur schräg ab). Fehlt hinten der Platz, geht sie steiler nach oben, direkt hinter und über die Figur, aber nie
// steiler als `SHOULDER.pitch` vom Kopf der Figur aus: Rücken und Körper bleiben zu sehen, Jonas erkennt, wohin sie schaut
// (von ganz oben war sie nur ein Haarschopf). Reicht das nicht, damit die Linie vom Auge zur Figur über jede Wand geht,
// werden die Wand-Felder dazwischen durchsichtig (`cutOf`, höchstens `SHOULDER.cut`; Spieltest: „Wände zwischen Kamera
// und Figur werden durchscheinend oder ausgeblendet“); das Auge steckt dabei nie in einer Wand (`eyeFloor`). So steht nie
// eine sichtbare Wand zwischen Auge und Figur. Der Test-Gang macht keine Wand durchsichtig (`cut: 0`): Dort bleibt es beim
// steilen Blick über die Wand. Etwas weiter weg als im Test-Gang (die Figur füllte dort viel vom Bild).
// Koordinaten wie in Three.js: x nach Osten, y nach oben, z nach Süden; Feld (x, y) hat seine Mitte bei x + 0,5, y + 0,5.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

export type V3 = [number, number, number];
/** Was ein Auge sieht: Lage, Ziel, Blickwinkel (Grad) */
export type InsideView = { eye: V3; look: V3; fov: number };
/** Die drei Ansichten drinnen: über die Schulter (Standard), Ich-Sicht (später als Elternschalter), von oben */
export type InsideViewKind = 'schulter' | 'ich' | 'oben';

/** Ein Feld für die Kamera: Wand (über ihr bleibt Abstand) oder nicht, und seine Oberkante (Boden: Höhe des Bodens) */
export type InsideCell = { readonly wall: boolean; readonly h: number };
/** Felder um die Figur; außerhalb des Bekannten liefert es eine Wand */
export type InsideGrid = (x: number, y: number) => InsideCell;
/** Lage der Figur im Bild: Feld (Mitte ganzzahlig, gleitend), Höhe des Bodens, Blick in Vierteln (0 = Norden, rechts +1) */
export type InsidePose = { x: number; y: number; z: number; quarter: number };

/**
 * Maße über die Schulter (Felder): `back` hinter der Figur, `up` über ihrem Boden, höchstens `cap` hoch (dann rückt sie
 * näher, bis `near`); die Linie zu den Füßen der Figur (`body` über dem Boden: die ganze Figur ist zu
 * sehen, keine Wandkante schneidet sie ab) bleibt `clear` über jeder Oberkante; Ziel `ahead` vor der Figur auf Höhe
 * `aim`; Blickwinkel `fov`
 */
export const SHOULDER = {
  back: 2.8,
  up: 2.15,
  cap: 4.6,
  near: 0.9,
  body: 0.05,
  clear: 0.1,
  ahead: 3,
  aim: 0.9,
  fov: 62,
  /** Kopf der Figur über ihrem Boden: von hier aus misst `pitch` */
  head: 0.9,
  /** höchstens so steil (Grad über der Waagrechten, vom Kopf der Figur zum Auge); lieber nur so steil wie `calm` */
  pitch: 55,
  calm: 40,
  /** so weit bleibt das Auge über der Oberkante einer Wand unter ihm (`eyeFloor`) */
  over: 0.3,
  /** höchstens so viele Wand-Felder zwischen Auge und Figur werden durchsichtig (in Ruhe; beim Glätten kurz mehr) */
  cut: 2,
} as const;
/** So viele Wand-Felder kann die Ansicht drinnen in einem Bild durchsichtig machen (in Ruhe `SHOULDER.cut`, beim Glätten mehr) */
export const CUT_SLOTS = 6;
/** Ziel der Schulter-Kamera, wenn sie steil über der Figur steht: kurz vor ihr, tief (so bleibt die Figur im Bild) */
export const CLOSE_LOOK = { ahead: 1.1, aim: 0.35 } as const;
export const FIRST = { eye: 0.95, back: 0.3, fov: 70, dip: 0.12 } as const;
export const ABOVE = { up: 9, south: 5.5, fov: 40 } as const;
/** Abstand der Proben entlang der Linie nach hinten (Felder) */
const PROBE = 0.05;
/** so nah rückt die Kamera unter einer Decke höchstens heran (Test-Gang; Felder) */
const ROOF_NEAR = 0.3;
/** Schritt beim Heranrücken (Felder) */
const NEARER = 0.1;
/** so weit um das Auge (Felder, waagrecht) steckt keine Wand über ihm */
const EYE_ROOM = 0.2;
const tanOf = (deg: number) => Math.tan((deg * Math.PI) / 180);

/** Blickrichtung (x, z) zu einer Drehung in Vierteln (0 = Norden, 1 = Osten) */
export const forward = (quarter: number): [number, number] => {
  const a = (quarter * Math.PI) / 2;
  return [Math.sin(a), -Math.cos(a)];
};

/** Wie die Schulter-Kamera steht: Abstand hinter der Figur und Höhe über ihrem Boden (Felder) */
export type Shoulder = { back: number; up: number };

/**
 * Wie hoch das Auge `d` Felder hinter der Figur mindestens stehen muss (über ihrem Boden, wenigstens `base`), damit die
 * Linie zu den Füßen der Figur über jede Oberkante dazwischen geht (auch über Boden und Stufen; über einer Wand hinter der
 * Figur steht es dann über ihr)
 */
function needUp(grid: InsideGrid, pose: InsidePose, d: number, base: number): number {
  const [fx, fz] = forward(pose.quarter);
  const mid = SHOULDER.body;
  let up = base;
  for (let s = PROBE; s <= d + 1e-9; s += PROBE) {
    const c = grid(Math.round(pose.x - fx * s), Math.round(pose.y - fz * s));
    const top = c.h + (c.wall ? SHOULDER.clear : 0) - pose.z;
    // das Feld kann schon eine Probe früher beginnen: mit dem kürzeren Abstand rechnen (lieber etwas zu hoch)
    if (top > mid) up = Math.max(up, mid + ((top - mid) * d) / Math.max(PROBE / 2, s - PROBE));
  }
  return up;
}

/**
 * #255 X5b: Kamera-Hinweis eines Körpers, der die Figur ohne Fahrt trägt (`RideBody.cam`, der Sprung im Wolkenschloss):
 * Die Kamera rechnet vom Boden `floor` aus (der gerade Weg von der Kante zum Ziel, nicht der Bogen, der Horizont wippt
 * nicht mit), hebt sich `lift` Felder und zieht `back` Felder zurück. Sie dreht und rollt dabei nie
 */
export type CamHint = { readonly floor: number; readonly lift: number; readonly back: number };
/** So lange (ms) gleitet die Kamera nach dem Hinweis zurück in die gewohnte Lage (Hub-Seite: „in einer halben Sekunde“) */
export const CAM_GLIDE_MS = 500;
/** Wie weit die Kamera gerade gehoben und zurückgezogen ist, von wo sie zurückgleitet und seit wann (ms) */
export type CamGlide = {
  readonly lift: number;
  readonly back: number;
  readonly from: { readonly lift: number; readonly back: number };
  readonly since: number;
};
export const CAM_REST: CamGlide = { lift: 0, back: 0, from: { lift: 0, back: 0 }, since: -Infinity };

/**
 * Ein Bild der gehobenen Kamera: Mit Hinweis steht sie, wie er sagt; ohne gleitet sie in `CAM_GLIDE_MS` sanft (ohne
 * Ruck am Anfang und Ende) in die gewohnte Lage zurück. Bei reduzierter Bewegung hebt sie sich nie
 */
export function glideCam(g: CamGlide, hint: CamHint | undefined, now: number, reduced: boolean): CamGlide {
  if (reduced) return CAM_REST;
  if (hint) return { lift: hint.lift, back: hint.back, from: { lift: hint.lift, back: hint.back }, since: now };
  if (!g.lift && !g.back) return g;
  const t = Math.max(0, Math.min(1, (now - g.since) / CAM_GLIDE_MS));
  const k = 1 - t * t * (3 - 2 * t);
  if (k <= 0) return CAM_REST;
  return { ...g, lift: g.from.lift * k, back: g.from.back * k };
}

/**
 * Die Ansicht über der Schulter (`viewOf` mit `cam`) mit der gehobenen Kamera (`glideCam`) dazu: Nur das Auge steigt und
 * rückt zurück, das Ziel bleibt (so neigt sich der Blick nur ein wenig, er dreht und rollt nie). Zurück nur so weit, wie
 * das Auge dort nicht in einer Wand steckt
 */
export function liftedView(grid: InsideGrid, pose: InsidePose, cam: Shoulder, g: CamGlide): InsideView {
  const view = viewOf(grid, pose, 'schulter', cam);
  if (!g.lift && !g.back) return view;
  const up = cam.up + g.lift;
  const back = eyeFloor(grid, pose, cam.back + g.back) <= up ? g.back : 0;
  const [fx, fz] = forward(pose.quarter);
  const [x, y, z] = view.eye;
  return { ...view, eye: [x - fx * back, y + g.lift, z - fz * back] };
}

/** Was die Schulter-Kamera beachtet: `roof` Höhe einer Decke über dem Boden der Figur (Test-Gang mit Decke), `cut` wie
 * viele Wand-Felder höchstens durchsichtig werden dürfen (0: keine, dann ohne Grenze der Steilheit wie im Test-Gang) */
export type ShoulderOpts = { roof?: number; cut?: number };

/**
 * Boden, von dem aus die Kamera rechnet (#255 X3b Review): die Höhe der Figur `body`, aber nie unter dem Boden ihres Felds.
 * Läge der Körper tiefer, wäre der Boden ringsum höher als ihre Füße, die Linie zu den Füßen ginge durch ihn, und die
 * Kamera rückte dicht und steil über den Kopf (in der Eisgrotte füllte der Kopf das halbe Bild). Die Ursache, die
 * sitzende Figur 0,35 tiefer, gibt es drinnen seit #275 nicht mehr (`restZ` in mitwachsen-tired.ts: drinnen sitzt sie auf
 * dem Boden); das hier bleibt die Absicherung, wenn ein Körper drinnen doch tiefer liegt. Gleitet die Figur über eine
 * Stufe, bleibt es ihre Höhe (die eilt dem Feld voraus)
 */
export function standZ(grid: InsideGrid, body: { readonly x: number; readonly y: number; readonly z: number }): number {
  const c = grid(Math.round(body.x), Math.round(body.y));
  return c.wall ? body.z : Math.max(body.z, c.h);
}

/** Höchste Lage des Auges `d` Felder hinter der Figur: nie steiler als `pitch` (Grad) vom Kopf aus, nie über `cap` */
export const steepest = (d: number, cap: number = SHOULDER.cap, pitch: number = SHOULDER.pitch) =>
  Math.min(cap, SHOULDER.head + tanOf(pitch) * d);

/** Auge `d` hinter der Figur, `up` über ihrem Boden, genau in Blickrichtung */
const eyeAt = (pose: InsidePose, d: number, up: number): V3 => {
  const [fx, fz] = forward(pose.quarter);
  return [pose.x + 0.5 - fx * d, pose.z + up, pose.y + 0.5 - fz * d];
};

/**
 * Wie hoch das Auge `d` hinter der Figur mindestens stehen muss (über ihrem Boden), damit es in keiner Wand steckt: um das
 * Auge herum (`EYE_ROOM`) `over` über jeder Oberkante einer Wand, über einem Boden wenigstens 0,3
 */
export function eyeFloor(grid: InsideGrid, pose: InsidePose, d: number): number {
  const [ex, , ez] = eyeAt(pose, d, 0);
  let up = -Infinity;
  const r = EYE_ROOM - 1e-6; // genau auf der Kante zählt das Feld, in dem das Auge steht
  for (const ox of [-r, 0, r])
    for (const oz of [-r, 0, r]) {
      const c = grid(Math.floor(ex + ox), Math.floor(ez + oz));
      up = Math.max(up, c.h + (c.wall ? SHOULDER.over : 0.3) - pose.z);
    }
  return up;
}

/**
 * Wand-Felder zwischen dem Auge `eye` und den Füßen der Figur (die Linie zu den Füßen liegt überall am tiefsten, wer sie
 * frei hat, hat die ganze Figur frei): Die Ansicht drinnen macht sie durchsichtig. Leer, wenn die Figur frei zu sehen ist
 */
export function cutOf(grid: InsideGrid, pose: InsidePose, eye: V3): [number, number][] {
  return blockers(grid, eye, [pose.x + 0.5, pose.z + SHOULDER.body, pose.y + 0.5]).filter(([x, y]) => grid(x, y).wall);
}

/** Ein Ding drinnen zählt als hoch, wenn es mehr als so viel über seinen Fuß ragt (ein Himmelbett, kein Krug) */
export const TALL = 1;

/**
 * Felder mit hohen Dingen (#234 P10 Review: das Himmelbett stand am Morgen zwischen Auge und Figur): je Feld, in dem die
 * Mitte eines Teils liegt, seine Oberkante, wenn die Teile dort mehr als `TALL` über ihren tiefsten Fuß ragen. Teile wie
 * in den Modellen: x, y, Fuß, Breite, Tiefe, Höhe
 */
export function tallCells(
  parts: readonly (readonly [number, number, number, number, number, number, ...unknown[]])[],
): Map<string, number> {
  const span = new Map<string, { low: number; top: number }>();
  for (const [x, y, z, w, d, h] of parts) {
    const key = `${Math.floor(x + w / 2)},${Math.floor(y + d / 2)}`;
    const s = span.get(key) ?? { low: z, top: z + h };
    span.set(key, { low: Math.min(s.low, z), top: Math.max(s.top, z + h) });
  }
  return new Map([...span].filter(([, s]) => s.top - s.low > TALL).map(([k, s]) => [k, s.top]));
}

/**
 * #255 X5c Review: Dinge oben auf Wand-Feldern (die Zinnen des Wolkenschlosses): je Wand-Feld, in dem die Mitte eines
 * Teils liegt, die höchste Oberkante. Die Ansicht drinnen zählt sie zur Wand (`crownedGrid`): Das Auge bleibt über
 * ihnen, und stehen sie zwischen Auge und Figur, fallen sie mit der Wand weg. Teile wie in `tallCells`
 */
export function crownsOf(
  grid: InsideGrid,
  parts: readonly (readonly [number, number, number, number, number, number, ...unknown[]])[],
): Map<string, number> {
  const out = new Map<string, number>();
  for (const [x, y, z, w, d, h] of parts) {
    const [cx, cy] = [Math.floor(x + w / 2), Math.floor(y + d / 2)];
    const c = grid(cx, cy);
    const key = `${cx},${cy}`;
    if (c.wall && z + h > c.h) out.set(key, Math.max(out.get(key) ?? -Infinity, z + h));
  }
  return out;
}

/** #255 X5c Review: das Gitter für die Kamera, Wände so hoch wie die Dinge auf ihnen (`crownsOf`); ohne solche wie es ist */
export function crownedGrid(grid: InsideGrid, crowns: ReadonlyMap<string, number>): InsideGrid {
  if (!crowns.size) return grid;
  return (x, y) => {
    const c = grid(x, y);
    const top = c.wall ? crowns.get(`${x},${y}`) : undefined;
    return top === undefined ? c : { ...c, h: Math.max(c.h, top) };
  };
}

/**
 * Felder mit hohen Dingen (`tallCells`) zwischen dem Auge `eye` und den Füßen der Figur, die die Linie dorthin unter
 * ihrer Oberkante kreuzt (wie `cutOf` für Wände; das Feld der Figur selbst nie): Die Ansicht drinnen blendet sie aus
 */
export function thingsCut(tall: ReadonlyMap<string, number>, pose: InsidePose, eye: V3): [number, number][] {
  if (!tall.size) return [];
  const to: V3 = [pose.x + 0.5, pose.z + SHOULDER.body, pose.y + 0.5];
  const [fx, fy] = [Math.round(pose.x), Math.round(pose.y)];
  return blockers((x, y) => ({ wall: false, h: tall.get(`${x},${y}`) ?? -Infinity }), eye, to).filter(
    ([x, y]) => x !== fx || y !== fy,
  );
}

/**
 * Wie bisher (Test-Gang, `cut: 0`): so weit wie möglich, so hoch, wie es die Wände verlangen, nah erst über `cap`. Unter
 * einer Decke, wo das nirgends reicht: so weit weg, wie das Auge in keiner Wand steckt und den Kopf der Figur frei sieht
 * (bis in ihr Feld, dort wird sie im Test-Gang halb durchsichtig); die Füße darf dann eine Stufe oder Wandkante verdecken
 */
function clearOf(grid: InsideGrid, pose: InsidePose, cap: number, base: number, roof: number): Shoulder {
  for (let d = SHOULDER.back; d >= SHOULDER.near - 1e-9; d -= NEARER) {
    const up = needUp(grid, pose, d, Math.max(base, eyeFloor(grid, pose, d)));
    if (up <= cap) return { back: d, up };
  }
  // ganz eng: ohne Decke so nah wie möglich und so hoch wie nötig
  if (roof === Infinity) return { back: SHOULDER.near, up: needUp(grid, pose, SHOULDER.near, base) };
  const head: V3 = [pose.x + 0.5, pose.z + SHOULDER.head, pose.y + 0.5];
  let last: Shoulder | null = null;
  for (let d = SHOULDER.back; d >= ROOF_NEAR - 1e-9; d -= NEARER) {
    if (eyeFloor(grid, pose, d) > cap) continue; // das Auge stäke in einer Wand
    const up = Math.min(cap, needUp(grid, pose, d, base));
    if (!blockers(grid, eyeAt(pose, d, up), head).length) return { back: d, up };
    last = { back: d, up };
  }
  return last ?? { back: ROOF_NEAR, up: cap };
}

/**
 * Schulter-Kamera für die Lage der Figur, ohne Glätten: genau hinter ihr in Blickrichtung, so weit wie möglich. Je
 * Abstand (von `SHOULDER.back` an, näher bis `near`): Geht die Linie zu den Füßen nicht steiler als erlaubt über jede Wand,
 * so hoch wie nötig; sonst so tief wie möglich, wo höchstens `cut` Wand-Felder dazwischen liegen (die werden durchsichtig).
 * Erst mit der ruhigen Steilheit `calm` (lieber eine Wand durchsichtig als von hoch oben), dann bis `pitch`, zuletzt mit
 * bis zu `CUT_SLOTS` Wänden dazwischen (schräg mitten in einer Drehung an engen Stellen). Das Auge
 * steckt nie in einer Wand (`eyeFloor`)
 */
export function shoulderOf(grid: InsideGrid, pose: InsidePose, opts: ShoulderOpts = {}): Shoulder {
  const { roof = Infinity, cut = SHOULDER.cut } = opts;
  const cap = Math.min(SHOULDER.cap, roof - 0.15);
  const base = Math.min(SHOULDER.up, cap);
  if (cut <= 0) return clearOf(grid, pose, cap, base, roof);
  const found =
    placeOf(grid, pose, cap, base, cut, SHOULDER.calm) ??
    placeOf(grid, pose, cap, base, cut, SHOULDER.pitch) ??
    placeOf(grid, pose, cap, base, CUT_SLOTS, SHOULDER.pitch); // mitten in einer Drehung an engen Stellen: mehr Wände weg
  if (found) return found;
  // nirgends: so nah wie möglich, nie in einer Wand
  const d = SHOULDER.near;
  const need = needUp(grid, pose, d, base);
  return { back: d, up: Math.max(base, eyeFloor(grid, pose, d), Math.min(need, steepest(d, cap))) };
}

/** Der weiteste Platz hinter der Figur, nie steiler als `pitch`: frei oder mit höchstens `cut` Wänden dazwischen */
function placeOf(
  grid: InsideGrid,
  pose: InsidePose,
  cap: number,
  base: number,
  cut: number,
  pitch: number,
): Shoulder | null {
  // Wände dazwischen (werden durchsichtig); verdeckt ein Boden oder eine Stufe die Figur, geht es hier nicht
  const cuts = (d: number, up: number) => {
    const b = blockers(grid, eyeAt(pose, d, up), [pose.x + 0.5, pose.z + SHOULDER.body, pose.y + 0.5]);
    return b.every(([x, y]) => grid(x, y).wall) ? b.length : Infinity;
  };
  for (let d = SHOULDER.back; d >= SHOULDER.near - 1e-9; d -= NEARER) {
    const lo = Math.max(base, eyeFloor(grid, pose, d));
    const hi = steepest(d, cap, pitch);
    if (lo > hi) continue; // hier stäke das Auge in einer Wand oder stünde zu steil
    const need = needUp(grid, pose, d, lo);
    if (need <= hi) return { back: d, up: need }; // frei, nichts wird durchsichtig
    if (cuts(d, hi) > cut) continue;
    if (cuts(d, lo) <= cut) return { back: d, up: lo };
    let [a, b] = [lo, hi]; // a: zu viele Wände dazwischen, b: genug wenige; das tiefste b suchen
    for (let i = 0; i < 6; i++) {
      const m = (a + b) / 2;
      if (cuts(d, m) <= cut) b = m;
      else a = m;
    }
    return { back: d, up: b };
  }
  return null;
}

/**
 * Grenzen der geglätteten Schulter-Kamera (`follow`) für die Lage der Figur: zu einem Abstand hinter ihr die tiefste
 * (nie in einer Wand) und die höchste Lage (nie steiler als `pitch`, nie über einer Decke)
 */
export const boundsOf =
  (grid: InsideGrid, pose: InsidePose, opts: ShoulderOpts = {}) =>
  (back: number): { lo: number; hi: number } => {
    const cap = Math.min(SHOULDER.cap, (opts.roof ?? Infinity) - 0.15);
    const lo = Math.min(cap, Math.max(Math.min(SHOULDER.up, cap), eyeFloor(grid, pose, back)));
    return { lo, hi: Math.max(lo, steepest(back, cap)) };
  };

/** Glätten eines Werts zum Ziel: in `tau` Sekunden etwa zwei Drittel des Wegs, nie über das Ziel hinaus */
export const ease = (from: number, to: number, dt: number, tau: number) =>
  from + (to - from) * (1 - Math.exp(-Math.max(0, dt) / tau));

/**
 * Schulter-Kamera von Bild zu Bild: Muss sie näher heran oder höher hinauf, sofort; zurück in die gewohnte Lage sanft.
 * Beim Drehen wächst das Ziel mit dem Winkel, so steigt sie ohne Sprung. `bounds` (`boundsOf`): Auch dazwischen steckt das
 * Auge nie in einer Wand und steht nie steiler als `pitch` (was dann zwischen Auge und Figur liegt, macht die Ansicht
 * drinnen in jedem Bild durchsichtig, `cutOf` am geglätteten Auge)
 */
export function follow(
  cam: Shoulder,
  aim: Shoulder,
  dt: number,
  bounds?: (back: number) => { lo: number; hi: number },
): Shoulder {
  const back = aim.back < cam.back ? aim.back : ease(cam.back, aim.back, dt, 0.3);
  const up = aim.up > cam.up ? aim.up : ease(cam.up, aim.up, dt, 0.35);
  if (!bounds) return { back, up };
  const { lo, hi } = bounds(back);
  return { back, up: Math.max(lo, Math.min(hi, up)) };
}

/**
 * Kamera einer Ansicht für die Lage der Figur; `cam`: die Schulter-Kamera (geglättet vom Aufrufer mit `follow`, sonst
 * `shoulderOf`). Über die Schulter liegen Auge, Figur und Ziel auf einer Linie in Blickrichtung
 */
export function viewOf(
  grid: InsideGrid,
  pose: InsidePose,
  view: InsideViewKind = 'schulter',
  cam: Shoulder = shoulderOf(grid, pose),
): InsideView {
  const [fx, fz] = forward(pose.quarter);
  const [cx, cz] = [pose.x + 0.5, pose.y + 0.5];
  const floor = pose.z;
  if (view === 'oben')
    return { eye: [cx, floor + ABOVE.up, cz + ABOVE.south], look: [cx, floor + 0.5, cz], fov: ABOVE.fov };
  if (view === 'ich') {
    const eye: V3 = [cx - fx * FIRST.back, floor + FIRST.eye, cz - fz * FIRST.back];
    return { eye, look: [eye[0] + fx * 4, eye[1] - FIRST.dip * 4, eye[2] + fz * 4], fov: FIRST.fov };
  }
  // steil über der Figur (wenig Platz hinten, hoch): Ziel näher vor ihr und tiefer, damit Jonas sich im Bild sieht
  const near = Math.max(0, Math.min(1, (cam.back - SHOULDER.near) / (SHOULDER.back - SHOULDER.near)));
  const low = Math.max(0, Math.min(1, (SHOULDER.cap - cam.up) / (SHOULDER.cap - SHOULDER.up)));
  const k = Math.min(near, low);
  const ahead = CLOSE_LOOK.ahead + (SHOULDER.ahead - CLOSE_LOOK.ahead) * k;
  const aim = CLOSE_LOOK.aim + (SHOULDER.aim - CLOSE_LOOK.aim) * k;
  return {
    eye: [cx - fx * cam.back, floor + cam.up, cz - fz * cam.back],
    look: [cx + fx * ahead, floor + aim, cz + fz * ahead],
    fov: SHOULDER.fov,
  };
}

/**
 * Felder, durch die die Linie vom Auge zum Punkt `to` unter ihrer Oberkante geht (Wände, die die Figur verdecken
 * würden); leer, wenn der Punkt frei zu sehen ist. Für Tests und die Messung
 */
export function blockers(grid: InsideGrid, eye: V3, to: V3): [number, number][] {
  const out: [number, number][] = [];
  const len = Math.hypot(to[0] - eye[0], to[2] - eye[2]);
  const n = Math.max(1, Math.ceil(len / PROBE));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const [x, y, z] = [eye[0] + (to[0] - eye[0]) * t, eye[1] + (to[1] - eye[1]) * t, eye[2] + (to[2] - eye[2]) * t];
    const [cx, cy] = [Math.floor(x), Math.floor(z)];
    if (grid(cx, cy).h > y && !out.some(([a, b]) => a === cx && b === cy)) out.push([cx, cy]);
  }
  return out;
}
