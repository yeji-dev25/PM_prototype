import { latLngBounds, type Map as LeafletMap, type PointTuple } from 'leaflet'
import { useEffect, useRef } from 'react'
import { AttributionControl, CircleMarker, MapContainer, Pane, TileLayer, Tooltip, useMap, ZoomControl } from 'react-leaflet'
import { demoMapPosition } from '../../constants/map'
import type { Coordinates, Device, FloodRiskZone, SafeReturnZone } from '../../types/domain'
import { ActionButton } from '../common/SafeRide'
import { FloodRiskPolygon } from './FloodRiskPolygon'
import { PMMarker } from './PMMarker'
import { RideRoute, type RideRouteData } from './RideRoute'
import { SafeReturnPolygon } from './SafeReturnPolygon'
import './pm-map.css'

interface PMMapProps {
  devices: Device[]
  floodRiskZones: FloodRiskZone[]
  safeReturnZones: SafeReturnZone[]
  selectedDeviceId: Device['id'] | null
  onSelectDevice?: (id: Device['id']) => void
  showOperationalStatus?: boolean
  showFloodRestrictions?: boolean
  route?: RideRouteData
  viewport?: 'overview' | 'preview' | 'ride'
  focusPosition?: Coordinates
  showReferencePosition?: boolean
}

function TrackMapSize() {
  const map = useMap()

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ debounceMoveend: true })
    })
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])

  return null
}

export function PMMap({
  devices,
  floodRiskZones,
  safeReturnZones,
  selectedDeviceId,
  onSelectDevice,
  showOperationalStatus,
  showFloodRestrictions,
  route,
  viewport,
  focusPosition,
  showReferencePosition = false,
}: PMMapProps) {
  const mapRef = useRef<LeafletMap>(null)
  const bounds = latLngBounds([
    ...devices.map((device) => device.position),
    ...floodRiskZones.flatMap((zone) => zone.polygon),
    ...safeReturnZones.flatMap((zone) => zone.polygon),
    ...(route?.travelled ?? []),
    ...(route?.remaining ?? []),
  ])
  const labelPadding = 68
  const paddingTopLeft: PointTuple = [labelPadding, viewport === 'overview' || viewport === 'ride' ? 125 : 32]
  const paddingBottomRight: PointTuple = [labelPadding, viewport === 'overview' ? 175 : viewport === 'ride' ? 270 : 32]
  let initialView
  if (focusPosition) initialView = { center: focusPosition, zoom: 16 }
  else if (bounds.isValid()) initialView = { bounds, boundsOptions: { paddingTopLeft, paddingBottomRight, maxZoom: 17 } }
  else initialView = { center: demoMapPosition, zoom: 14 }

  return (
    <div className="pm-map-frame" role="region" aria-label="서울 여의도 공유 PM 지도">
      <MapContainer {...initialView} ref={mapRef} className="pm-map" zoomControl={false}
        attributionControl={viewport !== 'ride' && viewport !== 'overview'} zoomSnap={0.25} maxZoom={19}>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}
        />
        <ZoomControl position="topright" zoomInTitle="지도 확대" zoomOutTitle="지도 축소" />
        {(viewport === 'ride' || viewport === 'overview') && <AttributionControl position="topleft" />}
        <TrackMapSize />
        <Pane name="zoneLabels" style={{ zIndex: 450, pointerEvents: 'none' }}>
          {floodRiskZones.map((zone) => (
            <FloodRiskPolygon key={zone.id} zone={zone} />
          ))}
          {safeReturnZones.filter((zone) => zone.isActive).map((zone) => (
            <SafeReturnPolygon key={zone.id} zone={zone} />
          ))}
        </Pane>
        {route && <RideRoute {...route} />}
        {showReferencePosition && (
          <CircleMarker
            center={demoMapPosition}
            radius={7}
            pathOptions={{ fillColor: '#006398', fillOpacity: 1, color: '#fff', weight: 3 }}
            interactive={false}
          >
            <Tooltip permanent direction="bottom" className="pm-reference-label">시연 위치</Tooltip>
          </CircleMarker>
        )}
        {devices.map((device) => (
          <PMMarker
            key={device.id}
            device={device}
            isSelected={device.id === selectedDeviceId}
            onSelect={onSelectDevice}
            showOperationalStatus={showOperationalStatus}
            isFloodRestricted={showFloodRestrictions && device.status === 'UNAVAILABLE' && device.floodRiskLevel !== 'NONE'}
          />
        ))}
      </MapContainer>
      {showReferencePosition && (
        <ActionButton
          className="sr-action--icon pm-recenter"
          icon="my_location"
          variant="outline"
          aria-label="시연 위치로 이동"
          onClick={() => mapRef.current?.setView(demoMapPosition, 16)}
        />
      )}
    </div>
  )
}
