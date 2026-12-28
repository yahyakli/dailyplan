'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { Block, Plan } from '@/lib/types'
import { doTimeRangesOverlap, isValidTimeRange } from '@/lib/timeValidation'

export default function LocalBlockEditor({ plan, index, onSave }: {
  plan: Plan
  index: number
  onSave: (block: Block) => void
}) {
  const t = useTranslations('braindump')
  const block = plan.blocks[index]
  const [title, setTitle] = useState(block.title)
  const [start, setStart] = useState(block.startTime)
  const [end, setEnd] = useState(block.endTime)
  const [error, setError] = useState(false)

  function save() {
    const valid = title.trim() && isValidTimeRange(start, end)
      && start >= plan.startTime && end <= plan.endTime
      && (index === 0 || plan.blocks[index - 1].endTime <= start)
      && (index === plan.blocks.length - 1 || end <= plan.blocks[index + 1].startTime)
      && !plan.blocks.some((other, i) => i !== index &&
        doTimeRangesOverlap(start, end, other.startTime, other.endTime))
    if (!valid) { setError(true); return }
    const toMinutes = (time: string) => {
      const [hours, minutes] = time.split(':').map(Number)
      return hours * 60 + minutes
    }
    onSave({ ...block, title: title.trim(), startTime: start, endTime: end,
      durationMin: toMinutes(end) - toMinutes(start) })
    setError(false)
  }

  return (
    <details className="mx-3 mb-3 rounded-lg border border-border p-3 text-sm">
      <summary className="cursor-pointer text-muted-foreground">{t('editBlock')}</summary>
      <div className="mt-3 grid gap-2">
        <label>{t('taskTitle')}<input className="block w-full rounded border p-2" value={title} onChange={e => setTitle(e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label>{t('startTime')}<input type="time" className="block w-full rounded border p-2" value={start} onChange={e => setStart(e.target.value)} /></label>
          <label>{t('endTime')}<input type="time" className="block w-full rounded border p-2" value={end} onChange={e => setEnd(e.target.value)} /></label>
        </div>
        {error && <p role="alert" className="text-destructive">{t('editError')}</p>}
        <button type="button" onClick={save} className="rounded bg-primary p-2 text-primary-foreground">{t('saveBlock')}</button>
      </div>
    </details>
  )
}
