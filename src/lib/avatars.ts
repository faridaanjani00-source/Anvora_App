export type AvatarGender = 'female' | 'male'

export interface OnePieceAvatar {
  id: string
  name: string
  role: string
  gender: AvatarGender
  src: string
  accent: string
}

export const FEMALE_AVATARS: OnePieceAvatar[] = [
  { id: 'nami', name: 'Nami', role: 'Navigator', gender: 'female', src: '/avatars/nami.png', accent: '#E8834A' },
  { id: 'nico-robin', name: 'Nico Robin', role: 'Arkeolog', gender: 'female', src: '/avatars/nico-robin.png', accent: '#8E5EA2' },
  { id: 'boa-hancock', name: 'Boa Hancock', role: 'Kaisar', gender: 'female', src: '/avatars/boa-hancock.png', accent: '#C44569' },
  { id: 'vivi', name: 'Vivi', role: 'Putri', gender: 'female', src: '/avatars/vivi.png', accent: '#5D9CEC' },
  { id: 'perona', name: 'Perona', role: 'Ghost', gender: 'female', src: '/avatars/perona.png', accent: '#D96C91' },
  { id: 'jewelry-bonney', name: 'Jewelry Bonney', role: 'Supernova', gender: 'female', src: '/avatars/jewelry-bonney.png', accent: '#E07AA2' },
]

export const MALE_AVATARS: OnePieceAvatar[] = [
  { id: 'luffy', name: 'Monkey D. Luffy', role: 'Kapten', gender: 'male', src: '/avatars/luffy.png', accent: '#D9534F' },
  { id: 'zoro', name: 'Roronoa Zoro', role: 'Swordmaster', gender: 'male', src: '/avatars/zoro.png', accent: '#5D9B74' },
  { id: 'sanji', name: 'Sanji', role: 'Koki', gender: 'male', src: '/avatars/sanji.png', accent: '#D9A15C' },
  { id: 'usopp', name: 'Usopp', role: 'Sniper', gender: 'male', src: '/avatars/usopp.png', accent: '#B87D4B' },
  { id: 'chopper', name: 'Tony Tony Chopper', role: 'Dokter', gender: 'male', src: '/avatars/chopper.png', accent: '#E57A96' },
  { id: 'trafalgar-law', name: 'Trafalgar Law', role: 'Dokter', gender: 'male', src: '/avatars/trafalgar-law.png', accent: '#6C7A89' },
  { id: 'ace', name: 'Portgas D. Ace', role: 'Komandan', gender: 'male', src: '/avatars/ace.png', accent: '#D96C50' },
  { id: 'sabo', name: 'Sabo', role: 'Chief of Staff', gender: 'male', src: '/avatars/sabo.png', accent: '#5A78A0' },
  { id: 'shanks', name: 'Shanks', role: 'Yonko', gender: 'male', src: '/avatars/shanks.png', accent: '#9E3245' },
  { id: 'jinbe', name: 'Jinbe', role: 'Helmsman', gender: 'male', src: '/avatars/jinbe.png', accent: '#4C81A8' },
]

export const ALL_AVATARS: OnePieceAvatar[] = [...FEMALE_AVATARS, ...MALE_AVATARS]

export function findAvatarById(id?: string | null): OnePieceAvatar | undefined {
  if (!id) return undefined
  return ALL_AVATARS.find((item) => item.id === id)
}

export function resolveAvatarSrc(input: {
  avatarType?: 'character' | 'upload' | 'initial'
  avatarId?: string | null
  avatarUrl?: string | null
}): string | null {
  if (input.avatarType === 'upload' && input.avatarUrl) return input.avatarUrl
  if (input.avatarType === 'character' && input.avatarId) {
    return findAvatarById(input.avatarId)?.src ?? null
  }
  return null
}
