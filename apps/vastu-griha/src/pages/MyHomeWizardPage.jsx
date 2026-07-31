import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import AddressSearchStep from '../components/onboarding/AddressSearchStep'
import TraceBoundaryStep from '../components/onboarding/TraceBoundaryStep'
import RoomTaggingStep from '../components/onboarding/RoomTaggingStep'
import ResultsStep from '../components/onboarding/ResultsStep'
import './meraGhar.css'

// Consumer-friendly onboarding wizard — the "easy mode" alternative to
// /vastu-griha/geometry-tool (which stays exactly as-is, untouched, for
// Vastu consultants / power users who want raw coordinates and manual
// True North calibration). See CORE UX PRINCIPLE in the task this was
// built from: tracing directly on a real satellite map makes the geometry
// inherently north-up, so every technical concept (coordinates, bearing,
// confidence tier, rotation) is hidden end-to-end in this flow — the
// backend (VastuMapOnboardingService) still computes all of it, this page
// and its child steps never render any of it.
//
// Shell chrome (docked sidebar / floating tool rail / dot-grid paper
// canvas) is styled after the reference Vastu Griha editor app so the
// wizard feels like the same product family — see meraGhar.css. Only the
// visual frame is borrowed; the step-by-step state machine below is
// unchanged.
const STEPS = [
  { n: 1, label: 'Address', desc: 'Apna address search karo ya current location use karo.', icon: 'pin' },
  { n: 2, label: 'Boundary', desc: 'Map par apne plot ke corners pe tap karo.', icon: 'trace' },
  { n: 3, label: 'Rooms', desc: 'Grid mein tap karke apne rooms ki jagah batao.', icon: 'grid' },
  { n: 4, label: 'Result', desc: 'Apna Vastu result aur tips dekho.', icon: 'check' },
]

const RING_CIRCUMFERENCE = 84.8 // 2*PI*13.5, matches the reference score-ring math

export default function MyHomeWizardPage() {
  const [step, setStep] = useState(1)
  const [location, setLocation] = useState(null)
  const [addressLabel, setAddressLabel] = useState('')
  const [plot, setPlot] = useState(null)
  const [zoneGrid, setZoneGrid] = useState(null)
  const [taggedRooms, setTaggedRooms] = useState([])
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function handleLocationChosen(loc, label) {
    setLocation(loc)
    setAddressLabel(label)
    setStep(2)
  }

  function handleBoundaryDone(createdPlot, grid) {
    setPlot(createdPlot)
    setZoneGrid(grid)
    setStep(3)
  }

  function handleRoomsComplete(rooms) {
    setTaggedRooms(rooms)
    setStep(4)
  }

  function handleSkipRooms() {
    setTaggedRooms([])
    setStep(4)
  }

  const current = STEPS[step - 1]
  const dashoffset = RING_CIRCUMFERENCE * (1 - step / STEPS.length)

  return (
    <div className="mera-ghar mg-shell">
      <button className="mg-sbToggle" onClick={() => setSidebarOpen(true)} aria-label="Menu">
        <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <div className={`mg-sbBackdrop ${sidebarOpen ? 'mg-show' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`mg-sidebar ${sidebarOpen ? 'mg-open' : ''}`}>
        <div className="mg-sb-top">
          <div className="mg-sb-brand">
            <div className="mg-logo">MG</div>
            <div className="mg-sb-brand-text">
              <span className="mg-sb-title">Mera Ghar</span>
              <span className="mg-sb-sub">VASTU GRIHA · EASY MODE</span>
            </div>
          </div>
          <div className="mg-sb-progress">
            <div className="mg-ring">
              <svg width="34" height="34" viewBox="0 0 34 34">
                <circle cx="17" cy="17" r="13.5" fill="none" stroke="#F0E8D8" strokeWidth="3.5" />
                <circle
                  cx="17" cy="17" r="13.5" fill="none" stroke="#E08A3C" strokeWidth="3.5"
                  strokeLinecap="round" strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={dashoffset}
                  style={{ transition: 'stroke-dashoffset .5s cubic-bezier(.22,1,.36,1)' }}
                />
              </svg>
              <div className="mg-ring-val">{step}/4</div>
            </div>
            <div className="mg-sb-progress-txt">
              <b>STEP {step} OF 4</b>
              <span>{current.label.toUpperCase()}</span>
            </div>
          </div>
        </div>

        <nav className="mg-sb-scroll">
          {STEPS.map(s => {
            const state = s.n === step ? 'mg-active' : s.n < step ? 'mg-done' : 'mg-upcoming'
            return (
              <div key={s.n} className={`mg-sb-cat ${state}`}>
                <button className="mg-sb-cat-head" type="button" disabled>
                  <span className="mg-sb-cat-num">{s.n < step ? '✓' : s.n}</span>
                  <span className="mg-sb-cat-label">{s.label}</span>
                  <svg className="mg-sb-chev" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
                </button>
                <div className="mg-sb-cat-body">
                  <div className="mg-sb-cat-inner">{s.desc}</div>
                </div>
              </div>
            )
          })}
        </nav>

        <div className="mg-sb-footer">
          <Link
            to={plot ? `/vastu-griha/geometry-tool?plot_id=${plot.id}` : '/vastu-griha/geometry-tool'}
            className="mg-sb-footer-link"
          >
            Advanced/Technical view (exact coordinates &amp; degrees)
          </Link>
        </div>
      </aside>

      <div className={`mg-canvas-area ${step === 2 ? 'mg-no-scroll' : ''}`}>
        <div className="mg-toolrail">
          {STEPS.map((s, i) => (
            <Fragment key={s.n}>
              <button type="button" disabled className={s.n === step ? 'mg-on' : s.n < step ? 'mg-done' : ''} title={s.label}>
                <StepIcon icon={s.icon} />
              </button>
              {i < STEPS.length - 1 && <div className="mg-rsep" />}
            </Fragment>
          ))}
        </div>

        <div className={`mg-paper-wrap ${step === 2 ? 'mg-full' : ''}`}>
          <div className={`mg-paper ${step === 2 ? 'mg-map-stage' : ''}`}>
            {step === 1 && <AddressSearchStep onLocationChosen={handleLocationChosen} />}
            {step === 2 && (
              <TraceBoundaryStep center={location} addressLabel={addressLabel} onComplete={handleBoundaryDone} />
            )}
            {step === 3 && (
              <RoomTaggingStep plot={plot} zoneGrid={zoneGrid} onComplete={handleRoomsComplete} onSkip={handleSkipRooms} />
            )}
            {step === 4 && <ResultsStep plot={plot} taggedRooms={taggedRooms} />}
          </div>
        </div>

        <div className="mg-statusbar">
          <span>Mera Ghar · Step {step}/4 · {current.label}</span>
        </div>
      </div>
    </div>
  )
}

function StepIcon({ icon }) {
  const paths = {
    pin: <><path d="M12 21s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="9" r="2.4" /></>,
    trace: <><path d="M4 8l5-4 6 3 5-3" /><path d="M4 8v10l5 4 6-3 5 3V8" /><path d="M9 4v14M15 7v14" /></>,
    grid: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v18M15 3v18M3 9h18M3 15h18" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="M8.5 12.5l2.3 2.3L15.5 9.5" /></>,
  }
  return <svg viewBox="0 0 24 24">{paths[icon]}</svg>
}
