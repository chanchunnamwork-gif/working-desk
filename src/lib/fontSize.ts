import { useCallback, useState } from 'react'

// 字體大小：小／中／大，記住在這部機（index.html 會在載入時先套用）
export type FontSize = 'small' | 'medium' | 'large'
const KEY = 'wd.fontSize.v1'

function current(): FontSize {
  const value = document.documentElement.dataset.fontSize
  return value === 'small' || value === 'large' ? value : 'medium'
}

export function useFontSize(): [FontSize, (size: FontSize) => void] {
  const [size, setSize] = useState<FontSize>(current)
  const update = useCallback((next: FontSize) => {
    document.documentElement.dataset.fontSize = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // 不能儲存就只套用於今次
    }
    setSize(next)
  }, [])
  return [size, update]
}
