'use client'
import { useEffect, useState, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import type { Plan } from '@/lib/types'
import { normalizePlan } from '@/lib/planAdapter'
import { getRecentPlans } from '@/lib/storage'
import { Link } from '@/i18n/navigation'
import HistoryCard from '@/components/HistoryCard'
import PlanDetailDrawer from '@/components/PlanDetailDrawer'
import GuestPlanImport from '@/components/GuestPlanImport'
import { useTranslations } from 'next-intl'
import { CalendarDays } from 'lucide-react'

export default function HistoryPage() {
  const { data: session, status } = useSession()
  const [plans, setPlans] = useState<Plan[]>([])
  const [selected, setSelected] = useState<Plan | null>(null)
  const [cursor, setCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const observerRef = useRef<HTMLDivElement>(null)
  const t = useTranslations()

  const fetchPlans = useCallback(async (reset = false) => {
    if ((!reset && loading) || (!hasMore && !reset)) return
    setLoading(true)
    setFailed(false)
    try {
      const url = `/api/history?limit=10${cursor && !reset ? `&cursor=${cursor}` : ''}`
      const res = await fetch(url)
      if (!res.ok) throw new Error('Unable to load history')
      const data = await res.json()

      const items = (data.items as unknown[]).map(normalizePlan)
      setPlans(prev => reset ? items : [...prev, ...items])
      setCursor(data.nextCursor)
      setHasMore(!!data.nextCursor)
    } catch (err) {
      console.error(err)
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [cursor, hasMore, loading])

  useEffect(() => {
    if (status === 'loading') return
    if (status === 'unauthenticated') {
      setPlans(getRecentPlans())
      setHasMore(false)
      setLoading(false)
      setFailed(false)
      return
    }
    fetchPlans(true)
  }, [status]) // Load once per session change

  // Infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loading && !failed) {
        fetchPlans()
      }
    }, { threshold: 1.0 })

    if (observerRef.current) observer.observe(observerRef.current)
    return () => observer.disconnect()
  }, [hasMore, loading, failed, fetchPlans])

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 'clamp(24px, 5vw, 40px)' }} className="px-4 sm:px-6">
      <div className="fade-up">
        <p style={{ fontSize: 12, fontFamily: 'var(--type-body)', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-muted)', marginBottom: 8 }}>
          {session ? t('history.yourPlans') : t('history.recentLocal')}
        </p>
        <h1 style={{ fontSize: 'clamp(24px, 7vw, 30px)', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 32 }}>{t('history.title')}</h1>

        {!session && (
          <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(124,106,247,0.08)', border: '1px solid rgba(124,106,247,0.2)', marginBottom: 24, fontSize: 13, color: 'var(--ink-muted)' }}>
            {t('history.guestNotice')}{' '}
          <Link href="/auth/signup" style={{ color: 'var(--brand-color)' }}>{t('history.guestSignup')}</Link>{' '}{t('history.guestSignupSuffix')}
          </div>
        )}

        {session && <div className="mb-6"><GuestPlanImport onImported={() => fetchPlans(true)} /></div>}
        {failed && <div role="alert" className="mb-4 space-y-2">
          <p>{t('history.loadError')}</p>
          <button type="button" className="rounded border px-3 py-2" onClick={() => fetchPlans(true)}>{t('history.retry')}</button>
        </div>}
        {loading && <p role="status">{t('common.loading')}</p>}
        {plans.length === 0 && !loading && !failed ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-muted)' }}>
            <CalendarDays size={48} strokeWidth={1} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
            <p style={{ fontSize: 15 }}>{t('history.empty')} <Link href="/" style={{ color: 'var(--brand-color)' }}>{t('history.createFirst')}</Link></p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {plans.map((plan, i) => (
              <HistoryCard
                key={plan._id || i}
                plan={plan}
                index={i}
                onClick={() => setSelected(plan)}
              />
            ))}
            <div ref={observerRef} className="h-4" />
          </div>
        )}
      </div>

      {selected && <PlanDetailDrawer plan={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
