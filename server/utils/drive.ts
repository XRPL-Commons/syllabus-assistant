import { drive as driveApi, auth as gauth } from '@googleapis/drive'
import { Readable } from 'node:stream'

/**
 * Google Drive storage (optional). Uses an OAuth refresh token so uploads count
 * against your own (unlimited) Drive quota. Configure via env:
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
 *   GDRIVE_CV_FOLDER_ID      — folder that receives CVs
 *   GDRIVE_COURSE_FOLDER_ID  — folder under which a subfolder is made per submission
 *
 * Everything here is best-effort: if it's not configured or Drive is
 * unreachable, callers fall back to storing just the filename.
 */

export function isDriveConfigured() {
  const c = useRuntimeConfig()
  return Boolean(c.googleClientId && c.googleClientSecret && c.googleRefreshToken)
}

function getDrive() {
  const c = useRuntimeConfig()
  const oauth = new gauth.OAuth2(c.googleClientId as string, c.googleClientSecret as string)
  oauth.setCredentials({ refresh_token: c.googleRefreshToken as string })
  return driveApi({ version: 'v3', auth: oauth })
}

export async function createFolder(name: string, parentId: string): Promise<string> {
  const res = await getDrive().files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: parentId ? [parentId] : undefined
    },
    fields: 'id',
    supportsAllDrives: true
  })
  return res.data.id as string
}

export async function uploadFile(opts: { name: string; mimeType?: string; data: Buffer; parentId: string }) {
  const res = await getDrive().files.create({
    requestBody: { name: opts.name, parents: opts.parentId ? [opts.parentId] : undefined },
    media: { mimeType: opts.mimeType || 'application/octet-stream', body: Readable.from([opts.data]) },
    fields: 'id, webViewLink',
    supportsAllDrives: true
  })
  return { id: res.data.id as string, link: (res.data.webViewLink as string) || '' }
}

/** True only if Drive is configured AND we can actually reach it (cached). */
let cachedReachable: boolean | null = null
export async function isDriveReachable(): Promise<boolean> {
  if (!isDriveConfigured()) return false
  if (cachedReachable !== null) return cachedReachable
  try {
    await getDrive().files.list({ pageSize: 1, fields: 'files(id)', supportsAllDrives: true })
    cachedReachable = true
  } catch {
    cachedReachable = false
  }
  return cachedReachable
}
