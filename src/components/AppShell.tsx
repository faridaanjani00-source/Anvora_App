'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { AnvoraSidebarBrand } from '@/components/AnvoraLogo'
import LoadingScreen from '@/components/LoadingScreen'
import NavLinks from '@/components/NavLinks'
import ThemeSync from '@/components/ThemeSync'
import UserAvatar from '@/components/UserAvatar'
import { monthKey, monthLabel } from '@/lib/format'
import { I18N, type AppLanguage } from '@/lib/i18n'
import { logoutLocal } from '@/lib/local-store'
import { useFinanceData } from '@/lib/use-finance-data'

export default function AppShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [showSplash, setShowSplash] = useState(true)
  const [fadingOut, setFadingOut] = useState(false)
  const { data, loading, refresh } = useFinanceData()

  const language: AppLanguage = data?.settings.language ?? 'id'
  const t = I18N[language]
  const name = data?.account.fullName || data?.settings.fullName || email.split('@')[0] || 'Pengguna'
  const alertCount = data?.alerts.length ?? 0

  const greeting = (() => {
    const hour = new Date().getHours()
    if (hour < 11) return t.greetings.morning
    if (hour < 15) return t.greetings.afternoon
    if (hour < 18) return t.greetings.evening
    return t.greetings.night
  })()

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Real progress synced to actual app initialization & data readiness (no fake loop).
  const loadProgress = loadError ? 40 : loading ? 35 : !data ? 75 : 100
  const loadStatus = loading ? t.loading.checkingAuth : !data ? t.loading.loadingData : t.loading.ready

  useEffect(() => {
    if (!loading && data && showSplash && !fadingOut) {
      setFadingOut(true)
      const timer = window.setTimeout(() => setShowSplash(false), 260)
      return () => window.clearTimeout(timer)
    }
  }, [loading, data, showSplash, fadingOut])

  const handleRetry = () => {
    try {
      setLoadError(null)
      setShowSplash(true)
      setFadingOut(false)
      refresh()
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat ulang data.')
    }
  }

  async function handleLogout() {
    logoutLocal()
    await fetch('/auth/sign-out', { method: 'POST' })
    router.replace('/login')
    router.refresh()
  }

  return (
    <>
      <ThemeSync
        theme={data?.settings.theme ?? 'light'}
        accentColor={data?.settings.accentColor ?? 'dusty-rose'}
        language={language}
        compactMode={data?.settings.compactMode ?? false}
      />

      {showSplash && (
        <LoadingScreen
          progress={loadProgress}
          statusText={loadStatus}
          error={loadError}
          onRetry={handleRetry}
          language={language}
          fadingOut={fadingOut}
        />
      )}

      <div className={`app-shell ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {mobileOpen && <button className="sidebar-backdrop" aria-label="Tutup menu" onClick={() => setMobileOpen(false)} />}
        <aside className="sidebar">
          <div className="sidebar-top">
            <Link href="/dashboard" className="brand" aria-label="ANVORA — Personal Finance Management">
              <AnvoraSidebarBrand collapsed={collapsed} />
            </Link>
            <button className="sidebar-toggle" type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}>
              {collapsed ? '»' : '«'}
            </button>
          </div>

          <div className="sidebar-scroll">
            <NavLinks collapsed={collapsed} language={language} />
          </div>

          <div className="sidebar-footer">
            <Link href="/profile" className="sidebar-user" title={`${name} · ${data?.account.email || email}`}>
              <UserAvatar account={data?.account} name={name} size={36} />
              {!collapsed && <div><strong>{name}</strong><small>{data?.account.email || email}</small></div>}
            </Link>
            <button className="logout-button" type="button" onClick={handleLogout}>
              {collapsed ? '⏻' : t.logout}
            </button>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <button className="menu-button" type="button" onClick={() => setMobileOpen((value) => !value)} aria-label="Buka menu">☰</button>
            <div className="topbar-greeting">
              <strong>{greeting}, {name}</strong>
              <span>{t.period} {monthLabel(monthKey(new Date()))}</span>
            </div>
            <div className="topbar-actions">
              <Link className="icon-button" href="/notifications" aria-label={t.nav.notifications} title={t.nav.notifications}>
                ◇
                {alertCount > 0 && <span className="notification-dot">{alertCount > 9 ? '9+' : alertCount}</span>}
              </Link>
              <Link className="topbar-avatar-link" href="/profile" aria-label={t.nav.profile} title={`${name} — ${t.nav.profile}`}>
                <UserAvatar account={data?.account} name={name} size={38} />
              </Link>
            </div>
          </header>
          <div className="main-content">{children}</div>
        </main>
      </div>
    </>
  )
}
