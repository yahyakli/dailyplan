'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { getRecentPlans, savePlanLocally } from '@/lib/storage'
import { normalizePlan } from '@/lib/planAdapter'
import type { Plan } from '@/lib/types'
import { toast } from 'sonner'

export default function GuestPlanImport({ onImported }: { onImported?: () => void } = {}) {
  const t = useTranslations('migration')
  const [plans, setPlans] = useState<Plan[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    const local = getRecentPlans(Number.MAX_SAFE_INTEGER).filter(p => p.isGuestPlan)
    queueMicrotask(() => { if (!cancelled) setPlans(local) })
    return () => { cancelled = true }
  }, [])

  async function importPlan(plan: Plan) {
    setBusy(plan.date)
    try {
      const res = await fetch('/api/plan/import', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(plan),
      })
      if (res.status === 409) { toast.error(t('conflict')); return }
      if (!res.ok) throw new Error('Import failed')
      const saved = normalizePlan(await res.json())
      savePlanLocally(saved)
      setPlans(prev => prev.filter(p => p.date !== plan.date))
      onImported?.()
      toast.success(t('success'))
    } catch {
      toast.error(t('error'))
    } finally {
      setBusy(null)
    }
  }

  if (!plans.length) return null
  return <section className="rounded-xl border p-4 space-y-3">
    <h2 className="font-semibold">{t('title')}</h2>
    <p className="text-sm text-muted-foreground">{t('help')}</p>
    {plans.map(plan => <div key={plan.date} className="flex items-center justify-between gap-3">
      <span>{plan.date} · {plan.title}</span>
      <button type="button" disabled={busy !== null} className="rounded border p-2 text-sm" onClick={() => importPlan(plan)}>{t('import')}</button>
    </div>)}
  </section>
}
