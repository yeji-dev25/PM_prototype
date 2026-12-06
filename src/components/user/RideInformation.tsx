import { deviceTypeLabels } from '../../constants/device'
import type { ActiveRide, Coordinates, Device, DiscountRate } from '../../types/domain'
import { formatWon } from '../../utils/fare'

function formatPosition([lat, lon]: Coordinates) {
  return lat.toFixed(5) + ', ' + lon.toFixed(5)
}

interface RideInformationProps {
  ride: ActiveRide
  device: Device
  elapsedLabel: string
  returnStatus: string
  discountRate: DiscountRate
  fare: {
    durationMinutes: number
    originalFareWon: number
    discountAmountWon: number
    finalPaymentWon: number
  }
}

export function RideInformation({ ride, device, elapsedLabel, returnStatus, discountRate, fare }: RideInformationProps) {
  return (
    <section aria-label="이용 정보" className="sr-ride-information">
      <dl className="sr-ride-metrics">
        <div><dt>이용 시간</dt><dd className="sr-money">{elapsedLabel}</dd></div>
        <div><dt>예상 요금</dt><dd className="sr-money">{formatWon(fare.originalFareWon)}</dd></div>
        <div><dt>예상 할인</dt><dd className="sr-money sr-ride-discount">−{formatWon(fare.discountAmountWon)}</dd></div>
      </dl>
      <div className="sr-pay-strip"><span>{discountRate > 0 ? '할인 적용 예상 결제 금액' : '일반 요금 예상 결제 금액'}</span><strong className="sr-money">{formatWon(fare.finalPaymentWon)}</strong></div>
      <p role="status" className="sr-muted-text">{returnStatus}</p>
      <details className="sr-ride-more">
        <summary>이용 세부 정보</summary>
        <dl>
          <div><dt>기기</dt><dd>{device.id} · {deviceTypeLabels[device.type]}</dd></div>
          <div><dt>출발 위치</dt><dd>{formatPosition(ride.startPosition)}</dd></div>
          <div><dt>현재 위치</dt><dd>{formatPosition(device.position)}</dd></div>
          <div><dt>과금 시간</dt><dd>{fare.durationMinutes}분</dd></div>
          {device.currentDiscountRate > 0 && <div><dt>현재 할인율</dt><dd>{device.currentDiscountRate}%</dd></div>}
        </dl>
      </details>
    </section>
  )
}
