import { isDeviceAvailable } from '../constants/device'
import type { CampaignDiscount, CompletedRide, Device, FloodRiskZone, SafeReturnZone } from '../types/domain'
import { evaluateDiscountPolicy, type DiscountInput, type DiscountResult } from './discount-engine.mjs'
import { findActiveFloodZone, findSafeRideDestination, overlapsActiveFloodZone } from './geo'

export interface CampaignRequest {
  originZoneId: string
  safeZoneId: string
  input: DiscountInput
}

interface CampaignData {
  devices: Device[]
  completedRides: CompletedRide[]
  floodRiskZones: FloodRiskZone[]
  safeReturnZones: SafeReturnZone[]
}

const gainTolerance = 1e-8

function evaluateCampaign(input: DiscountInput, activationPaid: boolean): DiscountResult {
  const result = evaluateDiscountPolicy(input)
  if (!activationPaid || !result.selected) return result

  // The reference engine values opening a campaign. A later review compares only new costs.
  const candidates = result.candidates.map((candidate) => {
    const operatorNetWon = candidate.operatorNetWon + candidate.serviceFeeWon + candidate.operatorExtraWon
    return {
      ...candidate,
      operatorNetWon,
      serviceFeeWon: 0,
      operatorExtraWon: 0,
      serviceContributionWon: 0,
      eligiblePaidOffer: candidate.ratePct !== 0 &&
        candidate.pExit > result.candidates[0].pExit + 1e-12 && operatorNetWon > gainTolerance,
    }
  })
  const selected = candidates.reduce((best, candidate) =>
    candidate.eligiblePaidOffer && candidate.operatorNetWon > best.operatorNetWon + gainTolerance
      ? candidate : best,
  candidates[0])

  return selected.ratePct > 0
    ? { ...result, status: 'OFFER', reason: 'CONTINUATION_GAIN', message: '이미 낸 개설비를 제외한 이번 점검의 추가 순편익이 가장 큰 할인율입니다.', recommendedRatePct: selected.ratePct, selected, candidates }
    : { ...result, status: 'NO_DISCOUNT', reason: 'NO_CONTINUATION_GAIN', message: '이번 점검에서 추가 순편익이 남는 유상 할인 후보가 없습니다.', recommendedRatePct: 0, selected, candidates }
}

export function evaluateLiveCampaign(request: CampaignRequest, data: CampaignData, activationPaid: boolean) {
  const { devices, completedRides, floodRiskZones, safeReturnZones } = data
  const origin = floodRiskZones.find((zone) => zone.id === request.originZoneId && zone.isActive)
  const safe = safeReturnZones.find((zone) => zone.id === request.safeZoneId && zone.isActive)
  const relocated = new Set(completedRides.filter((ride) => ride.isRelocationSuccessful).map((ride) => ride.deviceId))
  const zoneDevices = origin ? devices.filter((device) =>
    device.isRelocationTarget && isDeviceAvailable(device.status) && device.status !== 'RELOCATED' &&
    !relocated.has(device.id) && Boolean(findActiveFloodZone(device.position, [origin])),
  ) : []
  const site = request.input.site
  const safeOutsideRisk = safe && !overlapsActiveFloodZone(safe.polygon, floodRiskZones)
  const eligible = safeOutsideRisk ? zoneDevices.filter((device) =>
    Boolean(findSafeRideDestination(device.position, [safe], floodRiskZones)),
  ) : []
  const input: DiscountInput = {
    ...request.input,
    capacity: { ...request.input.capacity, riskUnits: zoneDevices.length },
    demand: { ...request.input.demand, regionId: origin?.id ?? request.input.demand.regionId },
    site: {
      ...site,
      originAtRisk: site.originAtRisk && Boolean(origin),
      returnAllowed: site.returnAllowed && Boolean(safe),
      safeReturnOutsideRisk: site.safeReturnOutsideRisk && (!safe || Boolean(safeOutsideRisk)),
      routeSafe: site.routeSafe && (!safeOutsideRisk || eligible.length === zoneDevices.length),
    },
  }

  return { result: evaluateCampaign(input, activationPaid), eligible, zoneDevices }
}

export function applyLiveCampaign(request: CampaignRequest, data: CampaignData, activationPaid: boolean) {
  const { result, eligible, zoneDevices } = evaluateLiveCampaign(request, data, activationPaid)
  const paid = result.status === 'OFFER' && result.selected
  const offered = new Set(paid ? eligible.slice(0, result.distinctOffers ?? 0).map(({ id }) => id) : [])
  const recovery = new Set(result.status === 'STOP' ? zoneDevices.map(({ id }) => id) : [])
  const policy: CampaignDiscount = {
    originZoneId: request.originZoneId,
    safeZoneId: request.safeZoneId,
    status: result.status,
    message: result.message,
    ratePct: result.recommendedRatePct,
    riskUnits: zoneDevices.length,
    distinctOffers: result.distinctOffers ?? 0,
    activationPaid: activationPaid || Boolean(paid),
    offer: paid ? {
      safeZoneId: request.safeZoneId,
      extraWalkM: result.extraWalkM ?? request.input.site.walkFromSafeToDestinationM,
      estimatedDiscountWon: paid.discountWon,
      estimatedFareWon: paid.fareAfterDiscountWon,
    } : null,
  }

  const devices = data.devices.map((device): Device => ({
    ...device,
    status: recovery.has(device.id) ? 'RECOVERY_REQUIRED' : device.status,
    currentDiscountRate: paid && offered.has(device.id) ? paid.ratePct : 0,
  }))

  return { devices, policy }
}
