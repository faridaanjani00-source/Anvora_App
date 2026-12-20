'use client'

import { useEffect, useRef, useState } from 'react'
import { FEMALE_AVATARS, MALE_AVATARS, type OnePieceAvatar } from '@/lib/avatars'
import { I18N, type AppLanguage } from '@/lib/i18n'
import type { UserAccount } from '@/lib/types'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

export default function AvatarGallery({
  account,
  language = 'id',
  isOpen,
  onClose,
  onSelectCharacter,
  onSaveUpload,
  onRemoveUpload,
}: {
  account: UserAccount
  language?: AppLanguage
  isOpen: boolean
  onClose: () => void
  onSelectCharacter: (avatar: OnePieceAvatar) => void
  onSaveUpload: (dataUrl: string) => void
  onRemoveUpload: () => void
}) {
  const copy = I18N[language].profile
  const [previewAvatar, setPreviewAvatar] = useState<OnePieceAvatar | null>(null)

  // Custom photo upload & square crop/position state
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [uploadError, setUploadError] = useState('')
  const [uploadOk, setUploadOk] = useState('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const loadedImgRef = useRef<HTMLImageElement | null>(null)

  const activeCharId = account.avatarType === 'character' ? account.avatarId : null
  const hasCustomUpload = account.avatarType === 'upload' && Boolean(account.avatarUrl)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!rawImageUrl) {
      loadedImgRef.current = null
      return
    }
    const img = new Image()
    img.onload = () => {
      loadedImgRef.current = img
      drawCropPreview()
    }
    img.src = rawImageUrl
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawImageUrl])

  useEffect(() => {
    if (rawImageUrl && loadedImgRef.current) drawCropPreview()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, offsetX, offsetY])

  function drawCropPreview() {
    const canvas = previewCanvasRef.current
    const img = loadedImgRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const size = canvas.width
    ctx.clearRect(0, 0, size, size)
    ctx.fillStyle = '#FCEAF1'
    ctx.fillRect(0, 0, size, size)

    const baseScale = Math.max(size / img.width, size / img.height)
    const scale = baseScale * zoom
    const drawW = img.width * scale
    const drawH = img.height * scale
    const maxPanX = Math.max(0, (drawW - size) / 2)
    const maxPanY = Math.max(0, (drawH - size) / 2)
    const dx = (size - drawW) / 2 + (offsetX / 100) * maxPanX
    const dy = (size - drawH) / 2 + (offsetY / 100) * maxPanY

    ctx.drawImage(img, dx, dy, drawW, drawH)
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setUploadError('')
    setUploadOk('')
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const extOk = /\.(jpe?g|png|webp)$/i.test(file.name)
    if (!ALLOWED_MIME.includes(file.type) && !extOk) {
      setUploadError(
        language === 'en'
          ? 'Unsupported file format. Please choose JPG, JPEG, PNG, or WEBP.'
          : 'Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.',
      )
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        language === 'en'
          ? 'File size exceeds 5 MB limit.'
          : 'Ukuran file melebihi batas maksimal 5 MB.',
      )
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setZoom(1)
        setOffsetX(0)
        setOffsetY(0)
        setRawImageUrl(reader.result)
      }
    }
    reader.onerror = () => {
      setUploadError(language === 'en' ? 'Failed to read image file.' : 'Gagal membaca file gambar.')
    }
    reader.readAsDataURL(file)
  }

  function saveCroppedPhoto() {
    const img = loadedImgRef.current
    if (!img) return
    const out = document.createElement('canvas')
    const size = 320
    out.width = size
    out.height = size
    const ctx = out.getContext('2d')
    if (!ctx) return

    const baseScale = Math.max(size / img.width, size / img.height)
    const scale = baseScale * zoom
    const drawW = img.width * scale
    const drawH = img.height * scale
    const maxPanX = Math.max(0, (drawW - size) / 2)
    const maxPanY = Math.max(0, (drawH - size) / 2)
    const dx = (size - drawW) / 2 + (offsetX / 100) * maxPanX
    const dy = (size - drawH) / 2 + (offsetY / 100) * maxPanY

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(img, dx, dy, drawW, drawH)

    const dataUrl = out.toDataURL('image/jpeg', 0.88)
    onSaveUpload(dataUrl)
    setRawImageUrl(null)
    setUploadOk(language === 'en' ? 'Profile photo updated.' : 'Foto profil berhasil disimpan.')
  }

  function renderAvatarCard(item: OnePieceAvatar) {
    const isActive = activeCharId === item.id
    return (
      <button
        key={item.id}
        type="button"
        className={`avatar-card ${isActive ? 'is-active' : ''}`}
        onClick={() => setPreviewAvatar(item)}
        aria-pressed={isActive}
      >
        {isActive && (
          <span className="avatar-card-check" aria-label={language === 'en' ? 'Active' : 'Aktif'}>
            ✓
          </span>
        )}
        <div className="avatar-card-img-wrap">
          <img src={item.src} alt={`${item.name} — ${item.role}`} className="avatar-card-img" loading="lazy" />
        </div>
        <strong className="avatar-card-name">{item.name}</strong>
        <span className="avatar-card-role">{item.role}</span>
      </button>
    )
  }

  if (!isOpen) return null

  return (
    <div
      className="modal-backdrop avatar-gallery-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="modal avatar-gallery-modal" role="dialog" aria-modal="true" aria-labelledby="avatar-gallery-title">
        <div className="profile-modal-heading avatar-gallery-modal-heading">
          <div>
            <span className="profile-modal-kicker">ANVORA · AVATAR</span>
            <h2 id="avatar-gallery-title">{copy.galleryTitle}</h2>
          </div>
          <button type="button" className="profile-modal-close" onClick={onClose} aria-label={language === 'en' ? 'Close avatar gallery' : 'Tutup galeri avatar'}>×</button>
        </div>
        <div className="avatar-gallery-wrap">
      {/* Custom Upload Card */}
      <div className="card upload-photo-card">
        <div className="section-title">
          <h3>{copy.uploadTitle}</h3>
          <span className="chip soft">JPG / PNG / WEBP · Max 5 MB</span>
        </div>
        <div className="upload-photo-body">
          <div className="upload-preview-col">
            {rawImageUrl ? (
              <canvas ref={previewCanvasRef} width={220} height={220} className="upload-crop-canvas" />
            ) : hasCustomUpload && account.avatarUrl ? (
              <img src={account.avatarUrl} alt="Foto profil kustom" className="upload-current-img" />
            ) : (
              <div className="upload-placeholder">
                <span>📷</span>
                <small>{language === 'en' ? 'No custom photo yet' : 'Belum ada foto kustom'}</small>
              </div>
            )}
          </div>

          <div className="upload-controls-col">
            <p className="stat-hint">{copy.uploadHint}</p>

            {rawImageUrl && (
              <div className="crop-sliders">
                <label className="field">
                  <span>{language === 'en' ? 'Zoom' : 'Perbesar'}: {zoom.toFixed(2)}×</span>
                  <input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
                </label>
                <label className="field">
                  <span>{language === 'en' ? 'Horizontal position' : 'Posisi horizontal'}</span>
                  <input type="range" min={-100} max={100} step={2} value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} />
                </label>
                <label className="field">
                  <span>{language === 'en' ? 'Vertical position' : 'Posisi vertikal'}</span>
                  <input type="range" min={-100} max={100} step={2} value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} />
                </label>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              hidden
            />

            <div className="actions">
              <button type="button" className="button secondary" onClick={() => fileInputRef.current?.click()}>
                {rawImageUrl || hasCustomUpload ? (language === 'en' ? 'Replace Photo' : 'Ganti Foto') : copy.choosePhoto}
              </button>
              {rawImageUrl && (
                <>
                  <button type="button" className="button" onClick={saveCroppedPhoto}>
                    {copy.savePhoto}
                  </button>
                  <button type="button" className="button secondary" onClick={() => setRawImageUrl(null)}>
                    {copy.cancel}
                  </button>
                </>
              )}
              {!rawImageUrl && hasCustomUpload && (
                <button
                  type="button"
                  className="button danger"
                  onClick={() => {
                    onRemoveUpload()
                    setUploadOk(language === 'en' ? 'Switched back to character avatar.' : 'Kembali menggunakan avatar karakter.')
                  }}
                >
                  {copy.removePhoto}
                </button>
              )}
            </div>

            {uploadError && <div className="message error">{uploadError}</div>}
            {uploadOk && <div className="message success">{uploadOk}</div>}
          </div>
        </div>
      </div>

      {/* Female Group */}
      <div className="avatar-group-block">
        <div className="avatar-group-header">
          <span className="avatar-group-icon" aria-hidden="true">♀</span>
          <h3>{copy.femaleGroup}</h3>
          <span className="badge soft">6 {copy.choices}</span>
        </div>
        <div className="avatar-grid female">{FEMALE_AVATARS.map(renderAvatarCard)}</div>
      </div>

      {/* Male Group */}
      <div className="avatar-group-block">
        <div className="avatar-group-header">
          <span className="avatar-group-icon" aria-hidden="true">♂</span>
          <h3>{copy.maleGroup}</h3>
          <span className="badge soft">10 {copy.choices}</span>
        </div>
        <div className="avatar-grid male">{MALE_AVATARS.map(renderAvatarCard)}</div>
      </div>

      {/* Preview Modal */}
      {previewAvatar && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={previewAvatar.name} onClick={() => setPreviewAvatar(null)}>
          <div className="modal avatar-preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="avatar-preview-hero">
              <img src={previewAvatar.src} alt={previewAvatar.name} className="avatar-preview-img" />
              <h3>{previewAvatar.name}</h3>
              <span className="chip soft">{previewAvatar.role}</span>
            </div>
            <div className="actions avatar-preview-actions">
              <button
                type="button"
                className="button"
                onClick={() => {
                  onSelectCharacter(previewAvatar)
                  setUploadOk('')
                  setPreviewAvatar(null)
                }}
              >
                {copy.useAvatar}
              </button>
              <button type="button" className="button secondary" onClick={() => setPreviewAvatar(null)}>
                {copy.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      </section>
    </div>
  )
}
