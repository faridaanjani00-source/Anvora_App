'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { I18N, type AppLanguage } from '@/lib/i18n'

export interface NavGroup {
  labelKey: keyof typeof I18N.id.nav
  links: { href: string; labelKey: keyof typeof I18N.id.nav; icon: string }[]
}

export const navGroups: NavGroup[] = [
  {
    labelKey: 'main',
    links: [
      { href: '/dashboard', labelKey: 'dashboard', icon: '◫' },
      { href: '/transactions', labelKey: 'transactions', icon: '⇄' },
      { href: '/income', labelKey: 'income', icon: '↙' },
      { href: '/expense', labelKey: 'expense', icon: '↗' },
      { href: '/transfers', labelKey: 'transfers', icon: '→' },
      { href: '/history', labelKey: 'history', icon: '☷' },
    ],
  },
  {
    labelKey: 'planning',
    links: [
      { href: '/budgets', labelKey: 'budgets', icon: '▤' },
      { href: '/goals', labelKey: 'goals', icon: '◎' },
      { href: '/bills', labelKey: 'bills', icon: '◷' },
      { href: '/debts', labelKey: 'debts', icon: '⇆' },
      { href: '/calendar', labelKey: 'calendar', icon: '▦' },
    ],
  },
  {
    labelKey: 'analysis',
    links: [
      { href: '/analytics', labelKey: 'analytics', icon: '◩' },
      { href: '/health', labelKey: 'health', icon: '♡' },
    ],
  },
  {
    labelKey: 'data',
    links: [
      { href: '/reports', labelKey: 'reports', icon: '▥' },
      { href: '/wallets', labelKey: 'wallets', icon: '▣' },
      { href: '/categories', labelKey: 'categories', icon: '◇' },
    ],
  },
  {
    labelKey: 'other',
    links: [
      { href: '/settings', labelKey: 'settings', icon: '⚙' },
      { href: '/profile', labelKey: 'profile', icon: '◉' },
      { href: '/notifications', labelKey: 'notifications', icon: '◇' },
    ],
  },
]

export default function NavLinks({
  collapsed = false,
  onNavigate,
  language = 'id',
}: {
  collapsed?: boolean
  onNavigate?: () => void
  language?: AppLanguage
}) {
  const pathname = usePathname()
  const labels = I18N[language].nav

  return (
    <nav className="nav" aria-label={language === 'en' ? 'Main navigation' : 'Navigasi utama'}>
      {navGroups.map((group) => (
        <div className="nav-group" key={group.labelKey}>
          <div className="nav-group-label">{collapsed ? '•' : labels[group.labelKey]}</div>
          {group.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              title={collapsed ? labels[link.labelKey] : undefined}
              className={`nav-link ${pathname === link.href ? 'active' : ''}`}
              onClick={onNavigate}
            >
              <span className="nav-icon" aria-hidden="true">{link.icon}</span>
              {!collapsed && <span>{labels[link.labelKey]}</span>}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  )
}
