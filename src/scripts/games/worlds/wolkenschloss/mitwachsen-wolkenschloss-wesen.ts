// Das Wolkenschloss von innen – die Wesen (#255 X5, Schritt b; Hub-Seite „Das Wolkenschloss“, Wesen: „die Pusteln auf den
// Simsen, die Aufzug-Wölkchen mit Gesicht und das Federvögelchen“) – rein, ohne DOM. Die neutralen Regeln der Wesen
// (mitwachsen-inside-wesen.ts) tun den Rest: Sie kommen nie auf Jonas zu, melden sich einmal je Besuch, gesammelt wird
// keins.
// Seit Schritt b das erste Wesen: das große Aufzug-Wölkchen an der Tür (`T`). Es hat Jonas eben abgesetzt und wartet
// hinter der Tür im Wulst (ein Feld weiter als `T`, so steht es nie im Weg), mit dem Gesicht zu den Wegen. Kommt Jonas
// nah, lächelt es einmal (`near`); wer auf `T` tritt, steigt auf und fährt hinab (die neutrale Tür hinaus). Dazu tragen
// die Pendel-Wölkchen an den Lücken (mitwachsen-wolkenschloss-sprung.ts); die Pusteln und das Federvögelchen kommen mit
// den Zonen, in denen sie wohnen (Schritte c und d).
// Seit Schritt c (#255 X5c) die Wesen und Antworten von Schlosshof und Türmen:
// - Die Pusteln (Hub-Seite: „Bleibt Jonas stehen, pusten sie sich in eine Form, Herz, Stern, Alpaka, und schlafen wieder
//   ein“): fünf kleine Wolken auf den Simsen `p` im Hof, mit dem Gesicht in den Hof. Bleibt Jonas höchstens
//   `PUSTE_NAH` Felder vor einer stehen, pustet sich die nächste nach `PUSTE_STEH` Takten Stillstehen einmal in eine Form
//   (`pustelTick`, über die neutrale Antwort `beingSays`); erst nach dem nächsten Schritt und neuem Stehen wieder. Läuft
//   er in den Sims, antwortet sie ebenso (neutral). Nichts klingt von selbst, nichts im Takt.
// - Das kleine Aufzug-Wölkchen in der Torhalle (`q`, dort kommt mit Schritt d der Geheimweg an): Es wartet im Halt in
//   der Wand und lächelt einmal, wenn Jonas nah kommt, wie das große an der Tür.
// - Die Windharfe im lila Turm (`H`, Hub-Seite: „Die Windharfe klingt einmal, wenn er an ihr vorbeigeht“): ein Ding, das
//   antwortet (wie die Mühle der Glutküche), mit `near`: Kommt Jonas auf `HARFE_NAH` Schritte heran, klingt sie einmal je
//   Besuch; läuft er in sie hinein, klingt sie wieder.
// - Das Sternbild über dem Sternenzimmer (Hub-Seite: „Im Sternenzimmer leuchtet ein Sternbild auf, wenn Jonas sich in die
//   Mitte stellt“): ein Ding auf den vier Feldern der Mitte `m`, über das man geht (`steppedOn`, wie die Eiszapfen der
//   Eisgrotte). Tritt Jonas hinein, leuchtet es 6 s lang auf, einmal je Hineintreten.
// Das Federvögelchen kommt mit der Geschichte (Schritt d): Es zeigt, wo die nächste Feder liegt, und die Federn gibt es
// erst dort.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Wolkenschloss: Tür und Zone 1 (#255 X5b)“ und „Wolkenschloss:
// Zonen 2 und 3 (#255 X5c)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { STEP } from '../../mitwachsen-inside-look';
import { beingSays, stepsOnFoot, type BeingKind, type BeingPlan, type Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { HARFE, KUSCHEL, SIMS, STERNMITTE, WOLKENSCHLOSS_DOOR, WOLKENSCHLOSS_PLACE } from './mitwachsen-wolkenschloss';
import { WOLKENSCHLOSS_BUILT } from './mitwachsen-wolkenschloss-bau';
import { SCHLOSSHOF } from './mitwachsen-wolkenschloss-zonen';

/**
 * Die Arten der Wesen im Wolkenschloss: seit Schritt b das Aufzug-Wölkchen, seit Schritt c das kleine Aufzug-Wölkchen
 * in der Torhalle, die Pusteln, die Windharfe und das Sternbild
 */
export type WolkenschlossArt = 'aufzug' | 'aufzug-klein' | 'pustel' | 'harfe' | 'sternbild';

/** So viele Felder weit (zu Fuß) klingt die Windharfe, wenn Jonas an ihr vorbeigeht */
export const HARFE_NAH = 3;

/**
 * Was jede Art tut (Takte zu 100 ms): Die Aufzug-Wölkchen lächeln 2,5 s lang, wenn Jonas auf 3 Schritte nah kommt
 * (einmal je Besuch); eine Pustel hält ihre Form 2,5 s; die Windharfe klingt 3 s (einmal je Besuch von selbst, wenn
 * Jonas vorbeigeht); das Sternbild leuchtet 6 s. Keins rollt
 */
export const WOLKENSCHLOSS_ARTEN: Readonly<Record<WolkenschlossArt, BeingKind>> = {
  aufzug: { answer: 25, near: 3 },
  'aufzug-klein': { answer: 25, near: 3 },
  pustel: { answer: 25 },
  harfe: { answer: 30, near: HARFE_NAH },
  sternbild: { answer: 60, steppedOn: true },
};

/** Ein Wesen des Wolkenschlosses im Plan (neutral `BeingOnPlan`) */
export type WolkenschlossWesenPlan = BeingOnPlan & { readonly kind: WolkenschlossArt };

/** Die Tür `T` im Plan (zwei Felder nebeneinander, Zeile wie im Text), links zuerst */
const DOOR = planCells(WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_DOOR.floor, WOLKENSCHLOSS_DOOR.ch).sort(
  (a, b) => a[0] - b[0],
);

/**
 * Das große Aufzug-Wölkchen: im Wulst gleich hinter der Tür (eine Zeile unter dem linken Feld von `T`, das zweite Feld
 * daneben), Blick zu den Wegen (nach Norden im Plan)
 */
export const WOLKENSCHLOSS_WESEN_PLAN: readonly WolkenschlossWesenPlan[] = DOOR.length
  ? [
      {
        id: 'aufzug-tuer',
        kind: 'aufzug',
        floor: WOLKENSCHLOSS_DOOR.floor,
        at: [DOOR[0]![0], DOOR[0]![1] + 1],
        look: [0, -1],
        more: [[DOOR[0]![0] + 1, DOOR[0]![1] + 1]],
      },
    ]
  : [];

/** Felder eines Zeichens im Plan einer Zone, von links nach rechts, dann von oben */
const sorted = (floor: string, ch: string) =>
  planCells(WOLKENSCHLOSS_PLACE, floor, ch).sort((a, b) => a[1] - b[1] || a[0] - b[0]);

/**
 * Seit Schritt c die Wesen von Hof und Türmen. Die Pusteln auf den fünf Simsen `p` (zwei in der Westwand, drei in der
 * Südwand über der Torhalle), je mit dem Blick zum Boden davor; das kleine Aufzug-Wölkchen auf seinen zwei Feldern `q`
 * mit dem Blick in den Hof (nach Norden im Plan); die Windharfe auf ihren zwei Feldern `H` in der Nordwand des lila
 * Turms, Blick in den Turm; das Sternbild auf den vier Feldern der Mitte `m`
 */
export const ZONEN_2_UND_3: readonly WolkenschlossWesenPlan[] = (() => {
  const out: WolkenschlossWesenPlan[] = [];
  const walk = (c: number, r: number) => WOLKENSCHLOSS_PLACE.walk(SCHLOSSHOF.rows[r]?.[c] ?? '#');
  sorted('schlosshof', SIMS).forEach(([c, r], i) => {
    const look = (
      [
        [1, 0],
        [-1, 0],
        [0, -1],
        [0, 1],
      ] as const
    ).find(([dc, dr]) => walk(c + dc, r + dr)) ?? [0, -1];
    out.push({ id: `pustel-${i + 1}`, kind: 'pustel', floor: 'schlosshof', at: [c, r], look });
  });
  const q = sorted('schlosshof', KUSCHEL.back);
  if (q[0])
    out.push({
      id: 'aufzug-hof',
      kind: 'aufzug-klein',
      floor: 'schlosshof',
      at: q[0],
      look: [0, -1],
      more: q.slice(1),
    });
  const h = sorted('tuerme', HARFE);
  if (h[0]) out.push({ id: 'harfe', kind: 'harfe', floor: 'tuerme', at: h[0], look: [0, 1], more: h.slice(1) });
  const m = sorted('tuerme', STERNMITTE);
  if (m[0])
    out.push({ id: 'sternbild', kind: 'sternbild', floor: 'tuerme', at: m[0], look: [0, -1], more: m.slice(1) });
  return out;
})();

/** Alle Wesen des Wolkenschlosses im Plan: seit Schritt b das große Aufzug-Wölkchen, seit Schritt c die von Hof und Türmen */
export const WOLKENSCHLOSS_ALLE_WESEN: readonly WolkenschlossWesenPlan[] = [
  ...WOLKENSCHLOSS_WESEN_PLAN,
  ...ZONEN_2_UND_3,
];

/** Die Wesen der gebauten Zonen auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const wolkenschlossWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_BUILT, WOLKENSCHLOSS_ALLE_WESEN);

/** Die Wesen des Wolkenschlosses für die neutralen Regeln (`withBeings`) und das Bild */
export const WOLKENSCHLOSS_WESEN: Beings = {
  pack: 'wolkenschloss',
  realm: 'wolkenschloss',
  kinds: WOLKENSCHLOSS_ARTEN,
  of: wolkenschlossWesenOf,
};

/** So viele Takte (100 ms) muss Jonas stillstehen, bis eine Pustel sich in eine Form pustet */
export const PUSTE_STEH = 10;
/**
 * So nah muss Jonas einer Pustel sein, damit sie sich pustet: so viele Schritte zu Fuß bis zum Feld vor ihrem Sims (wie
 * `near` der neutralen Wesen, nie durch Wände; Review X5c: nicht schräg über die Karte)
 */
export const PUSTE_NAH = 3;

/**
 * Je Takt (`InsideRules.tick`): Steht Jonas genau `PUSTE_STEH` Takte still (`State.still`, jeder Schritt setzt es auf
 * 0, so geschieht es einmal je Stehenbleiben) und erreicht er das Feld vor einer Pustel in höchstens `PUSTE_NAH`
 * Schritten zu Fuß (`stepsOnFoot`), pustet sich die nächste in eine Form (die neutrale Antwort `beingSays`: nicht,
 * solange sie noch antwortet)
 */
export function pustelTick(s: State, world: World, events: GameEvent[]) {
  if (s.still !== PUSTE_STEH || s.ride || world.realm(s.player.x, s.player.y) !== 'wolkenschloss') return;
  const me: Point = [s.player.x, s.player.y];
  const near = wolkenschlossWesenOf(world)
    .filter((b) => b.kind === 'pustel')
    .map((b) => {
      const [x, y] = b.cells[0]!;
      const [dx, dy] = STEP[b.dir];
      return { b, d: stepsOnFoot(world, 'wolkenschloss', me, [x + dx, y + dy], PUSTE_NAH) };
    })
    .filter((n): n is { b: BeingPlan; d: number } => n.d !== undefined)
    .sort((a, b) => a.d - b.d)[0];
  if (near) beingSays(WOLKENSCHLOSS_WESEN, s, world, near.b.id, events);
}

/** Die Regeln drinnen samt den Pusteln: alles wie bisher (`rules`), dazu im Takt `pustelTick` */
export function withPusteln(rules: InsideRules): InsideRules {
  return {
    ...rules,
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      pustelTick(s, world, events);
    },
  };
}
