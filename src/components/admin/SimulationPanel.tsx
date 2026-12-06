import { lazy, Suspense, useState } from 'react'
import { useLocation } from 'react-router'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import type { SimulationPhase } from '../../types/domain'
import { canRunSimulationAction, type SimulationAction } from '../../utils/simulation'
import { AdminMetrics } from './AdminMetrics'
import './simulation-panel.css'

const DiscountPolicyPanel = lazy(() => import('./DiscountPolicyPanel').then((module) => ({
  default: module.DiscountPolicyPanel,
})))

const controls: { action: SimulationAction; label: string }[] = [
  { action: 'activate-flood', label: '침수 위험 발생' },
  { action: 'reach-deadline', label: '재배치 마감 시간 도달' },
  { action: 'declare-danger', label: '위험 상황 발생 및 이용 제한' },
]

const phaseLabels: Record<SimulationPhase, string> = {
  NORMAL: '정상 운영',
  FLOOD_RISK: '침수 위험 활성화',
  DISCOUNTS_APPLIED: '가상 자동 할인 적용',
  DISCOUNTS_UPDATED: '가상 할인율 변경',
  DEADLINE_REACHED: '재배치 마감',
  DANGER: '위험 상황',
}

const phaseMessages: Record<SimulationPhase, string> = {
  NORMAL: '침수 위험 발생부터 시연을 시작할 수 있습니다.',
  FLOOD_RISK: '활성 위험 구역에 있는 PM을 재배치 대상으로 지정했습니다.',
  DISCOUNTS_APPLIED: '추천 결과를 지도에 반영했습니다.',
  DISCOUNTS_UPDATED: '다시 계산한 결과를 지도에 반영했습니다.',
  DEADLINE_REACHED: '신규 이용이 가능했던 미완료 대상은 직접 회수 대상으로 전환했습니다. 진행 중인 이용의 확정 할인은 유지됩니다.',
  DANGER: '위험 구역 내 신규 이용과 할인 이벤트를 중단했습니다. 진행 중인 이용의 시연 이동도 중단합니다.',
}

export function SimulationPanel({ targeted, relocated }: { targeted: number; relocated: number }) {
  const { hash } = useLocation()
  const simulation = usePrototypeStore((state) => state.simulation)
  const resetVersion = usePrototypeStore((state) => state.resetVersion)
  const hasActiveRide = usePrototypeStore((state) => Boolean(state.currentRide))
  const runAction = usePrototypeStore((state) => state.runSimulationAction)
  const reset = usePrototypeStore((state) => state.reset)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  let statusMessage = (simulation.phase === 'DISCOUNTS_APPLIED' || simulation.phase === 'DISCOUNTS_UPDATED')
    ? simulation.discountPolicy?.message ?? phaseMessages[simulation.phase]
    : phaseMessages[simulation.phase]
  if (simulation.phase === 'NORMAL') {
    statusMessage = hasActiveRide
      ? '진행 중인 이용을 종료하거나 전체 시뮬레이션을 초기화한 후 침수 위험을 시작해 주세요.'
      : feedback || statusMessage
  }
  const completed: Partial<Record<SimulationAction, boolean>> = {
    'activate-flood': simulation.isFloodRiskActive,
    'reach-deadline': simulation.isDeadlineReached,
    'declare-danger': simulation.phase === 'DANGER',
  }

  async function handleAction(action?: SimulationAction) {
    setBusy(true)
    setFeedback('')
    try {
      if (!action) {
        await reset()
        setFeedback('전체 시뮬레이션을 초기 상태로 복원했습니다.')
      } else if (!await runAction(action)) {
        setFeedback('현재 상태에서는 이 단계를 실행할 수 없습니다.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <details id="simulation" open={hash === '#simulation'} className="admin-panel simulation-panel">
      <summary><h2>발표용 시뮬레이션 제어</h2></summary>
      <div className="simulation-panel__body">
        <p className="admin-empty">발표용 가상 시나리오입니다. 아래에서 할인율을 계산하고 사용자 지도에 반영할 수 있습니다.</p>
        <AdminMetrics items={[
          { label: '현재 시뮬레이션 단계', value: phaseLabels[simulation.phase] },
          { label: '침수 위험', value: simulation.isFloodRiskActive ? '활성' : '비활성' },
          { label: '자동 할인 정책', value: simulation.isDiscountPolicyActive ? '활성' : '비활성' },
          { label: '현재 재배치 대상 수', value: targeted + '대' },
          { label: '안전 재배치 완료 수', value: relocated + '대' },
        ]} />
        <div className="simulation-panel__controls">
          {controls.map(({ action, label }) => (
            <div key={action} className="simulation-panel__control">
              <button
                type="button"
                disabled={busy || !canRunSimulationAction(action, simulation.phase, hasActiveRide)}
                onClick={() => void handleAction(action)}
              >
                {label}
              </button>
              {completed[action] && <span className="simulation-panel__completed">완료</span>}
            </div>
          ))}
          <button
            type="button"
            className="simulation-panel__reset"
            disabled={busy}
            onClick={() => void handleAction()}
          >
            전체 시뮬레이션 초기화
          </button>
        </div>
        <p role="status">{statusMessage}</p>
        <Suspense fallback={<p className="admin-empty">할인 세부 설정을 불러오는 중입니다.</p>}>
          <DiscountPolicyPanel key={resetVersion} />
        </Suspense>
      </div>
    </details>
  )
}
