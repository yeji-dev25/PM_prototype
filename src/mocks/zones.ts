import type { FloodRiskZone, SafeReturnZone } from '../types/domain'

// 서울 여의도를 배경으로 만든 가상 경계입니다.
export const mockFloodRiskZones: FloodRiskZone[] = [
  {
    id: 'FLOOD-01',
    name: '시연용 침수 예상 구역 A',
    polygon: [
      [37.5283, 126.9270],
      [37.5297, 126.9270],
      [37.5297, 126.9291],
      [37.5283, 126.9291],
    ],
    riskLevel: 'HIGH',
    isActive: false,
  },
  {
    id: 'FLOOD-02',
    name: '시연용 침수 예상 구역 B',
    polygon: [
      [37.5246, 126.9285],
      [37.5260, 126.9285],
      [37.5260, 126.9305],
      [37.5246, 126.9305],
    ],
    riskLevel: 'MEDIUM',
    isActive: false,
  },
]

export const mockSafeReturnZones: SafeReturnZone[] = [
  {
    id: 'RETURN-01',
    name: '시연용 안전 반납 구역 A',
    polygon: [
      [37.5251, 126.9210],
      [37.5263, 126.9210],
      [37.5263, 126.9232],
      [37.5251, 126.9232],
    ],
    isActive: true,
  },
  {
    id: 'RETURN-02',
    name: '시연용 안전 반납 구역 B',
    polygon: [
      [37.5206, 126.9253],
      [37.5218, 126.9253],
      [37.5218, 126.9272],
      [37.5206, 126.9272],
    ],
    isActive: true,
  },
]
