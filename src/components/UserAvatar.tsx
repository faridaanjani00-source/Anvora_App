'use client'

import { findAvatarById, resolveAvatarSrc } from '@/lib/avatars'
import type { UserAccount } from '@/lib/types'

export default function UserAvatar({
  account,
  name,
  size = 32,
  className = '',
}: {
  account?: Partial<UserAccount> | null
  name?: string
  size?: number
  className?: string
}) {
  const displayName = name || account?.fullName || 'Pengguna'
  const initial = displayName.trim().charAt(0).toUpperCase() || 'A'
  const src = account ? resolveAvatarSrc(account) : null
  const character = account?.avatarType === 'character' ? findAvatarById(account.avatarId) : undefined

  return (
    <span
      className={`avatar user-avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(12, Math.round(size * 0.4)),
      }}
      title={character ? `${displayName} · ${character.name}` : displayName}
    >
      {src ? (
        <img
          src={src}
          alt={character ? `${displayName} (${character.name})` : displayName}
          className="user-avatar-img"
        />
      ) : (
        initial
      )}
    </span>
  )
}
