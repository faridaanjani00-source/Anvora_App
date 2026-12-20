'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { formatRupiah, parseRupiah } from '@/lib/format'
import { addWallet, deleteWallet, updateWallet } from '@/lib/local-store'
import type { BalanceAdjustment, Transaction, Transfer, Wallet, WalletPurpose, WalletType } from '@/lib/types'

type Draft = {
  name: string
  type: WalletType
  purpose: WalletPurpose
  opening_balance: string
}

const walletTypes: { value: WalletType; label: string }[] = [
  { value: 'cash', label: 'Dompet Tunai' },
  { value: 'bank', label: 'Rekening Bank' },
  { value: 'e_wallet', label: 'E-Wallet' },
  { value: 'savings', label: 'Tabungan' },
  { value: 'other', label: 'Lainnya' },
]

const walletPurposes: { value: WalletPurpose; label: string }[] = [
  { value: 'operational', label: 'Operasional' },
  { value: 'savings', label: 'Tabungan' },
  { value: 'emergency', label: 'Dana Darurat' },
  { value: 'investment', label: 'Investasi' },
  { value: 'personal', label: 'Kebutuhan Pribadi' },
  { value: 'other', label: 'Lainnya' },
]

const typeLabel: Record<WalletType, string> = {
  cash: 'Tunai',
  bank: 'Rekening Bank',
  e_wallet: 'E-Wallet',
  savings: 'Tabungan',
  other: 'Lainnya',
}

const purposeLabel: Record<WalletPurpose, string> = {
  operational: 'Operasional',
  savings: 'Tabungan',
  emergency: 'Dana Darurat',
  investment: 'Investasi',
  personal: 'Kebutuhan Pribadi',
  other: 'Lainnya',
}

const walletIcon: Record<WalletType, string> = {
  cash: '▣',
  bank: '▤',
  e_wallet: '◉',
  savings: '✧',
  other: '◇',
}

const emptyDraft: Draft = {
  name: '',
  type: 'cash',
  purpose: 'operational',
  opening_balance: '0',
}

function formatAmountInput(value: string | number) {
  const digits = String(value).replace(/\D/g, '')
  return digits ? new Intl.NumberFormat('id-ID').format(Number(digits)) : ''
}

interface Props {
  wallets: Wallet[]
  transactions: Transaction[]
  transfers: Transfer[]
  adjustments: BalanceAdjustment[]
}

