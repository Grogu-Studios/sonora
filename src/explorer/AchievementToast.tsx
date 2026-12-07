import { Award, X } from 'lucide-react'
import type { AchievementRecord } from '../core/explorer/types'

interface AchievementToastProps {
  achievement: AchievementRecord | null
  onDismiss: () => void
  onOpenProfile: () => void
}

export function AchievementToast({
  achievement,
  onDismiss,
  onOpenProfile,
}: AchievementToastProps) {
  if (!achievement) return null

  return (
    <div
      className="achievement-toast"
      role="status"
      aria-live="polite"
    >
      <button
        type="button"
        className="achievement-toast-main"
        onClick={onOpenProfile}
      >
        <span className="achievement-toast-icon" aria-hidden="true">
          <Award size={18} />
        </span>
        <span className="achievement-toast-copy">
          <em className="mono">MISSION ACHIEVEMENT UNLOCKED</em>
          <strong>{achievement.title}</strong>
          <small>{achievement.description}</small>
        </span>
      </button>
      <button
        type="button"
        className="welcome-back-close"
        onClick={onDismiss}
        aria-label="Dismiss achievement notification"
      >
        <X size={13} />
      </button>
    </div>
  )
}
