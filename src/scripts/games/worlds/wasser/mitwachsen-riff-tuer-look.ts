// Die Tür zum Riff im Bild (#255 X2b), gleich für 2D und 3D – rein, ohne DOM und Three.js: der Tauchsteg am Südufer der
// Bucht vor dem Pfahlhaus und das große Korallentor darüber, als Körper (`View2D.bodies`, wie die Hutklappe des
// Lichternetzes). Die Planken des Stegs zeichnet die Welt wie jeden Steg (Ding `steg`); hier kommen dazu:
// - die Leiter hinab ins Wasser an der Hinterkante, zwei Pfähle und, solange der Steg schläft, ein paar Algen an Pfählen
//   und Leiter (Hub-Seite „Wasserwelt öffnen“: „Unter Stufe 4 schläft er wie die Pyramidentür: ein paar Algen, kein
//   Schild“). Schlafend (auch verschlossen ohne den Schalter `RIFF_LIVE`, Regel des Vaters, #327): kein Licht, kein Gold,
//   kein Ton, keine Blasen.
// - Wach (über Schlaf, Tür-Kette #255 K2; Hub-Seite „Das Riff“: „Wach steigt ein Blasenring auf“): Hinter der Leiter
//   steigt langsam ein Ring aus hellen Blasen aus dem Wasser (bei reduzierter Bewegung und „Kamera bewegen: aus“ steht er
//   still), davor auf den zwei Feldern Strand der goldene Trittstein (Gold ist Aktion: hier hinein), darüber der weiße
//   Wach-Stern (beide neutral, mitwachsen-inside-tuer-look.ts).
// - Das große Korallentor (#355, Vater 31.12.2026: „Lichternetz und Riff: von Anfang an groß“, so groß wie die Pyramide):
//   Zwei Säulen aus Korallen wachsen aus der Bucht zu beiden Seiten des Stegs, wölben sich oben zu einem Bogen, darauf
//   eine große Muschel; zur Seite laden über Kopfhöhe zwei Korallenstöcke mit Fingern in Rosa, Mint und Flieder aus
//   (Hub-Seite: „Korallen in Rosa, Mint und Flieder“). Hinter dem Steg liegen im Wasser runde Hirnkorallen. Schlafend ist
//   alles blass und matt, wach leuchten die Spitzen der Finger und die Muschel glimmt (kein Gold). Unten steht es nur auf
//   dem Steg und im tiefen Wasser der Bucht (`placeTor` mit `open`), nie auf dem langen Steg, dem Strand oder dem
//   Seegras; darüber reicht es auch über den langen Steg.
// Wo er liegt, sagt die Tür, die die Welt gemeldet hat (`World.insides`, ohne Schalter `World.doors`; `tauchstegOf`),
// nicht ein zweites Rechnen. Stumm: Den Ton der wachen Tür spielt der Kern als Antwort, wenn Jonas hineingeht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Fine, Part } from '../../../../lib/games/front';
import { placeTor, torKeep, torLage, torShown, type TorLage } from '../../mitwachsen-inside-tor';
import { BACK } from '../../mitwachsen-inside-turn';
import { doorOf } from '../../mitwachsen-inside-tuer';
import { wachBodies, type WachLage } from '../../mitwachsen-inside-tuer-look';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import { tauchstegWach, type Tauchsteg } from './mitwachsen-riff-tuer';

/**
 * Farben des Tauchstegs und des Korallentors: Pfähle und Leiter aus nassem Holz, Algen in gedecktem Grün; die Korallen
 * schlafend blass (Rosa, Salbei, graues Flieder), wach kräftig mit leuchtenden Spitzen; die Muschel perlweiß, wach mit
 * rosa Schein; die Blasen fast weiß. Kein Gold
 */
