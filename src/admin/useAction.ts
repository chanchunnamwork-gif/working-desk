import { useCallback, useState } from 'react'
import { errorMessage } from '../lib/errors.ts'

/** 執行一個操作：期間顯示「處理中」，出錯時顯示訊息，完成後重新載入資料 */
export function useAction(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = useCallback(
    async (action: () => Promise<void>): Promise<boolean> => {
      setBusy(true)
      setError(null)
      let ok = true
      try {
        await action()
      } catch (e) {
        ok = false
        setError(errorMessage(e))
      } finally {
        await reload().catch(() => undefined)
        setBusy(false)
      }
      return ok
    },
    [reload],
  )

  return { busy, error, setError, run }
}
