import type { ActiveRide, Device, DiscountRate } from '../types/domain'

const won = new Intl.NumberFormat('ko-KR')

export function formatWon(amount: number) {
  return won.format(amount) + '원'
}

export function eligibleRideDiscount(ride: ActiveRide): DiscountRate {
  return ride.wasDiscountTarget === false ? 0 : ride.discountRateAtStart
}

export function calculateFare(device: Device, ride: ActiveRide, now: number, discountRate: DiscountRate) {
  const elapsed = Math.max(0, now - Date.parse(ride.startedAt))
  const durationMinutes = Math.max(1, Math.ceil(elapsed / 60_000 + (ride.demoMinutes ?? 0)))
  const originalFareWon = device.baseFareWon + device.farePerMinuteWon * durationMinutes
  const discountAmountWon = Math.round(originalFareWon * discountRate / 100)

  return {
    durationMinutes,
    originalFareWon,
    discountAmountWon,
    finalPaymentWon: originalFareWon - discountAmountWon,
  }
}
