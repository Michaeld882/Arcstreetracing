import { ArrowLeft, Coins as CoinsIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function ArcMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  const id = `arcg-${size}`
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="6" y1="6" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8fd0ff" />
          <stop offset="1" stopColor="#2f6bff" />
        </linearGradient>
      </defs>
      <path d="M7 31 C 9 17, 17 9, 24 9 C 31 9, 39 17, 41 31" stroke={`url(#${id})`} strokeWidth="7" strokeLinecap="round" />
      <circle cx="24" cy="35" r="4.6" fill={`url(#${id})`} />
    </svg>
  )
}

/** USDC-style coin icon for the UI. In-game collectible art only. */
export function UsdcCoin({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="#2775ca" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.95" />
      <path d="M17 23 A 21 21 0 0 0 17 41" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M47 23 A 21 21 0 0 1 47 41" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
      <text x="32" y="43" textAnchor="middle" fontSize="32" fontWeight="900" fill="#fff" fontFamily="Space Grotesk, Arial, sans-serif">
        $
      </text>
    </svg>
  )
}

export function Slider({
  value,
  min,
  max,
  step,
  onChange,
  label,
  disabled,
}: {
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  label: string
  disabled?: boolean
}) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-8 w-full min-w-[150px] cursor-pointer accent-[#8b6cff] disabled:opacity-40"
    />
  )
}

export function BuiltOnArc({ className = '' }: { className?: string }) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 py-1 pl-1.5 pr-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/85 backdrop-blur ${className}`}
    >
      <ArcMark size={18} />
      Built on Arc
    </div>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'glass' | 'ghost' | 'danger'
  size?: 'md' | 'lg'
  icon?: ReactNode
}

export function Btn({ variant = 'glass', size = 'md', icon, className = '', children, ...rest }: BtnProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-2xl font-display font-semibold tracking-tight transition active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arc-300'
  const sizes = size === 'lg' ? 'min-h-[56px] px-6 text-xl' : 'min-h-[46px] px-4 text-[15px]'
  const variants = {
    primary:
      'bg-gradient-to-b from-[#8b6cff] to-[#2f6bff] text-white shadow-[0_8px_24px_rgba(110,90,255,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]',
    glass: 'glass text-white hover:bg-white/10',
    ghost: 'text-white/80 hover:bg-white/10',
    danger: 'bg-white/10 text-white border border-white/20 hover:bg-white/15',
  }[variant]
  return (
    <button className={`${base} ${sizes} ${variants} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  )
}

export function CoinChip({ value }: { value: number }) {
  return (
    <div className="glass inline-flex items-center gap-2 rounded-full py-1.5 pl-2.5 pr-3.5 text-sm font-semibold tabular-nums">
      <CoinsIcon size={16} className="text-amber-300" />
      {value.toLocaleString()}
      <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-white/55">Credits</span>
    </div>
  )
}

export function TopBar({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <div className="pointer-events-auto flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onBack}
          aria-label="Back"
          className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="truncate font-display text-2xl font-bold tracking-[-0.02em]">{title}</h2>
      </div>
      {right}
    </div>
  )
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`glass pointer-events-auto rounded-3xl p-4 ${className}`}>{children}</div>
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="inline-flex rounded-xl bg-white/10 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-[36px] rounded-lg px-4 text-sm font-semibold transition ${
            value === o.value ? 'bg-white text-arc-900 shadow' : 'text-white/75 hover:text-white'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