export const RIFF_TUER_COLORS = {
  pfahl: '#5f4c3a',
  pfahlTop: '#735e4a',
  leiter: '#8f6a48',
  leiterTop: '#a8805a',
  alge: '#5c7f56',
  algeTop: '#6f9466',
  kalk: ['#c9bfae', '#ddd4c3'],
  kalkTop: ['#ddd4c3', '#efe8da'],
  rosa: ['#c6a0a8', '#f29bb5'],
  rosaTop: ['#d6b4ba', '#f7bccd'],
  mint: ['#9fb5aa', '#86d9bf'],
  mintTop: ['#b4c7bd', '#aeeed8'],
  flieder: ['#a9a2b8', '#b49ce8'],
  fliederTop: ['#bcb6c9', '#d0c2f4'],
  spitze: ['#d9cfd2', '#fff0f6'],
  muschel: ['#e6ddd5', '#f7e6dc'],
  muschelTop: ['#f0e9e2', '#fff4ec'],
  blase: '#d8f4ff',
  blaseTop: '#ffffff',
} as const;
const C = RIFF_TUER_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };
const PLAIN: Fine = { noShadow: true };

/** Lage von Trittstein und Wach-Stern vor dem wachen Tauchsteg (neutral `wachBodies`) */
export const TAUCHSTEG_WACH: WachLage = {
  tritt: { out: 1.0, wide: 1.3, deep: 0.7, high: 0.07 },
  stern: { out: 0.2, z: 2.4 },
};

/**
 * Wo das Wasser beginnt, von der Höhe des Stegs aus (Blöcke): Die Bucht liegt eine Stufe tiefer, ihre Oberfläche bei
 * `WATER_TOP`; so stehen Pfähle, Leiter und Korallen im Wasser, nicht darüber
 */
export const UNTER = WATER_TOP - 1;

/**
 * Der Blasenring über dem Wasser hinter der Leiter: so weit hinter der Mitte des Stegs (Felder), so weit (Halbmesser),
 * so viele Blasen, so hoch steigt er in einer Runde (Blöcke), so lange dauert eine Runde (ms)
 */
export const BLASENRING = { back: 0.9, r: 0.42, n: 8, rise: 1.4, period: 4200 } as const;

/** Ein Quader um die Mitte (vorn `f`, rechts `r`), unten `z`, Länge `lf` (vorn–hinten), Breite `wr`, Höhe `h` */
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

/**
 * Der Tauchsteg selbst (vorn heißt hinaus zum Strand): zwei Pfähle an der Hinterkante, dazwischen die Leiter hinab ins
 * Wasser (zwei Holme, drei Sprossen); schlafend hängen Algen an Pfählen und Leiter
 */
export function stegParts(wach: boolean): Part[] {
  const out: Part[] = [];
  for (const r of [-0.86, 0.86]) out.push(bx(-0.42, r, UNTER - 0.3, 0.16, 0.16, 0.9 - UNTER, C.pfahl, C.pfahlTop));
  for (const r of [-0.24, 0.24]) out.push(bx(-0.56, r, UNTER - 0.1, 0.07, 0.07, 0.55 - UNTER, C.leiter, C.leiterTop));
  for (const z of [UNTER + 0.1, 0.05, 0.3]) out.push(bx(-0.56, 0, z, 0.06, 0.48, 0.05, C.leiter, C.leiterTop));
  if (!wach)
    for (const [f, r, z, h] of [
      [-0.5, -0.86, UNTER, 0.5],
      [-0.5, 0.86, UNTER + 0.05, 0.35],
      [-0.6, 0.24, UNTER, 0.42],
      [-0.2, -0.5, 0.08, 0.03],
      [0.1, 0.55, 0.08, 0.03],
    ] as const)
      out.push(bx(f, r, z, 0.1, h > 0.1 ? 0.1 : 0.34, h, C.alge, C.algeTop));
  return out;
}

