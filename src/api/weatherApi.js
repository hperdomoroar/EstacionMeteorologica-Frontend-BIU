const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://16.59.194.13').replace(
  /\/$/,
  '',
)
const PAGE_SIZE = 200

function apiError(response, payload) {
  const detail = payload && typeof payload === 'object' ? payload.detail : null
  const message =
    typeof detail === 'string' ? detail : `La API respondió con estado ${response.status}.`
  const error = new Error(message)
  error.status = response.status
  return error
}

async function getJson(path, params) {
  const query = new URLSearchParams(params)
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}?${query.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new Error(
      'No fue posible conectar con la API. Verifica la red y la configuración CORS del servidor.',
    )
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (!response.ok) throw apiError(response, payload)
  return payload
}

function rangeParameters(from, to) {
  const params = {}
  if (from) params.desde = `${from}T00:00:00Z`
  if (to) params.hasta = `${to}T23:59:59.999Z`
  return params
}

export function fetchLatestReading(sensorId) {
  return getJson('/api/lecturas/ultima', { sensor_id: sensorId })
}

export async function fetchReadings(sensorId, from = '', to = '') {
  const readings = []
  let offset = 0

  while (true) {
    const page = await getJson('/api/lecturas', {
      sensor_id: sensorId,
      ...rangeParameters(from, to),
      limite: String(PAGE_SIZE),
      desplazamiento: String(offset),
    })
    if (!Array.isArray(page))
      throw new Error('La API devolvió un formato inesperado para el historial.')
    readings.push(...page)
    if (page.length < PAGE_SIZE) break
    offset += page.length
  }

  return readings
}

export async function fetchDailyAverages(sensorId) {
  const averages = await getJson('/api/lecturas/promedios', { sensor_id: sensorId })
  if (!Array.isArray(averages))
    throw new Error('La API devolvió un formato inesperado para los promedios diarios.')
  return averages
}
