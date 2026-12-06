import { Polygon } from 'react-leaflet'
import type { FloodRiskZone } from '../../types/domain'
import { ZoneLabel } from './ZoneLabel'

const riskStyles = {
  HIGH: { color: '#dc2626', fillColor: '#dc2626', label: '높음' },
  MEDIUM: { color: '#c2410c', fillColor: '#fb923c', label: '보통' },
  LOW: { color: '#a16207', fillColor: '#facc15', label: '낮음' },
}

export function FloodRiskPolygon({ zone }: { zone: FloodRiskZone }) {
  const { color, fillColor, label } = riskStyles[zone.riskLevel]
  const isForecast = !zone.isActive

  return (
    <Polygon
      positions={zone.polygon}
      pathOptions={{
        color,
        fillColor,
        opacity: isForecast ? 0.65 : 1,
        fillOpacity: isForecast ? 0.12 : 0.25,
        weight: 2,
        dashArray: isForecast ? '4 6' : undefined,
      }}
      interactive={false}
    >
      <ZoneLabel key={isForecast ? 'forecast' : 'active'} polygon={zone.polygon} tone={isForecast ? 'forecast' : 'risk'}>
        {zone.name} · 위험도 {label}
      </ZoneLabel>
    </Polygon>
  )
}