/**
 * Der Blasenring des wachen Stegs im Rahmen der Tür: `n` helle Blasen auf einem Kreis hinter der Leiter, der in einer
 * Runde (`period`) vom Wasser um `rise` steigt und dabei etwas weiter wird; `step` die Stelle in der Runde (0 … 11, fest
 * 0 bei reduzierter Bewegung)
 */
export function blasenParts(step: number): Part[] {
  const { back, r, n, rise } = BLASENRING;
  const t = step / 12;
  const rr = r * (1 + 0.35 * t);
  const z = UNTER + 0.05 + rise * t;
  const out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const s = i % 2 ? 0.1 : 0.14;
    out.push(bx(-back + Math.sin(a) * rr * 0.6, Math.cos(a) * rr, z, s, s, s, C.blase, C.blaseTop, GLOW));
  }
  return out;
}

/**
 * Das große Korallentor (#355): Maße im Rahmen der Tür. Die zwei Säulen (`saeulen`: Stücke von unten nach oben als
 * [rechts innen, Breite, oben]) stehen auf den äußeren Hälften der Felder des Stegs und im Wasser dahinter, oben der
 * Bogen (`bogen`) und die Muschel (`muschel`, in Rippen). Aus jeder Säule wachsen über Kopfhöhe zwei Arme zur Seite
 * (`arme`: [innen, außen, unten, Dicke]), auf dem unteren stehen wie bei einer Geweihkoralle Finger nach oben (`finger`:
 * [Mitte quer, oben], die äußeren kürzer) mit leuchtender Spitze, hinten im Wasser die Hirnkorallen (`hirn`)
 */
export const KORALLENTOR = {
  tief: 0.9,
  saeulen: [
    [0.5, 0.5, 2.6],
    [0.62, 0.55, 4.9],
    [0.72, 0.55, 7.0],
    [0.55, 0.6, 8.6],
  ],
  bogen: { z: 8.4, h: 0.8, r: 1.3 },
  muschel: { z: 9.2, rippen: 7, breit: 1.9, hoch: 1.5 },
  arme: [
    [1.0, 3.72, 2.75, 0.42],
    [1.2, 2.75, 5.05, 0.34],
  ],
  finger: {
    breit: 0.42,
    tief: 0.46,
    unten: 3.1,
    stellen: [
      [1.5, 6.7],
      [2.05, 7.6],
      [2.6, 6.9],
      [3.15, 5.9],
      [3.6, 4.9],
    ],
  },
  hirn: [
    [-1.6, 0, 0.9, 0.7],
    [-2.6, -0.9, 0.8, 0.55],
    [-3.2, 0.5, 0.7, 0.5],
  ],
} as const;

