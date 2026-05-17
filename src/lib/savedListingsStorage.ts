/**
 * User-specific saved listings storage utility
 * Ensures saved listings are scoped to individual users
 */

export function getSavedListingsKey(userId?: string | null): string {
  if (!userId) {
    return 'zuri_saved_guest'
  }
  return `zuri_saved_${userId}`
}

export function getSavedListingIds(userId?: string | null): string[] {
  try {
    const key = getSavedListingsKey(userId)
    return JSON.parse(localStorage.getItem(key) ?? '[]') as string[]
  } catch {
    return []
  }
}

export function addSavedListingId(id: string, userId?: string | null): void {
  const key = getSavedListingsKey(userId)
  const saved = getSavedListingIds(userId)
  localStorage.setItem(key, JSON.stringify([...new Set([...saved, id])]))
}

export function removeSavedListingId(id: string, userId?: string | null): void {
  const key = getSavedListingsKey(userId)
  const saved = getSavedListingIds(userId)
  localStorage.setItem(key, JSON.stringify(saved.filter((s) => s !== id)))
}

export function toggleSavedListingId(id: string, userId?: string | null): boolean {
  const saved = getSavedListingIds(userId)
  if (saved.includes(id)) {
    removeSavedListingId(id, userId)
    return false
  } else {
    addSavedListingId(id, userId)
    return true
  }
}

export function clearSavedListings(userId?: string | null): void {
  const key = getSavedListingsKey(userId)
  localStorage.removeItem(key)
}

export function clearAllUserSavedListings(userId?: string | null): void {
  if (!userId) return
  localStorage.removeItem(`zuri_saved_${userId}`)
}
