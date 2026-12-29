import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GATES } from './mitwachsen';
import { WALD_SPECIES } from './mitwachsen-wald';
import { CLOUD_STONE, LAVA_STONE, STORIES, melodyLength } from './mitwachsen-stories';
import { STORY_TEXTS } from './mitwachsen-story-texts';

describe('Geschichten der Klangsteine', () => {
  it('gibt es am Bett, für jedes große Tor, am Schneebett und am Höhlenbett (zweite Fassungen), bei den Lichtgeistern, an der Bahn, am Grubenhalt, am Wolkenbett und am Kachelofen-Bett', () => {
    expect(Object.keys(STORIES).sort()).toEqual(
      [
        'bett',
        ...GATES.map((g) => g.id),
        'eis-offen',
        'hoehle-offen',
        'lichtgeister',
        'lokschuppen',
        'bahnhof',
        'grube',
        'wolkenbett',
        'lavabett',
        'wolken-offen',
        'lava-offen',
        'wald-offen',
        'sand-offen',
        'wasser-offen',
        'pilze-offen',
        'reise',
      ].sort(),
    );
    expect(Object.keys(STORY_TEXTS).sort()).toEqual(Object.keys(STORIES).sort());
    // beide Fassungen der Eis-Geschichte beginnen gleich und klingen gleich
    const [first, open] = [STORY_TEXTS.eis, STORY_TEXTS['eis-offen']];
    expect(open.text.startsWith('Hinter diesem Tor ist es so kalt, dass sogar das Wasser zu Eis wird. Jetzt ist')).toBe(
      true,
    );
    expect(first.text.split('. ')[0]).toBe(open.text.split('. ')[0]);
    expect(STORIES['eis-offen'].melody).toEqual(STORIES.eis.melody);
  });

  it('die Wasser-Geschichte (#235 W11): ein See mit einer Insel, ein Otter statt der Robbe; zwei Fassungen, gleicher erster Satz, gleiche Melodie', () => {
    const [first, open] = [STORY_TEXTS.wasser, STORY_TEXTS['wasser-offen']];
    expect(first.text).toContain('ein großer See mit einer Insel in der Mitte');
    expect(first.text).toContain('Die Fische spielen dort gern Fangen'); // löst der Fischschwarm am Steg ein (W6)
    expect(first.text).toContain('der Otter wartet schon auf dich');
    for (const s of [first, open]) {
      expect(s.text, s.title).not.toMatch(/Robbe|Inseln/); // die Robbe wohnt in der Eiswelt, es gibt eine Insel
    }
    expect(first.text.split('. ')[0]).toBe(open.text.split('. ')[0]);
    expect(open.text).toContain('Wellensteine');
    expect(STORIES['wasser-offen'].melody).toEqual(STORIES.wasser.melody);
    expect(readFileSync('docs/games/mitwachsen.md', 'utf8').replace(/\s+/g, ' ')).toContain(open.text);
  });

  it('die Pilz-Geschichte (#298 PZ11): Schnirkel ist die Schnecke, die gern wartet; zwei Fassungen, gleicher erster Satz, gleiche Melodie', () => {
    const [first, open] = [STORY_TEXTS.pilze, STORY_TEXTS['pilze-offen']];
    // fast wie bisher: nachts blau und lila, Schnecken, die gern warten; jetzt mit ihrem Namen
    expect(first.text).toContain('nachts leuchten sie ein bisschen, blau und lila');
    expect(first.text).toContain('Schnirkel sagt, sie wartet gern');
    expect(first.text.split('. ')[0]).toBe(open.text.split('. ')[0]);
    expect(open.text).toContain('blauen Pilzhut');
    expect(open.text).toContain('Ranken aufgerollt');
    expect(STORIES['pilze-offen'].melody).toEqual(STORIES.pilze.melody);
    expect(readFileSync('docs/games/mitwachsen.md', 'utf8').replace(/\s+/g, ' ')).toContain(open.text);
  });

  it('die Reise-Geschichte (#298 PZ13): je Welt ein Satz in der Reihe der Reise, ohne Abspann, je Welt ein Ton', () => {
    const { text } = STORY_TEXTS.reise;
    const order = ['Pinguin', 'Tok', 'Glitzi', 'Pünktchen', 'Specht', 'Sandwelt', 'Otter', 'Schnirkel'];
    const at = order.map((w) => text.indexOf(w));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(text).toContain('Du warst in allen Welten.');
    expect(text).not.toMatch(/Ende|Abspann/);
    expect(STORIES.reise.melody.notes).toHaveLength(8);
  });

  it('die Höhlen-Geschichte hat zwei Fassungen: gleicher erster Satz, gleiche Melodie; die erste wortgleich', () => {
    const [first, open] = [STORY_TEXTS.hoehle, STORY_TEXTS['hoehle-offen']];
    // die Geschichte am geschlossenen Höhlentor (Konzept „Gleisbauer und Höhlen-Welt“), seit der Dunkelmaske mit dem
    // Satz zum Dunkel, den der Vater am 24.11.2026 freigegeben hat (Konzeptseite „Höhle nach dem ersten Spielen“)
    expect(first.text).toBe(
      'Hinter diesem Tor geht es unter die Erde, in eine große Höhle. Dunkel ist es dort nur ein bisschen, und die Laterne macht es hell. An den Wänden wachsen Kristalle, die in allen Farben glitzern. Eine Fledermaus wohnt da. Sie schläft am Tag mit dem Kopf nach unten und wacht erst auf, wenn du ins Bett gehst. Vielleicht weckst du sie später einmal.',
    );
    expect(first.text.split('. ')[0]).toBe(open.text.split('. ')[0]);
    expect(open.text.split('. ')[1]).toMatch(/^Und jetzt ist sie offen, weil du mit Tok zusammen/);
    expect(STORIES['hoehle-offen'].melody).toEqual(STORIES.hoehle.melody);
  });

  it('die Wolken-Geschichte hat zwei Fassungen (Lieferung 4): gleicher erster Satz, gleiche Melodie, die zweite wortgleich aus dem Plan', () => {
    const [first, open] = [STORY_TEXTS.wolken, STORY_TEXTS['wolken-offen']];
    expect(first.text.split('. ').slice(0, 2)).toEqual(open.text.split('. ').slice(0, 2));
    expect(
      open.text.endsWith('Der kleine Drache hat dich hinaufgetragen, und du darfst mit ihm fliegen, so oft du willst.'),
    ).toBe(true);
    expect(STORIES['wolken-offen'].melody).toEqual(STORIES.wolken.melody);
    expect(readFileSync('docs/games/wolkenwelt.md', 'utf8').replace(/\s+/g, ' ')).toContain(open.text);
  });

  it('die Geschichten der Bahn: Toks Geschichte im Lokschuppen und der Bahnhof Bär, mit eigener Melodie', () => {
    expect(STORY_TEXTS.lokschuppen.text.startsWith('Tok hat eine Spitzhacke')).toBe(true);
    expect(STORY_TEXTS.bahnhof.text.startsWith('Hier ist der Bahnhof beim Bären.')).toBe(true);
    // ohne Aufnahme spielt die Melodie allein, darum hat jede genug Töne
    for (const id of ['lokschuppen', 'bahnhof'] as const)
      expect(STORIES[id].melody.notes.length, id).toBeGreaterThan(4);
  });

  it('die Geschichte am Grubenhalt: wortgleich von der Konzeptseite, ohne das Wort „Gefahr“, mit eigener Melodie', () => {
    // Konzeptseite „Höhle nach dem ersten Spielen“, Punkt 7 (Antwort des Vaters vom 24.11.2026: „zu eng für Füße, nur für
    // Züge“, das Wort „Gefahr“ kommt in der Geschichte des Spiels nicht vor)
    expect(STORY_TEXTS.grube).toEqual({
      title: 'Am Grubenhalt',
      text: 'Der Maulwurf hat einen ganz schmalen Glitzergang gegraben. Der ist so eng, da passen keine Füße hinein, nur das kleine Bähnchen. Vorne und hinten steht ein Klingeltor. Kommt das Bähnchen, singt es. Drinnen funkeln die Kristalle, und ein kleiner Wasserfall rauscht. Nur für Züge! Steig ein, dann fahren wir zusammen durch.',
    });
    for (const s of Object.values(STORY_TEXTS)) expect(s.text, s.title).not.toMatch(/Gefahr/i);
    expect(STORIES.grube.melody.notes.length).toBeGreaterThan(4);
  });

  it('die Lava-Geschichte hat zwei Fassungen (#125 Aufgabe 6): gleicher erster Satz, gleiche Melodie, ruhig', () => {
    const [first, open] = [STORY_TEXTS.lava, STORY_TEXTS['lava-offen']];
    expect(first.text.split('. ')[0]).toBe(open.text.split('. ')[0]);
    expect(open.text.split('. ')[1]).toMatch(/^Jetzt ist das Tor offen, weil Pünktchen/);
    expect(open.text).not.toMatch(/Feuer|heiß|brennt|Flamme/);
    expect(STORIES['lava-offen'].melody).toEqual(STORIES.lava.melody);
  });

  it('die Wald-Geschichte hat zwei Fassungen (#147 Aufgabe 10): die erste wortgleich, die zweite wortgleich aus dem Entwurf, gleiche Melodie', () => {
    const [first, open] = [STORY_TEXTS.wald, STORY_TEXTS['wald-offen']];
    // die erste Fassung am geschlossenen Tor ist festgeschrieben (Entwurf der Wald-Welt, Abschnitt 1: „bleibt wörtlich“)
    expect(first).toEqual({
      title: 'Tor zum Wald',
      text: 'Hinter diesem Tor stehen so viele Bäume, dass die Sonne nur in kleinen Flecken bis auf den Boden kommt. Dort wohnen ein Reh und ein Specht, der den ganzen Tag an die Bäume klopft: tock, tock, tock. Das Tor ist noch zu. Aber der Specht klopft schon mal an, damit es bald aufgeht.',
    });
    // die zweite Fassung wortgleich aus dem Entwurf (Abschnitt C, „Klangstein `wald-offen`“)
    expect(open).toEqual({
      title: 'Am offenen Spechtbaum',
      text: 'Das Tor im Spechtbaum ist offen. Der Specht hat es aufgeklopft: tock, tock, tock. Dahinter steht ein Riesenbaum, so hoch wie ein Haus mit vielen Stockwerken. Rund um ihn wohnen das Reh, der Frischling, der Biber und noch mehr Waldtiere. Und über den Bäumen schwebt eine kleine Eichel-Gondel.',
    });
    expect(STORIES['wald-offen'].melody).toEqual(STORIES.wald.melody);
    // die Melodie bleibt, wie sie war: dreimal klopft der Specht tief (G3), dann singt ein Vogel
    expect(STORIES.wald.melody.notes.slice(0, 3).map(([hz]) => hz)).toEqual([196, 196, 196]);
    expect(STORIES.wald.melody.notes.length).toBe(8);
    // die genannten Tiere wohnen wirklich im Baumwald (kein Versprechen, das nicht stimmt)
    const names = Object.values(WALD_SPECIES).map((s) => s.name);
    for (const t of ['Reh', 'Frischling', 'Biber', 'Specht']) {
      expect(open.text, t).toContain(t);
      expect(
        names.some((n) => n.startsWith(t)),
        t,
      ).toBe(true);
    }
    // nichts, was weh tut oder jagt, kein Feuer in dieser Welt
    for (const s of [first, open]) expect(s.text).not.toMatch(/Feuer|heiß|brennt|Flamme|Gefahr|Angst|Jäger|jagt/);
  });

  it('die Geschichte am Kachelofen-Bett (#96, Aufgabe 2): sagt „Lava-Welt“, die Tor-Geschichte bleibt „Lavaberge“', () => {
    expect(STORY_TEXTS.lavabett.text).toContain('Lava-Welt');
    expect(STORY_TEXTS.lavabett.text).not.toMatch(/Lavaberg|Feuer|heiß|brennt/);
    expect(STORY_TEXTS.lava.title).toBe('Tor zu den Lavabergen');
    expect(LAVA_STONE).toEqual(CLOUD_STONE); // links vorn am Bett, wie an jedem Bett
    expect(STORIES.lavabett.melody.notes.length).toBeGreaterThan(4);
  });

  it('stehen wortgleich in der Doku (docs/games/mitwachsen.md), zum Vorlesen und Einsprechen', () => {
    const doc = readFileSync('docs/games/mitwachsen.md', 'utf8').replace(/\s+/g, ' ');
    for (const [id, s] of Object.entries(STORY_TEXTS)) {
      expect(doc.includes(`**${s.title}**`), `Titel ${id}`).toBe(true);
      expect(doc.includes(s.text), `Text ${id}`).toBe(true);
    }
  });

  it('jede eingetragene Aufnahme liegt wirklich unter public/', () => {
    for (const s of Object.values(STORIES)) if (s.voice) expect(existsSync(`public${s.voice}`), s.voice).toBe(true);
  });

  it('Melodien sind kurz und bleiben in der Pentatonik C–D–E–G–A (klingen zu den Tieren)', () => {
    const PENTA = [0, 2, 4, 7, 9]; // Halbtöne über C
    for (const [id, s] of Object.entries(STORIES)) {
      expect(melodyLength(s.melody), id).toBeLessThan(5);
      for (const [hz] of s.melody.notes) {
        const semis = Math.round(12 * Math.log2(hz / 261.63));
        expect(PENTA, `${id}: ${hz} Hz`).toContain(((semis % 12) + 12) % 12);
      }
    }
  });
});
