import type { CompletedRide, Device, DiscountRate, FloodRiskLevel, FloodRiskZone } from '../types/domain'
import { findActiveFloodZone } from './geo'

const percentOf = (amount: number, total: number) => total === 0 ? 0 : amount / total * 100

export function summarizeAdminOperations(devices: Device[], floodZones: FloodRiskZone[], completedRides: CompletedRide[]) {
  const riskByDeviceId = new Map<Device['id'], FloodRiskLevel>()
  const discountCounts: Record<Exclude<DiscountRate, 0>, number> = { 10: 0, 20: 0, 30: 0, 40: 0, 50: 0, 100: 0 }
  const uniqueRides = [...new Map(completedRides.map((ride) => [ride.id, ride])).values()]
  const successfulRides = uniqueRides.filter(({ isRelocationSuccessful }) => isRelocationSuccessful === true)
  const relocatedIds = new Set(successfulRides.map(({ deviceId }) => deviceId))

  let targeted = 0
  let atRisk = 0
  let remainingAtRisk = 0
  let exited = 0
  let directCostWon = 0

  for (const device of devices) {
    const risk = findActiveFloodZone(device.position, floodZones)?.riskLevel ?? 'NONE'
    riskByDeviceId.set(device.id, risk)
    if (risk !== 'NONE') atRisk++
    if (device.isRelocationTarget) {
      targeted++
      if (!relocatedIds.has(device.id)) {
        if (risk === 'NONE') exited++
        else remainingAtRisk++
      }
    }
    if (device.currentDiscountRate !== 0) discountCounts[device.currentDiscountRate]++
    if (relocatedIds.has(device.id)) directCostWon += device.estimatedDirectRelocationCostWon
  }

  const relocated = relocatedIds.size
  const discountPaidWon = uniqueRides.reduce((total, ride) => total + ride.discountAmountWon, 0)
  const savingsWon = directCostWon - discountPaidWon

  return {
    total: devices.length,
    targeted,
    atRisk,
    relocated,
    remainingAtRisk,
    exited,
    progress: percentOf(relocated, targeted),
    riskByDeviceId,
    discounted: Object.values(discountCounts).reduce((total, value) => total + value, 0),
    discountCounts,
    directCostWon,
    discountPaidWon,
    savingsWon,
    savingsRate: percentOf(savingsWon, directCostWon),
    recentRelocations: successfulRides.sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt)).slice(0, 5),
  }
}
