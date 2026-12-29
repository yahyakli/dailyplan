'use client'
import type { Plan, Block } from '@/lib/types'
import ScheduleBlock, { BlockProgressInfo, BlockStatus } from './ScheduleBlock'
import OverflowList from './OverflowList'
import { useTranslations, useLocale } from 'next-intl'
import { Lightbulb, ListTodo, Flame, Inbox, PlayCircle } from 'lucide-react'
import { useState, useEffect, useCallback, useRef } from 'react'
import { savePlanLocally } from '@/lib/storage'
import { toast } from 'sonner'
import BadgeUnlockToast from './BadgeUnlockToast'
import type { Badge } from '@/lib/types'
import { useSession } from 'next-auth/react'
import LocalBlockEditor from './LocalBlockEditor'
import ReplanPanel from './ReplanPanel'

interface Props {
  plan: Plan
  onReset?: () => void
}

interface BlockProgressMap {
  [blockIndex: number]: BlockProgressInfo
}

export default function ScheduleView({ plan, onReset }: Props) {
  const t = useTranslations()
  const locale = useLocale()
  const { data: session } = useSession()
  const [currentPlan, setCurrentPlan] = useState(plan)
  const [newBadges, setNewBadges] = useState<Badge[]>([])
  const [starting, setStarting] = useState(false)
  const [blockProgress, setBlockProgress] = useState<BlockProgressMap>(() => {
    // Build initial progress map from existing blocks (for Guest/Local persistence)
    const initial: BlockProgressMap = {}
    plan.blocks.forEach((b, i) => {
      // Prioritize explicit status/percentage fields for Guest restoration
      if (b.status || b.notes !== undefined || b.completed !== undefined) {
        initial[i] = {
          status: (b.status as BlockStatus) || (b.completed ? 'completed' : 'pending'),
          completionPercentage: b.progressPercentage ?? (b.completed ? 100 : 0),
          notes: b.notes || '',
          canUndo: false,
        }
      }
    })
    return initial
  })
  const blockProgressRef = useRef<BlockProgressMap>(blockProgress)
  useEffect(() => {
    blockProgressRef.current = blockProgress
  }, [blockProgress])

  const [isLoadingProgress, setIsLoadingProgress] = useState(false)

  useEffect(() => setCurrentPlan(plan), [plan])

  // Load block progress from API when plan becomes active
  const loadProgress = useCallback(async () => {
    if (currentPlan.status !== 'active' && currentPlan.status !== 'completed') return
    if (!session || currentPlan.isGuestPlan) return

    setIsLoadingProgress(true)
    try {
      const res = await fetch(`/api/plan/progress?planDate=${currentPlan.date}`)
      if (res.ok) {
        const data = await res.json()
        const newProgressMap: BlockProgressMap = {}
        let hasChanges = false
        const currentMap = blockProgressRef.current

        data.progress?.forEach((p: BlockProgressInfo & { blockIndex: number; startedAt?: string; completedAt?: string }) => {
          const newEntry: BlockProgressInfo = {
            status: p.status,
            completionPercentage: p.completionPercentage,
            startedAt: p.startedAt ? new Date(p.startedAt) : undefined,
            completedAt: p.completedAt ? new Date(p.completedAt) : undefined,
            canUndo: p.canUndo,
            undoWindowRemaining: p.undoWindowRemaining,
            notes: p.notes,
          }
          newProgressMap[p.blockIndex] = newEntry

          // Check for changes to avoid blinking re-renders
          const current = currentMap[p.blockIndex]
          if (!current || 
              current.status !== p.status || 
              current.completionPercentage !== p.completionPercentage ||
              current.notes !== p.notes ||
              current.canUndo !== p.canUndo) {
            hasChanges = true
          }
        })

        if (hasChanges || Object.keys(currentMap).length !== Object.keys(newProgressMap).length) {
          setBlockProgress(newProgressMap)
        }
      }
    } catch (err) {
      console.error('Failed to load progress:', err)
    } finally {
      setIsLoadingProgress(false)
    }
  }, [currentPlan.date, currentPlan.status, currentPlan.isGuestPlan, session])

  useEffect(() => {
    loadProgress()
  }, [loadProgress])

  // Poll for undo window updates
  useEffect(() => {
    if (currentPlan.status !== 'active' && currentPlan.status !== 'completed') return

    const interval = setInterval(() => {
      loadProgress()
    }, 12000) // Poll every 12 seconds

    return () => clearInterval(interval)
  }, [loadProgress, currentPlan.status])

  const copyAsText = () => {
    const lines = [
      `DailyPlan — ${currentPlan.date}`,
      '─'.repeat(40),
      ...currentPlan.blocks.map((b) => `${b.startTime}–${b.endTime}  ${b.title} [${b.category}]`),
      ...(currentPlan.overflow.length ? [`\n${t('schedule.didNotFit')}`, ...currentPlan.overflow.map((t) => `  • ${t}`)] : []),
      `\n💡 ${currentPlan.insight}`,
    ]
    navigator.clipboard.writeText(lines.join('\n'))
  }

  const handleStartPlan = async () => {
    setStarting(true)
    try {
      if (session && !currentPlan.isGuestPlan) {
        const res = await fetch('/api/score/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan: currentPlan }),
        })
        const data = await res.json()
        if (!res.ok) {
          toast.error(data.error || 'Unable to start plan')
          return
        }
        if (res.ok) {
          if (data.newBadges?.length > 0) setNewBadges(data.newBadges)
          if (data.pointsEarned) toast.success(`+${data.pointsEarned} ${t('profile.totalPoints') || 'Points'} ⚡`)
        }
      } else {
        toast.info(t('schedule.guestNotice'))
      }
      const updatedPlan: Plan = { ...currentPlan, status: 'active' }
      setCurrentPlan(updatedPlan)
      savePlanLocally(updatedPlan)
      loadProgress() // Load initial progress state
    } catch (e) {
      console.error(e)
    } finally {
      setStarting(false)
    }
  }

  const handleProgressUpdate = useCallback(async (
    blockIndex: number,
    updates: Partial<BlockProgressInfo>
  ) => {
    // Optimistically update UI
    setBlockProgress((prev) => ({
      ...prev,
      [blockIndex]: {
        ...prev[blockIndex],
        ...updates,
      } as BlockProgressInfo,
    }))

    // Update local plan state blocks for persistence
    const updatedBlocks = [...currentPlan.blocks]
    const currentBlock = updatedBlocks[blockIndex]
    
    updatedBlocks[blockIndex] = {
      ...currentBlock,
      ...(updates.status === 'in_progress' && !currentBlock.startedAt ? { startedAt: new Date().toISOString() } : {}),
      ...(updates.status === 'completed' && currentBlock.startedAt ? {
        actualDuration: Math.max(0.1, Math.round((Date.now() - new Date(currentBlock.startedAt).getTime()) / 6000) / 10),
      } : {}),
      ...(updates.status === 'pending' ? { startedAt: undefined, actualDuration: undefined } : {}),
      completed: updates.status === 'completed' ? true : updates.status === 'pending' ? false : currentBlock.completed,
      notes: updates.notes !== undefined ? updates.notes : currentBlock.notes,
      status: updates.status || currentBlock.status,
      progressPercentage: updates.completionPercentage !== undefined ? updates.completionPercentage : currentBlock.progressPercentage
    }

    const allCompleted = updatedBlocks.every((b) => b.completed)
    const updatedPlan: Plan = {
      ...currentPlan,
      blocks: updatedBlocks,
      status: allCompleted ? 'completed' : 'active',
    }
    
    setCurrentPlan(updatedPlan)
    savePlanLocally(updatedPlan)

    // Don't sync to API if plan is still a draft OR if no session (Guest)
    if (currentPlan.status === 'draft' || !session || currentPlan.isGuestPlan) return

    try {
      const currentStatus = updates.status || blockProgressRef.current[blockIndex]?.status || 'pending'
      const currentPercentage = updates.completionPercentage ?? blockProgressRef.current[blockIndex]?.completionPercentage ?? 0

      const res = await fetch('/api/plan/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planDate: currentPlan.date,
          blockIndex,
          status: currentStatus,
          completionPercentage: currentPercentage,
          notes: updates.notes ?? blockProgressRef.current[blockIndex]?.notes,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        // Update with server response (includes canUndo info)
        setBlockProgress((prev) => ({
          ...prev,
          [blockIndex]: {
            ...prev[blockIndex],
            status: data.status,
            completionPercentage: data.completionPercentage,
            startedAt: data.startedAt ? new Date(data.startedAt) : undefined,
            completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
            canUndo: data.canUndo,
            undoWindowRemaining: data.undoWindowRemaining,
          },
        }))

        if (data.pointsEarned) {
          toast.success(`+${data.pointsEarned} ${t('profile.totalPoints') || 'Points'} ⚡`, {
            description: data.status === 'completed' ? t('block.markAsDone') : t('block.start'),
          })
        }
      } else {
        // Revert on error
        toast.error(data.error || 'Failed to update progress')
        loadProgress()
      }
    } catch (err) {
      console.error('Progress update failed:', err)
      loadProgress()
    }
  }, [currentPlan.date, currentPlan.blocks, currentPlan.status, currentPlan.isGuestPlan, session, loadProgress])

  const handleUndo = useCallback(async (blockIndex: number) => {
    const currentInfo = blockProgressRef.current[blockIndex]
    const isUndoingInprogress = currentInfo?.status === 'in_progress'

    try {
      if (session && !currentPlan.isGuestPlan) {
        const res = await fetch('/api/plan/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            planDate: currentPlan.date,
            blockIndex,
            status: 'undo',
          }),
        })

        const data = await res.json()
        if (!res.ok) {
          toast.error(data.error || t('schedule.undoFailed'))
          loadProgress()
          return
        }
        toast.success(`${t('schedule.undoSuccess')} ${t('schedule.undoPoints').replace('{points}', data.pointsDeducted)}`)
      }

      // Update local state (shared for guests and users)
      const updatedBlocks = [...currentPlan.blocks]
      const newStatus = isUndoingInprogress ? 'pending' : 'in_progress'
      const newPercentage = isUndoingInprogress ? 0 : 50

      updatedBlocks[blockIndex] = {
        ...updatedBlocks[blockIndex],
        completed: false,
        status: newStatus,
        progressPercentage: newPercentage
      }
      const updatedPlan: Plan = {
        ...currentPlan,
        blocks: updatedBlocks,
        status: 'active',
      }
      setCurrentPlan(updatedPlan)
      savePlanLocally(updatedPlan)

      // Update progress map
      setBlockProgress((prev) => ({
        ...prev,
        [blockIndex]: {
          ...prev[blockIndex],
          status: newStatus as BlockStatus,
          completionPercentage: newPercentage,
          canUndo: false,
        },
      }))
    } catch (err) {
      console.error('Undo failed:', err)
      loadProgress()
    }
  }, [currentPlan.date, currentPlan.blocks, currentPlan.status, currentPlan.isGuestPlan, session, loadProgress])


  // Calculate plan progress stats
  const completedCount = Object.values(blockProgress).filter((p) => p.status === 'completed').length
  const inProgressCount = Object.values(blockProgress).filter((p) => p.status === 'in_progress').length
  const planCompletionPercentage = currentPlan.blocks.length
    ? Math.round((completedCount / currentPlan.blocks.length) * 100)
    : 0

  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {newBadges.length > 0 && (
        <BadgeUnlockToast badges={newBadges} onDismiss={() => setNewBadges([])} />
      )}

      {/* Header */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <p
            style={{
              fontSize: 11,
              color: 'var(--ink-muted)',
              fontFamily: 'var(--type-body)',
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              marginBottom: 4,
            }}
          >
            {t('schedule.yourSchedule')} {currentPlan.status === 'completed' && `— ${t('schedule.completed')?.toUpperCase()} 🎉`}
          </p>
          <h2 style={{ fontSize: 'clamp(18px, 5vw, 22px)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.2 }}>
            {new Date(currentPlan.date + 'T12:00:00').toLocaleDateString(
              locale === 'ar' ? 'ar-SA' : locale === 'fr' ? 'fr-FR' : 'en-US',
              { weekday: 'long', month: 'long', day: 'numeric' }
            )}
          </h2>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={copyAsText} style={{ ...actionBtnStyle, flex: 1 }}>
            {t('schedule.copyAsText')}
          </button>
          {onReset && (
            <button
              onClick={onReset}
              style={{
                ...actionBtnStyle,
                flex: 1,
                borderColor: 'var(--brand-color)',
                color: 'var(--brand-color)',
              }}
            >
              {t('schedule.newPlan')}
            </button>
          )}
        </div>
      </div>

      {/* Start button if draft */}
      {currentPlan.status === 'draft' && (
        <button
          onClick={handleStartPlan}
          disabled={starting}
          style={{
            ...actionBtnStyle,
            background: 'var(--brand-color)',
            color: '#fff',
            border: 'none',
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontSize: 16,
            fontWeight: 700,
            boxShadow: '0 4px 14px rgba(124,106,247,0.4)',
          }}
        >
          <PlayCircle size={20} />
          {starting ? t('schedule.starting') : t('schedule.enableProgress')}
        </button>
      )}

      {/* Plan progress bar (when active/completed) */}
      {(currentPlan.status === 'active' || currentPlan.status === 'completed') && (
        <div
          style={{
            padding: '12px 16px',
            background: 'var(--surface)',
            borderRadius: 10,
            border: '1px solid var(--line)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>
              {t('schedule.planProgress')}
            </span>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {completedCount}/{currentPlan.blocks.length} {t('history.blocks')} ({planCompletionPercentage}%)
            </span>
          </div>
          <div
            style={{
              height: 6,
              background: 'var(--line)',
              borderRadius: 3,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${planCompletionPercentage}%`,
                background: 'linear-gradient(90deg, var(--brand-color), #9b8af7)',
                borderRadius: 3,
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          {inProgressCount > 0 && (
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 6 }}>
              {inProgressCount} {t('history.blocks')} {t('schedule.inProgress')}
            </div>
          )}
        </div>
      )}

      {/* AI Insight */}
      {currentPlan.insight && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 12,
            background: 'rgba(124,106,247,0.08)',
            border: '1px solid rgba(124,106,247,0.2)',
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
          }}
        >
          <span
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              color: 'var(--brand-color)',
              paddingTop: 2,
            }}
          >
            <Lightbulb size={18} />
          </span>
          <p style={{ fontSize: 13, color: 'var(--ink)', lineHeight: 1.65, fontStyle: 'italic' }}>
            {currentPlan.insight}
          </p>
        </div>
      )}

      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {[
          {
            label: t('schedule.blocks'),
            value: currentPlan.blocks.length,
            emoji: <ListTodo size={22} strokeWidth={1.5} />,
          },
          {
            label: t('schedule.highPriority'),
            value: currentPlan.blocks.filter((b) => b.priority === 'high').length,
            emoji: <Flame size={22} strokeWidth={1.5} color="#f75c6a" />,
          },
          {
            label: t('schedule.overflow'),
            value: currentPlan.overflow.length,
            emoji: <Inbox size={22} strokeWidth={1.5} />,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="glass"
            style={{
              padding: 'clamp(10px, 3vw, 14px) 8px',
              borderRadius: 10,
              textAlign: 'center',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6, color: 'var(--ink-muted)' }}>
              {stat.emoji}
            </div>
            <div style={{ fontSize: 'clamp(18px, 5vw, 22px)', fontWeight: 700, fontFamily: 'var(--type-body)', lineHeight: 1 }}>
              {stat.value}
            </div>
            <div
              style={{
                fontSize: 10,
                color: 'var(--ink-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginTop: 3,
                lineHeight: 1.2,
              }}
            >
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {currentPlan.status !== 'completed' && currentPlan.blocks.length > 0 && (
        <ReplanPanel key={currentPlan.blocks.map(b => String(b.fixed ?? false)).join(',')}
          plan={currentPlan} progress={blockProgress} onApply={(blocks) => {
            const updated = { ...currentPlan, blocks }
            setCurrentPlan(updated)
            savePlanLocally(updated)
          }} />
      )}

      {/* Blocks */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {isLoadingProgress && (
          <div
            style={{
              textAlign: 'center',
              padding: '12px',
              fontSize: 12,
              color: 'var(--ink-muted)',
            }}
          >
            {t('schedule.loadingProgress')}
          </div>
        )}
        {[...currentPlan.blocks.entries()].sort((a, b) => a[1].startTime.localeCompare(b[1].startTime)).map(([i, block], position, entries) => {
          const next = entries[position + 1]?.[1]
          const gapMin = next ? calcGapMinutes(block.endTime, next.startTime) : 0

          return (
            <div key={`${block.id || block.startTime}-${i}`}>
              <ScheduleBlock
                block={block}
                index={i}
                isActive={currentPlan.status === 'active' || currentPlan.status === 'completed'}
                isGuest={!session || currentPlan.isGuestPlan}
                isLocked={false}
                progress={blockProgress[i]}
                onProgressUpdate={(updates) => handleProgressUpdate(i, updates)}
                onUndo={() => handleUndo(i)}
              />
              {currentPlan.isGuestPlan && (
                <LocalBlockEditor plan={currentPlan} index={i} onSave={(edited) => {
                  const blocks = currentPlan.blocks.map((item, index) => index === i ? edited : item)
                  const updated = { ...currentPlan, blocks }
                  setCurrentPlan(updated)
                  savePlanLocally(updated)
                }} />
              )}
              {next && (
                <div 
                  style={{ 
                    marginLeft: 26, 
                    height: 12, 
                    width: 2, 
                    background: 'var(--line)', 
                    opacity: 0.5,
                    marginBottom: 12,
                  }} 
                />
              )}
              {gapMin > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '2px 12px',
                    margin: '0 0 4px 0',
                  }}
                >
                  <div style={{ flex: 1, height: 1, background: 'var(--line)', opacity: 0.4 }} />
                  <span
                    style={{
                      fontSize: 10,
                      color: 'var(--ink-muted)',
                      fontFamily: 'var(--type-body)',
                      fontWeight: 600,
                      letterSpacing: '0.07em',
                      whiteSpace: 'nowrap',
                      opacity: 0.6,
                    }}
                  >
                    · {gapMin} min ·
                  </span>
                  <div style={{ flex: 1, height: 1, background: 'var(--line)', opacity: 0.4 }} />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Overflow */}
      {currentPlan.overflow.length > 0 && <OverflowList tasks={currentPlan.overflow} />}
    </div>
  )
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function calcGapMinutes(endTime: string, nextStart: string): number {
  const gap = timeToMinutes(nextStart) - timeToMinutes(endTime)
  return gap > 0 ? gap : 0
}

const actionBtnStyle: React.CSSProperties = {
  padding: '10px 14px',
  background: 'var(--surface)',
  border: '1px solid var(--line)',
  borderRadius: 10,
  color: 'var(--ink-muted)',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 500,
  transition: 'color 0.15s, border-color 0.15s',
}
