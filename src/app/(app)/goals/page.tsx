'use client'

import { type FormEvent, useMemo, useState } from 'react'
import {
  dateInputToIso,
  formatDateTime,
  formatDateInput,
  formatRupiah,
  parseRupiah,
  toDateTimeLocal,
} from '@/lib/format'
import {
  addGoal,
  addGoalContribution,
  deleteGoal,
  deleteGoalContribution,
  updateGoal,
  updateGoalContribution,
} from '@/lib/local-store'
import type { GoalContribution, GoalProgress } from '@/lib/types'
import { useFinanceData, type FinanceData } from '@/lib/use-finance-data'

type GoalDraft = {
  name: string
  target: string
  target_date: string
  wallet_id: string
  note: string
}

type ContributionDraft = {
  amount: string
  occurred_at: string
  wallet_id: string
  note: string
}

export default function GoalsPage() {
  const { data, loading } = useFinanceData()
  if (loading || !data) return <div className="card">Memuat data…</div>
  return <GoalsContent data={data} />
}

function todayInput() {
  return new Date().toISOString().slice(0, 10)
}

function toDateInput(value: string) {
  if (!value) return todayInput()
  return toDateTimeLocal(value).slice(0, 10) || todayInput()
}

function rupiahInput(value: number | string) {
  const n = typeof value === 'number' ? value : parseRupiah(String(value))
  if (!Number.isFinite(n) || n <= 0) return ''
  return new Intl.NumberFormat('id-ID').format(n)
}

