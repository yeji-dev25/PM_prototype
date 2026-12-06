import { latLngBounds } from 'leaflet'
import { useMemo, type ReactNode } from 'react'
import { Tooltip } from 'react-leaflet'
import type { Coordinates } from '../../types/domain'

export function ZoneLabel({ polygon, tone, children }: {
  polygon: Coordinates[]
  tone: 'risk' | 'forecast' | 'safe'
  children: ReactNode
}) {
  const position = useMemo<Coordinates>(() => {
    const bounds = latLngBounds(polygon)
    return [bounds.getNorth(), bounds.getCenter().lng]
  }, [polygon])

  return (
    <Tooltip permanent position={position} direction="top" pane="zoneLabels"
      className={`pm-zone-label pm-zone-label--${tone}`}>
      {children}
    </Tooltip>
  )
}
