import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { connectDB } from '@/lib/mongodb'
import { User } from '@/models/User'
import { Plan as PlanModel } from '@/models/Plan'
import { Score } from '@/models/Score'
import { Streak } from '@/models/Streak'
import { Achievement } from '@/models/Achievement'
import { calculatePoints, checkNewBadges, updateStreak, BADGES } from '@/lib/legacyScoring'
import type { Plan, BadgeId } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const { plan } = await req.json()

    await connectDB()
    const user = await User.findOne({ email: session.user.email })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    const userId = user._id

    const started = await PlanModel.findOneAndUpdate(
      { userId, planDate: new Date(plan.date), status: 'draft' },
      { $set: { status: 'active' } },
      { new: true }
    )
    if (!started) {
      return NextResponse.json({ error: 'Draft plan not found' }, { status: 404 })
    }

    // Get or create score, streak, achievement docs
    let score = await Score.findOne({ userId })
    if (!score) score = await Score.create({ userId })

    let streak = await Streak.findOne({ userId })
    if (!streak) streak = await Streak.create({ userId })

    let achievement = await Achievement.findOne({ userId })
    if (!achievement) achievement = await Achievement.create({ userId, badges: [] })

    // Update streak based on the plan's date being started today
    // To simplify, we'll mark today as the last active day
    const { currentStreak, increment } = updateStreak(streak.lastPlanDate)
    if (increment) {
      streak.currentStreak = (streak.currentStreak || 0) + currentStreak
    } else if (currentStreak === 1 && !increment) {
      streak.currentStreak = 1
    }
    streak.longestStreak = Math.max(streak.longestStreak, streak.currentStreak)
    streak.lastPlanDate = new Date().toISOString().split('T')[0]
    await streak.save()

    // Calculate plan creation bonus (stripped down version of calculatePoints)
    let pointsEarned = 10 // Base points for starting plan
    const breakdown = [{ reason: 'Started your plan', points: 10 }]

    if (score.allTimePlans === 0) {
      pointsEarned += 20
      breakdown.push({ reason: 'Welcome bonus — first plan started!', points: 20 })
    }

    // Check for start-related badges
    const existingIds = achievement.badges.map((b: { id: BadgeId }) => b.id)
    const newBadges = checkNewBadges(
      plan,
      score.allTimePlans,
      streak.currentStreak,
      existingIds,
      score.allTimePlans 
    )

    // Update achievement
    if (newBadges.length > 0) {
      achievement.badges.push(...newBadges.map(b => ({ id: b.id, unlockedAt: new Date() })))
      await achievement.save()
    }

    // Update score
    score.totalPoints += pointsEarned
    score.weeklyPoints += pointsEarned
    score.allTimePlans += 1
    score.lastUpdated = new Date()
    await score.save()

    return NextResponse.json({
      pointsEarned,
      newBadges,
      totalPoints: score.totalPoints,
      currentStreak: streak.currentStreak,
      breakdown,
    })

  } catch (err) {
    console.error('Score start error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