/** Das Korallentor im Rahmen der Tür (f nach vorn zum Strand, r rechts vom Blick des Tors, z über dem Steg) */
export function korallentorParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { tief, saeulen, bogen, muschel, arme, finger, hirn } = KORALLENTOR;
  const p = (
    f: number,
    r: number,
    z: number,
    d: number,
    w: number,
    h: number,
    c: string,
    t: string,
    fine = PLAIN,
  ): Part => [f, r, z, d, w, h, c, t, undefined, fine];
  const lit = wach ? GLOW : PLAIN;
  const farben = [
    [C.rosa[i], C.rosaTop[i]],
    [C.mint[i], C.mintTop[i]],
    [C.flieder[i], C.fliederTop[i]],
  ] as const;
  const out: Part[] = [];
  const f0 = 0.45 - tief; // Hinterkante der Säulen
  for (const side of [-1, 1] as const) {
    // die Säule aus Kalk und Korallen: unten auf dem Steg und im Wasser, nach oben erst nach außen, dann zum Bogen
    let z = UNTER;
    saeulen.forEach(([innen, breit, oben], k) => {
      const r = side < 0 ? -innen - breit : innen;
      const [c, t] = k % 2 ? farben[(k + (side < 0 ? 0 : 1)) % 3]! : [C.kalk[i], C.kalkTop[i]];
      out.push(p(f0, r, z, tief, breit, oben - z, c, t));
      z = oben;
    });
    // die Arme zur Seite, über Kopfhöhe, aus Kalk mit einem Hauch Farbe; der obere kürzer
    arme.forEach(([innen, aussen, unten, dick], k) => {
      const [a, b] = side < 0 ? [-aussen, -innen] : [innen, aussen];
      const [c, t] = k ? farben[(side < 0 ? 2 : 0) % 3]! : [C.kalk[i], C.kalkTop[i]];
      out.push(p(f0 + 0.2, a, unten, tief - 0.4, b - a, dick, c, t));
    });
    // die Finger auf dem unteren Arm, in der Mitte am höchsten, jeder mit leuchtender Spitze; abwechselnd etwas vor und
    // zurück, so wirkt der Stock rund
    finger.stellen.forEach(([r, oben], k) => {
      const rr = side * r - finger.breit / 2;
      const ff = f0 + 0.22 + (k % 2 ? 0.08 : -0.04);
      const [c, t] = farben[(k + (side < 0 ? 0 : 2)) % 3]!;
      out.push(p(ff, rr, finger.unten, finger.tief, finger.breit, oben - finger.unten, c, t));
      out.push(
        p(ff + 0.06, rr + 0.06, oben, finger.tief - 0.12, finger.breit - 0.12, 0.18, C.spitze[i], C.spitze[i], lit),
      );
      // ein kleiner Zweig zur Seite an jedem zweiten Finger
      if (k % 2 === 0 && k < 4)
        out.push(p(ff + 0.08, rr + side * (finger.breit - 0.04), oben - 1.1, 0.3, 0.26, 0.5, c, t));
    });
  }
  // der Bogen über dem Steg, darauf die große Muschel in Rippen (die mittlere am höchsten)
  out.push(p(f0, -bogen.r, bogen.z, tief, 2 * bogen.r, bogen.h, C.kalk[i], C.kalkTop[i]));
  const w = muschel.breit / muschel.rippen;
  for (let k = 0; k < muschel.rippen; k++) {
    const q = (k + 0.5) / muschel.rippen - 0.5; // −0,5 … 0,5 quer
    const h = muschel.hoch * Math.sqrt(Math.max(0.15, 1 - (2 * q) ** 2));
    const rib = k % 2 ? [C.muschel[i], C.muschelTop[i]] : [C.muschelTop[i], C.muschelTop[i]];
    out.push(p(f0 + 0.2, -muschel.breit / 2 + k * w, muschel.z, 0.35, w, h, rib[0]!, rib[1]!, k === 3 ? lit : PLAIN));
  }
  // runde Hirnkorallen hinten im Wasser (zwei Lagen, oben schmaler)
  for (const [f, r, d, h] of hirn) {
    const [c, t] = farben[Math.round(Math.abs(r * 2)) % 3]!;
    out.push(p(f - d / 2, r - d / 2, UNTER, d, d, h * 0.6, c, t));
    out.push(p(f - d * 0.35, r - d * 0.35, UNTER + h * 0.6, d * 0.7, d * 0.7, h * 0.4, c, t));
  }
  return out;
}

/**
 * Das Korallentor unten auf den Platz zugeschnitten (#355): unten steht es nur auf den Feldern des Stegs und im tiefen
 * Wasser der Bucht (`open`: Wasser ohne Seegras, dort geht niemand), nie auf dem langen Steg, dem Strand oder einem
 * Tierplatz (`torFree`)
 */
export function korallentorOf(world: World, k: Tauchsteg, l: TorLage, wach: boolean): Part[] {
  const deep = (c: { ground: string; deco: unknown; solid: boolean }) => c.ground === 'water' && !c.deco && !c.solid;
  return placeTor(world, 'wasser', l, k.gate, korallentorParts(wach), undefined, undefined, deep);
}

