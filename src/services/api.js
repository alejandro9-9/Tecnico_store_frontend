
const API_URL = (import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL || '')
).replace(/\/$/, '')

export async function api(path, { headers = {}, ...options } = {}) {
  if (!API_URL && !import.meta.env.DEV) {
    throw new Error('VITE_API_URL no está configurada para este despliegue.')
  }

  let response

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
    })
  } catch {
    throw new Error('No se pudo conectar con la API. Verifica que el servicio backend esté disponible.')
  }

  if (response.status === 204) return null

  const contentType = response.headers.get('content-type') || ''

  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    throw new Error(data?.detail || `La solicitud falló (${response.status}).`)
  }

  return data
}
