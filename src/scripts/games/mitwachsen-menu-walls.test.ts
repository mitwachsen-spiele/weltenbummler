// Elternschalter „Feine Wände drinnen“ (#234 P6, Rückfall „einfache Wände“ aus P1, falls die Messung auf dem Tablet niedrig
// ausfällt): ohne Eintrag an, „1“ heißt aus (einfache Wände), umgelegt unter eigenem Schlüssel; geht das Speichern nicht
// oder ist der Speicher gesperrt, bleibt er, wie er war. Zu sehen nur, wenn es einen Innenraum gibt: Ohne Schalter bleibt
// das Menü des Kinds, wie es war. Im Browser: e2e/smoke.spec.ts („Feine Wände drinnen“), e2e/a11y.spec.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { tryInside, withoutInside } from '../../data/games/mitwachsen-live';
import { WALLS_KEY, plainWalls, toggleWalls, wallsShown } from './mitwachsen-menu';

/** Speicher wie localStorage, in einer Map */
const memory = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

describe('Elternschalter „Feine Wände drinnen“', () => {
  afterEach(() => tryInside('pyramide', false));

  it('ohne Eintrag an (fein), umlegen merkt „1“ (einfach), wieder umlegen „0“', () => {
    expect(WALLS_KEY).toBe('larmic.games.walls');
    const store = memory();
    expect(plainWalls(store)).toBe(false);
    toggleWalls(store);
    expect(store.getItem(WALLS_KEY)).toBe('1');
    expect(plainWalls(store)).toBe(true);
    toggleWalls(store);
    expect(store.getItem(WALLS_KEY)).toBe('0');
    expect(plainWalls(store)).toBe(false);
  });

  it('Speicher voll oder gesperrt: der Schalter bleibt, wie er war, ohne Fehler', () => {
    const full = {
      ...memory({ [WALLS_KEY]: '1' }),
      setItem: () => {
        throw new Error('voll');
      },
    };
    toggleWalls(full);
    expect(plainWalls(full)).toBe(true);
    const locked = {
      getItem: (): string | null => {
        throw new Error('gesperrt');
      },
      setItem: () => {
        throw new Error('gesperrt');
      },
      removeItem: () => {
        throw new Error('gesperrt');
      },
    };
    expect(plainWalls(locked)).toBe(false);
    expect(() => toggleWalls(locked)).not.toThrow();
    expect(plainWalls(locked)).toBe(false);
  });

  it('zu sehen nur mit einem Innenraum: ohne Schalter bleibt das Menü des Kinds, wie es war', () => {
    // seit #234 P11 ist die Pyramide an: der Schalter steht im Menü für Eltern; ohne sie (zurückgehalten) wie vorher
    expect(wallsShown()).toBe(true);
    expect(withoutInside('pyramide', wallsShown)).toBe(false);
    tryInside('pyramide');
    expect(withoutInside('pyramide', wallsShown)).toBe(false); // zurückgehalten gilt auch kein Blick hinein
    expect(wallsShown()).toBe(true);
  });
});
