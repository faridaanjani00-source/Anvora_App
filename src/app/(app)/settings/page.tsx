'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { applyUiPreferences } from '@/components/ThemeSync'
import { downloadExcel, downloadJson } from '@/lib/export'
import { ACCENT_PRESETS, APP_VERSION, I18N, type AppLanguage } from '@/lib/i18n'
import {
  deleteCurrentAccount,
  exportData,
  importData,
  logoutLocal,
  resetLocalData,
  updateAccount,
  updateSettings,
} from '@/lib/local-store'
import type { AccentColorId, AppTheme } from '@/lib/types'
import { useFinanceData } from '@/lib/use-finance-data'

type AccountPanel = 'password' | 'email' | 'security' | null

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="setting-toggle-row">
      <div>
        <strong>{label}</strong>
        <span className="stat-hint block">{hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`switch ${checked ? 'is-on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-thumb" />
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const router = useRouter()
  const { data, loading } = useFinanceData()
  const [accountPanel, setAccountPanel] = useState<AccountPanel>(null)
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [emailDraft, setEmailDraft] = useState('')
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  if (loading || !data) return <div className="card">Memuat data…</div>

  const language: AppLanguage = data.settings.language ?? 'id'
  const copy = I18N[language].settings
  const theme: AppTheme = data.settings.theme ?? 'light'
  const accentColor: AccentColorId = data.settings.accentColor ?? 'dusty-rose'

  const setPref = (patch: Parameters<typeof updateSettings>[0], note?: string) => {
    setError('')
    try {
      updateSettings(patch)
      applyUiPreferences({
        theme: patch.theme ?? theme,
        accentColor: patch.accentColor ?? accentColor,
        language: patch.language ?? language,
        compactMode: patch.compactMode ?? data.settings.compactMode,
      })
      if (note) setMessage(note)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.')
    }
  }

  const handlePasswordSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    if (pwForm.newPassword.length < 6) {
      setError(language === 'en' ? 'New password must be at least 6 characters.' : 'Kata sandi baru minimal 6 karakter.')
      return
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setError(language === 'en' ? 'Password confirmation does not match.' : 'Konfirmasi kata sandi baru tidak cocok.')
      return
    }
    try {
      updateAccount({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword })
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setAccountPanel(null)
      setMessage(language === 'en' ? 'Password updated successfully.' : 'Kata sandi berhasil diperbarui.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah kata sandi.')
    }
  }

  const handleEmailSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      updateAccount({ email: emailDraft })
      setEmailDraft('')
      setAccountPanel(null)
      setMessage(language === 'en' ? 'Email updated successfully.' : 'Email akun berhasil diperbarui.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui email.')
    }
  }

  const downloadBackup = () => {
    const content = exportData()
    downloadJson(`backup-anvora-${new Date().toISOString().slice(0, 10)}.json`, content)
    setMessage(language === 'en' ? 'Backup downloaded successfully.' : 'Backup data berhasil diunduh.')
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    setMessage('')
    try {
      importData(await file.text())
      setMessage(language === 'en' ? 'Data restored from backup.' : 'Data berhasil dipulihkan dari backup.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memulihkan data.')
    }
    event.target.value = ''
  }

  const exportSummary = () => {
    downloadExcel(
      `ringkasan-anvora-${new Date().toISOString().slice(0, 10)}.xls`,
      'Ringkasan Data ANVORA',
      ['Keterangan', 'Nilai'],
      [
        ['Nama pengguna', data.account.fullName],
        ['Email', data.account.email],
        ['Total saldo', data.summary.totalBalance],
        ['Pemasukan bulan ini', data.summary.incomeThisMonth],
        ['Pengeluaran bulan ini', data.summary.expenseThisMonth],
        ['Jumlah transaksi', data.transactions.length],
        ['Jumlah anggaran', data.budgets.length],
        ['Jumlah target tabungan', data.goals.length],
        ['Jumlah tagihan', data.bills.length],
        ['Jumlah utang/piutang', data.debts.length],
      ],
    )
    setMessage(language === 'en' ? 'Finance summary exported.' : 'Data keuangan berhasil diekspor.')
  }

  const handleLogout = async () => {
    logoutLocal()
    await fetch('/auth/sign-out', { method: 'POST' })
    router.replace('/login')
    router.refresh()
  }

  const handleDeleteAccount = () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS') return
    deleteCurrentAccount()
    window.location.href = '/login'
  }

  return (
    <div className="settings-page-stack">
      <header className="page-header">
        <div className="dashboard-brand-title">
          <div className="page-decorative-icon" aria-hidden="true">⚙</div>
          <div>
            <h1>{copy.title}</h1>
            <p>{copy.subtitle}</p>
          </div>
        </div>
        <Link href="/profile" className="button secondary">{I18N[language].nav.profile}</Link>
      </header>

      {message && <div className="message success profile-toast">{message}</div>}
      {error && <div className="message error profile-toast">{error}</div>}

      <div className="settings-grid">
        {/* 1. Pengaturan Akun */}
        <section className="card">
          <div className="section-title">
            <h2>1. {copy.accountGroup}</h2>
            <span className="chip soft">{data.account.email}</span>
          </div>

          <div className="stack">
            <button
              type="button"
              className={`settings-nav-row ${accountPanel === 'password' ? 'is-open' : ''}`}
              onClick={() => setAccountPanel(accountPanel === 'password' ? null : 'password')}
            >
              <span className="settings-row-icon" aria-hidden="true">🔒</span>
              <span className="settings-row-copy">
                <strong>{language === 'en' ? 'Change Password' : 'Ubah Kata Sandi'}</strong>
                <small>{language === 'en' ? 'Update your login password securely.' : 'Perbarui kata sandi akun ANVORA Anda.'}</small>
              </span>
              <span className="settings-row-arrow">{accountPanel === 'password' ? '▾' : '›'}</span>
            </button>
            {accountPanel === 'password' && (
              <form className="inline-edit-box" onSubmit={handlePasswordSubmit}>
                <div className="stack">
                  <div className="field">
                    <label>{language === 'en' ? 'Current password' : 'Kata sandi saat ini'}</label>
                    <input type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required />
                  </div>
                  <div className="field">
                    <label>{language === 'en' ? 'New password' : 'Kata sandi baru'}</label>
                    <input type="password" value={pwForm.newPassword} minLength={6} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} placeholder="Minimal 6 karakter" required />
                  </div>
                  <div className="field">
                    <label>{language === 'en' ? 'Confirm new password' : 'Konfirmasi kata sandi baru'}</label>
                    <input type="password" value={pwForm.confirmPassword} minLength={6} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="button small">{language === 'en' ? 'Save Password' : 'Simpan Kata Sandi'}</button>
                  <button type="button" className="button secondary small" onClick={() => setAccountPanel(null)}>{language === 'en' ? 'Cancel' : 'Batal'}</button>
                </div>
              </form>
            )}

            <button
              type="button"
              className={`settings-nav-row ${accountPanel === 'email' ? 'is-open' : ''}`}
              onClick={() => {
                setEmailDraft(data.account.email)
                setAccountPanel(accountPanel === 'email' ? null : 'email')
              }}
            >
              <span className="settings-row-icon" aria-hidden="true">✉</span>
              <span className="settings-row-copy">
                <strong>{language === 'en' ? 'Manage Email' : 'Kelola Email'}</strong>
                <small>{language === 'en' ? 'Update your account login email.' : 'Perbarui alamat email akun yang aktif.'}</small>
              </span>
              <span className="settings-row-arrow">{accountPanel === 'email' ? '▾' : '›'}</span>
            </button>
            {accountPanel === 'email' && (
              <form className="inline-edit-box" onSubmit={handleEmailSubmit}>
                <div className="field">
                  <label>{language === 'en' ? 'New email address' : 'Alamat email baru'}</label>
                  <input type="email" value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} required />
                  <span className="stat-hint">
                    {language === 'en'
                      ? 'In local mode, email updates immediately without sending a verification email.'
                      : 'Pada mode penyimpanan lokal, email langsung diperbarui tanpa pengiriman email verifikasi.'}
                  </span>
                </div>
                <div className="form-actions">
                  <button type="submit" className="button small">{language === 'en' ? 'Update Email' : 'Simpan Email'}</button>
                  <button type="button" className="button secondary small" onClick={() => setAccountPanel(null)}>{language === 'en' ? 'Cancel' : 'Batal'}</button>
                </div>
              </form>
            )}

            <button
              type="button"
              className={`settings-nav-row ${accountPanel === 'security' ? 'is-open' : ''}`}
              onClick={() => setAccountPanel(accountPanel === 'security' ? null : 'security')}
            >
              <span className="settings-row-icon" aria-hidden="true">🛡</span>
              <span className="settings-row-copy">
                <strong>{language === 'en' ? 'Account Security' : 'Keamanan Akun'}</strong>
                <small>{language === 'en' ? 'Review active session and sign-out options.' : 'Tinjau status sesi aktif dan kontrol akses.'}</small>
              </span>
              <span className="settings-row-arrow">{accountPanel === 'security' ? '▾' : '›'}</span>
            </button>
            {accountPanel === 'security' && (
              <div className="inline-edit-box stack">
                <div className="detail-row">
                  <span>{language === 'en' ? 'Session status' : 'Status sesi'}</span>
                  <span className="chip success">{language === 'en' ? 'Active' : 'Aktif'}</span>
                </div>
                <div className="detail-row">
                  <span>{language === 'en' ? 'Last updated' : 'Terakhir diperbarui'}</span>
                  <strong>{data.account.updatedAt ? new Date(data.account.updatedAt).toLocaleString(language === 'en' ? 'en-US' : 'id-ID') : '-'}</strong>
                </div>
                <div className="actions">
                  <button type="button" className="button secondary small" onClick={handleLogout}>
                    {language === 'en' ? 'Sign out of this device' : 'Keluar dari perangkat ini'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 2. Preferensi Aplikasi */}
        <section className="card">
          <div className="section-title">
            <h2>2. {copy.preferencesGroup}</h2>
          </div>

          <div className="stack">
            <div className="pref-block">
              <strong className="pref-label">{copy.theme}</strong>
              <div className="segmented-control" role="radiogroup" aria-label={copy.theme}>
                {([
                  { id: 'light', label: `☀ ${copy.themeLight}` },
                  { id: 'dark', label: `🌙 ${copy.themeDark}` },
                  { id: 'system', label: `💻 ${copy.themeSystem}` },
                ] as { id: AppTheme; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={theme === opt.id}
                    className={`seg-btn ${theme === opt.id ? 'active' : ''}`}
                    onClick={() => setPref({ theme: opt.id }, language === 'en' ? `Theme switched to ${opt.id}.` : `Tema diubah ke ${opt.label.slice(2).trim()}.`)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pref-block">
              <strong className="pref-label">{copy.accent}</strong>
              <div className="accent-swatch-grid">
                {ACCENT_PRESETS.map((preset) => {
                  const selected = accentColor === preset.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`accent-swatch ${selected ? 'is-active' : ''}`}
                      onClick={() => setPref({ accentColor: preset.id }, language === 'en' ? `Accent changed to ${preset.label}.` : `Warna aksen diubah ke ${preset.label}.`)}
                      aria-pressed={selected}
                    >
                      <span className="accent-swatch-dot" style={{ background: preset.primary }}>
                        {selected && '✓'}
                      </span>
                      <span className="accent-swatch-name">{preset.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="pref-block">
              <strong className="pref-label">{copy.language}</strong>
              <div className="segmented-control" role="radiogroup" aria-label={copy.language}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={language === 'id'}
                  className={`seg-btn ${language === 'id' ? 'active' : ''}`}
                  onClick={() => setPref({ language: 'id' }, 'Bahasa diubah ke Bahasa Indonesia.')}
                >
                  🇮🇩 Bahasa Indonesia
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={language === 'en'}
                  className={`seg-btn ${language === 'en' ? 'active' : ''}`}
                  onClick={() => setPref({ language: 'en' }, 'Language switched to English.')}
                >
                  🇬🇧 English
                </button>
              </div>
            </div>

            <ToggleRow
              label={language === 'en' ? 'Compact display mode' : 'Mode tampilan ringkas'}
              hint={language === 'en' ? 'Slightly tighter spacing for dense tables.' : 'Jarak antar elemen lebih rapat dan efisien.'}
              checked={data.settings.compactMode}
              onChange={(next) => setPref({ compactMode: next })}
            />
          </div>
        </section>

        {/* 3. Notifikasi dan Pengingat */}
        <section className="card">
          <div className="section-title">
            <h2>3. {copy.notificationsGroup}</h2>
          </div>
          <div className="stack">
            <ToggleRow
              label={copy.appNotif}
              hint={language === 'en' ? 'Master switch for in-app alerts and reminders.' : 'Aktifkan atau nonaktifkan seluruh notifikasi dalam aplikasi.'}
              checked={data.settings.notificationsEnabled !== false}
              onChange={(next) => setPref({ notificationsEnabled: next }, language === 'en' ? 'Notification preference saved.' : 'Preferensi notifikasi disimpan.')}
            />
            <ToggleRow
              label={copy.billReminder}
              hint={language === 'en' ? 'Alerts for unpaid bills nearing due date.' : 'Pengingat tagihan belum dibayar menjelang jatuh tempo.'}
              checked={data.settings.billReminders}
              onChange={(next) => setPref({ billReminders: next }, language === 'en' ? 'Bill reminder preference saved.' : 'Pengingat tagihan diperbarui.')}
            />
            <ToggleRow
              label={copy.budgetReminder}
              hint={language === 'en' ? 'Alerts when spending hits 75%, 90%, or 100%.' : 'Peringatan saat anggaran mencapai 75% / 90% / 100%.'}
              checked={data.settings.budgetAlerts}
              onChange={(next) => setPref({ budgetAlerts: next }, language === 'en' ? 'Budget reminder preference saved.' : 'Pengingat anggaran diperbarui.')}
            />
            <ToggleRow
              label={copy.recurringTx}
              hint={language === 'en' ? 'Reminders for scheduled recurring transactions.' : 'Pengingat jadwal pemasukan dan pengeluaran berulang.'}
              checked={data.settings.recurringReminders !== false}
              onChange={(next) => setPref({ recurringReminders: next }, language === 'en' ? 'Recurring reminder preference saved.' : 'Pengingat transaksi berulang diperbarui.')}
            />
            <ToggleRow
              label={language === 'en' ? 'Debt & receivable reminders' : 'Pengingat Utang & Piutang'}
              hint={language === 'en' ? 'Alerts for due debts and receivables.' : 'Peringatan utang dan piutang yang jatuh tempo.'}
              checked={data.settings.debtReminders}
              onChange={(next) => setPref({ debtReminders: next }, language === 'en' ? 'Debt reminder preference saved.' : 'Pengingat utang & piutang diperbarui.')}
            />
          </div>
        </section>

        {/* 4. Data dan Lainnya */}
        <section className="card">
          <div className="section-title">
            <h2>4. {copy.dataGroup}</h2>
          </div>

          <div className="stack">
            <div className="mini-card">
              <strong>{language === 'en' ? 'Export Finance Data' : 'Ekspor Data Keuangan'}</strong>
              <div className="stat-hint">{language === 'en' ? 'Download your financial summary in Excel format without modifying data.' : 'Unduh ringkasan keuangan ke format Excel tanpa mengubah data asli.'}</div>
              <div className="actions"><button className="button secondary small" type="button" onClick={exportSummary}>{language === 'en' ? 'Export Summary (.xls)' : 'Ekspor Ringkasan'}</button></div>
            </div>

            <div className="mini-card">
              <strong>{language === 'en' ? 'Backup & Restore Data' : 'Backup & Pulihkan Data'}</strong>
              <div className="stat-hint">{language === 'en' ? 'Download full JSON backup or restore from a previous backup.' : 'Unduh backup JSON lengkap atau pulihkan dari file backup sebelumnya.'}</div>
              <div className="actions">
                <button className="button secondary small" type="button" onClick={downloadBackup}>{language === 'en' ? 'Download Backup' : 'Unduh Backup'}</button>
              </div>
              <div className="restore-file-wrap">
                <input type="file" accept="application/json,.json" onChange={handleImport} aria-label="Pulihkan data dari JSON" />
              </div>
            </div>

            <div className="mini-card danger-zone-card">
              <strong>{language === 'en' ? 'Delete Account Data' : 'Hapus Data Akun'}</strong>
              <div className="stat-hint">{language === 'en' ? 'Permanently delete this account and all associated finance records.' : 'Menghapus akun ini beserta seluruh catatan keuangan secara permanen.'}</div>
              <div className="actions">
                <button className="button danger small" type="button" onClick={() => { setDeleteConfirmText(''); setShowDeleteModal(true) }}>
                  {language === 'en' ? 'Delete Account Data' : 'Hapus Data Akun'}
                </button>
                <button
                  className="button secondary small"
                  type="button"
                  onClick={() => {
                    if (window.confirm(language === 'en' ? 'Reset all local ANVORA data?' : 'Reset seluruh data ANVORA? Semua catatan akan hilang.')) {
                      resetLocalData()
                      window.location.href = '/login'
                    }
                  }}
                >
                  {language === 'en' ? 'Reset Local Data' : 'Reset Data Lokal'}
                </button>
              </div>
            </div>

            <div className="mini-card app-version-card">
              <div>
                <strong>{copy.version}</strong>
                <div className="stat-hint">ANVORA · Di Balik Angka, Ada Kendali.</div>
              </div>
              <span className="badge">{APP_VERSION}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Konfirmasi hapus akun" onClick={() => setShowDeleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="section-title danger-text">{language === 'en' ? 'Confirm Account Deletion' : 'Konfirmasi Hapus Data Akun'}</h2>
            <p className="stat-hint">
              {language === 'en'
                ? 'This action cannot be undone. Type HAPUS below to confirm deleting this account.'
                : 'Tindakan ini tidak dapat dibatalkan. Ketik HAPUS di bawah ini untuk mengonfirmasi penghapusan data akun Anda.'}
            </p>
            <div className="field">
              <label>{language === 'en' ? 'Confirmation text' : 'Teks konfirmasi'}</label>
              <input value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="HAPUS" autoFocus />
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="button danger"
                disabled={deleteConfirmText.trim().toUpperCase() !== 'HAPUS'}
                onClick={handleDeleteAccount}
              >
                {language === 'en' ? 'Delete Permanently' : 'Hapus Permanen'}
              </button>
              <button type="button" className="button secondary" onClick={() => setShowDeleteModal(false)}>
                {language === 'en' ? 'Cancel' : 'Batal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
