const RAW_API_URL = import.meta.env.VITE_API_URL?.trim() || ''
const API_URL = (
  RAW_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:3000')
).replace(/\/+$/, '')
const TOKEN_KEY = 'shark_attack_jwt_token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY)
}

async function parseResponse(response) {
  const text = await response.text()
  let data = null

  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text }
    }
  }

  if (!response.ok) {
    const rawMessage = data?.message
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(', ')
      : rawMessage || `Request gagal (${response.status})`

    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return data
}

export async function apiRequest(path, options = {}) {
  if (!API_URL) {
    const error = new Error(
      'Konfigurasi VITE_API_URL belum diatur pada environment production frontend.'
    )
    error.status = 0
    throw error
  }

  const token = getStoredToken()
  const headers = {
    ...(options.headers || {}),
  }

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (token && options.auth !== false) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    })
  } catch {
    const error = new Error(
      `Tidak dapat terhubung ke server backend (${API_URL}). Pastikan backend NestJS sudah dijalankan.`
    )
    error.status = 0
    throw error
  }

  return parseResponse(response)
}

export function registerUser(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    auth: false,
    body: JSON.stringify(payload),
  })
}

export function loginUser(payload) {
  return apiRequest('/auth/login', {
    method: 'POST',
    auth: false,
    body: JSON.stringify(payload),
  })
}

export function fetchProfile() {
  return apiRequest('/auth/profile')
}

export function fetchSharks() {
  return apiRequest('/sharks')
}

export function filterSharks({ search = '', isFavorite = '' } = {}) {
  const params = new URLSearchParams()
  if (search.trim()) params.set('search', search.trim())
  if (isFavorite === 'true' || isFavorite === 'false') {
    params.set('isFavorite', isFavorite)
  }

  const query = params.toString()
  return apiRequest(query ? `/sharks/filter?${query}` : '/sharks')
}

export function fetchSharkStats() {
  return apiRequest('/sharks/stats')
}

export function createShark(payload) {
  return apiRequest('/sharks', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateShark(id, payload) {
  return apiRequest(`/sharks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteSharkById(id) {
  return apiRequest(`/sharks/${id}`, {
    method: 'DELETE',
  })
}

export function extractSharkDraft(note) {
  return apiRequest('/ai/extract-shark', {
    method: 'POST',
    body: JSON.stringify({ note }),
  })
}
