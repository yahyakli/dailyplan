'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { Block, Plan } from '@/lib/types'
import { replanRemaining } from '@/lib/replan'
import { localDate } from '@/lib/storage'
import type { BlockProgressInfo } from './ScheduleBlock'

export default function ReplanPanel({ plan, progress, onApply }: {
  plan: Plan
  progress: Record<number, BlockProgressInfo>
  onApply: (blocks: Block[]) => void
}) {
  const t = useTranslations('replan')
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(() => {
    const now = new Date()
    const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    return plan.date === localDate(now) && clock > plan.startTime && clock < plan.endTime ? clock : plan.startTime
  })
  const [fixed, setFixed] = useState(() => plan.blocks.flatMap((b, i) => b.fixed ? [i] : []))
  const [preview, setPreview] = useState<{ blocks: Block[]; unplaced: number[] } | null>(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)

  async function calculate(apply: boolean) {
    setBusy(true)
    setError(false)
    try {
      let result: { blocks: Block[]; unplaced: number[] }
      if (plan.isGuestPlan) {
        const protectedIndices = Object.entries(progress)
          .filter(([, p]) => p.status !== 'pending').map(([i]) => Number(i))
        result = replanRemaining(plan, from, fixed, protectedIndices)
      } else {
        const res = await fetch('/api/plan/replan', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ planId: plan._id, from, fixedIndices: fixed, apply }),
        })
        if (!res.ok) throw new Error('Replan failed')
        result = await res.json()
      }
      if (apply && !result.unplaced.length) {
        onApply(result.blocks)
        setOpen(false)
        setPreview(null)
      } else {
        setPreview(result)
      }
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  if (!open) return <button type="button" className="rounded-lg border p-2 text-sm" onClick={() => setOpen(true)}>{t('title')}</button>

  return (
    <section className="rounded-xl border p-4 space-y-3" aria-label={t('title')}>
      <h3 className="font-semibold">{t('title')}</h3>
      <p className="text-sm text-muted-foreground">{t('help')}</p>
      <label className="block text-sm">{t('from')}
        <input type="time" value={from} onChange={e => { setFrom(e.target.value); setPreview(null) }} className="block rounded border p-2" />
      </label>
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">{t('fixed')}</legend>
        {plan.blocks.map((b, i) => (
          <label key={i} className="flex gap-2 items-center text-sm">
            <input type="checkbox" checked={fixed.includes(i)} onChange={e => {
              setFixed(prev => e.target.checked ? [...prev, i] : prev.filter(n => n !== i))
              setPreview(null)
            }} />
            {b.startTime} · {b.title}
          </label>
        ))}
      </fieldset>
      {preview && <div className="space-y-2" aria-live="polite">
        <h4 className="font-medium">{t('preview')}</h4>
        <ul className="text-sm space-y-1">{preview.blocks.map((b, i) => (
          <li key={i}>{b.startTime}–{b.endTime} · {b.title}
            {plan.blocks[i].startTime !== b.startTime && <span> ({t('changed')})</span>}
          </li>
        ))}</ul>
        {preview.unplaced.length > 0 && <p role="alert" className="text-sm text-destructive">
          {t('noRoom')} {preview.unplaced.map(i => plan.blocks[i].title).join(', ')}
        </p>}
      </div>}
      {error && <p role="alert" className="text-destructive text-sm">{t('error')}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || !from} className="rounded border p-2 text-sm" onClick={() => calculate(false)}>{t('preview')}</button>
        {preview && !preview.unplaced.length && <button type="button" disabled={busy} className="rounded bg-primary text-primary-foreground p-2 text-sm" onClick={() => calculate(true)}>{t('apply')}</button>}
        <button type="button" className="rounded border p-2 text-sm" onClick={() => { setOpen(false); setPreview(null); setError(false) }}>{t('cancel')}</button>
      </div>
    </section>
  )
}
