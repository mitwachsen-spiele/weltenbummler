// Das Wolkenschloss von innen – Bild und Ton der Geschichte (#255 X5d), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Alles als Körper (`RideBody`, wie die Geschichte der anderen Orte), nur in der Zone der Figur:
// - Die Federn an ihrem Platz: eine kleine leuchtende Feder in ihrer Farbe, die eine Handbreit über dem Boden schwebt und
//   sich langsam wiegt (nach der Uhr; still bei reduzierter Bewegung). Trägt Jonas sie oder hängt sie an einer Glocke,
//   liegt sie dort nicht mehr.
// - Die vier Glocken im Saal: je eine Glocke aus hellem Wolkenstein, die unter einem kleinen Wölkchen über ihrem Kissen
//   hängt. Läutet sie, schwingt sie sanft aus (2,5 s, still: kein Schwingen). Hängt ihre Feder an ihr, steckt die Feder
//   oben im Wölkchen, und die Glocke leuchtet in der Farbe der Feder.
// - Der Regenbogen: Spielt das Schloss das Wolkenlied, wächst über den Glocken in 6 s ein Regenbogen in Pastell von links
//   nach rechts; er bleibt (still: gleich ganz).
// - Das Federvögelchen: ein kleiner runder Vogel in Weiß und Himmelblau mit lila Flügeln, der über seinem Ziel flattert
//   (`vogelZiel`), Blick zu Jonas; ändert sich das Ziel, hüpft er in einem Bogen hinüber (0,8 s, still: gleich drüben).
// - Die Kuschelwand in der Westwand des Saals: dicke Kissen in Rosa und Lila. Läuft Jonas hinein, geben sie nach und
//   rücken zur Seite, dahinter schimmert es rosa, und das kleine Aufzug-Wölkchen wartet. Daneben derselbe Wegweiser wie
//   auf der Lichtung, mit dem Bett (#255 K3, hinter `WEGWEISER_LIVE`, neutral `geheimBodies`).
// Gold nur, wo es Aktion ist (die Kissen unter den Glocken, im Aussehen), kein Rot. Töne nur als Antwort, leise, kurz, aus
// der C-Pentatonik (Liste „Alle Töne im Wolkenschloss“ in docs/games/wolkenschloss.md); kein „Pling, fertig“.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Zone 4 und die Geschichte (#255 X5d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { aufzugParts } from '../../../../data/games/mitwachsen-aufzug-model';
import { WOLKENSCHLOSS_REGENBOGEN } from '../../../../data/games/mitwachsen-geheimorte';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import { geheimBodies } from '../../mitwachsen-inside-geheim-look';
import { STEP } from '../../mitwachsen-inside-look';
import { placeUp, zoneOf } from '../../mitwachsen-inside-zonen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { WOLKENSCHLOSS_PLACE } from './mitwachsen-wolkenschloss';
import {
  FEDER_ARTEN,
  FEDER_FARBEN,
  FEDER_TON,
  GLOCKE,
  HUEPFER,
  LIED,
  geschichteOf,
  hangs,
  kuschelOf,
  kuschelOpen,
  progressOf,
  thingOf,
  vogelZiel,
  wolkenschlossStory,
  zielAt,
  type Feder,
} from './mitwachsen-wolkenschloss-geschichte';
import { KIEL } from './mitwachsen-wolkenschloss-hand';

/** Farben der Geschichte: Glocken aus Wolkenstein, das Wölkchen darüber, der Vogel, die Kuschelwand; kein Gold, kein Rot */
export const GESCHICHTE_COLORS = {
  bell: '#eeedf8',
  bellTop: '#fbfaff',
  bellShade: '#d6d3ea',
  clapper: '#c9bfe6',
  cloud: '#fbfcff',
  cloudShade: '#e6ebf8',
  cord: '#d9cdf3',
  bird: '#fbfaff',
  birdBelly: '#d8eefd',
  wing: '#cdbff0',
  beak: '#f6c9a8',
  eye: '#4a4a6a',
  cushion: '#f7c6d9',
  cushionTop: '#fbe0ea',
  cushion2: '#dccff5',
  cushion2Top: '#ece5fb',
  glowPink: '#ffe6f0',
  glowCore: '#fff4f8',
} as const;
const C = GESCHICHTE_COLORS;
const SOFT: Fine = { noShadow: true };
const GLOW: Fine = { halo: true, noShadow: true };
const QUILT: Fine = { skin: 'quilt', noShadow: true };

