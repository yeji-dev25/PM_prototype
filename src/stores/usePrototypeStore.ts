import { create, type StateCreator } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { isDeviceAvailable } from '../constants/device'
import { mockDevices } from '../mocks/devices'
import { mockFloodRiskZones, mockSafeReturnZones } from '../mocks/zones'
import type {
  ActiveRide,
  CompletedRide,
  Coordinates,
  Device,
  FloodRiskZone,
  SafeReturnZone,
  SimulationState,
} from '../types/domain'
import { calculateFare, eligibleRideDiscount } from '../utils/fare'
import { canSimulateMove, findActiveFloodZone, getReturnLocation } from '../utils/geo'
import { applyLiveCampaign, type CampaignRequest } from '../utils/discountCampaign'
import { makeDemoInput } from '../utils/discount-engine.mjs'
import { applySimulationAction, canRunSimulationAction, createInitialSimulation, restoreSimulation, type SimulationAction } from '../utils/simulation'

const storageKey = 'pm-prototype-state'
const selectionKey = 'pm-prototype-selected-device'
let lastStorageValue: string | null | undefined

const sharedStorage = createJSONStorage<PrototypeData>(() => {
  const storage = window.localStorage
  return {
    getItem: (key) => {
      lastStorageValue = storage.getItem(key)
      return lastStorageValue
    },
    setItem: (key, value) => {
      storage.setItem(key, value)
      lastStorageValue = value
    },
    removeItem: (key) => storage.removeItem(key),
  }
})

interface PrototypeData {
  devices: Device[]
  floodRiskZones: FloodRiskZone[]
  safeReturnZones: SafeReturnZone[]
  currentRide: ActiveRide | null
  completedRides: CompletedRide[]
  simulation: SimulationState
  resetVersion: number
}

interface PrototypeStore extends PrototypeData {
  selectedDeviceId: Device['id'] | null
  selectDevice: (deviceId: Device['id']) => void
  clearSelectedDevice: () => void
  startRide: (deviceId: Device['id']) => Promise<boolean>
  updateRidePosition: (
    rideId: ActiveRide['id'],
    position: Coordinates,
    target: { kind: 'safe' | 'general'; position: Coordinates },
    signal: AbortSignal,
  ) => Promise<'updated' | 'stopped' | 'blocked'>
  addDemoMinute: (rideId: ActiveRide['id']) => Promise<void>
  endRide: (rideId: ActiveRide['id']) => Promise<RideEndResult>
  runSimulationAction: (action: SimulationAction, request?: CampaignRequest) => Promise<boolean>
  startDiscountDemo: () => Promise<string | null>
  reset: () => Promise<void>
}

type RideEndResult =
  | { ok: true; rideId: CompletedRide['id'] }
  | { ok: false; reason: 'missing-ride' | 'flood-zone' }

function createInitialData(resetVersion = 0): PrototypeData {
  return {
    devices: structuredClone(mockDevices),
    floodRiskZones: structuredClone(mockFloodRiskZones),
    safeReturnZones: structuredClone(mockSafeReturnZones),
    currentRide: null,
    completedRides: [],
    simulation: createInitialSimulation(),
    resetVersion,
  }
}

function calculateCampaignUpdate(state: PrototypeData, request: CampaignRequest, phase: 'DISCOUNTS_APPLIED' | 'DISCOUNTS_UPDATED') {
  const { devices, policy } = applyLiveCampaign(request, state, state.simulation.discountPolicy?.activationPaid ?? false)
  return {
    devices,
    simulation: {
      ...state.simulation,
      phase,
      hasAppliedDiscounts: true,
      isDiscountPolicyActive: policy.status === 'OFFER',
      discountPolicy: policy,
    },
  }
}

function readSelection(resetVersion: number): Device['id'] | null {
  try {
    const saved = window.sessionStorage.getItem(selectionKey)
    const selection = saved ? JSON.parse(saved) : null
    return selection?.resetVersion === resetVersion && typeof selection.deviceId === 'string'
      ? selection.deviceId
      : null
  } catch {
    return null
  }
}

