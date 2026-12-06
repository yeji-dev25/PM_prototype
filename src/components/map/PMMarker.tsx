import { divIcon } from 'leaflet'
import { useMemo } from 'react'
import { Marker } from 'react-leaflet'
import { deviceIcons, deviceTypeLabels, isDeviceAvailable, operationalStatusLabels } from '../../constants/device'
import type { Device } from '../../types/domain'

interface PMMarkerProps {
  device: Device
  isSelected: boolean
  onSelect?: (id: Device['id']) => void
  showOperationalStatus?: boolean
  isFloodRestricted?: boolean
}

const statusBadgeLabels = {
  RELOCATION_PENDING: '할인 미적용',
  IN_USE: '이용 중',
  RELOCATED: '재배치 완료',
  RECOVERY_REQUIRED: '회수 필요',
  UNAVAILABLE: '이용 제한',
}

export function PMMarker({
  device, isSelected, onSelect, showOperationalStatus = false, isFloodRestricted = false,
}: PMMarkerProps) {
  const { id, type, status, currentDiscountRate, position } = device
  const isAvailable = isDeviceAvailable(status)
  const hasDiscount = currentDiscountRate > 0 && (showOperationalStatus || (isAvailable && status !== 'RELOCATED'))
  const label = id + ' ' + deviceTypeLabels[type]

  const icon = useMemo(() => {
    const marker = document.createElement('span')
    const appearance = isAvailable ? (hasDiscount ? 'discount' : type.toLowerCase()) : 'restricted'
    marker.className = 'pm-marker pm-marker--' + appearance
    if (isSelected) marker.classList.add('pm-marker--selected')
    const glyph = document.createElement('span')
    glyph.className = 'sr-glyph'
    glyph.setAttribute('aria-hidden', 'true')
    glyph.textContent = deviceIcons[type]
    marker.append(glyph)

    if (hasDiscount) {
      const discount = document.createElement('span')
      discount.className = 'pm-marker__discount'
      discount.textContent = currentDiscountRate + '% 할인'
      marker.append(discount)
    }

    if (status !== 'AVAILABLE' && (showOperationalStatus || isFloodRestricted) &&
        !(status === 'RELOCATION_PENDING' && hasDiscount)) {
      const statusLabel = document.createElement('span')
      statusLabel.className = 'pm-marker__status pm-marker__status--' + status.toLowerCase()
      statusLabel.textContent = isFloodRestricted ? '침수 제한' : statusBadgeLabels[status]
      statusLabel.title = isFloodRestricted ? '침수 위험 구역 내 신규 이용 제한' : operationalStatusLabels[status]
      marker.append(statusLabel)
    }

    return divIcon({
      className: 'pm-marker-icon',
      html: marker,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    })
  }, [type, status, isAvailable, hasDiscount, currentDiscountRate, isSelected, showOperationalStatus, isFloodRestricted])

  return (
    <Marker
      position={position}
      icon={icon}
      title={label}
      interactive={Boolean(onSelect)}
      keyboard={Boolean(onSelect)}
      zIndexOffset={isSelected ? 1000 : 0}
      eventHandlers={onSelect ? { click: () => onSelect(id) } : undefined}
    />
  )
}
