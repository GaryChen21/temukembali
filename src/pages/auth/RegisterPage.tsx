import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Field, Input } from '@/components/ui'
import { signUp } from '@/features/auth/auth-actions'
import { errorMessage } from '@/lib/format'
import { registerSchema, type RegisterValues } from '@/lib/validation/schemas'

export function RegisterPage() {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) })

  if (needsConfirmation) {
    return (
      <div className="mx-auto max-w-md border-2 border-ink bg-paper-light p-6 sm:p-8">
        <p className="label-mono">Pendaftaran diterima</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Periksa email Anda</h1>
        <div className="mt-4 space-y-3">
          <Alert tone="success">Akun dibuat. Buka tautan konfirmasi di email, lalu masuk kembali.</Alert>
          <p className="text-sm leading-relaxed text-ink/70">
            Pada environment lokal, konfirmasi email biasanya dimatikan sehingga Anda bisa langsung masuk.
          </p>
          <Link
            to="/login"
            className="inline-block font-mono text-[11px] uppercase tracking-[0.08em] text-ink underline decoration-2 underline-offset-4"
          >
            Ke halaman masuk
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-8 md:grid-cols-[1fr_1fr] md:items-start">
      <div className="hidden md:block">
        <p className="label-mono">Pendaftaran member</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight text-ink">
          Satu akun untuk
          <br />
          melapor dan mengklaim.
        </h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink/70">
          Nama tampilan terlihat pada catatan publik. Email tidak pernah ditampilkan di daftar.
        </p>
        <dl className="mt-6 space-y-3 border-t-2 border-ink pt-4">
          <div>
            <dt className="label-mono">Satu catatan per barang</dt>
            <dd className="text-sm text-ink/70">Hindari duplikat agar daftar tetap bisa dipindai.</dd>
          </div>
          <div>
            <dt className="label-mono">Foto diproses lokal</dt>
            <dd className="text-sm text-ink/70">Metadata lokasi dihapus sebelum file dikirim.</dd>
          </div>
        </dl>
      </div>

      <div className="border-2 border-ink bg-paper-light p-5 sm:p-6">
        <h2 className="text-xl font-extrabold tracking-tight text-ink">Daftar akun</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink/70">Gunakan email aktif.</p>

        <form
          className="mt-5 space-y-4"
          noValidate
          onSubmit={handleSubmit(async (values) => {
            setSubmitError(null)
            try {
              const result = await signUp(values.email, values.password, values.displayName)
              if (result.needsConfirmation) {
                setNeedsConfirmation(true)
              } else {
                navigate('/dashboard', { replace: true })
              }
            } catch (error) {
              setSubmitError(errorMessage(error, 'Gagal mendaftar'))
            }
          })}
        >
          {submitError && <Alert tone="error">{submitError}</Alert>}
          <Field label="Nama tampilan" htmlFor="displayName" error={errors.displayName?.message}>
            <Input id="displayName" autoComplete="name" {...register('displayName')} />
          </Field>
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field
            label="Password"
            htmlFor="password"
            error={errors.password?.message}
            hint="Minimal 8 karakter."
          >
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
            />
          </Field>
          <Field
            label="Konfirmasi password"
            htmlFor="confirmPassword"
            error={errors.confirmPassword?.message}
          >
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
            />
          </Field>
          <Button type="submit" loading={isSubmitting} className="w-full">
            Daftar
          </Button>
        </form>

        <p className="mt-4 border-t border-dashed border-ink/25 pt-3 font-mono text-[11px] uppercase tracking-[0.06em] text-ink/70">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-ink underline decoration-2 underline-offset-4">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  )
}