/** Still: keine Bewegung im Bild (reduzierte Bewegung, „Kamera bewegen: aus“) */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Ein Quader um die Mitte (vorn `f`, rechts `r`), unten `z` */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine: Fine = SOFT,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

const body = (id: string, k: string, x: number, y: number, z: number, dir: Dir, parts: Part[]): RideBody => ({
  id,
  key: k,
  x,
  y,
  z,
  dir,
  parts,
  landmark: true,
  fixed: true,
  foot: 0,
});

/* ---------- Federn ---------- */

/** So hoch schwebt eine Feder an ihrem Platz über dem Boden, so weit wiegt sie sich, so lang dauert es (ms) */
export const FEDER_SCHWEBE = { z: 0.35, bob: 0.08, period: 5200 } as const;

/**
 * Eine Feder an ihrem Platz: aufrecht, der weiße Kiel, die Fahne in ihrer Farbe in drei Stufen nach oben spitz, die Mitte
 * leuchtet; etwas größer als in der Hand, damit man sie von weitem sieht
 */
export function federParts(f: Feder, z = 0): Part[] {
  const { color, light } = FEDER_FARBEN[f];
  return [
    bx(0, 0, z, 0.06, 0.06, 0.8, KIEL),
    bx(0, 0, z + 0.14, 0.08, 0.34, 0.26, color, light, GLOW),
    bx(0, 0.02, z + 0.4, 0.08, 0.26, 0.22, color, light, GLOW),
    bx(0, 0.04, z + 0.62, 0.08, 0.14, 0.16, light, light, GLOW),
  ];
}

/** Wie hoch sich die Feder gerade wiegt: drei Stufen langsam nach der Uhr; still in der Mitte */
export const federBob = (now: number, quiet: boolean, shift = 0): number =>
  quiet ? 0 : Math.round(Math.sin(((now + shift) / FEDER_SCHWEBE.period) * Math.PI * 2));

/** Die Federn, die noch an ihrem Platz liegen (nicht getragen, nicht an einer Glocke), in der Zone der Figur */
function federBodies(world: World, state: State, at: RideAt, zone: string, toward: Dir): RideBody[] {
  const story = wolkenschlossStory(world);
  const st = geschichteOf(state.packs);
  const quiet = still(at);
  return FEDER_ARTEN.flatMap((f, i): RideBody[] => {
    const p = story.federAt[f];
    if (!p || hangs(st, f) || state.thing === thingOf(f)) return [];
    if (zoneOf(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, p) !== zone) return [];
    const bob = federBob(at.now, quiet, i * 1300);
    const z = FEDER_SCHWEBE.z + bob * FEDER_SCHWEBE.bob;
    return [
      {
        ...body(
          `innen:feder:${f}`,
          `innen:feder:${f}:${bob}`,
          p[0] + 0.5,
          p[1] + 0.5,
          world.cell(...p).h,
          toward,
          federParts(f, z),
        ),
        shine: true,
      },
    ];
  });
}

/* ---------- Glocken ---------- */

/** Wo eine Glocke hängt (über ihrem Kissen): Unterkante, Höhe, Wölkchen darüber */
export const GLOCKE_FORM = { z: 1.7, h: 0.9, w: 0.9, cloud: 2.85 } as const;

/**
 * Eine Glocke unter ihrem Wölkchen, um die Mitte ihres Kissens: unten der breite Rand, darüber der Leib, oben die Krone,
 * innen der Klöppel; eine Schnur hinauf ins Wölkchen. `swing` (−2 … 2): so weit schwingt sie gerade zur Seite; `feder`:
 * ihre Feder steckt oben im Wölkchen, und die Glocke leuchtet in deren Farbe
 */
