// Die Tür zum Wolkenschloss im Bild (#255 X5b), gleich für 2D und 3D – rein, ohne DOM und Three.js: das dicke
// Aufzug-Wölkchen am Rand der Kuschelwolke, als Körper (`View2D.bodies`, wie die Ofenklappe der Glutküche). Das Modell
// teilt es mit dem Wolkenschloss (`aufzugParts`, src/data/games/mitwachsen-aufzug-model.ts).
// - Schlafend (Hub-Seite: „Schlafend schnarcht es ganz leise“): Augen zu, der Bauch hebt sich langsam (nur Bild, kein
//   Ton: nichts schnarcht im Takt), kein Gold.
// - Wach (über Schlaf, Tür-Kette #255 K2; „Wach lächelt es, goldener Rand dort, wo man draufsteigt“): Augen auf, ein
//   Lächeln, vorn obenauf ein schmaler goldener Rand (Gold ist Aktion: hier steigt man auf), darüber der weiße Wach-Stern
//   wie an jeder wachen Tür (mitwachsen-inside-stern.ts).
// Das Wölkchen sitzt auf den zwei Feldern Wulst der Tür, sein Bauch ragt über den Himmel hinaus, das Gesicht schaut
// zum Boden der Kuschelwolke. Seit #327 immer (ohne den Schalter `WOLKENSCHLOSS_LIVE` schlafend); das Andenken nur
// mit dem Schalter (`aufzugOn`). Wo es sitzt, sagt die Tür, die die Welt gemeldet hat (`World.insides`, ohne Schalter
// `World.doors`; `aufzugOf`), nicht ein zweites Rechnen.
// - Das Andenken (#255 X5d; Hub-Seite: „Mit allen vier spielt das Schloss das Wolkenlied, und ein Regenbogen geht
//   hinunter zur Kuschelwolke. Er bleibt dort als Andenken“): Hat das Schloss sein Wolkenlied (`keepsakes`), steht für
//   immer neben dem Aufzug-Wölkchen ein Regenbogen in denselben Pastellfarben wie drinnen: Sein Fuß ruht auf dem Wulst
//   der Kuschelwolke, er steigt über den Himmel hinaus und sinkt dahinter in den Dunst. Nur Bild, kein Ton, kein Feld.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Wolkenschloss: Tür und Zone 1 (#255 X5b)“ und „Wolkenschloss:
// Zone 4 und die Geschichte (#255 X5d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { AUFZUG_COLORS, aufzugBreath, aufzugParts } from '../../../../data/games/mitwachsen-aufzug-model';
import { WOLKENSCHLOSS_REGENBOGEN } from '../../../../data/games/mitwachsen-geheimorte';
import { RIGHT, type Fine, type Part } from '../../../../lib/games/front';
import { BACK, STEP } from '../../mitwachsen-inside-turn';
import { doorOf } from '../../mitwachsen-inside-tuer';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import { keepsakes } from '../../mitwachsen-stage-door';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { placeTor, torKeep, torLage, torShown, type TorLage } from '../../mitwachsen-inside-tor';
import { aufzugOn, aufzugWach, type Aufzug } from './mitwachsen-wolkenschloss-tuer';

/** Das Aufzug-Wölkchen draußen ist dick: etwas größer als das Modell (so sieht man es von weitem am Rand) */
export const AUFZUG_SIZE = 1.3;
/** So weit hinter der Reihe der Tür liegt die Mitte des Wölkchens (Felder, über den Himmel hinaus) */
export const AUFZUG_OUT = 0.35;
/**
 * Wo der Wach-Stern schwebt: so hoch über dem Fuß (gut über den Bauschen, nicht auf dem Weiß der Wolke), ein Stück vor
 * dem Gesicht zur Kuschelwolke hin. Vor dem weißen Grund der Wolkenwelt mit Umriss (`edge`, das Blau der Augen des
 * Wölkchens): Weiß auf Weiß sah man sonst nur seinen Schatten (#255 X5b Review)
 */
export const STERN_AT = { out: 0.9, z: 2.4, edge: AUFZUG_COLORS.eye } as const;

/**
 * Das Aufzug-Wölkchen einer Welt, wie sie es gemeldet hat: die Tür des Wolkenschlosses (`World.insides`), Blick hinein
 * gegen `outward`; ohne Tür (Schalter aus, Paket noch nicht da) undefined. Eine Quelle für Bau, Regeln und Bild
 */
export const aufzugOf = (world: Pick<World, 'insides' | 'doors'>): Aufzug | undefined => doorOf(world, 'wolkenschloss');

