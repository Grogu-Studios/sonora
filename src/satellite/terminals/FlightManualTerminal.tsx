import { useState } from 'react'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileCode2,
  X,
} from 'lucide-react'
import {
  FLIGHT_MANUAL_CHAPTERS,
  type FlightManualChapter,
} from '../content/flightManual'

interface FlightManualTerminalProps {
  onClose: () => void
  onChapterNavigate?: () => void
}

function ChapterSchematic({
  type,
}: {
  type: FlightManualChapter['diagramType']
}) {
  return (
    <div className="manual-schematic" aria-hidden="true">
      <svg viewBox="0 0 420 118" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect
          x="1"
          y="1"
          width="418"
          height="116"
          rx="10"
          fill="rgba(4,14,22,0.72)"
          stroke="rgba(67,201,233,0.24)"
        />
        {type === 'orbital-overview' && (
          <>
            <circle cx="96" cy="59" r="34" stroke="#43c9e9" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="96" cy="59" r="24" fill="rgba(32,239,173,0.12)" stroke="#20efad" strokeWidth="1.5" />
            <ellipse cx="96" cy="59" rx="58" ry="18" transform="rotate(-18 96 59)" stroke="#43c9e9" strokeOpacity="0.6" />
            <circle cx="148" cy="42" r="4" fill="#20efad" />
            <line x1="168" y1="59" x2="220" y2="59" stroke="#20efad" strokeDasharray="4 3" />
            <rect x="224" y="26" width="170" height="26" rx="5" fill="rgba(32,239,173,0.1)" stroke="#20efad" strokeOpacity="0.5" />
            <text x="236" y="43" fill="#edf7f8" fontSize="9.5" fontFamily="monospace">PLANETARY UI // 3D + 2D</text>
            <rect x="224" y="64" width="170" height="26" rx="5" fill="rgba(67,201,233,0.1)" stroke="#43c9e9" strokeOpacity="0.5" />
            <text x="236" y="81" fill="#edf7f8" fontSize="9.5" fontFamily="monospace">INDEPENDENT RADIO CORE</text>
          </>
        )}
        {type === 'globe-navigation' && (
          <>
            <circle cx="110" cy="59" r="36" stroke="#43c9e9" strokeWidth="1.5" />
            <ellipse cx="110" cy="59" rx="36" ry="12" stroke="#43c9e9" strokeOpacity="0.45" />
            <ellipse cx="110" cy="59" rx="14" ry="36" stroke="#43c9e9" strokeOpacity="0.45" />
            <circle cx="122" cy="46" r="4" fill="#20efad" />
            <circle cx="122" cy="46" r="10" stroke="#20efad" strokeOpacity="0.5" />
            <text x="176" y="38" fill="#20efad" fontSize="9.5" fontFamily="monospace">DRAG  → ORBITAL ROTATION</text>
            <text x="176" y="58" fill="#43c9e9" fontSize="9.5" fontFamily="monospace">WHEEL → ZOOM-ADAPTIVE PRECISION</text>
            <text x="176" y="78" fill="#a4bbc2" fontSize="9.5" fontFamily="monospace">RAIL  → DAY/NIGHT · CLOUDS · 3D/2D</text>
            <text x="176" y="96" fill="#a4bbc2" fontSize="9.5" fontFamily="monospace">GPU   → ULTRA / BALANCED / PERF</text>
          </>
        )}
        {type === 'signal-discovery' && (
          <>
            <rect x="22" y="20" width="160" height="26" rx="13" fill="rgba(32,239,173,0.1)" stroke="#20efad" />
            <text x="38" y="37" fill="#edf7f8" fontSize="9.5" fontFamily="monospace">SEARCH [ / ] LIVE + LOCAL</text>
            <rect x="22" y="64" width="160" height="32" rx="7" fill="rgba(67,201,233,0.09)" stroke="#43c9e9" strokeOpacity="0.5" />
            <text x="36" y="84" fill="#43c9e9" fontSize="9.5" fontFamily="monospace">GENRES · COUNTRIES · HUBS</text>
            <path d="M188 34 L232 58 M188 80 L232 60" stroke="#20efad" strokeWidth="1.4" />
            <rect x="236" y="36" width="160" height="46" rx="8" fill="rgba(32,239,173,0.12)" stroke="#20efad" />
            <text x="252" y="55" fill="#20efad" fontSize="9.5" fontFamily="monospace">VERIFIED HTTPS DIRECTORY</text>
            <text x="252" y="71" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">CLUSTERED BY COORDINATES</text>
          </>
        )}
        {type === 'player-capsule' && (
          <>
            <rect x="26" y="32" width="368" height="54" rx="27" fill="rgba(7,20,30,0.85)" stroke="#20efad" strokeOpacity="0.6" />
            <circle cx="170" cy="59" r="15" fill="#20efad" />
            <polygon points="166,52 178,59 166,66" fill="#031510" />
            <rect x="210" y="52" width="3" height="14" rx="1.5" fill="#20efad" />
            <rect x="217" y="46" width="3" height="26" rx="1.5" fill="#43c9e9" />
            <rect x="224" y="50" width="3" height="18" rx="1.5" fill="#20efad" />
            <rect x="231" y="44" width="3" height="30" rx="1.5" fill="#43c9e9" />
            <rect x="238" y="53" width="3" height="12" rx="1.5" fill="#20efad" />
            <text x="48" y="55" fill="#20efad" fontSize="8.5" fontFamily="monospace">● LIVE SIGNAL</text>
            <text x="48" y="70" fill="#edf7f8" fontSize="10" fontFamily="monospace">AAC · 192k</text>
            <text x="268" y="63" fill="#a4bbc2" fontSize="9" fontFamily="monospace">FAV · LOCATE · VOL</text>
          </>
        )}
        {type === 'archive-flow' && (
          <>
            <rect x="26" y="28" width="110" height="62" rx="8" fill="rgba(32,239,173,0.1)" stroke="#20efad" />
            <text x="42" y="54" fill="#20efad" fontSize="9.5" fontFamily="monospace">FAVOURITES</text>
            <text x="42" y="70" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">HEART TO SAVE</text>
            <rect x="155" y="28" width="110" height="62" rx="8" fill="rgba(67,201,233,0.1)" stroke="#43c9e9" />
            <text x="171" y="54" fill="#43c9e9" fontSize="9.5" fontFamily="monospace">RECENT (24)</text>
            <text x="171" y="70" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">AUTO LOGGED</text>
            <rect x="284" y="28" width="110" height="62" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(164,187,194,0.4)" />
            <text x="298" y="54" fill="#edf7f8" fontSize="9.5" fontFamily="monospace">LOCAL STORAGE</text>
            <text x="298" y="70" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">ZERO ACCOUNTS</text>
          </>
        )}
        {type === 'intelligence-loop' && (
          <>
            <rect x="20" y="18" width="112" height="24" rx="5" fill="rgba(67,201,233,0.12)" stroke="#43c9e9" />
            <text x="30" y="33" fill="#43c9e9" fontSize="8.5" fontFamily="monospace">CONN MONITOR</text>
            <rect x="20" y="48" width="112" height="24" rx="5" fill="rgba(32,239,173,0.12)" stroke="#20efad" />
            <text x="30" y="63" fill="#20efad" fontSize="8.5" fontFamily="monospace">AUDIO CLOCK</text>
            <rect x="20" y="78" width="112" height="24" rx="5" fill="rgba(245,185,91,0.12)" stroke="#f5b95b" />
            <text x="30" y="93" fill="#f5b95b" fontSize="8.5" fontFamily="monospace">APP LIFECYCLE</text>
            <path d="M134 30 L176 59 M134 60 L176 59 M134 90 L176 59" stroke="#43c9e9" strokeOpacity="0.6" />
            <rect x="178" y="34" width="110" height="50" rx="8" fill="rgba(32,239,173,0.14)" stroke="#20efad" />
            <text x="190" y="55" fill="#edf7f8" fontSize="9" fontFamily="monospace">INTELLIGENCE</text>
            <text x="190" y="70" fill="#20efad" fontSize="8.5" fontFamily="monospace">RULES ENGINE</text>
            <line x1="290" y1="59" x2="314" y2="59" stroke="#20efad" />
            <rect x="316" y="34" width="84" height="50" rx="8" fill="rgba(67,201,233,0.1)" stroke="#43c9e9" />
            <text x="326" y="55" fill="#43c9e9" fontSize="8.5" fontFamily="monospace">RECOVERY</text>
            <text x="326" y="70" fill="#a4bbc2" fontSize="8" fontFamily="monospace">MAX 3 RETRIES</text>
          </>
        )}
        {type === 'diagnostics-tree' && (
          <>
            <rect x="24" y="24" width="166" height="70" rx="8" fill="rgba(67,201,233,0.1)" stroke="#43c9e9" />
            <text x="38" y="45" fill="#43c9e9" fontSize="9.5" fontFamily="monospace">CONSOLE [SHIFT+I]</text>
            <text x="38" y="63" fill="#edf7f8" fontSize="8.5" fontFamily="monospace">• LIVE TIMELINE (ms)</text>
            <text x="38" y="79" fill="#edf7f8" fontSize="8.5" fontFamily="monospace">• RELIABILITY SCORE</text>
            <line x1="194" y1="59" x2="226" y2="59" stroke="#20efad" />
            <rect x="230" y="24" width="166" height="70" rx="8" fill="rgba(32,239,173,0.1)" stroke="#20efad" />
            <text x="244" y="45" fill="#20efad" fontSize="9.5" fontFamily="monospace">OPERATOR ACTIONS</text>
            <text x="244" y="63" fill="#edf7f8" fontSize="8.5" fontFamily="monospace">RETRY · DIAGNOSE</text>
            <text x="244" y="79" fill="#edf7f8" fontSize="8.5" fontFamily="monospace">TEST URL · ALTERNATIVE</text>
          </>
        )}
        {type === 'command-matrix' && (
          <>
            <rect x="22" y="22" width="86" height="32" rx="6" fill="rgba(32,239,173,0.12)" stroke="#20efad" />
            <text x="48" y="42" fill="#20efad" fontSize="11" fontFamily="monospace">[ / ]</text>
            <rect x="118" y="22" width="90" height="32" rx="6" fill="rgba(67,201,233,0.12)" stroke="#43c9e9" />
            <text x="131" y="42" fill="#43c9e9" fontSize="10" fontFamily="monospace">SHIFT + I</text>
            <rect x="218" y="22" width="90" height="32" rx="6" fill="rgba(67,201,233,0.12)" stroke="#43c9e9" />
            <text x="231" y="42" fill="#43c9e9" fontSize="10" fontFamily="monospace">SHIFT + P</text>
            <rect x="318" y="22" width="80" height="32" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(164,187,194,0.45)" />
            <text x="342" y="42" fill="#edf7f8" fontSize="10" fontFamily="monospace">ESC</text>
            <text x="32" y="74" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">SEARCH</text>
            <text x="122" y="74" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">INTELLIGENCE</text>
            <text x="234" y="74" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">PERF HUD</text>
            <text x="336" y="74" fill="#a4bbc2" fontSize="8.5" fontFamily="monospace">CLOSE</text>
            <text x="22" y="100" fill="#20efad" fontSize="8.5" fontFamily="monospace">GENRE BAR: MOUSE WHEEL · CHEVRONS · LEFT / RIGHT ARROWS</text>
          </>
        )}
      </svg>
    </div>
  )
}

