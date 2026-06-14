/**
 * Save a completed syllabus submission. Accepts multipart/form-data:
 *   - "payload"   : JSON string (author + answers + syllabus)
 *   - "cv"        : optional file (the author's CV)
 *   - "resources" : zero+ files (course resource files)
 *
 * If Google Drive is configured, the CV is stored in the CV folder and each
 * submission's resource files go into a fresh subfolder of the course folder
 * (named "<course title> — <timestamp>"). Otherwise only the filenames are
 * kept. Falls back to a plain JSON body when no files are attached.
 */
export default defineEventHandler(async (event) => {
  const contentType = getHeader(event, 'content-type') || ''
  let payload: any = {}
  let cvPart: any = null
  const resourceParts: any[] = []

  if (contentType.includes('multipart/form-data')) {
    const parts = (await readMultipartFormData(event)) || []
    for (const p of parts) {
      if (p.name === 'payload') payload = JSON.parse(p.data.toString('utf-8'))
      else if (p.name === 'cv' && p.filename) cvPart = p
      else if (p.name === 'resources' && p.filename) resourceParts.push(p)
    }
  } else {
    payload = (await readBody(event)) || {}
  }

  const author = payload.author ?? {}
  const answers = payload.answers ?? {}
  const syllabus = payload.syllabus ?? { name: '', description: '', blocks: [] }

  const cfg = useRuntimeConfig()
  const driveOn = isDriveConfigured()
  const clean = (s: string) => String(s).replace(/[\\/\n\r]/g, ' ').trim()

  // CV → the CV folder. Best-effort: any Drive failure falls back to name-only.
  if (cvPart) {
    let link = ''
    try {
      if (driveOn && cfg.gdriveCvFolderId) {
        const name = `${clean(author.name || 'author')} — ${cvPart.filename}`
        link = (await uploadFile({ name, mimeType: cvPart.type, data: cvPart.data, parentId: cfg.gdriveCvFolderId as string })).link
      }
    } catch (e) {
      console.error('[drive] CV upload failed, keeping filename only:', (e as any)?.message)
    }
    author.cv = { name: cvPart.filename, link }
  }

  // Resource files → a fresh subfolder per submission inside the course folder.
  // Best-effort: any Drive failure falls back to storing just the filenames.
  if (resourceParts.length) {
    let folderId = ''
    try {
      if (driveOn && cfg.gdriveCourseFolderId) {
        const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
        const folderName = `${clean(author.name || 'Unknown')} — ${clean(answers.title || syllabus.name || 'Untitled')} — ${stamp}`
        folderId = await createFolder(folderName, cfg.gdriveCourseFolderId as string)
      }
    } catch (e) {
      console.error('[drive] folder creation failed, keeping filenames only:', (e as any)?.message)
    }
    const uploaded: Array<{ name: string; link: string }> = []
    for (const rp of resourceParts) {
      let link = ''
      try {
        if (folderId) link = (await uploadFile({ name: rp.filename, mimeType: rp.type, data: rp.data, parentId: folderId })).link
      } catch (e) {
        console.error('[drive] resource upload failed, keeping filename only:', (e as any)?.message)
      }
      uploaded.push({ name: rp.filename, link })
    }
    answers.resourceFiles = uploaded
  }

  const doc = await addSubmission({ author, answers, syllabus })
  return { id: String(doc._id) }
})
