export const MAX_FILE_BYTES = 50 * 1024 * 1024

/** 檔名去掉副檔名，作為預設標題 */
export function titleFromFileName(name: string): string {
  const dot = name.lastIndexOf('.')
  return (dot > 0 ? name.slice(0, dot) : name).trim() || name
}

/** 安全的副檔名（只保留英文字母和數字），用於檔案櫃內的檔名 */
export function safeExtension(name: string): string {
  const match = /\.([A-Za-z0-9]{1,8})$/.exec(name)
  return match ? `.${match[1].toLowerCase()}` : ''
}

export function formatSize(bytes: number | null): string {
  if (bytes === null) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
