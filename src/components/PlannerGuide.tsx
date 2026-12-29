'use client'

import { useTranslations } from 'next-intl'

export default function PlannerGuide() {
  const t = useTranslations('design')
  const blocks = [
    { time: '09:00', title: 'guideFocus' },
    { time: '10:00', title: 'guideMeeting' },
    { time: '10:40', title: 'guideAdmin' },
  ] as const

  return <aside className="planner-guide" aria-label={t('guideTitle')}>
    <h2>{t('guideTitle')}</h2>
    <p>{t('guideIntro')}</p>
    <div className="guide-timeline">
      {blocks.map(block => <div className="guide-block" key={block.time}>
        <span className="guide-time" dir="ltr">{block.time}</span>
        <strong>{t(block.title)}</strong>
      </div>)}
    </div>
    <p className="guide-note">{t('guideNote')}</p>
  </aside>
}
