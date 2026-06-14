/**
 * Admin soft-delete / restore of a submission. Password-gated (same password as
 * the dashboard; respects the lockout). Body: { password, id, action }.
 *   action: 'delete'  → move to "Recently deleted" (sets deletedAt)
 *           'restore' → bring it back (clears deletedAt)
 */
export default defineEventHandler(async (event) => {
  const { password, id, action } = (await readBody(event)) ?? {}
  const cfg = useRuntimeConfig(event)

  const state = await readAdminState()
  if (state.locked) throw createError({ statusCode: 423, statusMessage: 'Admin access is locked' })
  if (!password || password !== cfg.adminPassword) throw createError({ statusCode: 401, statusMessage: 'Invalid password' })
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Missing id' })
  if (action !== 'delete' && action !== 'restore') throw createError({ statusCode: 400, statusMessage: 'Invalid action' })

  await setSubmissionDeleted(id, action === 'delete')
  return { ok: true }
})
