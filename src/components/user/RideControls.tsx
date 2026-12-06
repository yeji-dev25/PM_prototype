import { ActionButton } from '../common/SafeRide'

interface RideControlsProps {
  canMoveToSafeZone: boolean
  canMoveToGeneralZone: boolean
  canEndRide: boolean
  isMoving: boolean
  onMoveToSafeZone: () => void
  onMoveToGeneralZone: () => void
  onAddMinute: () => void
  onEndRide: () => void
}

export function RideControls({
  canMoveToSafeZone, canMoveToGeneralZone, canEndRide, isMoving,
  onMoveToSafeZone, onMoveToGeneralZone, onAddMinute, onEndRide,
}: RideControlsProps) {
  return (
    <section aria-label="이용 조작" className="sr-ride-controls">
      <div className="sr-ride-moves">
        <ActionButton variant="soft" disabled={isMoving || !canMoveToSafeZone} onClick={onMoveToSafeZone}>
          안전 반납 구역으로 이동
        </ActionButton>
        <ActionButton variant="outline" disabled={isMoving || !canMoveToGeneralZone} onClick={onMoveToGeneralZone}>
          일반 반납 가능 위치로 이동
        </ActionButton>
        <ActionButton variant="outline" onClick={onAddMinute}>시연 시간 1분 추가</ActionButton>
      </div>
      <ActionButton className="sr-action--full" icon="check_circle" disabled={isMoving || !canEndRide} onClick={onEndRide}>
        이용 종료
      </ActionButton>
    </section>
  )
}
