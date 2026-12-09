import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { Alert, Button, Field, Input } from '@/components/ui'
import { requestPasswordReset } from '@/features/auth/auth-actions'
import { errorMessage } from '@/lib/format'
import { resetRequestSchema, type ResetRequestValues } from '@/lib/validation/schemas'

export function ForgotPasswordPage() {
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetRequestValues>({ resolver: zodResolver(resetRequestSchema) })

  return (
    <div className="mx-auto max-w-md border-2 border-ink bg-paper-light p-5 sm:p-6">
      <p className="label-mono">Pemulihan akun</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Reset password</h1>
      <p className="mt-1 text-sm leading-relaxed text-ink/70">
        Masukkan email akun. Kami kirim tautan untuk membuat password baru.
      </p>

      {sent ? (
        <div className="mt-5 space-y-3">
          <Alert tone="success">
            Jika email terdaftar, tautan reset sudah dikirim. Periksa kotak masuk dan folder spam.
          </Alert>
          <Link
            to="/login"
            className="inline-block font-mono text-[11px] uppercase tracking-[0.08em] text-ink underline decoration-2 underline-offset-4"
          >
            Kembali ke halaman masuk
          </Link>
        </div>
      ) : (
        <form
          className="mt-5 space-y-4"
          noValidate
          onSubmit={handleSubmit(async (values) => {
            setSubmitError(null)
            try {
              await requestPasswordReset(values.email)
              setSent(true)
            } catch (error) {
              setSubmitError(errorMessage(error, 'Gagal mengirim email reset'))
            }
          })}
        >
          {submitError && <Alert tone="error">{submitError}</Alert>}
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Button type="submit" loading={isSubmitting} className="w-full">
            Kirim tautan reset
          </Button>
        </form>
      )}
    </div>
  )
}