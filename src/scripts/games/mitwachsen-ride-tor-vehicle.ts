// Das Fahrzeug der Öffnung mit seinem Boten am Bett (#298 PZ11 Review, aus dem Muschelboot der Wasserwelt gezogen,
// damit Schnirkel des Pilzwalds es ohne Kopie nutzt) – rein, ohne DOM, nur für Pakete: Ereignis der Öffnung (`torOn`,
// `torAsleep`, `torBed`), Aussteigen neben dem Fahrzeug (`besideOf`), das Fahrzeug für die Fahr-Engine (Pendel bei
// offenem Tor, sonst die Fahrt der Öffnung vom Bett mit Halt vor dem Tor, `torOf` in mitwachsen-ride-tor.ts), Glitzis
// Lockruf (`torSight`) und für das Ritual am Tor Halt und Öffnungsgrad (`atHoldOf`, `ajarOf`). Was jede Welt anders
// macht (Spielstand ihres Boten, Strecken, Aussteigen), gibt ihr Paket an.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wasserwelt“ und „Der Pilzwald“, Öffnung)

import { bendFor, pointAt } from '../../lib/games/bend';
import { keyInPlay, type GateId, type Point, type RegionId } from '../../data/games/mitwachsen';
import type { RideSpec } from '../../data/games/mitwachsen-rides';
import type { Heave } from './mitwachsen-guide';
import type { HeraldEntry, HeraldSave } from './mitwachsen-herald-save';
import type { Ride } from './mitwachsen-pack-types';
import { besideStop } from './mitwachsen-ride-pendel';
import { withRiddenAlways } from './mitwachsen-ride-save';
import { handsFree, holdOf, notDuring, torSightOf, type Tor, type TorEvent } from './mitwachsen-ride-tor';
import type { RideRoute, Rider, Vehicle } from './mitwachsen-rider';
import type { Sight } from './mitwachsen-sight';
import type { World } from './mitwachsen-world';

/** Was ein Fahrzeug der Öffnung mit Boten am Bett (`torVehicle`) vom Zustand sieht */
type TorState = Pick<Rider, 'packs' | 'openGates'> & { ride?: Ride };

/** Was ein Fahrzeug der Öffnung mit Boten von anderen unterscheidet (`torVehicle`) */
export type TorVehicleSpec<E extends HeraldEntry> = {
  /** Sein Eintrag in `RIDES` */
  readonly spec: RideSpec;
  /** Sein Tor */
  readonly gate: GateId;
  /** Spielstand seines Boten (`heraldSave`): fällig, schlafend, Bett */
  readonly save: HeraldSave<E>;
  /** Seine Fahrt der Öffnung (`torOf`) */
  readonly tor: Pick<Tor, 'beds' | 'route'>;
  /** Sein Pendel (die gewöhnliche Strecke bei offenem Tor) */
  readonly pendel: (world: World) => RideRoute | undefined;
  /** Neben ihm aussteigen: so viele Felder längs des Kurses versetzt, die besten zuerst (`besideStop`) */
  readonly beside: readonly number[];
  /** Kennung der Sehenswürdigkeit am Bett (`TorEvent.id`) */
  readonly event: string;
};

/** Ein Fahrzeug der Öffnung mit Boten am Bett (`torVehicle`): Regeln, Ereignis und Lockruf */
export type TorVehicle = {
  /**
   * Gilt das Ereignis der Öffnung? Sein Bote ist fällig, sein Schlüssel im Spiel (nur mit dem Schalter seiner Welt) und
   * das Tor zu; oder es ging gerade auf, während das Kind noch darin sitzt (die Fahrt der Öffnung fährt dann durch das
   * Tor bis an seinen Halt zu Ende)
   */
  readonly torOn: (s: TorState) => boolean;
  /** Schläft es (bzw. sein Bote) seit dem Abend (wartet bis zum nächsten Spieltag)? */
  readonly torAsleep: (s: TorState) => boolean;
  /** Das Bett, an dem es wartet bzw. von dem es losfuhr: das, in dem das Kind zuletzt einschlief */
  readonly torBed: (s: Pick<Rider, 'packs'>) => RegionId | undefined;
  /**
   * Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`, die besten zuerst; die Engine nimmt das erste
   * freie, sonst das nächste freie Feld): quer zur Richtung, in der es am Halt steht (die der nächsten Fahrt), nach
   * `beside` längs versetzt, auf der Seite mehr nach Osten oder Westen in der Karte (bei Gleichstand Osten); erst dann
   * die andere Seite (`besideStop`). Am Ende der Fahrt der Öffnung ruht es danach als Pendel: Dessen Richtung zählt
   */
  readonly besideOf: (s: TorState, world: World, end: 'home' | 'out') => Point[];
  /**
   * Das Fahrzeug für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Tor; solange sein Bote fällig ist,
   * die Fahrt der Öffnung vom Bett mit Halt vor dem Tor (bis das Ritual vorbei ist; die Hände werden frei)
   */
  readonly vehicle: Vehicle;
  /** Glitzi führt zu ihm am Bett, solange das Ereignis gilt (`torSightOf`) */
  readonly torSight: (v: Vehicle) => Sight;
  /** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (`notDuring`) */
  readonly notDuringTor: (sight: Sight) => Sight;
};

/**
 * Ein Fahrzeug der Öffnung, das mit seinem Boten am Bett wartet, nach `spec` (#298 PZ11 Review, aus dem Muschelboot
 * gezogen, damit Schnirkel des Pilzwalds es ohne Kopie nutzt)
 */
