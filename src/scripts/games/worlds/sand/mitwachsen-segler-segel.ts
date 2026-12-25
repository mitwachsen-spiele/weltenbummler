// Ausstellen des Segels am Sandsegler (#217 Aufgabe 9b) – rein, ohne DOM und Three.js: zu welcher Seite Baum und Segel
// längs der Fahrt und am Halt ausstehen (`sheetsOf`, `sheetAt`). Seit dem Review der Wüste (#217, Vorschlag 9) eigene
// Datei: Auch die Regeln brauchen es, damit die Figur am Halt auf der Seite gegenüber dem Segel aussteigt (`boomSide`,
// `Vehicle.exit` in mitwachsen-segler-fahrt.ts); vorher stand sie auf der Lichtung oft unter dem Tuch. Das Bild
// (mitwachsen-segler-look.ts) rechnet mit denselben Zahlen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import { pointAt as pointOn, type Bend } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import { PER, wrap } from '../../../../lib/games/facing';
import { SHEET_MAX, SHEET_STEP } from '../../../../data/games/worlds/sand/mitwachsen-segler-model';

/**
 * Zur Kamera ausstellen (#217 Aufgabe 9b): Die Kamera schaut aus Süden (2D immer, 3D in der Wüste immer); ein Segel, das
 * längs auf sie zu oder von ihr weg zeigt, sähe sie nur als Strich. Darum stellt der Wagen Baum und Segel zu der Seite
 * aus, auf der das Tuch quer im Bild steht (Ost–West), höchstens `SHEET_MAX` Stufen. Die Seite wechselt erst, wenn die
 * andere um so viel besser ist (|cos| des Baums, Hysterese), und dann weich über `GYBE` Felder (wie eine Halse)
 */
const GYBE_MARGIN = 0.3;
export const GYBE = 10;

/**
 * Wie weit (Bogenmaß, rechts positiv) der Baum zur Seite `side` (1 rechts, −1 links) am besten aussteht, wenn das Heck
 * in Richtung `back` zeigt (Winkel der Karte, y nach Süden): der Baum (Richtung `back` − Ausstellen) möglichst nach Osten
 * oder Westen, quer im Bild; dazu, wie quer er dann steht (|cos|, 1 ganz quer)
 */
export function sheetFor(back: number, side: 1 | -1): { sheet: number; across: number } {
  const max = SHEET_MAX * SHEET_STEP;
  let best = { sheet: 0, across: -1 };
  for (const target of [0, Math.PI]) {
    const want = wrap(back - target);
    const sheet = side > 0 ? Math.max(0, Math.min(max, want)) : Math.max(-max, Math.min(0, want));
    const across = Math.abs(Math.cos(back - sheet));
    if (across > best.across + 1e-9) best = { sheet, across };
  }
  return best;
}

const sheets = new WeakMap<Bend, number[][]>();
/**
 * Ausstellen des Segels längs der Fahrt (in Stufen zu `SHEET_STEP`, gebrochen, rechts positiv), `PER` Proben je Feld vom
 * Anfang dieser Fahrt an, je Bogen und Richtung einmal: je Probe zur Seite, auf der das Tuch quer im Bild steht (`sheetFor`, mit
 * Hysterese), dann über `GYBE` Felder gemittelt (ein Wechsel der Seite schwingt weich über die Mitte)
 */
export function sheetsOf(b: Bend, back: boolean): readonly number[] {
  let l = sheets.get(b);
  if (!l) sheets.set(b, (l = []));
  const k = +back;
  if (!l[k]) {
    const n = b.arcs.length - 1;
    const raw: number[] = [];
    let side: 1 | -1 = 1;
    for (let i = 0; i <= n * PER; i++) {
      const at = Math.PI + yawAt(b, arcAt(b.arcs, back ? n - i / PER : i / PER), back);
      const [mine, other] = [sheetFor(at, side), sheetFor(at, side > 0 ? -1 : 1)];
      if (i === 0 ? other.across > mine.across : other.across > mine.across + GYBE_MARGIN) {
        side = side > 0 ? -1 : 1;
        raw.push(other.sheet);
      } else raw.push(mine.sheet);
    }
    const half = Math.round((GYBE * PER) / 2);
    // gleich breit gemittelt bis an die Enden (dort zählt der Halt mehrfach): sonst schwänge es dort schneller
    const end = raw.length - 1;
    l[k] = raw.map((_, i) => {
      let sum = 0;
      for (let j = i - half; j <= i + half; j++) sum += raw[Math.max(0, Math.min(end, j))]!;
      return sum / (2 * half + 1) / SHEET_STEP;
    });
  }
  return l[k];
}

/**
 * Ausstellen bei Fortschritt `q` (Felder ab dem Anfang dieser Fahrt), zwischen den Proben gleitend, erst dann auf ganze
 * Stufen gerundet: So schwingt es je Bild höchstens um eine Stufe
 */
export function sheetAt(b: Bend, back: boolean, q: number): number {
  const s = sheetsOf(b, back);
  const at = Math.max(0, Math.min(s.length - 1, q * PER));
  const i = Math.floor(at);
  const v = s[i]! + ((s[Math.min(s.length - 1, i + 1)] ?? s[i]!) - s[i]!) * (at - i);
  return Math.round(v) || 0; // nie −0
}

/** Kurs auf dem Bogen bei der Stelle `s` in Fahrtrichtung (heim umgekehrt) */
export const yawAt = (b: Bend, s: number, back: boolean) => pointOn(b.curve, s).yaw + (back ? Math.PI : 0);

/**
 * Zu welcher Seite der Baum am Halt `end` aussteht, wenn der Wagen dort ruht (in der Richtung der nächsten Fahrt, wie das
 * Bild ihn dreht, ausgestellt wie an ihrem Anfang): 1 nach Osten, −1 nach Westen (in der Karte), 0 gerade nach hinten
 */
export function boomSide(b: Bend, end: 'home' | 'out'): -1 | 0 | 1 {
  const home = end === 'home';
  const yaw = yawAt(b, home ? 0 : b.curve.length, !home);
  const boom = Math.cos(Math.PI + yaw - sheetAt(b, !home, 0) * SHEET_STEP);
  return Math.abs(boom) < 1e-6 ? 0 : boom > 0 ? 1 : -1;
}
