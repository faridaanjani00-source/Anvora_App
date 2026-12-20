'use client'

import WalletEditor from '@/components/WalletEditor'
import { useFinanceData } from '@/lib/use-finance-data'

export default function WalletsPage() {
  const { data, loading } = useFinanceData()

  if (loading || !data) {
    return <div className="card">Memuat data…</div>
  }

  return (
    <WalletEditor
      wallets={data.wallets}
      transactions={data.transactions}
      transfers={data.transfers}
      adjustments={data.adjustments}
    />
  )
}
