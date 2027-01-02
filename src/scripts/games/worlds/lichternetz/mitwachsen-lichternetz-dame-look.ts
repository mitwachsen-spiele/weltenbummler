// Das Lichternetz von innen – Bild der Schleierdame (#255 X7d), gleich für 2D und 3D – rein, ohne DOM und Three.js.
// Hub-Seite „Pilzwelt öffnen“, Teil H, Wesen: „Schleierdame: ein großer, alter Pilz mit einem Schleier aus feinen
// Fäden. Sie nickt, gähnt und bleibt immer an ihrem Platz.“ Eigene, runde, freundliche Form, kein Gold: ein großer Pilz
// auf einem Fuß aus Moos, der Stiel hell wie altes Elfenbein, der Hut breit und gewölbt in altem Mauve mit blassen
// Tupfen, darunter die Lamellen; vorn am Stiel ein Gesicht (Augen meist zu, sie döst, rosige Wangen). Vom Rand des Huts
// hängt rundum ein Schleier aus feinen, hellen Fäden wie ein Fransensaum: verschieden lang, leicht gewellt, weit über dem
// Boden zu Ende, vorn vor dem Gesicht eine Lücke. Lange, gerade Fäden bis zum Boden sahen über der Schulter aus wie ein
// Käfig, das Gesicht verschwand dahinter (im Bild geprüft, Review #255 X7d).
// - Nicken (Jonas läuft in sie hinein): Der Hut neigt sich langsam nach vorn und wieder zurück, die Augen gehen auf.
// - Gähnen (Jonas kommt nah, einmal je Besuch): der Mund rund offen, die Augen fest zu, etwa 2 s.
// - Das Ende der Geschichte: Der Schleier öffnet sich wie ein Vorhang, die Fäden vorn rollen sich zu beiden Seiten, und
//   alle Fäden glimmen lila (leuchten); die Augen bleiben offen.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht das Bild still (ein festes Bild je Zustand), der Ton bleibt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“)

import type { Fine, Part } from '../../../../lib/games/front';
import type { BeingShown } from '../../mitwachsen-inside-wesen';
import { answerProgress, answerPulse } from '../../mitwachsen-inside-wesen-look';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { HERZ, geschichteOf, progressOf } from './mitwachsen-lichternetz-geschichte';
import { LICHTERNETZ_ARTEN } from './mitwachsen-lichternetz-wesen';

/** Farben der Schleierdame: Moos am Fuß, heller Stiel, Hut in altem Mauve, Lamellen, der Schleier; kein Gold */
export const DAME_COLORS = {
  moss: '#6a58ae',
  mossTop: '#7a68be',
  stem: '#e4d8c2',
  stemTop: '#f2e8d6',
  cap: '#94708c',
  capTop: '#ae8aa4',
  dot: '#efe2ec',
  gill: '#c8aec0',
  veil: '#f2ecf8',
  veilLit: '#e8a8ff',
  eye: '#2a1c2a',
  cheek: '#d8a0a8',
  mouth: '#4a2a3a',
} as const;
const C = DAME_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };

/**
 * Maße (Felder): Stiel so breit und hoch, Hut so weit, der Schleier hängt so weit außen, so viele Fäden rundum; vorn bleibt
 * eine Lücke fürs Gesicht (`face`: Fäden mit cos des Winkels darüber fehlen), die Fäden sind so lang (Anteil der Höhe
 * des Hutrands, kurz bis lang)
 */
export const DAME_FORM = {
  stem: 0.6,
  stemH: 1.3,
  cap: 0.98,
  veil: 0.86,
  strands: 22,
  face: 0.8,
  len: [0.26, 0.5],
} as const;
/** So viele Takte gähnt sie, wenn Jonas nah kommt */
export const DAME_GAEHNEN = 20;

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

