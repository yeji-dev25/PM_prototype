import type { DiscountRate, DiscountDecisionStatus } from '../types/domain'

export interface DiscountInput {
  mode: 'DEMO' | 'PILOT'
  forecast: {
    fresh: boolean
    rainingNow: boolean
    restricted: boolean
    minutesToRain: number
    minutesToRestriction?: number
    triggerMode: 'local-threshold' | 'operator-approved'
    peakRainMmPerHour: number
    localTriggerMmPerHour: number
    operatorApproved?: boolean
  }
  site: {
    originAtRisk: boolean
    safeReturnOutsideRisk: boolean
    returnAllowed: boolean
    routeSafe: boolean
    rideDistanceM: number
    usualRideDistanceM: number
    maxComparableRideDiffM: number
    accessMinutes: number
    rideMinutes: number
    parkMinutes: number
    walkAfterMinutes: number
    bufferMinutes: number
    walkFromSafeToDestinationM: number
    walkFromUsualToDestinationM: number
    extraWalkM: number
  }
  capacity: {
    riskUnits: number
    reviewIntervalMinutes: number
    minutesToDispatch?: number
    distinctOffers?: number
  }
  demand: {
    regionId: string
    dayType: string
    localTimeBand: string
    minutesToBandEnd: number
    nearbyEligibleUniqueUsers: number
    nearbyConsiderationShare: number
    historicalSessionsPerHour: number
    historyScope: 'future-new-only' | 'all-arrivals'
  }
  costs: {
    fareWon: number
    truckCapacity: number
    dispatchWon: number
    collectionPerUnitWon: number
    scheduledSpareUnits: number
    operatorExtraWon: number
    serviceFeeWon: number
    serviceVariableWon: number
  }
  response: {
    source: 'mock' | 'survey' | 'observed'
    byExtraWalkM: Record<number, Partial<Record<DiscountRate, number>>>
  }
}

export interface DiscountCandidate {
  ratePct: DiscountRate
  pReturn: number
  pExit: number
  expectedExits: number
  expectedCollectionWon: number
  expectedPayoutWon: number
  operatorNetWon: number
  serviceFeeWon: number
  operatorExtraWon: number
  serviceContributionWon: number
  eligiblePaidOffer: boolean
  discountWon: number
  fareAfterDiscountWon: number
}

export interface DiscountResult {
  status: DiscountDecisionStatus
  reason: string
  message: string
  recommendedRatePct: DiscountRate | null
  extraWalkM?: number
  distinctOffers?: number
  responseSource?: DiscountInput['response']['source']
  selected: DiscountCandidate | null
  candidates: DiscountCandidate[]
}

export function makeDemoInput(): DiscountInput
export function evaluateDiscountPolicy(input?: DiscountInput): DiscountResult
export function walkMinutesAtDemoPace(meters: number): number