export function glockeParts(swing: number, feder?: Feder): Part[] {
  const G = GLOCKE_FORM;
  const s = swing * 0.07; // zur Seite (quer), unten mehr als oben
  const tint = feder ? FEDER_FARBEN[feder] : undefined;
  const [bell, top] = tint ? [tint.light, '#ffffff'] : [C.bell, C.bellTop];
  const fine = tint ? GLOW : SOFT;
  const out: Part[] = [
    // das Wölkchen, an dem sie hängt
    bx(0, 0, G.cloud, 1.1, 1.3, 0.32, C.cloudShade, C.cloud),
    bx(0, -0.3, G.cloud + 0.22, 0.7, 0.6, 0.22, C.cloud, C.cloud),
    bx(0, 0.28, G.cloud + 0.2, 0.7, 0.6, 0.24, C.cloud, C.cloud),
    // die Schnur
    bx(0, s * 0.3, G.z + G.h, 0.05, 0.05, G.cloud - G.z - G.h, C.cord),
    // die Krone, der Leib in zwei Stufen, der breite Rand
    bx(0, s * 0.5, G.z + G.h - 0.16, 0.26, 0.26, 0.16, C.bellShade, bell, fine),
    bx(0, s * 0.7, G.z + 0.42, G.w * 0.62, G.w * 0.62, G.h - 0.58, bell, top, fine),
    bx(0, s * 0.85, G.z + 0.14, G.w * 0.82, G.w * 0.82, 0.3, bell, top, fine),
    bx(0, s, G.z, G.w, G.w, 0.14, C.bellShade, bell, fine),
    // der Klöppel unten heraus
    bx(0, s * 1.4, G.z - 0.12, 0.16, 0.16, 0.16, C.clapper),
  ];
  if (feder) {
    // die Feder obenauf im Wölkchen, schräg wie hineingesteckt
    const { color, light } = FEDER_FARBEN[feder];
    out.push(
      bx(0, 0.1, G.cloud + 0.3, 0.06, 0.06, 0.55, KIEL),
      bx(0, 0.1, G.cloud + 0.4, 0.08, 0.28, 0.2, color, light, GLOW),
      bx(0, 0.12, G.cloud + 0.6, 0.08, 0.2, 0.18, color, light, GLOW),
    );
  }
  return out;
}

/** Wie weit die Glocke gerade schwingt (`p` 0 … 1 seit dem Läuten): hin und her, nach und nach weniger; still nie */
export function swingOf(p: number, quiet: boolean): number {
  if (quiet || p >= 1) return 0;
  return Math.round(Math.sin(p * Math.PI * 5) * 2 * (1 - p));
}

/** Die vier Glocken über den Kissen im Saal */
function glockenBodies(world: World, state: State, at: RideAt, up: Dir): RideBody[] {
  const story = wolkenschlossStory(world);
  const st = geschichteOf(state.packs);
  const quiet = still(at);
  const t = state.tick + at.frac;
  return story.glocken.map((g) => {
    const feder = st.glocken[g.id];
    const rang = st.klang[g.id];
    const swing = swingOf(rang === undefined ? 1 : progressOf(rang, t, GLOCKE), quiet);
    const [c0] = g.cells as [Point];
    return {
      ...body(
        `innen:${g.id}`,
        `innen:glocke:${feder ?? '-'}:${swing}`,
        g.mitte[0] + 0.5,
        g.mitte[1] + 0.5,
        world.cell(...c0).h,
        up,
        glockeParts(swing, feder),
      ),
      ...(feder && { shine: true as const }),
      aloft: true as const,
    };
  });
}

/* ---------- Regenbogen ---------- */

