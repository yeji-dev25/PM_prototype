import { lazy, Suspense, useMemo } from 'react'
import { AdminMetrics } from '../../components/admin/AdminMetrics'
import { MonitoringMap } from '../../components/admin/MonitoringMap'
import { QuickDiscountDemo } from '../../components/admin/QuickDiscountDemo'
import { RecentRelocations } from '../../components/admin/RecentRelocations'
import { SimulationPanel } from '../../components/admin/SimulationPanel'
import { ActionLink, Badge, Glyph } from '../../components/common/SafeRide'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import { summarizeAdminOperations } from '../../utils/adminStats'
import { formatWon } from '../../utils/fare'

const CostComparisonChart = lazy(() => import('../../components/admin/CostComparisonChart'))
const percent = (value: number) => value.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '%'
const count = (value: number) => value.toLocaleString('ko-KR') + '대'

export function DashboardPage() {
  const devices = usePrototypeStore((state) => state.devices)
  const floodRiskZones = usePrototypeStore((state) => state.floodRiskZones)
  const safeReturnZones = usePrototypeStore((state) => state.safeReturnZones)
  const completedRides = usePrototypeStore((state) => state.completedRides)
  const stats = useMemo(
    () => summarizeAdminOperations(devices, floodRiskZones, completedRides),
    [devices, floodRiskZones, completedRides],
  )
  const riskPercentage = stats.total === 0 ? 0 : (stats.atRisk / stats.total) * 100

  return (
    <div className="admin-dashboard">
      <QuickDiscountDemo />
      <section aria-label="핵심 운영 지표" className="sr-admin-kpis">
        <Kpi title="전체 운영 PM" value={count(stats.total)} icon="electric_scooter">
          <span className="sr-muted-text">여의도 권역</span>
        </Kpi>
        <Kpi title="침수 위험 PM" value={count(stats.atRisk)} icon="flood" tone="danger">
          <Badge tone="danger">{percent(riskPercentage)}</Badge>
        </Kpi>
        <Kpi title="안전 재배치 완료" value={count(stats.relocated)} icon="shield" tone="safe">
          <span className="sr-admin-pending">구역 이탈 {count(stats.exited)} · 위험 구역 내 미완료 {count(stats.remainingAtRisk)}</span>
        </Kpi>
        <Kpi title="재배치 진행률" value={percent(stats.progress)} icon="trending_up" tone="primary"
          meter={<progress aria-label="재배치 진행률" max={100} value={stats.progress} />}>
          <span className="sr-muted-text">최초 대상 {count(stats.targeted)}</span>
        </Kpi>
      </section>

      <SimulationPanel targeted={stats.targeted} relocated={stats.relocated} />

      <div className="admin-dashboard-split">
        <MonitoringMap
          devices={devices}
          floodRiskZones={floodRiskZones}
          safeReturnZones={safeReturnZones}
          riskByDeviceId={stats.riskByDeviceId}
        />
        <section aria-labelledby="admin-cost-title" className="admin-panel sr-cost">
          <header>
            <h2 id="admin-cost-title">재배치 비용 절감 성과</h2>
            <p className="sr-muted-text">직접 재배치 대비 사용자 할인 비용을 비교합니다.</p>
          </header>
          <AdminMetrics cards items={[
            { label: '누적 할인 지급 비용', value: formatWon(stats.discountPaidWon) },
            { label: '예상 재배치 비용 절감액', value: formatWon(stats.savingsWon) },
          ]} />
          <div className="sr-cost-chart">
            <div className="sr-cost-chart-heading">
              <h3>직접 재배치 비용 vs 할인 비용</h3>
              <Badge tone="safe">절감률 {percent(stats.savingsRate)}</Badge>
            </div>
            <Suspense fallback={<p className="admin-empty">비용 그래프를 불러오는 중입니다.</p>}>
              <CostComparisonChart directCost={stats.directCostWon} discountCost={stats.discountPaidWon} />
            </Suspense>
          </div>
          <p className="admin-empty">시연 추정치이며 실제 운영비와 침수 피해 예방액은 산정 범위에서 제외됩니다.</p>
          <ActionLink variant="outline" to="/admin/devices" icon="table_rows">PM 상세 관리 테이블 보기</ActionLink>
        </section>
      </div>

      <div className="admin-dashboard-split admin-dashboard-split--secondary">
        <section aria-labelledby="admin-discounts-title" className="admin-panel">
          <h2 id="admin-discounts-title">자동 할인 적용 현황</h2>
          <AdminMetrics items={[
            { label: '현재 할인 적용 PM', value: count(stats.discounted) },
            ...Object.entries(stats.discountCounts).map(([rate, total]) => ({
              label: rate + '% 적용 PM', value: count(total),
            })),
          ]} />
        </section>
        <RecentRelocations rides={stats.recentRelocations} />
      </div>
    </div>
  )
}

function Kpi({ title, value, icon, tone, children, meter }: {
  title: string
  value: string
  icon: string
  tone?: 'primary' | 'danger' | 'safe'
  children: React.ReactNode
  meter?: React.ReactNode
}) {
  return (
    <article className="sr-admin-kpi">
      <div className="sr-admin-kpi-label"><h2>{title}</h2><Glyph name={icon} className={'sr-text-' + (tone ?? 'primary')} /></div>
      <div className="sr-admin-kpi-value">
        <strong className={'sr-money' + (tone ? ' sr-text-' + tone : '')}>{value}</strong>
        {children}
      </div>
      {meter}
    </article>
  )
}
