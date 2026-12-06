// discount-engine.mjs
// 호우 전 안전 반납 할인율 계산 엔진 (AI-기후테크 창업프로젝트 3팀). 외부 라이브러리가 필요 없다.
// 팀의 nearby-demand.mjs와 discount-policy.mjs를 한 파일로 합친 것이다.

// ───────── 1부. 주변 이용자 추정 (nearby-demand.mjs) ─────────
// 한 번의 점검에서 위험 기기 주변에 있는 사람 수와 실제 제안 가능한 대수를 구분한다.
const textId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const nonnegative = value => Number.isFinite(value) && value >= 0;
const whole = value => Number.isSafeInteger(value) && value >= 0;
const scopeKeys = ['regionId', 'dayType', 'timeBand', 'weatherBand', 'radiusM'];

function hold(reason, message) {
  return { status: 'HOLD', reason, message, count: null };
}

/**
 * activePairs는 현재 앱에서 활동 중인 고유 이용자와 기기 사이의 통행 가능한 보행 경로다.
 * 공급자가 적격성·경로 안전·최신 여부와 해당 마감까지의 접근 가능성을 확인한 스냅샷을 넣는다.
 * scope.radiusM은 기기까지의 보행거리 한도다. 시연에서는 300m부터 시작한다.
 * history 한 행은 같은 지역·요일 유형·시간대·예보 상태·보행 범위의 집계다.
 * activeUsers와 consideringUsers는 같은 노출 전 모집단의 고유 인원이다.
 * newEligibleUsers는 스냅샷 집단과 겹치지 않고 이후 처음 대여를 검토한 고유 인원이다.
 * 할인 후 반납(또는 전체 대여 완료) 기록을 대여 검토 인원에 대입하면 퍼널이 달라진다.
 */
