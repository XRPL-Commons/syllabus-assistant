/**
 * Password-gated funnel analytics for the admin dashboard.
 */
export default defineEventHandler(async (event) => {
  const { password } = (await readBody(event)) ?? {}
  const cfg = useRuntimeConfig(event)
  const state = await readAdminState()
  if (state.locked) throw createError({ statusCode: 423, statusMessage: 'Admin access is locked' })
  if (!password || password !== cfg.adminPassword) throw createError({ statusCode: 401, statusMessage: 'Invalid password' })
  return getFunnel()
})
