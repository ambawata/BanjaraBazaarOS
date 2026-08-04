import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { useLeafletMap } from '../../lib/useLeafletMap'
import { vastuMapOnboardingApi } from '../../lib/api'
import { MIN_CORNERS, TRACE_ZOOM } from '../../config/onboarding'

// Hand-rolled tap-to-add-corner interaction rather than Leaflet-Geoman /
// Leaflet.draw (both suggested in the task) — those plugins ship a full
// multi-shape drawing/editing toolbar (handles, edit mode, delete mode,
// several geometry types) which is more than this step needs and doesn't
// naturally support the specific Hinglish micro-copy / first-tap hint
// this step requires. What's actually needed is simple enough (tap ->
// push point -> redraw polygon -> Done once >=3 points) to implement
// directly against the Leaflet map instance with a plain click handler.
export default function TraceBoundaryStep({ center, addressLabel, onComplete }) {
  const containerRef = useRef(null)
  const { map, satelliteOn, toggleSatellite } = useLeafletMap(containerRef, { center, zoom: TRACE_ZOOM })
  const layersRef = useRef({ markers: [], polygon: null, hintMarker: null })

  const [points, setPoints] = useState([])
  const [plotName, setPlotName] = useState('')
  const [hasTappedOnce, setHasTappedOnce] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  // Set only when createPlotFromMap() comes back auto_corrected — holds
  // the created plot (with its `dimensions`) until the user confirms the
  // correction or asks to re-trace.
  const [confirmingPlot, setConfirmingPlot] = useState(null)

  // First-use animated hint: a pulsing dot near the plot center, "yahan
  // tap karo", cleared the moment the user places their first real point.
  useEffect(() => {
    if (!map || hasTappedOnce) return

    const hintIcon = L.divIcon({
      className: '',
      html: '<div class="onboarding-pulse-dot"></div>',
      iconSize: [24, 24],
    })
    const hintMarker = L.marker([center.lat, center.lng], { icon: hintIcon, interactive: false }).addTo(map)
    const hintPopup = L.popup({ closeButton: false, autoClose: false, closeOnClick: false })
      .setLatLng([center.lat, center.lng])
      .setContent('👆 yahan tap karo')
      .openOn(map)

    layersRef.current.hintMarker = hintMarker

    return () => {
      map.removeLayer(hintMarker)
      map.closePopup(hintPopup)
    }
  }, [map, hasTappedOnce, center])

  // Click-to-add-corner + live polygon redraw.
  useEffect(() => {
    if (!map) return

    function handleClick(e) {
      setHasTappedOnce(true)
      setPoints(prev => [...prev, { lat: e.latlng.lat, lng: e.latlng.lng }])
    }

    map.on('click', handleClick)
    return () => map.off('click', handleClick)
  }, [map])

  useEffect(() => {
    if (!map) return
    const layers = layersRef.current

    layers.markers.forEach(m => map.removeLayer(m))
    if (layers.polygon) map.removeLayer(layers.polygon)

    layers.markers = points.map((p, i) =>
      L.circleMarker([p.lat, p.lng], {
        radius: 9,
        color: '#E08A3C',
        fillColor: '#D97B26',
        fillOpacity: 1,
        weight: 2,
      }).bindTooltip(`${i + 1}`, { permanent: true, direction: 'center', className: 'onboarding-corner-label' }).addTo(map)
    )

    if (points.length >= 2) {
      layers.polygon = L.polygon(points.map(p => [p.lat, p.lng]), {
        color: '#E08A3C',
        weight: 3,
        fillColor: '#D97B26',
        fillOpacity: 0.25,
      }).addTo(map)
    }
  }, [map, points])

  function undoLastPoint() {
    setPoints(prev => prev.slice(0, -1))
  }

  async function handleDone() {
    if (points.length < MIN_CORNERS) return
    if (!plotName.trim()) {
      setError('Ghar ka naam likho pehle.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      // Nothing is persisted yet if this comes back as a preview (backend
      // holds off writing the plot row until confirmed:true) — that's
      // what lets "Phir se trace karo" below leave zero DB footprint.
      const result = await vastuMapOnboardingApi.createPlotFromMap({
        name: plotName.trim(),
        address: addressLabel,
        boundary_latlng: points,
      })

      if (result.preview) {
        setConfirmingPlot(result)
        return
      }

      const zoneGrid = await vastuMapOnboardingApi.getZoneGrid(result.id)
      onComplete(result, zoneGrid, points)
    } catch (e) {
      setError(e.message || 'Plot save nahi ho paaya. Dobara try karo.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmCorrection() {
    setSaving(true)
    setError(null)
    try {
      // Re-traces the same points with confirmed:true — the preview call
      // above never wrote anything, so this is the actual (first) write.
      const plot = await vastuMapOnboardingApi.createPlotFromMap({
        name: plotName.trim(),
        address: addressLabel,
        boundary_latlng: points,
        confirmed: true,
      })
      const zoneGrid = await vastuMapOnboardingApi.getZoneGrid(plot.id)
      onComplete(plot, zoneGrid, points)
    } catch (e) {
      setError(e.message || 'Plot save nahi ho paaya. Dobara try karo.')
    } finally {
      setSaving(false)
    }
  }

  function retraceCorners() {
    setConfirmingPlot(null)
    setPoints([])
  }

  const canFinish = points.length >= MIN_CORNERS

  return (
    <>
      <div ref={containerRef} className="w-full h-full" />

      <div className="hint">
        <b>Apne plot ke corners pe tap karo</b><br />
        Tap your plot's corners — kam se kam {MIN_CORNERS} points
      </div>

      <div className="zoombar">
        <span>{points.length}/{MIN_CORNERS}</span>
        <div className="zbsep" />
        <button type="button" className="txt" onClick={toggleSatellite}>
          {satelliteOn ? '🗺️ Street' : '🛰️ Satellite'}
        </button>
        <div className="zbsep" />
        <button type="button" className="txt" onClick={undoLastPoint} disabled={points.length === 0}>
          ↩ Undo
        </button>
      </div>

      <div className="st-card-wrap anchor-bottom">
        <div className="st-card">
          {error && <p className="text-[var(--danger)] text-sm mb-2">{error}</p>}

          {confirmingPlot ? (
            <>
              <p className="text-[var(--ink)] text-sm font-medium mb-3">
                Plot size: <span style={{ fontFamily: 'var(--fm)' }}>{confirmingPlot.dimensions.width_ft.toFixed(1)} x {confirmingPlot.dimensions.height_ft.toFixed(1)} ft</span> (auto-corrected)
              </p>
              <div className="st-btnrow" style={{ flexDirection: 'column' }}>
                <button
                  onClick={confirmCorrection}
                  disabled={saving}
                  className="btn cta on"
                >
                  {saving ? 'Save ho raha hai…' : '✓ Sahi hai, aage badho'}
                </button>
                <button
                  onClick={retraceCorners}
                  disabled={saving}
                  className="btn cta"
                >
                  ↺ Phir se trace karo
                </button>
              </div>
            </>
          ) : (
            <>
              {canFinish && (
                <input
                  type="text"
                  value={plotName}
                  onChange={e => setPlotName(e.target.value)}
                  placeholder="Ghar ka naam (e.g. Sharma Niwas)"
                  className="field mb-3"
                />
              )}

              <button
                onClick={handleDone}
                disabled={!canFinish || saving}
                className="btn cta on"
                style={{ width: '100%' }}
              >
                {saving ? 'Save ho raha hai…' : canFinish ? '✓ Ho gaya (Done)' : `${points.length}/${MIN_CORNERS} corners tap karo`}
              </button>
            </>
          )}
        </div>
      </div>
    </>
  )
}
