import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { connectDB } from '@/lib/mongodb'
import { User } from '@/models/User'
import { Plan } from '@/models/Plan'
import { TimeSlot } from '@/models/TimeSlot'
import { getPlanProgress } from '@/models/BlockProgress'
import { getOccupiedTimeSlots } from '@/lib/timeSlots.server'
import { normalizePlan } from '@/lib/planAdapter'
import { replanRemaining } from '@/lib/replan'

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.email) return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
    const { planId, from, fixedIndices, apply } = await request.json()
    if (typeof planId !== 'string' || !/^[a-f\d]{24}$/i.test(planId) ||
      typeof from !== 'string' || !Array.isArray(fixedIndices) ||
      !fixedIndices.every(i => Number.isInteger(i) && i >= 0)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
    await connectDB()
    const user = await User.findOne({ email: session.user.email })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    const doc = await Plan.findOne({ _id: planId, userId: user._id })
    if (!doc) return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    if (fixedIndices.some(i => i >= doc.tasks.length)) {
      return NextResponse.json({ error: 'Invalid block index' }, { status: 400 })
    }
    const plan = normalizePlan(JSON.parse(JSON.stringify(doc.toObject())))
    const progress = await getPlanProgress(user._id.toString(), planId)
    const protectedIndices = progress.filter(p => p.status !== 'pending').map(p => p.blockIndex)
    const reserved = await getOccupiedTimeSlots(user._id.toString(), plan.date, planId)
    const result = replanRemaining(plan, from, fixedIndices, protectedIndices, reserved)
    if (apply === true) {
      if (result.unplaced.length) return NextResponse.json({ error: 'Some tasks do not fit' }, { status: 409 })
      result.blocks.forEach((block, i) => {
        doc.tasks[i].startTime = block.startTime
        doc.tasks[i].endTime = block.endTime
        doc.tasks[i].durationMin = block.durationMin ?? doc.tasks[i].durationMin
        doc.tasks[i].fixed = block.fixed
      })
      await doc.save()
      if (result.blocks.length) {
        await TimeSlot.bulkWrite(result.blocks.map((block, blockIndex) => ({
          updateOne: {
            filter: { planId, blockIndex },
            update: { $set: { startTime: block.startTime, endTime: block.endTime } },
          },
        })))
      }
    }
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to replan' }, { status: 400 })
  }
}
