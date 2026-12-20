'use client'

import { useEffect } from 'react'
import { getAccentPreset } from '@/lib/i18n'
import type { AccentColorId, AppLanguage, AppTheme } from '@/lib/types'

const UI_PREF_KEY = 'anvora.ui.prefs'

export function applyUiPreferences(prefs: {
  theme?: AppTheme
  accentColor?: AccentColorId
  language?: AppLanguage
  compactMode?: boolean
}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return
  const root = document.documentElement
  const theme = prefs.theme ?? 'light'
  const resolvedTheme =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme

  root.setAttribute('data-theme', resolvedTheme)
  root.setAttribute('data-theme-pref', theme)
  root.setAttribute('lang', prefs.language ?? 'id')
  root.setAttribute('data-compact', prefs.compactMode ? 'true' : 'false')

  const preset = getAccentPreset(prefs.accentColor)
  root.style.setProperty('--primary', preset.primary)
  root.style.setProperty('--primary-dark', preset.dark)
  root.style.setProperty('--accent', preset.accent)
  root.style.setProperty('--brand-maroon', preset.maroon)

  if (resolvedTheme === 'dark') {
    root.style.setProperty('--secondary', 'rgba(217, 108, 145, 0.22)')
    root.style.setProperty('--sidebar', '#241b22')
    root.style.setProperty('--surface-soft', '#2d222a')
  } else {
    root.style.setProperty('--secondary', preset.secondary)
    root.style.setProperty('--sidebar', preset.sidebar)
    root.style.setProperty('--surface-soft', preset.soft)
  }

  try {
    window.localStorage.setItem(
      UI_PREF_KEY,
      JSON.stringify({
        theme,
        accentColor: prefs.accentColor ?? 'dusty-rose',
        language: prefs.language ?? 'id',
        compactMode: Boolean(prefs.compactMode),
      }),
    )
  } catch {
    // Abaikan jika localStorage penuh / diblokir.
  }
}

export default function ThemeSync({
  theme = 'light',
  accentColor = 'dusty-rose',
  language = 'id',
  compactMode = false,
}: {
  theme?: AppTheme
  accentColor?: AccentColorId
  language?: AppLanguage
  compactMode?: boolean
}) {
  useEffect(() => {
    applyUiPreferences({ theme, accentColor, language, compactMode })

    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyUiPreferences({ theme, accentColor, language, compactMode })
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme, accentColor, language, compactMode])

  return null
}