export function torVehicle<E extends HeraldEntry>(spec: TorVehicleSpec<E>): TorVehicle {
  const { save, gate } = spec;
  const id = spec.spec.id;
  const torOn = (s: TorState): boolean => {
    if (save.of(s.packs)?.stage !== 'faellig' || !keyInPlay(gate, s.openGates)) return false;
    return !s.openGates.includes(gate) || s.ride?.id === id;
  };
  const torAsleep = (s: TorState): boolean => torOn(s) && !!save.of(s.packs)?.schlaeft;
  const torBed = (s: Pick<Rider, 'packs'>): RegionId | undefined => {
    const bett = save.bett(s.packs);
    return bett && spec.tor.beds.includes(bett) ? bett : undefined;
  };
  const vehicle: Vehicle = {
    spec: spec.spec,
    // verbunden (#187 E2): bei offenem Tor, sobald die Fahrt der Öffnung an seinem Halt angekommen ist
    links: (s) => s.openGates.includes(gate) && save.of(s.packs)?.stage !== 'faellig',
    route(world, s) {
      if (torOn(s)) {
        const r = s as Partial<Rider> & Pick<Rider, 'packs'>;
        const bett = torBed(r);
        if (!bett || (r.sleeping && r.ride?.id !== id)) return undefined;
        return spec.tor.route(world, bett, spec.pendel(world)?.stops.home);
      }
      return s.openGates.includes(gate) ? spec.pendel(world) : undefined;
    },
    // die Fahrt der Öffnung hält unterwegs einmal: vor dem Tor, bis das Ritual vorbei ist; die Hände werden frei
    depart(s, world) {
      const r = torOn(s) ? vehicle.route(world, s) : undefined;
      if (!r || holdOf(r) === undefined) return false;
      handsFree(s);
      return true;
    },
    hold(s, world) {
      const r = vehicle.route(world, s);
      const at = r && holdOf(r);
      return at !== undefined && (!s.openGates.includes(gate) || s.heave?.gate === gate) ? at : undefined;
    },
    asleep: (s) => torAsleep(s),
    exit: (s, world, end) => besideOf(s, world, end),
    landed(s) {
      s.packs = withRiddenAlways(s.packs, id);
      // die Fahrt der Öffnung (der Bote war fällig, das Tor ging unterwegs auf; die Figur ist schon ausgestiegen)
      const o = save.of(s.packs);
      if (o?.stage !== 'faellig' || !s.openGates.includes(gate)) return;
      // angekommen an seinem Halt: Die Welt ist offen, es pendelt ab jetzt
      s.packs = save.with(s.packs, { ...save.awake(o), stage: 'offen' });
      s.docked = { ...s.docked, [id]: 'home' };
    },
  };
  function besideOf(s: TorState, world: World, end: 'home' | 'out'): Point[] {
    const r = vehicle.route(world, s);
    const rest = torOn(s) ? spec.pendel(world) : r;
    const b = rest && bendFor(rest);
    if (!r || !b) return [];
    return besideStop(r.stops[end], pointAt(b.curve, torOn(s) || end === 'home' ? 0 : b.curve.length).yaw, spec.beside);
  }
  const event: TorEvent = { id: spec.event, gate, on: torOn, asleep: torAsleep };
  return {
    torOn,
    torAsleep,
    torBed,
    besideOf,
    vehicle,
    torSight: (v) => torSightOf(v, event),
    notDuringTor: (sight) => notDuring(sight, torOn),
  };
}

/**
 * Hält das Fahrzeug `vehicle` auf der Fahrt der Öffnung vor seinem Tor (am Halt unterwegs, `holdOf`)? Für das Ritual am
 * Tor (#298 PZ11 Review, aus dem Ritual der Wasserwelt gezogen)
 */
export const atHoldOf =
  (vehicle: Vehicle) =>
  (s: Pick<Rider, 'ride' | 'packs' | 'openGates'>, world: World): boolean => {
    const ride = s.ride;
    if (ride?.id !== vehicle.spec.id || ride.stopover !== 'ahead') return false;
    const r = vehicle.route(world, s);
    const hold = r && holdOf(r);
    return hold !== undefined && ride.pos >= hold - 1e-6;
  };

/**
 * Wie weit das Tor `gate` im Ritual offen ist (`View2D.ajar`, 2D, 3D und Postkarte), nach der Phase des Rituals
 * (`phaseOf`: undefined ohne Ritual; `open` Takte seit dem Öffnen, negativ solange es aufgeht, undefined davor): zu bis
 * zum ersten Schritt des Öffnens, dann in `OPEN` Takten gleichmäßig bis 1; bei reduzierter Bewegung springt es beim
 * Öffnen. Ohne Ritual null (#298 PZ11 Review, aus dem Ritual der Wasserwelt gezogen)
 */
export const ajarOf =
  <G extends GateId>(
    gate: G,
    open: number,
    phaseOf: (s: { tick: number; heave?: Heave }) => { open?: number } | undefined,
  ) =>
  (s: { tick: number; heave?: Heave }, reduced: boolean): readonly [G, number] | null => {
    const p = phaseOf(s);
    if (!p) return null;
    if (p.open === undefined) return [gate, 0];
    if (p.open >= 0) return [gate, 1];
    if (reduced) return [gate, 0];
    return [gate, Math.max(0, Math.min(1, 1 + p.open / open))];
  };
