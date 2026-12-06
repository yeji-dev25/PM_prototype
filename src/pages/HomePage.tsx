import { useState } from 'react'
import { ActionButton, ActionLink, Brand, Glyph } from '../components/common/SafeRide'
import { usePrototypeStore } from '../stores/usePrototypeStore'

export function HomePage() {
  const reset = usePrototypeStore((state) => state.reset)
  const [hasReset, setHasReset] = useState(false)

  return (
    <section className="sr-home">
      <Brand compact />
      <div className="sr-home-card">
        <span className="sr-home-icon"><Glyph name="shield" /></span>
        <h1>침수 예방 공유 PM 시연</h1>
        <p className="sr-muted-text">사용자 지도에서 공유 PM을 찾아 안전 반납을 체험하세요.</p>
        <ActionLink className="sr-action--full" to="/user/map" icon="map">사용자 화면</ActionLink>
        <ActionButton variant="soft" onClick={async () => {
          await reset()
          setHasReset(true)
        }}>시연 데이터 초기화</ActionButton>
        {hasReset && <p role="status" className="sr-muted-text">초기 목 데이터로 복원했습니다.</p>}
      </div>
    </section>
  )
}
