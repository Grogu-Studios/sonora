import { useMemo, useState } from 'react'
import { Check, Search, Sparkles, X } from 'lucide-react'
import {
  AVATAR_CATALOG,
  AVATAR_CATEGORIES,
  getAvatarById,
  type AvatarCategory,
  type SpaceAvatar,
} from '../core/avatars/catalog'

interface AvatarChamberProps {
  selectedAvatarId: string
  onSelect: (avatar: SpaceAvatar) => void
  onCancel?: () => void
  confirmLabel?: string
  compact?: boolean
}

export function AvatarChamber({
  selectedAvatarId,
  onSelect,
  onCancel,
  confirmLabel = 'CONFIRM AVATAR',
  compact = false,
}: AvatarChamberProps) {
  const [category, setCategory] = useState<'all' | AvatarCategory>('all')
  const [query, setQuery] = useState('')
  const [previewId, setPreviewId] = useState<string>(selectedAvatarId)

  const previewAvatar = useMemo(() => getAvatarById(previewId), [previewId])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return AVATAR_CATALOG.filter((avatar) => {
      if (category !== 'all' && avatar.category !== category) return false
      if (!q) return true
      const hay =
        `${avatar.name} ${avatar.designation} ${avatar.categoryLabel} ${avatar.tags.join(' ')} ${avatar.bio}`.toLowerCase()
      return hay.includes(q)
    })
  }, [category, query])

  return (
    <div
      className={compact ? 'avatar-chamber compact' : 'avatar-chamber'}
      role="region"
      aria-label="SONORA Avatar Selection Chamber"
    >
      <div className="avatar-chamber-controls">
        <div className="avatar-search-box">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 100 space avatars by name, species, or tag…"
            aria-label="Search space avatars"
            maxLength={60}
          />
          {query && (
            <button
              type="button"
              className="avatar-search-clear"
              onClick={() => setQuery('')}
              aria-label="Clear avatar search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div
          className="avatar-category-strip"
          role="tablist"
          aria-label="Avatar categories"
        >
          {AVATAR_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className={
                category === cat.id ? 'avatar-cat-pill active' : 'avatar-cat-pill'
              }
              onClick={() => setCategory(cat.id)}
            >
              <span>{cat.label}</span>
              <em className="mono">{cat.count}</em>
            </button>
          ))}
        </div>
      </div>

      <div className="avatar-chamber-stage">
        {/* Large Holographic Preview Column */}
        <aside className="avatar-preview-pane" aria-live="polite">
          <div
            className="avatar-preview-frame"
            style={{
              borderColor: `${previewAvatar.accentColor}66`,
              boxShadow: `0 0 36px ${previewAvatar.accentColor}26, inset 0 1px 0 rgba(220,252,255,0.22)`,
            }}
          >
            <img
              src={previewAvatar.assetPath}
              alt={`${previewAvatar.name} — ${previewAvatar.designation}`}
              width={180}
              height={180}
              decoding="async"
            />
            <span className="avatar-scanline" aria-hidden="true" />
          </div>

          <div className="avatar-preview-meta">
            <span className="mono avatar-preview-cat">
              <Sparkles size={11} aria-hidden="true" />
              {previewAvatar.categoryLabel.toUpperCase()}
            </span>
            <h3>{previewAvatar.name}</h3>
            <p className="mono avatar-preview-desig">
              {previewAvatar.designation}
            </p>
            <p className="avatar-preview-bio">{previewAvatar.bio}</p>
            <div className="avatar-preview-tags">
              {previewAvatar.tags.map((tag) => (
                <span key={tag} className="tag-pill">
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          <div className="avatar-preview-actions">
            <button
              type="button"
              className="primary-tune-btn avatar-confirm-btn"
              onClick={() => onSelect(previewAvatar)}
            >
              <Check size={15} />
              <span>{confirmLabel}</span>
            </button>
            {onCancel && (
              <button
                type="button"
                className="chip-btn"
                onClick={onCancel}
              >
                Cancel
              </button>
            )}
          </div>
        </aside>

        {/* Scrollable Lazy-Loaded Grid of 100 Avatars */}
        <div className="avatar-grid-wrap">
          <div className="avatar-grid-status mono">
            <span>
              SHOWING {filtered.length} OF {AVATAR_CATALOG.length} AVATARS
            </span>
            <span>SELECTED: {previewAvatar.name.toUpperCase()}</span>
          </div>

          {filtered.length === 0 ? (
            <div className="avatar-empty-state">
              <p>No space avatars match “{query}”.</p>
              <button
                type="button"
                className="chip-btn"
                onClick={() => {
                  setQuery('')
                  setCategory('all')
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="avatar-grid" role="listbox" aria-label="Space avatars">
              {filtered.map((avatar) => {
                const isSelected = avatar.id === previewId
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={
                      isSelected ? 'avatar-tile selected' : 'avatar-tile'
                    }
                    onClick={() => setPreviewId(avatar.id)}
                    onDoubleClick={() => onSelect(avatar)}
                    title={`${avatar.name} · ${avatar.designation}`}
                  >
                    <img
                      src={avatar.assetPath}
                      alt={avatar.name}
                      width={76}
                      height={76}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="avatar-tile-name">{avatar.name}</span>
                    {isSelected && (
                      <span className="avatar-tile-check" aria-hidden="true">
                        <Check size={11} />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
