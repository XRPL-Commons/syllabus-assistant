import { FormSession } from '../models/formSession.model'

/** Funnel tracking helpers (auto-imported by the track/analytics routes). */

export async function trackStart(sessionId: string) {
  await connectMongo()
  await FormSession.updateOne(
    { sessionId },
    { $setOnInsert: { sessionId, startedAt: new Date(), lastStepIndex: 0, lastStepLabel: '', completed: false, completedAt: null, durationMs: null } },
    { upsert: true }
  )
}

export async function trackStep(sessionId: string, stepIndex: number, stepLabel: string) {
  await connectMongo()
  await FormSession.updateOne(
    { sessionId },
    { $setOnInsert: { sessionId, startedAt: new Date(), completed: false }, $max: { lastStepIndex: stepIndex }, $set: { lastStepLabel: stepLabel } },
    { upsert: true }
  )
}

export async function trackComplete(sessionId: string) {
  await connectMongo()
  const s = await FormSession.findOne({ sessionId })
  if (!s) return
  const now = Date.now()
  await FormSession.updateOne(
    { sessionId },
    { $set: { completed: true, completedAt: new Date(now), durationMs: now - new Date(s.startedAt).getTime() } }
  )
}

/** Aggregated funnel for the admin dashboard. */
export async function getFunnel() {
  await connectMongo()
  const sessions = await FormSession.find().lean()
  const started = sessions.length
  const completedSessions = sessions.filter(s => s.completed)
  const completed = completedSessions.length
  const durations = completedSessions.map(s => s.durationMs).filter((d): d is number => typeof d === 'number' && d > 0)
  const avgCompleteMs = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0

  const stop = new Map<string, number>()
  for (const s of sessions.filter(s => !s.completed)) {
    const label = s.lastStepLabel || 'Left on the intro'
    stop.set(label, (stop.get(label) ?? 0) + 1)
  }
  const stopByStep = [...stop.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count)

  return {
    started,
    completed,
    abandoned: started - completed,
    completionRate: started ? Math.round((completed / started) * 100) : 0,
    avgCompleteMs,
    topStop: stopByStep[0]?.label || '—',
    stopByStep
  }
}
