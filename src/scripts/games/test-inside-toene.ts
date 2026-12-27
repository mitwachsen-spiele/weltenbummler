// Werkzeug für die Ton-Listen der Geheimorte (#255 X4e, verallgemeinert aus den Listen von Garten oben und Eisgrotte):
// Jeder Ort führt in seinem Plan eine Tabelle „Alle Töne …“ (Spalten Ton | Wann | Noten), und sein Test prüft, dass sie
// mit dem Code übereinstimmt. Hier liegt, was dabei für jeden Ort gleich ist: Noten aus Frequenzen benennen (ein Gleiten
// um einen Ganzton oder mehr auch mit seiner Zielnote, Rauschen hat keine Note), die Zeilen der Tabelle aus dem Text lesen, eine Note
// als ganzes Wort finden und die C-Pentatonik. Nur für Tests.
import { RAUSCHEN, type Scored } from './sfx';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'H'];

/** Nummer der nächsten Note (MIDI, A4 = 440 Hz = 69) */
export const midiOf = (hz: number): number => Math.round(69 + 12 * Math.log2(hz / 440));

/** Name der nächsten Note (A4 = 440 Hz), H statt B wie im Deutschen */
export const nameOf = (hz: number): string => `${NAMES[midiOf(hz) % 12]}${Math.floor(midiOf(hz) / 12) - 1}`;

/** Gleitet ein Ton um einen Ganzton oder mehr? Dann zählt auch seine Zielnote */
export const glides = (t: Scored): boolean => Math.abs(12 * Math.log2(t[4])) >= 2;

/** Die Noten eines Klangs, je Ton die Anfangsnote und bei einem Gleiten die Zielnote; Rauschen hat keine */
export const namesOf = (score: readonly Scored[]): string[] =>
  score
    .filter((t) => t[2] !== RAUSCHEN)
    .flatMap((t) => (glides(t) ? [nameOf(t[0]), nameOf(t[0] * t[4])] : [nameOf(t[0])]));

/** Die C-Pentatonik: C D E G A */
export const PENTA: ReadonlySet<number> = new Set([0, 2, 4, 7, 9]);

/** Liegt die Note dieser Frequenz in der C-Pentatonik? */
export const inPenta = (hz: number): boolean => PENTA.has(midiOf(hz) % 12);

/**
 * Die Zeilen der Tabelle unter der Überschrift `heading` (ganze Zeile, etwa „### Alle Töne in der Glutküche“) im Text
 * `text` eines Plans (den liest der Test selbst, hier ist kein Node), bis zur nächsten Überschrift; je Zeile die Zellen
 * ohne Rand, ohne Kopf und Trennlinie. Fehlt der Abschnitt: ein Fehler
 */
export function toneTable(text: string, heading: string): string[][] {
  const from = text.indexOf(`${heading}\n`);
  if (from < 0) throw new Error(`Abschnitt „${heading}“ fehlt`);
  const end = text.slice(from + 1).search(/\n#{2,3} /);
  return text
    .slice(from, end < 0 ? undefined : from + 1 + end)
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| ---') && !l.startsWith('| Ton '))
    .map((l) => l.slice(2, -2).split(' | '));
}

/** Nennt `line` die Note `n` als ganzes Wort („C5“ nicht in „C56“)? */
export const said = (line: string, n: string): boolean => new RegExp(`(^|[^A-Z#])${n}(?![0-9])`).test(line);

/**
 * Was an einer Liste fehlt: Für jedes Ereignis `[wer, Zeile, Töne]` muss genau eine Zeile mit diesem Namen da sein, die
 * jede Note seiner Töne nennt, und es muss klingen. Leer, wenn alles stimmt
 */
export function missingNotes(rows: readonly string[][], all: readonly [string, string, readonly Scored[]][]): string[] {
  const bad: string[] = [];
  for (const [who, label, score] of all) {
    const hits = rows.filter(([first]) => first === label);
    if (!score.length || hits.length !== 1) {
      bad.push(`${who}: ${score.length} Töne, ${hits.length} Zeilen „${label}“`);
      continue;
    }
    const line = hits[0]!.join(' | ');
    for (const n of namesOf(score)) if (!said(line, n)) bad.push(`${label}: ${n} fehlt`);
  }
  return bad;
}
