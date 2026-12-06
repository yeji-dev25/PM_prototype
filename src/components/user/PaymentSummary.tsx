import type { CompletedRide } from '../../types/domain'
import { formatWon } from '../../utils/fare'

export function PaymentSummary({ ride }: { ride: CompletedRide }) {
  const appliedRate = ride.appliedDiscountRate ?? (ride.discountAmountWon > 0 ? ride.discountRateAtStart : 0)

  return (
    <section aria-label="가상 결제 내역" className="sr-receipt-breakdown">
      <dl>
        <div><dt>기존 이용 요금</dt><dd className="sr-money">{formatWon(ride.originalFareWon)}</dd></div>
        <div><dt>침수 예방 할인 ({appliedRate}%)</dt><dd className="sr-money sr-ride-discount">−{formatWon(ride.discountAmountWon)}</dd></div>
        <div><dt>최종 결제 금액</dt><dd className="sr-money">{formatWon(ride.finalPaymentWon)}</dd></div>
      </dl>
    </section>
  )
}
