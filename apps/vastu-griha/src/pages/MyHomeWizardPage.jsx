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
// Shell chrome below reuses the reference Vastu Griha app's own class
// names and CSS verbatim (.sidebar/.sb-*/.zoombar/.toolrail/.st-card —
// see meraGhar.css header comment for the short list of adaptations that
// were unavoidable). Only the visual frame is borrowed; the step-by-step
// state machine is unchanged.
const STEPS = [
  { n: 1, label: 'Address', desc: 'Apna address search karo ya current location use karo.', icon: 'pin' },
  { n: 2, label: 'Boundary', desc: 'Map par apne plot ke corners pe tap karo.', icon: 'trace' },
  { n: 3, label: 'Rooms', desc: 'Grid mein tap karke apne rooms ki jagah batao.', icon: 'grid' },
  { n: 4, label: 'Result', desc: 'Apna Vastu result aur tips dekho.', icon: 'check' },
]

const RING_CIRCUMFERENCE = 84.8 // 2*PI*13.5 — same ring math as the reference's .sb-scorewrap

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
    <div className="mera-ghar">
      <button className="sbToggle" onClick={() => setSidebarOpen(true)} aria-label="Menu">
        <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <div className={`sbBackdrop ${sidebarOpen ? 'show' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`sidebar ${sidebarOpen ? 'mopen' : ''}`}>
        <div className="sb-top">
          <div className="sb-brand">
            <div className="logo">MG</div>
            <div className="sb-brand-text">
              <input type="text" value="Mera Ghar" readOnly />
              <span className="sb-sub">VASTU GRIHA · EASY MODE</span>
            </div>
          </div>
          <div className="sb-scorewrap">
            <div className="ring">
              <svg width="34" height="34" viewBox="0 0 34 34">
                <circle cx="17" cy="17" r="13.5" fill="none" stroke="#F0E8D8" strokeWidth="3.5" />
                <circle
                  cx="17" cy="17" r="13.5" fill="none" stroke="#E08A3C" strokeWidth="3.5"
                  strokeLinecap="round" strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={dashoffset}
                  style={{ transition: 'stroke-dashoffset .5s cubic-bezier(.22,1,.36,1)' }}
                />
              </svg>
              <div className="v">{step}/4</div>
            </div>
            <div className="sb-score-txt">
              <b>STEP {step} OF 4</b>
              <span>{current.label.toUpperCase()}</span>
            </div>
          </div>
        </div>

        <nav className="sb-scroll">
          {STEPS.map(s => (
            <div key={s.n} className={`sb-cat ${s.n === step ? 'open' : ''}`}>
              <button className="sb-cat-head" type="button" disabled>
                {s.label}
                <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
              </button>
              <div className="sb-cat-body">
                <div className="sb-cat-inner">{s.desc}</div>
              </div>
            </div>
          ))}
        </nav>

        <div className="sb-footer">
          <Link
            to={plot ? `/vastu-griha/geometry-tool?plot_id=${plot.id}` : '/vastu-griha/geometry-tool'}
            className="btn"
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}
          >
            Advanced/Technical view (exact coordinates &amp; degrees)
          </Link>
        </div>
      </aside>

      <div className="canvas-area">
        <div className="toolrail">
          {STEPS.map((s, i) => (
            <Fragment key={s.n}>
              <button type="button" disabled className={s.n === step ? 'on' : ''} title={s.label}>
                <StepIcon icon={s.icon} />
              </button>
              {i < STEPS.length - 1 && <div className="rsep" />}
            </Fragment>
          ))}
        </div>

        {step === 1 && (
          <div className="st-card-wrap">
            <div className="st-card">
              <AddressSearchStep onLocationChosen={handleLocationChosen} />
            </div>
          </div>
        )}
        {step === 2 && (
          <TraceBoundaryStep center={location} addressLabel={addressLabel} onComplete={handleBoundaryDone} />
        )}
        {step === 3 && (
          <div className="st-card-wrap">
            <div className="st-card">
              <RoomTaggingStep plot={plot} zoneGrid={zoneGrid} onComplete={handleRoomsComplete} onSkip={handleSkipRooms} />
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="st-card-wrap">
            <div className="st-card">
              <ResultsStep plot={plot} taggedRooms={taggedRooms} />
            </div>
          </div>
        )}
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