export function estimateNearbyDemand(input = {}) {
  const { scope, riskDeviceIds, activePairs, history, windowMinutes, minutesToBandEnd } = input ?? {};
  if (!scope || !scopeKeys.slice(0, 4).every(key => textId(scope[key])) ||
      !nonnegative(scope.radiusM) || scope.radiusM === 0) {
    return hold('NEARBY_SCOPE', '출발 권역·요일·시간대·예보 상태와 기기까지의 보행거리 한도가 필요합니다.');
  }
  if (!nonnegative(windowMinutes) || !nonnegative(minutesToBandEnd)) {
    return hold('NEARBY_TIME', '제안 가능한 시간과 해당 시간대가 끝나기까지 남은 분을 확인하세요.');
  }
  if (!Array.isArray(riskDeviceIds) || !riskDeviceIds.every(textId) || !Array.isArray(activePairs)) {
    return hold('NEARBY_SNAPSHOT', '현재 위험 기기 ID 목록과 활성 이용자·기기 간 보행거리 목록이 필요합니다.');
  }
  if (!Array.isArray(history)) return hold('NEARBY_HISTORY_MISSING', '같은 조건의 이용 기록이 필요합니다.');
  const rows = history.filter(row => row && scopeKeys.every(key => row[key] === scope[key]));
  if (rows.length === 0) return hold('NEARBY_HISTORY_MISSING', '해당 권역·요일·시간대·예보·보행거리와 같은 기록이 없습니다.');
  if (rows.length !== 1) return hold('NEARBY_HISTORY_DUPLICATE', '동일 조건은 중복 없는 한 집계행으로 입력하세요.');
  const row = rows[0];
  if (!['mock', 'observed'].includes(row.source) || !whole(row.activeUsers) || row.activeUsers === 0 ||
      !whole(row.consideringUsers) || row.consideringUsers > row.activeUsers || !whole(row.newEligibleUsers) ||
      !Number.isFinite(row.observedHours) || row.observedHours <= 0) {
    return hold('NEARBY_HISTORY_INVALID', '자료 출처, 활성 인원, 그중 대여를 검토한 인원, 신규 적격 인원과 관측 시간을 확인하세요.');
  }

  const devices = new Set(riskDeviceIds);
  const nearest = new Map();
  for (const pair of activePairs) {
    if (!pair || !textId(pair.userId) || !textId(pair.deviceId) || !nonnegative(pair.walkDistanceM)) {
      return hold('NEARBY_PAIR', '각 경로에는 임시 이용자 ID·기기 ID와 유효한 보행거리(m)가 필요합니다.');
    }
    if (!devices.has(pair.deviceId) || pair.walkDistanceM > scope.radiusM) continue;
    const previous = nearest.get(pair.userId);
    if (!previous || pair.walkDistanceM < previous.walkDistanceM ||
        (pair.walkDistanceM === previous.walkDistanceM && pair.deviceId < previous.deviceId)) {
      nearest.set(pair.userId, pair);
    }
  }

  const usersPerDevice = new Map();
  for (const { deviceId } of nearest.values()) {
    usersPerDevice.set(deviceId, (usersPerDevice.get(deviceId) ?? 0) + 1);
  }
  const p = row.consideringUsers / row.activeUsers;
  const entrantsPerHour = row.newEligibleUsers / row.observedHours;
  const usableMinutes = Math.min(windowMinutes, minutesToBandEnd);
  let fromNearby = 0;
  if (usableMinutes > 0) {
    // 같은 인원수가 연결된 기기끼리 묶으면 입력 순서가 바뀌어도 동일하게 반올림된다.
    const devicesPerGroup = new Map();
    for (const numberOfUsers of usersPerDevice.values()) {
      devicesPerGroup.set(numberOfUsers, (devicesPerGroup.get(numberOfUsers) ?? 0) + 1);
    }
    for (const numberOfUsers of [...devicesPerGroup.keys()].sort((a, b) => a - b)) {
      // 같은 기기 k명 중 적어도 1명이 검토할 확률. 개인의 검토 여부는 조건부 독립으로 가정한다.
      const atLeastOne = numberOfUsers === 1 ? p : -Math.expm1(numberOfUsers * Math.log1p(-p));
      fromNearby += devicesPerGroup.get(numberOfUsers) * atLeastOne;
    }
  }
  const fromHistory = entrantsPerHour * usableMinutes / 60;
  if (!nonnegative(entrantsPerHour) || !nonnegative(fromHistory)) {
    return hold('NEARBY_HISTORY_INVALID', '관측 시간과 신규 적격 유입 수의 단위를 확인하세요.');
  }
  // 미래 신규 후보는 남은 기기에 연결 가능하다고 가정한다. 기기 재고보다 많이 제안할 수 없다.
  const expectedOffers = Math.min(devices.size, fromNearby + fromHistory);
  return {
    status: 'READY', reason: null, source: row.source,
    radiusM: scope.radiusM, riskUnits: devices.size,
    uniqueUsers: nearest.size, occupiedDevices: usersPerDevice.size, considerationShare: p,
    expectedConsideringUsers: usableMinutes > 0 ? nearest.size * p : 0,
    fromNearby, entrantsPerHour, fromHistory, windowMinutes: usableMinutes,
    expectedOffers, count: Math.floor(expectedOffers)
  };
}

// ───────── 2부. 할인율 결정 (discount-policy.mjs) ─────────
// 단위: 원, 분, m, mm/h. 한 번의 호출은 B 한 구역 → A 한 지점의 한 차례 제안이다.
// 요금 할인은 실제 A 반납 시에만 지급하고, 서비스 이용료는 유상 캠페인 1회에 부과한다.
const RATES = Object.freeze([0, 10, 20, 30, 40, 50, 100]);
const EPSILON_WON = 1e-8;
const EPSILON_PROB = 1e-12;

const count = value => Number.isSafeInteger(value) && value >= 0;
const probability = value => nonnegative(value) && value <= 1;

function noOffer(mode, status, reason, message) {
  return {
    mode, status, reason, message,
    recommendedRatePct: status === 'NO_DISCOUNT' ? 0 : null,
    selected: null, candidates: []
  };
}