/**
 * Der Regenbogen des Andenkens: Fuß so weit quer neben der Mitte des Wölkchens (rechts, vom Boden aus gesehen), Bogen
 * so weit hinaus und so hoch (Halbachsen), so viele Stücke je Band, so dick ein Band, und so weit unter den Fuß sinkt er
 * hinten in den Dunst (Winkel unter der Waagrechten)
 */
export const ANDENKEN_BOGEN = { side: 1.7, rx: 2.4, rz: 2.8, n: 16, band: 0.2, dip: 0.45 } as const;

/**
 * Die Teile des Regenbogens um seinen Fuß (vorn heißt hinaus über den Himmel): sechs Bänder, außen das erste, vom Fuß
 * auf dem Wulst über den Himmel bis hinunter in den Dunst. Kein Gold, kein Rot
 */
export function andenkenParts(): Part[] {
  const A = ANDENKEN_BOGEN;
  const out: Part[] = [];
  WOLKENSCHLOSS_REGENBOGEN.forEach((color, band) => {
    const [rx, rz] = [A.rx - band * A.band, A.rz - band * A.band];
    const f0 = band * A.band; // jedes innere Band beginnt ein Stück weiter draußen, so stehen alle Füße auf dem Wulst
    for (let i = 0; i < A.n; i++) {
      const a = Math.PI - ((i + 0.5) / A.n) * (Math.PI + A.dip);
      const [f, z] = [f0 + rx + rx * Math.cos(a), rz * Math.sin(a)];
      out.push([
        f - 0.18,
        -0.25,
        z - A.band / 2,
        0.36,
        0.5,
        A.band,
        color,
        color,
        undefined,
        { halo: true, noShadow: true },
      ]);
    }
  });
  return out;
}

/** Das Andenken je Bild: der Regenbogen neben dem Aufzug-Wölkchen, sobald das Wolkenlied klingt */
export function andenkenBodies(state: State, world: World, a: Aufzug): RideBody[] {
  if (!aufzugOn() || !keepsakes(state.packs).includes('wolkenschloss')) return [];
  const [g0, g1] = a.gate as [Point, Point];
  const out = a.inward; // hinaus über den Himmel (`inward` zeigt vom Boden in die Tür)
  const [rx, ry] = RIGHT[a.inward]; // rechts, vom Boden zur Tür geschaut
  const [ox, oy] = STEP[out];
  const mid: [number, number] = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2];
  const x = mid[0] + rx * ANDENKEN_BOGEN.side + ox * 0.2;
  const y = mid[1] + ry * ANDENKEN_BOGEN.side + oy * 0.2;
  return [
    {
      id: 'wolken:andenken',
      key: 'wolken:andenken',
      x,
      y,
      z: world.cell(...g0).h,
      dir: out,
      parts: andenkenParts(),
      foot: 0,
      fixed: true,
      landmark: true,
      shine: true,
    },
  ];
}

/**
 * Das große Wolkentor (#355, Vater 31.12.2026: „ein großes Wolkentor oder Aufzug-Wolke“, so groß wie die Pyramide): Vorn
 * an der Tür ein niedriger Bogen aus Bauschen (`bogen`), nur so breit wie die Tür, mit dunkler Öffnung, in der das
 * Aufzug-Wölkchen sitzt; dahinter, über dem Himmel, ein Schloss aus Wolken (`burg`) mit dunklem Tor vorn und an beiden
 * Seiten, Fenstern und drei Türmen mit spitzen Dächern in Lila und Rosa (`turm`, das mittlere bis `spitze`). Hoch ist nur
 * das Schloss hinten: So verdeckt das Tor in 2D nichts neben der Tür (die Regenbogenplatte des Portals, #355 Review), und
 * 2D zeigt von Süden die Seite des Schlosses mit Tor und Fenstern. Schlafend sind die Fenster dunkel, wach leuchten sie
 * warm (kein Gold: Gold bleibt am Rand des wachen Wölkchens, dort steigt man auf). Im Rahmen der Tür (vorn zum Boden der
 * Kuschelwolke)
 */
export const WOLKENTOR = {
  bogen: { innen: 0.55, dick: 0.45, tief: 1.0, hoch: 2.7, sturz: 0.5 },
  burg: { vorn: -4.6, tief: 3.8, halb: 2.3, hoch: 6.0 },
  turm: { breit: 1.2, hoch: 2.0 },
  spitze: 11.2,
} as const;

