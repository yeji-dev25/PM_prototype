import { useState } from 'react'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import { ActionButton, ActionLink } from '../common/SafeRide'

export function QuickDiscountDemo() {
  const startDemo = usePrototypeStore((state) => state.startDiscountDemo)
  const hasActiveRide = usePrototypeStore((state) => Boolean(state.currentRide))
  const simulation = usePrototypeStore((state) => state.simulation)
  const discounted = usePrototypeStore((state) => state.devices.filter((device) => device.currentDiscountRate > 0).length)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const rate = simulation.discountPolicy?.ratePct ?? 0
  const isReady = simulation.isDiscountPolicyActive && rate > 0 && discounted > 0
  const isClosed = simulation.phase === 'DEADLINE_REACHED' || simulation.phase === 'DANGER' ||
    simulation.discountPolicy?.status === 'STOP'

  async function start() {
    setBusy(true)
    try {
      setFeedback(await startDemo())
    } finally {
      setBusy(false)
    }
  }

  let status = '첫 번째 침수 예상 구역을 활성화하고 시연 할인을 적용합니다.'
  if (isReady) status = '사용자 지도에서 ' + rate + '% 할인 배지가 붙은 PM ' + discounted + '대 중 하나를 선택하세요.'
  else if (hasActiveRide) status = '진행 중인 이용을 종료한 뒤 시연을 시작할 수 있습니다.'
  else if (isClosed) status = '다시 시연하려면 아래 발표용 시뮬레이션 제어에서 초기화하세요.'
  else if (feedback) status = feedback

  return (
    <section className="admin-panel quick-discount-demo" aria-label="빠른 할인 시연">
      <div>
        <h2>빠른 할인 시연</h2>
        <p className="sr-muted-text" role="status">{status}</p>
      </div>
      {isReady
        ? <ActionLink to="/user/map" newTab icon="map">사용자 지도 열기</ActionLink>
        : <ActionButton icon="play_circle" disabled={busy || hasActiveRide || isClosed} onClick={() => void start()}>
            할인 시연 시작
          </ActionButton>}
    </section>
  )
}