/** 한 점검 구간의 신규 제안 기회를 보수적으로 정수화한다. 확정치는 해당 시간 안에서 중복을 제거한 건수다. */
export function estimateOpportunities(input = {}) {
  const bad = reason => ({ count: null, reason });
  if (!input || !nonnegative(input.windowMinutes)) return bad('WINDOW_UNKNOWN');
  if (input.confirmedDistinctOffers != null) {
    if (!count(input.confirmedDistinctOffers)) return bad('COUNT_INVALID');
    return { count: input.windowMinutes > 0 ? input.confirmedDistinctOffers : 0,
      source: 'confirmed', windowMinutes: input.windowMinutes };
  }
  if (input.nearbyModel !== undefined) {
    const model = input.nearbyModel;
    if (!model?.scope || model.scope.regionId !== input.regionId ||
        model.scope.dayType !== input.dayType || model.scope.timeBand !== input.localTimeBand ||
        (input.forecastWeatherBand !== undefined && model.scope.weatherBand !== input.forecastWeatherBand)) {
      return bad('NEARBY_CONTEXT_MISMATCH');
    }
    const result = estimateNearbyDemand({ ...model, windowMinutes: input.windowMinutes,
      minutesToBandEnd: input.minutesToBandEnd });
    if (result.count === null) return result;
    if (input.riskUnits !== undefined && result.riskUnits !== input.riskUnits) return bad('NEARBY_STOCK_MISMATCH');
    if (input.mode === 'PILOT' && result.source !== 'observed') return bad('NEARBY_OBSERVATIONS_REQUIRED');
    return result;
  }
  const hasHistory = input.historicalSessionsPerHour != null;
  const hasNearby = input.nearbyEligibleUniqueUsers != null || input.nearbyConsiderationShare != null;
  if (!hasHistory && !hasNearby) return bad('DEMAND_MISSING');
  if (![input.regionId, input.dayType, input.localTimeBand].every(x => typeof x === 'string' && x.trim())) {
    return bad('DEMAND_CONTEXT_MISSING');
  }
  let windowMinutes = input.windowMinutes;
  let fromHistory = 0;
  if (hasHistory) {
    if (!nonnegative(input.historicalSessionsPerHour) || !nonnegative(input.minutesToBandEnd) ||
        !['future-new-only', 'all-arrivals'].includes(input.historyScope)) return bad('HISTORY_INVALID');
    windowMinutes = Math.min(windowMinutes, input.minutesToBandEnd);
    fromHistory = input.historicalSessionsPerHour * windowMinutes / 60;
  }
  // 지역·요일·시간대별 일반 도착률에 현재 이용자를 더하면 같은 대여 기회를 중복할 수 있다.
  const useNearby = hasNearby && (!hasHistory || input.historyScope === 'future-new-only');
  let fromNearby = 0;
  if (useNearby) {
    if (!count(input.nearbyEligibleUniqueUsers) || !probability(input.nearbyConsiderationShare)) return bad('NEARBY_INVALID');
    fromNearby = input.nearbyEligibleUniqueUsers * input.nearbyConsiderationShare;
  }
  const source = useNearby ? (hasHistory ? 'nearby-plus-new' : 'nearby-only') : 'history-only';
  const total = windowMinutes > 0 ? Math.floor(fromHistory + fromNearby) : 0;
  if (!count(total)) return bad('COUNT_INVALID');
  return { count: total, source, windowMinutes, fromHistory, fromNearby };
}

// 팀의 시연 조건은 평소 반납지 = 목적지, 주차 시간 = 0분이다.
export const completionMinutes = s => s.accessMinutes + s.rideMinutes + s.walkAfterMinutes + s.bufferMinutes;
export const walkMinutesAtDemoPace = meters => Math.ceil(meters / 95);

// 이전 입력에 추가 보행거리만 저장된 경우도 지원한다. 두 값이 있으면 A→목적지 실거리를 쓴다.
export function returnWalkMeters(site) {
  return site?.walkFromSafeToDestinationM !== undefined ? site.walkFromSafeToDestinationM : site?.extraWalkM;
}

const earliestDeadline = input => Math.min(input.forecast.minutesToRain,
  input.forecast.minutesToRestriction ?? Infinity, input.capacity?.minutesToDispatch ?? Infinity);

