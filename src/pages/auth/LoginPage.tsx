import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Field, Input } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { signIn, fetchMyRole, roleHome } from '@/features/auth/auth-actions'
import { errorMessage } from '@/lib/format'
import { loginSchema, type LoginValues } from '@/lib/validation/schemas'

const DEMO_PASSWORD = 'Password123!'

const demoAccounts = [
  { label: 'Member', email: 'ayu@temukembali.test', note: 'Pemilik & responder' },
  { label: 'Moderator', email: 'citra@temukembali.test', note: 'Antrean report' },
  { label: 'Admin pos', email: 'poslf@temukembali.test', note: 'Pos Lost & Found' },
]

export function LoginPage() {
  const { session, loading, profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  useEffect(() => {
    if (loading || !session) return
    if (profile?.id !== session.user.id) return
    navigate(from ?? roleHome(profile.role), { replace: true })
  }, [loading, session, profile, from, navigate])

  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:grid-cols-[1fr_1fr] md:items-start">
      <div className="hidden md:block">
        <p className="label-mono">Akses member</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight text-ink">
          Masuk untuk
          <br />
          mencatat dan mengklaim.
        </h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink/70">
          Guest tetap bisa mencari dan membaca daftar. Akun diperlukan untuk membuat catatan atau
          mengirim bukti kepemilikan.
        </p>
        <dl className="mt-6 space-y-3 border-t-2 border-ink pt-4">
          <div>
            <dt className="label-mono">Bukti klaim</dt>
            <dd className="text-sm text-ink/70">Hanya terbaca pemilik catatan dan moderator.</dd>
          </div>
          <div>
            <dt className="label-mono">Satu klaim aktif</dt>
            <dd className="text-sm text-ink/70">Satu response aktif per catatan per pengguna.</dd>
          </div>
        </dl>
      </div>

      <div className="border-2 border-ink bg-paper-light p-5 sm:p-6">
        <h2 className="text-xl font-extrabold tracking-tight text-ink">Masuk</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink/70">Gunakan email dan password akun Anda.</p>

        <form
          className="mt-5 space-y-4"
          noValidate
          onSubmit={handleSubmit(async (values) => {
            setSubmitError(null)
            try {
              await signIn(values.email, values.password)
              const role = await fetchMyRole()
              navigate(from ?? roleHome(role), { replace: true })
            } catch (error) {
              setSubmitError(errorMessage(error, 'Gagal masuk'))
            }
          })}
        >
          {submitError && <Alert tone="error">{submitError}</Alert>}
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label="Password" htmlFor="password" error={errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
            />
          </Field>
          <Button type="submit" loading={isSubmitting} className="w-full">
            Masuk
          </Button>
        </form>

        <div className="mt-5 border border-dashed border-ink/30 bg-paper px-3 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <p className="label-mono">Akun demo kelas</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink/50">
              Password: {DEMO_PASSWORD}
            </p>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setSubmitError(null)
                  setValue('email', account.email, { shouldValidate: true, shouldDirty: true })
                  setValue('password', DEMO_PASSWORD, { shouldValidate: true, shouldDirty: true })
                }}
                className="rounded-[3px] border border-ink/25 px-2 py-2 text-left transition-colors hover:border-ink hover:bg-paper-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span className="block text-[12px] font-bold leading-tight text-ink">{account.label}</span>
                <span className="mt-0.5 block font-mono text-[9px] uppercase leading-tight tracking-[0.04em] text-ink/55">
                  {account.note}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex justify-between border-t border-dashed border-ink/25 pt-3 font-mono text-[11px] uppercase tracking-[0.06em]">
          <Link to="/forgot-password" className="text-ink underline decoration-ink/30 underline-offset-4">
            Lupa password
          </Link>
          <Link to="/register" className="text-ink underline decoration-ink/30 underline-offset-4">
            Buat akun
          </Link>
        </div>
      </div>
    </div>
  )
}