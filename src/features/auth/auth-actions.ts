import { supabase } from '@/lib/supabase/client'
import type { UserRole } from '@/lib/types'

export function roleHome(role: UserRole | null | undefined): string {
  if (role === 'ADMIN') return '/admin'
  if (role === 'MODERATOR') return '/moderation'
  return '/dashboard'
}

export async function fetchMyRole(): Promise<UserRole> {
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError) throw new Error(userError.message)
  const id = userData.user?.id
  if (!id) return 'MEMBER'
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return (data?.role as UserRole | undefined) ?? 'MEMBER'
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)
}

export async function signUp(
  email: string,
  password: string,
  displayName: string,
): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  })
  if (error) throw new Error(error.message)
  return { needsConfirmation: !data.session }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error) throw new Error(error.message)
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(error.message)
}

export async function updateDisplayName(displayName: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: displayName })
    .eq('id', (await supabase.auth.getUser()).data.user?.id ?? '')
  if (error) throw new Error(error.message)
}