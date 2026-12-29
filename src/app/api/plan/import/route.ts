import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { connectDB } from '@/lib/mongodb'
import { User } from '@/models/User'
import { Plan } from '@/models/Plan'
import { BlockProgress } from '@/models/BlockProgress'
import { checkTimeConflicts, createTimeSlots } from '@/lib/timeSlots.server'
import { findInternalConflicts, isValidTimeRange } from '@/lib/timeValidation'

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const block = z.object({
  title: z.string().min(1).max(300),
  startTime: clock, endTime: clock,
  category: z.string().max(80),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped', 'todo', 'done']),
  xpValue: z.number().int().min(0).max(1000),
  fixed: z.boolean().optional(),
  notes: z.string().max(3000).optional(),
  progressPercentage: z.number().min(0).max(100).optional(),
  startedAt: z.iso.datetime().optional(),
  actualDuration: z.number().positive().optional(),
})
const input = z.object({
  title: z.string().min(1).max(80), braindump: z.string().max(20000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: clock, endTime: clock, contextTags: z.array(z.string()).max(30),
  blocks: z.array(block).min(1).max(200),
  status: z.enum(['draft', 'active', 'completed', 'missed']),
})

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.email) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
    const parsed = input.safeParse(await request.json())
    if (!parsed.success) return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    const plan = parsed.data
    const date = new Date(plan.date)
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== plan.date ||
      !isValidTimeRange(plan.startTime, plan.endTime) ||
      plan.blocks.some(b => !isValidTimeRange(b.startTime, b.endTime) || b.startTime < plan.startTime || b.endTime > plan.endTime)) {
      return NextResponse.json({ error: 'Invalid times' }, { status: 400 })
    }
    const blocks = plan.blocks.map((b, order) => {
      const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
      return { ...b, order, durationMin: minutes(b.endTime) - minutes(b.startTime) }
    })
    if (findInternalConflicts(blocks).length) return NextResponse.json({ error: 'Overlapping tasks' }, { status: 400 })
    await connectDB()
    const user = await User.findOne({ email: session.user.email })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    if (await Plan.exists({ userId: user._id, planDate: date })) {
      return NextResponse.json({ error: 'A plan already exists for this date' }, { status: 409 })
    }
    const conflicts = await checkTimeConflicts(user._id.toString(), plan.date, blocks)
    if (conflicts.hasConflicts) return NextResponse.json({ error: 'Time conflict' }, { status: 409 })
    const saved = await Plan.create({
      userId: user._id, title: plan.title, braindump: plan.braindump, planDate: date,
      startTime: plan.startTime, endTime: plan.endTime, contextTags: plan.contextTags,
      status: plan.status, isGuestPlan: false,
      tasks: blocks.map(b => ({ ...b, status: b.status === 'completed' || b.status === 'done' ? 'done' :
        b.status === 'in_progress' || b.status === 'skipped' ? b.status : 'todo' })),
    })
    await createTimeSlots(user._id.toString(), saved._id.toString(), plan.date, blocks)
    const progress = blocks.flatMap((b, blockIndex) => {
      const status = b.status === 'done' ? 'completed' : b.status === 'todo' ? 'pending' : b.status
      return status === 'pending' ? [] : [{ userId: user._id, planId: saved._id, blockIndex, status,
        completionPercentage: status === 'completed' ? 100 : b.progressPercentage ?? 0, notes: b.notes,
        startedAt: b.startedAt ? new Date(b.startedAt) : undefined, actualDuration: b.actualDuration }]
    })
    if (progress.length) await BlockProgress.insertMany(progress)
    return NextResponse.json(saved.toObject())
  } catch (error) {
    console.error('Plan import failed', error)
    return NextResponse.json({ error: 'Import failed' }, { status: 500 })
  }
}
