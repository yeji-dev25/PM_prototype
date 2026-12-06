import type { Coordinates, FloodRiskZone, Polygon, SafeReturnZone } from '../types/domain'

const METERS_PER_DEGREE = 111_195
const EPSILON = 1e-10
const riskRank = { LOW: 1, MEDIUM: 2, HIGH: 3 }

function subtract([latA, lonA]: Coordinates, [latB, lonB]: Coordinates): Coordinates {
  return [latA - latB, lonA - lonB]
}

function cross([latA, lonA]: Coordinates, [latB, lonB]: Coordinates) {
  return lonA * latB - latA * lonB
}

export function interpolatePosition(start: Coordinates, end: Coordinates, progress: number): Coordinates {
  return [
    start[0] + (end[0] - start[0]) * progress,
    start[1] + (end[1] - start[1]) * progress,
  ]
}

export function distanceBetween(start: Coordinates, end: Coordinates) {
  const [lat, lon] = subtract(end, start)
  return METERS_PER_DEGREE * Math.hypot(lat, lon * Math.cos(start[0] * Math.PI / 180))
}

function classifyPoint(position: Coordinates, polygon: Polygon) {
  let inside = false

  for (let i = 0; i < polygon.length; i++) {
    const start = subtract(polygon[i]!, position)
    const end = subtract(polygon[(i + 1) % polygon.length]!, position)
    const [lat, lon] = subtract(end, start)
    const edgeLength = Math.hypot(lat, lon)

    if (edgeLength > 0 &&
        Math.abs(cross(start, end)) <= EPSILON * edgeLength &&
        start[0] * end[0] + start[1] * end[1] <= EPSILON ** 2) {
      return 'boundary'
    }
    if ((start[0] > 0) !== (end[0] > 0) && start[1] - start[0] * lon / lat > 0) {
      inside = !inside
    }
  }

  return inside ? 'inside' : 'outside'
}

function findFloodZone(position: Coordinates, floodZones: FloodRiskZone[], isActive: boolean) {
  return floodZones.reduce<FloodRiskZone | undefined>((highest, zone) => {
    if (zone.isActive !== isActive || classifyPoint(position, zone.polygon) === 'outside') return highest
    return !highest || riskRank[zone.riskLevel] > riskRank[highest.riskLevel] ? zone : highest
  }, undefined)
}

export function findActiveFloodZone(position: Coordinates, floodZones: FloodRiskZone[]) {
  return findFloodZone(position, floodZones, true)
}

export function findForecastFloodZone(position: Coordinates, floodZones: FloodRiskZone[]) {
  return findFloodZone(position, floodZones, false)
}

export function overlapsActiveFloodZone(polygon: Polygon, floodZones: FloodRiskZone[]) {
  return floodZones.some((zone) => zone.isActive && polygonsOverlap(polygon, zone.polygon))
}

function polygonsOverlap(first: Polygon, second: Polygon) {
  if (first.some((point) => classifyPoint(point, second) !== 'outside') ||
      second.some((point) => classifyPoint(point, first) !== 'outside')) return true

  return first.some((start, i) => {
    const direction = subtract(first[(i + 1) % first.length]!, start)
    return second.some((vertex, j) => {
      const edge = subtract(second[(j + 1) % second.length]!, vertex)
      const denominator = cross(direction, edge)
      if (denominator === 0) return false

      const offset = subtract(vertex, start)
      const alongFirst = cross(offset, edge) / denominator
      const alongSecond = cross(offset, direction) / denominator
      return alongFirst > 0 && alongFirst < 1 && alongSecond > 0 && alongSecond < 1
    })
  })
}

export function getReturnLocation(position: Coordinates, safeZones: SafeReturnZone[], floodZones: FloodRiskZone[]) {
  const safeZone = safeZones.find((zone) => zone.isActive && classifyPoint(position, zone.polygon) === 'inside')
  const floodZone = findActiveFloodZone(position, floodZones)
  return { safeZone, floodZone }
}

function closestPointOnPolygon(origin: Coordinates, polygon: Polygon) {
  if (classifyPoint(origin, polygon) !== 'outside') {
    return { position: origin, distanceMeters: 0 }
  }

  // Project nearby points onto a local plane for the demo area.
  const longitudeScale = METERS_PER_DEGREE * Math.cos(origin[0] * Math.PI / 180)
  let position = polygon[0]
  let distanceMeters = Infinity

  for (let i = 0; i < polygon.length; i++) {
    const start = polygon[i]!
    const end = polygon[(i + 1) % polygon.length]!
    const [lat, lon] = subtract(start, origin)
    const [deltaLat, deltaLon] = subtract(end, start)
    const dy = deltaLat * METERS_PER_DEGREE
    const dx = deltaLon * longitudeScale
    const lengthSquared = dy ** 2 + dx ** 2
    const alongEdge = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, -(lat * METERS_PER_DEGREE * dy + lon * longitudeScale * dx) / lengthSquared))
    const candidate = interpolatePosition(start, end, alongEdge)
    const distance = distanceBetween(origin, candidate)

    if (distance < distanceMeters) {
      position = candidate
      distanceMeters = distance
    }
  }

  return { position, distanceMeters }
}