export default function WalletEditor({ wallets, transactions, transfers, adjustments }: Props) {
  const [activeWalletId, setActiveWalletId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const usageCounts = useMemo(() => {
    const counts = new Map<string, number>()
    const add = (id: string) => counts.set(id, (counts.get(id) ?? 0) + 1)
    transactions.forEach((tx) => add(tx.wallet_id))
    transfers.forEach((transfer) => {
      add(transfer.from_wallet_id)
      add(transfer.to_wallet_id)
    })
    // Transfer adjustments are already counted above. Count other balance movements once.
    adjustments.filter((item) => item.reason !== 'transfer').forEach((item) => add(item.wallet_id))
    return counts
  }, [adjustments, transactions, transfers])

  const totalBalance = wallets.reduce((sum, wallet) => sum + Number(wallet.balance || 0), 0)
  const mostUsed = wallets
    .map((wallet) => ({ wallet, count: usageCounts.get(wallet.id) ?? 0 }))
    .sort((a, b) => b.count - a.count || b.wallet.balance - a.wallet.balance)[0]
  const mainWallet = mostUsed && mostUsed.count > 0 ? mostUsed.wallet : null

  function openAdd() {
    setError(null)
    setMessage(null)
    setActiveWalletId('new')
    setDraft({ ...emptyDraft })
  }

  function openEdit(wallet: Wallet) {
    setError(null)
    setMessage(null)
    setActiveWalletId(wallet.id)
    setDraft({
      name: wallet.name,
      type: wallet.type,
      purpose: wallet.purpose,
      opening_balance: formatAmountInput(wallet.opening_balance),
    })
  }

  function closeModal() {
    if (saving) return
    setActiveWalletId(null)
    setError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setMessage(null)
    const amount = parseRupiah(draft.opening_balance)
    if (!draft.name.trim()) {
      setError('Nama sumber dana wajib diisi.')
      return
    }
    if (!Number.isFinite(amount) || amount < 0) {
      setError('Saldo awal harus berupa nominal Rp0 atau lebih.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: draft.name.trim(),
        type: draft.type,
        purpose: draft.purpose,
        opening_balance: amount,
      }
      if (activeWalletId === 'new') {
        addWallet(payload)
        setMessage('Sumber dana berhasil ditambahkan.')
      } else if (activeWalletId) {
        updateWallet(activeWalletId, payload)
        setMessage('Sumber dana berhasil diperbarui. Saldo tetap dihitung dari transaksi.')
      }
      setActiveWalletId(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menyimpan sumber dana.')
    } finally {
      setSaving(false)
    }
  }

  function handleDelete(wallet: Wallet) {
    if (!window.confirm(`Hapus sumber dana "${wallet.name}"? Sumber dana yang masih terhubung ke transaksi atau fitur lain tidak dapat dihapus.`)) return
    setError(null)
    setMessage(null)
    try {
      deleteWallet(wallet.id)
      setMessage(`Sumber dana "${wallet.name}" berhasil dihapus.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menghapus sumber dana.')
    }
  }

  return (
    <div className="wallet-page">
      <header className="page-header wallet-page-header">
        <div className="wallet-page-heading">
          <div className="wallet-page-mark" aria-hidden="true">▣</div>
          <div>
            <h1>Sumber Dana</h1>
            <p>Kelola seluruh rekening dan dompet yang kamu gunakan untuk menyimpan uang.</p>
          </div>
        </div>
        <button className="button wallet-add-button" type="button" onClick={openAdd}>
          <span aria-hidden="true">＋</span> Tambah Sumber Dana
        </button>
      </header>

      <section className="wallet-summary-grid" aria-label="Ringkasan sumber dana">
        <article className="wallet-summary-card">
          <div className="wallet-summary-icon" aria-hidden="true">◈</div>
          <div className="wallet-summary-copy">
            <div className="stat-label">Total Saldo</div>
            <div className="wallet-summary-value">{formatRupiah(totalBalance)}</div>
            <div className="stat-hint">Saldo seluruh dompet dan rekening</div>
          </div>
        </article>
        <article className="wallet-summary-card">
          <div className="wallet-summary-icon" aria-hidden="true">▤</div>
          <div className="wallet-summary-copy">
            <div className="stat-label">Jumlah Sumber Dana</div>
            <div className="wallet-summary-value">{wallets.length} sumber dana</div>
            <div className="stat-hint">Rekening, dompet, dan e-wallet</div>
          </div>
        </article>
        <article className="wallet-summary-card wallet-summary-highlight">
          <div className="wallet-summary-icon" aria-hidden="true">✧</div>
          <div className="wallet-summary-copy">
            <div className="stat-label">Sumber Dana Utama</div>
            <div className="wallet-summary-value">{mainWallet?.name ?? 'Belum ada aktivitas'}</div>
            <div className="stat-hint">
              {mainWallet
                ? `${usageCounts.get(mainWallet.id) ?? 0} aktivitas tercatat`
                : 'Akan tampil setelah digunakan'}
            </div>
          </div>
        </article>
      </section>

      {message && <div className="message success wallet-feedback">{message}</div>}
      {error && !activeWalletId && <div className="message error wallet-feedback">{error}</div>}

      <section className="wallet-list-section">
        <div className="section-title wallet-list-heading">
          <div>
            <h2>Daftar Sumber Dana</h2>
            <p className="stat-hint">Saldo diperbarui otomatis dari aktivitas keuanganmu.</p>
          </div>
          <span className="badge soft">{wallets.length} sumber dana</span>
        </div>

        {wallets.length === 0 ? (
          <div className="card empty-state wallet-empty">
            Belum ada sumber dana. Tambahkan dompet atau rekening pertamamu.
          </div>
        ) : (
          <div className="wallet-card-grid">
            {wallets.map((wallet) => (
              <article className="wallet-card" key={wallet.id}>
                <div className="wallet-card-top">
                  <div className={`wallet-card-icon wallet-icon-${wallet.type}`} aria-hidden="true">
                    {walletIcon[wallet.type]}
                  </div>
                  <div className="wallet-card-title">
                    <h3>{wallet.name}</h3>
                    <span className={`wallet-type-badge wallet-type-${wallet.type}`}>{typeLabel[wallet.type]}</span>
                  </div>
                  <div className="wallet-card-actions">
                    <button className="wallet-icon-button" type="button" onClick={() => openEdit(wallet)} aria-label={`Edit ${wallet.name}`} title="Edit sumber dana">✎</button>
                    <button className="wallet-icon-button danger" type="button" onClick={() => handleDelete(wallet)} aria-label={`Hapus ${wallet.name}`} title="Hapus sumber dana">⌫</button>
                  </div>
                </div>

                <div className="wallet-card-meta">
                  <span>Tujuan penggunaan</span>
                  <strong>{purposeLabel[wallet.purpose]}</strong>
                </div>
                <div className="wallet-card-balance">
                  <span>Saldo saat ini</span>
                  <strong>{formatRupiah(wallet.balance)}</strong>
                </div>
                <div className="wallet-card-footer">
                  <span className="wallet-activity-dot" />
                  {usageCounts.get(wallet.id) ?? 0} aktivitas
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {activeWalletId && (
        <div className="modal-backdrop wallet-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal()
        }}>
          <section className="modal wallet-modal" role="dialog" aria-modal="true" aria-labelledby="wallet-modal-title">
            <div className="wallet-modal-header">
              <div className="wallet-modal-heading">
                <div className="wallet-modal-mark" aria-hidden="true">{activeWalletId === 'new' ? '＋' : '✎'}</div>
                <div>
                  <h2 id="wallet-modal-title">{activeWalletId === 'new' ? 'Tambah Sumber Dana' : 'Edit Sumber Dana'}</h2>
                  <p>Lengkapi informasi rekening atau dompetmu.</p>
                </div>
              </div>
              <button className="wallet-modal-close" type="button" onClick={closeModal} aria-label="Tutup">×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid wallet-modal-form">
                <div className="field full">
                  <label htmlFor="wallet-name">Nama sumber dana *</label>
                  <input
                    id="wallet-name"
                    autoFocus
                    maxLength={80}
                    placeholder="Contoh: Rekening Mandiri"
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="wallet-type">Jenis sumber dana *</label>
                  <select id="wallet-type" value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as WalletType })}>
                    {walletTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="wallet-purpose">Tujuan penggunaan *</label>
                  <select id="wallet-purpose" value={draft.purpose} onChange={(event) => setDraft({ ...draft, purpose: event.target.value as WalletPurpose })}>
                    {walletPurposes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field full">
                  <label htmlFor="wallet-opening-balance">Saldo awal *</label>
                  <input
                    id="wallet-opening-balance"
                    inputMode="numeric"
                    placeholder="Rp 0"
                    value={draft.opening_balance}
                    onChange={(event) => setDraft({ ...draft, opening_balance: formatAmountInput(event.target.value) })}
                    required
                  />
                  <span className="stat-hint">Gunakan Rp0 jika ingin mulai mencatat saldo dari transaksi berikutnya.</span>
                </div>
              </div>

              {error && <div className="message error wallet-modal-error">{error}</div>}
              <div className="form-actions wallet-modal-actions">
                <button className="button secondary" type="button" onClick={closeModal} disabled={saving}>Batal</button>
                <button className="button" type="submit" disabled={saving}>
                  {saving ? 'Menyimpan…' : 'Simpan'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