export function FlightManualTerminal({
  onClose,
  onChapterNavigate,
}: FlightManualTerminalProps) {
  const [chapterIdx, setChapterIdx] = useState(0)
  const chapter = FLIGHT_MANUAL_CHAPTERS[chapterIdx]

  const goTo = (idx: number) => {
    setChapterIdx(idx)
    onChapterNavigate?.()
  }

  return (
    <section
      className="holo-terminal-window manual-window"
      role="dialog"
      aria-label="Terminal 03: SONORA Operations Manual"
    >
      <div className="holo-window-head">
        <div className="holo-head-meta">
          <span className="holo-code">
            <BookOpen size={13} />
            TERMINAL 03 // FLIGHT MANUAL
          </span>
          <h2>SONORA OPERATIONS MANUAL</h2>
          <p>SONORA-01 CLASSIFIED TECHNICAL &amp; FLIGHT DOCUMENTATION</p>
        </div>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close SONORA Operations Manual"
        >
          <X size={16} />
        </button>
      </div>

      <div className="manual-layout">
        <nav className="manual-toc" aria-label="Manual chapters">
          {FLIGHT_MANUAL_CHAPTERS.map((item, idx) => (
            <button
              key={item.number}
              type="button"
              className={
                idx === chapterIdx ? 'manual-toc-btn active' : 'manual-toc-btn'
              }
              onClick={() => goTo(idx)}
            >
              <span className="mono toc-num">{item.number}</span>
              <span className="toc-title">{item.title}</span>
            </button>
          ))}
        </nav>

        <article className="manual-reader">
          <div className="manual-chapter-head">
            <span className="mono chapter-code">
              <FileCode2 size={12} />
              {chapter.code}
            </span>
            <h3>
              {chapter.number}. {chapter.title}
            </h3>
            <p className="manual-summary">{chapter.summary}</p>
          </div>

          <ChapterSchematic type={chapter.diagramType} />

          <div className="manual-sections">
            {chapter.sections.map((sec) => (
              <div key={sec.heading} className="manual-section-block">
                <h4>{sec.heading}</h4>
                <p>{sec.body}</p>
                {sec.bullets && (
                  <ul>
                    {sec.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {sec.callout && (
                  <div className="manual-callout mono">{sec.callout}</div>
                )}
              </div>
            ))}
          </div>

          <div className="manual-footer-nav">
            <button
              type="button"
              className="chip-btn"
              disabled={chapterIdx === 0}
              onClick={() => goTo(Math.max(0, chapterIdx - 1))}
            >
              <ChevronLeft size={13} />
              <span>Previous Chapter</span>
            </button>
            <span className="mono manual-page-indicator">
              CH {chapter.number} / 08
            </span>
            <button
              type="button"
              className="chip-btn active"
              disabled={chapterIdx === FLIGHT_MANUAL_CHAPTERS.length - 1}
              onClick={() =>
                goTo(Math.min(FLIGHT_MANUAL_CHAPTERS.length - 1, chapterIdx + 1))
              }
            >
              <span>Next Chapter</span>
              <ChevronRight size={13} />
            </button>
          </div>
        </article>
      </div>
    </section>
  )
}