/** Der Regenbogen über den Glocken: so breit (halbe Spanne quer), so hoch, so viele Stücke je Band, so dick ein Band */
export const BOGEN = { rx: 6.2, rz: 4.2, base: 0.2, n: 24, band: 0.22, vor: 1.5 } as const;

/**
 * Der Regenbogen über dem Saal (`p` 0 … 1, wie weit er gewachsen ist, von links nach rechts): sechs Bänder in Pastell
 * (`WOLKENSCHLOSS_REGENBOGEN`, dieselben wie draußen), quer zum Blick, außen das erste
 */
export function bogenParts(p: number): Part[] {
  const B = BOGEN;
  const out: Part[] = [];
  const shown = Math.round(B.n * p);
  WOLKENSCHLOSS_REGENBOGEN.forEach((color, band) => {
    const [rx, rz] = [B.rx - band * B.band, B.rz - band * B.band];
    for (let i = 0; i < shown; i++) {
      const a = Math.PI - ((i + 0.5) / B.n) * Math.PI; // von links (π) nach rechts (0)
      const [r, z] = [rx * Math.cos(a), B.base + rz * Math.sin(a)];
      out.push(bx(0, r, z - B.band / 2, 0.12, 0.62, B.band, color, color, GLOW));
    }
  });
  return out;
}

/** Der Regenbogen, sobald das Wolkenlied klingt: wächst in `LIED` Takten, dann bleibt er (still: gleich ganz) */
function bogenBodies(world: World, state: State, at: RideAt, up: Dir): RideBody[] {
  const st = geschichteOf(state.packs);
  if (st.fertig === undefined) return [];
  const story = wolkenschlossStory(world);
  const gs = story.glocken;
  if (!gs[0]) return [];
  const p = still(at) ? 1 : Math.round(progressOf(st.fertig, state.tick + at.frac, LIED) * 12) / 12;
  const [mx, my] = [
    gs.reduce((a, g) => a + g.mitte[0], 0) / gs.length,
    gs.reduce((a, g) => a + g.mitte[1], 0) / gs.length,
  ];
  const [fx, fy] = STEP[up];
  const x = mx + 0.5 + fx * BOGEN.vor;
  const y = my + 0.5 + fy * BOGEN.vor;
  return [
    {
      ...body(
        'innen:regenbogen',
        `innen:regenbogen:${p.toFixed(2)}`,
        x,
        y,
        world.cell(...(gs[0].cells[0] as Point)).h,
        up,
        bogenParts(p),
      ),
      shine: true,
      aloft: true,
    },
  ];
}

/* ---------- Federvögelchen ---------- */

/** So hoch flattert das Federvögelchen über seinem Ziel, so hoch ist sein Bogen beim Hüpfen */
export const VOGEL = { z: 1.35, hop: 0.9 } as const;

/** Das Federvögelchen: ein runder Leib, Kopf, ein kurzer Schnabel in Pfirsich, zwei lila Flügel (`wing` oben oder unten) */
export function vogelParts(wing: 0 | 1): Part[] {
  const wz = wing ? 0.2 : 0.06;
  return [
    bx(-0.02, 0, 0, 0.3, 0.26, 0.24, C.birdBelly, C.bird),
    bx(0.12, 0, 0.18, 0.18, 0.18, 0.17, C.bird, C.bird),
    bx(0.24, 0, 0.24, 0.07, 0.06, 0.05, C.beak),
    bx(0.2, -0.06, 0.28, 0.02, 0.035, 0.035, C.eye),
    bx(0.2, 0.06, 0.28, 0.02, 0.035, 0.035, C.eye),
    bx(-0.2, 0, 0.12, 0.12, 0.1, 0.06, C.wing),
    bx(0, -0.2, wz, 0.18, 0.14, 0.05, C.wing),
    bx(0, 0.2, wz, 0.18, 0.14, 0.05, C.wing),
  ];
}

/** Die Richtung von (x, y) zu Jonas (eine der vier, wie die Figur sich dreht) */
function toward(dx: number, dy: number): Dir {
  return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'e' : 'w') : dy >= 0 ? 's' : 'n';
}