export function hasKnownSafetyHazard(input) {
  return input?.forecast?.rainingNow === true || input?.forecast?.restricted === true ||
    input?.site?.routeSafe === false || input?.site?.safeReturnOutsideRisk === false;
}

function checkSafetyAndScope(input, walkM) {
  const { mode, forecast: f = {}, site: s = {} } = input;
  const stop = (code, message) => noOffer(mode, 'STOP', code, message);
  const hold = (code, message) => noOffer(mode, 'HOLD', code, message);
  const off = (code, message) => noOffer(mode, 'NO_DISCOUNT', code, message);
  if (f.fresh !== true) return hold('FORECAST_STALE', '현재 유효한 예보를 확인해야 합니다.');
  if ([f.rainingNow, f.restricted, s.routeSafe, s.safeReturnOutsideRisk,
       s.originAtRisk, s.returnAllowed].some(value => typeof value !== 'boolean')) {
    return hold('SAFETY_UNKNOWN', '강우·통제, 위험구역, 경로 또는 반납 허용 여부가 확인되지 않았습니다.');
  }
  if (!s.originAtRisk || !s.returnAllowed) {
    return off('SITE_INELIGIBLE', '출발지가 위험 대상이 아니거나 해당 지점에 반납이 허용되지 않습니다.');
  }
  if (!Number.isFinite(f.minutesToRain) ||
      ![s.accessMinutes, s.rideMinutes, s.walkAfterMinutes, s.bufferMinutes].every(nonnegative)) {
    return hold('TIMING_UNKNOWN', '예보까지 남은 시간 및 기기 접근·주행·도보·안전 여유 시간이 필요합니다.');
  }
  if ([f.minutesToRestriction, input.capacity?.minutesToDispatch].some(t => t !== undefined && !nonnegative(t))) {
    return hold('DEADLINE_INVALID', '예정된 통제·수거 마감은 0 이상인 남은 분으로 입력해야 합니다.');
  }
  if (earliestDeadline(input) <= completionMinutes(s)) {
    return stop('NOT_ENOUGH_TIME', '강우·예정 통제·수거 중 가장 이른 시각 전에 이동을 마칠 여유가 없습니다.');
  }
  if (f.minutesToRain > 300) {
    return hold('FORECAST_WINDOW', '현재 설문이 다루는 범위는 비가 오기 전 5시간 이내입니다.');
  }
  if (f.triggerMode === 'local-threshold') {
    if (!nonnegative(f.peakRainMmPerHour) || !Number.isFinite(f.localTriggerMmPerHour) ||
        f.localTriggerMmPerHour <= 0) {
      return hold('RAIN_DATA_MISSING', '같은 권역·시간 기준의 예보 강수량과 운영 임계값이 필요합니다.');
    }
    if (f.peakRainMmPerHour < f.localTriggerMmPerHour) {
      return off('BELOW_LOCAL_TRIGGER', '해당 권역의 운영 개시 기준에 이르지 않았습니다.');
    }
  } else if (f.triggerMode === 'operator-approved') {
    if (typeof f.operatorApproved !== 'boolean') return hold('TRIGGER_UNKNOWN', '운영사의 캠페인 개시 판단을 확인해야 합니다.');
    if (!f.operatorApproved) return off('TRIGGER_OFF', '운영사가 이 권역에 할인 캠페인을 열지 않았습니다.');
  } else {
    return hold('TRIGGER_UNKNOWN', '권역별 강수 기준 또는 운영사의 예보 검토 결과가 필요합니다.');
  }
  if (!nonnegative(walkM)) {
    return hold('WALK_DATA_MISSING', '안전 반납지에서 목적지까지의 보행망 거리가 필요합니다.');
  }
  if (walkM <= 0 || walkM > 500) {
    return hold('WALK_OUTSIDE_MODEL', '이 모형은 목적지까지 추가로 걸어야 하는 거리가 0m 초과 500m 이하일 때 적용합니다.');
  }
  if (![s.rideDistanceM, s.usualRideDistanceM].every(value => Number.isFinite(value) && value > 0) ||
      !nonnegative(s.maxComparableRideDiffM)) {
    return hold('RIDE_ROUTE_UNKNOWN', 'B에서 A와 평소 반납지까지의 합법 주행망 거리와 비교 가능한 주행 차이를 확인해야 합니다.');
  }
  if (Math.abs(s.rideDistanceM - s.usualRideDistanceM) > s.maxComparableRideDiffM) {
    return hold('RIDE_DIFFERENCE', '평소 주행과의 차이가 커서 도보 거리만으로 같은 선택률을 적용할 수 없습니다.');
  }
  return null;
}

