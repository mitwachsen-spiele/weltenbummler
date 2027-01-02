import { describe, expect, it } from 'vitest';
import {
  DEV_BAY,
  DEV_BUILT,
  DEV_EVENING,
  DEV_FEAST,
  DEV_DIG,
  DEV_ICE,
  DEV_LAMP,
  DEV_OPEN,
  DEV_PARAM,
  DEV_PRELOAD,
  devLamp,
  devLate,
  devGates,
  devProgress,
  gangIn,
  messenIn,
  glimpse,
  insidesIn,
  awakeIn,
  livesIn,
  sandbox,
} from './mitwachsen-dev';
import type { Progress } from './mitwachsen-state';
import { PACK_IDS } from './mitwachsen-packs';
import type { PackId } from './mitwachsen-pack-types';
import { GATES, REGIONS, keyOf } from '../../data/games/mitwachsen';
import { withoutLive } from '../../data/games/mitwachsen-live';
import { full } from './mitwachsen-guide';
import { FIRST_MOLE } from '../../data/games/mitwachsen-hoehle';

describe('Entwickler-Schalter', () => {
  it('blickt nur in eine Welt mit Paket, und nur über die Adresse', () => {
    expect(DEV_PARAM).toBe('entwickler');
    expect(glimpse('?entwickler=hoehle', PACK_IDS)).toEqual({ packs: ['hoehle'], home: 'hoehle' });
    expect(glimpse('?entwickler=wolken', PACK_IDS)).toEqual({ packs: ['wolken'], home: 'wolken' }); // Wolkenwelt: im Wolkenbett
    expect(glimpse('?x=1&entwickler=eis', PACK_IDS)).toEqual({ packs: ['eis'], home: 'eis' });
    const none = { packs: [], home: null };
    expect(glimpse('', PACK_IDS)).toEqual(none); // ohne Schalter
    expect(glimpse('?entwickler=lichtung', PACK_IDS)).toEqual(none); // die Lichtung hat kein Paket
    expect(glimpse('?entwickler=wiese', PACK_IDS)).toEqual(none); // keine Welt (seit #298 PZ0 hat auch der Pilzwald ein Paket)
    expect(glimpse('?entwickler=hoehle', ['eis'])).toEqual(none); // Paket fehlt
  });

  it('schaltet die Welten hinter einem Schalter an: `?entwickler=lava` holt ihr Paket (seit Aufgabe 1), `wolken` wie bisher (#96)', () => {
    expect(livesIn('?entwickler=lava')).toEqual(['lava']);
    expect(glimpse('?entwickler=lava', PACK_IDS)).toEqual({ packs: ['lava'], home: 'lava' }); // im Bett im Dampftal
    expect(livesIn('?entwickler=hoehle,wolken')).toEqual(['wolken']);
    expect(livesIn('?entwickler=lava,wolken')).toEqual(['wolken', 'lava']);
    expect(livesIn('?entwickler=hoehle')).toEqual([]);
    expect(livesIn('')).toEqual([]);
  });

  it('schaltet die Wald-Welt an: `?entwickler=wald` holt ihr Paket und weckt im Waldbett, auch mit Komma (#147 Aufgabe 1)', () => {
    expect(livesIn('?entwickler=wald')).toEqual(['wald']);
    expect(glimpse('?entwickler=wald', PACK_IDS)).toEqual({ packs: ['wald'], home: 'wald' });
    expect(livesIn('?entwickler=wald,lava')).toEqual(['lava', 'wald']);
    expect(livesIn('?entwickler=walde')).toEqual([]);
  });

  it('schaltet die Wasserwelt an: `?entwickler=wasser` holt ihr Paket, weckt im Bett am Pfahlhaus (seit W1), auch mit Komma (#235 W0, W1)', () => {
    expect(livesIn('?entwickler=wasser')).toEqual(['wasser']);
    expect(glimpse('?entwickler=wasser', PACK_IDS)).toEqual({ packs: ['wasser'], home: 'wasser' });
    expect(glimpse('?entwickler=wasser&probe=glanz', PACK_IDS)).toEqual({ packs: ['wasser'], home: 'wasser' });
    expect(livesIn('?entwickler=wasser,sand')).toEqual(['sand', 'wasser']);
    expect(livesIn('?entwickler=wassermann')).toEqual([]);
    expect(devGates(['wasser'], '?entwickler=wasser')).toEqual([]); // das Muscheltor bleibt zu (Schlüssel erst W11)
  });

  it('die Wasserwelt mit `&tor=1`: das Muscheltor offen, die Fahr-Engine kommt mit, das Muschelboot pendelt (#235 W10b)', () => {
    expect(glimpse('?entwickler=wasser&tor=1', PACK_IDS)).toEqual({ packs: ['wasser', 'fahrt'], home: 'wasser' });
    expect(devGates(['wasser', 'fahrt'], '?entwickler=wasser&tor=1')).toEqual(['wasser']);
    expect(devGates(['sand', 'wasser', 'fahrt'], '?entwickler=sand,wasser&tor=1')).toEqual(['sand', 'wasser']);
  });

  it('schaltet den Pilzwald an: `?entwickler=pilze` holt sein Paket, weckt im Pilzbett (seit PZ1), auch mit Komma (#298 PZ0, PZ1)', () => {
    expect(livesIn('?entwickler=pilze')).toEqual(['pilze']);
    expect(glimpse('?entwickler=pilze', PACK_IDS)).toEqual({ packs: ['pilze'], home: 'pilze' });
    expect(glimpse('?entwickler=pilze&probe=dicht', PACK_IDS)).toEqual({ packs: ['pilze'], home: 'pilze' });
    expect(livesIn('?entwickler=pilze,wasser')).toEqual(['wasser', 'pilze']);
    expect(livesIn('?entwickler=pilzesammler')).toEqual([]);
    expect(devGates(['pilze'], '?entwickler=pilze')).toEqual([]); // ohne `&tor=1` bleibt das Pilztor zu (Schlüssel erst PZ11)
  });

  it('der Pilzwald mit `&tor=1`: das Pilztor offen, die Fahr-Engine kommt mit, Schnirkel pendelt (#298 PZ10)', () => {
    expect(glimpse('?entwickler=pilze&tor=1', PACK_IDS)).toEqual({ packs: ['pilze', 'fahrt'], home: 'pilze' });
    expect(devGates(['pilze', 'fahrt'], '?entwickler=pilze&tor=1')).toEqual(['pilze']);
    expect(devGates(['wasser', 'pilze', 'fahrt'], '?entwickler=wasser,pilze&tor=1')).toEqual(['wasser', 'pilze']);
  });

  it('schaltet die Wüstenwelt an: `?entwickler=sand` holt ihr Paket, weckt im Zeltbett (seit Aufgabe 2), auch mit Komma (#217)', () => {
    expect(livesIn('?entwickler=sand')).toEqual(['sand']);
    expect(glimpse('?entwickler=sand', PACK_IDS)).toEqual({ packs: ['sand'], home: 'sand' });
    expect(glimpse('?entwickler=sand&probe=sturm', PACK_IDS)).toEqual({ packs: ['sand'], home: 'sand' });
    expect(livesIn('?entwickler=sand,wald')).toEqual(['wald', 'sand']);
    expect(livesIn('?entwickler=sandig')).toEqual([]);
    expect(devGates(['sand'], '?entwickler=sand')).toEqual([]); // ohne `&tor=1` bleibt das Sandtor zu (Schlüssel erst Aufgabe 10)
  });

  it('die Wüste mit `&tor=1`: das Sandtor offen, die Fahr-Engine kommt mit, der Sandsegler pendelt (#217 Aufgabe 9)', () => {
    expect(glimpse('?entwickler=sand&tor=1', PACK_IDS)).toEqual({ packs: ['sand', 'fahrt'], home: 'sand' });
    expect(devGates(['sand', 'fahrt'], '?entwickler=sand&tor=1')).toEqual(['sand']);
    expect(devGates(['wald', 'sand', 'fahrt'], '?entwickler=wald,sand&tor=1')).toEqual(['wald', 'sand']);
  });

  it('die Wald-Welt mit `&tor=1`: das Tor im Spechtbaum offen, die Fahr-Engine kommt mit, der Traktor pendelt (#147 Aufgabe 7)', () => {
    expect(glimpse('?entwickler=wald&tor=1', PACK_IDS)).toEqual({ packs: ['wald', 'fahrt'], home: 'wald' });
    // offen gehalten nach dem Start (`initialState` filtert Tore ohne Schlüssel aus dem Spielstand)
    expect(devGates(['wald', 'fahrt'], '?entwickler=wald&tor=1')).toEqual(['wald']);
    expect(devGates(['wald'], '?entwickler=wald')).toEqual([]); // ohne `&tor=1` bleibt das Tor zu
    expect(devGates(['lava'], '?entwickler=lava&tor=1')).toEqual([]);
  });

  it('die Bahn: holt die Grotte mit, die Figur wacht im Bett der Lichtung auf (oder der zuerst genannten Welt)', () => {
    expect(glimpse('?entwickler=bahn', PACK_IDS)).toEqual({ packs: ['bahn', 'hoehle', 'fahrt'], home: 'lichtung' });
    expect(glimpse('?entwickler=hoehle,bahn', PACK_IDS)).toEqual({
      packs: ['hoehle', 'bahn', 'fahrt'],
      home: 'hoehle',
    });
    expect(glimpse('?entwickler=bahn,eis', PACK_IDS)).toEqual({
      packs: ['bahn', 'eis', 'hoehle', 'fahrt'],
      home: 'eis',
    });
    expect(glimpse('?entwickler=bahn', ['eis', 'bahn'])).toEqual({ packs: ['bahn'], home: 'lichtung' }); // ohne Grotte
    expect(glimpse('?entwickler=fahrt', PACK_IDS)).toEqual({ packs: ['fahrt'], home: 'lichtung' }); // ohne eigene Welt
    // vor Tok (`&bau=0`) braucht es die Eis-Welt: ihr Tor ist dann offen
    expect(glimpse('?entwickler=bahn&bau=0', PACK_IDS)).toEqual({
      packs: ['bahn', 'hoehle', 'fahrt', 'eis'],
      home: 'lichtung',
    });
  });

  it('die Grubenbahn: holt Grotte und Fahr-Engine mit, die Figur wacht im Höhlenbett auf', () => {
    expect(glimpse('?entwickler=grube', PACK_IDS)).toEqual({ packs: ['grube', 'hoehle', 'fahrt'], home: 'hoehle' });
    expect(glimpse('?entwickler=grube,bahn', PACK_IDS)).toEqual({
      packs: ['grube', 'bahn', 'hoehle', 'fahrt'],
      home: 'hoehle',
    });
    expect(glimpse('?entwickler=bahn,grube', PACK_IDS).home).toBe('hoehle'); // die Bahn hat kein eigenes Bett
    expect(glimpse('?entwickler=grube', ['eis'])).toEqual({ packs: [], home: null }); // Paket fehlt
  });

  const saved: Progress = {
    met: [],
    garden: [{ id: 'lichtung:hase', species: 'hase' }],
    openGates: [],
    portals: [],
    position: [3, 4],
    day: 2,
    heard: [],
    found: [],
    razed: [],
    packs: { eis: { snowmen: 1 }, fahrt: { hoehle: { stage: 'faellig' } } },
  };

  it('spielt der Bahn ihren Ausbau vor (nur im Arbeitsspeicher): 2, mit `&bau=1` nur bis zum Prellbock; der Zug steht da', () => {
    expect(DEV_BUILT).toBe('bau');
    const built = (dev: PackId[], search: string) => devProgress(dev, search, saved).packs.bahn;
    expect(built(['bahn', 'hoehle'], '?entwickler=bahn')).toEqual({ built: 2 });
    expect(built(['bahn', 'hoehle'], '?entwickler=bahn&bau=1')).toEqual({ built: 1 });
    expect(built(['bahn'], '?entwickler=bahn&bau=7')).toEqual({ built: 2 });
    expect(devProgress(['bahn'], '?entwickler=bahn&bau=1', saved)).toEqual({
      ...saved,
      packs: { ...saved.packs, bahn: { built: 1 }, fahrt: { hoehle: { stage: 'bereit' } } },
    }); // der Zug steht am Bahnhof (Stufe `bereit` wie nach Bau 1), sonst bleibt alles
    // Ausbau 2 kommt erst nach dem Hau-ruck: das Höhlentor offen, Stufe `offen`; der Maulwurf zog mit Bau 2 ein
    const mole = { id: FIRST_MOLE, species: 'maulwurf' as const };
    expect(devProgress(['bahn'], '?entwickler=bahn', saved)).toEqual({
      ...saved,
      openGates: [...saved.openGates, 'hoehle'],
      garden: [...saved.garden, mole],
      packs: { ...saved.packs, bahn: { built: 2 }, fahrt: { hoehle: { stage: 'offen' } } },
    });
    const twice = devProgress(['bahn'], '?entwickler=bahn', devProgress(['bahn'], '?entwickler=bahn', saved));
    expect(twice.garden).toEqual([...saved.garden, mole]); // nichts doppelt
    // `&bau=1&tor=1`: das Hau-ruck ist gemacht (Tor offen, Stufe `offen`), Bau 2 kommt mit der nächsten Fahrt
    expect(DEV_OPEN).toBe('tor');
    expect(devProgress(['bahn'], '?entwickler=bahn&bau=1&tor=1', saved)).toEqual({
      ...saved,
      openGates: [...saved.openGates, 'hoehle'],
      packs: { ...saved.packs, bahn: { built: 1 }, fahrt: { hoehle: { stage: 'offen' } } },
    });
    expect(devProgress(['bahn'], '?entwickler=bahn&tor=1', saved).packs.bahn).toEqual({ built: 2 }); // bei 2 ohnehin offen
    // mit `&vorladen=1` bleibt es zu (die Grotte kommt erst über das Vorladen am Halt, nicht mit dem offenen Tor)
    expect(devProgress(['bahn'], '?entwickler=bahn&vorladen=1', saved).openGates).toEqual(saved.openGates);
    const further = { ...saved, packs: { fahrt: { hoehle: { stage: 'fest' }, schlitten: { stage: 'fest' } } } };
    expect(devProgress(['bahn'], '?entwickler=bahn', further).packs.fahrt).toEqual(further.packs.fahrt); // schon weiter
    expect(devProgress(['hoehle'], '?entwickler=hoehle&bau=1', saved)).toBe(saved); // ohne Bahn nichts
    expect(devProgress([], '', saved)).toBe(saved);
  });

  it('`&bau=0`: der Stand, in dem Tok kommt (Eistor offen, Eis-Leiste voll, erste Heimfahrt mit dem Schlitten)', () => {
    const p = devProgress(['bahn', 'hoehle', 'eis'], '?entwickler=bahn&bau=0', saved);
    expect(p.openGates).toEqual(['eis']);
    const eis = REGIONS.find((r) => r.id === 'eis')!.animals.map((a) => `eis:${a.species}`);
    expect(p.garden.map((a) => a.id)).toEqual(['lichtung:hase', ...eis]);
    expect(p.packs).toEqual({
      eis: { snowmen: 1 },
      bahn: { built: 0 },
      fahrt: { hoehle: { stage: 'faellig' }, schlitten: { stage: 'fest' } },
    });
    expect(
      full(
        p,
        REGIONS.find((r) => r.id === 'eis')!,
      ),
    ).toBe(true);
    // zweimal vorgespielt: nichts doppelt
    expect(devProgress(['bahn'], '?entwickler=bahn&bau=0', p).garden).toEqual(p.garden);
    expect([p.position, p.met, p.day]).toEqual([saved.position, saved.met, saved.day]);
  });

  it('`&eis=1` (mit `&bau=1` oder 2): die Eis-Welt dazu wie im echten Spielstand, Schlitten und Zug in einem Spiel', () => {
    expect(DEV_ICE).toBe('eis');
    expect(glimpse('?entwickler=bahn&bau=1&eis=1', PACK_IDS)).toEqual({
      packs: ['bahn', 'hoehle', 'fahrt', 'eis'],
      home: 'lichtung', // die Figur wacht weiter auf der Lichtung auf, nah am Bahnhof
    });
    expect(glimpse('?entwickler=bahn&bau=1', PACK_IDS).packs).not.toContain('eis'); // ohne: wie bisher
    const p = devProgress(['bahn', 'hoehle', 'fahrt', 'eis'], '?entwickler=bahn&bau=1&eis=1', saved);
    expect(p.openGates).toContain('eis');
    expect(
      full(
        p,
        REGIONS.find((r) => r.id === 'eis')!,
      ),
    ).toBe(true);
    expect(p.packs).toMatchObject({
      bahn: { built: 1 },
      fahrt: { hoehle: { stage: 'bereit' }, schlitten: { stage: 'fest' } },
    });
    const two = devProgress(['bahn', 'hoehle', 'fahrt', 'eis'], '?entwickler=bahn&eis=1', saved);
    expect([...two.openGates].sort()).toEqual(['eis', 'hoehle']);
    expect(two.packs).toMatchObject({
      bahn: { built: 2 },
      fahrt: { hoehle: { stage: 'offen' }, schlitten: { stage: 'fest' } },
    });
    expect(devProgress(['bahn'], '?entwickler=bahn&bau=1&eis=1', p).garden).toEqual(p.garden); // nichts doppelt
  });

  it('`&vorladen=1`: die Bahn bringt die Grotte nicht mit, sie kommt erst über das Vorladen am Halt (der Zug schläft bis dahin)', () => {
    expect(DEV_PRELOAD).toBe('vorladen');
    expect(glimpse('?entwickler=bahn&bau=1&vorladen=1', PACK_IDS)).toEqual({
      packs: ['bahn', 'fahrt'],
      home: 'lichtung',
    });
    expect(glimpse('?entwickler=bahn&vorladen=0', PACK_IDS).packs).toContain('hoehle');
    // selbst genannt, kommt sie trotzdem
    expect(glimpse('?entwickler=hoehle,bahn&vorladen=1', PACK_IDS).packs).toContain('hoehle');
  });

  it('die Grubenbahn: Funkel steht an seinem Halt (Stufe bereit, der Gang ist gegraben); ein weiterer Stand bleibt', () => {
    const dev: PackId[] = ['grube', 'hoehle', 'fahrt'];
    const p = devProgress(dev, '?entwickler=grube', saved);
    expect(p.packs.fahrt).toEqual({ ...(saved.packs.fahrt as object), grube: { stage: 'bereit' } });
    expect(p.garden).toEqual(saved.garden); // sonst bleibt der Spielstand, wie er ist
    expect(p.openGates).toEqual(saved.openGates);
    expect(saved.packs.fahrt).not.toHaveProperty('grube'); // nur im Arbeitsspeicher
    const ridden = {
      ...saved,
      packs: { fahrt: { grube: { stage: 'bereit', gefahren: true }, schlitten: { stage: 'fest' } } },
    };
    expect(devProgress(dev, '?entwickler=grube', ridden).packs.fahrt).toEqual(ridden.packs.fahrt);
    // mit der Bahn: beides
    const both = devProgress(['grube', 'bahn', 'hoehle', 'fahrt'], '?entwickler=grube,bahn', saved).packs.fahrt;
    expect(both).toMatchObject({ grube: { stage: 'bereit' }, hoehle: { stage: 'offen' } });
    expect(devProgress(['hoehle'], '?entwickler=hoehle', saved)).toBe(saved); // ohne Grubenbahn nichts
  });

  it('die Grubenbahn mit `&graben=1`: der Gang noch Fels, der erste Maulwurf zu Hause, das Graben fällig', () => {
    expect(DEV_DIG).toBe('graben');
    const dev: PackId[] = ['grube', 'hoehle', 'fahrt'];
    const p = devProgress(dev, '?entwickler=grube&graben=1', saved);
    expect(p.packs.fahrt).toEqual({ ...(saved.packs.fahrt as object), grube: { stage: 'faellig' } });
    expect(p.garden.filter((a) => a.id === FIRST_MOLE)).toEqual([{ id: FIRST_MOLE, species: 'maulwurf' }]);
    expect(p.met).toContain(FIRST_MOLE);
    expect(saved.garden.some((a) => a.id === FIRST_MOLE)).toBe(false); // nur im Arbeitsspeicher
    const again = devProgress(dev, '?entwickler=grube&graben=1', p); // schon zu Hause: nicht doppelt
    expect(again.garden.filter((a) => a.id === FIRST_MOLE)).toHaveLength(1);
  });

  it('`&abend=1`: Abend für die Regeln, nur im Blick hinein', () => {
    expect(DEV_EVENING).toBe('abend');
    expect(devLate(['bahn'], '?entwickler=bahn&bau=0&abend=1')).toBe(true);
    expect(devLate(['bahn'], '?entwickler=bahn&bau=0')).toBe(false);
    expect(devLate([], '?abend=1')).toBe(false); // ohne Schalter nie
  });

  it('`&laterne=1`: die Figur wacht im Höhlenbett mit der Kristall-Laterne in der Hand auf (Lichtgeister), sonst nie', () => {
    expect(DEV_LAMP).toBe('laterne');
    const home = glimpse('?entwickler=hoehle&laterne=1', PACK_IDS).home;
    expect(devLamp(home, '?entwickler=hoehle&laterne=1')).toBe('hoehle');
    expect(devLamp(home, '?entwickler=hoehle')).toBeUndefined();
    expect(devLamp('lichtung', '?entwickler=bahn&laterne=1')).toBeUndefined(); // nur im Höhlenbett
    expect(devLamp(null, '?laterne=1')).toBeUndefined(); // ohne Schalter nie
  });

  it('Speicher im Blick hinein: liest den Spielstand, schreibt nur in den Arbeitsspeicher', () => {
    const real = new Map<string, string>([
      ['a', '1'],
      ['b', '2'],
    ]);
    const store = {
      getItem: (k: string) => real.get(k) ?? null,
      setItem: (k: string, v: string) => void real.set(k, v),
      removeItem: (k: string) => void real.delete(k),
    };
    const box = sandbox(store);
    expect(box.getItem('a')).toBe('1');
    box.setItem('a', '9');
    box.setItem('c', '3');
    box.removeItem('b');
    expect([box.getItem('a'), box.getItem('b'), box.getItem('c')]).toEqual(['9', null, '3']);
    expect([...real]).toEqual([
      ['a', '1'],
      ['b', '2'],
    ]); // der echte Speicher bleibt, wie er war
  });

  it('`&bucht=1` (mit `&bau=1`): die erste Fahrt ist gemacht, Tok wartet in der Bucht (zu Fuß zum Hau-ruck)', () => {
    expect(DEV_BAY).toBe('bucht');
    expect(devProgress(['bahn'], '?entwickler=bahn&bau=1&bucht=1', saved).packs.fahrt).toEqual({
      hoehle: { stage: 'bereit', gefahren: true },
    });
    expect(devProgress(['bahn'], '?entwickler=bahn&bau=1&bucht=1', saved).openGates).toEqual(saved.openGates); // Tor zu
  });

  it('`&fest=1` (Ausbau 2): Höhlen-Leiste voll, die Figur wacht im Höhlenbett auf; die nächste Fahrt auf die Lichtung ist die Laternenfahrt', () => {
    expect(DEV_FEAST).toBe('fest');
    const cave = REGIONS.find((r) => r.id === 'hoehle')!;
    const p = devProgress(['bahn', 'hoehle', 'fahrt'], '?entwickler=bahn&fest=1', saved);
    expect(full(p, cave)).toBe(true);
    expect(p.garden.filter((a) => a.id === FIRST_MOLE)).toHaveLength(1);
    expect(p.openGates).toContain('hoehle');
    expect(p.packs.fahrt).toMatchObject({ hoehle: { stage: 'offen' } });
    expect(glimpse('?entwickler=bahn&fest=1', PACK_IDS).home).toBe('hoehle');
    expect(glimpse('?entwickler=bahn', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=eis,bahn&fest=1', PACK_IDS).home).toBe('eis'); // eine genannte Welt geht vor
    // ohne `&fest=1` oder bei Ausbau 1 bleibt die Leiste, wie sie ist
    expect(full(devProgress(['bahn'], '?entwickler=bahn', saved), cave)).toBe(false);
    expect(devProgress(['bahn'], '?entwickler=bahn&bau=1&fest=1', saved).garden).toEqual(saved.garden);
    // dann wacht die Figur auch nicht im Höhlenbett auf (das Tor bleibt zu, mit `&vorladen=1` fehlt die Grotte)
    expect(glimpse('?entwickler=bahn&bau=1&fest=1', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=bahn&bau=0&fest=1', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=bahn&vorladen=1&fest=1', PACK_IDS).home).toBe('lichtung');
  });

  it('Höhlenpaket und Bahn gibt es (Lader); das Höhlentor hat seinen Schlüssel Tok, mit und ohne Schalter', () => {
    expect(PACK_IDS).toEqual([
      'eis',
      'hoehle',
      'bahn',
      'fahrt',
      'grube',
      'wolken',
      'lava',
      'wald',
      'sand',
      'pyramide',
      'garten',
      'eisgrotte',
      'glutkueche',
      'wolkenschloss',
      'biberbau',
      'lichternetz', // seit #255 X7b
      'riff', // seit #255 X2b
      'wasser',
      'pilze',
    ]); // seit #235 W0 die Wasserwelt, seit #298 PZ0 der Pilzwald
    expect(GATES.find((g) => g.id === 'hoehle')?.opens).toEqual({ key: 'tok', after: 'eis' });
    expect(keyOf('hoehle')).toBe('tok');
    expect(keyOf('eis')).toBe('pinguin');
    // seit #217 Aufgabe 14 öffnen die Erdmännchen das Sandtor (vorher 'sand'), seit #235 W12 die Otter das Muscheltor
    // (vorher 'wasser'), seit #298 PZ15 Schnirkel das Pilztor: ohne Schlüssel nur noch zurückgehalten
    expect(keyOf('pilze')).toBe('schnirkel');
    expect(withoutLive('pilze', () => keyOf('pilze'))).toBeUndefined();
  });
});

describe('Entwickler-Schalter: Glitzi (Wolkenwelt, Lieferung 3)', () => {
  const given: Progress = {
    met: [],
    garden: [],
    openGates: [],
    portals: [],
    position: [0, 0],
    day: 1,
    heard: [],
    found: [],
    razed: [],
    packs: { wolken: { gast: 1 } },
  };
  it('`&drache=1`: holt Eis-Welt, Grotte und Fahr-Engine mit, die Figur wacht im Bett aus `&bett=` auf (sonst Lichtung)', () => {
    expect(glimpse('?entwickler=wolken&drache=1', PACK_IDS)).toEqual({
      packs: ['wolken', 'eis', 'hoehle', 'fahrt'],
      home: 'lichtung',
    });
    expect(glimpse('?entwickler=wolken&drache=1&bett=hoehle', PACK_IDS).home).toBe('hoehle');
    expect(glimpse('?entwickler=wolken&drache=1&bett=eis', PACK_IDS).home).toBe('eis');
    expect(glimpse('?entwickler=wolken&drache=1&bett=mond', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=wolken&bett=eis', PACK_IDS)).toEqual({ packs: ['wolken'], home: 'wolken' }); // ohne Glitzi
    expect(glimpse('?entwickler=hoehle&drache=1', PACK_IDS)).toEqual({ packs: ['hoehle'], home: 'hoehle' }); // nur mit Wolken
  });

  it('spielt vor: Eis- und Höhlentor offen, alle Arten getroffen, Glitzi fällig am Bett; `&abend=1` schlafend', () => {
    const p = devProgress(['wolken', 'eis', 'hoehle'], '?entwickler=wolken&drache=1&bett=eis', given);
    expect(p.openGates).toEqual(['eis', 'hoehle']);
    // Lava-, Wald-, Wüsten-, Wasserwelt und Pilzwald (seit #96 Aufgabe 3, #147 Aufgabe 4, #217 Aufgabe 4, #235 W5 bzw.
    // #298 PZ6 mit Tieren) zählen für Glitzi nie mit (`OPENING.wolken`)
    const later = ['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'];
    const all = REGIONS.filter((x) => !later.includes(x.id)).flatMap((r) =>
      r.animals.map((a) => `${r.id}:${a.species}`),
    );
    expect(all.filter((id) => !p.met.includes(id))).toEqual([]);
    expect(p.met.some((id) => id.startsWith('wolken:'))).toBe(false);
    expect(p.packs.fahrt).toEqual({ wolken: { stage: 'faellig' } });
    expect(p.packs.wolken).toEqual({ gast: 1, bett: 'eis' }); // andere Felder bleiben
    const late = devProgress(['wolken'], '?entwickler=wolken&drache=1&abend=1', given);
    expect(late.packs.fahrt).toEqual({ wolken: { stage: 'faellig', schlaeft: true } });
    expect((late.packs.wolken as { bett: string }).bett).toBe('lichtung');
    expect(devProgress(['wolken'], '?entwickler=wolken', given)).toBe(given); // ohne `&drache=1` nichts
  });

  it('`&tor=1`: das Glitzerfeuer gemacht, Wolkentor offen, Glitzi Begleiter (Stufe `offen`); Aufwachen auf der Lichtung', () => {
    expect(glimpse('?entwickler=wolken&tor=1', PACK_IDS)).toEqual({
      packs: ['wolken', 'eis', 'hoehle', 'fahrt'],
      home: 'lichtung',
    });
    const p = devProgress(['wolken', 'eis', 'hoehle', 'fahrt'], '?entwickler=wolken&tor=1', given);
    expect(p.openGates).toEqual(['eis', 'hoehle', 'wolken']);
    expect(p.packs.fahrt).toEqual({ wolken: { stage: 'offen' } });
  });

  it('`?entwickler=lava&salamander=1` (#96, Aufgabe 5): holt Eis-Welt, Grotte, Wolkenwelt und Fahr-Engine, Bett aus `&bett=`', () => {
    expect(glimpse('?entwickler=lava&salamander=1', PACK_IDS)).toEqual({
      packs: ['lava', 'eis', 'hoehle', 'wolken', 'fahrt'],
      home: 'lichtung',
    });
    expect(glimpse('?entwickler=lava&salamander=1&bett=wolken', PACK_IDS).home).toBe('wolken');
    expect(glimpse('?entwickler=lava&salamander=1&bett=hoehle', PACK_IDS).home).toBe('hoehle');
    expect(glimpse('?entwickler=lava&salamander=1&bett=mond', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=lava&bett=eis', PACK_IDS)).toEqual({ packs: ['lava'], home: 'lava' }); // ohne Pünktchen
    expect(glimpse('?entwickler=wolken&salamander=1', PACK_IDS).packs).toEqual(['wolken']); // nur mit der Lava-Welt
  });

  it('spielt Pünktchen vor: Eis-, Höhlen- und Wolkentor offen, alle Arten samt Wolken getroffen, Glitzi Begleiter, Pünktchen fällig am Bett; `&abend=1` schlafend', () => {
    const p = devProgress(
      ['lava', 'eis', 'hoehle', 'wolken', 'fahrt'],
      '?entwickler=lava&salamander=1&bett=wolken',
      given,
    );
    expect(p.openGates).toEqual(['eis', 'hoehle', 'wolken']);
    // Wald-, Wüsten-, Wasserwelt und Pilzwald (#147, #217 Aufgabe 4, #235 W5 bzw. #298 PZ6) zählen für Pünktchen nie mit
    // (`OPENING.lava`)
    const later = ['lava', 'wald', 'sand', 'wasser', 'pilze'];
    const all = REGIONS.filter((x) => !later.includes(x.id)).flatMap((r) =>
      r.animals.map((a) => `${r.id}:${a.species}`),
    );
    expect(all.filter((id) => !p.met.includes(id))).toEqual([]);
    expect(p.packs.fahrt).toEqual({ wolken: { stage: 'offen' } });
    expect(p.packs.wolken).toEqual({ gast: 1, bett: 'wolken' }); // andere Felder bleiben
    expect(p.packs.lava).toEqual({ punkt: { stage: 'faellig' }, bett: 'wolken' });
    // der Pinguin wohnt schon auf der Schneewiese (wie beim Kind), sonst führte er an der Mündung der Eis-Welt (Nachtrag zu #96)
    expect(p.garden.filter((a) => a.id === 'eis:pinguin')).toEqual([{ id: 'eis:pinguin', species: 'pinguin' }]);
    const again = devProgress(['lava'], '?entwickler=lava&salamander=1', p);
    expect(again.garden.filter((a) => a.id === 'eis:pinguin')).toHaveLength(1); // nie doppelt
    const late = devProgress(['lava'], '?entwickler=lava&salamander=1&abend=1', given);
    expect(late.packs.lava).toEqual({ punkt: { stage: 'faellig', schlaeft: true }, bett: 'lichtung' });
    expect(devProgress(['lava'], '?entwickler=lava', given)).toBe(given); // ohne `&salamander=1` nichts
  });

  it('`?entwickler=wald&specht=1` (#147, Aufgabe 9): holt Eis-Welt, Grotte, Wolken- und Lava-Welt und Fahr-Engine, Bett aus `&bett=`', () => {
    expect(glimpse('?entwickler=wald&specht=1', PACK_IDS)).toEqual({
      packs: ['wald', 'eis', 'hoehle', 'wolken', 'lava', 'fahrt'],
      home: 'lichtung',
    });
    expect(glimpse('?entwickler=wald&specht=1&bett=lava', PACK_IDS).home).toBe('lava');
    expect(glimpse('?entwickler=wald&specht=1&bett=wolken', PACK_IDS).home).toBe('wolken');
    expect(glimpse('?entwickler=wald&specht=1&bett=mond', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=lava&specht=1', PACK_IDS).packs).toEqual(['lava']); // nur mit der Wald-Welt
  });

  it('spielt den alten Specht vor: Eis-, Höhlen-, Wolken- und Lavator offen, alle Arten samt Lava getroffen, der Specht fällig am Bett; `&abend=1` schlafend', () => {
    const p = devProgress(
      ['wald', 'eis', 'hoehle', 'wolken', 'lava', 'fahrt'],
      '?entwickler=wald&specht=1&bett=lava',
      given,
    );
    expect(p.openGates).toEqual(['eis', 'hoehle', 'wolken', 'lava']);
    // Wald-, Wüsten-, Wasserwelt und Pilzwald (#217 Aufgabe 4, #235 W5, #298 PZ6) zählen für den Specht nie mit
    // (`OPENING.wald`), alle anderen ganz
    const later = ['wald', 'sand', 'wasser', 'pilze'];
    const all = REGIONS.filter((x) => !later.includes(x.id)).flatMap((r) =>
      r.animals.map((a) => `${r.id}:${a.species}`),
    );
    expect(all.filter((id) => !p.met.includes(id))).toEqual([]);
    expect(p.packs.fahrt).toEqual({ wolken: { stage: 'offen' } });
    expect(p.packs.lava).toEqual({ punkt: { stage: 'offen' } });
    expect(p.packs.wald).toEqual({ specht: { stage: 'faellig' }, bett: 'lava' });
    const late = devProgress(['wald'], '?entwickler=wald&specht=1&abend=1', given);
    expect(late.packs.wald).toEqual({ specht: { stage: 'faellig', schlaeft: true }, bett: 'lichtung' });
    expect(devProgress(['wald'], '?entwickler=wald', given)).toBe(given); // ohne `&specht=1` nichts
  });

  it('`?entwickler=sand&erdmaennchen=1` (#217, Aufgabe 10): holt alle Welten davor und die Fahr-Engine, Bett aus `&bett=`', () => {
    expect(glimpse('?entwickler=sand&erdmaennchen=1', PACK_IDS)).toEqual({
      packs: ['sand', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'fahrt'],
      home: 'lichtung',
    });
    expect(glimpse('?entwickler=sand&erdmaennchen=1&bett=wald', PACK_IDS).home).toBe('wald');
    expect(glimpse('?entwickler=sand&erdmaennchen=1&bett=hoehle', PACK_IDS).home).toBe('hoehle');
    expect(glimpse('?entwickler=sand&erdmaennchen=1&bett=mond', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=sand', PACK_IDS).home).toBe('sand'); // ohne: im Zeltbett
    expect(glimpse('?entwickler=wald&erdmaennchen=1', PACK_IDS).packs).toEqual(['wald']); // nur mit der Wüste
  });

  it('spielt die Erdmännchen vor: alle Tore vor der Wüste offen, alle Arten samt Wald getroffen, fällig am Bett; `&abend=1` schlafend', () => {
    const p = devProgress(
      ['sand', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'fahrt'],
      '?entwickler=sand&erdmaennchen=1&bett=wald',
      given,
    );
    expect(p.openGates).toEqual(['eis', 'hoehle', 'wolken', 'lava', 'wald']);
    // Wasserwelt und Pilzwald (#235 W5, #298 PZ6 mit Tieren) zählen für die Erdmännchen nie mit (`OPENING.sand`)
    const all = REGIONS.filter((x) => !['sand', 'wasser', 'pilze'].includes(x.id)).flatMap((r) =>
      r.animals.map((a) => `${r.id}:${a.species}`),
    );
    expect(all.filter((id) => !p.met.includes(id))).toEqual([]);
    expect(p.met.some((id) => id.startsWith('sand:'))).toBe(false); // Arten der Wüste zählen für sie nie mit
    expect(p.packs.wald).toEqual({ specht: { stage: 'offen' } });
    expect(p.packs.sand).toEqual({ erdmaennchen: { stage: 'faellig' }, bett: 'wald' });
    const late = devProgress(['sand'], '?entwickler=sand&erdmaennchen=1&abend=1', given);
    expect(late.packs.sand).toEqual({ erdmaennchen: { stage: 'faellig', schlaeft: true }, bett: 'lichtung' });
    expect(devProgress(['sand'], '?entwickler=sand', given)).toBe(given); // ohne `&erdmaennchen=1` nichts
  });

  it('`?entwickler=wasser&otter=1` (#235 W11): holt alle Welten davor und die Fahr-Engine, Bett aus `&bett=` (alle sieben)', () => {
    expect(glimpse('?entwickler=wasser&otter=1', PACK_IDS)).toEqual({
      packs: ['wasser', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'fahrt'],
      home: 'lichtung',
    });
    for (const bett of ['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand'] as const)
      expect(glimpse(`?entwickler=wasser&otter=1&bett=${bett}`, PACK_IDS).home).toBe(bett);
    expect(glimpse('?entwickler=wasser&otter=1&bett=mond', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=wasser', PACK_IDS).home).toBe('wasser'); // ohne: im Bett am Pfahlhaus
    expect(glimpse('?entwickler=sand&otter=1', PACK_IDS).packs).toEqual(['sand']); // nur mit der Wasserwelt
  });

  it('spielt die Otter vor: alle Tore vor der Wasserwelt offen, alle Arten samt Wüste getroffen, fällig am Bett; `&abend=1` schlafend', () => {
    const p = devProgress(
      ['wasser', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'fahrt'],
      '?entwickler=wasser&otter=1&bett=sand',
      given,
    );
    expect(p.openGates).toEqual(['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand']);
    // der Pilzwald (#298 PZ6 mit Tieren) zählt für die Otter nie mit (`OPENING.wasser`)
    const all = REGIONS.filter((x) => x.id !== 'wasser' && x.id !== 'pilze').flatMap((r) =>
      r.animals.map((a) => `${r.id}:${a.species}`),
    );
    expect(all.filter((id) => !p.met.includes(id))).toEqual([]);
    expect(p.met.some((id) => id.startsWith('wasser:'))).toBe(false); // Arten der Wasserwelt zählen für sie nie mit
    expect(p.packs.sand).toEqual({ erdmaennchen: { stage: 'offen' } });
    expect(p.packs.wasser).toEqual({ otter: { stage: 'faellig' }, bett: 'sand' });
    const late = devProgress(['wasser'], '?entwickler=wasser&otter=1&abend=1', given);
    expect(late.packs.wasser).toEqual({ otter: { stage: 'faellig', schlaeft: true }, bett: 'lichtung' });
    expect(devProgress(['wasser'], '?entwickler=wasser', given)).toBe(given); // ohne `&otter=1` nichts
  });

  it('`?entwickler=pilze&schnecke=1` (#298 PZ11): holt alle Welten davor und die Fahr-Engine, Bett aus `&bett=` (alle acht)', () => {
    expect(glimpse('?entwickler=pilze&schnecke=1', PACK_IDS)).toEqual({
      packs: ['pilze', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'fahrt'],
      home: 'lichtung',
    });
    for (const bett of ['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand', 'wasser'] as const)
      expect(glimpse(`?entwickler=pilze&schnecke=1&bett=${bett}`, PACK_IDS).home).toBe(bett);
    expect(glimpse('?entwickler=pilze&schnecke=1&bett=mond', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=pilze', PACK_IDS).home).toBe('pilze'); // ohne: im Pilzbett
    expect(glimpse('?entwickler=wasser&schnecke=1', PACK_IDS).packs).toEqual(['wasser']); // nur mit dem Pilzwald
  });

  it('spielt Schnirkel vor: alle Tore vor dem Pilzwald offen, alle Arten samt Wasserwelt getroffen, fällig am Bett; `&abend=1` im Haus', () => {
    const p = devProgress(
      ['pilze', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'fahrt'],
      '?entwickler=pilze&schnecke=1&bett=wasser',
      given,
    );
    expect(p.openGates).toEqual(['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser']);
    const all = REGIONS.filter((x) => x.id !== 'pilze').flatMap((r) => r.animals.map((a) => `${r.id}:${a.species}`));
    expect(all.filter((id) => !p.met.includes(id))).toEqual([]);
    expect(p.met.some((id) => id.startsWith('pilze:'))).toBe(false); // Arten des Pilzwalds zählen für sie nie mit
    expect(p.packs.wasser).toEqual({ otter: { stage: 'offen' } });
    expect(p.packs.pilze).toEqual({ bote: { stage: 'faellig' }, bett: 'wasser' });
    const late = devProgress(['pilze'], '?entwickler=pilze&schnecke=1&abend=1', given);
    expect(late.packs.pilze).toEqual({ bote: { stage: 'faellig', schlaeft: true }, bett: 'lichtung' });
    expect(devProgress(['pilze'], '?entwickler=pilze', given)).toBe(given); // ohne `&schnecke=1` nichts
  });
});

describe('Fest im Pilzwald vorspielen (#298 PZ13)', () => {
  const given: Progress = {
    met: [],
    garden: [],
    openGates: [],
    portals: [],
    position: [0, 0],
    day: 1,
    heard: [],
    found: [],
    razed: [],
    packs: {},
  };

  it('`?entwickler=pilze&pilzfest=1`: holt alle Welten und die Fahr-Engine, Bett aus `&bett=` (alle neun), sonst die Lichtung', () => {
    expect(glimpse('?entwickler=pilze&pilzfest=1', PACK_IDS)).toEqual({
      packs: ['pilze', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'fahrt'],
      home: 'lichtung',
    });
    for (const bett of ['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand', 'wasser', 'pilze'] as const)
      expect(glimpse(`?entwickler=pilze&pilzfest=1&bett=${bett}`, PACK_IDS).home).toBe(bett);
    expect(glimpse('?entwickler=pilze&pilzfest=1&bett=mond', PACK_IDS).home).toBe('lichtung');
    expect(glimpse('?entwickler=wasser&pilzfest=1', PACK_IDS).packs).toEqual(['wasser']); // nur mit dem Pilzwald
  });

  it('alle Tore offen, jede Art getroffen, Schnirkel zu Hause, das Fest fällig; ein Fest im Spielstand bleibt', () => {
    const all = ['pilze', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'fahrt'] as const;
    const p = devProgress(all, '?entwickler=pilze&pilzfest=1&bett=wald', given);
    expect([...p.openGates].sort()).toEqual(['eis', 'hoehle', 'lava', 'pilze', 'sand', 'wald', 'wasser', 'wolken']);
    const species = REGIONS.flatMap((r) => r.animals.map((a) => `${r.id}:${a.species}`));
    expect(species.filter((id) => !p.met.includes(id))).toEqual([]);
    expect(p.packs.pilze).toEqual({ bote: { stage: 'offen' }, fest: { stage: 'faellig' } });
    const done = { ...given, packs: { pilze: { fest: { stage: 'vorbei', kette: true } } } };
    expect(devProgress(all, '?entwickler=pilze&pilzfest=1', done).packs.pilze).toEqual({
      bote: { stage: 'offen' },
      fest: { stage: 'vorbei', kette: true },
    });
    expect(devProgress(['pilze'], '?entwickler=pilze', given)).toBe(given); // ohne `&pilzfest=1` nichts
  });
});

describe('Test-Gang der Pyramide (#234 P0)', () => {
  it('`?entwickler=pyramide` öffnet ihn, auch mit Komma; ohne Schalter nie, und er holt kein Welt-Paket', () => {
    expect(gangIn('?entwickler=pyramide')).toBe(true);
    expect(gangIn('?entwickler=sand,pyramide')).toBe(true);
    expect(gangIn('')).toBe(false);
    expect(gangIn('?entwickler=sand')).toBe(false);
    expect(gangIn('?pyramide=1')).toBe(false);
    expect(glimpse('?entwickler=pyramide', PACK_IDS)).toEqual({ packs: [], home: null });
    expect(livesIn('?entwickler=pyramide')).toEqual([]);
  });
});

describe('Garten oben ansehen (#255 X1b, `?entwickler=hoehle&innen=1`)', () => {
  it('holt Grotte und Garten, die Figur wacht im Höhlenbett auf (der Garten hat keins drinnen), seine Tür ist wach', () => {
    expect(insidesIn('?entwickler=hoehle&innen=1')).toEqual(['garten']);
    expect(awakeIn('?entwickler=hoehle&innen=1')).toEqual(['garten']);
    expect(glimpse('?entwickler=hoehle&innen=1', PACK_IDS)).toEqual({ packs: ['hoehle', 'garten'], home: 'garten' });
    expect(livesIn('?entwickler=hoehle&innen=1')).toEqual([]); // die Grotte hat keinen Welt-Schalter
  });

  it('ohne `&innen=1` nichts davon; die Pyramide behält ihre schlafende Tür (sie hat ihre Bettkammer)', () => {
    expect(insidesIn('?entwickler=hoehle')).toEqual([]);
    expect(awakeIn('?entwickler=hoehle')).toEqual([]);
    expect(awakeIn('?entwickler=sand&innen=1')).toEqual([]);
    expect(awakeIn('?innen=1')).toEqual([]);
  });
});

describe('Eisgrotte ansehen (#255 X3b, `?entwickler=eis&innen=1`)', () => {
  it('holt Eis-Welt und Eisgrotte, die Figur wacht im Schneebett der Iglu-Bettkammer auf, der Spalt ist wach', () => {
    expect(insidesIn('?entwickler=eis&innen=1')).toEqual(['eisgrotte']);
    expect(awakeIn('?entwickler=eis&innen=1')).toEqual(['eisgrotte']);
    expect(glimpse('?entwickler=eis&innen=1', PACK_IDS)).toEqual({ packs: ['eis', 'eisgrotte'], home: 'eisgrotte' });
    expect(livesIn('?entwickler=eis&innen=1')).toEqual([]); // die Eis-Welt hat keinen Welt-Schalter
  });

  it('ohne `&innen=1` nichts davon', () => {
    expect(insidesIn('?entwickler=eis')).toEqual([]);
    expect(awakeIn('?entwickler=eis')).toEqual([]);
    expect(glimpse('?entwickler=eis', PACK_IDS)).toEqual({ packs: ['eis'], home: 'eis' });
  });
});

describe('Glutküche ansehen (#255 X4b, `?entwickler=lava&innen=1`)', () => {
  it('holt Lava-Welt und Glutküche, die Figur wacht in Oma Glimms Ofenbett auf, die Ofenklappe ist wach', () => {
    expect(insidesIn('?entwickler=lava&innen=1')).toEqual(['glutkueche']);
    expect(awakeIn('?entwickler=lava&innen=1')).toEqual(['glutkueche']);
    expect(glimpse('?entwickler=lava&innen=1', PACK_IDS)).toMatchObject({
      packs: ['lava', 'glutkueche'],
      home: 'glutkueche',
    });
  });

  it('ohne `&innen=1` nichts davon', () => {
    expect(insidesIn('?entwickler=lava')).toEqual([]);
    expect(awakeIn('?entwickler=lava')).toEqual([]);
    expect(glimpse('?entwickler=lava', PACK_IDS)).toMatchObject({ packs: ['lava'], home: 'lava' });
  });
});

describe('Wolkenschloss ansehen (#255 X5b, X5c, `?entwickler=wolken&innen=1`)', () => {
  it('holt Wolkenwelt und Wolkenschloss, die Figur wacht im Himmelbett im Hof auf (seit Schritt c), das Aufzug-Wölkchen ist wach', () => {
    expect(insidesIn('?entwickler=wolken&innen=1')).toEqual(['wolkenschloss']);
    expect(awakeIn('?entwickler=wolken&innen=1')).toEqual(['wolkenschloss']);
    expect(glimpse('?entwickler=wolken&innen=1', PACK_IDS)).toMatchObject({
      packs: ['wolken', 'wolkenschloss'],
      home: 'wolkenschloss',
    });
  });

  it('ohne `&innen=1` nichts davon', () => {
    expect(insidesIn('?entwickler=wolken')).toEqual([]);
    expect(awakeIn('?entwickler=wolken')).toEqual([]);
    expect(glimpse('?entwickler=wolken', PACK_IDS)).toMatchObject({ packs: ['wolken'], home: 'wolken' });
  });
});

describe('Biberbau ansehen (#255 X6b, `?entwickler=wald&innen=1`)', () => {
  it('holt Wald-Welt und Biberbau, die Figur wacht im Blätterbett hinter dem Eingang auf, der Eingang ist wach', () => {
    expect(insidesIn('?entwickler=wald&innen=1')).toEqual(['biberbau']);
    expect(awakeIn('?entwickler=wald&innen=1')).toEqual(['biberbau']);
    expect(glimpse('?entwickler=wald&innen=1', PACK_IDS)).toMatchObject({
      packs: ['wald', 'biberbau'],
      home: 'biberbau',
    });
  });

  it('ohne `&innen=1` nichts davon', () => {
    expect(insidesIn('?entwickler=wald')).toEqual([]);
    expect(awakeIn('?entwickler=wald')).toEqual([]);
    expect(glimpse('?entwickler=wald', PACK_IDS)).toMatchObject({ packs: ['wald'], home: 'wald' });
  });
});

describe('Lichternetz ansehen (#255 X7b, `?entwickler=pilze&innen=1`)', () => {
  it('holt Pilzwald und Lichternetz, die Figur wacht im Moosnest hinter der Hutklappe auf, die Klappe ist wach', () => {
    expect(insidesIn('?entwickler=pilze&innen=1')).toEqual(['lichternetz']);
    expect(awakeIn('?entwickler=pilze&innen=1')).toEqual(['lichternetz']);
    expect(glimpse('?entwickler=pilze&innen=1', PACK_IDS)).toMatchObject({
      packs: ['pilze', 'lichternetz'],
      home: 'lichternetz',
    });
  });

  it('ohne `&innen=1` nichts davon', () => {
    expect(insidesIn('?entwickler=pilze')).toEqual([]);
    expect(awakeIn('?entwickler=pilze')).toEqual([]);
    expect(glimpse('?entwickler=pilze', PACK_IDS)).toMatchObject({ packs: ['pilze'], home: 'pilze' });
  });
});

describe('Riff ansehen (#255 X2b, `?entwickler=wasser&innen=1`)', () => {
  it('holt Wasserwelt und Riff, die Figur wacht im Flachriff hinter dem Tauchsteg auf, der Steg ist wach', () => {
    expect(insidesIn('?entwickler=wasser&innen=1')).toEqual(['riff']);
    expect(awakeIn('?entwickler=wasser&innen=1')).toEqual(['riff']);
    expect(glimpse('?entwickler=wasser&innen=1', PACK_IDS)).toMatchObject({
      packs: ['wasser', 'riff'],
      home: 'riff',
    });
  });

  it('ohne `&innen=1` nichts davon', () => {
    expect(insidesIn('?entwickler=wasser')).toEqual([]);
    expect(awakeIn('?entwickler=wasser')).toEqual([]);
    expect(glimpse('?entwickler=wasser', PACK_IDS)).toMatchObject({ packs: ['wasser'], home: 'wasser' });
  });
});

describe('Innenraum ansehen (#234 P3b, `&innen=1`)', () => {
  it('`?entwickler=sand&innen=1` holt Wüste und Pyramide, die Figur wacht in der Bettkammer auf', () => {
    expect(insidesIn('?entwickler=sand&innen=1')).toEqual(['pyramide']);
    expect(glimpse('?entwickler=sand&innen=1', PACK_IDS)).toEqual({ packs: ['sand', 'pyramide'], home: 'pyramide' });
    expect(livesIn('?entwickler=sand&innen=1')).toEqual(['sand']);
  });

  it('ohne `&innen=1`, ohne die Wüste oder ohne Schalter nichts davon; `?entwickler=pyramide` bleibt der Test-Gang', () => {
    expect(insidesIn('?entwickler=sand')).toEqual([]);
    expect(insidesIn('?entwickler=wasser')).toEqual([]); // seit #255 X2b holt `&innen=1` in der Wasserwelt das Riff
    expect(insidesIn('?innen=1')).toEqual([]);
    expect(insidesIn('?entwickler=pyramide&innen=1')).toEqual([]);
    expect(glimpse('?entwickler=sand', PACK_IDS)).toEqual({ packs: ['sand'], home: 'sand' });
    expect(glimpse('?entwickler=pyramide', PACK_IDS)).toEqual({ packs: [], home: null }); // kein Paket, nur der Gang
    expect(glimpse('?entwickler=sand,pyramide', PACK_IDS)).toEqual({ packs: ['sand'], home: 'sand' });
    expect(PACK_IDS).toContain('pyramide'); // das Paket gibt es, nur der Name im Schalter gehört dem Gang
  });
});

describe('Messen auf dem Gerät (`&messen=1`, #234 P11)', () => {
  it('nur zusammen mit einem Entwickler-Schalter, nie für das Kind', () => {
    expect(messenIn('?entwickler=sand&innen=1&messen=1')).toBe(true);
    expect(messenIn('?messen=1')).toBe(false);
    expect(messenIn('?entwickler=sand&innen=1')).toBe(false);
    expect(messenIn('?entwickler=sand&messen=0')).toBe(false);
  });
});
