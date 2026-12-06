import type { Coordinates, Device, DeviceType } from '../types/domain'

type DeviceRow = [
  id: string,
  type: DeviceType,
  position: Coordinates,
  batteryPercent: number,
  baseFareWon: number,
  farePerMinuteWon: number,
  estimatedDirectRelocationCostWon: number,
]

const deviceRows: DeviceRow[] = [
  // 시연용 침수 예상 구역 A 내부
  ['PM-01', 'SCOOTER', [37.5286, 126.9275], 88, 1000, 150, 8200],
  ['PM-02', 'BICYCLE', [37.5288, 126.9279], 72, 700, 100, 7400],
  ['PM-03', 'SCOOTER', [37.5291, 126.9283], 61, 1100, 160, 9000],
  ['PM-04', 'BICYCLE', [37.5294, 126.9287], 94, 800, 110, 7700],
  // 시연용 침수 예상 구역 B 내부
  ['PM-05', 'SCOOTER', [37.5249, 126.9289], 46, 1000, 140, 7800],
  ['PM-06', 'BICYCLE', [37.5251, 126.9294], 82, 700, 90, 6900],
  ['PM-07', 'SCOOTER', [37.5255, 126.9298], 56, 1200, 170, 8800],
  ['PM-08', 'BICYCLE', [37.5257, 126.9302], 79, 800, 100, 7200],
  // 시연용 침수 예상 구역 외부
  ['PM-09', 'SCOOTER', [37.5281, 126.9235], 65, 1100, 150, 6500],
  ['PM-10', 'BICYCLE', [37.5277, 126.9258], 91, 700, 100, 5800],
  ['PM-11', 'SCOOTER', [37.5271, 126.9266], 53, 1000, 160, 6700],
  ['PM-12', 'BICYCLE', [37.5267, 126.9274], 77, 900, 120, 6100],
  ['PM-13', 'SCOOTER', [37.5256, 126.9221], 86, 1200, 160, 7000],
  ['PM-14', 'BICYCLE', [37.5259, 126.9227], 68, 800, 100, 5600],
  ['PM-15', 'SCOOTER', [37.5244, 126.9247], 75, 1000, 150, 6400],
  ['PM-16', 'BICYCLE', [37.5238, 126.9256], 58, 700, 90, 5900],
  ['PM-17', 'SCOOTER', [37.5233, 126.9271], 92, 1100, 170, 7100],
  ['PM-18', 'BICYCLE', [37.5228, 126.9285], 63, 800, 110, 6200],
  ['PM-19', 'SCOOTER', [37.5215, 126.9265], 80, 1000, 140, 6800],
  ['PM-20', 'BICYCLE', [37.5211, 126.9258], 84, 700, 100, 5700],
]

export const mockDevices: Device[] = deviceRows.map(([
  id,
  type,
  position,
  batteryPercent,
  baseFareWon,
  farePerMinuteWon,
  estimatedDirectRelocationCostWon,
]) => ({
  id,
  type,
  position,
  batteryPercent,
  baseFareWon,
  farePerMinuteWon,
  estimatedDirectRelocationCostWon,
  floodRiskLevel: 'NONE',
  currentDiscountRate: 0,
  status: 'AVAILABLE',
  isRelocationTarget: false,
}))
