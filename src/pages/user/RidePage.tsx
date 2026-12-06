import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { Badge, DemoStrip, Glyph } from '../../components/common/SafeRide'
import { PMMap } from '../../components/map/PMMap'
import { RideControls } from '../../components/user/RideControls'
import { RideInformation } from '../../components/user/RideInformation'
import { UserHeader } from '../../components/user/UserHeader'
import { useRideSimulation } from '../../hooks/useRideSimulation'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import type { ActiveRide, Device } from '../../types/domain'
import { calculateFare, eligibleRideDiscount } from '../../utils/fare'
import { distanceBetween, findGeneralRideDestination, findSafeRideDestination, getReturnLocation } from '../../utils/geo'
import './ride-page.css'

export function RidePage() {
  const ride = usePrototypeStore((state) => state.currentRide)
  const device = usePrototypeStore((state) => state.devices.find(({ id }) => id === state.currentRide?.deviceId))
  const [enteredRideId] = useState(ride?.id)
  const completedRideId = usePrototypeStore((state) =>
    state.completedRides.find(({ id }) => id === enteredRideId)?.id)

  if (!ride || !device) {
    return <Navigate to={completedRideId
      ? '/user/complete?rideId=' + encodeURIComponent(completedRideId)
      : '/user/map'} replace />
  }
  return <ActiveRideView key={ride.id} ride={ride} device={device} />
}

