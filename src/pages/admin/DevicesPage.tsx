import { useState } from 'react'
import { DeviceTable } from '../../components/admin/DeviceTable'
import { Glyph } from '../../components/common/SafeRide'
import { operationalStatusLabels } from '../../constants/device'
import { usePrototypeStore } from '../../stores/usePrototypeStore'
import type { DeviceStatus } from '../../types/domain'

const statusFilters: ('ALL' | DeviceStatus)[] = [
  'ALL', 'RELOCATION_PENDING', 'IN_USE', 'RELOCATED', 'RECOVERY_REQUIRED', 'UNAVAILABLE',
]

export function DevicesPage() {
  const devices = usePrototypeStore((state) => state.devices)
  const floodZones = usePrototypeStore((state) => state.floodRiskZones)
  const [status, setStatus] = useState<typeof statusFilters[number]>('ALL')
  const [query, setQuery] = useState('')
  const id = query.trim().toUpperCase()
  const filteredDevices = devices.filter((device) =>
    (status === 'ALL' || device.status === status) && device.id.toUpperCase().includes(id))

  return (
    <section aria-label="공유 PM 목록" className="sr-device-list">
      <div className="sr-device-tools">
        <div className="sr-device-filters" role="group" aria-label="현재 기기 상태 필터">
          {statusFilters.map((value) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>
              {value === 'ALL' ? '전체' : operationalStatusLabels[value]} {value === 'ALL' ? devices.length : devices.filter((device) => device.status === value).length}대
            </button>
          ))}
        </div>
        <label className="sr-device-search">
          <Glyph name="search" />
          <input
            aria-label="기기 ID 검색"
            type="search"
            placeholder="기기 ID 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <p className="sr-muted-text" role="status">여의도 권역 · 전체 {devices.length}대 중 {filteredDevices.length}대 표시</p>
      {filteredDevices.length > 0
        ? <DeviceTable devices={filteredDevices} floodZones={floodZones} />
        : <p className="admin-panel admin-empty">검색 조건에 맞는 PM이 없습니다.</p>}
    </section>
  )
}
