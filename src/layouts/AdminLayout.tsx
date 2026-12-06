import { Link, NavLink, Outlet, useMatch } from 'react-router'
import { AdminModeSwitcher, Badge, Brand, DemoStrip, Glyph } from '../components/common/SafeRide'
import { usePrototypeStore } from '../stores/usePrototypeStore'
import './admin-layout.css'

export function AdminLayout() {
  const isDevicePage = Boolean(useMatch('/admin/devices'))
  const { isFloodRiskActive, isDiscountPolicyActive, phase } = usePrototypeStore((state) => state.simulation)
  const latestRelocation = usePrototypeStore((state) => state.completedRides.findLast((ride) => ride.isRelocationSuccessful))
  const danger = phase === 'DANGER'
  const operation = danger ? '위험 구역 이용 제한' : isFloodRiskActive ? '침수 주의보 발령' : '정상 운영'

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-start">
          <Brand />
          <nav aria-label="관리자 메뉴">
            <NavLink to="/admin/dashboard"><Glyph name="dashboard" />메인 대시보드</NavLink>
            <NavLink to="/admin/devices"><Glyph name="table_rows" />PM 관리</NavLink>
          </nav>
        </div>
        <div className="admin-sidebar-end">
          <div className={isFloodRiskActive ? 'sr-alert admin-operation' : 'admin-operation'}>
            <Glyph name={isFloodRiskActive ? 'flood' : 'shield'} />
            <div>
              <strong>{operation}</strong>
              <p>여의도 한강변 · {isDiscountPolicyActive ? '할인 정책 활성' : '할인 정책 비활성'}</p>
            </div>
          </div>
          <Link className="admin-switch-tab" to="/user/map" target="_blank" rel="noopener">사용자 화면 새 탭에서 열기</Link>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-page-title">
            <h1>{isDevicePage ? 'PM 기기별 침수 위험 및 재배치 관리' : '침수 예방 관제 대시보드'}</h1>
            {latestRelocation && !isDevicePage && <Badge tone="safe">{latestRelocation.deviceId} 안전 반납 반영됨</Badge>}
          </div>
          <div className="admin-header-tools">
            <DemoStrip step={5} description={latestRelocation ? '성과 반영' : '관제 현황'}>
              <Link to="/user/map">처음으로</Link>
            </DemoStrip>
            <AdminModeSwitcher />
          </div>
        </header>
        <div className="admin-workspace">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
