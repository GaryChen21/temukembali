import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Field, Input } from '@/components/ui'
import { useAuth } from '@/features/auth/auth-context'
import { updatePassword } from '@/features/auth/auth-actions'
import { errorMessage } from '@/lib/format'
import { passwordUpdateSchema, type PasswordUpdateValues } from '@/lib/validation/schemas'

export function ResetPasswordPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordUpdateValues>({ resolver: zodResolver(passwordUpdateSchema) })

  if (loading) {
    return (
      <div className="mx-auto max-w-md border border-ink/25 bg-paper-light p-6 font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">
        Memeriksa sesi reset
      </div>
    )
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md border-2 border-ink bg-paper-light p-5 sm:p-6">
        <p className="label-mono">Tautan tidak valid</p>
        <h1 className="mt-2 text-xl font-extrabold tracking-tight text-ink">Sesi reset tidak ditemukan</h1>
        <div className="mt-4 space-y-3">
          <Alert tone="error">
            Tautan reset sudah kedaluwarsa. Minta tautan baru dari halaman lupa password.
          </Alert>
          <Link
            to="/forgot-password"
            className="inline-block font-mono text-[11px] uppercase tracking-[0.08em] text-ink underline decoration-2 underline-offset-4"
          >
            Minta tautan baru
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md border-2 border-ink bg-paper-light p-5 sm:p-6">
      <p className="label-mono">Pemulihan akun</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Password baru</h1>
      <p className="mt-1 text-sm leading-relaxed text-ink/70">Masukkan password baru untuk akun ini.</p>

      <form
        className="mt-5 space-y-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setSubmitError(null)
          try {
            await updatePassword(values.password)
            navigate('/dashboard', { replace: true })
          } catch (error) {
            setSubmitError(errorMessage(error, 'Gagal memperbarui password'))
          }
        })}
      >
        {submitError && <Alert tone="error">{submitError}</Alert>}
        <Field label="Password baru" htmlFor="password" error={errors.password?.message}>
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
          Simpan password
        </Button>
      </form>
    </div>
  )
}