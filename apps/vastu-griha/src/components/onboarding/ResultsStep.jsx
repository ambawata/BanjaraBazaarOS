import { useEffect, useState } from 'react'
import { vastuVerdictApi } from '../../lib/api'

// Plain-English compass labels, matching the task's own example ("Kitchen
// South-East mein hai") — no degree numbers, no zone_16/zone_32 jargon
// anywhere on this screen.
const ZONE_LABELS = {
  N: 'North', NE: 'North-East', E: 'East', SE: 'South-East',
  S: 'South', SW: 'South-West', W: 'West', NW: 'North-West',
  CENTER: 'Center',
}

export default function ResultsStep({ plot, taggedRooms }) {
  const [verdicts, setVerdicts] = useState(null)
  const [verdictError, setVerdictError] = useState(null)

  useEffect(() => {
    if (!plot || taggedRooms.length === 0) return
    // Verdict Layer endpoint exists on this branch (merged — see PR
    // description). If a future deploy of this wizard runs against a
    // backend where it's NOT merged yet, this fetch fails gracefully and
    // the plain facing-direction cards still render — see the
    // "Vastu Report jald aa raha hai" fallback below, exactly as the task
    // specifies for that case.
    vastuVerdictApi.getVerdicts(plot.id)
      .then(setVerdicts)
      .catch(e => setVerdictError(e.message))
  }, [plot, taggedRooms])

  function verdictsForRoom(roomId) {
    if (!verdicts) return []
    return verdicts.verdicts.filter(v => v.entity_type === 'room' && v.entity_id === roomId)
  }

  return (
    <div>
      <h3>Aapka result</h3>
      <p className="st-sub">Your result</p>

      {taggedRooms.length === 0 ? (
        <p className="text-[var(--ink-soft)] text-sm">
          Aapka plot save ho gaya! Koi room tag nahi kiya — koi baat nahi,
          baad mein "Advanced view" se add kar sakte ho.
        </p>
      ) : (
        taggedRooms.map((room, i) => {
          const roomVerdicts = verdictsForRoom(room.roomId)
          return (
            <div key={i} className="st-result">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{room.emoji}</span>
                <p className="text-[var(--ink)] text-sm font-semibold">
                  {room.label} <span className="text-[var(--orange-dark)]">{ZONE_LABELS[room.zone] || room.zone}</span> mein hai
                </p>
              </div>

              {!verdicts && !verdictError && (
                <p className="text-[var(--ink-faint)] text-xs mt-2">Vastu Report jald aa raha hai…</p>
              )}

              {verdictError && (
                <p className="text-[var(--ink-faint)] text-xs mt-2">Vastu Report jald aa raha hai</p>
              )}

              {verdicts && roomVerdicts.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {roomVerdicts.map((v, vi) => (
                    <div
                      key={vi}
                      className="rounded-[9px] px-3 py-2 text-sm flex items-start gap-2"
                      style={{ background: v.shubh_ashubh === 'shubh' ? '#E7F3EC' : '#FBEAEA', color: v.shubh_ashubh === 'shubh' ? 'var(--success)' : 'var(--danger)' }}
                    >
                      <span>{v.shubh_ashubh === 'shubh' ? '✓' : '⚠'}</span>
                      <div className="flex-1">
                        <p className="font-medium">
                          {v.shubh_ashubh === 'shubh' ? 'Accha hai (Good)' : 'Dhyaan rakho (Caution)'}
                        </p>
                        {v.product_cta && (
                          <a href={v.product_cta.url} className="text-[var(--orange-dark)] text-xs underline mt-1 inline-block">
                            🛒 {v.product_cta.label}
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {verdicts && roomVerdicts.length === 0 && (
                <p className="text-[var(--ink-faint)] text-xs mt-2">Is room ke liye abhi koi Vastu tip nahi hai.</p>
              )}
            </div>
          )
        })
      )}
    </div>
  )
}