// 이항분포의 최빈값을 기준으로 상대 확률을 양쪽으로 전개한다.
// 각 결과에서 예정 차량의 남은 적재 공간을 먼저 배정하고 추가 배차 횟수를 센다.
function expectedDispatches(n, m, p, truckCapacity, scheduledSpareUnits) {
  const tripsAt = moved => Math.ceil(Math.max(0, n - moved - scheduledSpareUnits) / truckCapacity);
  if (p === 0 || m === 0) return tripsAt(0);
  if (p === 1) return tripsAt(m);
  const center = Math.min(m, Math.floor((m + 1) * p));
  let mass = 1;
  let weightedTrips = tripsAt(center);
  let weight = 1;
  for (let x = center; x > 0; x--) {
    weight *= (x * (1 - p)) / ((m - x + 1) * p);
    if (weight === 0) break;
    mass += weight;
    weightedTrips += weight * tripsAt(x - 1);
  }
  weight = 1;
  for (let x = center; x < m; x++) {
    weight *= ((m - x) * p) / ((x + 1) * (1 - p));
    if (weight === 0) break;
    mass += weight;
    weightedTrips += weight * tripsAt(x + 1);
  }
  return weightedTrips / mass;
}

// 양의 추가 이탈이 있는 할인안에서 운영사 순편익이 양수가 되는 최소 배차비(정수 원).
// 다른 할인율보다 유리해지거나 서비스 원가까지 회수한다는 기준은 아니다.
function minimumDispatchCost(gainWithoutDispatch, avoidedDispatches) {
  if (gainWithoutDispatch > EPSILON_WON) return 0;
  if (avoidedDispatches <= 0) return null;
  const firstWon = Math.floor((EPSILON_WON - gainWithoutDispatch) / avoidedDispatches) + 1;
  return Number.isSafeInteger(firstWon) ? firstWon : null;
}