function GoalsContent({ data }: { data: FinanceData }) {
  const today = todayInput()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<GoalDraft>({ name: '', target: '', target_date: today, wallet_id: '', note: '' })
  const [contributionGoalId, setContributionGoalId] = useState<string | null>(null)
  const [editingContributionId, setEditingContributionId] = useState<string | null>(null)
  const [contributionDraft, setContributionDraft] = useState<ContributionDraft>({
    amount: '',
    occurred_at: today,
    wallet_id: '',
    note: '',
  })
  const [detailContributionId, setDetailContributionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const goals = data.goalProgress
  const totalTarget = goals.reduce((acc, goal) => acc + Number(goal.target), 0)
  const totalSaved = goals.reduce((acc, goal) => acc + Number(goal.saved), 0)
  const totalRemaining = goals.reduce((acc, goal) => acc + Number(goal.remaining), 0)

  const activeGoal = goals.find((goal) => goal.id === contributionGoalId) ?? null
  const editingContribution = data.contributions.find((item) => item.id === editingContributionId) ?? null
  const detailContribution = data.contributions.find((item) => item.id === detailContributionId) ?? null
  const detailGoal = detailContribution ? goals.find((g) => g.id === detailContribution.goal_id) ?? null : null

  const contributionRows = useMemo(() => {
    const walletName = (walletId?: string | null) => data.wallets.find((w) => w.id === walletId)?.name ?? 'Sumber dana tidak diketahui'
    return data.contributions
      .slice()
      .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
      .map((item) => ({ ...item, walletName: walletName(item.wallet_id) }))
  }, [data.contributions, data.wallets])

  function resetGoalForm() {
    setEditingId(null)
    setDraft({ name: '', target: '', target_date: today, wallet_id: '', note: '' })
  }

  function resetContributionForm() {
    setContributionGoalId(null)
    setEditingContributionId(null)
    setContributionDraft({ amount: '', occurred_at: today, wallet_id: '', note: '' })
  }

  function startEdit(goal: GoalProgress) {
    setError(null)
    setSuccess(null)
    setEditingId(goal.id)
    setDraft({
      name: goal.name,
      target: rupiahInput(goal.target),
      target_date: goal.target_date,
      wallet_id: goal.wallet_id ?? '',
      note: goal.note ?? '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSubmitGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    const payload = {
      name: draft.name.trim(),
      target: parseRupiah(draft.target),
      target_date: draft.target_date,
      wallet_id: draft.wallet_id || null,
      note: draft.note.trim() || null,
    }
    try {
      if (editingId) {
        updateGoal(editingId, payload)
        setSuccess('Target tabungan berhasil diperbarui.')
      } else {
        addGoal(payload)
        setSuccess('Target tabungan berhasil ditambahkan.')
      }
      resetGoalForm()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menyimpan target tabungan.')
    }
  }

  function handleDeleteGoal(goal: GoalProgress) {
    if (!window.confirm(`Hapus target "${goal.name}" beserta seluruh setorannya?`)) return
    setError(null)
    setSuccess(null)
    try {
      deleteGoal(goal.id)
      if (editingId === goal.id) resetGoalForm()
      if (contributionGoalId === goal.id) resetContributionForm()
      setSuccess('Target tabungan berhasil dihapus.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menghapus target tabungan.')
    }
  }

  function openContribution(goal: GoalProgress) {
    setError(null)
    setSuccess(null)
    setEditingContributionId(null)
    setContributionGoalId(goal.id)
    setContributionDraft({
      amount: '',
      occurred_at: today,
      wallet_id: goal.wallet_id ?? data.wallets[0]?.id ?? '',
      note: '',
    })
  }

  function openEditContribution(goal: GoalProgress, item: GoalContribution) {
    setError(null)
    setSuccess(null)
    setContributionGoalId(goal.id)
    setEditingContributionId(item.id)
    setContributionDraft({
      amount: rupiahInput(Math.abs(Number(item.amount))),
      occurred_at: toDateInput(item.occurred_at),
      wallet_id: item.wallet_id ?? goal.wallet_id ?? data.wallets[0]?.id ?? '',
      note: item.note ?? '',
    })
  }

  function handleSubmitContribution(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    if (!activeGoal) return

    const nominal = parseRupiah(contributionDraft.amount)
    if (!Number.isFinite(nominal) || nominal <= 0) {
      setError('Nominal setoran harus lebih dari Rp0.')
      return
    }
    if (!contributionDraft.wallet_id) {
      setError('Pilih sumber dana.')
      return
    }
    const remainingBefore = editingContribution
      ? Math.max(0, activeGoal.target - (activeGoal.saved - Number(editingContribution.amount)))
      : activeGoal.remaining
    if (nominal > remainingBefore) {
      setError(`Nominal tidak boleh melebihi sisa target (${formatRupiah(remainingBefore)}).`)
      return
    }

    try {
      const payload = {
        amount: nominal,
        occurred_at: dateInputToIso(contributionDraft.occurred_at),
        wallet_id: contributionDraft.wallet_id,
        note: contributionDraft.note.trim() || null,
      }
      if (editingContributionId) {
        updateGoalContribution(editingContributionId, payload)
        setSuccess('Setoran berhasil diperbarui.')
      } else {
        addGoalContribution({ goal_id: activeGoal.id, ...payload })
        setSuccess('Setoran berhasil disimpan. Dana target dan saldo sumber dana sudah diperbarui.')
      }
      resetContributionForm()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menyimpan setoran.')
    }
  }

  function handleDeleteContribution(contribution: GoalContribution) {
    if (!window.confirm('Hapus setoran ini? Saldo sumber dana dan total tabungan akan disesuaikan kembali.')) return
    setError(null)
    setSuccess(null)
    try {
      deleteGoalContribution(contribution.id)
      if (editingContributionId === contribution.id) resetContributionForm()
      if (detailContributionId === contribution.id) setDetailContributionId(null)
      setSuccess('Setoran berhasil dihapus.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menghapus setoran.')
    }
  }

  const modalRemaining = activeGoal
    ? (editingContribution
      ? Math.max(0, activeGoal.target - (activeGoal.saved - Number(editingContribution.amount)))
      : activeGoal.remaining)
    : 0

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Target Tabungan</h1>
          <p>Rencanakan tujuan finansial dan catat setiap setoran hingga target tercapai.</p>
        </div>
      </header>

      <div className="grid stats">
        <div className="card stat-card">
          <div className="stat-label">Total target</div>
          <div className="stat-value">{formatRupiah(totalTarget)}</div>
          <div className="stat-hint">{goals.length} target tabungan</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Terkumpul</div>
          <div className="stat-value success-text">{formatRupiah(totalSaved)}</div>
          <div className="stat-hint">Dari {data.contributions.length} setoran</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Sisa target</div>
          <div className="stat-value">{formatRupiah(totalRemaining)}</div>
          <div className="stat-hint">{totalTarget > 0 ? `${((totalSaved / totalTarget) * 100).toFixed(1)}% terkumpul` : 'Belum ada target'}</div>
        </div>
      </div>

      {error && <div className="message error" style={{ marginTop: 18 }}>{error}</div>}
      {success && !error && <div className="message success" style={{ marginTop: 18 }}>{success}</div>}

      {activeGoal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Tambah dana target tabungan">
          <div className="modal">
            <div className="section-title">
              <div>
                <h2 style={{ marginBottom: 4 }}>{editingContributionId ? 'Edit Setoran' : 'Tambah Dana'}</h2>
                <div className="stat-hint">Catat setoran untuk target tabungan Anda.</div>
              </div>
              <button className="button secondary" type="button" onClick={resetContributionForm} aria-label="Tutup">Tutup</button>
            </div>

            <div className="goal-modal-summary">
              <div className="goal-modal-summary-item">
                <span className="stat-label">Nama target</span>
                <strong>{activeGoal.name}</strong>
              </div>
              <div className="goal-modal-summary-item">
                <span className="stat-label">Total target</span>
                <strong>{formatRupiah(activeGoal.target)}</strong>
              </div>
              <div className="goal-modal-summary-item">
                <span className="stat-label">Dana terkumpul</span>
                <strong className="success-text">{formatRupiah(activeGoal.saved)}</strong>
              </div>
              <div className="goal-modal-summary-item">
                <span className="stat-label">Sisa target</span>
                <strong>{formatRupiah(modalRemaining)}</strong>
              </div>
            </div>

            <form onSubmit={handleSubmitContribution}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="contribution-amount">Nominal dana yang ingin ditambahkan</label>
                  <input
                    id="contribution-amount"
                    inputMode="numeric"
                    placeholder="Contoh: 1.000.000"
                    value={contributionDraft.amount}
                    onChange={(event) => setContributionDraft({ ...contributionDraft, amount: rupiahInput(event.target.value) })}
                    required
                  />
                  <span className="stat-hint">Gunakan nominal lebih dari Rp0.</span>
                </div>
                <div className="field">
                  <label htmlFor="contribution-date">Tanggal setoran</label>
                  <input
                    id="contribution-date"
                    type="date"
                    value={contributionDraft.occurred_at}
                    onChange={(event) => setContributionDraft({ ...contributionDraft, occurred_at: event.target.value })}
                    required
                  />
                </div>
                <div className="field full">
                  <label htmlFor="contribution-wallet">Sumber dana</label>
                  <select
                    id="contribution-wallet"
                    value={contributionDraft.wallet_id}
                    onChange={(event) => setContributionDraft({ ...contributionDraft, wallet_id: event.target.value })}
                    required
                  >
                    <option value="">Pilih sumber dana</option>
                    {data.wallets.map((wallet) => (
                      <option key={wallet.id} value={wallet.id}>
                        {wallet.name} — {formatRupiah(wallet.balance)}
                      </option>
                    ))}
                  </select>
                  <span className="stat-hint">Setoran akan mengurangi saldo sumber dana dan menambah dana target.</span>
                </div>
                <div className="field full">
                  <label htmlFor="contribution-note">Catatan (opsional)</label>
                  <textarea
                    id="contribution-note"
                    maxLength={500}
                    placeholder="Contoh: Setoran awal target laptop"
                    value={contributionDraft.note}
                    onChange={(event) => setContributionDraft({ ...contributionDraft, note: event.target.value })}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button className="button" type="submit">{editingContributionId ? 'Simpan Perubahan' : 'Simpan Setoran'}</button>
                <button className="button secondary" type="button" onClick={resetContributionForm}>Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailContribution && detailGoal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Detail setoran">
          <div className="modal">
            <div className="section-title">
              <div>
                <h2 style={{ marginBottom: 4 }}>Detail Setoran</h2>
                <div className="stat-hint">{detailGoal.name}</div>
              </div>
              <button className="button secondary" type="button" onClick={() => setDetailContributionId(null)}>Tutup</button>
            </div>
            <div className="detail-list">
              <div className="detail-row"><span>Tanggal</span><strong>{formatDateTime(detailContribution.occurred_at)}</strong></div>
              <div className="detail-row"><span>Nominal</span><strong className="success-text">{formatRupiah(Math.abs(Number(detailContribution.amount)))}</strong></div>
              <div className="detail-row"><span>Sumber dana</span><strong>{data.wallets.find((w) => w.id === detailContribution.wallet_id)?.name ?? '-'}</strong></div>
              <div className="detail-row"><span>Catatan</span><strong>{detailContribution.note || '-'}</strong></div>
            </div>
            <div className="form-actions">
              <button className="button secondary" type="button" onClick={() => { const g = detailGoal; const c = detailContribution; setDetailContributionId(null); openEditContribution(g, c) }}>Edit</button>
              <button className="button danger" type="button" onClick={() => handleDeleteContribution(detailContribution)}>Hapus</button>
            </div>
          </div>
        </div>
      )}

      <section className="card form-card" style={{ marginTop: 18 }}>
        <div className="section-title">
          <h2>{editingId ? 'Ubah target tabungan' : 'Buat target tabungan'}</h2>
        </div>
        <form onSubmit={handleSubmitGoal}>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="goal-name">Nama target</label>
              <input id="goal-name" placeholder="Contoh: LAPTOP DELL" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="goal-target">Nominal target</label>
              <input id="goal-target" inputMode="numeric" placeholder="Contoh: 8.000.000" value={draft.target} onChange={(event) => setDraft({ ...draft, target: rupiahInput(event.target.value) })} required />
            </div>
            <div className="field">
              <label htmlFor="goal-date">Tanggal pencapaian</label>
              <input id="goal-date" type="date" value={draft.target_date} onChange={(event) => setDraft({ ...draft, target_date: event.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="goal-wallet">Sumber dana (opsional)</label>
              <select id="goal-wallet" value={draft.wallet_id} onChange={(event) => setDraft({ ...draft, wallet_id: event.target.value })}>
                <option value="">Tanpa sumber dana</option>
                {data.wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
                ))}
              </select>
            </div>
            <div className="field full">
              <label htmlFor="goal-note">Catatan (opsional)</label>
              <textarea id="goal-note" maxLength={500} value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
            </div>
          </div>
          <div className="form-actions">
            <button className="button" type="submit">{editingId ? 'Simpan perubahan' : 'Buat target'}</button>
            {editingId && <button className="button secondary" type="button" onClick={resetGoalForm}>Batal</button>}
          </div>
        </form>
      </section>

      <section className="card" style={{ marginTop: 18 }}>
        <div className="section-title">
          <h2>Daftar target</h2>
          <span className="badge soft">{goals.length} target</span>
        </div>

        {goals.length === 0 ? (
          <div className="empty-state">Belum ada target tabungan. Buat target pertama Anda melalui form di atas.</div>
        ) : (
          <div className="grid two">
            {goals.map((goal) => {
              const contributions = contributionRows.filter((item) => item.goal_id === goal.id)
              const wallet = data.wallets.find((item) => item.id === goal.wallet_id)
              const completed = goal.percent >= 100 || Boolean(goal.completed_at)
              return (
                <div className="card mini-card" key={goal.id} style={{ boxShadow: 'none' }}>
                  <div className="section-title">
                    <h3 style={{ margin: 0 }}>{goal.name}</h3>
                    <span className="badge soft" style={{ background: completed ? '#E7F3EC' : '#F8DCE7', color: completed ? '#4E7A63' : '#B05C7A' }}>
                      {completed ? 'Target Tercapai' : 'Berlangsung'}
                    </span>
                  </div>

                  <div className="stat-hint">{formatRupiah(goal.saved)} dari {formatRupiah(goal.target)}</div>
                  <div className="progress" aria-label="Progress target tabungan">
                    <div className="progress-bar" style={{ width: `${goal.percent}%`, background: completed ? '#79A98A' : '#D96C91' }} />
                  </div>
                  <div className="stat-hint">{goal.percent.toFixed(1)}% · sisa {formatRupiah(goal.remaining)}</div>
                  <div className="stat-hint">Target: {formatDateInput(goal.target_date)} · {wallet ? `Sumber dana: ${wallet.name}` : 'Tanpa sumber dana'}</div>
                  {goal.note && <p className="stat-hint">{goal.note}</p>}
                  {!completed && goal.target_date < today && <div className="message error" style={{ marginTop: 10 }}>Tanggal target sudah terlewati.</div>}

                  <div className="actions" style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {!completed && (
                      <button className="button" type="button" onClick={() => openContribution(goal)}>Tambah Dana</button>
                    )}
                    <button className="button secondary" type="button" onClick={() => startEdit(goal)}>Edit</button>
                    <button className="button danger" type="button" onClick={() => handleDeleteGoal(goal)}>Hapus</button>
                  </div>

                  <div className="section-title" style={{ marginTop: 16, marginBottom: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 13 }}>Riwayat Setoran</h3>
                    <span className="stat-hint">{contributions.length} setoran</span>
                  </div>
                  {contributions.length === 0 ? (
                    <div className="empty-state">Belum ada setoran.</div>
                  ) : (
                    <div className="stack">
                      {contributions.map((item) => (
                        <div className="list-row" key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid #F0DCE5' }}>
                          <div>
                            <strong>{formatRupiah(Math.abs(Number(item.amount)))}</strong>
                            <div className="stat-hint">{formatDateTime(item.occurred_at)}</div>
                            <div className="stat-hint">{item.walletName}</div>
                            {item.note && <div className="stat-hint">{item.note}</div>}
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <button className="button secondary" type="button" onClick={() => setDetailContributionId(item.id)}>Detail</button>
                            <button className="button secondary" type="button" onClick={() => openEditContribution(goal, item)}>Edit</button>
                            <button className="button danger" type="button" onClick={() => handleDeleteContribution(item)}>Hapus</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
