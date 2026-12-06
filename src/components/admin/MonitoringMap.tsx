import { useState } from 'react'
import { deviceTypeLabels, floodRiskLabels, operationalStatusLabels } from '../../constants/device'
import type { Device, FloodRiskLevel, FloodRiskZone, SafeReturnZone } from '../../types/domain'
import { formatWon } from '../../utils/fare'
import { MapLegend } from '../map/MapLegend'
import { PMMap } from '../map/PMMap'
import { AdminMetrics } from './AdminMetrics'

interface MonitoringMapProps {
  devices: Device[]
  floodRiskZones: FloodRiskZone[]
  safeReturnZones: SafeReturnZone[]
  riskByDeviceId: ReadonlyMap<Device['id'], FloodRiskLevel>
}

export function MonitoringMap({ devices, floodRiskZones, safeReturnZones, riskByDeviceId }: MonitoringMapProps) {
  const [selectedId, setSelectedId] = useState<Device['id'] | null>(null)
  const selected = devices.find(({ id }) => id === selectedId)

  return (
    <section aria-labelledby="admin-map-title" className="admin-panel">
      <header className="sr-monitor-header">
        <div>
          <h2 id="admin-map-title">지도 기반 PM 관제 현황</h2>
          <p className="sr-muted-text">여의도 한강변 침수 위험 및 안전 반납 구역</p>
        </div>
        <ul className="sr-monitor-legend" aria-label="PM 상태 범례">
          <li className="sr-text-warning">할인 미적용</li>
          <li className="sr-text-info">이용 중</li>
          <li className="sr-text-safe">완료</li>
          <li className="sr-text-danger">제한</li>
        </ul>
      </header>
      <div className="admin-map">
        <PMMap
          devices={devices}
          floodRiskZones={floodRiskZones}
          safeReturnZones={safeReturnZones}
          selectedDeviceId={selected?.id ?? null}
          onSelectDevice={setSelectedId}
          showOperationalStatus
        />
      </div>
      <MapLegend floodRiskZones={floodRiskZones} />
      {selected ? (
        <div className="admin-map-selection" aria-live="polite">
          <div className="admin-map-selection-heading">
            <h3>{selected.id} · {deviceTypeLabels[selected.type]}</h3>
            <button type="button" onClick={() => setSelectedId(null)}>선택 해제</button>
          </div>
          <AdminMetrics items={[
            { label: '침수 위험도', value: floodRiskLabels[riskByDeviceId.get(selected.id) ?? 'NONE'] },
            { label: '현재 할인율', value: selected.currentDiscountRate > 0 ? selected.currentDiscountRate + '%' : '없음' },
            { label: '현재 기기 상태', value: operationalStatusLabels[selected.status] },
            { label: '예상 직접 재배치 비용', value: formatWon(selected.estimatedDirectRelocationCostWon) },
          ]} />
        </div>
      ) : (
        <p className="admin-empty">지도에서 PM을 선택하면 기기 정보를 볼 수 있습니다.</p>
      )}
    </section>
  )
}
