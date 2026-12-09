import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/format'
import type { PostStatus, PostType, ResponseStatus } from '@/lib/types'
import { postStatusLabel, postTypeLabel, responseStatusLabel } from '@/lib/format'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md'

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'border-ink bg-accent text-ink hard-shadow hover:bg-accent-deep active:translate-y-px disabled:shadow-none',
  secondary: 'border-ink bg-paper-light text-ink hover:bg-paper-deep',
  ghost: 'border-transparent text-ink hover:bg-paper-deep',
  danger: 'border-ink bg-danger text-paper hover:bg-[#7f241e]',
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-3 text-[12px]',
  md: 'min-h-11 px-4 text-[13px]',
}

const baseButton =
  'inline-flex items-center justify-center gap-2 rounded-[3px] border-2 font-semibold uppercase tracking-[0.04em] transition-colors disabled:cursor-not-allowed disabled:opacity-50'

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ComponentProps<'button'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(baseButton, buttonVariants[variant], buttonSizes[size], className)}
    >
      {loading && <Spinner className="h-4 w-4 border-2" />}
      {children}
    </button>
  )
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  className,
  children,
  to,
  state,
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
  to: string
  state?: unknown
}) {
  return (
    <Link
      to={to}
      state={state}
      className={cn(baseButton, buttonVariants[variant], buttonSizes[size], className)}
    >
      {children}
    </Link>
  )
}

const fieldBase =
  'w-full rounded-[3px] border-2 border-ink/40 bg-paper-light px-3 py-2 text-[15px] text-ink placeholder:text-ink/40 transition-colors focus:border-ink'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input {...props} className={cn(fieldBase, 'min-h-11', className)} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea {...props} className={cn(fieldBase, 'min-h-24', className)} />
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <select {...props} className={cn(fieldBase, 'min-h-11 pr-8', className)}>
      {children}
    </select>
  )
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="label-mono block text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs leading-relaxed text-ink/70">{hint}</p>}
      {error && (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'teal' | 'amber' | 'rose' | 'slate'
  className?: string
}) {
  const tones = {
    neutral: 'border-ink/30 bg-transparent text-ink',
    teal: 'border-ink bg-accent text-ink',
    amber: 'border-ink bg-paper-deep text-ink',
    rose: 'border-danger bg-paper-light text-danger',
    slate: 'border-ink bg-ink text-paper',
  }
  return <span className={cn('stamp', tones[tone], className)}>{children}</span>
}

export function TypeBadge({ type }: { type: PostType }) {
  return <Badge tone={type === 'FOUND' ? 'slate' : 'teal'}>{postTypeLabel[type]}</Badge>
}

export function StatusBadge({ status }: { status: PostStatus }) {
  if (status === 'OPEN') return <Badge tone="teal">{postStatusLabel[status]}</Badge>
  if (status === 'RESERVED') return <Badge tone="amber">{postStatusLabel[status]}</Badge>
  if (status === 'REMOVED') return <Badge tone="rose">{postStatusLabel[status]}</Badge>
  if (status === 'RESOLVED')
    return <Badge className="border-success text-success" tone="neutral">{postStatusLabel[status]}</Badge>
  return <Badge tone="neutral">{postStatusLabel[status]}</Badge>
}

export function ResponseStatusBadge({ status }: { status: ResponseStatus }) {
  if (status === 'ACCEPTED') return <Badge tone="teal">{responseStatusLabel[status]}</Badge>
  if (status === 'PENDING') return <Badge tone="amber">{responseStatusLabel[status]}</Badge>
  if (status === 'REJECTED') return <Badge tone="rose">{responseStatusLabel[status]}</Badge>
  if (status === 'COMPLETED')
    return <Badge className="border-success text-success" tone="neutral">{responseStatusLabel[status]}</Badge>
  return <Badge tone="neutral">{responseStatusLabel[status]}</Badge>
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-[3px] border border-ink/15 bg-paper-light', className)}>
      {children}
    </div>
  )
}

export function Alert({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'success' | 'info'
  children: ReactNode
}) {
  const tones = {
    error: { box: 'border-danger/60 bg-paper-light', label: 'text-danger', text: 'Kesalahan' },
    success: { box: 'border-success/60 bg-paper-light', label: 'text-success', text: 'Berhasil' },
    info: { box: 'border-ink/25 bg-paper-deep', label: 'text-ink/70', text: 'Catatan' },
  }
  const active = tones[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-3 border-l-4 px-3 py-2 text-sm', active.box)}
    >
      <span className={cn('label-mono shrink-0 pt-0.5', active.label)}>{active.text}</span>
      <div className="text-ink">{children}</div>
    </div>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-label="Memuat"
      role="status"
      className={cn(
        'inline-block animate-spin border-2 border-ink border-t-transparent',
        className ?? 'h-5 w-5',
      )}
    />
  )
}

export function EmptyState({
  title,
  description,
  action,
  kicker = 'Kosong',
}: {
  title: string
  description?: string
  action?: ReactNode
  kicker?: string
}) {
  return (
    <div className="rounded-[3px] border border-dashed border-ink/30 bg-paper-light px-6 py-12">
      <p className="label-mono">{kicker}</p>
      <h3 className="mt-2 text-lg font-bold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-prose text-sm leading-relaxed text-ink/70">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  action,
  kicker,
}: {
  title: string
  description?: string
  action?: ReactNode
  kicker?: string
}) {
  return (
    <div className="mb-6 border-b border-dashed border-ink/25 pb-5">
      {kicker && <p className="label-mono mb-2">{kicker}</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/70">{description}</p>
          )}
        </div>
        {action}
      </div>
    </div>
  )
}