function saveSelection(deviceId: Device['id'] | null, resetVersion: number) {
  try {
    if (deviceId) window.sessionStorage.setItem(selectionKey, JSON.stringify({ deviceId, resetVersion }))
    else window.sessionStorage.removeItem(selectionKey)
  } catch {
    // The in-memory selection still works when session storage is unavailable.
  }
}

function refreshSharedState() {
  if (sharedStorage && window.localStorage.getItem(storageKey) !== lastStorageValue) {
    return usePrototypeStore.persist.rehydrate()
  }
}

function runSharedWrite<T>(write: () => T): Promise<T> {
  const commit = async () => {
    await refreshSharedState()
    return write()
  }

  return navigator.locks ? navigator.locks.request(storageKey, commit) : commit()
}

const createPrototypeStore: StateCreator<PrototypeStore, [], [['zustand/persist', PrototypeData]]> =
  (setLocal, getState, api) => persist<PrototypeStore, [], [], PrototypeData>(
    (set, get) => ({
      ...createInitialData(),
      selectedDeviceId: null,
      selectDevice: (deviceId) => {
        saveSelection(deviceId, get().resetVersion)
        setLocal({ selectedDeviceId: deviceId })
      },
      clearSelectedDevice: () => {
        saveSelection(null, get().resetVersion)
        setLocal({ selectedDeviceId: null })
      },
      startRide: (deviceId) => {
        const { resetVersion } = get()
        return runSharedWrite(() => {
          const state = get()
          if (state.resetVersion !== resetVersion || state.currentRide) return false
          const device = state.devices.find(({ id }) => id === deviceId)
          if (!device || !isDeviceAvailable(device.status)) return false
          if (state.simulation.phase === 'DANGER' && findActiveFloodZone(device.position, state.floodRiskZones)) return false

          const startPosition: Coordinates = [...device.position]
          const wasPendingRelocation = device.status === 'RELOCATION_PENDING' ||
            (device.isRelocationTarget && device.status !== 'RELOCATED' &&
              !state.completedRides.some((ride) => ride.deviceId === deviceId && ride.isRelocationSuccessful))

          saveSelection(deviceId, resetVersion)
          set({
            selectedDeviceId: deviceId,
            currentRide: {
              id: crypto.randomUUID(),
              deviceId,
              startedAt: new Date().toISOString(),
              startPosition,
              discountRateAtStart: device.currentDiscountRate,
              discountOffer: device.currentDiscountRate > 0 && state.simulation.isDiscountPolicyActive
                ? state.simulation.discountPolicy?.offer ?? undefined : undefined,
              wasDiscountTarget: device.status !== 'RELOCATED' && device.currentDiscountRate > 0,
              wasPendingRelocation,
              demoMinutes: 0,
              travelledPath: [startPosition],
            },
            devices: state.devices.map((item) => item.id === deviceId ? { ...item, status: 'IN_USE' } : item),
          })
          return true
        })
      },
      updateRidePosition: (rideId, position, target, signal) => runSharedWrite(() => {
        const { currentRide, devices, safeReturnZones, floodRiskZones, simulation } = get()
        if (signal.aborted || currentRide?.id !== rideId || simulation.phase === 'DANGER') return 'stopped'
        const device = devices.find(({ id }) => id === currentRide.deviceId)
        if (!device) return 'stopped'

        const { safeZone } = getReturnLocation(target.position, safeReturnZones, floodRiskZones)
        if (Boolean(safeZone) !== (target.kind === 'safe') ||
            !canSimulateMove(device.position, target.position, floodRiskZones)) return 'blocked'

        const { floodZone } = getReturnLocation(position, safeReturnZones, floodRiskZones)
        set({
          currentRide: {
            ...currentRide,
            travelledPath: [...(currentRide.travelledPath ?? [currentRide.startPosition, device.position]), position],
          },
          devices: devices.map((item) => item.id === device.id
            ? {
              ...item,
              position,
              floodRiskLevel: floodZone?.riskLevel ?? 'NONE',
              currentDiscountRate: floodZone ? item.currentDiscountRate : 0,
            }
            : item),
        })
        return 'updated'
      }),
      addDemoMinute: (rideId) => runSharedWrite(() => {
        const { currentRide } = get()
        if (currentRide?.id === rideId) {
          set({ currentRide: { ...currentRide, demoMinutes: (currentRide.demoMinutes ?? 0) + 1 } })
        }
      }),
      endRide: (rideId) => runSharedWrite(() => {
        const { currentRide, devices, completedRides, safeReturnZones, floodRiskZones } = get()
        if (currentRide?.id !== rideId || completedRides.some(({ id }) => id === rideId)) {
          return { ok: false, reason: 'missing-ride' }
        }
        const device = devices.find(({ id }) => id === currentRide.deviceId)
        if (!device) return { ok: false, reason: 'missing-ride' }

        const { safeZone, floodZone } = getReturnLocation(device.position, safeReturnZones, floodRiskZones)
        if (floodZone) return { ok: false, reason: 'flood-zone' }

        const now = Date.now()
        const isSafeReturn = Boolean(safeZone)
        const designatedZone = currentRide.discountOffer
          ? getReturnLocation(device.position, safeReturnZones.filter(
            (zone) => zone.id === currentRide.discountOffer?.safeZoneId,
          ), []).safeZone
          : safeZone
        const appliedDiscountRate = designatedZone ? eligibleRideDiscount(currentRide) : 0
        const wasPending = currentRide.wasPendingRelocation ?? device.isRelocationTarget
        const isRelocationSuccessful = isSafeReturn && (wasPending || appliedDiscountRate > 0 || Boolean(currentRide.discountOffer))
        const status: Device['status'] = isRelocationSuccessful ? 'RELOCATED' : 'AVAILABLE'

        const completedRide: CompletedRide = {
          ...currentRide,
          ...calculateFare(device, currentRide, now, appliedDiscountRate),
          endedAt: new Date(now).toISOString(),
          returnPosition: [...device.position],
          returnZoneName: designatedZone?.name ?? safeZone?.name,
          isSafeReturn,
          appliedDiscountRate,
          isRelocationSuccessful,
        }

        saveSelection(null, get().resetVersion)
        set({
          devices: devices.map((item) => item.id === device.id ? {
            ...item,
            status,
            currentDiscountRate: 0,
            floodRiskLevel: 'NONE',
          } : item),
          completedRides: [...completedRides, completedRide],
          currentRide: null,
          selectedDeviceId: null,
        })
        return { ok: true, rideId: completedRide.id }
      }),
      runSimulationAction: (action, request) => {
        const { resetVersion } = get()
        return runSharedWrite(() => {
          const state = get()
          if (state.resetVersion !== resetVersion ||
              !canRunSimulationAction(action, state.simulation.phase, Boolean(state.currentRide))) return false

          if (action === 'apply-discounts' || action === 'update-discounts') {
            if (!request) return false
            const prior = state.simulation.discountPolicy
            if (prior?.activationPaid && (
              prior.originZoneId !== request.originZoneId || prior.safeZoneId !== request.safeZoneId
            )) return false
            set(calculateCampaignUpdate(state, request, action === 'apply-discounts' ? 'DISCOUNTS_APPLIED' : 'DISCOUNTS_UPDATED'))
          } else set(applySimulationAction(action, state))
          return true
        })
      },
      startDiscountDemo: () => {
        const { resetVersion } = get()
        return runSharedWrite(() => {
          const state = get()
          const { phase, discountPolicy } = state.simulation
          if (state.resetVersion !== resetVersion) return '현재 시연 상태가 바뀌었습니다. 다시 눌러 주세요.'
          if (state.currentRide) return '진행 중인 이용을 종료한 뒤 시연을 시작해 주세요.'
          if (phase === 'DANGER' || phase === 'DEADLINE_REACHED' || discountPolicy?.status === 'STOP') {
            return '발표용 시뮬레이션 제어에서 초기화한 뒤 시연을 시작해 주세요.'
          }
          if (state.simulation.isDiscountPolicyActive && state.devices.some((device) => device.currentDiscountRate > 0)) {
            return null
          }

          const demoZoneId = state.floodRiskZones[0]?.id
          const staged = phase === 'NORMAL' && demoZoneId
            ? { ...state, ...applySimulationAction('activate-flood', state, demoZoneId) }
            : state
          const originZoneId = discountPolicy?.activationPaid ? discountPolicy.originZoneId
            : staged.floodRiskZones.find((zone) => zone.isActive)?.id
          const safeZoneId = discountPolicy?.activationPaid ? discountPolicy.safeZoneId
            : staged.safeReturnZones.find((zone) => zone.isActive)?.id
          if (!originZoneId || !safeZoneId) return '사용 가능한 시연 구역이 없습니다.'

          const input = makeDemoInput()
          input.costs.scheduledSpareUnits = 2
          const update = calculateCampaignUpdate(staged, { originZoneId, safeZoneId, input }, 'DISCOUNTS_APPLIED')
          if (!update.simulation.isDiscountPolicyActive) {
            return '현재 기기 배치에서는 기본 할인 시연을 시작할 수 없습니다. 처음부터 시연하려면 초기화해 주세요.'
          }
          set({ floodRiskZones: staged.floodRiskZones, ...update })
          return null
        })
      },
      reset: () => runSharedWrite(() => {
        const resetVersion = get().resetVersion + 1
        saveSelection(null, resetVersion)
        set({ ...createInitialData(resetVersion), selectedDeviceId: null })
      }),
    }),
    {
      name: storageKey,
      storage: sharedStorage,
      partialize: ({ devices, floodRiskZones, safeReturnZones, currentRide, completedRides, simulation, resetVersion }) => ({
        devices, floodRiskZones, safeReturnZones, currentRide, completedRides, simulation, resetVersion,
      }),
      merge: (persisted, current) => {
        const data = (persisted ?? createInitialData()) as PrototypeData
        const resetVersion = data.resetVersion ?? 0
        const simulation = restoreSimulation(data.simulation)
        // Earlier versions advertised fixed rates without a calculated campaign.
        if (simulation.isDiscountPolicyActive && !simulation.discountPolicy) {
          return {
            ...current, ...data, resetVersion,
            devices: data.devices.map((device) => ({ ...device, currentDiscountRate: 0 })),
            simulation: { ...simulation, phase: 'FLOOD_RISK', hasAppliedDiscounts: false, isDiscountPolicyActive: false },
            selectedDeviceId: readSelection(resetVersion),
          }
        }
        return {
          ...current, ...data, resetVersion,
          devices: data.devices.map((device) => {
            const wasWaiting = device.status === 'RELOCATION_PENDING' || device.status === 'RECOVERY_REQUIRED'
            if ((!device.currentDiscountRate && !wasWaiting) || findActiveFloodZone(device.position, data.floodRiskZones)) {
              return device
            }
            return { ...device, status: wasWaiting ? 'AVAILABLE' : device.status, currentDiscountRate: 0 }
          }),
          simulation,
          selectedDeviceId: readSelection(resetVersion),
        }
      },
    },
  )(setLocal, getState, api)

export const usePrototypeStore = create<PrototypeStore>()(createPrototypeStore)

export function subscribeToPrototypeStorage() {
  function syncStorage(event: StorageEvent) {
    if (event.storageArea === window.localStorage && (event.key === storageKey || event.key === null)) {
      void refreshSharedState()
    }
  }

  function syncPage() {
    void refreshSharedState()
  }

  window.addEventListener('storage', syncStorage)
  window.addEventListener('pageshow', syncPage)
  syncPage()

  return () => {
    window.removeEventListener('storage', syncStorage)
    window.removeEventListener('pageshow', syncPage)
  }
}
