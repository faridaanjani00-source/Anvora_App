'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import AvatarGallery from '@/components/AvatarGallery'
import UserAvatar from '@/components/UserAvatar'
import { findAvatarById, type OnePieceAvatar } from '@/lib/avatars'
import { I18N } from '@/lib/i18n'
import { updateAccount } from '@/lib/local-store'
import type { UserGender } from '@/lib/types'
import { useFinanceData } from '@/lib/use-finance-data'

type EditableField = 'fullName' | 'email' | 'phoneNumber' | 'birthDate' | 'gender'

function formatDate(iso?: string, lang: 'id' | 'en' = 'id') {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function genderLabel(gender?: UserGender, lang: 'id' | 'en' = 'id') {
  if (gender === 'male') return lang === 'en' ? 'Male' : 'Laki-laki'
  if (gender === 'female') return lang === 'en' ? 'Female' : 'Perempuan'
  if (gender === 'other') return lang === 'en' ? 'Other' : 'Lainnya'
  return lang === 'en' ? 'Not set' : 'Belum diatur'
}

const fieldIcons: Record<EditableField, string> = {
  fullName: '♙',
  email: '✉',
  phoneNumber: '⌕',
  birthDate: '▦',
  gender: '◉',
}

export default function ProfilePage() {
  const { data, loading } = useFinanceData()
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [editingField, setEditingField] = useState<EditableField | null>(null)
  const [draft, setDraft] = useState('')
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  if (loading || !data) return <div className="card">Memuat profil…</div>

  const language = data.settings.language ?? 'id'
  const copy = I18N[language].profile
  const account = data.account
  const suggestedAvatars = ['luffy', 'zoro', 'nami', 'sanji', 'chopper', 'nico-robin']
    .map((id) => findAvatarById(id))
    .filter((avatar): avatar is OnePieceAvatar => Boolean(avatar))

  const clearNotice = () => {
    setMessage('')
    setError('')
  }

  const saveField = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editingField) return
    clearNotice()
    try {
      updateAccount({ [editingField]: draft })
      setEditingField(null)
      setMessage(language === 'en' ? 'Profile information saved.' : 'Informasi pribadi berhasil disimpan.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.')
    }
  }

  const saveName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    clearNotice()
    try {
      updateAccount({ fullName: nameDraft })
      setEditingName(false)
      setMessage(language === 'en' ? 'Your name has been updated.' : 'Nama profil berhasil diperbarui.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan nama profil.')
    }
  }

  const openFieldEditor = (field: EditableField) => {
    clearNotice()
    setEditingName(false)
    setEditingField(field)
    if (field === 'fullName') setDraft(account.fullName ?? '')
    if (field === 'email') setDraft(account.email ?? '')
    if (field === 'phoneNumber') setDraft(account.phoneNumber ?? '')
    if (field === 'birthDate') setDraft(account.birthDate ?? '')
    if (field === 'gender') setDraft(account.gender ?? '')
  }

  const selectCharacter = (avatar: OnePieceAvatar) => {
    try {
      updateAccount({ avatarType: 'character', avatarId: avatar.id, avatarUrl: null })
      setMessage(
        language === 'en'
          ? `Avatar changed to ${avatar.name}.`
          : `Avatar berhasil diganti menjadi ${avatar.name}.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengganti avatar.')
    }
  }

  const saveUpload = (dataUrl: string) => {
    try {
      updateAccount({ avatarType: 'upload', avatarUrl: dataUrl })
      setMessage(language === 'en' ? 'Profile photo saved.' : 'Foto profil berhasil diperbarui.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Foto tidak dapat disimpan. Coba gunakan gambar yang lebih kecil.',
      )
    }
  }

  const removeUpload = () => {
    try {
      updateAccount({
        avatarType: 'character',
        avatarId: account.avatarId || 'luffy',
        avatarUrl: null,
      })
      setMessage(language === 'en' ? 'Character avatar restored.' : 'Kembali menggunakan avatar karakter.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus foto.')
    }
  }

  const personalRows: {
    key: EditableField
    label: string
    value: string
    inputType: 'text' | 'email' | 'tel' | 'date' | 'select'
    placeholder?: string
  }[] = [
    { key: 'fullName', label: copy.fullName, value: account.fullName || '-', inputType: 'text' },
    { key: 'email', label: copy.email, value: account.email || '-', inputType: 'email' },
    {
      key: 'phoneNumber',
      label: copy.phone,
      value: account.phoneNumber || (language === 'en' ? 'Not set' : 'Belum diatur'),
      inputType: 'tel',
      placeholder: '0812xxxxxxxx',
    },
    {
      key: 'birthDate',
      label: copy.birthDate,
      value: account.birthDate
        ? formatDate(account.birthDate, language)
        : language === 'en'
          ? 'Not set'
          : 'Belum diatur',
      inputType: 'date',
    },
    {
      key: 'gender',
      label: copy.gender,
      value: genderLabel(account.gender, language),
      inputType: 'select',
    },
  ]

  return (
    <div className="profile-page-stack">
      <header className="page-header profile-hero">
        <div className="profile-hero-copy">
          <Link href="/dashboard" className="profile-back-link">
            <span aria-hidden="true">←</span>
            {language === 'en' ? 'Back' : 'Kembali'}
          </Link>
          <div className="profile-brand-wordmark">ANVORA</div>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
        <div className="profile-finance-art" aria-hidden="true">
          <span className="profile-art-orbit profile-art-orbit-one" />
          <span className="profile-art-orbit profile-art-orbit-two" />
          <span className="profile-art-coin">Rp</span>
          <span className="profile-art-card">
            <i />
            <i />
            <i />
            <b>↗</b>
          </span>
          <span className="profile-art-spark spark-one">✦</span>
          <span className="profile-art-spark spark-two">✧</span>
        </div>
      </header>

      {(message || error) && (
        <div className={`message profile-toast ${error ? 'error' : 'success'}`} role="status">
          {error || message}
        </div>
      )}

      <section className="card profile-identity-card">
        <div className="profile-identity-body">
          <div className="profile-avatar-stage">
            <UserAvatar account={account} size={116} className="profile-avatar-ring" />
            <button
              type="button"
              className="profile-avatar-fab"
              onClick={() => setGalleryOpen(true)}
              title={copy.changeAvatar}
              aria-label={copy.changeAvatar}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 8h3l1.5-2h7L17 8h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </button>
          </div>

          <div className="profile-identity-meta">
            <div className="profile-name-line">
              <h2>{account.fullName}</h2>
              <button
                type="button"
                className="profile-icon-button"
                onClick={() => {
                  clearNotice()
                  setEditingField(null)
                  setNameDraft(account.fullName)
                  setEditingName(true)
                }}
                title={copy.editProfile}
                aria-label={copy.editProfile}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m14 5 5 5M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8 4 20Z" />
                </svg>
              </button>
            </div>
            <div className="profile-identity-email">{account.email}</div>
            <div className="profile-identity-tags">
              <span className="profile-account-badge">
                <span aria-hidden="true">✦</span>
                {language === 'en' ? 'Personal account' : 'Akun Personal'}
              </span>
              <span className="profile-joined">
                {copy.joinedDate} · {formatDate(account.joinedAt, language)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {editingName && (
        <div className="profile-modal-backdrop" role="presentation" onMouseDown={(e) => {
          if (e.target === e.currentTarget) setEditingName(false)
        }}>
          <form className="profile-edit-modal" onSubmit={saveName} role="dialog" aria-modal="true" aria-labelledby="profile-name-title">
            <div className="profile-modal-heading">
              <div>
                <span className="profile-modal-kicker">ANVORA</span>
                <h2 id="profile-name-title">{copy.editProfile}</h2>
              </div>
              <button type="button" className="profile-modal-close" onClick={() => setEditingName(false)} aria-label="Tutup">×</button>
            </div>
            <label className="field">
              <span>{copy.fullName}</span>
              <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={100} required autoFocus />
            </label>
            <div className="profile-modal-actions">
              <button type="button" className="button secondary" onClick={() => setEditingName(false)}>{copy.cancel}</button>
              <button type="submit" className="button">{copy.save}</button>
            </div>
          </form>
        </div>
      )}

      <section className="card profile-section-card">
        <div className="section-title profile-section-heading">
          <div>
            <span className="profile-section-kicker">YOUR DETAILS</span>
            <h2>{copy.personalInfo}</h2>
          </div>
          <span className="profile-heading-icon" aria-hidden="true">♙</span>
        </div>
        <div className="personal-info-list">
          {personalRows.map((row) => (
            <button
              type="button"
              key={row.key}
              className="personal-info-row"
              onClick={() => openFieldEditor(row.key)}
            >
              <span className="personal-info-icon" aria-hidden="true">{fieldIcons[row.key]}</span>
              <span className="personal-info-copy">
                <span className="personal-info-label">{row.label}</span>
                <strong className="personal-info-value">{row.value}</strong>
              </span>
              <span className="personal-info-arrow" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      </section>

      {editingField && (
        <div className="profile-modal-backdrop" role="presentation" onMouseDown={(e) => {
          if (e.target === e.currentTarget) setEditingField(null)
        }}>
          <form className="profile-edit-modal" onSubmit={saveField} role="dialog" aria-modal="true" aria-labelledby="profile-field-title">
            <div className="profile-modal-heading">
              <div>
                <span className="profile-modal-kicker">ANVORA</span>
                <h2 id="profile-field-title">{personalRows.find((row) => row.key === editingField)?.label}</h2>
              </div>
              <button type="button" className="profile-modal-close" onClick={() => setEditingField(null)} aria-label="Tutup">×</button>
            </div>
            <label className="field">
              <span>{personalRows.find((row) => row.key === editingField)?.label}</span>
              {editingField === 'gender' ? (
                <select value={draft} onChange={(e) => setDraft(e.target.value)}>
                  <option value="">{language === 'en' ? 'Not set' : 'Belum diatur'}</option>
                  <option value="female">{language === 'en' ? 'Female' : 'Perempuan'}</option>
                  <option value="male">{language === 'en' ? 'Male' : 'Laki-laki'}</option>
                  <option value="other">{language === 'en' ? 'Other' : 'Lainnya'}</option>
                </select>
              ) : (
                <input
                  type={personalRows.find((row) => row.key === editingField)?.inputType}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={personalRows.find((row) => row.key === editingField)?.placeholder}
                  maxLength={editingField === 'phoneNumber' ? 20 : 255}
                  required={editingField === 'email'}
                  autoFocus
                />
              )}
            </label>
            <div className="profile-modal-actions">
              <button type="button" className="button secondary" onClick={() => setEditingField(null)}>{copy.cancel}</button>
              <button type="submit" className="button">{copy.save}</button>
            </div>
          </form>
        </div>
      )}

      <section className="card profile-section-card profile-avatar-section">
        <div className="section-title profile-section-heading profile-avatar-heading">
          <div>
            <span className="profile-section-kicker">MAKE IT YOURS</span>
            <h2>{language === 'en' ? 'Avatar' : 'Avatar'}</h2>
            <p>{language === 'en' ? 'Choose or change your favorite character avatar.' : 'Pilih atau ubah avatar karakter favorit Anda.'}</p>
          </div>
          <button type="button" className="button profile-change-avatar" onClick={() => setGalleryOpen(true)}>
            <span aria-hidden="true">✧</span>
            {language === 'en' ? 'Change Avatar' : 'Ubah Avatar'}
          </button>
        </div>
        <div className="profile-avatar-choices">
          {suggestedAvatars.map((avatar) => {
            const selected = account.avatarType === 'character' && account.avatarId === avatar.id
            return (
              <button
                type="button"
                key={avatar.id}
                className={`profile-avatar-choice ${selected ? 'is-active' : ''}`}
                onClick={() => selectCharacter(avatar)}
                aria-label={`${avatar.name}${selected ? ' — aktif' : ''}`}
                aria-pressed={selected}
              >
                <span className="profile-avatar-choice-image">
                  <img src={avatar.src} alt="" loading="lazy" />
                  {selected && <span className="profile-avatar-choice-check">✓</span>}
                </span>
                <span className="profile-avatar-choice-name">{avatar.name}</span>
              </button>
            )
          })}
          <button type="button" className="profile-avatar-choice profile-avatar-more" onClick={() => setGalleryOpen(true)}>
            <span className="profile-avatar-choice-image"><span>＋</span></span>
            <span className="profile-avatar-choice-name">{language === 'en' ? 'More options' : 'Pilihan lainnya'}</span>
          </button>
        </div>
        {account.avatarType === 'upload' && (
          <div className="profile-custom-photo-note">
            <span>✓</span>
            {language === 'en' ? 'Your custom photo is active.' : 'Foto pilihan Anda sedang digunakan.'}
            <button type="button" onClick={removeUpload}>
              {language === 'en' ? 'Use character avatar' : 'Gunakan avatar karakter'}
            </button>
          </div>
        )}
      </section>

      <section className="card profile-section-card profile-about-card">
        <div className="section-title profile-section-heading">
          <div>
            <span className="profile-section-kicker">ACCOUNT OVERVIEW</span>
            <h2>{copy.aboutAccount}</h2>
          </div>
          <span className="profile-heading-icon" aria-hidden="true">◇</span>
        </div>
        <div className="profile-about-grid">
          <div className="profile-about-item">
            <span>{copy.accountType}</span>
            <strong>{language === 'en' ? 'Personal account' : 'Akun Personal'}</strong>
          </div>
          <div className="profile-about-item">
            <span>{copy.accountStatus}</span>
            <strong className="profile-status-active"><i />{language === 'en' ? 'Active' : 'Aktif'}</strong>
          </div>
          <div className="profile-about-item">
            <span>{copy.joinedDate}</span>
            <strong>{formatDate(account.joinedAt, language)}</strong>
          </div>
          <div className="profile-about-item">
            <span>{copy.txCount}</span>
            <strong>{data.transactions.length} {language === 'en' ? 'transactions' : 'transaksi'}</strong>
          </div>
        </div>
      </section>

      <AvatarGallery
        account={account}
        language={language}
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        onSelectCharacter={selectCharacter}
        onSaveUpload={saveUpload}
        onRemoveUpload={removeUpload}
      />
    </div>
  )
}
