export function errorMessage(e: unknown): string {
  if (e instanceof Error && e.message) return e.message
  return '發生錯誤，請稍後再試'
}
