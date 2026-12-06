import { useState } from 'react'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import type { DiscountDecisionStatus } from '../../types/domain'
import { evaluateDiscountPolicy, makeDemoInput, walkMinutesAtDemoPace, type DiscountResult } from '../../utils/discount-engine.mjs'
import { evaluateLiveCampaign } from '../../utils/discountCampaign'
import { formatWon } from '../../utils/fare'
import { canRunSimulationAction } from '../../utils/simulation'
import { Badge } from '../common/SafeRide'
import { AdminMetrics } from './AdminMetrics'
import './discount-policy-panel.css'

const statusLabels: Record<DiscountDecisionStatus, string> = {
  OFFER: '할인 제안', NO_DISCOUNT: '무할인', HOLD: '판정 보류', STOP: '신규 제안 중단',
}
const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 })
const costFields = {
  fareWon: '기준 정상 운임 (원)',
  truckCapacity: '수거차 적재 대수',
  dispatchWon: '추가 배차비 (원)',
  collectionPerUnitWon: '대당 수거 작업비 (원)',
  scheduledSpareUnits: '예정 차량 여유 적재 대수',
  operatorExtraWon: '운영사 개설 추가비 (원)',
  serviceFeeWon: '서비스 이용료 (원)',
  serviceVariableWon: '서비스 변동비 (원)',
} as const

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      {label}
      <input type="number" min={0} step="any" value={Number.isFinite(value) ? value : ''}
        onChange={(event) => onChange(event.target.valueAsNumber)} />
    </label>
  )
}

function DecisionSummary({ result, units }: { result: DiscountResult; units: number }) {
  return (
    <>
      <div className="discount-policy__status">
        <Badge tone={result.status === 'OFFER' ? 'safe' : result.status === 'STOP' ? 'danger' : 'neutral'}>
          {statusLabels[result.status]}
        </Badge>
        <p>{result.message}</p>
      </div>
      <AdminMetrics items={[
        { label: '위험 기기 (N)', value: Number.isFinite(units) ? units + '대' : '미입력' },
        { label: '제안 건수 (M)', value: result.distinctOffers === undefined ? '—' : result.distinctOffers + '건' },
        { label: '추천 할인율', value: result.recommendedRatePct === null ? '미산정' : result.recommendedRatePct + '%' },
        { label: '무할인 대비 순편익', value: result.selected ? formatWon(Math.round(result.selected.operatorNetWon)) : '—' },
      ]} />
    </>
  )
}

