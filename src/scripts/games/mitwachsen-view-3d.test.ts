import { describe, expect, it, vi } from 'vitest';
import type { Cell } from './mitwachsen-cell';
import { COOL_GREY, Views3D, mergeDecos, type Frame, type View3D } from './mitwachsen-view-3d';
import { crestBoxes } from './worlds/eis/mitwachsen-ice-rim';
import { knobBoxes } from './worlds/hoehle/mitwachsen-cave-rim';
import { Group } from 'three';
import { EIS_PACK, HOEHLE_PACK, worldOf } from './test-worlds';
import type { Scene } from './mitwachsen-render';
import { initialState } from './mitwachsen-state';

const WOOD: Frame = ['#8a5a30', null, 'holz'];
const snow: Cell = { h: 2, ground: 'snow', deco: 'bed', region: 'eis', solid: false, biome: 'eis' };
const grass: Cell = { h: 1, ground: 'grass', deco: 'bed', region: 'lichtung', solid: false };
const STATE = initialState(worldOf(1));
const SC = { now: 0, reduced: false } as Scene;

describe('Haken der 3D-Ansicht für Welt-Pakete (Views3D)', () => {
  it('zwei Pakete nebeneinander: Luft nur aus der Grotte und nur in ihr, Dinge beider Welten, keine Deko überschrieben', async () => {
    const v = new Views3D();
    expect(v.air('hoehle')).toBeUndefined(); // ohne 3D-Teil wie auf der Lichtung
    await v.use(EIS_PACK, () => {});
    await v.use(HOEHLE_PACK, () => {});
    expect(v.air('hoehle')).toMatchObject({ sky: '#4a4370', mist: '#8a82b0' });
    expect(v.air('lichtung')).toBeUndefined();
    expect(v.air('eis')).toBeUndefined();
    expect(v.look('hoehle')).toBeDefined();
    const ice = Object.keys((await EIS_PACK.view3d!()).decos);
    const cave = Object.keys((await HOEHLE_PACK.view3d!()).decos);
    // ein Paket überschreibt nie die Dinge des anderen: Nur den Rand (`rock`) haben beide, dort fragt die Ansicht beide
    // (`mergeDecos`, Zacken auf dem Tiefeis, Buckel auf dem Tiefstein; worlds/hoehle/mitwachsen-cave-rim.test.ts)
    expect(ice.filter((d) => cave.includes(d))).toEqual(['rock']);
    expect(Object.keys(v.decos.decos)).toEqual([...new Set([...ice, ...cave])]);
  });

  it('Rand teilen (mergeDecos, #124): Zacken nur auf dem Tiefeis, Buckel nur auf dem Tiefstein, in jeder Reihenfolge', async () => {
    const [eis3d, cave3d] = [await EIS_PACK.view3d!(), await HOEHLE_PACK.view3d!()];
    const AT = { now: 0, reduced: false, picked: {}, packs: {} };
    const wall = (more: Partial<Cell> = {}): Cell => ({
      h: 3,
      ground: 'grotto',
      deco: 'rock',
      region: 'border',
      solid: true,
      biome: 'hoehle',
      ...more,
    });
    const cave = wall({ rim: true });
    const ice: Cell = { h: 3, ground: 'ice', deco: 'rock', region: 'border', solid: true, biome: 'eis', rim: true };
    const w = worldOf(1, [HOEHLE_PACK]);
    for (const views of [
      [eis3d, cave3d],
      [cave3d, eis3d],
    ]) {
      const rock = mergeDecos(views).rock!;
      expect(rock(w, cave, 2, 3, AT)).toEqual(knobBoxes(cave, 2, 3));
      expect(rock(w, ice, 2, 3, AT)).toEqual(crestBoxes(ice, 2, 3));
      expect(rock(w, wall(), 2, 3, AT)).toEqual([]); // ohne Rand: nichts, wie bisher mit der Eis-Welt
    }
    expect(crestBoxes(cave, 2, 3)).toEqual([]); // die Zacken bleiben in der Eis-Welt
    expect(mergeDecos([cave3d]).rock!(w, wall(), 2, 3, AT)).toBeNull();
    expect(mergeDecos([eis3d, cave3d]).stalagmite).toBe(cave3d.decos.stalagmite); // eine Welt allein: dieselbe Zeichnung
  });

  it('Wasser je Welt des Felds: in der Grotte türkis, sonst (undefined) blau wie überall, auch solange der 3D-Teil fehlt', async () => {
    const water = (biome?: Cell['biome']): Cell => ({
      h: 0,
      ground: 'water',
      deco: null,
      region: 'hoehle',
      solid: false,
      biome,
    });
    const v = new Views3D();
    expect(v.water(water('hoehle'))).toBeUndefined();
    await v.use(EIS_PACK, () => {});
    await v.use(HOEHLE_PACK, () => {});
    const cave = (await HOEHLE_PACK.view3d!()).water!;
    expect(v.water(water('hoehle'))).toBe(cave);
    expect(v.water(water('eis'))).toBeUndefined();
    expect(v.water(water())).toBeUndefined();
  });

  it('solange der 3D-Teil fehlt: schlicht (Boden wie auf der Lichtung, Bett aus Holz, kein Schmuck am Tor)', () => {
    const v = new Views3D();
    expect(v.ground(snow, ['eis'], 0, 0)).toBeNull();
    expect(v.bedFrame(snow, WOOD)).toBe(WOOD);
    expect(v.look('eis')).toBeUndefined();
    expect(v.decos.decos).toEqual({});
    expect(v.glow(1, false, 500)).toEqual([1, 1, 1]); // Quader 'glow' leuchten wie gebaut
    expect(v.cool({ evening: 0, night: 1 })).toBe(0); // Lava kühlt nicht ab
    expect(v.coolTint()).toBe(COOL_GREY); // und kühlte sie ab, dann gleichmäßig dunkler
    const scene = new Group();
    v.layers(scene, worldOf(1), STATE, SC);
    expect(scene.children).toEqual([]); // nichts, was je Bild nachgeführt wird (keine Fußspuren)
  });

  it('lädt den 3D-Teil eines Pakets einmal; danach baut er Boden, Bett, Dinge und Tor seiner Welt', async () => {
    const v = new Views3D();
    let ready = 0;
    let loads = 0;
    const pack = { id: 'eis' as const, view3d: () => (loads++, EIS_PACK.view3d!()) };
    await Promise.all([v.use(pack, () => ready++), v.use(pack, () => ready++)]);
    await v.use(pack, () => ready++);
    expect([loads, ready]).toEqual([1, 1]);
    expect(v.ground(snow, [], 0, 0)?.tiles).toEqual(['snowTop', 'ice', 'ice']);
    expect(v.bedFrame(snow, WOOD)).not.toBe(WOOD); // aus Schnee
    expect(v.bedFrame(grass, WOOD)).toBe(WOOD);
    expect(v.ground(grass, ['eis'], 0, 0)).toBeNull();
    expect(v.look('eis')).toBeDefined();
    expect(v.look('sand')).toBeUndefined();
    expect(Object.keys(v.decos.decos).sort()).toEqual([
      'crystal',
      'fishcrate',
      'floe',
      'hillstep',
      'icebowl',
      'iceflower',
      'iceglint',
      'icicle',
      'igloo',
      'numflag',
      'pebbles',
      'rock',
      'snowdrift',
      'snowheap',
      'tundra',
      'watertrough',
    ]);
    // Leuchten: ohne Polarlicht wie gebaut, mit ihm heller (aus dem Paket)
    expect(v.glow(0, false, 0)).toEqual([1, 1, 1]);
    expect(v.glow(1, true, 0)[1]).toBeGreaterThan(1);
    // je Bild nachgeführt: die Fußspuren im Schnee, einmal in die Szene gehängt (nach neuem Kontext in die neue)
    const { layer } = await EIS_PACK.view3d!();
    const [one, two] = [new Group(), new Group()];
    v.layers(one, worldOf(1), STATE, SC);
    v.layers(one, worldOf(1), STATE, SC);
    expect(one.children).toEqual([layer!.object]);
    v.layers(two, worldOf(1), STATE, SC);
    expect([one.children, two.children]).toEqual([[], [layer!.object]]);
  });

  it('scheitert das Laden, bleibt es schlicht ohne Fehler und wird beim nächsten Aufruf wieder versucht', async () => {
    const v = new Views3D();
    let ready = 0;
    let fail = true;
    const view3d = (): Promise<View3D> => (fail ? Promise.reject(new Error('offline')) : EIS_PACK.view3d!());
    await v.use({ id: 'eis', view3d }, () => ready++);
    expect([ready, v.look('eis')]).toEqual([0, undefined]);
    fail = false;
    await v.use({ id: 'eis', view3d }, () => ready++);
    expect(ready).toBe(1);
    expect(v.look('eis')).toBeDefined();
  });

  it('scheitert das Laden, versucht es nach retryMs (RETRY_3D_MS) von selbst wieder, bis er da ist; stop beendet das', async () => {
    const v = new Views3D(5);
    let ready = 0;
    let loads = 0;
    const view3d = (): Promise<View3D> => (++loads < 3 ? Promise.reject(new Error('offline')) : EIS_PACK.view3d!());
    await v.use({ id: 'eis', view3d }, () => ready++);
    await vi.waitFor(() => expect(ready).toBe(1));
    expect(loads).toBe(3);
    expect(v.look('eis')).toBeDefined();

    const gone = new Views3D(5);
    let tries = 0;
    await gone.use({ id: 'eis', view3d: () => (tries++, Promise.reject(new Error('offline'))) }, () => ready++);
    gone.stop(); // die 3D-Ansicht geht: kein weiterer Versuch
    await new Promise((done) => setTimeout(done, 30));
    expect(tries).toBe(1);
  });

  it('ein Paket ohne 3D-Teil ändert nichts', async () => {
    const v = new Views3D();
    let ready = 0;
    await v.use({ id: 'eis' }, () => ready++);
    expect([ready, v.look('eis')]).toEqual([0, undefined]);
  });
});
