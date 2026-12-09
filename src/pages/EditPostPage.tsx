import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Alert, EmptyState, LinkButton, PageHeader, Spinner } from '@/components/ui'
import { PostForm } from '@/features/item-post/PostForm'
import type { PostSubmitExtras } from '@/features/item-post/PostForm'
import { useAuth } from '@/features/auth/auth-context'
import { fetchOwnedPost, updatePost } from '@/lib/api'
import { compressItemImage, removeItemImage, uploadItemImage } from '@/lib/image'
import { errorMessage } from '@/lib/format'
import { publicImageUrl } from '@/lib/supabase/client'
import type { PostValues } from '@/lib/validation/schemas'

export function EditPostPage() {
  const { postId = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const {
    data: post,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ['owned-post', postId],
    queryFn: () => fetchOwnedPost(postId),
    enabled: Boolean(postId),
  })

  if (isPending) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8 text-teal-700" />
      </div>
    )
  }

  if (isError) {
    return <EmptyState title="Gagal memuat post" description={errorMessage(error)} />
  }

  if (!post) {
    return (
      <EmptyState
        title="Post tidak ditemukan"
        description="Post mungkin sudah dihapus moderator. Hanya owner yang dapat mengubah post."
        action={<LinkButton to="/dashboard">Ke dashboard</LinkButton>}
      />
    )
  }

  if (post.owner_id !== user?.id) {
    return (
      <EmptyState
        title="Anda bukan owner post ini"
        description="Hanya pembuat post yang dapat mengubahnya."
        action={<LinkButton to={`/posts/${post.id}`}>Lihat post</LinkButton>}
      />
    )
  }

  if (post.status !== 'OPEN' && post.status !== 'RESERVED') {
    return (
      <EmptyState
        title="Post tidak dapat diubah"
        description={`Status post saat ini ${post.status}. Hanya post OPEN/RESERVED yang bisa diedit.`}
        action={<LinkButton to={`/posts/${post.id}`}>Lihat post</LinkButton>}
      />
    )
  }

  async function handleSubmit(values: PostValues, extras: PostSubmitExtras) {
    if (!user || !post) return
    setSubmitting(true)
    setSubmitError(null)
    const oldPath = post.image_path
    try {
      let newPath: string | null = null
      if (extras.file) {
        const compressed = await compressItemImage(extras.file)
        newPath = await uploadItemImage(user.id, post.id, compressed)
      }

      await updatePost(post.id, {
        title: values.title,
        category: values.category,
        publicDescription: values.publicDescription,
        verificationQuestion: values.verificationQuestion,
        eventDate: values.eventDate,
        generalArea: values.generalArea,
        imagePath: newPath,
        removeImage: extras.removeImage,
      })

      if (oldPath && (newPath || extras.removeImage)) {
        await removeItemImage(oldPath).catch(() => undefined)
      }

      await queryClient.invalidateQueries({ queryKey: ['public-posts'] })
      await queryClient.invalidateQueries({ queryKey: ['post', post.id] })
      await queryClient.invalidateQueries({ queryKey: ['owned-post', post.id] })
      navigate(`/posts/${post.id}`, { replace: true })
    } catch (error) {
      setSubmitError(errorMessage(error, 'Gagal menyimpan perubahan'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Ubah catatan"
        title="Edit post"
        description={`Status saat ini: ${post.status}. Hanya field publik yang dapat diubah.`}
      />
      {notice && <Alert tone="info">{notice}</Alert>}
      {submitError && <Alert tone="error">{submitError}</Alert>}
      <div className="mt-5 border-2 border-ink bg-paper-light p-5 sm:p-6">
        <PostForm
          mode="edit"
          initial={{
            postType: post.post_type,
            title: post.title,
            category: post.category,
            publicDescription: post.public_description,
            verificationQuestion: post.verification_question ?? '',
            eventDate: post.event_date,
            generalArea: post.general_area,
          }}
          initialImagePath={post.image_path}
          initialImageUrl={publicImageUrl(post.image_path)}
          submitting={submitting}
          submitLabel="Simpan perubahan"
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  )
}