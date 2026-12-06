import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'

type Tone = 'primary' | 'safe' | 'danger' | 'warning' | 'info' | 'neutral'

export function Glyph({ name, className = '' }: { name: string; className?: string }) {
  return <span className={'sr-glyph ' + className} aria-hidden="true">{name}</span>
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className={compact ? 'sr-brand sr-brand--compact' : 'sr-brand'}>
      <span className="sr-brand-icon"><Glyph name="electric_scooter" /></span>
      <span><strong>SafeRide</strong>{!compact && <small>침수 예방 관제</small>}</span>
    </Link>
  )
}

export function AdminModeSwitcher() {
  return (
    <nav className="sr-mode" aria-label="화면 모드 전환">
      <Link to="/user/map">사용자</Link>
      <Link to="/admin/dashboard" aria-current="true">관리자</Link>
    </nav>
  )
}

export function Badge({ children, tone = 'neutral', icon }: { children: ReactNode; tone?: Tone; icon?: string }) {
  return (
    <span className={'sr-badge sr-badge--' + tone}>
      {icon && <Glyph name={icon} />}{children}
    </span>
  )
}

export function ActionButton({
  children, icon, variant = 'primary', className = '', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: string; variant?: 'primary' | 'soft' | 'outline' }) {
  return (
    <button type="button" className={'sr-action sr-action--' + variant + ' ' + className} {...props}>
      {icon && <Glyph name={icon} />}{children}
    </button>
  )
}

export function ActionLink({
  children, to, icon, variant = 'primary', className = '', newTab = false,
}: { children: ReactNode; to: string; icon?: string; variant?: 'primary' | 'soft' | 'outline'; className?: string; newTab?: boolean }) {
  return (
    <Link
      to={to}
      className={'sr-action sr-action--' + variant + ' ' + className}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener' : undefined}
    >
      {icon && <Glyph name={icon} />}{children}
    </Link>
  )
}

export function DemoStrip({
  step, description, children,
}: { step: 1 | 2 | 3 | 4 | 5; description: string; children?: ReactNode }) {
  return (
    <div className="sr-demo" role="group" aria-label="발표 시연 단계">
      <span className="sr-demo-step"><Glyph name="play_circle" />시연 {step}/5</span>
      <span className="sr-demo-description">{description}</span>
      {children && <div className="sr-demo-action">{children}</div>}
    </div>
  )
}
