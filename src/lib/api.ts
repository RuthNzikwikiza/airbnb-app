const BASE_URL = import.meta.env.VITE_API_URL

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('zuri_token')

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }

  if (options?.headers) {
    Object.assign(headers, options.headers)
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (res.status === 401) {
    const isAuth = path.includes('/auth/login') || path.includes('/auth/register')
    if (!isAuth) {
      localStorage.removeItem('zuri_token')
      localStorage.removeItem('zuri_user')
    }
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error ?? body.message ?? 'Unauthorized')
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.message ?? body.error ?? `Request failed: ${res.status}`)
  }

  const text = await res.text()
  if (!text) return {} as T
  try { return JSON.parse(text) } catch { return text as unknown as T }
}

async function uploadFile<T>(path: string, formData: FormData): Promise<T> {
  const token = localStorage.getItem('zuri_token')
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.message ?? body.error ?? `Upload failed: ${res.status}`)
  }
  const text = await res.text()
  if (!text) return {} as T
  return JSON.parse(text)
}

export const api = {
  get:    <T>(path: string) => request<T>(path),
  post:   <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put:    <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, formData: FormData) => uploadFile<T>(path, formData),
}