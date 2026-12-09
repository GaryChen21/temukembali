export type UserRole = 'MEMBER' | 'MODERATOR' | 'ADMIN'
export type PostType = 'LOST' | 'FOUND'
export type PostStatus = 'OPEN' | 'RESERVED' | 'RESOLVED' | 'CLOSED' | 'REMOVED'
export type PostCategory =
  | 'ELECTRONICS'
  | 'DOCUMENT'
  | 'ACCESSORY'
  | 'CLOTHING'
  | 'BAG'
  | 'KEY'
  | 'WALLET'
  | 'BOOK'
  | 'OTHER'
export type ResponseType = 'OWNERSHIP_CLAIM' | 'POSSIBLE_MATCH'
export type ResponseStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN' | 'COMPLETED'
export type ReportReason = 'SPAM' | 'FRAUD' | 'PERSONAL_DATA' | 'INAPPROPRIATE' | 'OTHER'
export type ReportStatus = 'OPEN' | 'DISMISSED' | 'ACTIONED'

export interface Profile {
  id: string
  display_name: string
  role: UserRole
}

export interface PublicPost {
  id: string
  owner_id: string
  owner_display_name: string
  post_type: PostType
  status: PostStatus
  title: string
  category: PostCategory
  public_description: string
  verification_question: string | null
  event_date: string
  general_area: string
  image_path: string | null
  created_at: string
  resolved_at: string | null
}

export interface ItemPost extends Omit<PublicPost, 'owner_display_name'> {
  owner_display_name?: string
  removal_reason: string | null
  closed_at: string | null
  removed_at: string | null
  updated_at: string
}

export interface CaseResponse {
  id: string
  post_id: string
  responder_id: string
  response_type: ResponseType
  status: ResponseStatus
  evidence_text: string
  related_post_id: string | null
  handover_note: string | null
  reviewed_at: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
  responder_display_name?: string
}

export interface OwnerDashboardRow {
  post_id: string
  title: string
  post_type: PostType
  status: PostStatus
  event_date: string
  created_at: string
  pending_responses: number
  accepted_responses: number
}

export interface MyResponseRow {
  response_id: string
  post_id: string
  post_title: string
  post_type: PostType
  post_status: PostStatus
  response_type: ResponseType
  status: ResponseStatus
  handover_note: string | null
  created_at: string
  updated_at: string
}

export interface CustodyPostRow {
  post_id: string
  title: string
  category: PostCategory
  status: PostStatus
  general_area: string
  event_date: string
  image_path: string | null
  owner_name: string
  responder_name: string | null
  handover_note: string | null
  storage_code: string | null
  received_at: string | null
  handed_over_at: string | null
}

export interface ModerationReport {
  id: string
  post_id: string
  post_title: string
  post_status: PostStatus
  reporter_name: string
  reason: ReportReason
  note: string | null
  status: ReportStatus
  created_at: string
}

export interface SearchFilters {
  query: string
  type: PostType | ''
  category: PostCategory | ''
  area: string
  dateFrom: string
  dateTo: string
  status: 'OPEN' | 'RESERVED' | ''
}