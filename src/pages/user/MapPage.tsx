import { Link, useNavigate } from 'react-router'
import { ActionButton, DemoStrip, Glyph } from '../../components/common/SafeRide'
import { MapLegend } from '../../components/map/MapLegend'
import { PMMap } from '../../components/map/PMMap'
import { PMDetailSheet } from '../../components/user/PMDetailSheet'
import { UserHeader } from '../../components/user/UserHeader'
import { isDeviceAvailable } from '../../constants/device'
import { demoMapPosition } from '../../constants/map'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import { distanceBetween } from '../../utils/geo'
import './map-page.css'

export function MapPage() {
  const navigate = useNavigate()
  const devices = usePrototypeStore((state) => state.devices)
  const floodRiskZones = usePrototypeStore((state) => state.floodRiskZones)
  const safeReturnZones = usePrototypeStore((state) => state.safeReturnZones)
  const selectedDeviceId = usePrototypeStore((state) => state.selectedDeviceId)
  const selectDevice = usePrototypeStore((state) => state.selectDevice)
  const clearSelectedDevice = usePrototypeStore((state) => state.clearSelectedDevice)
  const startRide = usePrototypeStore((state) => state.startRide)
  const hasActiveRide = usePrototypeStore((state) => Boolean(state.currentRide))
  const latestRideId = usePrototypeStore((state) => state.completedRides.at(-1)?.id)
  const simulation = usePrototypeStore((state) => state.simulation)

  const selectedDevice = devices.find((device) => device.id === selectedDeviceId)
  const isDanger = simulation.phase === 'DANGER'
  const available = devices.filter(({ status }) => isDeviceAvailable(status))
  const discounted = available.filter((device) => device.status !== 'RELOCATED' && device.currentDiscountRate > 0)
  const nearby = discounted.length > 0 ? discounted : available
  const suggested = nearby.reduce<typeof nearby[number] | undefined>((closest, device) =>
    !closest || distanceBetween(demoMapPosition, device.position) < distanceBetween(demoMapPosition, closest.position)
      ? device : closest, undefined)
  const maximumDiscount = Math.max(0, ...discounted.map((device) => device.currentDiscountRate))

  let alert = '여의도 한강변 침수 주의보 · 활성 안전 반납 구역을 확인하세요.'
  if (isDanger) alert = '위험 상황 · 침수 구역 내 신규 이용과 할인 이벤트가 중단됐습니다.'
  else if (simulation.phase === 'FLOOD_RISK') alert = '여의도 한강변 침수 주의보 · 할인 정책이 아직 시작되지 않았습니다.'
  else if (simulation.discountPolicy?.status === 'STOP') alert = '기상 또는 이동 조건에 따라 신규 할인 제안이 중단됐습니다.'
  else if (maximumDiscount > 0) alert = '여의도 한강변 침수 주의보 · 조건 충족 시 최대 ' + maximumDiscount + '% 할인'

  return (
    <section className={selectedDevice ? 'sr-user-map sr-user-map--detail' : 'sr-user-map'} aria-label="공유 PM 지도">
      <div className="sr-map-background">
        <PMMap
          key={selectedDevice?.id ?? 'overview'}
          devices={selectedDevice ? [selectedDevice] : devices}
          floodRiskZones={floodRiskZones}
          safeReturnZones={safeReturnZones}
          selectedDeviceId={selectedDeviceId}
          onSelectDevice={selectDevice}
          showFloodRestrictions={isDanger}
          viewport={selectedDevice ? 'preview' : 'overview'}
          focusPosition={selectedDevice?.position}
          showReferencePosition={!selectedDevice}
        />
      </div>
      <UserHeader leading={selectedDevice && (
        <ActionButton
          className="sr-action--icon"
          variant="outline"
          icon="arrow_back"
          aria-label="지도로 돌아가기"
          onClick={clearSelectedDevice}
        />
      )}>
        {!selectedDevice && simulation.isFloodRiskActive && (
          <p className="sr-alert" role="status"><Glyph name="flood" />{alert}</p>
        )}
      </UserHeader>

      {selectedDevice ? (
        <PMDetailSheet
          device={selectedDevice}
          safeReturnZones={safeReturnZones}
          hasActiveRide={hasActiveRide}
          isDanger={isDanger}
          discountOffer={selectedDevice.currentDiscountRate > 0 && simulation.isDiscountPolicyActive
            ? simulation.discountPolicy?.offer ?? undefined : undefined}
          onStart={async () => {
            if (await startRide(selectedDevice.id)) void navigate('/user/ride')
          }}
        />
      ) : (
        <footer className="sr-map-content-end">
          <div className="sr-map-summary">
            <div className="sr-map-summary-row">
              <div>
                <h1>주변 {discounted.length > 0 ? '할인 대상' : '이용 가능'} PM {nearby.length}대</h1>
                <p className="sr-muted-text">
                  {nearby.length > 0 ? '마커를 눌러 이용 조건을 확인하세요.' : '현재 이용할 수 있는 기기가 없습니다.'}
                </p>
              </div>
              {suggested && <ActionButton onClick={() => selectDevice(suggested.id)}>{suggested.id} 보기</ActionButton>}
            </div>
            <MapLegend floodRiskZones={floodRiskZones} />
            <div className="sr-map-links">
              <Link to="/">홈</Link>
              {hasActiveRide && <Link to="/user/ride">진행 중인 이용</Link>}
              {latestRideId && <Link to={'/user/complete?rideId=' + encodeURIComponent(latestRideId)}>최근 결제 내역</Link>}
            </div>
          </div>
          <DemoStrip step={1} description={simulation.isFloodRiskActive ? '침수 위험 · PM 조회' : '정상 운영 · PM 조회'}>
            {hasActiveRide ? <Link to="/user/ride">이용 계속</Link> : discounted.length > 0 && suggested && (
              <button type="button" onClick={() => selectDevice(suggested.id)}>다음 단계</button>
            )}
          </DemoStrip>
        </footer>
      )}
    </section>
  )
}