/** 승인된 안전 반납지는 수용 한도가 없다고 가정한다. 입력과 현장 상태는 변경하지 않는다. */
export function evaluateDiscountPolicy(input = {}) {
  const mode = ['DEMO', 'PILOT'].includes(input?.mode) ? input.mode : null;
  if (hasKnownSafetyHazard(input)) {
    return noOffer(mode, 'STOP', 'UNSAFE', '강우·통제 또는 이동 경로·반납지 위험이 확인되어 할인 안내를 중단합니다.');
  }
  if (mode === null) {
    return noOffer(null, 'HOLD', 'MODE_UNKNOWN', '시연(DEMO) 또는 실증(PILOT) 모드를 명시해야 합니다.');
  }
  const hold = (code, message) => noOffer(mode, 'HOLD', code, message);
  if (!input.forecast || !input.site) return hold('SAFETY_UNKNOWN', '예보와 위치·경로 정보가 필요합니다.');
  const walkM = returnWalkMeters(input.site);
  const blocked = checkSafetyAndScope(input, walkM);
  if (blocked) return blocked;

  const { capacity = {}, costs = {}, response = {}, rideEconomics } = input;
  if (!count(capacity?.riskUnits)) {
    return hold('CAPACITY_UNKNOWN', '위험구역에 남은 대상 기기 수를 확인해야 합니다.');
  }
  const n = capacity.riskUnits;
  if (n === 0) {
    return noOffer(mode, 'NO_DISCOUNT', 'NO_CAPACITY', '위험구역에 제안할 기기가 없습니다.');
  }
  if (!Number.isFinite(capacity.reviewIntervalMinutes) || capacity.reviewIntervalMinutes <= 0) {
    return hold('WINDOW_UNKNOWN', '다음번 정책을 재산정하기까지의 시간이 필요합니다.');
  }
  const deadlineMinutes = earliestDeadline(input);
  const windowMinutes = Math.min(capacity.reviewIntervalMinutes, deadlineMinutes - completionMinutes(input.site));
  const opportunities = estimateOpportunities({
    ...input.demand, windowMinutes, riskUnits: n, mode, forecastWeatherBand: input.forecast.demandWeatherBand,
    confirmedDistinctOffers: capacity.distinctOffers
  });
  if (opportunities.count === null) {
    return hold(opportunities.reason, opportunities.message ?? '해당 권역·시간·예보 조건의 수요 자료와 위험 기기 수를 확인하세요.');
  }
  const m = Math.min(n, opportunities.count);
  if (m === 0) return { ...noOffer(mode, 'NO_DISCOUNT', 'NO_CAPACITY', '이번 구간의 추정 제안 수가 1건 미만입니다.'),
    distinctOffers: 0, opportunities };
  if (!costs || ![costs.fareWon, costs.dispatchWon, costs.collectionPerUnitWon, costs.operatorExtraWon,
                   costs.serviceFeeWon, costs.serviceVariableWon, costs.truckCapacity].every(count) ||
      costs.truckCapacity === 0 || costs.fareWon === 0) {
    return hold('COSTS_UNKNOWN', '정상 요금·배차 용량과 운영사·서비스 양측의 비용이 필요합니다.');
  }
  if ((mode === 'PILOT' || costs.scheduledSpareUnits !== undefined) && !count(costs.scheduledSpareUnits)) {
    return hold('SPARE_CAPACITY_UNKNOWN', '이 권역의 수거 마감 전에 예정 차량이 추가로 실을 수 있는 대수를 확인해야 합니다.');
  }
  const scheduledSpareUnits = costs.scheduledSpareUnits ?? 0;
  const walkBucketM = walkM <= 300 ? 300 : 500;
  if (!response || !['mock', 'survey', 'observed'].includes(response.source) ||
      (mode === 'PILOT' && response.source !== 'observed')) {
    return hold('RESPONSE_SOURCE', '실증 계산에는 같은 대상의 할인율별 실제 반납 기록이 필요합니다. 설문 의향은 시연에서 비교할 수 있습니다.');
  }
  const pReturn = response.byExtraWalkM?.[walkBucketM];
  if (!pReturn || !probability(pReturn[0])) {
    return hold('CONTROL_MISSING', walkBucketM === 500
      ? '500m 설문에는 무할인 대조가 없습니다. 동일 조건의 별도 무할인 선택률을 입력해야 합니다.'
      : '같은 도보 조건의 무할인 A 반납 확률이 필요합니다.');
  }
  if (!RATES.every(rate => probability(pReturn[rate]))) {
    return hold('RESPONSE_MISSING', '해당 도보 구간에서 할인율별 A 반납 확률이 모두 필요합니다.');
  }
  if (walkBucketM === 500 && response.source === 'survey' &&
      !['observed', 'mock'].includes(response.controlSourceByExtraWalkM?.[500])) {
    return hold('CONTROL_SOURCE_MISSING', '500m 설문에는 무할인 보기가 없습니다. 별도 대조군 또는 시연임을 표시한 가정값이 필요합니다.');
  }
  // 다른 안전 반납지는 지정지 A와 배타적으로 집계한다. 무할인 자연 이동이 A로 바뀌어도 수거는 줄지 않는다.
  const otherByDistance = response.otherSafeByExtraWalkM;
  const other = otherByDistance?.[walkBucketM];
  if (other == null && (mode === 'PILOT' || otherByDistance !== undefined)) {
    return hold('OTHER_SAFE_MISSING', 'A 이외의 안전지에 반납해 수거 대상에서 빠진 비율을 같은 조건에서 확인해야 합니다.');
  }
  if (other != null && !RATES.every(rate => probability(other[rate]) &&
      pReturn[rate] + other[rate] <= 1 + EPSILON_PROB)) {
    return hold('EXIT_SHARES_INVALID', '지정지와 기타 안전지의 반납 확률을 같은 분모로 집계하고 합이 1 이하인지 확인해야 합니다.');
  }
  const exitShare = rate => Math.min(1, pReturn[rate] + (other?.[rate] ?? 0));
  // 실측된 전체 승차율(A+일반)과 같은 모집단의 정상 운행 1회 기여이익이 함께 있을 때만 추가한다.
  // rideEconomics.rideShareByRate는 이번 후보의 도보 구간·시간·노출 집단에 맞는 자료다.
  if (rideEconomics != null && (rideEconomics.source !== 'observed' ||
      !nonnegative(rideEconomics.marginPerRideWon) ||
      !RATES.every(rate => probability(rideEconomics.rideShareByRate?.[rate]) &&
        rideEconomics.rideShareByRate[rate] + EPSILON_PROB >= exitShare(rate)))) {
    return hold('RIDE_MARGIN_INVALID', '전체 승차율을 반영하려면 같은 대상의 관측치와 승차당 기여이익이 필요합니다.');
  }

  const baselineExitShare = exitShare(0);
  const baselineDispatches = expectedDispatches(n, m, baselineExitShare, costs.truckCapacity, scheduledSpareUnits);
  const baselineCollection = baselineDispatches * costs.dispatchWon + (n - m * baselineExitShare) * costs.collectionPerUnitWon;
  const candidates = RATES.map(ratePct => {
    const paid = ratePct > 0;
    const p = pReturn[ratePct];
    const pExit = exitShare(ratePct);
    const discountWon = Math.round(costs.fareWon * ratePct / 100);
    const expectedReturns = m * p;
    const expectedExits = m * pExit;
    const additionalExits = m * (pExit - baselineExitShare);
    const expectedPayoutWon = expectedReturns * discountWon;
    const expectedExtraDispatches = expectedDispatches(n, m, pExit, costs.truckCapacity, scheduledSpareUnits);
    const avoidedExtraDispatches = baselineDispatches - expectedExtraDispatches;
    const expectedDispatchCostWon = expectedExtraDispatches * costs.dispatchWon;
    const expectedHandlingCostWon = (n - expectedExits) * costs.collectionPerUnitWon;
    const expectedCollectionWon = expectedDispatchCostWon + expectedHandlingCostWon;
    const rideMarginChangeWon = rideEconomics
      ? m * (rideEconomics.rideShareByRate[ratePct] - rideEconomics.rideShareByRate[0]) * rideEconomics.marginPerRideWon
      : 0;
    const serviceFeeWon = paid ? costs.serviceFeeWon : 0;
    const operatorExtraWon = paid ? costs.operatorExtraWon : 0;
    const netWithoutExtraDispatchWon = additionalExits * costs.collectionPerUnitWon - expectedPayoutWon +
      rideMarginChangeWon - operatorExtraWon - serviceFeeWon;
    const operatorNetWon = netWithoutExtraDispatchWon + avoidedExtraDispatches * costs.dispatchWon;
    const minimumDispatchWonForOperatorGain = paid && pExit > baselineExitShare + EPSILON_PROB
      ? minimumDispatchCost(netWithoutExtraDispatchWon, avoidedExtraDispatches) : null;
    const serviceContributionWon = paid ? serviceFeeWon - costs.serviceVariableWon : 0;
    return {
      ratePct, discountWon, fareAfterDiscountWon: costs.fareWon - discountWon,
      pReturn: p, pOtherSafe: other?.[ratePct] ?? 0, pExit, expectedReturns, additionalReturns: expectedReturns - m * pReturn[0],
      expectedExits, additionalExits, expectedRemaining: n - expectedExits, expectedCollectionWon, expectedPayoutWon,
      expectedDispatchCostWon, expectedHandlingCostWon,
      expectedExtraDispatches, avoidedExtraDispatches, netWithoutExtraDispatchWon, minimumDispatchWonForOperatorGain,
      rideMarginChangeWon, operatorExtraWon, serviceFeeWon, operatorNetWon, serviceContributionWon,
      eligiblePaidOffer: paid && pExit > baselineExitShare + EPSILON_PROB &&
        operatorNetWon > EPSILON_WON && serviceContributionWon > EPSILON_WON
    };
  });
  // 할인율 오름차순으로 확인하므로 동률이면 먼저 나온 낮은 할인율을 유지한다.
  let selected = candidates[0];
  for (const candidate of candidates) {
    if (candidate.eligiblePaidOffer && candidate.operatorNetWon > selected.operatorNetWon + EPSILON_WON) {
      selected = candidate;
    }
  }
  const paid = selected.ratePct !== 0;
  return {
    mode, status: paid ? 'OFFER' : 'NO_DISCOUNT',
    reason: paid ? 'BOTH_BENEFIT' : 'NO_JOINT_GAIN',
    message: paid ? '위험구역 이탈이 늘고 양측에 기대 이익이 남는 후보 중 운영사 순편익이 가장 큽니다.' : '위험구역 이탈을 늘리면서 양측 모두에 기대 이익이 남는 유상 제안이 없습니다.',
    recommendedRatePct: selected.ratePct, extraWalkM: walkM, walkBucketM, deadlineMinutes,
    distinctOffers: m, opportunities, responseSource: response.source,
    otherSafeSource: other == null ? 'assumed-zero' : 'provided',
    rideMarginSource: rideEconomics ? 'observed' : 'assumed-zero',
    baselineCollectionWon: baselineCollection, baselineExpectedExtraDispatches: baselineDispatches, scheduledSpareUnits,
    collectionInputs: {
      riskUnits: n, distinctOffers: m, scheduledSpareUnits, truckCapacity: costs.truckCapacity,
      dispatchWon: costs.dispatchWon, collectionPerUnitWon: costs.collectionPerUnitWon
    },
    selected, candidates
  };
}

