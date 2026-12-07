import { X } from 'lucide-react'
import { getAvatarById } from '../core/avatars/catalog'
import type { ExplorerProfile } from '../core/guardian/types'

interface WelcomeBackBannerProps {
  profile: ExplorerProfile | null
  visible: boolean
  onDismiss: () => void
  onOpenProfile: () => void
}

export function WelcomeBackBanner({
  profile,
  visible,
  onDismiss,
  onOpenProfile,
}: WelcomeBackBannerProps) {
  if (!visible || !profile) return null
  const avatar = getAvatarById(profile.avatarId)

  return (
    <div
      className="welcome-back-banner"
      role="status"
      aria-live="polite"
    >
      <button
        type="button"
        className="welcome-back-main"
        onClick={onOpenProfile}
      >
        <img
          src={avatar.assetPath}
          alt={avatar.name}
          width={34}
          height={34}
          className="welcome-back-avatar"
        />
        <div className="welcome-back-copy">
          <span className="mono welcome-back-eyebrow">
            <span className="live-dot" />
            SIGNAL RECOGNISED
          </span>
          <strong>WELCOME BACK, EXPLORER {profile.name.toUpperCase()}.</strong>
        </div>
      </button>
      <button
        type="button"
        className="welcome-back-close"
        onClick={onDismiss}
        aria-label="Dismiss welcome back notification"
      >
        <X size={13} />
      </button>
    </div>
  )
}
