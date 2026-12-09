import { supabase } from '@/lib/supabase/client'
import type {
  CaseResponse,
  CustodyPostRow,
  ItemPost,
  ModerationReport,
  MyResponseRow,
  OwnerDashboardRow,
  PostCategory,
  PostStatus,
  PostType,
  PublicPost,
  ReportReason,
  SearchFilters,
} from '@/lib/types'

const emptyToNull = (value: string | null | undefined): string | null =>
  value && value.trim() ? value.trim() : null

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {})
  if (error) throw new Error(error.message)
  return data as T
}

export const PAGE_SIZE = 12

export async function searchPublicPosts(
  filters: SearchFilters,
  page: number,
): Promise<PublicPost[]> {
  return rpc<PublicPost[]>('search_public_posts', {
    p_query: emptyToNull(filters.query),
    p_type: emptyToNull(filters.type),
    p_category: emptyToNull(filters.category),
    p_area: emptyToNull(filters.area),
    p_date_from: emptyToNull(filters.dateFrom),
    p_date_to: emptyToNull(filters.dateTo),
    p_status: emptyToNull(filters.status),
    p_limit: PAGE_SIZE,
    p_offset: Math.max(0, page - 1) * PAGE_SIZE,
  })
}

export async function fetchPublicPost(id: string): Promise<PublicPost | null> {
  const { data, error } = await supabase
    .from('public_posts')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return (data as PublicPost | null) ?? null
}

export async function fetchOwnedPost(id: string): Promise<ItemPost | null> {
  const { data, error } = await supabase
    .from('item_posts')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return (data as ItemPost | null) ?? null
}

export async function createPost(input: {
  postType: PostType
  title: string
  category: PostCategory
  publicDescription: string
  verificationQuestion?: string
  eventDate: string
  generalArea: string
  imagePath?: string | null
}): Promise<string> {
  return rpc<string>('create_item_post', {
    p_post_type: input.postType,
    p_title: input.title,
    p_category: input.category,
    p_public_description: input.publicDescription,
    p_event_date: input.eventDate,
    p_general_area: input.generalArea,
    p_verification_question: emptyToNull(input.verificationQuestion),
    p_image_path: emptyToNull(input.imagePath ?? null),
  })
}

export async function updatePost(
  postId: string,
  input: {
    title: string
    category: PostCategory
    publicDescription: string
    verificationQuestion?: string
    eventDate: string
    generalArea: string
    imagePath?: string | null
    removeImage?: boolean
  },
): Promise<void> {
  await rpc<void>('update_item_post', {
    p_post_id: postId,
    p_title: input.title,
    p_category: input.category,
    p_public_description: input.publicDescription,
    p_event_date: input.eventDate,
    p_general_area: input.generalArea,
    p_verification_question: emptyToNull(input.verificationQuestion),
    p_image_path: emptyToNull(input.imagePath ?? null),
    p_remove_image: input.removeImage ?? false,
  })
}

export async function closePost(postId: string): Promise<void> {
  await rpc<void>('close_item_post', { p_post_id: postId })
}

export async function resolvePost(postId: string): Promise<void> {
  await rpc<void>('resolve_item_post', { p_post_id: postId })
}

export async function createCaseResponse(
  postId: string,
  evidence: string,
): Promise<string> {
  return rpc<string>('create_case_response', {
    p_post_id: postId,
    p_evidence_text: evidence,
  })
}

export async function withdrawResponse(responseId: string): Promise<void> {
  await rpc<void>('withdraw_case_response', { p_response_id: responseId })
}

export async function acceptResponse(responseId: string): Promise<void> {
  await rpc<void>('accept_case_response', { p_response_id: responseId })
}

export async function rejectResponse(responseId: string): Promise<void> {
  await rpc<void>('reject_case_response', { p_response_id: responseId })
}

export async function saveHandoverNote(
  responseId: string,
  handoverNote: string,
): Promise<void> {
  await rpc<void>('set_handover_note', {
    p_response_id: responseId,
    p_handover_note: handoverNote,
  })
}

export async function reportPost(
  postId: string,
  reason: ReportReason,
  note?: string,
): Promise<string> {
  return rpc<string>('report_item_post', {
    p_post_id: postId,
    p_reason: reason,
    p_note: emptyToNull(note),
  })
}

export async function moderatePost(
  postId: string,
  action: 'DISMISS_REPORTS' | 'REMOVE_POST',
  reason: string,
): Promise<void> {
  await rpc<void>('moderate_item_post', {
    p_post_id: postId,
    p_action: action,
    p_reason: reason,
  })
}

export async function fetchOwnerDashboard(): Promise<OwnerDashboardRow[]> {
  return rpc<OwnerDashboardRow[]>('get_owner_dashboard')
}

export async function fetchCustodyPosts(): Promise<CustodyPostRow[]> {
  return rpc<CustodyPostRow[]>('list_custody_posts')
}

export async function recordCustody(postId: string, storageCode: string): Promise<void> {
  await rpc<void>('record_post_custody', {
    p_post_id: postId,
    p_storage_code: storageCode,
  })
}

export async function markCustodyHandedOver(postId: string): Promise<void> {
  await rpc<void>('mark_custody_handed_over', { p_post_id: postId })
}

export async function fetchMyResponses(): Promise<MyResponseRow[]> {
  return rpc<MyResponseRow[]>('get_my_responses')
}

interface RawResponseRow extends CaseResponse {
  responder: { display_name: string } | null
}

export async function fetchPostResponses(postId: string): Promise<CaseResponse[]> {
  const { data, error } = await supabase
    .from('case_responses')
    .select('*, responder:profiles!case_responses_responder_id_fkey(display_name)')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message)
  return ((data ?? []) as RawResponseRow[]).map((row) => ({
    ...row,
    responder_display_name: row.responder?.display_name,
  }))
}

export async function fetchModerationQueue(): Promise<ModerationReport[]> {
  const { data, error } = await supabase
    .from('post_reports')
    .select(
      'id, post_id, reason, note, status, created_at, reporter:profiles!post_reports_reporter_id_fkey(display_name), post:item_posts(title, status)',
    )
    .eq('status', 'OPEN')
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message)

  const rows = (data ?? []) as unknown as Array<{
    id: string
    post_id: string
    reason: ReportReason
    note: string | null
    status: 'OPEN'
    created_at: string
    reporter: Array<{ display_name: string }> | { display_name: string } | null
    post: Array<{ title: string; status: PostStatus }> | { title: string; status: PostStatus } | null
  }>

  const first = <T,>(value: T[] | T | null): T | null =>
    Array.isArray(value) ? (value[0] ?? null) : value

  return rows.map((row) => {
    const reporter = first(row.reporter)
    const post = first(row.post)
    return {
      id: row.id,
      post_id: row.post_id,
      post_title: post?.title ?? 'Post tidak tersedia',
      post_status: post?.status ?? 'REMOVED',
      reporter_name: reporter?.display_name ?? 'Pengguna',
      reason: row.reason,
      note: row.note,
      status: row.status,
      created_at: row.created_at,
    }
  })
}