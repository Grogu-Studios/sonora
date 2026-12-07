import { useState } from 'react'
import { BookMarked, Compass, Radio, Sparkles, X } from 'lucide-react'
import { MISSION_ARCHIVES_CONFIG } from '../content/visionContent'

interface VisionTerminalProps {
  onClose: () => void
  onChapterNavigate?: () => void
}

export function VisionTerminal({
  onClose,
  onChapterNavigate,
}: VisionTerminalProps) {
  const [activeId, setActiveId] = useState<string>('statement')
  const activeChapter =
    MISSION_ARCHIVES_CONFIG.chapters.find((c) => c.id === activeId) ?? null

  const selectSection = (id: string) => {
    setActiveId(id)
    onChapterNavigate?.()
  }

  return (
    <section
      className="holo-terminal-window manual-window mission-archives-window"
      role="dialog"
      aria-label="Terminal 02: Mission Archives — Why We Built SONORA"
    >
      <div className="holo-window-head">
        <div className="holo-head-meta">
          <span className="holo-code">
            <Sparkles size={13} aria-hidden="true" />
            {MISSION_ARCHIVES_CONFIG.terminalCode}
          </span>
          <h2>
            {MISSION_ARCHIVES_CONFIG.archiveTitle} ·{' '}
            <span className="mission-title-accent">
              {MISSION_ARCHIVES_CONFIG.title}
            </span>
          </h2>
          <p>{MISSION_ARCHIVES_CONFIG.subtitle}</p>
        </div>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close Mission Archives terminal"
        >
          <X size={16} />
        </button>
      </div>

      <div className="manual-layout">
        <aside className="manual-toc" aria-label="Mission Archives chapters">
          <button
            type="button"
            className={
              activeId === 'statement'
                ? 'manual-toc-btn active'
                : 'manual-toc-btn'
            }
            onClick={() => selectSection('statement')}
          >
            <span className="mono toc-num">00</span>
            <span className="toc-title">Mission Statement</span>
          </button>

          {MISSION_ARCHIVES_CONFIG.chapters.map((chapter, idx) => (
            <button
              key={chapter.id}
              type="button"
              className={
                activeId === chapter.id
                  ? 'manual-toc-btn active'
                  : 'manual-toc-btn'
              }
              onClick={() => selectSection(chapter.id)}
            >
              <span className="mono toc-num">0{idx + 1}</span>
              <span className="toc-title">{chapter.title}</span>
            </button>
          ))}
        </aside>

        <article className="manual-reader mission-archive-reader">
          {activeId === 'statement' ? (
            <div className="mission-statement-view">
              <div className="mission-statement-badge mono">
                <Radio size={13} aria-hidden="true" />
                <span>WHY WE BUILT SONORA // OFFICIAL MISSION STATEMENT</span>
              </div>

              <div className="mission-quote-monolith">
                {MISSION_ARCHIVES_CONFIG.statementParagraphs.map((para, i) => (
                  <p
                    key={i}
                    className={
                      i === MISSION_ARCHIVES_CONFIG.statementParagraphs.length - 1
                        ? 'mission-para-final'
                        : para.includes('\n')
                          ? 'mission-para-triad'
                          : 'mission-para'
                    }
                  >
                    {para.split('\n').map((line, lineIdx) => (
                      <span key={lineIdx}>
                        {line}
                        {lineIdx < para.split('\n').length - 1 && <br />}
                      </span>
                    ))}
                  </p>
                ))}
              </div>

              <div className="mission-tagline-strip mono">
                <Compass size={14} aria-hidden="true" />
                <span>{MISSION_ARCHIVES_CONFIG.tagline.toUpperCase()}</span>
              </div>
            </div>
          ) : (
            activeChapter && (
              <div className="mission-chapter-view">
                <div className="manual-chapter-head">
                  <span className="chapter-code mono">
                    <BookMarked size={12} aria-hidden="true" />
                    {activeChapter.code} // {activeChapter.eyebrow}
                  </span>
                  <h3>{activeChapter.title}</h3>
                </div>

                <div className="mission-chapter-body">
                  {activeChapter.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>

                <div className="mission-highlights-box">
                  <span className="mono highlights-label">KEY PILLARS</span>
                  <ul>
                    {activeChapter.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          )}
        </article>
      </div>
    </section>
  )
}
