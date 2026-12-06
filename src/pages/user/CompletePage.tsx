import { Navigate, useSearchParams } from 'react-router'
import { ActionLink, Badge, DemoStrip, Glyph } from '../../components/common/SafeRide'
import { PaymentSummary } from '../../components/user/PaymentSummary'
import { UserHeader } from '../../components/user/UserHeader'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import { eligibleRideDiscount } from '../../utils/fare'
import './ride-page.css'

export function CompletePage() {
  const [searchParams] = useSearchParams()
  const rideId = searchParams.get('rideId')
  const ride = usePrototypeStore((state) => state.completedRides.find(({ id }) => id === rideId))
  if (!ride) return <Navigate to="/user/map" replace />

  const relocationSuccessful = ride.isRelocationSuccessful ?? ride.discountAmountWon > 0
  const hasDiscount = ride.appliedDiscountRate === undefined ? ride.discountAmountWon > 0 : ride.appliedDiscountRate > 0
  const returnLabel = ride.returnZoneName ?? (ride.isSafeReturn ? '안전 반납 구역' : '일반 반납 위치')

  return (
    <section className="sr-complete">
      <UserHeader leading={<ActionLink to="/user/map" icon="close" variant="outline">닫기</ActionLink>} />
      <div className="sr-receipt-content">
        <div className="sr-receipt-hero">
          <span className="sr-receipt-symbol"><Glyph name="check_circle" /></span>
          <Badge tone={relocationSuccessful ? 'safe' : 'neutral'}>
            {relocationSuccessful ? '재배치 완료' : '반납 완료'} · <span className="sr-mono">{ride.deviceId}</span>
          </Badge>
          <h1>{ride.isSafeReturn ? '안전 반납이 완료되었습니다' : '일반 반납이 완료되었습니다'}</h1>
          <p className="sr-muted-text">{returnLabel} · {ride.durationMinutes}분 이용</p>
        </div>
        <PaymentSummary ride={ride} />
        <section className="sr-receipt-notice" data-tone={relocationSuccessful ? 'safe' : 'neutral'}>
          <Glyph name={relocationSuccessful ? 'volunteer_activism' : 'info'} />
          <div>
            <h2>{hasDiscount ? '침수 피해 예방 참여 완료' : '할인 미적용'}</h2>
            <p>
              {hasDiscount
                ? '공유 PM을 안전 구역에 반납해 침수 피해 예방에 참여했습니다.'
                : eligibleRideDiscount(ride) > 0
                  ? '이번 이용에 지정된 할인 반납 조건을 충족하지 않아 일반 요금이 적용됐습니다.'
                  : '이용 시작 시 적용 가능한 할인 혜택이 없었습니다.'}
            </p>
          </div>
        </section>
        <p className="sr-muted-text">실제 결제 없이 시연용 금액을 표시합니다.</p>
      </div>
      <footer className="sr-receipt-footer">
        <ActionLink className="sr-action--full" to="/user/map" icon="map">지도로 돌아가기</ActionLink>
        <DemoStrip step={4} description="반납 및 가상 결제 완료" />
      </footer>
    </section>
  )
}
