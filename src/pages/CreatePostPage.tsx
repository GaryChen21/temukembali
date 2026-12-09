import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Alert, PageHeader } from '@/components/ui'
import { PostForm } from '@/features/item-post/PostForm'
import type { PostSubmitExtras } from '@/features/item-post/PostForm'
import { useAuth } from '@/features/auth/auth-context'
import { compressItemImage, uploadItemImage } from '@/lib/image'
import { createPost, updatePost } from '@/lib/api'
import { errorMessage } from '@/lib/format'
import type { PostType } from '@/lib/types'
import type { PostValues } from '@/lib/validation/schemas'

export function CreatePostPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const defaultType: PostType = searchParams.get('type') === 'LOST' ? 'LOST' : 'FOUND'

  async function handleSubmit(values: PostValues, extras: PostSubmitExtras) {
    if (!user) return
    setSubmitting(true)
    setSubmitError(null)
    let createdId: string | null = null

    try {
      createdId = await createPost({
        postType: values.postType,
        title: values.title,
        category: values.category,
        publicDescription: values.publicDescription,
        verificationQuestion: values.verificationQuestion,
        eventDate: values.eventDate,
        generalArea: values.generalArea,
      })

      if (extras.file) {
        const compressed = await compressItemImage(extras.file)
        const path = await uploadItemImage(user.id, createdId, compressed)
        await updatePost(createdId, {
          title: values.title,
          category: values.category,
          publicDescription: values.publicDescription,
          verificationQuestion: values.verificationQuestion,
          eventDate: values.eventDate,
          generalArea: values.generalArea,
          imagePath: path,
        })
      }

      await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
      await queryClient.invalidateQueries({ queryKey: ['owner-dashboard'] })
      navigate(`/posts/${createdId}`, { replace: true })
    } catch (error) {
      if (createdId) {
        await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
        navigate(`/posts/${createdId}/edit`, {
          replace: true,
          state: { notice: 'Post tersimpan, tetapi foto gagal diunggah. Silakan coba unggah ulang.' },
        })
      } else {
        setSubmitError(errorMessage(error, 'Gagal membuat post'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Catatan baru / satu barang satu catatan"
        title="Buat post"
        description="Bukti kepemilikan tidak pernah ditampilkan publik. Foto diproses di browser sebelum dikirim."
      />
      {submitError && <Alert tone="error">{submitError}</Alert>}
      <div className="mt-5 border-2 border-ink bg-paper-light p-5 sm:p-6">
        <PostForm
          mode="create"
          defaultType={defaultType}
          submitting={submitting}
          submitLabel="Publikasikan post"
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  )
}