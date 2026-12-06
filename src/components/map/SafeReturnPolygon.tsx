import { Polygon } from 'react-leaflet'
import type { SafeReturnZone } from '../../types/domain'
import { ZoneLabel } from './ZoneLabel'

export function SafeReturnPolygon({ zone }: { zone: SafeReturnZone }) {
  return (
    <Polygon
      positions={zone.polygon}
      pathOptions={{ color: '#15803d', fillColor: '#22c55e', fillOpacity: 0.22, weight: 2 }}
      interactive={false}
    >
      <ZoneLabel polygon={zone.polygon} tone="safe">
        {zone.name}
      </ZoneLabel>
    </Polygon>
  )
}
