import { BrainCircuit, Compass, Cpu, ShieldCheck, Users, X } from 'lucide-react'
import {
  FOUNDING_CREW_CONFIG,
  type FoundingCrewMember,
} from '../content/crewManifest'

interface CrewManifestTerminalProps {
  onClose: () => void
}

function CrewEmblem({ member }: { member: FoundingCrewMember }) {
  if (member.id === 'grogu-studios') return <Compass size={22} aria-hidden="true" />
  if (member.id === 'chatgpt') return <BrainCircuit size={22} aria-hidden="true" />
  return <Cpu size={22} aria-hidden="true" />
}

export function CrewManifestTerminal({ onClose }: CrewManifestTerminalProps) {
  return (
    <section
      className="holo-terminal-window founding-crew-window"
      role="dialog"
      aria-label="Terminal 01: Founding Crew"
    >
      <div className="holo-window-head">
        <div className="holo-head-meta">
          <span className="holo-code">
            <Users size={13} aria-hidden="true" />
            {FOUNDING_CREW_CONFIG.terminalCode}
          </span>
          <h2>{FOUNDING_CREW_CONFIG.title}</h2>
          <p>{FOUNDING_CREW_CONFIG.subtitle}</p>
        </div>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close Founding Crew terminal"
        >
          <X size={16} />
        </button>
      </div>

      <div className="holo-window-body crew-terminal-body">
        <div className="manifest-notice mono">
          <ShieldCheck size={13} aria-hidden="true" />
          <span>{FOUNDING_CREW_CONFIG.transparencyNote}</span>
        </div>

        <div className="founding-crew-grid">
          {FOUNDING_CREW_CONFIG.members.map((member) => (
            <article
              key={member.id}
              className={`crew-id-card accent-${member.accent}`}
            >
              <span className="crew-scan-beam" aria-hidden="true" />

              <div className="crew-card-top">
                <span className="mono crew-member-code">{member.memberCode}</span>
                <span
                  className={
                    member.entityKind === 'human-studio'
                      ? 'crew-entity-pill studio'
                      : 'crew-entity-pill ai'
                  }
                >
                  {member.entityLabel}
                </span>
              </div>

              <div className="crew-identity-row">
                <div className={`crew-emblem-badge accent-${member.accent}`}>
                  <CrewEmblem member={member} />
                </div>
                <div className="crew-name-block">
                  <h3>{member.name}</h3>
                  <span className="mono crew-signal-code">{member.signalCode}</span>
                </div>
              </div>

              <div className="crew-meta-strip mono">
                <div>
                  <label>DESIGNATION</label>
                  <strong>{member.designation}</strong>
                </div>
                <div>
                  <label>DEPARTMENT</label>
                  <strong>{member.department}</strong>
                </div>
              </div>

              <div className="crew-bio-paragraphs">
                {member.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="crew-focus-tags">
                {member.focusAreas.map((area) => (
                  <span key={area} className="tag-pill">
                    {area}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>

        <footer className="founding-crew-closing">
          <p className="closing-line-main">{FOUNDING_CREW_CONFIG.closingLines[0]}</p>
          <p className="closing-line-triad mono">
            {FOUNDING_CREW_CONFIG.closingLines[1]}
          </p>
          <p className="closing-line-final">{FOUNDING_CREW_CONFIG.closingLines[2]}</p>
        </footer>
      </div>
    </section>
  )
}
