// Minimal fetch-based API client for /api/v1/vastu-geometry/*.
//
// No axios/fetch-wrapper convention exists elsewhere in this repo yet
// (admin-panel and vendor-portal are both pure mock-data/zustand — see
// research notes in this module's PR). This introduces the first one,
// using native fetch (already a hard dependency of every target browser
// Vite builds for) rather than adding a new package. Token storage key
// ('bb-token') mirrors the existing 'bb-theme' localStorage convention
// used by admin-panel/src/App.jsx.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const TOKEN_KEY = 'bb-token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const payload = await res.json().catch(() => null)

  if (!res.ok) {
    const message = payload?.message || `Request failed (${res.status})`
    const error = new Error(message)
    error.status = res.status
    error.errors = payload?.meta?.errors || null
    throw error
  }

  return payload?.data
}

export const vastuGeometryApi = {
  createPlot: (payload) => request('POST', '/api/v1/vastu-geometry/plots', payload),
  addWalls: (plotId, payload) => request('POST', `/api/v1/vastu-geometry/plots/${plotId}/walls`, payload),
  addRoom: (plotId, payload) => request('POST', `/api/v1/vastu-geometry/plots/${plotId}/rooms`, payload),
  addDoor: (plotId, payload) => request('POST', `/api/v1/vastu-geometry/plots/${plotId}/doors`, payload),
  calibrate: (plotId, payload) => request('POST', `/api/v1/vastu-geometry/plots/${plotId}/calibrate`, payload),
  getFull: (plotId) => request('GET', `/api/v1/vastu-geometry/plots/${plotId}/full`),
}

// Verdict Layer — RAG consumer on top of geometry + the Vastu Knowledge
// Engine (backend/services/VastuVerdictService.php). Kept as a separate
// export rather than folded into vastuGeometryApi so the geometry/verdict
// separation (spec Section 10) is visible here too, not just server-side.
export const vastuVerdictApi = {
  getVerdicts: (plotId) => request('GET', `/api/v1/vastu-geometry/plots/${plotId}/verdicts`),
}

// Consumer "My Home" onboarding wizard — thin endpoints backed by
// backend/services/VastuMapOnboardingService.php, which delegates to the
// same VastuGeometryService/Math used above rather than duplicating logic.
export const vastuMapOnboardingApi = {
  // createPlotFromMap(payload: {name, address?, boundary_latlng: [{lat, lng}, ...], confirmed?: bool})
  // When the traced boundary is close enough to rectangular to snap-
  // correct AND confirmed is not true, NOTHING is persisted yet — the
  // response is just a preview: {auto_corrected: true, preview: true,
  // dimensions: {width_ft, height_ft}} (no plot id). TraceBoundaryStep
  // shows the confirmation card off that preview, then re-calls this same
  // endpoint with confirmed:true (same payload) to actually persist once
  // the user accepts — that's what lets "Phir se trace karo" (reject)
  // leave zero DB footprint. When no correction was found, or confirmed
  // is true, the response is the real created plot with `auto_corrected`
  // (bool) and, only when true, `dimensions`.
  createPlotFromMap: (payload) => request('POST', '/api/v1/vastu-geometry/plots/from-map', payload),
  getZoneGrid: (plotId) => request('GET', `/api/v1/vastu-geometry/plots/${plotId}/zone-grid`),
}
