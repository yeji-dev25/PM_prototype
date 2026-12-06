import type { ReactNode } from 'react'
import { Brand } from '../common/SafeRide'

export function UserHeader({ leading, children }: { leading?: ReactNode; children?: ReactNode }) {
  return (
    <header className="sr-user-header">
      <div className="sr-user-topbar">
        {leading ?? <Brand compact />}
      </div>
      {children}
    </header>
  )
}
