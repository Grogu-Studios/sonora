import { useMemo, useState } from 'react'
import { Check, Grid2x2, Radio, ShieldCheck, Sparkles } from 'lucide-react'
import {
  AVATAR_CATALOG,
  DEFAULT_AVATAR_ID,
  getAvatarById,
} from '../core/avatars/catalog'
import { validateExplorerName } from '../core/guardian/security'
import { AvatarChamber } from './AvatarChamber'

interface ExplorerOnboardingModalProps {
  open: boolean
  onComplete: (name: string, avatarId: string) => Promise<void>
}

// One representative showcase avatar from each of the 8 categories for instant quick selection
const QUICK_PICK_IDS = [
  'ast-01',
  'exp-01',
  'aln-01',
  'rob-01',
  'plt-01',
  'cos-01',
  'cmd-01',
  'mys-01',
]

export function ExplorerOnboardingModal({
  open,
  onComplete,
}: ExplorerOnboardingModalProps) {
  const [nameInput, setNameInput] = useState('')
  const [avatarId, setAvatarId] = useState(DEFAULT_AVATAR_ID)
  const [showChamber, setShowChamber] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [phase, setPhase] = useState<'form' | 'established'>('form')
  const [confirmedName, setConfirmedName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const selectedAvatar = useMemo(() => getAvatarById(avatarId), [avatarId])
  const quickAvatars = useMemo(
    () =>
      QUICK_PICK_IDS.map(
        (id) => AVATAR_CATALOG.find((a) => a.id === id) ?? AVATAR_CATALOG[0],
      ),
    [],
  )

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    const check = validateExplorerName(nameInput)
    if (!check.valid) {
      setError(check.error ?? 'Please enter a valid Explorer callsign.')
      return
    }
    setError(null)
    setIsSubmitting(true)
    setConfirmedName(check.sanitized)
    setPhase('established')
    try {
      await onComplete(check.sanitized, avatarId)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="explorer-onboarding-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="SONORA Planetary Network — Explorer Initialisation"
    >
      <div
        className={
          showChamber
            ? 'explorer-onboarding-card chamber-expanded'
            : 'explorer-onboarding-card'
        }
      >
        {phase === 'established' ? (
          <div className="onboarding-established" aria-live="polite">
            <div className="established-avatar-ring">
              <img
                src={selectedAvatar.assetPath}
                alt={selectedAvatar.name}
                width={104}
                height={104}
              />
            </div>
            <span className="mono onboarding-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              IDENTITY LOCKED · EXPLORER {confirmedName.toUpperCase()}
            </span>
            <h1>EXPLORER PROFILE ESTABLISHED.</h1>
            <p className="onboarding-established-sub">
              YOUR JOURNEY BEGINS NOW.
            </p>
          </div>
        ) : showChamber ? (
          <div className="onboarding-chamber-wrap">
            <div className="onboarding-chamber-head">
              <div>
                <span className="mono onboarding-eyebrow">
                  THE AVATAR UNIVERSE · 100 ORIGINAL SPACE AVATARS
                </span>
                <h2>CHOOSE YOUR SPACE AVATAR</h2>
              </div>
              <button
                type="button"
                className="chip-btn"
                onClick={() => setShowChamber(false)}
              >
                Back to Identity
              </button>
            </div>

            <AvatarChamber
              selectedAvatarId={avatarId}
              confirmLabel="USE THIS AVATAR"
              compact
              onSelect={(avatar) => {
                setAvatarId(avatar.id)
                setShowChamber(false)
              }}
              onCancel={() => setShowChamber(false)}
            />
          </div>
        ) : (
          <form className="onboarding-form" onSubmit={(e) => void handleSubmit(e)}>
            <div className="onboarding-header">
              <span className="mono onboarding-eyebrow">
                <Radio size={12} aria-hidden="true" />
                SONORA PLANETARY NETWORK
              </span>
              <div className="mono onboarding-transmission">
                TRANSMISSION RECEIVED.
              </div>
              <h1>WELCOME, EXPLORER.</h1>
              <p className="onboarding-prompt">
                “Before we begin, how should we identify you?”
              </p>
            </div>

            <div className="onboarding-identity-grid">
              <div className="onboarding-selected-avatar">
                <div className="onboarding-avatar-frame">
                  <img
                    src={selectedAvatar.assetPath}
                    alt={`${selectedAvatar.name} — ${selectedAvatar.designation}`}
                    width={112}
                    height={112}
                  />
                </div>
                <div className="onboarding-avatar-caption">
                  <strong>{selectedAvatar.name}</strong>
                  <small className="mono">{selectedAvatar.designation}</small>
                </div>
                <button
                  type="button"
                  className="chip-btn browse-all-avatars-btn"
                  onClick={() => setShowChamber(true)}
                >
                  <Grid2x2 size={13} aria-hidden="true" />
                  <span>Browse All 100 Avatars</span>
                </button>
              </div>

              <div className="onboarding-fields">
                <label className="onboarding-field-label" htmlFor="explorer-callsign-input">
                  <span className="mono">EXPLORER CALLSIGN (PSEUDONYM)</span>
                  <input
                    id="explorer-callsign-input"
                    type="text"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value)
                      if (error) setError(null)
                    }}
                    placeholder="e.g. Nova, Orion, Vega…"
                    maxLength={24}
                    autoFocus
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <small className="onboarding-field-hint">
                    Use a pseudonym or callsign. Real names are never required.
                  </small>
                </label>

                {error && (
                  <p className="onboarding-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="onboarding-quick-avatars">
                  <div className="onboarding-quick-head mono">
                    <span>QUICK AVATAR SELECTION</span>
                    <button
                      type="button"
                      className="link-inline-btn"
                      onClick={() => setShowChamber(true)}
                    >
                      View all 100 →
                    </button>
                  </div>
                  <div className="quick-avatar-row">
                    {quickAvatars.map((av) => {
                      const active = av.id === avatarId
                      return (
                        <button
                          key={av.id}
                          type="button"
                          className={
                            active ? 'quick-avatar-btn active' : 'quick-avatar-btn'
                          }
                          onClick={() => setAvatarId(av.id)}
                          title={`${av.name} (${av.categoryLabel})`}
                          aria-label={`Select ${av.name}`}
                          aria-pressed={active}
                        >
                          <img
                            src={av.assetPath}
                            alt={av.name}
                            width={46}
                            height={46}
                          />
                          {active && (
                            <span className="quick-avatar-check" aria-hidden="true">
                              <Check size={10} />
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="onboarding-footer">
              <div className="onboarding-privacy-note mono">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>
                  GUARDIAN PROTOCOL · STORED LOCALLY ON YOUR DEVICE · NO ACCOUNT REQUIRED
                </span>
              </div>

              <button
                type="submit"
                className="primary-tune-btn onboarding-submit-btn"
                disabled={isSubmitting}
              >
                <Sparkles size={15} aria-hidden="true" />
                <span>INITIALISE EXPLORER PROFILE</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
