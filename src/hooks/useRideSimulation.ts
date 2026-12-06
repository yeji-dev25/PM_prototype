import { useEffect, useRef, useState } from 'react'
import { usePrototypeStore } from '../stores/usePrototypeStore'
import type { ActiveRide, Coordinates } from '../types/domain'
import { interpolatePosition } from '../utils/geo'

type Movement =
  | { kind: 'safe'; position: Coordinates; zoneName: string }
  | { kind: 'general'; position: Coordinates }

const MOVE_STEPS = 12
const STEP_INTERVAL_MS = 140

export function useRideSimulation(rideId: ActiveRide['id']) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const running = useRef<AbortController | null>(null)
  const [movement, setMovement] = useState<Movement | null>(null)
  const [movementError, setMovementError] = useState('')

  useEffect(() => {
    function cancelMovement() {
      running.current?.abort()
      running.current = null
      if (timer.current !== null) clearTimeout(timer.current)
      timer.current = null
    }

    const unsubscribe = usePrototypeStore.subscribe(({ simulation }) => {
      if (simulation.phase === 'DANGER' && running.current) {
        cancelMovement()
        setMovement(null)
        setMovementError('')
      }
    })

    return () => {
      unsubscribe()
      cancelMovement()
    }
  }, [])

  function move(target: Movement) {
    if (running.current) return
    const initial = usePrototypeStore.getState()
    const origin = initial.devices.find(({ id }) => id === initial.currentRide?.deviceId)?.position
    if (initial.currentRide?.id !== rideId || !origin || initial.simulation.phase === 'DANGER') return

    const controller = new AbortController()
    running.current = controller
    setMovementError('')
    setMovement(target)

    function scheduleStep(from: Coordinates, step: number) {
      timer.current = setTimeout(async () => {
        const position = step === MOVE_STEPS
          ? target.position
          : interpolatePosition(from, target.position, step / MOVE_STEPS)
        const result = await initial.updateRidePosition(rideId, position, target, controller.signal)
        if (controller.signal.aborted) return

        if (result === 'updated' && step < MOVE_STEPS) {
          scheduleStep(from, step + 1)
          return
        }

        running.current = null
        timer.current = null
        setMovement(null)
        if (result === 'blocked') {
          setMovementError('반납 구역 상태가 바뀌어 이동을 멈췄습니다. 이동 위치를 다시 선택해 주세요.')
        }
      }, STEP_INTERVAL_MS)
    }

    scheduleStep(origin, 1)
  }

  return { movement, movementError, move }
}
