'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getRecentPlans } from '@/lib/storage'
import { plannedMinutes, summarizeDurations, type DurationInsight } from '@/lib/durationInsights'

export default function DurationInsights({ accountInsights, guest }: {
  accountInsights?: DurationInsight[]
  guest: boolean
}) {
  const t = useTranslations('durationInsights')
  const locale = useLocale()
  const [local, setLocal] = useState<DurationInsight[]>([])
  useEffect(() => {
    if (!guest) return
    const observations = getRecentPlans(Number.MAX_SAFE_INTEGER).filter(p => p.isGuestPlan)
      .flatMap(p => p.blocks.flatMap(b => b.status === 'completed' && typeof b.actualDuration === 'number'
        ? [{ category: b.category, planned: plannedMinutes(b.startTime, b.endTime), actual: b.actualDuration }] : []))
    queueMicrotask(() => setLocal(summarizeDurations(observations)))
  }, [guest])
  const insights = guest ? local : accountInsights ?? []
  const number = new Intl.NumberFormat(locale)
  return <section className="rounded-xl border p-5 space-y-3">
    <h2 className="text-lg font-semibold">{t('title')}</h2>
    <p className="text-sm text-muted-foreground">{t('help')}</p>
    {!insights.length ? <p className="text-sm">{t('empty')}</p> : insights.map(item => (
      <div key={item.category} className="border-t pt-3 space-y-1 text-sm">
        <h3 className="font-medium">{item.category}</h3>
        <p>{t('samples', { count: item.samples })}</p>
        <p>{t('averages', { planned: number.format(item.averagePlanned), actual: number.format(item.averageActual) })}</p>
        <p className="text-muted-foreground">{item.suggestedMinutes === null
          ? t('more')
          : t('suggestion', { minutes: number.format(item.suggestedMinutes) })}</p>
      </div>
    ))}
  </section>
}