export function findNearestSafeReturnZone(origin: Coordinates, zones: SafeReturnZone[]) {
  let nearest: { zone: SafeReturnZone; position: Coordinates; distanceMeters: number } | undefined
  for (const zone of zones) {
    if (!zone.isActive) continue
    const candidate = closestPointOnPolygon(origin, zone.polygon)
    if (!nearest || candidate.distanceMeters < nearest.distanceMeters) {
      nearest = { zone, ...candidate }
    }
  }

  return nearest
}

function avoidsFloodZone(start: Coordinates, end: Coordinates, polygon: Polygon) {
  if (classifyPoint(end, polygon) !== 'outside') return false

  const direction = subtract(end, start)
  const intersections = [0, 1]

  for (let i = 0; i < polygon.length; i++) {
    const vertex = polygon[i]!
    const edge = subtract(polygon[(i + 1) % polygon.length]!, vertex)
    const offset = subtract(vertex, start)
    const denominator = cross(direction, edge)
    if (denominator === 0) continue

    const alongRoute = cross(offset, edge) / denominator
    const alongEdge = cross(offset, direction) / denominator
    if (alongRoute > 0 && alongRoute < 1 && alongEdge >= 0 && alongEdge <= 1) {
      intersections.push(alongRoute)
    }
  }

  // An origin inside a zone may leave it once. Every later interval must stay outside.
  intersections.sort((a, b) => a - b)
  let hasExited = classifyPoint(start, polygon) === 'outside'

  for (let i = 1; i < intersections.length; i++) {
    const from = intersections[i - 1]!
    const to = intersections[i]!
    if (to - from <= EPSILON) continue

    const midpoint = interpolatePosition(start, end, (from + to) / 2)
    if (classifyPoint(midpoint, polygon) === 'outside') {
      hasExited = true
    } else if (hasExited) {
      return false
    }
  }

  return true
}

export function canSimulateMove(start: Coordinates, end: Coordinates, floodZones: FloodRiskZone[]) {
  return floodZones.every((zone) => !zone.isActive || avoidsFloodZone(start, end, zone.polygon))
}

function* interiorCandidates(polygon: Polygon): Generator<Coordinates> {
  const latitudes = polygon.map(([lat]) => lat)
  const longitudes = polygon.map(([, lon]) => lon)
  const minLat = Math.min(...latitudes)
  const minLon = Math.min(...longitudes)
  const latSpan = Math.max(...latitudes) - minLat
  const lonSpan = Math.max(...longitudes) - minLon
  const fractions = [0.5, 0.25, 0.75, 0.1, 0.9]

  for (const lat of fractions) {
    for (const lon of fractions) {
      const position: Coordinates = [minLat + latSpan * lat, minLon + lonSpan * lon]
      if (classifyPoint(position, polygon) === 'inside') yield position
    }
  }
}

export function findSafeRideDestination(origin: Coordinates, safeZones: SafeReturnZone[], floodZones: FloodRiskZone[]) {
  const current = getReturnLocation(origin, safeZones, floodZones)
  if (current.safeZone && !current.floodZone) {
    return { zone: current.safeZone, position: origin, distanceMeters: 0 }
  }

  const rankedZones = safeZones.filter((zone) => zone.isActive).map((zone) => ({
    zone,
    distance: closestPointOnPolygon(origin, zone.polygon).distanceMeters,
  })).sort((a, b) => a.distance - b.distance)

  for (const { zone } of rankedZones) {
    for (const position of interiorCandidates(zone.polygon)) {
      if (canSimulateMove(origin, position, floodZones)) {
        return { zone, position, distanceMeters: distanceBetween(origin, position) }
      }
    }
  }
}

const generalReturnPositions: Coordinates[] = [
  [37.5277, 126.9257],
  [37.5238, 126.9241],
  [37.5230, 126.9281],
  [37.5273, 126.9225],
]

export function findGeneralRideDestination(origin: Coordinates, safeZones: SafeReturnZone[], floodZones: FloodRiskZone[]) {
  return generalReturnPositions
    .map((position) => ({ position, distance: distanceBetween(origin, position) }))
    .sort((a, b) => a.distance - b.distance)
    .find(({ position, distance }) => distance > 1 &&
      !getReturnLocation(position, safeZones, floodZones).safeZone &&
      canSimulateMove(origin, position, floodZones))
    ?.position
}