/** Farben des Wolkentors: Bausche schlafend etwas grauer, Schatten, Dächer, Fenster, die dunklen Tore; kein Gold */
export const WOLKENTOR_COLORS = {
  puff: ['#eeeef8', '#ffffff'],
  puffTop: ['#f8f8ff', '#ffffff'],
  shade: ['#d6d6ea', '#e4e6f6'],
  roof: ['#b8a4dc', '#cdb4f0'],
  roofPink: ['#e4b4cc', '#f6c4dc'],
  window: ['#6a6f9c', '#fff0c8'],
  door: ['#4a4e7c', '#565c8c'],
  band: ['#f6d6e6', '#d6e8fa'],
} as const;
const W = WOLKENTOR_COLORS;
const TOR_PLAIN: Fine = { noShadow: true };
const TOR_GLOW: Fine = { halo: true, noShadow: true };

/** Ein Quader des Wolkentors, ohne Schatten (`TOR_PLAIN`), wenn nicht anders gesagt */
const p = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  c: string,
  t?: string,
  fine = TOR_PLAIN,
): Part => [f, r, z, d, w, h, c, t ?? c, undefined, fine];

/** Das Wolkentor im Rahmen der Tür (f nach vorn zum Boden, r rechts vom Blick des Tors, z über dem Boden) */
export function wolkentorParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { bogen: g, burg: b } = WOLKENTOR;
  const out: Part[] = [];
  const gf = -0.2 - g.tief; // Hinterkante des Bogens
  // der Bogen an der Tür: zwei Säulen aus Bauschen, oben ein Sturz, dahinter dunkel (dort sitzt das Wölkchen)
  for (const r0 of [-g.innen - g.dick, g.innen])
    out.push(p(gf, r0, 0, g.tief, g.dick, g.hoch, W.puff[i], W.puffTop[i]));
  out.push(
    p(
      gf - 0.1,
      -g.innen - g.dick - 0.1,
      g.hoch - 0.2,
      g.tief + 0.2,
      2 * (g.innen + g.dick) + 0.2,
      g.sturz,
      W.puff[i],
      W.puffTop[i],
    ),
  );
  out.push(p(gf, -g.innen, 0, 0.12, 2 * g.innen, g.hoch - 0.2, W.door[i], W.door[i]));
  out.push(p(-0.32, -g.innen, g.hoch - 0.36, 0.1, 2 * g.innen, 0.16, W.band[0], W.band[0]));
  // ein Steg aus Wolke vom Bogen zum Schloss, unten über dem Himmel
  out.push(p(b.vorn, -g.innen - g.dick, -0.8, gf - b.vorn + 0.1, 2 * (g.innen + g.dick), 0.8, W.shade[i], W.puff[i]));
  // das Schloss: eine Bank aus Wolken darunter, der Bau, obenauf ein Rand aus Bauschen
  const bf = b.vorn - b.tief; // Hinterkante
  out.push(p(bf - 0.3, -b.halb - 0.5, -1.0, b.tief + 0.6, 2 * b.halb + 1.0, 1.0, W.shade[i], W.puff[i]));
  out.push(p(bf, -b.halb, 0, b.tief, 2 * b.halb, b.hoch, W.puff[i], W.puffTop[i]));
  out.push(p(bf - 0.15, -b.halb - 0.15, b.hoch - 0.5, b.tief + 0.3, 2 * b.halb + 0.3, 0.6, W.puffTop[i], W.puffTop[i]));
  // dunkle Tore: vorn zum Bogen und an beiden Seiten (so sieht man es auch in 2D von Süden), darüber je zwei Fenster
  const win = (ff: number, rr: number, d: number, w: number, z: number) =>
    p(ff, rr, z, d, w, 0.55, W.window[i], W.window[i], wach ? TOR_GLOW : TOR_PLAIN);
  out.push(p(b.vorn - 0.02, -0.75, 0, 0.06, 1.5, 2.6, W.door[i], W.door[i]));
  out.push(win(b.vorn - 0.02, -1.6, 0.06, 0.45, 3.8), win(b.vorn - 0.02, 1.15, 0.06, 0.45, 3.8));
  for (const side of [-1, 1]) {
    const rr = side < 0 ? -b.halb - 0.04 : b.halb - 0.02;
    out.push(p(bf + b.tief / 2 - 0.7, rr, 0, 1.4, 0.06, 2.4, W.door[i], W.door[i]));
    out.push(win(bf + 0.5, rr, 0.45, 0.06, 3.6), win(bf + b.tief - 0.95, rr, 0.45, 0.06, 3.6));
  }
  return [...out, ...turmParts(wach, bf, b.hoch)];
}