/**
 * Der Tauchsteg einer Welt, wie sie ihn gemeldet hat: die Tür des Riffs (`World.insides`, ohne Schalter `World.doors`),
 * Blick hinein gegen `outward`; ohne Tür undefined. Eine Quelle für Bau, Regeln und Bild
 */
export const tauchstegOf = (world: Pick<World, 'insides' | 'doors'>): Tauchsteg | undefined => doorOf(world, 'riff');

/** Die Teile des Stegs, einmal gebaut: schlafend (mit Algen) und wach (ohne; dazu der Blasenring als eigener Körper) */
const PARTS = { zu: stegParts(false), wach: stegParts(true) } as const;

/**
 * Der Körper des Stegs je Welt und Zustand, gemerkt (wie die Hutklappe): Die Wasserwelt fragt ihn in jedem Bild ab, er
 * ändert sich aber nur mit der Welt und wach oder schlafend; je Bild entstehen nur Blasenring, Trittstein und Wach-Stern
 */
const STEGE = new WeakMap<World, Map<string, RideBody>>();

function stegBody(world: World, k: Tauchsteg, wach: boolean): RideBody {
  const art = wach ? 'wach' : 'zu';
  let byArt = STEGE.get(world);
  if (!byArt) STEGE.set(world, (byArt = new Map<string, RideBody>()));
  const hit = byArt.get(art);
  if (hit) return hit;
  const [g0, g1] = k.gate as [Point, Point];
  const body: RideBody = {
    id: 'wasser:tauchsteg',
    key: `wasser:tauchsteg:${art}`,
    x: (g0[0] + g1[0]) / 2,
    y: (g0[1] + g1[1]) / 2,
    z: world.cell(...g0).h,
    dir: BACK[k.inward], // der Steg schaut hinaus zum Strand
    parts: PARTS[art],
    foot: 0,
    fixed: true,
    landmark: true,
  };
  byArt.set(art, body);
  return body;
}

/** Der Blasenring über dem wachen Steg (je Bild seine Stelle in der Runde; still bei reduzierter Bewegung) */
function blasenBody(steg: RideBody, at: RideAt): RideBody {
  const step = at.reduced || at.calm ? 0 : Math.floor(((at.now % BLASENRING.period) / BLASENRING.period) * 12);
  return {
    id: 'wasser:tauchsteg-blasen',
    key: `wasser:tauchsteg-blasen:${step}`,
    x: steg.x,
    y: steg.y,
    z: steg.z,
    dir: steg.dir,
    parts: blasenParts(step),
    foot: 0,
    fixed: true,
    landmark: true,
    shine: true,
  };
}

/** Der Tauchsteg je Bild: schlafend oder wach, wach dazu Blasenring, Trittstein und Wach-Stern; darüber das Korallentor */
export function tauchstegBodies(state: State, world: World, at: RideAt): RideBody[] {
  const k = tauchstegOf(world);
  if (!k) return [];
  const wach = tauchstegWach(state.packs, state.age);
  const steg = stegBody(world, k, wach);
  const l = torLage(k.gate, k.inward, steg.z);
  const vorfeld = world.doors?.get('riff')?.vorfeld ?? k.porch;
  const tor = torShown(
    world,
    'wasser:korallentor',
    wach ? 'wach' : 'zu',
    l,
    () => korallentorOf(world, k, l, wach),
    at,
    [state.player.x, state.player.y],
    wach ? [] : vorfeld,
    () => torKeep(world, l),
  );
  if (!wach) return [steg, ...tor];
  const [p0] = k.porch as [Point];
  const mid: [number, number] = [steg.x, steg.y];
  return [
    steg,
    blasenBody(steg, at),
    ...wachBodies('wasser:tauchsteg', mid, steg.dir, steg.z, world.cell(...p0).h, TAUCHSTEG_WACH, at),
    ...tor,
  ];
}
