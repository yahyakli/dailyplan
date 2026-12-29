'use client'

import { useState, useEffect } from 'react'
import BrainDump from '@/components/BrainDump'
import ScheduleView from '@/components/ScheduleView'
import PlannerGuide from '@/components/PlannerGuide'
import type { Plan } from '@/lib/types'
import { useTranslations } from 'next-intl'
import { getPlanByDate, localDate } from '@/lib/storage'
import { Link } from '@/i18n/navigation'

export default function Home() {
  const [plan, setPlan] = useState<Plan | null>(null)
  const [loading, setLoading] = useState(false)
  const t = useTranslations()

  useEffect(() => {
    const localPlan = getPlanByDate(localDate())
    let cancelled = false
    queueMicrotask(() => { if (!cancelled && localPlan) setPlan(localPlan) })
    return () => { cancelled = true }
  }, [])

  const capture = !plan && !loading

  return (
    <div className={'planner-layout ' + (capture ? 'planner-layout--capture' : 'schedule-layout')}>
      <div className="min-w-0">
        {capture && <>
          <header className="planner-intro">
            <h1 className="planner-title">{t('design.homeTitle')}</h1>
            <p>{t('design.homeSubtitle')}</p>
          </header>
          <BrainDump onPlanReady={setPlan} onLoading={setLoading} />
        </>}
        {loading && <div className="space-y-3" role="status">
          <p className="text-muted-foreground">{t('home.scheduling')}</p>
          {[0, 1, 2].map(i => <div key={i} className="skeleton h-16" />)}
        </div>}
        {plan && !loading && <ScheduleView plan={plan} onReset={() => setPlan(null)} />}
        <footer className="mt-8 text-sm text-muted-foreground">
          <Link href="/pilot" className="underline">{t('home.pilotLink')}</Link>
        </footer>
      </div>
      {capture && <PlannerGuide />}
    </div>
  )
}
