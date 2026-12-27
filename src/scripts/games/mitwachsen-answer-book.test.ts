import { describe, expect, it } from 'vitest';
import { answerBook } from './mitwachsen-answer-book';

type Ort = 'feld' | 'ganz';
const TICKS: Record<Ort, number> = { feld: 10, ganz: 20 };
const WHOLE = new Set<Ort>(['ganz']);

describe('Buch der Orte, die antworten', () => {
  it('zeigt eine Antwort, solange sie dauert, mit Zahl und Fortschritt', () => {
    const b = answerBook<Ort>(TICKS, WHOLE);
    b.tell(100, 'feld', 3, -4, 2);
    expect(b.answering(100)).toEqual([{ x: 3, y: -4, what: 'feld', n: 2, p: 0 }]);
    expect(b.answering(105, 0.5)[0]?.p).toBeCloseTo(0.55);
    expect(b.answering(110)).toEqual([]);
  });

  it('ist beschäftigt je Feld oder irgendwo, nur während der Antwort', () => {
    const b = answerBook<Ort>(TICKS, WHOLE);
    b.tell(50, 'feld', 1, 1);
    expect(b.busy(55, 'feld', '1,1')).toBe(true);
    expect(b.busy(55, 'feld', '2,1')).toBe(false);
    expect(b.busy(55, 'feld')).toBe(true);
    expect(b.busy(55, 'ganz')).toBe(false);
    expect(b.busy(60, 'feld')).toBe(false);
  });

  it('je Feld antworten mehrere, als Ganzes nur der letzte', () => {
    const b = answerBook<Ort>(TICKS, WHOLE);
    b.tell(0, 'feld', 0, 0);
    b.tell(1, 'feld', 1, 0);
    b.tell(0, 'ganz', 5, 5);
    b.tell(2, 'ganz', 6, 5);
    const now = b.answering(3).map((a) => `${a.what}@${a.x},${a.y}`);
    expect(now.sort()).toEqual(['feld@0,0', 'feld@1,0', 'ganz@6,5']);
  });

  it('vergisst Einträge eines früheren Spiels und ruft dazu den Haken der Welt', () => {
    const seen: number[] = [];
    const b = answerBook<Ort>(TICKS, WHOLE, (t) => seen.push(t));
    b.tell(500, 'feld', 0, 0);
    expect(b.busy(3, 'feld')).toBe(false); // neue Welt bei Takt 3: der Eintrag lag in der Zukunft
    expect(b.answering(505)).toEqual([]);
    expect(seen).toEqual([3, 505]);
    b.tell(10, 'ganz', 0, 0);
    b.forget();
    expect(b.answering(11)).toEqual([]);
    expect(seen).toEqual([3, 505, 11]);
  });
});
