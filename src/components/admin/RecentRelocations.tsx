import type { CompletedRide } from '../../types/domain'
import { formatWon } from '../../utils/fare'

const dateTime = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Seoul',
})

export function RecentRelocations({ rides }: { rides: CompletedRide[] }) {
  return (
    <section aria-labelledby="admin-recent-title" className="admin-panel">
      <h2 id="admin-recent-title">최근 재배치 내역</h2>
      {rides.length === 0 ? (
        <p className="admin-empty">아직 안전 재배치 성공 기록이 없습니다.</p>
      ) : (
        <div className="admin-table-scroll" role="region" aria-label="최근 재배치 내역 표" tabIndex={0}>
          <table className="admin-table" aria-labelledby="admin-recent-title">
            <thead>
              <tr>
                <th scope="col">기기 ID</th>
                <th scope="col">재배치 완료 시간</th>
                <th scope="col">적용 할인율</th>
                <th scope="col">지급 할인 금액</th>
              </tr>
            </thead>
            <tbody>
              {rides.map((ride) => (
                <tr key={ride.id}>
                  <th scope="row">{ride.deviceId}</th>
                  <td><time dateTime={ride.endedAt}>{dateTime.format(new Date(ride.endedAt))}</time></td>
                  <td>{ride.appliedDiscountRate ?? 0}%</td>
                  <td>{formatWon(ride.discountAmountWon)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
