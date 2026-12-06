import type { FloodRiskZone } from '../../types/domain'

export function MapLegend({ floodRiskZones }: { floodRiskZones: FloodRiskZone[] }) {
  return (
    <ul aria-label="지도 범례" className="pm-map-legend">
      <li><span className="pm-legend-dot pm-legend-dot--device" />일반 PM</li>
      <li><span className="pm-legend-dot pm-legend-dot--discount" />할인 대상 PM</li>
      {floodRiskZones.some((zone) => zone.isActive) &&
        <li><span className="pm-legend-dot pm-legend-dot--flood" />활성 침수 위험 구역</li>}
      {floodRiskZones.some((zone) => !zone.isActive) &&
        <li><span className="pm-legend-dot pm-legend-dot--forecast" />침수 예상 구역</li>}
      <li><span className="pm-legend-dot pm-legend-dot--safe" />안전 반납 구역</li>
    </ul>
  )
}
