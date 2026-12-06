import { ActionButton, Badge, DemoStrip, Glyph } from '../common/SafeRide'
import { deviceIcons, deviceStatusLabels, deviceTypeLabels, isDeviceAvailable } from '../../constants/device'
import type { Device, DiscountOffer, SafeReturnZone } from '../../types/domain'
import { formatWon } from '../../utils/fare'
import { findNearestSafeReturnZone } from '../../utils/geo'
import './pm-detail-sheet.css'

interface PMDetailSheetProps {
  device: Device
  safeReturnZones: SafeReturnZone[]
  hasActiveRide: boolean
  isDanger: boolean
  discountOffer?: DiscountOffer
  onStart: () => void
}

export function PMDetailSheet({ device, safeReturnZones, hasActiveRide, isDanger, discountOffer, onStart }: PMDetailSheetProps) {
  const returnZones = discountOffer ? safeReturnZones.filter(({ id }) => id === discountOffer.safeZoneId) : safeReturnZones
  const nearest = isDanger ? undefined : findNearestSafeReturnZone(device.position, returnZones)
  const isAvailable = isDeviceAvailable(device.status)
  const isFloodRestricted = isDanger && device.status === 'UNAVAILABLE' && device.floodRiskLevel !== 'NONE'
  const rate = device.status === 'RELOCATED' || isDanger ? 0 : device.currentDiscountRate
  let startMessage = ''
  if (isFloodRestricted) startMessage = '침수 위험 구역에 있어 신규 이용이 제한됩니다.'
  else if (hasActiveRide) startMessage = '진행 중인 이용을 먼저 종료해 주세요.'
  else if (!isAvailable) startMessage = deviceStatusLabels[device.status]

  return (
    <section className="pm-detail-sheet" aria-labelledby="pm-detail-title">
      <span className="pm-detail-handle" aria-hidden="true" />
      <div className="pm-detail-identity">
        <span className="pm-detail-icon"><Glyph name={deviceIcons[device.type]} /></span>
        <div>
          <h1 id="pm-detail-title">{deviceTypeLabels[device.type]}</h1>
          <p className="sr-mono sr-muted-text">{device.id}</p>
          <p className="pm-detail-battery"><Glyph name="battery_5_bar" />배터리 {device.batteryPercent}%</p>
        </div>
        {rate > 0 && <Badge tone="danger">{rate}% 할인</Badge>}
      </div>

      <div className="pm-detail-status">
        <span>현재 기기 상태</span>
        <Badge tone={!isAvailable ? 'danger' : device.status === 'RELOCATION_PENDING' ? 'warning' : 'safe'}>
          {deviceStatusLabels[device.status]}
        </Badge>
      </div>

      <dl className="pm-detail-fares">
        <div>
          <dt>기본 이용 요금</dt>
          <dd className="sr-money">{formatWon(device.baseFareWon)}</dd>
          <dd className="sr-muted-text">이후 분당 {formatWon(device.farePerMinuteWon)}</dd>
        </div>
        <div className={rate > 0 ? 'pm-detail-fare-discount' : undefined}>
          <dt>적용 가능 할인율</dt>
          <dd className="sr-money">{rate}%{rate > 0 && ' OFF'}</dd>
          {isAvailable && <dd className="sr-muted-text">{rate > 0 ? '이용 시작 시 할인율 확정' : '안전 반납 시에도 일반 요금'}</dd>}
        </div>
      </dl>

      {rate > 0 && discountOffer && (
        <section className="pm-detail-fares" aria-label="반납 방법 비교">
          <div>
            <strong>평소대로 반납</strong>
            <p className="sr-muted-text">할인 없이 {formatWon(discountOffer.estimatedFareWon + discountOffer.estimatedDiscountWon)}</p>
          </div>
          <div className="pm-detail-fare-discount">
            <strong>지정 반납지에 반납</strong>
            <p>{rate}% · {formatWon(discountOffer.estimatedDiscountWon)} 할인</p>
            <p className="sr-muted-text">예상 결제 {formatWon(discountOffer.estimatedFareWon)} · 추가 도보 {discountOffer.extraWalkM}m</p>
          </div>
        </section>
      )}

      {!isDanger && (
        <div className="pm-detail-guidance">
          <Glyph name="shield" />
          <div>
            <h2>안전 반납 구역 안내</h2>
            {nearest ? (
              <p>
                {nearest.zone.name} · 약 {Math.round(nearest.distanceMeters)}m
                {rate > 0 && <><br />이 구역에 반납하면 실제 운임에 {rate}% 할인이 적용됩니다.</>}
              </p>
            ) : <p>현재 활성화된 안전 반납 구역이 없습니다.</p>}
          </div>
        </div>
      )}

      <div className="pm-detail-actions">
        <ActionButton
          className="sr-action--full"
          icon="electric_scooter"
          disabled={Boolean(startMessage)}
          aria-describedby={startMessage ? 'pm-ride-availability' : undefined}
          onClick={onStart}
        >
          {rate > 0 ? '할인 적용하고 이용 시작' : '이용 시작'}
        </ActionButton>
        {startMessage && <p id="pm-ride-availability" className="sr-muted-text">{startMessage}</p>}
        <DemoStrip step={2} description="사용자 PM 선택 · 조건 확인">
          <button type="button" disabled={Boolean(startMessage)} onClick={onStart}>다음 단계</button>
        </DemoStrip>
      </div>
    </section>
  )
}