/** 실행 예: evaluateDiscountPolicy(makeDemoInput()). 모든 수치와 지점 상태는 시연용 가정이다. */
export function makeDemoInput() {
  return {
    mode: 'DEMO',
    forecast: {
      fresh: true, rainingNow: false, restricted: false, minutesToRain: 60,
      triggerMode: 'local-threshold', peakRainMmPerHour: 25, localTriggerMmPerHour: 20
    },
    site: {
      originAtRisk: true, safeReturnOutsideRisk: true, returnAllowed: true, routeSafe: true,
      rideDistanceM: 1200, usualRideDistanceM: 1200, maxComparableRideDiffM: 200,
      accessMinutes: 3, rideMinutes: 8, parkMinutes: 0, walkAfterMinutes: walkMinutesAtDemoPace(300), bufferMinutes: 10,
      walkFromSafeToDestinationM: 300, walkFromUsualToDestinationM: 0, extraWalkM: 300
    },
    capacity: { riskUnits: 6, reviewIntervalMinutes: 30 },
    demand: {
      regionId: 'B-시연', dayType: '평일', localTimeBand: '17:00~18:00', minutesToBandEnd: 60,
      nearbyEligibleUniqueUsers: 4, nearbyConsiderationShare: 0.5, historicalSessionsPerHour: 4,
      historyScope: 'future-new-only'
    },
    costs: {
      fareWon: 2000, truckCapacity: 4, dispatchWon: 6000, collectionPerUnitWon: 200, scheduledSpareUnits: 0,
      operatorExtraWon: 0, serviceFeeWon: 600, serviceVariableWon: 200
    },
    response: {
      source: 'mock',
      byExtraWalkM: {
        300: { 0: 0.05, 10: 0.10, 20: 0.15, 30: 0.40, 40: 0.45, 50: 0.50, 100: 0.55 },
        // Q11에는 0% 보기가 없다. 이 행의 0% 값까지 모두 가정한 시연 전용 예시다.
        500: { 0: 0.02, 10: 0.04, 20: 0.08, 30: 0.15, 40: 0.22, 50: 0.40, 100: 0.45 }
      }
    }
  };
}
