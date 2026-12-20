'use client'

import { ANVORA_DESCRIPTION, ANVORA_NAME, ANVORA_TAGLINE } from '@/components/AnvoraLogo'
import { ANVORA_LOGO_SRC } from '@/lib/brand'
import { I18N, type AppLanguage } from '@/lib/i18n'

export default function LoadingScreen({
  progress = 0,
  statusText,
  error,
  onRetry,
  language = 'id',
  fadingOut = false,
}: {
  progress?: number
  statusText?: string
  error?: string | null
  onRetry?: () => void
  language?: AppLanguage
  fadingOut?: boolean
}) {
  const copy = I18N[language].loading
  const clamped = Math.max(0, Math.min(100, Math.round(progress)))

  return (
    <div
      className={`anvora-loading-screen ${fadingOut ? 'is-fading' : ''}`}
      role={error ? 'alert' : 'status'}
      aria-live="polite"
      aria-label={error ? copy.errorTitle : copy.preparing}
    >
      <div className="anvora-loading-bg-glow glow-a" aria-hidden="true" />
      <div className="anvora-loading-bg-glow glow-b" aria-hidden="true" />

      <div className="anvora-loading-card">
        <div className="anvora-loading-sparkles" aria-hidden="true">
          <span className="sparkle s1">✦</span>
          <span className="sparkle s2">✧</span>
          <span className="sparkle s3">✦</span>
          <span className="sparkle s4">✧</span>
        </div>

        <div className="anvora-loading-mascot-wrap">
          <img
            src={ANVORA_LOGO_SRC}
            alt="ANVORA — Di Balik Angka, Ada Kendali. Personal Finance Management"
            width={168}
            height={168}
            className="anvora-loading-mascot"
          />
        </div>

        <h2 className="anvora-loading-title">{ANVORA_NAME}</h2>
        <p className="anvora-loading-tagline">{ANVORA_TAGLINE}</p>
        <span className="anvora-loading-desc">{ANVORA_DESCRIPTION}</span>

        {error ? (
          <div className="anvora-loading-error">
            <strong>{copy.errorTitle}</strong>
            <p>{error}</p>
            {onRetry && (
              <button type="button" className="button" onClick={onRetry}>
                {copy.retry}
              </button>
            )}
          </div>
        ) : (
          <div className="anvora-loading-progress-wrap">
            <div className="anvora-loading-track" aria-hidden="true">
              <div className="anvora-loading-bar" style={{ width: `${clamped}%` }} />
            </div>
            <div className="anvora-loading-status">
              <span className="anvora-loading-spinner" aria-hidden="true" />
              <span>{statusText || copy.preparing}</span>
              <span className="anvora-loading-percent">{clamped}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