/** Eine runde Lage um die Mitte (vorn `f0`): Halbmesser `r`, `rows` Reihen, unten `z`, hoch `h` */
function lage(
  f0: number,
  r: number,
  rows: number,
  z: number,
  h: number,
  color: string,
  top: string,
  fine?: Fine,
): Part[] {
  const out: Part[] = [];
  const lf = (2 * r) / rows;
  for (let i = 0; i < rows; i++) {
    const f = -r + lf * (i + 0.5);
    const half = Math.sqrt(Math.max(0, r * r - f * f));
    out.push(bx(f0 + f, 0, z, lf, 2 * half, h, color, top, fine));
  }
  return out;
}

/** Wie sie gerade schaut: `nod` 0 … 1 so weit neigt sich der Hut, Augen, Mund, `veil` 0 … 1 so weit ist der Schleier offen */
export type DamePose = {
  readonly nod: number;
  readonly eyes: 'zu' | 'auf';
  readonly yawn: boolean;
  readonly veil: number;
};

/**
 * Die Teile der Schleierdame (Blick nach vorn): Fuß aus Moos, Stiel mit Gesicht, Hut in vier Lagen mit Tupfen und
 * Lamellen, rundum der Schleier; vorn offen wie ein Vorhang, so weit `veil` sagt, dann glimmen die Fäden
 */
