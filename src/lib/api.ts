const BASE_URL = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_URL || 'https://airbnb-api-b1qu.onrender.com')

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('zuri_token')
const headers: Record<string, string> = {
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

async function uploadFile<T>(path: string, formData: FormData, method = 'POST'): Promise<T> {
  const token = localStorage.getItem('zuri_token')
  // Always use the remote URL directly for uploads to avoid proxy issues with large files
  const uploadUrl = `${import.meta.env.VITE_API_URL || 'https://airbnb-api-b1qu.onrender.com'}${path}`
  const res = await fetch(uploadUrl, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })

  if (res.status === 401) {
    localStorage.removeItem('zuri_token')
    localStorage.removeItem('zuri_user')
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error ?? body.message ?? 'Unauthorized')
  }

  if (!res.ok) {
    let errorMsg = `Upload failed: ${res.status}`
    let errorBody: any = {}
    
    try {
      // Always read as text first to avoid issues with re-reading the body
      const text = await res.text()
      try {
        errorBody = JSON.parse(text)
        const details = errorBody.message ?? errorBody.error ?? errorBody.details ?? JSON.stringify(errorBody)
        errorMsg = `${res.status}: ${details}`
      } catch {
        // If not JSON, use the raw text
        errorMsg = `${res.status}: ${text || 'No error details'}`
        errorBody = { rawText: text }
      }
    } catch (e) {
      errorMsg = `${res.status}: Could not read response`
    }
    
    console.error('%c[Upload Error Response]', 'color: red; font-weight: bold; font-size: 14px;', {
      status: res.status,
      statusText: res.statusText,
      path: path,
      error: errorBody,
      message: errorMsg,
      rawText: errorBody.rawText ?? null,
      headers: Object.fromEntries(res.headers.entries()),
    })
    
    throw new Error(errorMsg)
  }
  
  const text = await res.text()
  if (!text) return {} as T
  try {
    return JSON.parse(text)
  } catch {
    return text as unknown as T
  }
}

export const api = {
  get:    <T>(path: string) => request<T>(path),
  post:   <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put:    <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, formData: FormData, method = 'POST') => uploadFile<T>(path, formData, method),
}