/** Das Federvögelchen im Bild: über seinem Ziel, hüpft vom vorigen herüber; die Flügel schlagen langsam (still nie) */
function vogelBodies(world: World, state: State, at: RideAt, zone: string): RideBody[] {
  const ziel = vogelZiel(state, world);
  if (!ziel) return [];
  const st = geschichteOf(state.packs);
  const quiet = still(at);
  let [x, y] = ziel.at;
  let lift = 0;
  const von = st.von !== undefined && st.vogel === ziel.id ? zielAt(world, st.von) : undefined;
  const p = st.hops === undefined ? 1 : progressOf(st.hops, state.tick + at.frac, HUEPFER);
  if (von && von.zone === zone && p < 1 && !quiet) {
    const q = Math.round(p * 8) / 8;
    x = von.at[0] + (x - von.at[0]) * q;
    y = von.at[1] + (y - von.at[1]) * q;
    lift = Math.sin(q * Math.PI) * VOGEL.hop;
  }
  const wing = quiet ? 0 : ((Math.floor(at.now / 450) % 2) as 0 | 1);
  const dir = toward(state.player.x - x, state.player.y - y);
  const h = world.cell(Math.floor(ziel.at[0]), Math.floor(ziel.at[1])).h;
  return [
    {
      ...body(
        'innen:federvogel',
        `innen:federvogel:${wing}`,
        x + 0.5,
        y + 0.5,
        h + VOGEL.z + lift,
        dir,
        vogelParts(wing),
      ),
      aloft: true,
    },
  ];
}

/* ---------- Kuschelwand ---------- */

/** So flach ist das kleine Aufzug-Wölkchen in der Öffnung der Kuschelwand (Anteil seiner Tiefe) */
export const KUSCHEL_FLACH = 0.3;

/**
 * Die Kuschelwand (`p` 0 … 1: so weit gibt sie nach): vier dicke Kissen in Rosa und Lila vor der Wand (vorn bei 0,5,
 * über 2 Felder, zwei übereinander). Offen rücken sie zur Seite und werden flacher, dahinter schimmert es rosa, und
 * das kleine Aufzug-Wölkchen wartet lachend (`aufzugParts`, dasselbe Modell wie überall)
 */
export function kuschelParts(p: number): Part[] {
  const out: Part[] = [];
  const squeeze = 1 - 0.7 * p; // so breit bleibt jedes Kissen
  for (const side of [-1, 1] as const)
    for (const row of [0, 1] as const) {
      const w = 0.95 * squeeze;
      const r = side * (1 - w / 2 - 0.02);
      const [color, top] = (row + (side > 0 ? 1 : 0)) % 2 ? [C.cushion2, C.cushion2Top] : [C.cushion, C.cushionTop];
      const deep = 0.34 + 0.08 * row;
      out.push([0.5 - deep, r - w / 2, row * 0.95 + 0.02, deep + 0.02, w, 0.92, color, top, undefined, QUILT]);
    }
  if (p > 0) {
    out.push([0.56, -0.9, 0, 0.04, 1.8, 1.9, C.glowPink, C.glowPink, undefined, SOFT]);
    out.push([0.55, -0.5, 0.4, 0.02, 1.0, 1.0, C.glowCore, C.glowCore, undefined, GLOW]);
    // das kleine Aufzug-Wölkchen in der Öffnung, Blick zu Jonas (um 180° gedreht und flach gedrückt: Es lugt aus der
    // Wand, dahinter ist Mauer); das Gesicht sieht man nur von vorn, also ohne die Marke `f` (sie hieße hier: hinten)
    for (const [f, r, z, lf, wr, h, color, top, , fine] of aufzugParts(0.5, 'lacht'))
      out.push([
        0.36 - (f + lf) * KUSCHEL_FLACH,
        r,
        z + 0.5 * p,
        lf * KUSCHEL_FLACH,
        wr,
        h,
        color,
        top,
        undefined,
        fine,
      ]);
  }
  return out;
}

