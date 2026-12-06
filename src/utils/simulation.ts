import { isDeviceAvailable } from '../constants/device'
import type {
  CompletedRide, Device, FloodRiskZone, SafeReturnZone, SimulationPhase, SimulationState,
} from '../types/domain'
import { findActiveFloodZone, overlapsActiveFloodZone } from './geo'

export type SimulationAction = 'activate-flood' | 'apply-discounts' | 'update-discounts' | 'reach-deadline' | 'declare-danger'

interface ScenarioData {
  devices: Device[]
  floodRiskZones: FloodRiskZone[]
  safeReturnZones: SafeReturnZone[]
  completedRides: CompletedRide[]
  simulation: SimulationState
}

const allowedPhases: Record<SimulationAction, SimulationPhase[]> = {
  'activate-flood': ['NORMAL'],
  'apply-discounts': ['FLOOD_RISK'],
  'update-discounts': ['DISCOUNTS_APPLIED', 'DISCOUNTS_UPDATED'],
  'reach-deadline': ['DISCOUNTS_APPLIED', 'DISCOUNTS_UPDATED'],
  'declare-danger': ['FLOOD_RISK', 'DISCOUNTS_APPLIED', 'DISCOUNTS_UPDATED', 'DEADLINE_REACHED'],
}

export function createInitialSimulation(): SimulationState {
  return {
    isFloodRiskActive: false,
    isDiscountPolicyActive: false,
    phase: 'NORMAL',
    hasAppliedDiscounts: false,
    isDeadlineReached: false,
    discountPolicy: null,
  }
}

export function restoreSimulation(saved?: Partial<SimulationState>): SimulationState {
  const phase = saved?.phase ?? (
    saved?.isDiscountPolicyActive ? 'DISCOUNTS_APPLIED' : saved?.isFloodRiskActive ? 'FLOOD_RISK' : 'NORMAL'
  )

  return {
    ...createInitialSimulation(),
    ...saved,
    phase,
    hasAppliedDiscounts: saved?.hasAppliedDiscounts ?? Boolean(saved?.isDiscountPolicyActive),
    isDeadlineReached: saved?.isDeadlineReached ?? phase === 'DEADLINE_REACHED',
  }
}

export function canRunSimulationAction(action: SimulationAction, phase: SimulationPhase, hasActiveRide: boolean) {
  return allowedPhases[action].includes(phase) && !(action === 'activate-flood' && hasActiveRide)
}

export function applySimulationAction(
  action: Exclude<SimulationAction, 'apply-discounts' | 'update-discounts'>,
  data: ScenarioData,
  demoZoneId?: FloodRiskZone['id'],
): Partial<ScenarioData> {
  const { simulation, floodRiskZones, safeReturnZones, completedRides, devices } = data

  if (action === 'activate-flood') {
    const activeZones = floodRiskZones.map((zone) => ({ ...zone, isActive: !demoZoneId || zone.id === demoZoneId }))
    return {
      floodRiskZones: activeZones,
      simulation: { ...simulation, phase: 'FLOOD_RISK', isFloodRiskActive: true },
      devices: devices.map((device) => {
        const zone = findActiveFloodZone(device.position, activeZones)
        return {
          ...device,
          floodRiskLevel: zone?.riskLevel ?? 'NONE',
          isRelocationTarget: Boolean(zone),
          status: zone && isDeviceAvailable(device.status) ? 'RELOCATION_PENDING' : device.status,
        }
      }),
    }
  }

  if (action === 'declare-danger') {
    return {
      simulation: { ...simulation, phase: 'DANGER', isDiscountPolicyActive: false },
      safeReturnZones: safeReturnZones.map((zone) => zone.isActive && overlapsActiveFloodZone(zone.polygon, floodRiskZones)
        ? { ...zone, isActive: false }
        : zone),
      devices: devices.map((device) => {
        const zone = findActiveFloodZone(device.position, floodRiskZones)
        return {
          ...device,
          currentDiscountRate: 0,
          floodRiskLevel: zone?.riskLevel ?? 'NONE',
          status: zone && device.status !== 'IN_USE' ? 'UNAVAILABLE' : device.status,
        }
      }),
    }
  }

  const relocated = new Set(completedRides.filter((ride) => ride.isRelocationSuccessful).map((ride) => ride.deviceId))
  const isEligible = (device: Device) => device.isRelocationTarget &&
    isDeviceAvailable(device.status) && device.status !== 'RELOCATED' && !relocated.has(device.id) &&
    Boolean(findActiveFloodZone(device.position, floodRiskZones))

  return {
    simulation: { ...simulation, phase: 'DEADLINE_REACHED', isDeadlineReached: true, isDiscountPolicyActive: false },
    devices: devices.map((device) => ({
      ...device,
      status: isEligible(device) ? 'RECOVERY_REQUIRED' : device.status,
      currentDiscountRate: 0,
    })),
  }
}
