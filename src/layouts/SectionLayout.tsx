import { Outlet } from 'react-router'
import './user-layout.css'

export function SectionLayout() {
  return <div className="sr-user-shell"><Outlet /></div>
}