/** Die Kuschelwand und der Wegweiser daneben (neutral wie jede Geheimwand, `geheimBodies`) */
function kuschelBodies(world: World, state: State, at: RideAt): RideBody[] {
  const open = kuschelOpen(state.packs);
  return kuschelOf(world).flatMap((g) =>
    geheimBodies(world, g, open[g.id], state.tick, at, 'kuschelwand', kuschelParts),
  );
}

/** Alles der Geschichte im Bild, nur in der Zone der Figur (die anderen Zonen sind eigene Karten, nicht zu sehen) */
export function geschichteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('wolkenschloss') || world.realm(state.player.x, state.player.y) !== 'wolkenschloss')
    return [];
  if (!wolkenschlossStory(world).glocken.length) return [];
  const me: Point = [state.player.x, state.player.y];
  const zone = zoneOf(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, me);
  if (!zone) return [];
  const up = placeUp(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  const down = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[up];
  const out = [...federBodies(world, state, at, zone, down), ...vogelBodies(world, state, at, zone)];
  if (zone === 'glockensaal')
    out.push(
      ...glockenBodies(world, state, at, up),
      ...bogenBodies(world, state, at, up),
      ...kuschelBodies(world, state, at),
    );
  return out;
}

/* ---------- Töne ---------- */

/** Ein weicher Ton: Sinus, leise, sofort oder nach `delay` s */
const ton = (hz: number, len: number, gain: number, delay = 0): Scored => [hz, len, 'sine', gain, 1, delay];
/** Eine Glocke: der Ton und leise die Oktave darüber, lang ausklingend */
const glocke = (hz: number, gain: number, delay = 0): Scored[] => [
  ton(hz, 1.6, gain, delay),
  ton(hz * 2, 0.9, gain * 0.3, delay),
];

/**
 * Die Töne der Geschichte (Art im Ereignis `innenwesen`), alle nur als Antwort, leise, C-Pentatonik:
 * - 'feder:<f>': Jonas nimmt eine Feder, ihr Ton ganz leise, dann eine Quarte darunter
 * - 'glocke:<f>': eine Glocke mit Feder läutet in deren Ton; 'glocke': eine Glocke ohne Feder, weich und tief (C5)
 * - 'lied': das Wolkenlied, die vier Töne aufwärts und zurück, darunter ein weiches Rauschen
 * - 'vogel': das Federvögelchen tschilpt zwei kurze hohe Töne (E6, G6)
 * - 'kuschelwand': „flupp“, ein weiches Rauschen und ein tiefes G4, das hinabgleitet
 */
export const GESCHICHTE_TOENE: Readonly<Record<string, readonly Scored[]>> = {
  ...Object.fromEntries(
    FEDER_ARTEN.map((f) => [`feder:${f}`, [ton(FEDER_TON[f], 0.5, 0.012), ton(FEDER_TON[f] * 0.75, 0.6, 0.008, 0.12)]]),
  ),
  ...Object.fromEntries(FEDER_ARTEN.map((f) => [`glocke:${f}`, glocke(FEDER_TON[f], 0.018)])),
  glocke: glocke(523.25, 0.012),
  lied: [
    [600, 1.4, RAUSCHEN, 0.008, 1, 0],
    ...[...FEDER_ARTEN, 'harfe', 'stern', 'hof']
      .map((f, i) => glocke(FEDER_TON[f as Feder], 0.016, 0.2 + i * 0.42))
      .flat(),
  ],
  vogel: [ton(1318.51, 0.08, 0.008), ton(1567.98, 0.1, 0.008, 0.11)],
  kuschelwand: [
    [380, 0.3, RAUSCHEN, 0.01, 1, 0],
    [392, 0.3, 'sine', 0.012, 0.749, 0.05],
  ],
};

/** Ton zu einem Ereignis der Geschichte; ein anderes: undefined */
export function geschichteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen') return undefined;
  const t = GESCHICHTE_TOENE[e.who];
  return t?.map((s): Scored => [...s]);
}
