/**
 * Reports whether file uploads will actually be stored in Google Drive.
 * The form uses this to warn the user (but still let them continue) when Drive
 * isn't configured or is unreachable — in which case only filenames are saved.
 */
export default defineEventHandler(async () => {
  return { available: await isDriveReachable() }
})
