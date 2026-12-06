export type Coordinates = [latitude: number, longitude: number]

export type Polygon = [Coordinates, Coordinates, Coordinates, ...Coordinates[]]

export type DeviceType = 'SCOOTER' | 'BICYCLE'

export type DeviceStatus =
  | 'AVAILABLE'
  | 'RELOCATION_PENDING'
  | 'IN_USE'
  | 'RELOCATED'
  | 'RECOVERY_REQUIRED'
  | 'UNAVAILABLE'

export type FloodRiskLevel = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH'

export type DiscountRate = 0 | 10 | 20 | 30 | 40 | 50 | 100

export type DiscountDecisionStatus = 'OFFER' | 'NO_DISCOUNT' | 'HOLD' | 'STOP'

export interface DiscountOffer {
  safeZoneId: SafeReturnZone['id']
  extraWalkM: number
  estimatedDiscountWon: number
  estimatedFareWon: number
}

export interface CampaignDiscount {
  originZoneId: FloodRiskZone['id']
  safeZoneId: SafeReturnZone['id']
  status: DiscountDecisionStatus
  message: string
  ratePct: DiscountRate | null
  riskUnits: number
  distinctOffers: number
  activationPaid: boolean
  offer: DiscountOffer | null
}

export interface Device {
  id: string
  type: DeviceType
  position: Coordinates
  batteryPercent: number
  floodRiskLevel: FloodRiskLevel
  currentDiscountRate: DiscountRate
  baseFareWon: number
  farePerMinuteWon: number
  estimatedDirectRelocationCostWon: number
  status: DeviceStatus
  isRelocationTarget: boolean
}

export interface SafeReturnZone {
  id: string
  name: string
  polygon: Polygon
  isActive: boolean
}

export interface FloodRiskZone {
  id: string
  name: string
  polygon: Polygon
  isActive: boolean
  riskLevel: Exclude<FloodRiskLevel, 'NONE'>
}

export interface ActiveRide {
  id: string
  deviceId: Device['id']
  startedAt: string
  startPosition: Coordinates
  discountRateAtStart: DiscountRate
  discountOffer?: DiscountOffer
  wasDiscountTarget?: boolean
  wasPendingRelocation?: boolean
  demoMinutes?: number
  travelledPath?: Coordinates[]
}

export interface CompletedRide extends ActiveRide {
  endedAt: string
  durationMinutes: number
  returnPosition: Coordinates
  returnZoneName?: string
  originalFareWon: number
  discountAmountWon: number
  finalPaymentWon: number
  isSafeReturn: boolean
  appliedDiscountRate?: DiscountRate
  isRelocationSuccessful?: boolean
}

export type SimulationPhase =
  | 'NORMAL'
  | 'FLOOD_RISK'
  | 'DISCOUNTS_APPLIED'
  | 'DISCOUNTS_UPDATED'
  | 'DEADLINE_REACHED'
  | 'DANGER'

export interface SimulationState {
  isFloodRiskActive: boolean
  isDiscountPolicyActive: boolean
  phase: SimulationPhase
  hasAppliedDiscounts: boolean
  isDeadlineReached: boolean
  discountPolicy: CampaignDiscount | null
}
