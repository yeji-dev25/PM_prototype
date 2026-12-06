import type { DeviceStatus, DeviceType, FloodRiskLevel } from '../types/domain'

export const deviceTypeLabels: Record<DeviceType, string> = {
  SCOOTER: '킥보드',
  BICYCLE: '자전거',
}

export const deviceIcons: Record<DeviceType, string> = {
  SCOOTER: 'electric_scooter',
  BICYCLE: 'pedal_bike',
}

export const operationalStatusLabels: Record<DeviceStatus, string> = {
  AVAILABLE: '일반 이용 가능',
  RELOCATION_PENDING: '재배치 대기',
  IN_USE: '이용 중',
  RELOCATED: '안전 재배치 완료',
  RECOVERY_REQUIRED: '직접 회수 필요',
  UNAVAILABLE: '이용 제한',
}

export const deviceStatusLabels: Record<DeviceStatus, string> = {
  ...operationalStatusLabels,
  AVAILABLE: '이용 가능',
  RELOCATION_PENDING: '이용 가능 · ' + operationalStatusLabels.RELOCATION_PENDING,
  IN_USE: '이용 불가 · ' + operationalStatusLabels.IN_USE,
  RELOCATED: '이용 가능 · ' + operationalStatusLabels.RELOCATED,
  RECOVERY_REQUIRED: '이용 불가 · ' + operationalStatusLabels.RECOVERY_REQUIRED,
}

export const floodRiskLabels: Record<FloodRiskLevel, string> = {
  NONE: '없음',
  LOW: '낮음',
  MEDIUM: '보통',
  HIGH: '높음',
}

export function isDeviceAvailable(status: DeviceStatus) {
  return status === 'AVAILABLE' || status === 'RELOCATION_PENDING' || status === 'RELOCATED'
}