export function dameParts(pose: DamePose): Part[] {
  const { stem, stemH, cap, veil: V, strands } = DAME_FORM;
  const out: Part[] = [...lage(0, 0.72, 5, 0, 0.07, C.moss, C.mossTop)];
  // der Stiel: drei Stücke, nach oben ein wenig schmaler
  out.push(bx(0, 0, 0.05, stem, stem, stemH * 0.4, C.stem, C.stemTop));
  out.push(bx(0, 0, 0.05 + stemH * 0.4, stem * 0.94, stem * 0.94, stemH * 0.35, C.stem, C.stemTop));
  out.push(bx(0, 0, 0.05 + stemH * 0.75, stem * 0.88, stem * 0.88, stemH * 0.25, C.stem, C.stemTop));
  // das Gesicht vorn am Stiel: Augen (zu: Striche, auf: Punkte), Wangen, beim Gähnen ein runder Mund
  const fx = stem / 2;
  const ez = 0.98;
  for (const side of [-1, 1]) {
    const er = side * 0.12;
    if (pose.eyes === 'zu' || pose.yawn) out.push([fx - 0.01, er - 0.05, ez, 0.02, 0.1, 0.025, C.eye, C.eye, 'f']);
    else out.push([fx - 0.01, er - 0.04, ez - 0.02, 0.02, 0.08, 0.07, C.eye, C.eye, 'f']);
    out.push([fx - 0.01, side * 0.2 - 0.05, ez - 0.12, 0.02, 0.1, 0.05, C.cheek, C.cheek, 'f']);
  }
  if (pose.yawn) out.push([fx - 0.01, -0.07, ez - 0.32, 0.02, 0.14, 0.16, C.mouth, C.mouth, 'f']);
  else out.push([fx - 0.01, -0.05, ez - 0.24, 0.02, 0.1, 0.025, C.mouth, C.mouth, 'f']);
  // der Hut: nickt sie, neigt er sich nach vorn (vorn tiefer, ein Stück vor)
  const z0 = 0.05 + stemH;
  const lean = pose.nod * 0.12;
  const down = (f: number) => pose.nod * 0.1 * Math.max(0, f / cap);
  out.push(...lage(lean, cap * 0.96, 7, z0 - 0.06 - down(cap), 0.06, C.gill, C.gill));
  for (const [r, z, h] of [
    [cap, 0, 0.16],
    [cap * 0.9, 0.16, 0.16],
    [cap * 0.72, 0.32, 0.14],
    [cap * 0.45, 0.46, 0.12],
  ] as const)
    out.push(...lage(lean, r, 7, z0 + z - down(cap * 0.5), h, C.cap, C.capTop));
  for (const [f, r, z] of [
    [0.5, 0.3, 0.32],
    [-0.3, -0.5, 0.32],
    [0.1, -0.2, 0.58],
    [-0.5, 0.45, 0.16],
    [0.62, -0.5, 0.16],
  ] as const)
    out.push(bx(f + lean, r, z0 + z - down(cap * 0.5) + 0.005, 0.14, 0.14, 0.02, C.dot, C.dot));
  // der Schleier: ein Fransensaum rundum am Rand des Huts, jeder Faden in drei leicht versetzten Stücken (gewellt),
  // verschieden lang, weit über dem Boden zu Ende; vorn vor dem Gesicht keiner. Offen rollen sich die vorderen zu beiden
  // Seiten und werden kürzer
  const [tone, fine] = pose.veil > 0.5 ? [C.veilLit, GLOW] : [C.veil, undefined];
  const top = z0 - 0.04;
  const [short, long] = DAME_FORM.len;
  for (let i = 0; i < strands; i++) {
    let a = (i / strands) * Math.PI * 2; // 0 ist vorn
    if (Math.cos(a) > DAME_FORM.face) continue; // die Lücke fürs Gesicht
    const front = Math.cos(a) > 0.2;
    if (front && pose.veil > 0) {
      const side = Math.sin(a) >= 0 ? 1 : -1;
      const to = side * (Math.PI / 2 + 0.25);
      const wrapped = a > Math.PI ? a - Math.PI * 2 : a;
      a = wrapped + (to - wrapped) * pose.veil;
    }
    const f = Math.cos(a) * V + lean * 0.5;
    const r = Math.sin(a) * V;
    // Länge im Wechsel kurz, mittel, lang (fest je Faden, kein Zufall); offen vorn kürzer
    const share = short + ((long - short) * ((i * 5) % 4)) / 3;
    const len = top * share * (front ? 1 - pose.veil * 0.3 : 1);
    const seg = len / 3;
    // gewellt: die drei Stücke liegen im Wechsel ein wenig links und rechts (quer zum Rand)
    const [tf, tr] = [-Math.sin(a), Math.cos(a)];
    for (let j = 0; j < 3; j++) {
      const w = (j % 2 ? -1 : 1) * 0.022;
      out.push(bx(f + tf * w, r + tr * w, top - seg * (j + 1), 0.035, 0.035, seg + 0.01, tone, tone, fine));
    }
  }
  // ein Saum aus Faden unter dem Hut, der die Fäden hält
  out.push(...lage(lean * 0.5, V + 0.02, 7, z0 - 0.1, 0.03, tone, tone, fine));
  return out;
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Wie die Schleierdame gerade aussieht: nickt (Antwort), gähnt (nah, einmal je Besuch), Schleier offen (Herz wach) */
export function damePose(b: Pick<BeingShown, 'said' | 'near'>, state: State, at: RideAt): DamePose {
  const quiet = still(at);
  const p = answerProgress(b, LICHTERNETZ_ARTEN.schleierdame.answer, state, at);
  const st = geschichteOf(state.packs);
  const veil =
    st.herz === undefined ? 0 : quiet ? 1 : Math.round(progressOf(st.herz, state.tick + at.frac, HERZ * 0.6) * 5) / 5;
  const t = b.near === undefined ? undefined : state.tick - b.near + at.frac;
  const yawn = !quiet && p === undefined && t !== undefined && t >= 0 && t < DAME_GAEHNEN;
  const open = p !== undefined || veil >= 1;
  return { nod: answerPulse(p, quiet), eyes: open ? 'auf' : 'zu', yawn, veil };
}

/** Die Schleierdame im Bild, mitten auf ihren vier Feldern, den Blick zur 9 */
export function dameBody(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const [first] = b.plan.cells as [readonly [number, number]];
  const pose = damePose(b, state, at);
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:schleierdame:${pose.nod}:${pose.eyes}:${pose.yawn}:${pose.veil}`,
    x: b.x, // die Mitte ihrer vier Felder (`beingsShown`)
    y: b.y,
    z: world.cell(...first).h,
    dir: b.plan.dir,
    parts: dameParts(pose),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    fixed: true,
    foot: 0,
    ...(pose.veil > 0.5 && { shine: true as const }),
  };
}
