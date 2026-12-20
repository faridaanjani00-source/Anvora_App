'use client'

import { ANVORA_LOGO_SRC } from '@/lib/brand'

export const ANVORA_NAME = 'ANVORA'
export const ANVORA_TAGLINE = 'Di Balik Angka, Ada Kendali.'
export const ANVORA_DESCRIPTION = 'Personal Finance Management'

export function AnvoraIcon({
  size = 40,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <span
      className={`brand-mark ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        src={ANVORA_LOGO_SRC}
        alt=""
        width={size}
        height={size}
        className="brand-mark-img"
      />
    </span>
  )
}

export function AnvoraSidebarBrand({ collapsed }: { collapsed: boolean }) {
  return (
    <>
      <AnvoraIcon size={40} />
      {!collapsed && (
        <div className="brand-text">
          <span className="brand-wordmark">{ANVORA_NAME}</span>
          <small className="brand-subtitle">{ANVORA_DESCRIPTION}</small>
        </div>
      )}
    </>
  )
}

export function AnvoraFullLogo({
  size = 188,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <div className={`anvora-full-logo ${className}`.trim()}>
      <img
        src={ANVORA_LOGO_SRC}
        alt="ANVORA — Di Balik Angka, Ada Kendali. Personal Finance Management"
        width={size}
        height={size}
        style={{ width: size, maxWidth: '100%', height: 'auto' }}
        className="anvora-full-logo-img"
      />
    </div>
  )
}
