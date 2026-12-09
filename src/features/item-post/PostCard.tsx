import { Link } from 'react-router-dom'
import { StatusBadge, TypeBadge } from '@/components/ui'
import { categoryLabel, formatDate } from '@/lib/format'
import { publicImageUrl } from '@/lib/supabase/client'
import type { PublicPost } from '@/lib/types'

export function PostCard({ post }: { post: PublicPost }) {
  const image = publicImageUrl(post.image_path)

  return (
    <Link
      to={`/posts/${post.id}`}
      className="group grid gap-4 border-b border-ink/15 px-1 py-5 transition-colors hover:bg-paper-deep/60 sm:grid-cols-[7rem_1fr_auto] sm:items-start sm:px-2"
    >
      <div className="h-28 w-full overflow-hidden rounded-[2px] border border-ink/20 bg-paper sm:h-24">
        {image ? (
          <img
            src={image}
            alt={`Foto ${post.title}`}
            width={224}
            height={168}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-mono text-[10px] uppercase tracking-[0.1em] text-ink/40">
            Tanpa foto
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge type={post.post_type} />
          <StatusBadge status={post.status} />
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/60">
            {categoryLabel[post.category]}
          </span>
        </div>
        <h3 className="mt-2 text-[17px] font-bold leading-snug text-ink group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
          {post.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink/70">{post.public_description}</p>
      </div>

      <dl className="flex shrink-0 gap-x-5 gap-y-1 font-mono text-[11px] uppercase tracking-[0.06em] text-ink/60 sm:flex-col sm:text-right">
        <div>
          <dt className="sr-only">Area</dt>
          <dd>{post.general_area}</dd>
        </div>
        <div>
          <dt className="sr-only">Tanggal kejadian</dt>
          <dd>{formatDate(post.event_date)}</dd>
        </div>
        <div>
          <dt className="sr-only">Pelapor</dt>
          <dd className="truncate">{post.owner_display_name}</dd>
        </div>
      </dl>
    </Link>
  )
}