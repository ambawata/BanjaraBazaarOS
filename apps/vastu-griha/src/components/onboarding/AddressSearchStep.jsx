import { useEffect, useRef, useState } from 'react'
import { searchAddress, getBrowserLocation } from '../../lib/nominatim'
import { GEOCODE_DEBOUNCE_MS } from '../../config/onboarding'

export default function AddressSearchStep({ onLocationChosen }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState(null)
  const debounceTimer = useRef(null)

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)

    if (query.trim().length < 3) {
      setResults([])
      return
    }

    // Debounced per Nominatim's ~1 req/sec usage policy — see
    // config/onboarding.js GEOCODE_DEBOUNCE_MS for the scaling-limitation
    // note (self-host or swap to a paid geocoder if traffic grows).
    debounceTimer.current = setTimeout(async () => {
      setSearching(true)
      setError(null)
      try {
        const found = await searchAddress(query)
        setResults(found)
      } catch (e) {
        setError('Address search abhi kaam nahi kar raha. Thodi der baad try karo.')
      } finally {
        setSearching(false)
      }
    }, GEOCODE_DEBOUNCE_MS)

    return () => clearTimeout(debounceTimer.current)
  }, [query])

  async function handleUseMyLocation() {
    setLocating(true)
    setError(null)
    try {
      const loc = await getBrowserLocation()
      onLocationChosen(loc, 'Aapki current location')
    } catch (e) {
      setError(e.message)
    } finally {
      setLocating(false)
    }
  }

  return (
    <div>
      <h3>Apna ghar dhoondo</h3>
      <p className="st-sub">Find your home on the map</p>

      <div className="relative mb-3">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Apna address type karo..."
          className="field"
          autoFocus
        />
        {searching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-faint)] text-xs">…</span>
        )}
      </div>

      {results.length > 0 && (
        <div className="st-gps mb-3" style={{ padding: 0, overflow: 'hidden' }}>
          {results.map((r, i) => (
            <button
              key={i}
              onClick={() => onLocationChosen({ lat: r.lat, lng: r.lng }, r.displayName)}
              className="w-full text-left px-3 py-2.5 text-sm text-[var(--ink)] hover:bg-[var(--orange-dim)]"
              style={{ borderTop: i > 0 ? '1px solid var(--line)' : 'none' }}
            >
              📍 {r.displayName}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-[var(--danger)] text-sm text-center mt-2">{error}</p>}

      <div className="flex items-center gap-3 my-3">
        <div className="flex-1 h-px bg-[var(--line)]" />
        <span className="text-[var(--ink-faint)] text-xs">ya</span>
        <div className="flex-1 h-px bg-[var(--line)]" />
      </div>

      <button
        onClick={handleUseMyLocation}
        disabled={locating}
        className="btn cta on"
        style={{ width: '100%' }}
      >
        {locating ? 'Location dhoondh rahe hain…' : '📍 Mera location use karo'}
      </button>
    </div>
  )
}