export function DiscountPolicyPanel() {
  const devices = usePrototypeStore((state) => state.devices)
  const completedRides = usePrototypeStore((state) => state.completedRides)
  const floodRiskZones = usePrototypeStore((state) => state.floodRiskZones)
  const safeReturnZones = usePrototypeStore((state) => state.safeReturnZones)
  const simulation = usePrototypeStore((state) => state.simulation)
  const hasActiveRide = usePrototypeStore((state) => Boolean(state.currentRide))
  const runAction = usePrototypeStore((state) => state.runSimulationAction)

  const [input, setInput] = useState(makeDemoInput)
  const [originId, setOriginId] = useState(floodRiskZones[0]?.id ?? '')
  const [safeId, setSafeId] = useState(safeReturnZones[0]?.id ?? '')
  const [liveView, setLiveView] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')

  const policy = simulation.discountPolicy
  const locked = Boolean(policy?.activationPaid)
  const request = {
    originZoneId: locked && policy ? policy.originZoneId : originId,
    safeZoneId: locked && policy ? policy.safeZoneId : safeId,
    input,
  }
  const live = evaluateLiveCampaign(request, { devices, completedRides, floodRiskZones, safeReturnZones }, locked)
  const result = liveView ? live.result : evaluateDiscountPolicy(input)
  const action = simulation.hasAppliedDiscounts ? 'update-discounts' : 'apply-discounts'

  async function apply() {
    setBusy(true)
    try {
      const accepted = await runAction(action, request)
      setFeedback(accepted ? '' : '현재 단계 또는 캠페인 권역을 확인해 주세요.')
      if (accepted) setLiveView(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="discount-policy" aria-labelledby="discount-policy-title">
      <h3 id="discount-policy-title">호우 전 안전 반납 할인율 추천</h3>
      <p className="admin-empty">시연 가정 · 후보 7개를 비교해 운영사 순편익이 가장 큰 할인율을 추천합니다.</p>
      <div className="discount-policy__fields">
        <NumberField label="비까지 남은 시간 (분)" value={input.forecast.minutesToRain} onChange={(value) => setInput({ ...input, forecast: { ...input.forecast, minutesToRain: value } })} />
        <NumberField label="시연 위험 기기 수" value={input.capacity.riskUnits} onChange={(value) => setInput({ ...input, capacity: { ...input.capacity, riskUnits: value } })} />
        <NumberField label="주변 이용자 수" value={input.demand.nearbyEligibleUniqueUsers} onChange={(value) => setInput({ ...input, demand: { ...input.demand, nearbyEligibleUniqueUsers: value } })} />
        <label>추가 도보거리
          <select value={input.site.walkFromSafeToDestinationM} onChange={(event) => {
            const distance = Number(event.target.value)
            setInput({ ...input, site: { ...input.site, walkFromSafeToDestinationM: distance, walkAfterMinutes: walkMinutesAtDemoPace(distance) } })
          }}>
            <option value={300}>300m</option><option value={500}>500m</option>
          </select>
        </label>
        <label>위험 구역 B
          <select value={request.originZoneId} disabled={locked} onChange={(event) => setOriginId(event.target.value)}>
            {floodRiskZones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
          </select>
        </label>
        <label>지정 안전 반납지 A
          <select value={request.safeZoneId} disabled={locked} onChange={(event) => setSafeId(event.target.value)}>
            {safeReturnZones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
          </select>
        </label>
      </div>
      <div className="discount-policy__checks">
        <label><input type="checkbox" checked={input.forecast.rainingNow}
          onChange={(event) => setInput({ ...input, forecast: { ...input.forecast, rainingNow: event.target.checked } })} /> 현재 강우</label>
        <label><input type="checkbox" checked={input.forecast.restricted}
          onChange={(event) => setInput({ ...input, forecast: { ...input.forecast, restricted: event.target.checked } })} /> 통제 중</label>
        <label><input type="checkbox" checked={input.forecast.fresh}
          onChange={(event) => setInput({ ...input, forecast: { ...input.forecast, fresh: event.target.checked } })} /> 유효한 예보</label>
        <label><input type="checkbox" checked={input.site.routeSafe}
          onChange={(event) => setInput({ ...input, site: { ...input.site, routeSafe: event.target.checked } })} /> 안전한 경로라는 시연 가정</label>
      </div>
      <details>
        <summary>운임·수거 비용 설정</summary>
        <div className="discount-policy__fields">
          {(Object.keys(costFields) as (keyof typeof costFields)[]).map((field) => (
            <NumberField key={field} label={costFields[field]} value={input.costs[field]}
              onChange={(value) => setInput({ ...input, costs: { ...input.costs, [field]: value } })} />
          ))}
        </div>
      </details>

      <div className="simulation-panel__controls" role="group" aria-label="할인 후보 계산 기준">
        <button type="button" aria-pressed={!liveView} onClick={() => setLiveView(false)}>명세 시연 입력</button>
        <button type="button" aria-pressed={liveView} onClick={() => setLiveView(true)}>현재 지도 기기</button>
      </div>
      <p className="admin-empty">
        명세 시연 입력의 기기 수는 검산용입니다. 사용자 지도에 적용할 때는 선택한 구역의 실제 시연 기기 수를 사용합니다.
        {locked && ' 같은 캠페인의 재계산에서는 이미 지급한 개설비를 다시 차감하지 않습니다.'}
      </p>
      <DecisionSummary result={result} units={liveView ? live.zoneDevices.length : input.capacity.riskUnits} />
      {result.candidates.length > 0 && (
        <div className="admin-table-scroll">
          <table className="admin-table" aria-label="후보 할인율 비교">
            <thead><tr><th>할인율</th><th>A 반납 확률</th><th>기대 이동 대수</th><th>기대 수거비</th><th>기대 할인 지급액</th><th>순편익</th></tr></thead>
            <tbody>{result.candidates.map((row) => (
              <tr key={row.ratePct} data-recommended={row.ratePct === result.recommendedRatePct}>
                <th scope="row">{row.ratePct}%{row.ratePct === result.recommendedRatePct && ' · 추천'}</th>
                <td>{number.format(row.pReturn * 100)}%</td>
                <td>{number.format(row.expectedExits)}대</td>
                <td>{formatWon(Math.round(row.expectedCollectionWon))}</td>
                <td>{formatWon(Math.round(row.expectedPayoutWon))}</td>
                <td>{formatWon(Math.round(row.operatorNetWon))}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <div className="simulation-panel__controls">
        <button type="button" disabled={busy || !canRunSimulationAction(action, simulation.phase, hasActiveRide)} onClick={() => void apply()}>
          {action === 'apply-discounts' ? '지도에 추천 결과 적용' : '재계산해 지도에 적용'}
        </button>
      </div>
      {policy && <p role="status">최근 적용 결과 · {statusLabels[policy.status]}{policy.ratePct !== null && ' ' + policy.ratePct + '%'} · {policy.message}</p>}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  )
}
