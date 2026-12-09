import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Field, Input, Select, Textarea } from '@/components/ui'
import { categoryOptions, cn, errorMessage } from '@/lib/format'
import { validateImage } from '@/lib/image'
import { postSchema, type PostValues } from '@/lib/validation/schemas'
import type { PostCategory, PostType } from '@/lib/types'

export interface PostSubmitExtras {
  file: File | null
  removeImage: boolean
}

export function PostForm({
  mode,
  defaultType = 'FOUND',
  initial,
  initialImagePath,
  initialImageUrl,
  submitting,
  submitLabel,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  defaultType?: PostType
  initial?: Partial<PostValues>
  initialImagePath?: string | null
  initialImageUrl?: string | null
  submitting: boolean
  submitLabel: string
  onSubmit: (values: PostValues, extras: PostSubmitExtras) => void
}) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      postType: initial?.postType ?? defaultType,
      title: initial?.title ?? '',
      category: (initial?.category ?? 'OTHER') as PostCategory,
      publicDescription: initial?.publicDescription ?? '',
      verificationQuestion: initial?.verificationQuestion ?? '',
      eventDate: initial?.eventDate ?? new Date().toISOString().slice(0, 10),
      generalArea: initial?.generalArea ?? '',
    },
  })

  const postType = useWatch({ control, name: 'postType' })
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(initialImageUrl ?? null)
  const [removeImage, setRemoveImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview)
    }
  }, [preview])

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]
    setImageError(null)
    if (!selected) {
      setFile(null)
      return
    }
    try {
      validateImage(selected)
      setFile(selected)
      setRemoveImage(false)
      setPreview(URL.createObjectURL(selected))
    } catch (error) {
      setImageError(errorMessage(error, 'File gambar tidak valid'))
      setFile(null)
      event.target.value = ''
    }
  }

  function clearImage() {
    setFile(null)
    setPreview(null)
    setRemoveImage(Boolean(initialImagePath))
  }

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={handleSubmit((values) => onSubmit(values, { file, removeImage }))}
    >
      {mode === 'create' && (
        <fieldset>
          <legend className="label-mono mb-2">Jenis catatan</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                { value: 'FOUND', label: 'Saya Menemukan Barang', code: 'Temuan' },
                { value: 'LOST', label: 'Saya Kehilangan Barang', code: 'Hilang' },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer items-start gap-3 border-2 p-4 transition-colors',
                  postType === option.value
                    ? 'border-ink bg-accent'
                    : 'border-ink/25 bg-paper-light hover:border-ink/60',
                )}
              >
                <input
                  type="radio"
                  value={option.value}
                  className="mt-1 h-4 w-4 shrink-0 accent-ink"
                  {...register('postType')}
                />
                <span>
                  <span className="label-mono block text-ink/70">{option.code}</span>
                  <span className="mt-1 block text-sm font-bold text-ink">{option.label}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <Alert tone="info">
        Jangan unggah KTM, alamat rumah, atau nomor telepon. Deskripsi publik dapat dibaca siapa saja.
      </Alert>

      <Field label="Judul catatan" htmlFor="title" error={errors.title?.message}>
        <Input
          id="title"
          maxLength={120}
          placeholder="Tumbler stainless hitam ditemukan di Gedung A"
          {...register('title')}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Kategori" htmlFor="category" error={errors.category?.message}>
          <Select id="category" {...register('category')}>
            {categoryOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label={postType === 'FOUND' ? 'Tanggal ditemukan' : 'Tanggal hilang'}
          htmlFor="eventDate"
          error={errors.eventDate?.message}
        >
          <Input id="eventDate" type="date" {...register('eventDate')} />
        </Field>
      </div>

      <Field
        label="Deskripsi publik"
        htmlFor="publicDescription"
        error={errors.publicDescription?.message}
        hint="Tulis informasi aman. Ciri rahasia jangan dimasukkan ke sini."
      >
        <Textarea id="publicDescription" rows={5} maxLength={2000} {...register('publicDescription')} />
      </Field>

      {postType === 'FOUND' && (
        <Field
          label="Pertanyaan verifikasi"
          htmlFor="verificationQuestion"
          error={errors.verificationQuestion?.message}
          hint="Pertanyaan terlihat publik, jawaban pemilik tidak."
        >
          <Input
            id="verificationQuestion"
            maxLength={300}
            placeholder="Sebutkan stiker unik di bagian bawah tumbler"
            {...register('verificationQuestion')}
          />
        </Field>
      )}

      <Field
        label="Area umum"
        htmlFor="generalArea"
        error={errors.generalArea?.message}
        hint="Gedung, lantai, atau area. Bukan alamat lengkap."
      >
        <Input id="generalArea" maxLength={100} placeholder="Gedung A - Lantai 2" {...register('generalArea')} />
      </Field>

      <fieldset className="border border-dashed border-ink/30 bg-paper-deep/40 p-4">
        <legend className="label-mono px-1">Foto / maksimal satu</legend>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            aria-describedby="image-help"
          />
          {preview && (
            <div className="flex items-center gap-3">
              <img
                src={preview}
                alt="Pratinjau foto"
                width={64}
                height={64}
                className="h-16 w-16 border border-ink/20 object-cover"
              />
              <Button type="button" variant="ghost" size="sm" onClick={clearImage}>
                Hapus foto
              </Button>
            </div>
          )}
        </div>
        <p id="image-help" className="mt-2 font-mono text-[11px] uppercase leading-relaxed tracking-[0.06em] text-ink/60">
          Dikompresi dan dibersihkan dari EXIF/GPS sebelum upload. Maksimum 1 MB.
        </p>
        {imageError && (
          <div className="mt-2">
            <Alert tone="error">{imageError}</Alert>
          </div>
        )}
      </fieldset>

      {removeImage && !preview && (
        <input type="hidden" name="removeImage" value="true" readOnly />
      )}

      <div className="flex justify-end border-t border-dashed border-ink/25 pt-4">
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}