/** Die drei Türme auf dem Schloss (`back` Hinterkante, `top` Oberkante des Baus): außen zwei, in der Mitte der höchste */
function turmParts(wach: boolean, back: number, top: number): Part[] {
  const i = wach ? 1 : 0;
  const { burg: b, turm, spitze } = WOLKENTOR;
  const out: Part[] = [];
  const towers: readonly (readonly [r: number, h: number, w: number, roof: readonly [string, string]])[] = [
    [-b.halb + turm.breit / 2 - 0.2, turm.hoch, turm.breit, W.roof],
    [b.halb - turm.breit / 2 + 0.2, turm.hoch, turm.breit, W.roofPink],
    [0, spitze - top - 1.75, turm.breit + 0.4, W.roof],
  ];
  for (const [r, h, w, roof] of towers) {
    const f0 = back + b.tief / 2 - w / 2;
    out.push(p(f0, r - w / 2, top, w, w, h, W.puff[i], W.puffTop[i]));
    // ein Fenster vorn und an beiden Seiten
    const fine = wach ? TOR_GLOW : TOR_PLAIN;
    const zw = top + h * 0.45;
    out.push(p(f0 + w - 0.02, r - 0.15, zw, 0.04, 0.3, 0.42, W.window[i], W.window[i], fine));
    for (const rr of [r - w / 2 - 0.02, r + w / 2 - 0.02])
      out.push(p(f0 + w / 2 - 0.15, rr, zw, 0.3, 0.04, 0.42, W.window[i], W.window[i], fine));
    let zz = top + h;
    for (const [k, rh] of [
      [1.15, 0.6],
      [0.75, 0.55],
      [0.35, 0.6],
    ] as const) {
      const ww = w * k;
      out.push(p(f0 + (w - ww) / 2, r - ww / 2, zz, ww, ww, rh, roof[i], roof[i]));
      zz += rh;
    }
  }
  return out;
}

/**
 * Das Wolkentor unten auf den Platz zugeschnitten (#355): unten schwebt es nur über offenem Himmel und dem Wulst am Rand,
 * nie über Wolkenboden, einer Brücke oder einem Tierplatz (`torFree`)
 */
export function wolkentorOf(world: World, a: Aufzug, l: TorLage, wach: boolean): Part[] {
  return placeTor(world, 'wolken', l, a.gate, wolkentorParts(wach));
}

/**
 * Das Aufzug-Wölkchen je Bild: schlafend oder wach, wach dazu der Wach-Stern, nach der Geschichte das Andenken (das nur
 * mit `WOLKENSCHLOSS_LIVE`; ohne ihn schläft das Wölkchen, #327)
 */
export function aufzugBodies(state: State, world: World, at: RideAt): RideBody[] {
  const a = aufzugOf(world);
  if (!a) return [];
  const wach = aufzugWach(state.packs, state.age);
  const face = BACK[a.inward]; // das Gesicht schaut zum Boden der Kuschelwolke
  const [g0, g1] = a.gate as [Point, Point];
  const [ix, iy] = STEP[a.inward];
  const mid: [number, number] = [(g0[0] + g1[0]) / 2 + ix * AUFZUG_OUT, (g0[1] + g1[1]) / 2 + iy * AUFZUG_OUT];
  const z = world.cell(...g0).h;
  const still = at.reduced || !!at.calm;
  const breath = wach ? 0 : aufzugBreath(at.now, still);
  const cloud: RideBody = {
    id: 'wolken:aufzug',
    key: `wolken:aufzug:${wach}:${breath}`,
    x: mid[0],
    y: mid[1],
    z,
    dir: face,
    parts: aufzugParts(AUFZUG_SIZE, wach ? 'wach' : 'schlaf', breath, wach),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  const l = torLage(a.gate, a.inward, z);
  const tor = torShown(
    world,
    'wolken:tor',
    wach ? 'wach' : 'zu',
    l,
    () => wolkentorOf(world, a, l, wach),
    at,
    [state.player.x, state.player.y],
    wach ? [] : a.porch,
    () => torKeep(world, l),
  );
  const keep = andenkenBodies(state, world, a);
  if (!wach) return [...tor, cloud, ...keep];
  const step = starStep(at.now, still, 300);
  const star: RideBody = {
    id: 'wolken:stern',
    key: `wolken:stern:${step}`,
    x: mid[0] - ix * STERN_AT.out,
    y: mid[1] - iy * STERN_AT.out,
    z: z + STERN_AT.z,
    dir: face,
    parts: sternParts(step, 0, STERN_AT.edge),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  return [...tor, cloud, star, ...keep];
}
