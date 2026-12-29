'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { isPilotRecord, pilotCsv, summarizePilot, type PilotRecord } from '@/lib/pilot'

const KEY = 'dailyplan:pilot:worksheet'

function blank(participant: number) {
  return { participant, createdPlan: false, replanned: false, completedTask: false,
    usefulness: 0, daysUsed: '', timingHelpful: '', consent: false }
}

export default function PilotWorksheet() {
  const t = useTranslations('pilot')
  const [records, setRecords] = useState<PilotRecord[]>([])
  const [form, setForm] = useState(() => blank(1))
  const [message, setMessage] = useState('')

  useEffect(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(KEY) || '[]')
      if (Array.isArray(raw)) {
        const valid = raw.filter(isPilotRecord).filter((r, i, all) => all.findIndex(x => x.participant === r.participant) === i)
        queueMicrotask(() => setRecords(valid))
      }
    } catch { /* Keep the worksheet empty if local data is unavailable. */ }
  }, [])

  function selectParticipant(participant: number) {
    const existing = records.find(r => r.participant === participant)
    setForm(existing ? { ...existing, daysUsed: existing.daysUsed === null ? '' : String(existing.daysUsed),
      timingHelpful: existing.timingHelpful === null ? '' : existing.timingHelpful ? 'yes' : 'no' } : blank(participant))
    setMessage('')
  }

  function save() {
    const record = { ...form, daysUsed: form.daysUsed === '' ? null : Number(form.daysUsed),
      timingHelpful: form.timingHelpful === '' ? null : form.timingHelpful === 'yes' }
    if (!isPilotRecord(record)) { setMessage(t('invalid')); return }
    const updated = [...records.filter(r => r.participant !== record.participant), record]
      .sort((a, b) => a.participant - b.participant)
    try {
      localStorage.setItem(KEY, JSON.stringify(updated))
      setRecords(updated)
      setMessage(t('saved'))
    } catch { setMessage(t('storageError')) }
  }

  function exportCsv() {
    const url = URL.createObjectURL(new Blob([pilotCsv(records)], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'dailyplan-pilot.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function clear() {
    if (!window.confirm(t('confirmClear'))) return
    try {
      localStorage.removeItem(KEY)
      setRecords([])
      setForm(blank(1))
      setMessage(t('cleared'))
    } catch { setMessage(t('storageError')) }
  }

  const summary = summarizePilot(records)
  return <main className="mx-auto max-w-2xl space-y-6 p-6">
    <header className="space-y-2">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <p className="text-sm text-muted-foreground">{t('help')}</p>
    </header>
    <section className="space-y-4 rounded-xl border p-4">
      <label className="block">{t('participant')}
        <select className="block rounded border p-2" value={form.participant} onChange={e => selectParticipant(Number(e.target.value))}>
          {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      {(['createdPlan', 'replanned', 'completedTask'] as const).map(key => <label key={key} className="flex items-center gap-2">
        <input type="checkbox" checked={form[key]} onChange={e => setForm({ ...form, [key]: e.target.checked })} />{t(key)}
      </label>)}
      <label className="block">{t('usefulness')}
        <select className="block rounded border p-2" value={form.usefulness} onChange={e => setForm({ ...form, usefulness: Number(e.target.value) })}>
          <option value={0}>{t('choose')}</option>
          {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="block">{t('days')}
        <select className="block rounded border p-2" value={form.daysUsed} onChange={e => setForm({ ...form, daysUsed: e.target.value })}>
          <option value="">{t('followupPending')}</option>
          {Array.from({ length: 8 }, (_, n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="block">{t('timing')}
        <select className="block rounded border p-2" value={form.timingHelpful} onChange={e => setForm({ ...form, timingHelpful: e.target.value })}>
          <option value="">{t('unanswered')}</option><option value="yes">{t('yes')}</option><option value="no">{t('no')}</option>
        </select>
      </label>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={form.consent} onChange={e => setForm({ ...form, consent: e.target.checked })} />
        {t('consent')}
      </label>
      <button type="button" className="rounded bg-primary p-2 text-primary-foreground" onClick={save}>{t('save')}</button>
      {message && <p role="status">{message}</p>}
    </section>
    <section className="space-y-2 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">{t('summary')}</h2>
      <p>{t('recorded', { count: summary.participants })}</p>
      <p>{t('createdPlan')}, {summary.createdPlans} / {summary.participants}</p>
      <p>{t('replanned')}, {summary.replanned} / {summary.participants}</p>
      <p>{t('completedTask')}, {summary.completedTasks} / {summary.participants}</p>
      <p>{t('average')}, {summary.averageUsefulness ?? '—'} / 5</p>
      <p>{t('repeat')}, {summary.repeatUsers} / {summary.followups}</p>
      <p>{t('timing')}, {summary.timingHelpful} / {summary.timingResponses}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!records.length} className="rounded border p-2 disabled:opacity-50" onClick={exportCsv}>{t('export')}</button>
        <button type="button" disabled={!records.length} className="rounded border p-2 disabled:opacity-50" onClick={clear}>{t('clear')}</button>
      </div>
    </section>
  </main>
}
