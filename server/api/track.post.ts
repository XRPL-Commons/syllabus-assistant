/**
 * Public funnel tracking from the form (fire-and-forget):
 *   { sessionId, type: 'start' | 'step' | 'complete', stepIndex?, stepLabel? }
 */
export default defineEventHandler(async (event) => {
  const { sessionId, type, stepIndex, stepLabel } = (await readBody(event)) ?? {}
  if (!sessionId || typeof sessionId !== 'string') return { ok: false }
  try {
    if (type === 'start') await trackStart(sessionId)
    else if (type === 'step') await trackStep(sessionId, Number(stepIndex) || 0, String(stepLabel || ''))
    else if (type === 'complete') await trackComplete(sessionId)
  } catch {
    // analytics must never break the form
  }
  return { ok: true }
})
