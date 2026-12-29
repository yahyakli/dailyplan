'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getPlanByDate, getRecentPlans } from '@/lib/storage'
import ScheduleView from '@/components/ScheduleView'
import type { Plan } from '@/lib/types'
import { Suspense } from 'react'

function PlanContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [plan, setPlan] = useState<Plan | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    // Try to load plan by date param, or fall back to most recent
    const dateParam = searchParams.get('date')

    if (dateParam) {
      const found = getPlanByDate(dateParam)
      if (found) {
        queueMicrotask(() => { if (!cancelled) { setPlan(found); setLoading(false) } })
        return () => { cancelled = true }
      }
    }

    // Fall back to most recent plan
    const recent = getRecentPlans(1)
    queueMicrotask(() => {
      if (!cancelled) { setPlan(recent[0] ?? null); setLoading(false) }
    })
    return () => { cancelled = true }
  }, [searchParams])

  if (loading) {
    return (
      <div style={{ maxWidth: 680, margin: '0 auto', padding: 'clamp(24px, 5vw, 40px)' }} className="px-4 sm:px-6">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 14, color: 'var(--ink-muted)', fontFamily: 'var(--type-body)', marginBottom: 8 }}>Loading plan...</div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 72, animationDelay: `${i * 0.08}s` }} />
          ))}
        </div>
      </div>
    )
  }

  if (!plan) {
    return (
      <div style={{ maxWidth: 680, margin: '0 auto', padding: 'clamp(24px, 5vw, 40px)', textAlign: 'center' }} className="px-4 sm:px-6">
        <div className="fade-up" style={{ paddingTop: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 20 }}>📅</div>
          <h2 style={{ fontFamily: 'var(--type-body)', fontSize: 'clamp(20px, 5vw, 22px)', fontWeight: 700, marginBottom: 12 }}>No plan found</h2>
          <p style={{ color: 'var(--ink-muted)', fontSize: 'clamp(13px, 2.5vw, 14px)', marginBottom: 28 }}>
            This plan doesn&apos;t exist or hasn&apos;t been created yet.
          </p>
          <button
            onClick={() => router.push('/')}
            style={{
              padding: '12px 24px',
              background: 'linear-gradient(135deg, var(--brand-color), #9b8af7)',
              border: 'none', borderRadius: 8,
              color: '#fff', fontFamily: 'var(--type-body)', fontWeight: 700,
              fontSize: 14, cursor: 'pointer',
            }}
          >
            Create today&apos;s plan →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 'clamp(24px, 5vw, 40px)' }} className="px-4 sm:px-6">
      <ScheduleView
        plan={plan}
        onReset={() => router.push('/')}
      />
    </div>
  )
}

export default function PlanPage() {
  return (
    <Suspense fallback={
      <div style={{ maxWidth: 680, margin: '0 auto', padding: 'clamp(24px, 5vw, 40px)' }} className="px-4 sm:px-6">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 72 }} />
          ))}
        </div>
      </div>
    }>
      <PlanContent />
    </Suspense>
  )
}
