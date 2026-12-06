import { Polyline } from 'react-leaflet'
import type { Coordinates } from '../../types/domain'

export interface RideRouteData {
  travelled: Coordinates[]
  remaining: Coordinates[]
}

export function RideRoute({ travelled, remaining }: RideRouteData) {
  return (
    <>
      {travelled.length > 1 && (
        <Polyline positions={travelled} interactive={false} pathOptions={{ color: '#005c55', weight: 6 }} />
      )}
      {remaining.length > 1 && (
        <Polyline positions={remaining} interactive={false} pathOptions={{ color: '#15803d', weight: 5, dashArray: '8 6' }} />
      )}
    </>
  )
}