function ActiveRideView({ ride, device }: { ride: ActiveRide; device: Device }) {
  const safeReturnZones = usePrototypeStore((state) => state.safeReturnZones)
  const floodRiskZones = usePrototypeStore((state) => state.floodRiskZones)
  const isDanger = usePrototypeStore((state) => state.simulation.phase === 'DANGER')
  const addDemoMinute = usePrototypeStore((state) => state.addDemoMinute)
  const endRide = usePrototypeStore((state) => state.endRide)
  const { movement, movementError, move } = useRideSimulation(ride.id)
  const [now, setNow] = useState(Date.now)
  const [returnError, setReturnError] = useState('')

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const { safeZone, floodZone } = getReturnLocation(device.position, safeReturnZones, floodRiskZones)
  const discountZones = ride.discountOffer
    ? safeReturnZones.filter(({ id }) => id === ride.discountOffer?.safeZoneId) : safeReturnZones
  const designatedReturn = getReturnLocation(device.position, discountZones, []).safeZone
  const safeTarget = isDanger ? undefined : findSafeRideDestination(device.position, discountZones, floodRiskZones)
  const generalTarget = isDanger ? undefined : findGeneralRideDestination(device.position, safeReturnZones, floodRiskZones)
  const discountRate = eligibleRideDiscount(ride)
  const fare = calculateFare(device, ride, now, safeTarget || (designatedReturn && !floodZone) ? discountRate : 0)
  const elapsedSeconds = Math.floor(Math.max(0, now - Date.parse(ride.startedAt)) / 1000) + (ride.demoMinutes ?? 0) * 60
  const elapsedLabel = [Math.floor(elapsedSeconds / 60), elapsedSeconds % 60].map((value) => String(value).padStart(2, '0')).join(':')
  const plannedPosition = isDanger ? undefined : (movement?.position ?? safeTarget?.position)
  const isMoving = !isDanger && Boolean(movement)
  const canMoveSafe = Boolean(safeTarget && safeTarget.distanceMeters > 0)
  const remainingMeters = movement?.kind === 'safe'
    ? distanceBetween(device.position, movement.position)
    : safeTarget?.distanceMeters
  const zoneName = movement?.kind === 'safe' ? movement.zoneName : safeTarget?.zone.name

  let returnStatus = '현재 위치에서 일반 요금으로 반납할 수 있습니다.'
  if (isMoving) returnStatus = '시연 경로를 따라 이동 중입니다.'
  else if (isDanger && floodZone) returnStatus = '침수 위험 구역에서는 이동과 반납이 중단되며 이용 기록이 유지됩니다.'
  else if (floodZone) returnStatus = '침수 위험 구역에서는 반납할 수 없습니다. 안전 구역이나 일반 반납 위치로 이동해 주세요.'
  else if (safeZone) returnStatus = ride.discountOffer && !designatedReturn
    ? '안전 구역에서 반납할 수 있습니다. 할인은 지정 반납지에서 적용됩니다.'
    : '활성 안전 반납 구역에서 반납할 수 있습니다.'

  function moveToSafeZone() {
    if (safeTarget) {
      setReturnError('')
      move({ kind: 'safe', position: safeTarget.position, zoneName: safeTarget.zone.name })
    }
  }

  function moveToGeneralZone() {
    if (generalTarget) {
      setReturnError('')
      move({ kind: 'general', position: generalTarget })
    }
  }

  async function handleEndRide() {
    if (isMoving) return
    const result = await endRide(ride.id)
    if (!result.ok && result.reason === 'flood-zone') {
      setReturnError('활성 침수 위험 구역에서는 반납할 수 없습니다.')
    }
  }

  return (
    <section className="sr-user-ride" aria-label="PM 이용 중">
      <div className="sr-map-background">
        <PMMap
          devices={[device]}
          floodRiskZones={floodRiskZones}
          safeReturnZones={safeReturnZones}
          selectedDeviceId={device.id}
          viewport="ride"
          route={{
            travelled: ride.travelledPath ?? [ride.startPosition, device.position],
            remaining: plannedPosition ? [device.position, plannedPosition] : [],
          }}
        />
      </div>

      <UserHeader leading={<Badge icon="electric_scooter"><span className="sr-mono">{device.id}</span> · 이용 중</Badge>}>
        {isDanger ? (
          <h1 className="sr-alert" role="alert"><Glyph name="warning" />위험 상황으로 시연 이동을 중단했습니다.</h1>
        ) : (
          <div className="sr-ride-guidance">
            <span className="sr-ride-guidance-icon"><Glyph name="navigation" /></span>
            <div>
              <p>{zoneName ?? '안전 반납 구역 안내'}{ride.discountOffer && ' · 반납 후 도보 ' + ride.discountOffer.extraWalkM + 'm'}</p>
              <h1>{remainingMeters === undefined ? '추천 구역 없음' : remainingMeters === 0 ? '안전 반납 구역 도착' : Math.round(remainingMeters) + 'm 남음'}</h1>
            </div>
            {device.currentDiscountRate > 0 && <Badge tone="safe">{device.currentDiscountRate}% 할인</Badge>}
          </div>
        )}
      </UserHeader>

      <footer className="sr-ride-sheet">
        <RideInformation
          ride={ride}
          device={device}
          elapsedLabel={elapsedLabel}
          returnStatus={returnStatus}
          discountRate={discountRate}
          fare={fare}
        />
        <RideControls
          canMoveToSafeZone={canMoveSafe}
          canMoveToGeneralZone={Boolean(generalTarget)}
          canEndRide={!floodZone}
          isMoving={isMoving}
          onMoveToSafeZone={moveToSafeZone}
          onMoveToGeneralZone={moveToGeneralZone}
          onAddMinute={async () => {
            await addDemoMinute(ride.id)
            setNow(Date.now())
          }}
          onEndRide={handleEndRide}
        />
        {(returnError || movementError) && <p role="alert" className="sr-alert">{returnError || movementError}</p>}
        <p className="sr-muted-text">시연용 이동 경로 및 가상 요금입니다.</p>
        <DemoStrip step={3} description={isMoving ? '시연 경로로 이동 중' : '이동 · 안전 반납'}>
          <button type="button" disabled={isMoving || (!canMoveSafe && Boolean(floodZone))} onClick={canMoveSafe ? moveToSafeZone : handleEndRide}>
            다음 단계
          </button>
        </DemoStrip>
      </footer>
    </section>
  )
}
