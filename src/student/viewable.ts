import type { StudentMaterial } from './api.ts'

const VIEWABLE_EXT = /\.(pdf|png|jpe?g|gif|webp|heic|txt)$/i

/** PDF 和圖片可以直接在瀏覽器打開；Word、PowerPoint 等只提供下載 */
export function canView(m: StudentMaterial): boolean {
  const mime = m.mime_type ?? ''
  if (mime === 'application/pdf' || mime.startsWith('image/') || mime === 'text/plain') return true
  return VIEWABLE_EXT.test(m.file_name ?? '')
}
