import { deviceIcons, deviceTypeLabels, floodRiskLabels, operationalStatusLabels } from '../../constants/device'
import type { Device, DeviceStatus, FloodRiskLevel, FloodRiskZone } from '../../types/domain'
import { formatWon } from '../../utils/fare'
import { findActiveFloodZone, findForecastFloodZone } from '../../utils/geo'
import { Badge, Glyph } from '../common/SafeRide'

const riskTone: Record<FloodRiskLevel, 'neutral' | 'warning' | 'danger'> = {
  NONE: 'neutral', LOW: 'warning', MEDIUM: 'warning', HIGH: 'danger',
}

const stateTone: Record<DeviceStatus, 'neutral' | 'warning' | 'danger' | 'info' | 'safe'> = {
  AVAILABLE: 'neutral',
  RELOCATION_PENDING: 'warning',
  IN_USE: 'info',
  RELOCATED: 'safe',
  RECOVERY_REQUIRED: 'danger',
  UNAVAILABLE: 'danger',
}

export function DeviceTable({ devices, floodZones }: { devices: Device[]; floodZones: FloodRiskZone[] }) {
  return (
    <div className="admin-table-scroll sr-devices-table" role="region" aria-label="공유 PM 목록 표" tabIndex={0}>
      <table className="admin-table" aria-label="공유 PM 목록">
        <thead>
          <tr>
            <th scope="col">기기 ID 및 유형</th>
            <th scope="col">침수 위험도</th>
            <th scope="col">현재 적용 할인율</th>
            <th scope="col">예상 직접 재배치 비용</th>
            <th scope="col">재배치 상태</th>
          </tr>
        </thead>
        <tbody>
          {devices.map((device) => {
            const activeZone = findActiveFloodZone(device.position, floodZones)
            const forecastZone = activeZone ? undefined : findForecastFloodZone(device.position, floodZones)
            const risk = activeZone?.riskLevel ?? forecastZone?.riskLevel ?? 'NONE'
            return (
              <tr key={device.id}>
                <th scope="row">
                  <div className="sr-device-identity">
                    <span className="sr-device-icon"><Glyph name={deviceIcons[device.type]} /></span>
                    <div>
                      <span className="sr-mono">{device.id}</span>
                      <p className="sr-muted-text">{deviceTypeLabels[device.type]} · 배터리 {device.batteryPercent}%</p>
                    </div>
                  </div>
                </th>
                <td><Badge tone={riskTone[risk]}>{floodRiskLabels[risk]}{forecastZone && ' · 예상'}</Badge></td>
                <td>{device.currentDiscountRate > 0
                  ? <Badge tone="danger">{device.currentDiscountRate}% 할인</Badge>
                  : <span className="sr-muted-text">없음</span>}
                </td>
                <td className="sr-mono">{formatWon(device.estimatedDirectRelocationCostWon)}</td>
                <td><Badge tone={stateTone[device.status]}>{operationalStatusLabels[device.status]}</Badge></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
