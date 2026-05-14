export type AdminType = 'super' | 'booking' | 'listing' | null
export const ADMIN_EMAILS: Record<string, AdminType> = {
  'rukundo@gmail.com': 'super',
  'songa@gmail.com': 'booking',
  'iradukunda@gmail.com': 'listing',
}

export function getAdminType(email: string): AdminType {
  return ADMIN_EMAILS[email.toLowerCase().trim()] ?? null
}

export function isAdmin(email: string): boolean {
  return (email.toLowerCase().trim()) in ADMIN_EMAILS
}